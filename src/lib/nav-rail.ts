/**
 * 导航轨（Navigation Rail）的数据模型：一级 7 项 + 右侧二级飞出菜单。
 *
 * 本文件是纯函数模块：不 import 任何 `astro:*` 运行期模块，也不 import `lib/docs`，
 * 文档入参只要求结构兼容 `DocWithRoute`，因此 `node:test` 可以直接用对象字面量调用。
 * 课程表非空时第二栏改成课程入口，否则完全沿用原来的分区逻辑。
 */
import type { DocSemester } from '../config/site';
import { site } from '../config/site';
import type { CourseExternalLink, CourseSpec } from '../data/courses';
import type { IconName } from './icons';

/** 展开二级飞出菜单的一级分区。 */
export type NavRailGroupId = 'year4' | 'year3' | 'early' | 'misc';

/** 点击即换页的一级直达项。 */
export type NavRailLinkId = 'home' | 'timeline' | 'lab';

export type NavRailItemId = NavRailLinkId | NavRailGroupId;

/** 构建菜单所需的文档结构：`DocWithRoute` 天然满足。 */
export interface NavRailDocLike {
  id: string;
  route: string;
  href: string;
  data: {
    section: string;
    /** 学段；缺省时按关键词归类。 */
    semester?: string;
    category?: string;
    title: string;
    order?: number;
    draft?: boolean;
    /** 所属课程 id；课程模式据此把笔记算到课程头上。 */
    courseId?: string;
    /** 迁移前的遗留文档：不计入课程的笔记数。 */
    legacy?: boolean;
    /** 迁移占位文档：不计入课程的笔记数。 */
    stub?: boolean;
  };
}

/** 飞出面板里的一条文档链接。 */
export interface NavRailMenuLink {
  id: string;
  title: string;
  href: string;
  category: string;
  order: number;
  /** 作用域：课程模式下就是课程首页，当前页按最长前缀匹配到它。 */
  scope?: string;
  /** 站外链接：新标签打开，不参与站内高亮。 */
  external?: boolean;
  /** 课程笔记数；大于 0 时替代分类文案。 */
  noteCount?: number;
}

/** 飞出面板里的一个分组块（第三学年秋 / 第一学年春 ……）。 */
export interface NavRailMenuSection {
  id: string;
  label: string;
  links: NavRailMenuLink[];
  /** 空组占位文案，避免出现空白区块或死链。 */
  emptyText?: string;
}

/** 一级直达项。 */
export interface NavRailDirectLink {
  kind: 'link';
  id: NavRailLinkId;
  label: string;
  href: string;
  icon: IconName;
}

/** 一级分组项：`links` 用于平铺面板（第四学年 / 杂项），`sections` 用于分组面板（第三学年 / 早期笔记）。 */
export interface NavRailGroupPanel {
  kind: 'group';
  id: NavRailGroupId;
  /** 一级按钮文字，例如「第四年」。 */
  label: string;
  /** 飞出面板大标题，例如「第四学年」。 */
  title: string;
  /** 分区落地页。 */
  href: string;
  icon: IconName;
  links: NavRailMenuLink[];
  sections: NavRailMenuSection[];
  /** 面板内链接总数（去重后），用于篇数胶囊。 */
  count: number;
  /** 头部胶囊的单位，缺省是「篇」；课程模式用「门课程」或「项」。 */
  unitLabel?: string;
}

export type NavRailMenuItem = NavRailDirectLink | NavRailGroupPanel;

/** 导航轨的完整菜单数据。 */
export interface NavRailMenuData {
  /** 一级项，顺序即 7 个入口的展示顺序。 */
  items: NavRailMenuItem[];
  /** 全菜单可达链接（一级项、面板平铺与分组链接，去重），供当前页高亮解析。 */
  hrefs: string[];
}

/** 当前页命中的一级项。 */
export interface NavRailActiveItem {
  /** 命中的一级项 id：透镜与高亮只认它。 */
  id: NavRailItemId;
  /** 一级项链接（直达页或分区落地页）。 */
  href: string;
  /** 命中的具体页面链接；面板内链接据此设置 aria-current。 */
  pageHref: string;
  /** 最长作用域命中的链接；只有课程模式的 scope 分支会带，子讲义页据此点亮课程入口。 */
  matchedHref?: string;
}

/** 与 src/content.config.ts 的 order 默认值保持一致。 */
const DEFAULT_ORDER = 100;
const EMPTY_SECTION_TEXT = '暂无已迁移笔记';
const UNCATEGORIZED = '未分类';

/** 中文自然序：`第 2 章` 排在 `第 10 章` 前面。 */
const TITLE_COLLATOR = new Intl.Collator('zh-CN', { numeric: true });

const GROUP_IDS: readonly NavRailGroupId[] = ['year4', 'year3', 'early', 'misc'];

/** 第三学年两个分块的固定顺序。 */
const YEAR3_SEMESTERS = ['year3-fall', 'year3-spring'] as const satisfies readonly DocSemester[];

/** 早期笔记的固定三组，顺序即面板里的展示顺序。 */
const EARLY_SEMESTERS = ['year1-spring', 'year2-fall', 'year2-spring'] as const satisfies readonly DocSemester[];

/** 第三学年秋的课程关键词：仅在文档未填 semester 时用于归类。 */
const YEAR3_FALL_KEYWORDS = ['CPS', 'IT', 'AIML'] as const;

/** 早期笔记各组的课程关键词：同样只在未填 semester 时生效。 */
const EARLY_KEYWORDS: Record<(typeof EARLY_SEMESTERS)[number], readonly string[]> = {
  'year1-spring': ['MS'],
  'year2-fall': ['CAD'],
  'year2-spring': ['EP'],
};

const EARLY_LABELS: Record<(typeof EARLY_SEMESTERS)[number], string> = {
  'year1-spring': '第一学年春',
  'year2-fall': '第二学年秋',
  'year2-spring': '第二学年春',
};

/** 学段标签：第三学年与早期笔记共用同一套块名。 */
const SEMESTER_LABELS: Record<DocSemester, string> = {
  ...EARLY_LABELS,
  'year3-fall': '第三学年秋',
  'year3-spring': '第三学年春',
};

/** 课程模式的分块占位：课程还没落地时不铺迁移前的旧笔记。 */
const COURSE_EMPTY_TEXT = '暂无课程';

/** 课程模式头部胶囊的单位：数课程的用「门课程」，数入口的用「项」。 */
const COURSE_UNIT = '门课程';
const ITEM_UNIT = '项';

/** 杂项面板的两个固定入口：即使文档尚未迁移过来也保持可点。 */
const MISC_FIXED_LINKS: readonly NavRailMenuLink[] = [
  { id: 'misc/golden-songs', title: '金曲', href: '/docs/misc/golden-songs', category: '杂项', order: 1 },
  { id: 'misc/changelog', title: '更新日志', href: '/docs/misc/changelog', category: '杂项', order: 2 },
];

type GroupMeta = Omit<NavRailGroupPanel, 'kind' | 'links' | 'sections' | 'count'>;

function normalizePath(path: string): string {
  const trimmed = String(path ?? '').replace(/\/+$/, '') || '/';
  try {
    return decodeURI(trimmed);
  } catch {
    return trimmed;
  }
}

function covers(scope: string, path: string): boolean {
  return path === scope || path.startsWith(`${scope}/`);
}

/**
 * 导航作用域是否覆盖某个路径：按完整路径段边界判断，
 * 因此 `/docs/year3/it-tools` 不会被 `/docs/year3/it` 误命中。
 */
export function navScopeCovers(scope: string, pathname: string): boolean {
  return covers(normalizePath(scope), normalizePath(pathname));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 路由里的词元：`year3/it-fundamentals` 拆成 `year3` / `it` / `fundamentals`。 */
function routeTokens(route: string): string[] {
  return route.split(/[^A-Za-z0-9]+/).filter(Boolean);
}

/**
 * 分类与标题里的课程缩写按区分大小写的词边界匹配：
 * `IT 工具链`、`CPS笔记` 命中（汉字不是 `\w`，词边界照样成立），而 `Use it carefully` 不命中。
 */
function hasAbbreviation(field: string, keyword: string): boolean {
  return new RegExp(`\\b${escapeRegExp(keyword)}\\b`).test(field);
}

/**
 * 关键词判定：路由词元只做不区分大小写的精确比对，分类与标题另走区分大小写的词边界匹配，
 * 避免英文小写词（`it`、`ms`）被当成课程缩写。
 */
function hasKeyword(doc: NavRailDocLike, keyword: string): boolean {
  const target = keyword.toLowerCase();
  if (routeTokens(doc.route).some((token) => token.toLowerCase() === target)) return true;
  return [doc.data.category ?? '', doc.data.title].some((field) => hasAbbreviation(field, keyword));
}

function matchesAny(doc: NavRailDocLike, keywords: readonly string[]): boolean {
  return keywords.some((keyword) => hasKeyword(doc, keyword));
}

/** 已发布、属于该分区、且不是分区落地页的文档。 */
function sectionDocs(docs: readonly NavRailDocLike[], section: string): NavRailDocLike[] {
  return docs.filter((doc) => !doc.data.draft
    && doc.data.section === section
    && doc.route !== section);
}

function toLink(doc: NavRailDocLike): NavRailMenuLink {
  return {
    id: doc.id,
    title: doc.data.title,
    href: doc.href,
    category: doc.data.category?.trim() || UNCATEGORIZED,
    order: doc.data.order ?? DEFAULT_ORDER,
  };
}

/** 排序：order 升序 → 中文自然序标题 → href。 */
function compareLinks(a: NavRailMenuLink, b: NavRailMenuLink): number {
  return a.order - b.order
    || TITLE_COLLATOR.compare(a.title, b.title)
    || a.href.localeCompare(b.href);
}

/** 按 href 去重，先出现的一条胜出。 */
function dedupeLinks(links: readonly NavRailMenuLink[]): NavRailMenuLink[] {
  const seen = new Set<string>();
  const unique: NavRailMenuLink[] = [];
  for (const link of links) {
    if (seen.has(link.href)) continue;
    seen.add(link.href);
    unique.push(link);
  }
  return unique;
}

function sortLinks(links: readonly NavRailMenuLink[]): NavRailMenuLink[] {
  return dedupeLinks(links).sort(compareLinks);
}

/** 落成面板：先把平铺链接与分组链接各自去重，再统计篇数。 */
function makePanel(
  meta: GroupMeta,
  links: readonly NavRailMenuLink[],
  sections: readonly NavRailMenuSection[],
): NavRailGroupPanel {
  const flat = dedupeLinks(links);
  const blocks = sections.map((section) => ({ ...section, links: dedupeLinks(section.links) }));
  const hrefs = new Set<string>();
  for (const link of flat) hrefs.add(link.href);
  for (const section of blocks) for (const link of section.links) hrefs.add(link.href);
  return { kind: 'group', ...meta, links: flat, sections: blocks, count: hrefs.size };
}

/** 第四学年：所有已发布笔记平铺，按 order → 标题 → href 排序。 */
function buildYear4Panel(docs: readonly NavRailDocLike[], meta: GroupMeta): NavRailGroupPanel {
  const links = sectionDocs(docs, 'year4').map(toLink);
  return makePanel(meta, sortLinks(links), []);
}

/**
 * 第三学年：固定秋 / 春两组。
 * 显式 semester 优先；未填时才用 CPS / IT / AIML 关键词判断秋季，其余全部归入春季。
 */
function buildYear3Panel(docs: readonly NavRailDocLike[], meta: GroupMeta): NavRailGroupPanel {
  const fall: NavRailMenuLink[] = [];
  const spring: NavRailMenuLink[] = [];
  for (const doc of sectionDocs(docs, 'year3')) {
    const semester = doc.data.semester?.trim();
    const toFall = semester === 'year3-fall'
      || (!semester && matchesAny(doc, YEAR3_FALL_KEYWORDS));
    (toFall ? fall : spring).push(toLink(doc));
  }
  const sections: NavRailMenuSection[] = [
    {
      id: 'year3-fall',
      label: '第三学年秋',
      links: sortLinks(fall),
      emptyText: EMPTY_SECTION_TEXT,
    },
    {
      id: 'year3-spring',
      label: '第三学年春',
      links: sortLinks(spring),
      emptyText: EMPTY_SECTION_TEXT,
    },
  ];
  return makePanel(meta, [], sections);
}

/**
 * 早期笔记：固定第一学年春（MS）、第二学年秋（CAD）、第二学年春（EP）三组。
 * 显式 semester 优先，未填时才按关键词归类；仍未命中的追加到「其他早期笔记」，不静默丢失。
 */
function buildEarlyPanel(docs: readonly NavRailDocLike[], meta: GroupMeta): NavRailGroupPanel {
  const buckets = new Map<string, NavRailMenuLink[]>(
    EARLY_SEMESTERS.map((semester): [string, NavRailMenuLink[]] => [semester, []]),
  );
  const others: NavRailMenuLink[] = [];
  for (const doc of sectionDocs(docs, 'early')) {
    const semester = doc.data.semester?.trim();
    const target = semester
      ? EARLY_SEMESTERS.find((id) => id === semester)
      : EARLY_SEMESTERS.find((id) => matchesAny(doc, EARLY_KEYWORDS[id]));
    const bucket = target ? buckets.get(target) : undefined;
    (bucket ?? others).push(toLink(doc));
  }
  const sections: NavRailMenuSection[] = EARLY_SEMESTERS.map((semester) => ({
    id: semester,
    label: EARLY_LABELS[semester],
    links: sortLinks(buckets.get(semester) ?? []),
    emptyText: EMPTY_SECTION_TEXT,
  }));
  if (others.length) {
    sections.push({
      id: 'early-others',
      label: '其他早期笔记',
      links: sortLinks(others),
      emptyText: EMPTY_SECTION_TEXT,
    });
  }
  return makePanel(meta, [], sections);
}

/** 杂项：金曲与更新日志固定在前，其余已发布文档按 order 追加。 */
function buildMiscPanel(docs: readonly NavRailDocLike[], meta: GroupMeta): NavRailGroupPanel {
  const fixedHrefs = new Set(MISC_FIXED_LINKS.map((link) => link.href));
  const others = sectionDocs(docs, 'misc')
    .map(toLink)
    .filter((link) => !fixedHrefs.has(link.href))
    .sort(compareLinks);
  return makePanel(meta, [...MISC_FIXED_LINKS, ...others], []);
}

/** 文档 id → 文档：课程首页优先取已落地文档的 href。 */
function indexDocs(docs: readonly NavRailDocLike[]): Map<string, NavRailDocLike> {
  return new Map(docs.map((doc): [string, NavRailDocLike] => [doc.id, doc]));
}

/** 课程排序：order 升序 → 中文自然序标题，同一 order 下也稳定。 */
function compareCourses(a: CourseSpec, b: CourseSpec): number {
  return a.order - b.order || TITLE_COLLATOR.compare(a.title, b.title);
}

/** 分区内的课程：按 order 排好；filter 已经给出副本，排序不动课程表本身。 */
function sectionCourses(catalog: readonly CourseSpec[], section: CourseSpec['section']): CourseSpec[] {
  return catalog.filter((course) => course.section === section).sort(compareCourses);
}

/**
 * 课程首页链接：优先用已落地文档的 href，文档还没迁移时按 id 推导。
 * 这里不 import `lib/doc-routes`：那个模块带着 `node:path`，而本文件会被导航轨的客户端岛打包。
 */
function courseLandingHref(course: CourseSpec, byId: ReadonlyMap<string, NavRailDocLike>): string {
  const landing = byId.get(course.landingId);
  if (landing) return landing.href;
  const route = course.landingId
    .replace(/\\/g, '/')
    .replace(/\.mdx?$/i, '')
    .replace(/\/index$/, '')
    .replace(/^\/+/, '');
  return route ? `/docs/${route}` : '/docs';
}

/** 落在作用域内、且不是作用域首页本身的文档。 */
function scopeDocs(docs: readonly NavRailDocLike[], scope: string): NavRailDocLike[] {
  const target = normalizePath(scope);
  return docs.filter((doc) => normalizePath(doc.href) !== target && navScopeCovers(target, doc.href));
}

/** 课程笔记数：课程首页、迁移前的遗留文档与占位文档都不计。 */
function countCourseNotes(docs: readonly NavRailDocLike[], scope: string): number {
  return scopeDocs(docs, scope).filter((doc) => !doc.data.legacy && !doc.data.stub && !/\/index\.mdx?$/.test(doc.id)).length;
}

/** 课程入口：一门课一行，副标题是该课的笔记数，作用域就落在课程首页上。 */
function toCourseLink(course: CourseSpec, href: string, noteCount: number): NavRailMenuLink {
  return {
    id: course.id,
    title: course.title,
    href,
    category: noteCount > 0 ? `${noteCount} 篇笔记` : course.category,
    order: course.order,
    scope: href,
    noteCount,
  };
}

/** 站外入口：href 用原始地址，order 收在课程之后的小序号上，保证紧跟自己那门课。 */
function toExternalLink(course: CourseSpec, link: CourseExternalLink, index: number): NavRailMenuLink {
  return {
    id: `${course.id}:${link.id}`,
    title: link.title,
    href: link.href,
    category: link.category,
    order: course.order + (index + 1) / 100,
    external: true,
  };
}

/** 学期分组块：课程入口按 order 升序；早期课程的站外链接紧跟所属课程。 */
function buildCourseSection(
  docs: readonly NavRailDocLike[],
  byId: ReadonlyMap<string, NavRailDocLike>,
  catalog: readonly CourseSpec[],
  section: CourseSpec['section'],
  semester: DocSemester,
): NavRailMenuSection {
  const courses = sectionCourses(catalog, section).filter((course) => course.semester === semester);
  const links: NavRailMenuLink[] = [];
  for (const course of courses) {
    const href = courseLandingHref(course, byId);
    links.push(toCourseLink(course, href, countCourseNotes(docs, href)));
    if (section !== 'early') continue;
    for (const [index, external] of (course.externalLinks ?? []).entries()) {
      links.push(toExternalLink(course, external, index));
    }
  }
  return {
    id: semester,
    label: SEMESTER_LABELS[semester],
    links: dedupeLinks(links),
    emptyText: COURSE_EMPTY_TEXT,
  };
}

/** 独立笔记通过索引进入，子目录沿用同一高亮范围。 */
function courseMiscLinks(docs: readonly NavRailDocLike[]): NavRailMenuLink[] {
  const [songs, changelog] = MISC_FIXED_LINKS;
  const noteCount = scopeDocs(docs, songs.href).length;
  const notes = docs.find(doc => doc.route === 'notes');
  return [
    {
      ...songs,
      category: noteCount > 0 ? `${noteCount} 首` : songs.category,
      scope: songs.href,
      noteCount,
    },
    { ...changelog },
    ...(notes ? [{ ...toLink(notes), title: '独立笔记', scope: notes.href }] : []),
  ];
}

/** 四个分组面板的构造器：id 与 site.navigation 的分组项一一对应。 */
const PANEL_BUILDERS: Record<NavRailGroupId, (docs: readonly NavRailDocLike[], meta: GroupMeta) => NavRailGroupPanel> = {
  year4: buildYear4Panel,
  year3: buildYear3Panel,
  early: buildEarlyPanel,
  misc: buildMiscPanel,
};

/**
 * 课程模式的面板：第四学年平铺课程入口，第三学年与早期按学期切块，
 * 杂项还提供独立笔记入口；没有课程时给空块，不回落到迁移前的分区文档。
 */
function buildCoursePanel(
  id: NavRailGroupId,
  docs: readonly NavRailDocLike[],
  catalog: readonly CourseSpec[],
  meta: GroupMeta,
): NavRailGroupPanel {
  if (id === 'misc') return makePanel({ ...meta, unitLabel: ITEM_UNIT }, courseMiscLinks(docs), []);
  const byId = indexDocs(docs);
  if (id === 'year4') {
    const links = sectionCourses(catalog, 'year4').map((course) => {
      const href = courseLandingHref(course, byId);
      return toCourseLink(course, href, countCourseNotes(docs, href));
    });
    return makePanel({ ...meta, unitLabel: COURSE_UNIT }, links, []);
  }
  const semesters: readonly DocSemester[] = id === 'year3' ? YEAR3_SEMESTERS : EARLY_SEMESTERS;
  const sections = semesters.map((semester) => buildCourseSection(docs, byId, catalog, id, semester));
  const unassigned = sectionCourses(catalog, id).filter(course => !course.semester);
  if (unassigned.length) {
    sections.push({
      id: id + '-others', label: '其他课程',
      links: unassigned.map(course => {
        const href = courseLandingHref(course, byId);
        return toCourseLink(course, href, countCourseNotes(docs, href));
      }),
    });
  }
  return makePanel({ ...meta, unitLabel: id === 'year3' ? COURSE_UNIT : ITEM_UNIT }, [], sections);
}

/** 收集全菜单链接，保持首次出现顺序并去重。 */
function collectHrefs(items: readonly NavRailMenuItem[]): string[] {
  const hrefs = new Set<string>();
  for (const item of items) {
    hrefs.add(item.href);
    if (item.kind !== 'group') continue;
    for (const link of item.links) hrefs.add(link.href);
    for (const section of item.sections) for (const link of section.links) hrefs.add(link.href);
  }
  return [...hrefs];
}

/**
 * 建导航轨菜单：3 个直达项 + 4 个分组面板。
 *
 * 顺序、一级文案、面板标题、落地页与图标全部取自 `site.navigation`，这里只负责补上二级内容，
 * 避免同一份导航配置在两侧各写一遍。分组项的落地页固定是 `/docs/<id>`。
 *
 * 课程表非空时二级内容换成课程入口；缺省或空数组时走原有分区逻辑，返回结果逐字段保持不变。
 */
export function buildNavRailMenu(
  docs: readonly NavRailDocLike[],
  catalog: readonly CourseSpec[] = [],
): NavRailMenuData {
  const useCourses = catalog.length > 0;
  const items = site.navigation.map((item): NavRailMenuItem => {
    if (item.kind === 'link') {
      return { kind: 'link', id: item.id, label: item.label, href: item.href, icon: item.icon };
    }
    const meta: GroupMeta = {
      id: item.id,
      label: item.label,
      title: item.panelTitle,
      href: `/docs/${item.id}`,
      icon: item.icon,
    };
    return useCourses ? buildCoursePanel(item.id, docs, catalog, meta) : PANEL_BUILDERS[item.id](docs, meta);
  });
  return { items, hrefs: collectHrefs(items) };
}

/** 作用域候选：一门课（或分区落地页）在面板里对应的那一条链接。 */
interface NavScopeCandidate {
  group: NavRailGroupPanel;
  /** 命中后要点亮的链接。 */
  href: string;
  /** 规范化后的作用域前缀。 */
  scope: string;
}

/**
 * 课程模式的作用域候选：面板内链接的 scope 加上分组面板自身的落地页。
 * 迁移前的分区菜单一条 scope 都没有，这时返回空数组，整段匹配不参与。
 */
function scopeCandidates(menu: NavRailMenuData): NavScopeCandidate[] {
  const scoped: NavScopeCandidate[] = [];
  for (const item of menu.items) {
    if (item.kind !== 'group') continue;
    for (const link of [...item.links, ...item.sections.flatMap((section) => section.links)]) {
      if (!link.scope) continue;
      scoped.push({ group: item, href: link.href, scope: normalizePath(link.scope) });
    }
  }
  if (scoped.length === 0) return scoped;
  // 分区落地页本身也是一个作用域，深链没有对应课程时仍点亮它所在的分组。
  for (const item of menu.items) {
    if (item.kind !== 'group') continue;
    scoped.push({ group: item, href: item.href, scope: normalizePath(item.href) });
  }
  return scoped;
}

/** 最长作用域前缀匹配：越长的 scope 越具体，`/docs/year3/it-tools` 优先于 `/docs/year3/it`。 */
function resolveScopedNavItem(path: string, menu: NavRailMenuData): NavRailActiveItem | null {
  let best: NavScopeCandidate | null = null;
  for (const candidate of scopeCandidates(menu)) {
    if (!navScopeCovers(candidate.scope, path)) continue;
    if (best && candidate.scope.length <= best.scope.length) continue;
    best = candidate;
  }
  if (!best) return null;
  return { id: best.group.id, href: best.group.href, matchedHref: best.href, pageHref: path };
}

/**
 * 解析当前路径命中的一级项：课程模式先做最长作用域前缀匹配（命中时带 `matchedHref`），
 * 没有作用域命中再走原有顺序——直达项、面板落地页、面板链接，最后用分区前缀兜底；
 * 都不命中返回 null。
 */
export function resolveActiveNavItem(
  pathname: string,
  menu: NavRailMenuData,
): NavRailActiveItem | null {
  const path = normalizePath(pathname);

  const scoped = resolveScopedNavItem(path, menu);
  if (scoped) return scoped;

  for (const item of menu.items) {
    if (item.kind === 'link' && normalizePath(item.href) === path) {
      return { id: item.id, href: item.href, pageHref: item.href };
    }
  }

  for (const item of menu.items) {
    if (item.kind !== 'group') continue;
    if (normalizePath(item.href) === path) {
      return { id: item.id, href: item.href, pageHref: path };
    }
    const links = [...item.links, ...item.sections.flatMap((section) => section.links)];
    const found = links.find((link) => normalizePath(link.href) === path);
    if (found) return { id: item.id, href: item.href, pageHref: found.href };
  }

  for (const id of GROUP_IDS) {
    if (!covers(`/docs/${id}`, path)) continue;
    const item = menu.items.find((candidate) => candidate.id === id);
    if (item?.kind === 'group') return { id, href: item.href, pageHref: path };
  }

  return null;
}
