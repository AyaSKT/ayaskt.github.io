/**
 * 课程索引的唯一数据来源：把手写分组或 content collection 的文档解析成
 * 组件可以直接渲染的卡片结构。
 *
 * 本文件不 import 任何 `astro:*` 运行期模块，只借用 `astro` 的 ImageMetadata
 * 类型，因此可以在 node:test 里直接调用。
 */
import type { ImageMetadata } from 'astro';
import type { CourseSpec } from '../data/courses';
import type { DocSection } from '../config/site';
import { extractDocPlainText } from './doc-text';

/** 封面既可以是 content collection 解析出的图片资源，也可以是现成的 URL。 */
export type ContentImageSource = ImageMetadata | string;

/** 手写分组里的一项：只有 id 必填，其余字段覆盖文档自身的元信息。 */
export interface CourseItem {
  /** content collection 的文档 id，例如 `syntax/markdown-guide.md`。 */
  id: string;
  /** 覆盖文档标题。 */
  title?: string;
  /** 标题下的小字副标题，通常写一行英文，用来补足中文标题没说的范围。 */
  subtitle?: string;
  /** 覆盖摘要；通常写一句课程定位，而不是复用正文首段。 */
  note?: string;
  /** 覆盖封面；与 hideCover 同时出现时以 hideCover 为准。 */
  cover?: ContentImageSource;
  /** 这一张卡片不要封面。 */
  hideCover?: boolean;
  /** 卡片角标的短代码，例如 'CC'；缺省时沿用两位补零的序号。 */
  code?: string;
}

export interface CourseGroup {
  title: string;
  description?: string;
  items: CourseItem[];
}

export interface CourseIndexOptions {
  /** 自动聚合模式下的分区，默认 `notes`。 */
  section?: DocSection;
  /** 自动聚合模式下只看这一个分类；给了它就只产出一组。 */
  category?: string;
  /** 自动聚合模式下额外排除的文档 id。 */
  excludeIds?: string[];
  /** 显式开启才自动提取文档摘要。设为 false 时也隐藏手写的 note。 */
  showPreview?: boolean;
  /** 关掉全部封面。 */
  hideCover?: boolean;
}

/**
 * 组件 Props：手写分组与自动聚合互斥。
 * 走 `groups` 时不许再传 section / category，否则两种口径会打架。
 */
export type CourseIndexProps = (
  | { groups: CourseGroup[]; section?: never; category?: never }
  | { groups?: never; section?: DocSection; category?: string }
) & CourseIndexOptions;

export interface ResolvedCourseItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  preview?: string;
  cover?: ContentImageSource;
  code?: string;
  number: number;
}

export interface ResolvedCourseGroup {
  title: string;
  description?: string;
  items: ResolvedCourseItem[];
}

/** 解析只需要这些字段；`DocWithRoute` 天然满足。 */
export interface CourseDocLike {
  id: string;
  href: string;
  body?: string;
  filePath?: string;
  data: {
    title: string;
    titleEn?: string;
    subtitle?: string;
    badge?: string;
    draft?: boolean;
    legacy?: boolean;
    stub?: boolean;
    description?: string;
    category?: string;
    section?: string;
    order?: number;
    cover?: ContentImageSource;
  };
}

/** 与 src/content.config.ts 的 order 默认值保持一致。 */
const DEFAULT_ORDER = 100;
const PREVIEW_ELLIPSIS = '…';
const WHITESPACE = /\s+/g;
/** 组内标题排序：中文与数字按自然序，`第 2 讲` 排在 `第 10 讲` 前面。 */
const TITLE_COLLATOR = new Intl.Collator('zh-CN', { numeric: true });
/** 目录落地页的两种写法（id 保留扩展名）。 */
const LANDING_SUFFIXES = ['index.md', 'index.mdx'] as const;
const UNCATEGORIZED = '未分类';

/** 目录落地页不是课程，只有它下面的文档才算。 */
function isLandingDoc(id: string): boolean {
  const normalized = id.replace(/\\/g, '/').toLowerCase();
  if (LANDING_SUFFIXES.some((suffix) => normalized.split('/').at(-1) === suffix)) return true;
  return normalized.slice(normalized.lastIndexOf('/') + 1) === 'index';
}

/**
 * 卡片摘要：优先用 frontmatter 的 description，否则把正文压成纯文本。
 * 折叠空白后按码点截断，避免把代理对（emoji、生僻字）切成半个字符。
 */
export function getDocPreview(doc: CourseDocLike, maxLength = 140): string {
  // 非正数与 NaN 一律返回空串，省掉后面整段正文解析。
  if (!(maxLength > 0)) return '';
  const description = doc.data.description?.trim();
  const source = description || extractDocPlainText(doc.body ?? '', doc.filePath ?? doc.id);
  const text = source.replace(WHITESPACE, ' ').trim();
  const characters = Array.from(text);
  if (characters.length <= maxLength) return text;
  return `${characters.slice(0, Math.floor(maxLength)).join('')}${PREVIEW_ELLIPSIS}`;
}

/** 手写分组：按 item.id 精确匹配文档，缺文档直接抛错，不静默降级。 */
function resolveExplicitGroup(
  byId: ReadonlyMap<string, CourseDocLike>,
  group: CourseGroup,
  hideCover: boolean | undefined,
  showPreview: boolean | undefined,
): ResolvedCourseGroup {
  const items = group.items.map((item, index): ResolvedCourseItem => {
    const doc = byId.get(item.id);
    if (!doc) {
      const course = item.title ?? item.id;
      throw new Error(
        `[course-index] 分组「${group.title}」里的课程「${course}」找不到文档 id：${item.id}`,
      );
    }
    const coverHidden = item.hideCover ?? hideCover ?? false;
    const cover = coverHidden ? undefined : item.cover ?? doc.data.cover;
    return {
      id: item.id,
      title: item.title ?? doc.data.title,
      subtitle: item.subtitle,
      href: doc.href,
      preview: showPreview === false ? undefined : item.note ?? (showPreview ? getDocPreview(doc) : undefined),
      cover,
      code: item.code,
      // 组内顺序即书写顺序，不做任何排序。
      number: index + 1,
    };
  });
  return { title: group.title, description: group.description, items };
}

/** 自动聚合的组内排序：order 升序 → 自然标题 → id 兜底。 */
function compareAutomatic(a: CourseDocLike, b: CourseDocLike): number {
  return (a.data.order ?? DEFAULT_ORDER) - (b.data.order ?? DEFAULT_ORDER)
    || TITLE_COLLATOR.compare(a.data.title, b.data.title)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

function categoryOf(doc: CourseDocLike): string {
  return doc.data.category?.trim() || UNCATEGORIZED;
}

/** 自动聚合：按分区（可再收窄到分类）取文档，目录落地页与当前页都排除。 */
function aggregateGroups(
  docs: readonly CourseDocLike[],
  props: CourseIndexProps,
  currentHref: string | undefined,
): ResolvedCourseGroup[] {
  const section = props.section ?? 'notes';
  const excluded = new Set(props.excludeIds ?? []);
  const buckets = new Map<string, CourseDocLike[]>();

  for (const doc of docs) {
    if (doc.data.section !== section || doc.data.draft || doc.data.legacy || doc.data.stub) continue;
    if (props.category && doc.data.category !== props.category) continue;
    if (currentHref && doc.href === currentHref) continue;
    if (isLandingDoc(doc.id) || excluded.has(doc.id)) continue;
    // 组顺序 = 首个成员的出现顺序，Map 的插入序天然就是它。
    const key = props.category ?? categoryOf(doc);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(doc);
    else buckets.set(key, [doc]);
  }

  return [...buckets].map(([title, bucket]): ResolvedCourseGroup => {
    const sorted = [...bucket].sort(compareAutomatic);
    return {
      title,
      items: sorted.map((doc, index): ResolvedCourseItem => ({
        id: doc.id,
        title: doc.data.title,
        href: doc.href,
        preview: props.showPreview ? getDocPreview(doc) : undefined,
        cover: props.hideCover === true ? undefined : doc.data.cover,
        number: index + 1,
      })),
    };
  });
}

/**
 * 组件层唯一入口：手写分组按书写顺序解析，否则按 section / category 自动聚合。
 * `currentHref` 用来把当前页从自动聚合里摘掉，避免索引里出现“自己”。
 */
export function resolveCourseGroups(
  docs: readonly CourseDocLike[],
  props: CourseIndexProps,
  currentHref?: string,
): ResolvedCourseGroup[] {
  const byId = new Map<string, CourseDocLike>();
  for (const doc of docs) {
    if (!byId.has(doc.id)) byId.set(doc.id, doc);
  }
  // 先取出 groups，闭包里就不用再依赖 props 的联合类型收窄。
  const groups = props.groups;
  if (groups) return groups.map((group) => resolveExplicitGroup(byId, group, props.hideCover, props.showPreview));
  return aggregateGroups(docs, props, currentHref);
}

/** 课程首页沿用已有的双语卡片与章节名。收录和顺序只看已发布的课程树。 */
export function managedCourseGroups(
  course: CourseSpec,
  docs: readonly CourseDocLike[],
  presets: readonly CourseGroup[] = [],
): CourseGroup[] {
  const byId = new Map(docs.map(doc => [doc.id, doc]));
  const custom = new Map<string, { group: CourseGroup; item: CourseItem }>();
  const byFolder = new Map<string, CourseGroup | null>();
  const folder = (id: string) => id.slice(0, id.lastIndexOf('/'));
  for (const group of presets) {
    for (const item of group.items) {
      custom.set(item.id, { group, item });
      const key = folder(item.id);
      // 同一目录跨多个主题时，不猜测新讲义的主题归属。
      if (!byFolder.has(key)) byFolder.set(key, group);
      else if (byFolder.get(key) !== group) byFolder.set(key, null);
    }
  }
  const result = new Map<string, CourseGroup>();
  function walk(nodes: typeof course.children, sections: string[] = []) {
    for (const node of nodes) {
      if (node.kind === 'group') {
        const overview = node.label.endsWith('课程总览') || node.label === course.title;
        walk(node.children, overview ? sections : [...sections, node.label]);
        continue;
      }
      const doc = byId.get(node.id);
      if (!doc || doc.data.legacy || doc.data.stub || doc.data.draft || isLandingDoc(doc.id)) continue;
      const preset = custom.get(doc.id);
      const group = preset?.group ?? byFolder.get(folder(doc.id));
      const title = group?.title ?? (sections.join(' · ') || (presets.length ? '补充笔记' : '课程笔记'));
      const bucket = result.get(title) ?? { title, description: group?.description, items: [] };
      const lecture = /(?:^|[-/])lecture-?(\d+[a-z]?(?:-\d+[a-z]?)*)(?=[-.])/i.exec(doc.id);
      const number = lecture?.[1].replace(/^\d+/, value => value.padStart(2, '0'));
      bucket.items.push(preset?.item ?? {
        id: doc.id, title: node.label ?? doc.data.title, subtitle: doc.data.titleEn ?? doc.data.subtitle,
        code: doc.data.badge || (number ? 'Lecture ' + number : undefined),
      });
      result.set(title, bucket);
    }
  }
  walk(course.children);
  return [...result.values()];
}
