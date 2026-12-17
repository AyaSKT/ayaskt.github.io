import type { MarkdownHeading } from 'astro';

export interface DocTocOptions {
  courseId?: string;
  /** 单篇文档的上限优先于课程默认值。 */
  maxDepth?: number;
  /** 按 slug 或完整标题排除条目。 */
  exclude?: readonly string[];
}

export interface DocsTocHeading {
  /** 可见的父标题数量，根节点为 0。 */
  level: number;
  slug: string;
  text: string;
}

function courseDepth(courseId?: string): number {
  // gp-blogs 的 early/EP 还包含迁移后独立成课的 MS_Review_Notes。
  switch (courseId) {
    case 'ep':
    case 'ms':
    case 'cad':
      return 6;
    case 'it':
    case 'epmf':
    case 'ccd':
      return 3;
    default:
      return 2;
  }
}

const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();

/** 按正文顺序保留平铺链接，跳级标题只在最近的可见父标题下缩进一层。 */
export function buildDocToc(
  headings: readonly MarkdownHeading[],
  { courseId, maxDepth = courseDepth(courseId), exclude = [] }: DocTocOptions = {},
): DocsTocHeading[] {
  const excluded = new Set(exclude.map(normalize).filter(Boolean));
  const parents: number[] = [];
  const items: DocsTocHeading[] = [];
  for (const { depth, slug, text } of headings) {
    while (parents.length && parents[parents.length - 1] >= depth) parents.pop();
    if (depth < 2 || depth > maxDepth || !slug || excluded.has(slug) || excluded.has(normalize(text))) continue;
    items.push({ level: parents.length, slug, text });
    parents.push(depth);
  }
  return items;
}
