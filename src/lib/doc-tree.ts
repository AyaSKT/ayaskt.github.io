/**
 * 文档树的纯函数模块：侧边栏树、树路径、上一篇 / 下一篇。
 *
 * 这里刻意不 import `astro:content`：`lib/docs` 与 `lib/course-navigation` 共用这份逻辑，
 * 后者要在 node:test 里直接调用，不能被内容层的运行期依赖拖下水。
 * 入参只要求结构兼容 `DocWithRoute`，字段比它少也不会影响这里的行为。
 */
import { sectionOrder, sidebarSections, type DocSection } from '../config/site';
import { docHref } from './doc-routes';

/** 侧边栏、面包屑、上一篇 / 下一篇共用的树节点。目录节点自身也可能带落地页。 */
export interface DocTreeNode {
  id: string;
  label: string;
  href?: string;
  badge?: string;
  order: number;
  section: DocSection;
  directory: boolean;
  children: DocTreeNode[];
}

/** 列表项与前后篇共用的文档摘要。 */
export interface DocSummary {
  id: string;
  title: string;
  description: string;
  badge?: string;
  href: string;
}

export interface DocNeighbours {
  prev?: DocSummary;
  next?: DocSummary;
}

/** 建树只需要这些字段；`DocWithRoute` 天然满足。 */
export interface DocTreeSource {
  id: string;
  route: string;
  href: string;
  data: {
    title: string;
    description?: string;
    badge?: string;
    section: string;
    order?: number;
    draft?: boolean;
    stub?: boolean;
  };
}

const COLLATOR = new Intl.Collator('zh-CN', { numeric: true });
const FALLBACK_ORDER = 100;
const SECTION_NODE_PREFIX = 'section:';
const DIRECTORY_NODE_PREFIX = 'dir:';

/** 树的构建中间态：按路径分段聚合文档，最后再落成 DocTreeNode。 */
interface RouteBranch {
  segment: string;
  route: string;
  doc?: DocTreeSource;
  branches: Map<string, RouteBranch>;
}

function compareNodes(a: DocTreeNode, b: DocTreeNode): number {
  return a.order - b.order
    || COLLATOR.compare(a.label, b.label)
    || (a.href ?? '').localeCompare(b.href ?? '');
}

function minOrder(nodes: readonly DocTreeNode[]): number {
  return nodes.reduce((lowest, node) => Math.min(lowest, node.order), Number.POSITIVE_INFINITY);
}

/** 有 frontmatter 用自身 order，纯目录退化为子节点最小 order。 */
function nodeOrder(doc: DocTreeSource | undefined, children: readonly DocTreeNode[]): number {
  if (doc) return doc.data.order ?? FALLBACK_ORDER;
  const lowest = minOrder(children);
  return Number.isFinite(lowest) ? lowest : FALLBACK_ORDER;
}

/** 文档自己的 route 才是链接来源；目录节点的 route 只用于生成稳定 id。 */
function toNode(branch: RouteBranch, section: DocSection): DocTreeNode {
  const doc = branch.doc;
  const children = [...branch.branches.values()]
    .map((child) => toNode(child, section))
    .sort(compareNodes);
  return {
    id: doc?.id ?? `${DIRECTORY_NODE_PREFIX}${branch.route}`,
    label: doc?.data.title ?? branch.segment,
    href: doc ? docHref(doc.route) : undefined,
    badge: doc?.data.badge,
    order: nodeOrder(doc, children),
    section,
    directory: children.length > 0,
    children,
  };
}

/** 把一个分区的文档按 `route` 分段插成多层树，分区落地页从 children 里剔除。 */
function buildSectionChildren(
  section: DocSection,
  docs: readonly DocTreeSource[],
  landing: DocTreeSource | undefined,
): DocTreeNode[] {
  const root: RouteBranch = { segment: '', route: section, branches: new Map() };
  for (const doc of docs) {
    if (doc === landing) continue;
    const segments = doc.route.split('/').filter(Boolean);
    if (segments[0] === section) segments.shift();
    let cursor = root;
    for (const segment of segments) {
      let next = cursor.branches.get(segment);
      if (!next) {
        next = { segment, route: `${cursor.route}/${segment}`, branches: new Map() };
        cursor.branches.set(segment, next);
      }
      cursor = next;
    }
    cursor.doc = doc;
  }
  return [...root.branches.values()].map((branch) => toNode(branch, section)).sort(compareNodes);
}

/**
 * 侧边栏树：每个分区一个根节点（`directory: true`，label 取分区名，
 * href 指向该分区的 `index.md` 落地页），其余文档按目录层级嵌套在 children 里。
 */
export function getSidebarTree(docs: readonly DocTreeSource[]): DocTreeNode[] {
  return sectionOrder.flatMap((section): DocTreeNode[] => {
    const sectionDocs = docs.filter((doc) => doc.data.section === section);
    if (!sectionDocs.length) return [];
    const landing = sectionDocs.find((doc) => doc.route === section);
    const children = buildSectionChildren(section, sectionDocs, landing);
    return [{
      id: landing?.id ?? `${SECTION_NODE_PREFIX}${section}`,
      label: sidebarSections[section].label,
      href: landing ? docHref(landing.route) : undefined,
      badge: landing?.data.badge,
      order: nodeOrder(landing, children),
      section,
      directory: true,
      children,
    }];
  });
}

/** 从分区根节点到目标节点的链路，供面包屑使用；找不到返回空数组。 */
export function getTreePath(tree: readonly DocTreeNode[], id: string): DocTreeNode[] {
  const path: DocTreeNode[] = [];
  const walk = (nodes: readonly DocTreeNode[]): boolean => {
    for (const node of nodes) {
      path.push(node);
      if (node.id === id || walk(node.children)) return true;
      path.pop();
    }
    return false;
  };
  return walk(tree) ? [...path] : [];
}

/** 深度优先展开：分区根节点本身（落地页）也是序列中的一篇。 */
export function flattenTree(tree: readonly DocTreeNode[]): DocTreeNode[] {
  const nodes: DocTreeNode[] = [];
  const walk = (items: readonly DocTreeNode[]): void => {
    for (const node of items) {
      nodes.push(node);
      walk(node.children);
    }
  };
  walk(tree);
  return nodes;
}

/**
 * 按树的 DFS 顺序取上一篇 / 下一篇。没有落地页的目录节点不是页面，跳过。
 * `tree` 可由调用方传入，避免在 getStaticPaths 里重复建树。
 */
export function getPrevNextDocs(
  docs: readonly DocTreeSource[],
  currentId: string,
  tree: readonly DocTreeNode[] = getSidebarTree(docs),
): DocNeighbours {
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const sequence = flattenTree(tree).flatMap((node): DocSummary[] => {
    const doc = node.href ? byId.get(node.id) : undefined;
    if (!doc) return [];
    return [{
      id: doc.id,
      title: doc.data.title,
      description: doc.data.description ?? '',
      badge: doc.data.badge,
      href: doc.href,
    }];
  });
  const index = sequence.findIndex(({ id }) => id === currentId);
  if (index === -1) return {};
  return {
    prev: index > 0 ? sequence[index - 1] : undefined,
    next: index < sequence.length - 1 ? sequence[index + 1] : undefined,
  };
}
