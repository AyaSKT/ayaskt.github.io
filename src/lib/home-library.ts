/**
 * 首页课程网格与「近期更新」的纯逻辑：输入的是别处已经取到的文档数组，
 * 只做筛选、计数与日期格式化。这里不 import 任何 `astro:*`，也不 import `lib/docs`
 * （那里会拉起内容层运行时），因此 `node:test` 可以直接调用。
 */
import type { ImageMetadata } from 'astro';
import { sidebarSections, type DocSemester } from '../config/site';
import type { CourseSpec } from '../data/courses';
import { getReadingStats, type ReadingStats } from './reading-meta';
import type { TimelineEntry } from './timeline';

/**
 * 首页只读用到的文档切片：`lib/docs` 的 `DocWithRoute` 结构上满足它，
 * 单测可以手写最小对象，不必构造 Astro 的内容集合条目。
 */
export interface HomeLibraryDoc {
  id: string;
  href: string;
  body?: string;
  filePath?: string;
  data: {
    title: string;
    section: string;
    category: string;
    description?: string;
    subtitle?: string;
    courseCode?: string;
    courseId?: string;
    readingStats?: ReadingStats;
    updatedAt?: Date;
    legacy?: boolean;
    stub?: boolean;
    draft?: boolean;
  };
}

/** 课程卡底部的统计行：讲义数（或收录数）+ 最近一次更新的月份。 */
export interface CourseSummary {
  count: number;
  updatedAt?: Date;
  text: string;
}

/** 「近期更新」的一条：课程名、标题、东八区日期与阅读分钟数。 */
export interface RecentNote {
  id: string;
  href: string;
  title: string;
  category: string;
  /** `YYYY-MM-DD`（Asia/Shanghai）。 */
  date: string;
  updatedAt: Date;
  minutes: number;
}

/** 排序、截取后才读取封面。标题已在同一链接内，避免读屏重复。 */
export function withNoteCover(note: RecentNote, data?: { cover?: ImageMetadata; coverAlt?: string }) {
  const alt = data?.coverAlt?.trim() ?? '';
  return { ...note, cover: data?.cover, coverAlt: alt === note.title.trim() ? '' : alt };
}

/** 课程讲义查询不含独立笔记。首页近期更新通过时间线同时收录课程和独立笔记。 */
const NON_COURSE_SECTIONS: ReadonlySet<string> = new Set(['guide', 'notes', 'syntax']);

/** 学期短标签：只用在课程卡片的学段行，紧跟分区名。 */
export const SEMESTER_LABELS: Record<DocSemester, string> = {
  'year3-fall': '上',
  'year3-spring': '下',
  'year1-spring': '大一春',
  'year2-fall': '大二上',
  'year2-spring': '大二下',
};

/** 落地页 id（`year4/mc/index.mdx`）：这类文件本身就是课程首页，不算讲义。 */
const INDEX_FILE = /(^|\/)index\.mdx?$/i;
const DEFAULT_RECENT_LIMIT = 10;
const DATE_LOCALE = 'en-CA';
const TIME_ZONE = 'Asia/Shanghai';

const MONTH_FORMAT = new Intl.DateTimeFormat(DATE_LOCALE, { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit' });
const DAY_FORMAT = new Intl.DateTimeFormat(DATE_LOCALE, {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 逐个字段取值，不依赖 locale 的排列顺序，输出永远是 `YYYY-MM` / `YYYY-MM-DD`。 */
function datePart(formatter: Intl.DateTimeFormat, date: Date, type: Intl.DateTimeFormatPartTypes): string {
  return formatter.formatToParts(date).find((part) => part.type === type)?.value ?? '';
}

/** 固定东八区的 `YYYY-MM`。 */
export function formatMonth(date: Date): string {
  return `${datePart(MONTH_FORMAT, date, 'year')}-${datePart(MONTH_FORMAT, date, 'month')}`;
}

/** 固定东八区的 `YYYY-MM-DD`；不用 `toISOString`，跨时区不会漂到前一天。 */
export function formatDay(date: Date): string {
  return [datePart(DAY_FORMAT, date, 'year'), datePart(DAY_FORMAT, date, 'month'), datePart(DAY_FORMAT, date, 'day')].join('-');
}

/** 合法的时间字段：内容层缺省为 undefined，脏数据也不能把整页渲染带崩。 */
function validDate(value: Date | undefined): Date | undefined {
  return value instanceof Date && !Number.isNaN(value.getTime()) ? value : undefined;
}

/** 用最近一条带学年分区的课程日期推回入学年，九月换学年。 */
export function academicYearRange(docs: readonly HomeLibraryDoc[]): string {
  let anchor: { date: Date; grade: number } | undefined;
  for (const { data } of docs) {
    const date = validDate(data.updatedAt);
    if (!date || !data.courseId || data.section === 'misc' || data.legacy || data.stub || data.draft) continue;
    const grade = Number(/^year(\d+)$/.exec(data.section)?.[1]);
    if (grade && (!anchor || date > anchor.date)) anchor = { date, grade };
  }
  if (anchor) {
    const [year, month] = formatMonth(anchor.date).split('-').map(Number);
    const end = year + (month >= 9 ? 1 : 0);
    return `${end - anchor.grade}—${end}`;
  }
  return '2023—2027';
}

/** 沿用旧站的课程后缀规则，CPS_N 的版本后缀不作为课程代码显示。 */
export function splitCourse(course: string) {
  const match = course.trim().match(/^(.*?)\s+([A-Za-z][\w&]*)$/);
  return match
    ? { name: match[1], code: match[2].replace(/_N$/, '') }
    : { name: course.trim(), code: '' };
}

/** 卡片指向课程首页，缺少首页时沿用最近一篇讲义。组内按更新时间挑选三篇，不改时间线顺序。 */
export function recentTimelineCards(
  entries: readonly TimelineEntry[],
  courseHrefs: ReadonlyMap<string, string | undefined>,
) {
  return entries.slice(0, 4).map((entry) => {
    const notes = [...entry.items].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    const landing = entry.courseId ? courseHrefs.get(entry.courseId) : undefined;
    return {
      ...entry,
      ...splitCourse(entry.course),
      href: landing ?? notes[0]?.href ?? '/timeline',
      notes: notes.slice(0, 3).map((note) => ({ ...note, date: formatDay(note.updatedAt) })),
    };
  });
}

/** 分区名 +（可选）学期短标签，例如「第三学年 · 下」。 */
export function semesterLabel(course: Pick<CourseSpec, 'section' | 'semester'>): string {
  const sectionLabel = sidebarSections[course.section].label;
  const short = course.semester ? SEMESTER_LABELS[course.semester] : undefined;
  return short ? `${sectionLabel} · ${short}` : sectionLabel;
}

/**
 * 判断一篇文档是否属于这门课的讲义范围：
 * 优先看 `data.courseId`，迁移早期没写 courseId 的文档退回「落地页链接前缀」。
 */
function isCourseDoc(
  course: Pick<CourseSpec, 'id' | 'landingId'>,
  doc: HomeLibraryDoc,
  landingHref?: string,
): boolean {
  // 课程首页和子目录的索引都不参与讲义计数。
  if (doc.id === course.landingId || INDEX_FILE.test(doc.id)) return false;
  if (doc.data.draft || doc.data.legacy || doc.data.stub) return false;
  const courseId = doc.data.courseId;
  if (courseId) return courseId === course.id;
  if (!landingHref) return false;
  return doc.href === landingHref || doc.href.startsWith(`${landingHref}/`);
}

/** 书架概览只统计课程与正式讲义。杂项仍在书架上，金曲和版本记录不计入教学内容。 */
export function libraryStats(
  courses: readonly Pick<CourseSpec, 'id' | 'section' | 'landingId'>[],
  docs: readonly HomeLibraryDoc[],
) {
  const subjects = courses.filter((course) => course.section !== 'misc');
  const landings = new Map(docs.map((doc) => [doc.id, doc.href]));
  let lectures = 0;
  let words = 0;
  for (const doc of docs) {
    if (!subjects.some((course) => isCourseDoc(course, doc, landings.get(course.landingId)))) continue;
    lectures++;
    words += getReadingStats(doc).words;
  }
  return { courses: subjects.length, lectures, words };
}

/**
 * 课程卡的统计文案：`N 篇讲义`（金曲为 `N 篇收录`，更新日志固定 `版本记录`），
 * 统计范围内出现更新时间时追加 ` · 更新 YYYY-MM`。
 */
export function courseSummary(
  course: Pick<CourseSpec, 'id' | 'landingId'>,
  docs: readonly HomeLibraryDoc[],
  landingHref?: string,
): CourseSummary {
  const scoped = docs.filter((doc) => isCourseDoc(course, doc, landingHref));
  let updatedAt: Date | undefined;
  for (const doc of scoped) {
    const value = validDate(doc.data.updatedAt);
    if (value && (!updatedAt || value.getTime() > updatedAt.getTime())) updatedAt = value;
  }
  const count = scoped.length;
  // 更新日志没有归属讲义，计数恒为 0，因此这里只会得到「版本记录」。
  const base = course.id === 'changelog'
    ? '版本记录'
    : course.id === 'golden-songs'
      ? `${count} 篇收录`
      : `${count} 篇讲义`;
  return { count, updatedAt, text: updatedAt ? `${base} · 更新 ${formatMonth(updatedAt)}` : base };
}

/**
 * 「近期更新」：只收课程讲义（有 courseId、非演示分区、非 legacy / stub、非落地页），
 * 按更新时间倒序取前 `limit` 条。更新日志与没有 updatedAt 的文档都不进来。
 */
export function recentNotes(docs: readonly HomeLibraryDoc[], limit = DEFAULT_RECENT_LIMIT): RecentNote[] {
  const entries: { doc: HomeLibraryDoc; updatedAt: Date }[] = [];
  for (const doc of docs) {
    const { courseId, section, legacy, stub, draft } = doc.data;
    if (!courseId || courseId === 'changelog') continue;
    if (NON_COURSE_SECTIONS.has(section)) continue;
    if (draft || legacy || stub) continue;
    if (INDEX_FILE.test(doc.id)) continue;
    const updatedAt = validDate(doc.data.updatedAt);
    if (!updatedAt) continue;
    entries.push({ doc, updatedAt });
  }
  entries.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || a.doc.id.localeCompare(b.doc.id));
  return entries.slice(0, Math.max(0, limit)).map(({ doc, updatedAt }) => ({
    id: doc.id,
    href: doc.href,
    title: doc.data.title,
    category: doc.data.category,
    date: formatDay(updatedAt),
    updatedAt,
    minutes: getReadingStats(doc).minutes,
  }));
}
