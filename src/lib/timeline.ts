/**
 * 时间线的唯一数据来源：按「分类 + 月份」把笔记归档成一串时间轴节点。
 *
 * 本文件不 import 任何 `astro:*` 运行期模块，可以直接在 node:test 里调用；
 * 摘要复用 lib/course-index 的 getDocPreview，全站只有一份摘要口径。
 */
import type { DocSection } from '../config/site';
import { getDocPreview, type ContentImageSource } from './course-index';

/** 归档周期：`YYYY-MM`，按配置时区切月。 */
export type TimelinePeriod = string;

/** 节点里的一篇笔记。 */
export interface TimelineNote {
  id: string;
  title: string;
  href: string;
  updatedAt: Date;
  preview?: string;
}

/** 以文档 id（`notes/xxx.md`）为键的时间线覆盖项。 */
export interface TimelineOverride {
  /** null 表示显式取消封面，并且不再回退到组内其他笔记。 */
  cover?: ContentImageSource | null;
  coverAlt?: string;
  /** 覆盖节点的显示名（默认取文档分类）。 */
  title?: string;
  /** 给这一段时间线节点写一句备注。 */
  note?: string;
}

/**
 * 以 `${groupKey}::${period}`（例如 `emft::2023-11`、`category:数学::2026-12`）为键的组级覆盖项，
 * 优先级高于文档级 overrides，用来把一段课程讲次整组改写。
 */
export interface TimelineGroupOverride {
  /** 覆盖节点显示名（entry.course）。 */
  course?: string;
  /** 阶段标题，例如 'Lecture 11 - 15'：渲染成节点主标题上方的副标题 / 阶段徽标。 */
  title?: string;
  /** 阶段描述，落到 entry.note（诗意描述）。 */
  description?: string;
  /** 显式封面。null 禁用讲义封面，仍可使用课程首页的配图和歌词。 */
  cover?: ContentImageSource | null;
  /** 封面替代文本。 */
  imageAlt?: string;
  /** 封面的 object-position，例如 'center 30%'。 */
  imagePosition?: string;
  /** 这一段的强调色（写进 CSS 变量）。 */
  accent?: string;
  /** 显式 order，覆盖组内最小 order。 */
  order?: number;
  /** 组内笔记的显式顺序（文档 id 数组）。 */
  noteIds?: readonly string[];
}

export interface TimelineEntry {
  period: TimelinePeriod;
  label: string;
  category: string;
  course: string;
  /** 阶段徽标，渲染在节点主标题上方。 */
  title?: string;
  order: number;
  cover?: ContentImageSource;
  coverAlt?: string;
  note?: string;
  /** 封面的 object-position。 */
  imagePosition?: string;
  /** 这一段的强调色。 */
  accent?: string;
  courseId?: string;
  items: TimelineNote[];
}

export interface TimelineConfig {
  title: string;
  kicker: string;
  /** 单分区时间线（旧配置）；`sections` 存在时以它为准。 */
  section?: DocSection;
  /** 多分区时间线：按数组顺序声明参与聚合的分区。 */
  sections?: readonly DocSection[];
  overrides?: Record<string, TimelineOverride>;
  /** 组级覆盖：键是 `${groupKey}::${period}`，例如 `emft::2023-11`。 */
  groupOverrides?: Record<string, TimelineGroupOverride>;
  /** 按文档 id 覆盖归档月份，只影响节点归属，不改笔记展示的更新时间。 */
  dateOverrides?: Record<string, string>;
  /** 按周期给节点写强调色。 */
  dateAccents?: Record<string, string>;
  /** 整门课程都不进时间线。 */
  excludedCourseIds?: readonly string[];
  /** 仅排除指定文档，保留同目录其他笔记。 */
  excludedDocIds?: readonly string[];
  /** latest 在有自动收录笔记的月份按最近更新排序，历史月份保留人工编排。 */
  groupOrder?: 'order' | 'latest';
  /** 组内笔记顺序；默认沿用更新时间倒序。 */
  noteOrder?: 'updated-desc' | 'course-order';
}

/** 建时间线只需要这些字段；`DocWithRoute` 天然满足。 */
export interface TimelineDocLike {
  id: string;
  courseTitle?: string;
  href: string;
  body?: string;
  filePath?: string;
  data: {
    title: string;
    description?: string;
    section?: string;
    category?: string;
    order?: number;
    updatedAt?: Date;
    cover?: ContentImageSource;
    coverAlt?: string;
    /** 课程首页中的正文配图和歌词题记。hideCover 来自整份 CourseIndex。 */
    artwork?: { cover: ContentImageSource; coverAlt: string; note: string; hideCover: boolean };
    /** 统一课程 id：有它就按课程聚组，没有时仍按分类聚组。 */
    courseId?: string;
    /** 旧材料标记：不进时间线。 */
    legacy?: boolean;
    /** 占位稿标记。 */
    stub?: boolean;
    draft?: boolean;
  };
}

/** 与 src/content.config.ts 的 order 默认值保持一致。 */
const DEFAULT_ORDER = 100;
const UNCATEGORIZED = '未分类';
const PERIOD_PATTERN = /^\d{4}-\d{2}$/;
/** 目录落地页：basename 为 index 的 md / mdx。 */
const LANDING_DOC = /(^|\/)index\.mdx?$/i;
/** 同月的节点按自然序排分类名，`第 2 组` 排在 `第 10 组` 前面。 */
const COURSE_COLLATOR = new Intl.Collator('zh-CN', { numeric: true });

/**
 * 日期 → `YYYY-MM`。
 * 用 formatToParts 取年与月，绝不经过 toISOString（那会先退化成 UTC）。
 * 非法日期、越界月份与非法时区都在这里拦下：时区交给 Intl 抛 RangeError。
 */
export function monthPeriod(date: Date, timeZone = 'Asia/Shanghai'): TimelinePeriod {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error(`[timeline] monthPeriod 需要合法的 Date，收到：${String(date)}`);
  }
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' });
  const parts = formatter.formatToParts(date);
  const read = (type: 'year' | 'month'): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  const year = read('year');
  const month = read('month');
  const monthNumber = Number(month);
  if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    throw new Error(`[timeline] 月份超出 01–12 范围：${String(month).trim() || '(空)'}`);
  }
  const period = `${year}-${month}`;
  if (!PERIOD_PATTERN.test(period)) {
    throw new Error(`[timeline] 无法生成 YYYY-MM 周期：${period}`);
  }
  return period;
}

/** `2026-12` → `2026 年 12 月`。 */
function periodLabel(period: TimelinePeriod): string {
  const [year, month] = period.split('-');
  return `${year} 年 ${Number(month)} 月`;
}

function timestampOf(doc: TimelineDocLike): number {
  const updatedAt = doc.data.updatedAt;
  return updatedAt instanceof Date ? updatedAt.getTime() : 0;
}

function compareId(a: TimelineDocLike, b: TimelineDocLike): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** 组内笔记：更新时间倒序，同一时间按 id 升序保证稳定。 */
function compareNotes(a: TimelineDocLike, b: TimelineDocLike): number {
  return timestampOf(b) - timestampOf(a) || compareId(a, b);
}

/** 课程顺序：order 升序 → 中文自然序标题 → id。 */
function compareCourseOrder(a: TimelineDocLike, b: TimelineDocLike): number {
  return (a.data.order ?? DEFAULT_ORDER) - (b.data.order ?? DEFAULT_ORDER)
    || COURSE_COLLATOR.compare(a.data.title, b.data.title)
    || compareId(a, b);
}

/** 组内最小 order；全部缺省时退回 frontmatter 的默认值。 */
function minOrder(docs: readonly TimelineDocLike[]): number {
  const lowest = docs.reduce(
    (lowest, doc) => Math.min(lowest, doc.data.order ?? DEFAULT_ORDER),
    Number.POSITIVE_INFINITY,
  );
  return Number.isFinite(lowest) ? lowest : DEFAULT_ORDER;
}

/** 课程与独立分类分开，避免名为 mc 的个人分类混入移动通信或继承旧课程的封面。 */
function groupKeyOf(doc: TimelineDocLike): string {
  return doc.data.courseId?.trim() || `category:${doc.data.category?.trim() || UNCATEGORIZED}`;
}

/**
 * 归档月份：dateOverrides 给出可解析日期时按它切月，否则仍用 data.updatedAt。
 * 只改节点归属，TimelineNote.updatedAt 永远是文档的真实更新时间。
 */
function periodOf(doc: TimelineDocLike, dateOverride: string | undefined): TimelinePeriod {
  if (dateOverride) {
    const parsed = new Date(dateOverride);
    if (!Number.isNaN(parsed.getTime())) return monthPeriod(parsed);
  }
  return monthPeriod(doc.data.updatedAt as Date);
}

/** 组内第一个非空的 courseId。 */
function groupCourseId(docs: readonly TimelineDocLike[]): string | undefined {
  for (const doc of docs) {
    const courseId = doc.data.courseId?.trim();
    if (courseId) return courseId;
  }
  return undefined;
}

type CourseArtwork = NonNullable<TimelineDocLike['data']['artwork']>;

/** 阶段指定的图片优先。禁用讲义封面或没有可用讲义图时，才整组采用首页配图和歌词。 */
function resolveEntryCover(
  docs: readonly TimelineDocLike[],
  overrides: Readonly<Record<string, TimelineOverride>>,
  group: TimelineGroupOverride | undefined,
  artwork: CourseArtwork | undefined,
): Pick<TimelineEntry, 'cover' | 'coverAlt' | 'note'> {
  if (group?.cover) return { cover: group.cover, coverAlt: group.imageAlt };
  if (group?.cover === null) return artwork ?? {};
  const lead = docs[0];
  if (!lead) return {};
  const leadOverride = overrides[lead.id];
  if (leadOverride?.cover === null) return {};
  if (leadOverride?.cover) {
    return { cover: leadOverride.cover, coverAlt: leadOverride.coverAlt ?? lead.data.coverAlt };
  }
  if (artwork?.hideCover) return artwork;
  for (const doc of docs) {
    const override = overrides[doc.id];
    // 显式取消的那一篇不参与回退，避免把作者刻意藏掉的封面捡回来。
    if (override?.cover === null) continue;
    const cover = override?.cover ?? doc.data.cover;
    if (!cover) continue;
    return { cover, coverAlt: leadOverride?.coverAlt ?? override?.coverAlt ?? doc.data.coverAlt };
  }
  return artwork ?? {};
}

/** 组内笔记顺序：noteIds 列举到的按列举顺序，其余按 noteOrder 追加在后面。 */
function orderNotes(
  docs: readonly TimelineDocLike[],
  noteIds: readonly string[] | undefined,
  noteOrder: TimelineConfig['noteOrder'],
): TimelineDocLike[] {
  const sorted = [...docs].sort(noteOrder === 'course-order' ? compareCourseOrder : compareNotes);
  if (!noteIds) return sorted;
  const rank = new Map(noteIds.map((id, index) => [id, index]));
  const listed = sorted
    .filter((doc) => rank.has(doc.id))
    .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
  return [...listed, ...sorted.filter((doc) => !rank.has(doc.id))];
}

function toNote(doc: TimelineDocLike): TimelineNote {
  return {
    id: doc.id,
    title: doc.data.title,
    href: doc.href,
    updatedAt: doc.data.updatedAt as Date,
    preview: getDocPreview(doc) || undefined,
  };
}

/** 同月阶段的稳定排序。 */
function compareGroupOrder(a: TimelineEntry, b: TimelineEntry): number {
  return a.order - b.order
    || COURSE_COLLATOR.compare(a.course, b.course)
    || a.category.localeCompare(b.category)
    || (a.courseId ?? '').localeCompare(b.courseId ?? '');
}

interface TimelineBucket {
  period: TimelinePeriod;
  groupKey: string;
  category: string;
  docs: TimelineDocLike[];
}

/**
 * 建时间线：先按「组键 + 月份」聚合，再把每组落成一个节点。
 * 没有合法 updatedAt 的文档直接跳过——时间线不接受“大概是这个月”。
 * 字段优先级：组级 groupOverrides → 文档级 overrides → frontmatter → 自动推导。
 */
export function buildTimeline(
  docs: readonly TimelineDocLike[],
  config: TimelineConfig,
): TimelineEntry[] {
  // 多分区配置优先；只写 section 的旧配置行为完全不变。
  const sections = config.sections ?? [config.section ?? 'notes'];
  const overrides = config.overrides ?? {};
  const groupOverrides = config.groupOverrides ?? {};
  const dateOverrides = config.dateOverrides ?? {};
  const dateAccents = config.dateAccents ?? {};
  const excluded = new Set(config.excludedCourseIds ?? []);
  const excludedDocs = new Set(config.excludedDocIds ?? []);
  const buckets = new Map<string, TimelineBucket>();
  const artworkByCourse = new Map<string, CourseArtwork>();

  for (const doc of docs) {
    if (doc.data.draft || doc.data.legacy || doc.data.stub || excludedDocs.has(doc.id)) continue;
    const docCourseId = doc.data.courseId?.trim();
    if (docCourseId && excluded.has(docCourseId)) continue;
    if (!sections.some((section) => section === doc.data.section)) continue;
    const id = doc.id.replace(/\\/g, '/');
    if (LANDING_DOC.test(id)) {
      // 只认学年下课程根目录的首页。首页不参与分月，也不计入篇数。
      if (docCourseId && doc.data.artwork && id.split('/').length === 3) {
        artworkByCourse.set(docCourseId, doc.data.artwork);
      }
      continue;
    }
    const updatedAt = doc.data.updatedAt;
    if (!(updatedAt instanceof Date) || Number.isNaN(updatedAt.getTime())) continue;
    const period = periodOf(doc, dateOverrides[doc.id]);
    const groupKey = groupKeyOf(doc);
    const category = doc.data.category?.trim() || UNCATEGORIZED;
    const key = `${groupKey}\u0000${period}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.docs.push(doc);
    else buckets.set(key, { period, groupKey, category, docs: [doc] });
  }

  const entries: { entry: TimelineEntry; latest: number }[] = [];
  const automaticMonths = new Set<TimelinePeriod>();
  for (const bucket of buckets.values()) {
    // 组内最新一篇决定封面、备注与显示名的回退口径，与笔记的展示顺序解耦。
    const byUpdated = [...bucket.docs].sort(compareNotes);
    const lead = byUpdated[0];
    const leadOverride = overrides[lead.id];
    const groupOverride = groupOverrides[`${bucket.groupKey}::${bucket.period}`];
    const curated = groupOverride?.noteIds;
    const hasNewNotes = !curated || byUpdated.some((doc) => !curated.includes(doc.id));
    if (hasNewNotes && config.groupOrder === 'latest') automaticMonths.add(bucket.period);
    // 讲次范围仅对原来的篇目有效。增删或跨月移动后仍保留封面和题注。
    const staleTitle = curated && (hasNewNotes || curated.length !== byUpdated.length);
    const courseId = groupCourseId(byUpdated);
    const { cover, coverAlt, note } = resolveEntryCover(
      byUpdated, overrides, groupOverride, courseId ? artworkByCourse.get(courseId) : undefined,
    );
    const entry: TimelineEntry = {
      period: bucket.period,
      label: periodLabel(bucket.period),
      category: bucket.category,
      course: groupOverride?.course ?? (leadOverride?.title?.trim() || lead.courseTitle || bucket.category),
      title: staleTitle ? undefined : groupOverride?.title,
      order: groupOverride?.order ?? minOrder(byUpdated),
      cover,
      coverAlt,
      note: groupOverride?.description ?? leadOverride?.note ?? note,
      imagePosition: groupOverride?.imagePosition,
      accent: groupOverride?.accent ?? dateAccents[bucket.period],
      courseId,
      items: orderNotes(bucket.docs, curated, config.noteOrder).map(toNote),
    };
    entries.push({ entry, latest: timestampOf(lead) });
  }

  // 整个月统一排序，避免按两套规则交叉比较。同一份结果也供首页近期更新使用。
  entries.sort((a, b) => {
    const period = b.entry.period.localeCompare(a.entry.period);
    if (period) return period;
    const latest = automaticMonths.has(a.entry.period) ? b.latest - a.latest : 0;
    return latest || compareGroupOrder(a.entry, b.entry);
  });
  return entries.map(({ entry }) => entry);
}

interface TimelineYear {
  year: number;
  noteCount: number;
  entryCount: number;
  months: { period: TimelinePeriod; month: number; entries: TimelineEntry[] }[];
}

/** 按归档周期倒序分章。同月保留输入顺序和阶段内的笔记顺序。 */
export function groupTimelineByYear(entries: readonly TimelineEntry[]): TimelineYear[] {
  const years: TimelineYear[] = [];
  const sorted = [...entries].sort((a, b) => b.period.localeCompare(a.period));
  for (const entry of sorted) {
    const [year, month] = entry.period.split('-').map(Number);
    let chapter = years.at(-1);
    if (chapter?.year !== year) {
      chapter = { year, noteCount: 0, entryCount: 0, months: [] };
      years.push(chapter);
    }
    let group = chapter.months.at(-1);
    if (group?.period !== entry.period) {
      group = { period: entry.period, month, entries: [] };
      chapter.months.push(group);
    }
    group.entries.push(entry);
    chapter.entryCount++;
    chapter.noteCount += entry.items.length;
  }
  return years;
}
