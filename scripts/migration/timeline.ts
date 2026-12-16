/**
 * 迁移脚本的时间线生成器。
 *
 * 输入两份材料：旧站时间线页 `docs/timeline.md`（纯 YAML frontmatter：kicker /
 * dateAccents / entries）与导出的 `.vitepress/theme/generated/timeline-entries.json`
 * （阶段与篇目），输出一份可以直接落盘的 `src/data/timeline.ts`。
 *
 * 本文件只做纯函数变换，不碰文件系统，测试可以直接调用；所有输出都按显式规则排序，
 * 不依赖对象键序与本地化比较，同一份输入永远得到逐字节一致的文本。
 */
import { readFrontmatter } from './discover.ts';
import type { MigrationDoc, SectionId } from './types.ts';

// ---------------------------------------------------------------------------
// 契约
// ---------------------------------------------------------------------------

/** `docs/timeline.md` 的 frontmatter：kicker、月份强调色与手写条目。 */
export interface TimelineMeta {
  /** 时间线页的眉标，例如 `AYASKT WORKSPACE · TIMELINE`。 */
  kicker?: string;
  /** 月份键已规范成 `YYYY-MM` 的强调色表。 */
  dateAccents: Record<string, string>;
  entries: TimelinePageEntry[];
}

/** 手写条目：`timeline.md` 里的一行 `- key: ...`。 */
export interface TimelinePageEntry {
  /** `课程前缀::周期`，周期部分在解析时已规范成 `YYYY-MM`。 */
  key: string;
  /** 课程显示名，例如 `高阶数字通信 ADC`。 */
  course?: string;
  title?: string;
  description?: string;
  /** 源仓库里的封面路径，例如 `Y4S1/ADC/Lecture 14.attachments/spring-storm-cover.jpg`。 */
  cover?: string;
  imageAlt?: string;
  imagePosition?: string;
  /** 强调色，例如 `green` / `amber`。 */
  accent?: string;
}

/** 一条时间线阶段记录：`generated/timeline-entries.json` 里的一项。 */
export interface TimelineEntryRecord {
  /** 旧站导出的稳定 id，例如 `adc-2026-12-c7e20e1c`：课程前缀优先从它解析。 */
  id?: string;
  /** 归档周期，已规范成 `YYYY-MM`。 */
  period: string;
  /** 课程显示名，例如 `高阶数字通信 ADC`。 */
  course?: string;
  title?: string;
  description?: string;
  imageAlt?: string;
  imagePosition?: string;
  /** 这一段的强调色。 */
  accent?: string;
  /** 月份强调色：`accent` 缺失时兜底，不覆盖手写强调色。 */
  dateAccent?: string;
  /** `false` 表示这一段显式不要封面；缺省时按「有封面」处理。 */
  hasCover?: boolean;
  notes: TimelineNoteRecord[];
}

/** 阶段里的一篇笔记。 */
export interface TimelineNoteRecord {
  title?: string;
  /** 旧站路由，例如 `/Y4S1/ADC/Lecture%2011.html`。 */
  href: string;
  /** ISO 时间戳。 */
  updatedAt?: string;
  locked?: boolean;
}

/** 一张待导入的封面：raw 是 `timeline.md` 里的原文路径，用来和条目对齐。 */
export interface TimelineCoverRequest {
  courseId: string;
  /** 已规范成 `YYYY-MM`。 */
  period: string;
  /** 课程显示名，用于生成封面替代文本。 */
  course: string;
  imageAlt: string;
  /** 源仓库里的封面路径（raw cover）。 */
  cover: string;
}

/** 一张可用的封面静态 import：`import <binding> from '<importPath>'`。 */
export interface TimelineCoverImport {
  binding: string;
  /** 相对 `src/data/timeline.ts` 的 import 路径。 */
  importPath: string;
  /** `timeline.md` 里那条 cover 原文，用来匹配。 */
  raw: string;
}

/** 生成时间线配置需要的全部输入。 */
export interface TimelineBuildInput {
  meta: TimelineMeta;
  /** 保持 JSON 数组顺序：同月 order 与组内 noteIds 都靠它。 */
  entries: readonly TimelineEntryRecord[];
  docs: readonly MigrationDoc[];
  /** 源相对路径 → 目标文档 id（含扩展名）；缺省时按 `doc.sourcePath` 推导。 */
  docIds?: ReadonlyMap<string, string>;
  /** 源相对路径 → 该文档自身的 updatedAt（ISO）；缺省时退回笔记里的 updatedAt。 */
  updatedAtBySource?: ReadonlyMap<string, string>;
  /**
   * 源相对路径 → 每篇文档最终的 `frontmatter.updatedAt`（ISO）。
   *
   * 上游已按「frontmatter 的 lastUpdated 优先于 git 提交时间、git 优先于
   * timeline-entries.json 的笔记时间」排好，因此它比 `updatedAtBySource` 更可信：
   * 给出时优先，缺失时才回退到 `updatedAtBySource` 与笔记时间。
   */
  docUpdatedAt?: ReadonlyMap<string, string>;
  coverImports?: readonly TimelineCoverImport[];
}

/** 生成结果的统计，写进迁移报告。 */
export interface TimelineBuildStats {
  groups: number;
  notes: number;
  covers: number;
  dateOverrides: number;
}

/** `buildTimelineConfig` 的返回值：源码文本 + 统计 + 告警。 */
export interface TimelineBuildResult {
  code: string;
  stats: TimelineBuildStats;
  warnings: string[];
}

// ---------------------------------------------------------------------------
// 常量
// ---------------------------------------------------------------------------

/** 旧站课程前缀 → 新站课程 id；`CPS` 与 `CPS_N` 都归 `cps`，查表大小写不敏感。 */
export const TIMELINE_COURSE_IDS: Record<string, string> = {
  ADC: 'adc',
  MC: 'mc',
  CC: 'cc',
  IT: 'it',
  EPMF: 'epmf',
  DSP: 'dsp',
  EMFT: 'emft',
  CPS_N: 'cps',
  CPS: 'cps',
  CCD: 'ccd',
  AIML: 'aiml',
  EP: 'ep',
  CAD: 'cad',
};

/** 补 `timeline.md` 里缺失的手写条目：目前只有移动通信 2026-12 这一段。 */
export const TIMELINE_COVER_FALLBACKS: readonly TimelineCoverRequest[] = [
  {
    courseId: 'mc',
    period: '2026-12',
    course: '移动通信 MC',
    imageAlt: '移动通信 MC 2026年12月笔记封面',
    cover: 'Y4S1/MC/Lecture 1.attachments/wireless-transceiver.png',
  },
];

const TITLE = '学习时间线';
const KICKER = 'AYASKT WORKSPACE · TIMELINE';
/** 时间线收录的分区：杂项与示范分区不参与聚合。 */
const SECTIONS: readonly SectionId[] = ['year4', 'year3', 'early'];
/** 整门不进时间线的课程（方法论课）。 */
const EXCLUDED_COURSE_IDS: readonly string[] = ['ms'];
const NOTE_ORDER = 'course-order';
const CONFIG_IMPORT_PATH = '../lib/timeline';
/** 与 `src/lib/timeline.ts` 的 monthPeriod 同口径。 */
const TIME_ZONE = 'Asia/Shanghai';

/** 条目 id 的课程前缀，例如 `adc-2026-12-c7e20e1c` 里的 `adc`。 */
const ENTRY_ID_PREFIX = /^([a-z_]+)-\d{4}-\d{2}-/;
/** 规范周期：`YYYY-MM`。 */
const PERIOD_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])$/;
/** 合法 ES 标识符：封面绑定名必须是它，否则生成的 import 过不了 tsc。 */
const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
/** 按配置时区取年月，绝不经过 toISOString（那会先退化成 UTC）。 */
const MONTH_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
});

/** `timeline.md` 条目里可以缺省的文本字段。 */
type TimelinePageTextKey = Exclude<keyof TimelinePageEntry, 'key'>;
/** JSON 条目里可以缺省的文本字段。 */
type TimelineEntryTextKey =
  | 'id'
  | 'course'
  | 'title'
  | 'description'
  | 'imageAlt'
  | 'imagePosition'
  | 'accent'
  | 'dateAccent';
/** 笔记里可以缺省的文本字段。 */
type TimelineNoteTextKey = 'title' | 'updatedAt';

// ---------------------------------------------------------------------------
// 通用小工具
// ---------------------------------------------------------------------------

type UnknownRecord = Readonly<Record<string, unknown>>;

/** 取对象形态；数组与 null 都不算。 */
function asRecord(value: unknown): UnknownRecord | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  return value as UnknownRecord;
}

/** 宽容地读成非空字符串（数字按十进制写法接受）；空串等于没写。 */
function readText(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const text = value.trim();
    return text ? text : undefined;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

/** 文本比较：按码位，不受运行环境的语言设置影响。 */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 周期倒序：新的在前。 */
function comparePeriodDesc(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? 1 : -1;
}

/** 反斜杠统一成 POSIX 分隔符，去掉重复分隔符、`./` 前导与空段。 */
function normalizePath(value: string): string {
  return value
    .replace(/\\/g, '/')
    .replace(/\/{2,}/g, '/')
    .replace(/^(?:\.\/)+/, '')
    .replace(/^\/+/, '')
    .trim();
}

/** 查找用的键：POSIX、小写。 */
function lookupKey(value: string): string {
  return normalizePath(value).toLowerCase();
}

/** 只去掉 `.md` / `.mdx` 扩展名，用来兜住 `.html → .md` 推导与 `.mdx` 源文件之间的错位。 */
function stripMarkdownExtension(value: string): string {
  return value.replace(/\.mdx?$/i, '');
}

/** 值 → 便于阅读的错误片段。 */
function describeValue(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return Array.isArray(value) ? '数组' : typeof value;
}

/** 生成单引号字符串字面量：转义反斜杠、引号与控制字符。 */
function quote(value: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\u0000/g, '\\u0000')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return `'${escaped}'`;
}

// ---------------------------------------------------------------------------
// 周期
// ---------------------------------------------------------------------------

/** 年 → 月 → `YYYY-MM`；年份必须是四位数，月份 1–12。 */
function toPeriod(year: number, month: number): string | undefined {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return undefined;
  if (!Number.isInteger(month) || month < 1 || month > 12) return undefined;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

/** 用 UTC 反算校验年月日，避免 `2024-02-31` 这类日期被静默顺延。 */
function fromIsoDate(yearText: string, monthText: string, dayText: string): string | undefined {
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year
    || probe.getUTCMonth() !== month - 1
    || probe.getUTCDate() !== day
  ) {
    return undefined;
  }
  return toPeriod(year, month);
}

/**
 * 宽容解析：`YYYY.MM`、`YYYY-MM`、`YYYY/MM`、`YYYYMM`、ISO 日期与 `YYYY 年 M 月`
 * 都能读成 `YYYY-MM`；读不出来返回 `undefined`。
 *
 * ISO 日期直接看字面量的年月，不做时区换算——`2026-12-11T06:23:53.000Z` 的周期就是 2026-12。
 */
function tryNormalizePeriod(value: unknown): string | undefined {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return undefined;
    // Date 取 UTC 年月：同一个时刻在任何机器上都得到同一个周期。
    return toPeriod(value.getUTCFullYear(), value.getUTCMonth() + 1);
  }
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  if (!text) return undefined;

  const compact = /^(\d{4})(\d{2})$/.exec(text);
  if (compact) return toPeriod(Number(compact[1]), Number(compact[2]));

  const monthOnly = /^(\d{4})[-/.](\d{1,2})$/.exec(text);
  if (monthOnly) return toPeriod(Number(monthOnly[1]), Number(monthOnly[2]));

  const isoDate = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(text);
  if (isoDate) return fromIsoDate(isoDate[1], isoDate[2], isoDate[3]);

  const cnDate = /^(\d{4})\s*年\s*(\d{1,2})\s*月(?:\s*(\d{1,2})\s*日)?$/.exec(text);
  if (cnDate) {
    const day = cnDate[3];
    if (!day) return toPeriod(Number(cnDate[1]), Number(cnDate[2]));
    return fromIsoDate(cnDate[1], cnDate[2], day);
  }

  return undefined;
}

/** 规范周期：合法输入 → `YYYY-MM`；非法输入抛出带原值的错误。 */
export function normalizePeriod(value: unknown): string {
  const period = tryNormalizePeriod(value);
  if (!period) throw new Error(`[timeline] 无法把 ${describeValue(value)} 解析成 YYYY-MM 周期`);
  return period;
}

/** ISO 时间戳 → 配置时区下的 `YYYY-MM`；非法输入返回 `undefined`。 */
function monthPeriodOf(value: string | undefined): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return undefined;
  const parts = MONTH_FORMATTER.formatToParts(date);
  const read = (type: 'year' | 'month'): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  const month = Number(read('month'));
  if (!Number.isInteger(month) || month < 1 || month > 12) return undefined;
  const period = `${read('year')}-${String(month).padStart(2, '0')}`;
  return PERIOD_PATTERN.test(period) ? period : undefined;
}

/** `2026-12` → `2026年12月`。 */
function periodLabel(period: string): string {
  const [year = '', month = ''] = period.split('-');
  return `${year}年${Number(month)}月`;
}

/** `groupOverrides` 的键：`<courseId>::<period>`。 */
export function timelineKey(courseId: string, period: string): string {
  return `${courseId}::${period}`;
}

/** `ADC::2026.12` → `{ course: 'ADC', period: '2026-12' }`；周期解析不出来时不带 `period`。 */
function splitTimelineKey(key: string): { course: string; period?: string } {
  const index = key.indexOf('::');
  if (index === -1) return { course: key.trim() };
  const course = key.slice(0, index).trim();
  const period = tryNormalizePeriod(key.slice(index + 2));
  return period ? { course, period } : { course };
}

// ---------------------------------------------------------------------------
// docs/timeline.md
// ---------------------------------------------------------------------------

/**
 * 解析旧站时间线页的 frontmatter。
 *
 * 没有 frontmatter、YAML 语法错误或结构不是键值对象时返回空结构，绝不让整轮迁移中断；
 * 周期键（`dateAccents` 的键与条目 key 的周期部分）统一规范成 `YYYY-MM`，
 * 空串字段等于没写。
 */
export function parseTimelineMeta(markdown: string): TimelineMeta {
  const meta: TimelineMeta = { dateAccents: {}, entries: [] };
  if (!markdown.trim()) return meta;

  let data: Record<string, unknown>;
  try {
    data = readFrontmatter(markdown, 'timeline.md').data;
  } catch {
    return meta;
  }

  const page = asRecord(data['timeline']);
  if (!page) return meta;

  const kicker = readText(page['kicker']);
  if (kicker) meta.kicker = kicker;

  const accents = asRecord(page['dateAccents']);
  if (accents) {
    // 同一月份写了多次时后写的覆盖先写的，键序沿用首次出现的位置。
    const normalized = new Map<string, string>();
    for (const [key, value] of Object.entries(accents)) {
      const period = tryNormalizePeriod(key);
      const accent = readText(value);
      if (!period || !accent) continue;
      normalized.set(period, accent);
    }
    meta.dateAccents = Object.fromEntries(normalized);
  }

  const entries = page['entries'];
  if (!Array.isArray(entries)) return meta;
  for (const raw of entries) {
    const record = asRecord(raw);
    if (!record) continue;
    const key = readText(record['key']);
    // 没有 key 的条目无法和 JSON 对齐，直接丢掉。
    if (!key) continue;
    const entry: TimelinePageEntry = { key: normalizeTimelineKey(key) };
    setPageText(entry, 'course', record['course']);
    setPageText(entry, 'title', record['title']);
    setPageText(entry, 'description', record['description']);
    setPageText(entry, 'cover', record['cover']);
    setPageText(entry, 'imageAlt', record['imageAlt']);
    setPageText(entry, 'imagePosition', record['imagePosition']);
    setPageText(entry, 'accent', record['accent']);
    meta.entries.push(entry);
  }
  return meta;
}

/** 条目 key 的周期部分规范成 `YYYY-MM`；前缀原样保留。 */
function normalizeTimelineKey(key: string): string {
  const parsed = splitTimelineKey(key);
  return parsed.period ? `${parsed.course}::${parsed.period}` : key.trim();
}

/** 写一个可缺省的文本字段；空串等于没写。 */
function setPageText(entry: TimelinePageEntry, key: TimelinePageTextKey, value: unknown): void {
  const text = readText(value);
  if (text) entry[key] = text;
}

// ---------------------------------------------------------------------------
// generated/timeline-entries.json
// ---------------------------------------------------------------------------

/** 顶层是数组；也接受 `{ entries: [...] }` 这层包装。 */
function entryList(value: unknown): readonly unknown[] {
  if (Array.isArray(value)) return value as readonly unknown[];
  const record = asRecord(value);
  const entries = record?.['entries'];
  if (Array.isArray(entries)) return entries as readonly unknown[];
  throw new Error('[timeline] timeline-entries.json 顶层必须是数组或 { entries: [...] }');
}

/**
 * 宽容解析 `generated/timeline-entries.json`，`period` 规范成 `YYYY-MM`。
 *
 * 保持输入数组顺序（同月 order 靠它）；结构问题一律抛出带下标的错误，
 * 由调用方决定是否降级成告警。
 */
export function parseTimelineEntries(value: unknown): TimelineEntryRecord[] {
  const list = entryList(value);
  const records: TimelineEntryRecord[] = [];

  for (let index = 0; index < list.length; index += 1) {
    const raw = list[index];
    const record = asRecord(raw);
    if (!record) {
      throw new Error(`[timeline] entries[${index}] 必须是对象，收到 ${describeValue(raw)}`);
    }
    const period = tryNormalizePeriod(record['period']);
    if (!period) {
      throw new Error(
        `[timeline] entries[${index}] 的 period 无法解析成 YYYY-MM：${describeValue(record['period'])}`,
      );
    }

    const entry: TimelineEntryRecord = { period, notes: parseNotes(record['notes'], index) };
    setEntryText(entry, 'id', record['id']);
    setEntryText(entry, 'course', record['course']);
    setEntryText(entry, 'title', record['title']);
    setEntryText(entry, 'description', record['description']);
    setEntryText(entry, 'imageAlt', record['imageAlt']);
    setEntryText(entry, 'imagePosition', record['imagePosition']);
    setEntryText(entry, 'accent', record['accent']);
    setEntryText(entry, 'dateAccent', record['dateAccent']);
    if (typeof record['hasCover'] === 'boolean') entry.hasCover = record['hasCover'];
    records.push(entry);
  }

  return records;
}

/** 篇目列表：对象与旧的纯字符串都接受，字符串当 href。 */
function parseNotes(value: unknown, entryIndex: number): TimelineNoteRecord[] {
  if (value === undefined || value === null) return [];
  const list = Array.isArray(value) ? (value as readonly unknown[]) : [value];
  const notes: TimelineNoteRecord[] = [];

  for (let index = 0; index < list.length; index += 1) {
    const raw = list[index];
    if (typeof raw === 'string') {
      const href = raw.trim();
      if (!href) {
        throw new Error(`[timeline] entries[${entryIndex}].notes[${index}] 是空字符串，缺少 href`);
      }
      notes.push({ href });
      continue;
    }
    const record = asRecord(raw);
    if (!record) {
      throw new Error(
        `[timeline] entries[${entryIndex}].notes[${index}] 必须是对象或字符串，收到 ${describeValue(raw)}`,
      );
    }
    const href = readText(record['href']);
    if (!href) {
      throw new Error(`[timeline] entries[${entryIndex}].notes[${index}] 缺少 href 字段`);
    }
    const note: TimelineNoteRecord = { href };
    setNoteText(note, 'title', record['title']);
    setNoteText(note, 'updatedAt', record['updatedAt']);
    if (typeof record['locked'] === 'boolean') note.locked = record['locked'];
    notes.push(note);
  }

  return notes;
}

/** 写一个可缺省的笔记文本字段；空串等于没写。 */
function setNoteText(note: TimelineNoteRecord, key: TimelineNoteTextKey, value: unknown): void {
  const text = readText(value);
  if (text) note[key] = text;
}

/** 写一个可缺省的条目文本字段；空串等于没写。 */
function setEntryText(entry: TimelineEntryRecord, key: TimelineEntryTextKey, value: unknown): void {
  const text = readText(value);
  if (text) entry[key] = text;
}

// ---------------------------------------------------------------------------
// 课程与封面：两份材料共用的小工具
// ---------------------------------------------------------------------------

/** 课程前缀 → 课程 id；大小写不敏感，未登记的前缀返回 `undefined`。 */
function courseIdOfPrefix(prefix: string | undefined): string | undefined {
  const text = prefix?.trim();
  if (!text) return undefined;
  return TIMELINE_COURSE_IDS[text.toUpperCase()];
}

/** 条目 → 课程 id：id 前缀 → timeline.md 的同名课程 → `course` 本身就是前缀。 */
function resolveEntryCourseId(entry: TimelineEntryRecord, meta: TimelineMeta): string | undefined {
  const fromId = courseIdOfPrefix(ENTRY_ID_PREFIX.exec(entry.id?.trim() ?? '')?.[1]);
  if (fromId) return fromId;

  const display = entry.course?.trim();
  if (!display) return undefined;
  for (const page of meta.entries ?? []) {
    if (page.course?.trim() !== display) continue;
    const fromPage = courseIdOfPrefix(splitTimelineKey(page.key).course);
    if (fromPage) return fromPage;
  }
  return courseIdOfPrefix(display);
}

/** 同 (courseId, period) 的手写条目；写了多次时取文档顺序里的第一条。 */
function findMetaEntry(
  meta: TimelineMeta,
  courseId: string,
  period: string,
): TimelinePageEntry | undefined {
  for (const page of meta.entries ?? []) {
    const parsed = splitTimelineKey(page.key);
    if (parsed.period !== period) continue;
    if (courseIdOfPrefix(parsed.course) === courseId) return page;
  }
  return undefined;
}

/** 同 (courseId, period) 的补丁条目。 */
function findCoverFallback(courseId: string, period: string): TimelineCoverRequest | undefined {
  return TIMELINE_COVER_FALLBACKS.find(
    (item) => item.courseId === courseId && tryNormalizePeriod(item.period) === period,
  );
}

/** 条目里 raw cover 的来源：手写条目优先，缺失时用补丁表。 */
function rawCoverOf(
  meta: TimelineMeta,
  courseId: string,
  period: string,
): { raw?: string; page?: TimelinePageEntry; fallback?: TimelineCoverRequest } {
  const page = findMetaEntry(meta, courseId, period);
  const fallback = findCoverFallback(courseId, period);
  return { raw: page?.cover ?? fallback?.cover, page, fallback };
}

/** 条目的可读标识，用于告警文案。 */
function describeEntry(entry: TimelineEntryRecord): string {
  const id = entry.id?.trim();
  return id ? `${entry.period}（${id}）` : entry.period;
}

/**
 * 规划需要导入的封面。
 *
 * raw cover 的来源依次是「JSON 条目 → 同 (courseId, period) 的 timeline.md 条目 → 补丁表」；
 * 导出记录里只有 `hasCover`，没有 raw 路径，因此第一步恒为空。
 * 只输出有 raw cover 且 `hasCover !== false` 的项，按 raw cover 去重（保留首个）。
 */
export function planTimelineCovers(
  entries: readonly TimelineEntryRecord[],
  meta: TimelineMeta,
): { requests: TimelineCoverRequest[]; warnings: string[] } {
  const requests: TimelineCoverRequest[] = [];
  const warnings = new Set<string>();
  const seen = new Set<string>();
  /** 导出条目覆盖到的 `courseId::period`：显式取消封面的也算，避免误报。 */
  const known = new Set<string>();

  for (const entry of entries) {
    const period = tryNormalizePeriod(entry.period);
    const courseId = resolveEntryCourseId(entry, meta);
    // 解析不出课程的条目由 buildTimelineConfig 统一告警，这里不重复。
    if (!period || !courseId) continue;
    known.add(timelineKey(courseId, period));
    if (entry.hasCover === false) continue;

    const { raw, page, fallback } = rawCoverOf(meta, courseId, period);
    if (!raw || seen.has(raw)) continue;
    seen.add(raw);

    const course = page?.course ?? fallback?.course ?? entry.course ?? courseId;
    const imageAlt = page?.imageAlt ?? fallback?.imageAlt
      ?? `${course} ${periodLabel(period)}笔记封面`;
    requests.push({ courseId, period, course, imageAlt, cover: raw });
  }

  // 手写了封面却没有对应导出条目的：这份封面不会被导入，值得提醒一句。
  for (const page of meta.entries ?? []) {
    if (!page.cover) continue;
    const parsed = splitTimelineKey(page.key);
    const courseId = courseIdOfPrefix(parsed.course);
    if (!parsed.period || !courseId) continue;
    if (known.has(timelineKey(courseId, parsed.period))) continue;
    warnings.add(`[timeline] 手写条目 ${page.key} 没有对应的导出条目，封面 ${page.cover} 已跳过。`);
  }

  return { requests, warnings: [...warnings].sort(compareText) };
}

// ---------------------------------------------------------------------------
// 文档索引：源相对路径 → 目标文档 id
// ---------------------------------------------------------------------------

/** 目标文档 id：`<targetBase>.<源扩展名>`。 */
function documentId(doc: MigrationDoc): string {
  const extension = /\.mdx$/i.test(doc.sourcePath) ? 'mdx' : 'md';
  return `${doc.targetBase}.${extension}`;
}

/** 源相对路径 → 目标文档 id 的查找表。 */
interface DocIndex {
  /** 源相对路径 → 目标文档 id；映射不到返回 `undefined`。 */
  resolve(sourcePath: string): string | undefined;
}

/**
 * 建查找表：docIds 优先，缺省时按 `doc.sourcePath` 与源扩展名推导。
 *
 * 归一后撞车时按源路径升序取第一条，保证映射与传入顺序无关。
 */
function createDocIndex(
  docs: readonly MigrationDoc[],
  docIds: ReadonlyMap<string, string> | undefined,
): DocIndex {
  const pairs: Array<readonly [string, string]> = docIds
    ? [...docIds.entries()]
    : docs.map((doc) => [doc.sourcePath, documentId(doc)] as const);
  const sorted = [...pairs].sort((a, b) => compareText(a[0], b[0]));

  const byPath = new Map<string, string>();
  const byStem = new Map<string, string>();
  for (const [source, id] of sorted) {
    const key = lookupKey(source);
    if (!key) continue;
    if (!byPath.has(key)) byPath.set(key, id);
    const stem = stripMarkdownExtension(key);
    if (!byStem.has(stem)) byStem.set(stem, id);
  }

  return {
    resolve(sourcePath: string): string | undefined {
      const key = lookupKey(sourcePath);
      if (!key) return undefined;
      return byPath.get(key) ?? byStem.get(stripMarkdownExtension(key));
    },
  };
}

/**
 * `entry.notes[].href` → 源相对路径：
 * `/Y4S1/ADC/Lecture%2011.html` → `Y4S1/ADC/Lecture 11.md`。
 *
 * 非法百分号转义按原文继续，查询串与锚点在匹配前去掉。
 */
function noteSourcePath(href: string): string | undefined {
  let decoded = href.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // 保留原文，交给后续匹配。
  }
  const clean = normalizePath(decoded.replace(/[?#].*$/, '')).replace(/\.html?$/i, '.md');
  return clean || undefined;
}

/** 取该文档自身的 updatedAt（ISO）；缺省时按规范化路径兜底。 */
function lookupUpdatedAt(
  map: ReadonlyMap<string, string> | undefined,
  sourcePath: string,
): string | undefined {
  if (!map) return undefined;
  const direct = map.get(sourcePath);
  if (direct) return direct;
  const key = lookupKey(sourcePath);
  for (const [source, value] of map) {
    if (lookupKey(source) === key) return value;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// 封面：raw cover → 静态 import
// ---------------------------------------------------------------------------

/** 封面清单的确定性顺序：import 路径升序 + 绑定名。 */
function compareCoverImports(a: TimelineCoverImport, b: TimelineCoverImport): number {
  return compareText(normalizePath(a.importPath), normalizePath(b.importPath))
    || compareText(a.binding, b.binding);
}

/** raw cover → 静态 import：先按原文全等，再按归一化路径兜底。 */
function matchCoverImport(
  raw: string,
  covers: readonly TimelineCoverImport[],
): TimelineCoverImport | undefined {
  const text = raw.trim();
  if (!text) return undefined;
  const normalized = normalizePath(text);
  return covers.find((cover) => cover.raw.trim() === text)
    ?? covers.find((cover) => normalizePath(cover.raw) === normalized);
}

// ---------------------------------------------------------------------------
// 生成 src/data/timeline.ts
// ---------------------------------------------------------------------------

/** 生成过程中的组级草稿。 */
interface GroupDraft {
  readonly key: string;
  readonly courseId: string;
  readonly period: string;
  order: number;
  /** 手写条目里的课程显示名；JSON 的课程名不写进配置。 */
  course?: string;
  title?: string;
  description?: string;
  /** 已解析成绑定名；`null` 是显式取消封面。 */
  cover?: string | null;
  imageAlt?: string;
  imagePosition?: string;
  accent?: string;
  /** 导出记录里的 `hasCover`：`false` 表示这一段显式不要封面。 */
  hasCover?: boolean;
  /** JSON 的课程显示名，只用于生成封面替代文本。 */
  entryCourse?: string;
  noteIds: string[];
}

/** 手写条目打底：空串当没写，缺失字段保留原值。 */
function applyMetaEntry(draft: GroupDraft, page: TimelinePageEntry): void {
  draft.course = page.course ?? draft.course;
  draft.title = page.title ?? draft.title;
  draft.description = page.description ?? draft.description;
  draft.imageAlt = page.imageAlt ?? draft.imageAlt;
  draft.imagePosition = page.imagePosition ?? draft.imagePosition;
  draft.accent = page.accent ?? draft.accent;
}

/** JSON 条目补齐：手写 frontmatter 的标题与诗意描述优先，缺什么补什么。 */
function applyEntry(draft: GroupDraft, entry: TimelineEntryRecord): void {
  if (!draft.title && entry.title) draft.title = entry.title;
  if (!draft.description && entry.description) draft.description = entry.description;
  if (!draft.imageAlt && entry.imageAlt) draft.imageAlt = entry.imageAlt;
  if (!draft.imagePosition && entry.imagePosition) draft.imagePosition = entry.imagePosition;
  // accent 优先导出值；dateAccent 只是兜底，不覆盖手写强调色。
  if (!draft.accent && entry.accent) draft.accent = entry.accent;
  else if (!draft.accent && entry.dateAccent) draft.accent = entry.dateAccent;
  if (entry.hasCover !== undefined) draft.hasCover = entry.hasCover;
  if (entry.course) draft.entryCourse = entry.course;
}

/**
 * 解析组的封面。
 *
 * 有 raw cover 时按原文找静态 import；找不到与显式取消都写 `cover: null`，
 * 绝不省略——省略会让运行期回退到组内笔记封面。
 */
function resolveGroupCover(
  draft: GroupDraft,
  meta: TimelineMeta,
  covers: readonly TimelineCoverImport[],
  warnings: Set<string>,
): TimelineCoverImport | undefined {
  if (draft.hasCover === false) {
    draft.cover = null;
    return undefined;
  }
  const { raw } = rawCoverOf(meta, draft.courseId, draft.period);
  if (!raw) {
    draft.cover = null;
    return undefined;
  }
  const cover = matchCoverImport(raw, covers);
  if (!cover) {
    warnings.add(`[timeline] 封面「${raw}」不在封面清单里，${draft.key} 显式取消封面。`);
    draft.cover = null;
    return undefined;
  }
  if (!IDENTIFIER.test(cover.binding)) {
    warnings.add(
      `[timeline] 封面绑定名「${cover.binding}」不是合法标识符，${draft.key} 显式取消封面。`,
    );
    draft.cover = null;
    return undefined;
  }
  draft.cover = cover.binding;
  return cover;
}

/** 生成完整的 `src/data/timeline.ts`。 */
export function buildTimelineConfig(input: TimelineBuildInput): TimelineBuildResult {
  const warnings = new Set<string>();
  const meta = input.meta;
  const docIndex = createDocIndex(input.docs, input.docIds);
  const covers = [...(input.coverImports ?? [])].sort(compareCoverImports);
  const drafts = new Map<string, GroupDraft>();
  const monthOrders = new Map<string, number>();

  // 1) 条目 → 组：保持数组顺序，同月 order 按出现顺序编号。
  for (const entry of input.entries) {
    const period = tryNormalizePeriod(entry.period);
    if (!period) {
      warnings.add(`[timeline] 条目 ${describeEntry(entry)} 的 period 无法解析成 YYYY-MM，已跳过。`);
      continue;
    }
    const courseId = resolveEntryCourseId(entry, meta);
    if (!courseId) {
      warnings.add(`[timeline] 条目 ${describeEntry(entry)} 解析不出课程 id，已跳过。`);
      continue;
    }

    const key = timelineKey(courseId, period);
    let draft = drafts.get(key);
    if (draft) {
      warnings.add(`[timeline] 组 ${key} 出现多次，后一条覆盖前一条的字段。`);
    } else {
      const order = (monthOrders.get(period) ?? 0) + 1;
      monthOrders.set(period, order);
      draft = { key, courseId, period, order, noteIds: [] };
      drafts.set(key, draft);
    }

    const page = findMetaEntry(meta, courseId, period);
    const fallback = findCoverFallback(courseId, period);
    if (page) applyMetaEntry(draft, page);
    applyEntry(draft, entry);
    // 手写条目缺失时，补丁表里的课程显示名与替代文本一并补上（MC 的 2026-12 就属于这种）。
    if (fallback) {
      if (!draft.course) draft.course = fallback.course;
      if (!draft.imageAlt) draft.imageAlt = fallback.imageAlt;
    }

    // 2) 篇目：href → 源路径 → 目标文档 id；保持 JSON 顺序并去重。
    for (const note of entry.notes) {
      const sourcePath = noteSourcePath(note.href);
      const targetId = sourcePath ? docIndex.resolve(sourcePath) : undefined;
      if (!targetId) {
        warnings.add(`[timeline] ${key} 的笔记 ${note.href} 找不到对应文档，已跳过。`);
        continue;
      }
      if (!draft.noteIds.includes(targetId)) draft.noteIds.push(targetId);
    }
  }

  // 3) 排序与封面：period 倒序 + courseId 升序，只保留真正被引用的静态 import。
  const ordered = [...drafts.values()].sort(
    (a, b) => comparePeriodDesc(a.period, b.period) || compareText(a.courseId, b.courseId),
  );
  const usedCovers = new Map<string, TimelineCoverImport>();
  for (const draft of ordered) {
    const cover = resolveGroupCover(draft, meta, covers, warnings);
    if (cover && !usedCovers.has(cover.binding)) usedCovers.set(cover.binding, cover);
    if (draft.cover && !draft.imageAlt) {
      const fallback = findCoverFallback(draft.courseId, draft.period);
      const course = draft.course ?? fallback?.course ?? draft.entryCourse ?? draft.courseId;
      draft.imageAlt = `${course} ${periodLabel(draft.period)}笔记封面`;
    }
  }
  const imports = [...usedCovers.values()].sort(compareCoverImports);

  // 4) dateOverrides：文档自身更新时间的月份与所属阶段不一致时才钉住归档月份。
  //    更新时间先看文档最终的 frontmatter.updatedAt，再看 timeline-entries.json 的笔记时间。
  const dateOverrides = new Map<string, string>();
  for (const entry of input.entries) {
    const period = tryNormalizePeriod(entry.period);
    if (!period) continue;
    for (const note of entry.notes) {
      if (!note.updatedAt) continue;
      const sourcePath = noteSourcePath(note.href);
      if (!sourcePath) continue;
      const targetId = docIndex.resolve(sourcePath);
      if (!targetId) continue;
      const own = lookupUpdatedAt(input.docUpdatedAt, sourcePath)
        ?? lookupUpdatedAt(input.updatedAtBySource, sourcePath);
      const month = monthPeriodOf(own) ?? monthPeriodOf(note.updatedAt);
      if (!month || month === period) continue;
      const existing = dateOverrides.get(targetId);
      if (existing !== undefined) {
        if (existing !== note.updatedAt) {
          warnings.add(
            `[timeline] 文档 ${targetId} 出现在多个月份，dateOverrides 保留首次出现的 ${existing}。`,
          );
        }
        continue;
      }
      dateOverrides.set(targetId, note.updatedAt);
    }
  }

  const stats: TimelineBuildStats = {
    groups: ordered.length,
    notes: ordered.reduce((total, draft) => total + draft.noteIds.length, 0),
    covers: imports.length,
    dateOverrides: dateOverrides.size,
  };

  const lines: string[] = [];
  lines.push('// 本文件由迁移脚本生成，请勿手工编辑。');
  lines.push('// 数据来源：旧站 docs/timeline.md（手写 frontmatter）与 .vitepress/theme/generated/timeline-entries.json（阶段与篇目）。');
  lines.push('// 需要调整时改生成器或上游数据，然后重新跑迁移。');
  for (const cover of imports) lines.push(`import ${cover.binding} from ${quote(cover.importPath)};`);
  lines.push(`import type { TimelineConfig } from ${quote(CONFIG_IMPORT_PATH)};`);
  lines.push('');
  lines.push('export const timelineConfig: TimelineConfig = {');
  lines.push(`  title: ${quote(TITLE)},`);
  lines.push(`  kicker: ${quote(meta.kicker || KICKER)},`);
  lines.push(`  sections: [${SECTIONS.map(quote).join(', ')}],`);
  lines.push(`  excludedCourseIds: [${EXCLUDED_COURSE_IDS.map(quote).join(', ')}],`);
  lines.push(`  noteOrder: ${quote(NOTE_ORDER)},`);
  pushDateAccents(lines, meta, warnings);
  pushGroupOverrides(lines, ordered);
  pushDateOverrides(lines, dateOverrides);
  lines.push('};');
  lines.push('');

  return { code: lines.join('\n'), stats, warnings: [...warnings].sort(compareText) };
}

/** `dateAccents`：月份键规范化后按周期倒序输出。 */
function pushDateAccents(lines: string[], meta: TimelineMeta, warnings: Set<string>): void {
  const accents = new Map<string, string>();
  for (const [key, value] of Object.entries(meta.dateAccents ?? {})) {
    const period = tryNormalizePeriod(key);
    const accent = readText(value);
    if (!period || !accent) {
      warnings.add(`[timeline] dateAccents 里的「${key}」不是合法的月份键，已跳过。`);
      continue;
    }
    if (!accents.has(period)) accents.set(period, accent);
  }
  if (accents.size === 0) {
    lines.push('  dateAccents: {},');
    return;
  }
  lines.push('  dateAccents: {');
  const sorted = [...accents].sort((a, b) => comparePeriodDesc(a[0], b[0]));
  for (const [period, accent] of sorted) lines.push(`    ${quote(period)}: ${quote(accent)},`);
  lines.push('  },');
}

/** `groupOverrides`：键已按 period 倒序 + courseId 升序排好。 */
function pushGroupOverrides(lines: string[], groups: readonly GroupDraft[]): void {
  if (groups.length === 0) {
    lines.push('  groupOverrides: {},');
    return;
  }
  lines.push('  groupOverrides: {');
  for (const group of groups) {
    lines.push(`    ${quote(group.key)}: {`);
    if (group.course) lines.push(`      course: ${quote(group.course)},`);
    if (group.title) lines.push(`      title: ${quote(group.title)},`);
    if (group.description) lines.push(`      description: ${quote(group.description)},`);
    // cover 必须显式写：null 表示这一段不要封面，省略会回退到组内笔记封面。
    lines.push(`      cover: ${group.cover ? group.cover : 'null'},`);
    if (group.imageAlt) lines.push(`      imageAlt: ${quote(group.imageAlt)},`);
    if (group.imagePosition) lines.push(`      imagePosition: ${quote(group.imagePosition)},`);
    if (group.accent) lines.push(`      accent: ${quote(group.accent)},`);
    lines.push(`      order: ${group.order},`);
    if (group.noteIds.length > 0) {
      lines.push('      noteIds: [');
      for (const id of group.noteIds) lines.push(`        ${quote(id)},`);
      lines.push('      ],');
    }
    lines.push('    },');
  }
  lines.push('  },');
}

/** `dateOverrides`：按文档 id 升序输出。 */
function pushDateOverrides(lines: string[], overrides: ReadonlyMap<string, string>): void {
  if (overrides.size === 0) {
    lines.push('  dateOverrides: {},');
    return;
  }
  lines.push('  dateOverrides: {');
  const sorted = [...overrides].sort((a, b) => compareText(a[0], b[0]));
  for (const [id, value] of sorted) lines.push(`    ${quote(id)}: ${quote(value)},`);
  lines.push('  },');
}
