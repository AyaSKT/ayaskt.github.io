/**
 * 课程级导航：把 `src/data/courses.ts` 的声明式课程结构与文档集合拼成
 * 这个站点真正要用的「作用域树 + 完整面包屑 + 课程内上一篇 / 下一篇」。
 *
 * 纯函数模块：不 import 任何 `astro:*` 运行期模块，也不 import `lib/docs`
 * （那里会拉起内容层运行时），因此 `node:test` 可以直接调用。
 */
import { sidebarSections } from '../config/site';
import type { CourseNode, CourseSpec } from '../data/courses';
import { docHref, sourceToRoute } from './doc-routes';
import {
  getPrevNextDocs,
  getSidebarTree,
  getTreePath,
  type DocSummary,
  type DocTreeNode,
  type DocTreeSource,
} from './doc-tree';

/** 面包屑的一项：最后一项是当前页，按惯例不带链接。 */
export interface CourseBreadcrumbItem {
  label: string;
  href?: string;
}

/** 单篇文档的导航数据，正好对应 DocsLayout 需要的四个 props。 */
export interface CourseNavigationPage {
  /** 该文档所在作用域的树：课程切片只含这一门课，未归属课程的文档回退到分区树。 */
  tree: DocTreeNode[];
  /** 分区 → 课程 → 分组 → 讲义，最后一项是当前页。 */
  breadcrumb: CourseBreadcrumbItem[];
  prev?: DocSummary;
  next?: DocSummary;
}

export interface CourseNavigation {
  /** 文档 id → 导航数据；每篇已发布文档都有一条。 */
  pages: Map<string, CourseNavigationPage>;
  /** 课程 id → 该课程的作用域树（根节点就是课程首页）。 */
  trees: Map<string, DocTreeNode[]>;
  /** 未归属任何课程、回退到分区树的文档 id。 */
  fallbackIds: string[];
}

/** 虚拟分组节点的 id 前缀：`group:<courseId>:<groupId>`。 */
export const COURSE_GROUP_PREFIX = 'group:';

/** 课程首页的链接：优先取文档自身的 href，文档还没落地时按 id 推导，避免出现空链接。 */
function landingHref(course: CourseSpec, doc: DocTreeSource | undefined): string {
  return doc?.href ?? docHref(sourceToRoute(course.landingId));
}

/** 课程内的节点：显式顺序即书写顺序，因此 order 直接取同级下标，任何人重排都稳定。 */
function buildCourseNodes(
  course: CourseSpec,
  nodes: readonly CourseNode[],
  byId: ReadonlyMap<string, DocTreeSource>,
  stubs: DocTreeSource[],
): DocTreeNode[] {
  return nodes.flatMap((node, index): DocTreeNode[] => {
    if (node.kind === 'group') {
      const children = buildCourseNodes(course, node.children, byId, stubs);
      if (!children.length) return [];
      return [{
        id: `${COURSE_GROUP_PREFIX}${course.id}:${node.id}`,
        label: node.label,
        order: index,
        section: course.section,
        directory: true,
        children,
      }];
    }
    const doc = byId.get(node.id);
    // 课程数据与文档对不上时先跳过，交给迁移脚本的校验去报错，页面不因此整站失败。
    if (!doc) return [];
    if (doc.data.stub) {
      stubs.push(doc);
      return [];
    }
    return [{
      id: doc.id,
      label: node.label ?? doc.data.title,
      href: doc.href,
      badge: doc.data.badge,
      order: index,
      section: course.section,
      directory: false,
      children: [],
    }];
  });
}

/** 一门课程的作用域树：单根节点，children 严格按 courses.ts 的顺序与嵌套展开。 */
function buildCourseTree(
  course: CourseSpec,
  byId: ReadonlyMap<string, DocTreeSource>,
  stubs: DocTreeSource[],
): DocTreeNode {
  // 迁移时带入的课程总览已经由课程根节点承担，只提升这层的子项。
  const groups = course.children.flatMap((node) =>
    node.kind === 'group' && (node.label.endsWith('课程总览') || node.label === course.title)
      ? node.children : [node]);
  const children = buildCourseNodes(course, groups, byId, stubs);
  return {
    id: course.landingId,
    label: course.title,
    href: landingHref(course, byId.get(course.landingId)),
    order: course.order,
    section: course.section,
    directory: children.length > 0,
    children,
  };
}

/** 树里的文档 id：只有真正对应文档的节点（分组节点是虚拟的）才算认领。 */
function collectClaimed(node: DocTreeNode, byId: ReadonlyMap<string, DocTreeSource>, into: Set<string>): void {
  if (byId.has(node.id)) into.add(node.id);
  for (const child of node.children) collectClaimed(child, byId, into);
}

/** 分区层级的面包屑：分区落地页存在时才带链接，避免指向不存在的页面。 */
function sectionCrumb(
  course: CourseSpec,
  byRoute: ReadonlyMap<string, DocTreeSource>,
): CourseBreadcrumbItem {
  const landing = byRoute.get(course.section);
  const label = sidebarSections[course.section].label;
  return landing ? { label, href: landing.href } : { label };
}

/** 课程内的每篇讲义：树固定是这门课，面包屑补齐分组链路，前后篇不跨课程。 */
function collectCoursePages(
  root: DocTreeNode,
  courseDocs: readonly DocTreeSource[],
  sectionBreadcrumb: CourseBreadcrumbItem,
  pages: Map<string, CourseNavigationPage>,
): void {
  const tree = [root];
  // 课程首页：面包屑只到「分区 → 课程」。
  if (root.href) {
    pages.set(root.id, {
      tree,
      breadcrumb: [sectionBreadcrumb, { label: root.label }],
      ...getPrevNextDocs(courseDocs, root.id, tree),
    });
  }

  /** `trail` 是当前节点的祖先链路；分组节点没有 href，链路里也就不带链接。 */
  const walk = (node: DocTreeNode, trail: readonly CourseBreadcrumbItem[]): void => {
    if (node.href) {
      pages.set(node.id, {
        tree,
        breadcrumb: [...trail, { label: node.label }],
        ...getPrevNextDocs(courseDocs, node.id, tree),
      });
    }
    const nextTrail = [...trail, { label: node.label, href: node.href }];
    for (const child of node.children) walk(child, nextTrail);
  };

  const base: CourseBreadcrumbItem[] = [sectionBreadcrumb, { label: root.label, href: root.href }];
  for (const child of root.children) walk(child, base);
}

/** 未归属任何课程的文档：完全复用原有分区树、树路径与前后篇逻辑。 */
function collectFallbackPages(
  fallbackDocs: readonly DocTreeSource[],
  pages: Map<string, CourseNavigationPage>,
): void {
  if (!fallbackDocs.length) return;
  const tree = getSidebarTree(fallbackDocs);
  for (const doc of fallbackDocs) {
    const trail = getTreePath(tree, doc.id);
    const breadcrumb: CourseBreadcrumbItem[] = trail.map((node, index) => (
      index === trail.length - 1 || !node.href
        ? { label: node.label }
        : { label: node.label, href: node.href }
    ));
    pages.set(doc.id, {
      tree,
      breadcrumb: breadcrumb.length ? breadcrumb : [{ label: doc.data.title }],
      ...getPrevNextDocs(fallbackDocs, doc.id, tree),
    });
  }
}

/**
 * 建全站导航：一门课程一份作用域树，课程之间互不越界；
 * 不在任何课程里的文档（指南、语法、杂项更新日志……）留在分区树里，
 * 因此示范页永远只看得到示范页，不会被 200 篇迁移课程混进来。
 */
export function buildCourseNavigation(
  docs: readonly DocTreeSource[],
  courses: readonly CourseSpec[] = [],
): CourseNavigation {
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const byRoute = new Map(docs.map((doc) => [doc.route, doc]));
  const pages = new Map<string, CourseNavigationPage>();
  const trees = new Map<string, DocTreeNode[]>();
  const claimed = new Set<string>();

  for (const course of courses) {
    const stubs: DocTreeSource[] = [];
    const root = buildCourseTree(course, byId, stubs);
    trees.set(course.id, [root]);
    collectClaimed(root, byId, claimed);
    const courseDocs = docs.filter((doc) => claimed.has(doc.id));
    const section = sectionCrumb(course, byRoute);
    collectCoursePages(root, courseDocs, section, pages);
    // 占位页仍可通过原网址访问，但不进入目录、前后篇或其他分区的兜底树。
    for (const stub of stubs) {
      claimed.add(stub.id);
      pages.set(stub.id, {
        tree: [root],
        breadcrumb: [section, { label: root.label, href: root.href }, { label: stub.data.title }],
      });
    }
  }

  const fallbackDocs = docs.filter((doc) => !claimed.has(doc.id));
  collectFallbackPages(fallbackDocs, pages);

  return { pages, trees, fallbackIds: fallbackDocs.map((doc) => doc.id) };
}
