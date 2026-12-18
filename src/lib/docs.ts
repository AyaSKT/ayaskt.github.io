import { getCollection, type CollectionEntry } from 'astro:content';
import { sectionOrder, site } from '../config/site';
import { buildLibrary } from './course-catalog';
import { noteDates } from './note-dates';
import { docHref, sourceToRoute } from './doc-routes';

// 树的类型与构建函数都在 lib/doc-tree：那里不碰 `astro:content`，课程级导航也能复用。
export { getPrevNextDocs, getSidebarTree, getTreePath } from './doc-tree';
export type { DocNeighbours, DocSummary, DocTreeNode, DocTreeSource } from './doc-tree';

type Doc = CollectionEntry<'docs'>;

/**
 * 带站点路由元数据的文档：`route` 是 `/docs` 之后的那一段（根文档为空串），
 * `href` 是完整链接。全站只认这两个字段，不在别处拼接 `/docs/${id}`。
 */
export type DocWithRoute = Doc & { route: string; href: string; courseTitle?: string; generated?: boolean };

const COLLATOR = new Intl.Collator('zh-CN', { numeric: true });

/** 源文件 id → 站点路由。所有调用方都经过这里，避免各处重复推导。 */
export function getDocRoute(doc: { id: string }): string {
  return sourceToRoute(doc.id);
}

/** 源文件 id → 站点链接（`/docs` 或 `/docs/...`）。 */
export function getDocHref(doc: { id: string }): string {
  return docHref(getDocRoute(doc));
}

function compareDocs(a: DocWithRoute, b: DocWithRoute): number {
  return sectionOrder.indexOf(a.data.section) - sectionOrder.indexOf(b.data.section)
    || COLLATOR.compare(a.route, b.route);
}

function assertUniqueRoutes(docs: readonly DocWithRoute[]): void {
  const idsByRoute = new Map<string, string[]>();
  for (const doc of docs) {
    const ids = idsByRoute.get(doc.route);
    if (ids) ids.push(doc.id);
    else idsByRoute.set(doc.route, [doc.id]);
  }
  const conflicts = [...idsByRoute].filter(([, ids]) => ids.length > 1);
  if (!conflicts.length) return;
  const detail = conflicts
    .map(([route, ids]) => `${docHref(route)}（${ids.join(' / ')}）`)
    .join('；');
  throw new Error(`[docs] 存在重复路由，无法生成静态路径：${detail}`);
}

async function loadLibrary() {
  const entries = await getCollection('docs', ({ data }) => !data.draft);
  const sources = entries.map((doc): DocWithRoute => {
    const route = getDocRoute(doc);
    return { ...doc, route, href: docHref(route) };
  }).sort(compareDocs);
  const undated = sources.filter(doc => !doc.data.updatedAt && !/(^|\/)index\.mdx?$/i.test(doc.id));
  const library = buildLibrary(sources, noteDates(undated.map(doc => doc.id)));
  assertUniqueRoutes(library.docs);
  library.docs.sort(compareDocs);
  return library;
}

// 静态构建的所有页面共享一次扫描。开发时每次读取当前集合，新增和删除无需重启。
let snapshot: ReturnType<typeof loadLibrary> | undefined;
export function getLibrary() {
  if (import.meta.env.DEV) return loadLibrary();
  return snapshot ??= loadLibrary();
}

export async function getAllDocs(): Promise<DocWithRoute[]> {
  return (await getLibrary()).docs;
}

export function getEditUrl(doc: Doc) {
  const { url, branch, docsDirectory } = site.repository;
  if (!url || !doc.filePath) return;
  const relativePath = doc.filePath.replace(/^\.\//, '');
  if (!relativePath.startsWith(`${docsDirectory}/`)) return;
  return `${url.replace(/\/$/, '')}/edit/${encodeURIComponent(branch)}/${relativePath.split('/').map(encodeURIComponent).join('/')}`;
}

/** 阅读统计与日期格式化统一由 lib/reading-meta 提供，这里原样转发，调用方不必改导入路径。 */
export { estimateReadingStats, getReadingStats, formatUpdatedDate } from './reading-meta';
export type { ReadingMeta, ReadingStats } from './reading-meta';
