import type { IconName } from '../lib/icons';

/** 导航轨里可以展开二级飞出菜单的分区 id。 */
export type NavGroupId = 'year4' | 'year3' | 'early' | 'misc';

/** 直达页面的一级项：点击即换页，不展开面板。 */
export interface NavLinkItem {
  kind: 'link';
  id: 'home' | 'timeline' | 'lab';
  label: string;
  href: string;
  icon: IconName;
}

/** 展开二级面板的一级项：`panelTitle` 是飞出面板的大标题。 */
export interface NavGroupItem {
  kind: 'group';
  id: NavGroupId;
  label: string;
  panelTitle: string;
  icon: IconName;
}

export type NavItem = NavLinkItem | NavGroupItem;

export const site = {
  name: 'Ayaskt Workspace',
  nameZh: 'Ayaskt 工作站',
  subtitle: 'Ayaskt 的课程笔记与技术工作站',
  // 一级导航严格 7 项：直达 / 直达 / 四个分组 / 直达，顺序就是导航轨上的纵向顺序。
  navigation: [
    { kind: 'link', id: 'home', label: '首页', href: '/', icon: 'home' },
    { kind: 'link', id: 'timeline', label: '时间线', href: '/timeline', icon: 'schedule' },
    { kind: 'group', id: 'year4', label: '第四年', panelTitle: '第四学年', icon: 'menu_book' },
    { kind: 'group', id: 'year3', label: '第三年', panelTitle: '第三学年', icon: 'description' },
    { kind: 'group', id: 'early', label: '早期', panelTitle: '早期笔记', icon: 'article' },
    { kind: 'group', id: 'misc', label: '杂项', panelTitle: '杂项', icon: 'sparkles' },
    { kind: 'link', id: 'lab', label: '设计系统', href: '/lab', icon: 'science' },
  ] as const satisfies readonly NavItem[],
  repository: {
    url: '',
    branch: 'main',
    docsDirectory: 'src/content/docs',
  },
  /**
   * 音乐播放器的全局基址：API 代理地址只在这里声明，
   * 单篇文章的 SongCard 不允许覆盖，避免把凭据或私有代理写进内容。
   */
  music: {
    neteaseApiBase: 'https://api.hypcvgm.top/NeteaseMiniPlayer/nmp.php',
    defaultAudioLevel: 'exhigh' as const,
  },
};

function normalizePath(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return trimmed || '/';
}

/**
 * 每个导航项额外覆盖的路径前缀。分区落地页就是导航目标本身，
 * 指南还要覆盖留在文档根目录的快速开始。
 */
const navigationScopes: Record<string, readonly string[]> = {
  '/docs/guide': ['/docs/guide', '/docs/getting-started'],
  '/docs/notes': ['/docs/notes'],
  '/docs/syntax': ['/docs/syntax'],
};

function covers(scope: string, path: string): boolean {
  return path === scope || path.startsWith(`${scope}/`);
}

/**
 * Reports whether a navigation href covers the current pathname: exact match,
 * any descendant path, or one of the extra scopes declared above.
 */
export function isNavItemActive(href: string, pathname: string): boolean {
  const target = normalizePath(href);
  const path = normalizePath(pathname);
  if (target === '/') return path === '/';
  if (covers(target, path)) return true;
  return (navigationScopes[target] ?? []).some((scope) => covers(scope, path));
}

// 分区顺序：四个新分区在前，原有的指南 / 笔记 / 语法保持尾部顺序不变。
export const sectionOrder = ['year4', 'year3', 'early', 'misc', 'guide', 'notes', 'syntax'] as const;
export type DocSection = typeof sectionOrder[number];

export const sidebarSections = {
  year4: { label: '第四学年', icon: 'menu_book' },
  year3: { label: '第三学年', icon: 'description' },
  early: { label: '早期笔记', icon: 'article' },
  misc: { label: '杂项', icon: 'sparkles' },
  guide: { label: '指南', icon: 'menu_book' },
  notes: { label: '笔记', icon: 'description' },
  syntax: { label: '语法', icon: 'code' },
} as const satisfies Record<DocSection, { label: string; icon: IconName }>;

// 学段顺序同时是导航面板里分组块的展示顺序。
export const semesterOrder = ['year3-fall', 'year3-spring', 'year1-spring', 'year2-fall', 'year2-spring'] as const;
export type DocSemester = typeof semesterOrder[number];
