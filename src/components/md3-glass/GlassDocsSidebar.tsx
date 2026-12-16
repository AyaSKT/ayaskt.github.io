import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';

import { GlassLens } from '@/components/liquid-glass/glass-lens';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { sidebarSections } from '@/config/site';
import type { DocTreeNode } from '@/lib/docs';

export type GlassDocsSidebarProps = {
  /** 顶层分区树：由 DocsSidebar.astro 一次传入，随岛序列化。 */
  tree: DocTreeNode[];
  /** 当前文档 id：SSR 首帧与 hydration 的选中项。 */
  currentId: string;
};

/** `/docs/guide/` 与 `/docs/guide` 是同一页：比较前去掉尾斜杠。 */
function trimSlash(path: string): string {
  return path.replace(/\/+$/, '') || '/';
}

/** 整棵树铺平成 href → 文档 id 的表，供真实路由同步查表。 */
function mapIdsByHref(tree: readonly DocTreeNode[]): Map<string, string> {
  const idsByHref = new Map<string, string>();
  const walk = (nodes: readonly DocTreeNode[]): void => {
    for (const node of nodes) {
      if (node.href) idsByHref.set(trimSlash(node.href), node.id);
      walk(node.children);
    }
  };
  walk(tree);
  return idsByHref;
}

/** 当前文档是否在这个节点的子树里：展开态默认值与可见性判定共用。 */
function subtreeContains(node: DocTreeNode, id: string): boolean {
  return node.id === id || node.children.some((child) => subtreeContains(child, id));
}

/** 从根到目标节点的链路（含目标）；找不到返回空数组。 */
function findPath(nodes: readonly DocTreeNode[], id: string): DocTreeNode[] {
  for (const node of nodes) {
    if (node.id === id) return [node];
    const deeper = findPath(node.children, id);
    if (deeper.length > 0) return [node, ...deeper];
  }
  return [];
}

/**
 * 分组默认展开表：当前文档所在路径全部展开，其余收起。
 * 之后每个分组的开合只由用户点击改写，换页只补开新选中项的祖先。
 */
function initialOpenMap(tree: readonly DocTreeNode[], currentId: string): Record<string, boolean> {
  const open: Record<string, boolean> = {};
  const walk = (nodes: readonly DocTreeNode[]): void => {
    for (const node of nodes) {
      if (node.children.length > 0) open[node.id] = subtreeContains(node, currentId);
      walk(node.children);
    }
  };
  walk(tree);
  return open;
}

/**
 * 文档左侧目录：`<nav role="tablist" aria-orientation="vertical">` 作为纵向 GlassLens 宿主。
 *
 * 契约：每个指向文档的链接都是 `role="tab"` 选项，只有选中的那一个内嵌
 * `[data-glass-highlight]`（整个 nav 唯一），它的底色与圆角就是透镜的颜色与圆角。
 *
 * 折叠分组不渲染子树：收起态下 DOM 里没有任何隐藏的 `role="tab"` 或高亮片，
 * 透镜不会把被隐藏的选中项画到卡片外面。选中项被折叠时，`visibleActiveId`
 * 沿祖先回溯到最外层已折叠且带链接的分组标题，透镜平滑收回那一行。
 *
 * 桌面侧栏与移动端 `<dialog data-md3-drawer>` 抽屉各挂一份，逻辑必须两处都成立：
 * 点击先乐观换选让透镜立刻滑行，真实态由地址栏同步回来；抽屉打开时补一次
 * glass-measure，让透镜按抽屉内的最终排版重新落位。
 */
export function GlassDocsSidebar({ tree, currentId }: GlassDocsSidebarProps) {
  const [activeId, setActiveId] = useState(currentId);
  const [openMap, setOpenMap] = useState<Record<string, boolean>>(() => initialOpenMap(tree, currentId));
  const navRef = useRef<HTMLElement>(null);
  const idsByHref = useMemo(() => mapIdsByHref(tree), [tree]);

  /** 分组是否展开：没登记过的分组按「选中项是否在里面」兜底。 */
  const isOpen = (node: DocTreeNode): boolean => openMap[node.id] ?? subtreeContains(node, activeId);

  /** 换选时同时打开新选中项的所有祖先分组：页面切换的那一帧透镜就有落点。 */
  const activate = (id: string): void => {
    setActiveId(id);
    const path = findPath(tree, id);
    if (path.length < 2) return;
    const ancestors = path.slice(0, -1);
    setOpenMap((previous) => {
      let next = previous;
      for (const node of ancestors) {
        if (node.children.length === 0 || next[node.id] === true) continue;
        if (next === previous) next = { ...previous };
        next[node.id] = true;
      }
      return next;
    });
  };

  // 切页后布局带着新的 currentId 重渲染：选中态跟随，新路径自动展开。
  useEffect(() => {
    activate(currentId);
  }, [currentId]);

  // 真实态同步：地址栏才是准绳，覆盖前进后退与 Astro 的两次切换事件。
  useEffect(() => {
    const sync = () => {
      const id = idsByHref.get(trimSlash(window.location.pathname));
      if (id) activate(id);
    };
    sync();
    document.addEventListener('astro:page-load', sync);
    document.addEventListener('astro:after-swap', sync);
    window.addEventListener('popstate', sync);
    return () => {
      document.removeEventListener('astro:page-load', sync);
      document.removeEventListener('astro:after-swap', sync);
      window.removeEventListener('popstate', sync);
    };
  }, [idsByHref]);

  // 移动端抽屉：<dialog open> 出现时排版才成立，属性变化后补一次测量。
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let frame = 0;
    const measure = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        nav.dispatchEvent(new Event('glass-measure'));
      });
    };
    const dialog = nav.closest('dialog');
    if (!dialog) return;
    const observer = new MutationObserver(measure);
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  /** 左键 + 无修饰键的点击先乐观换选，让透镜立即滑行；导航仍交回 Astro。 */
  const select = (node: DocTreeNode, event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    activate(node.id);
  };

  /** 折叠按钮只改开合：标题链接仍是普通跳转，不会误折叠。 */
  const toggleGroup = (node: DocTreeNode): void => {
    const open = isOpen(node);
    setOpenMap((previous) => ({ ...previous, [node.id]: !open }));
  };

  /**
   * 透镜与高亮片的落点：选中项可见时就是它自己；被折叠时回到最外层已折叠、
   * 且带链接的祖先标题行；祖先里没有可承载高亮的链接时退回 null。
   */
  const visibleActiveId = useMemo(() => {
    const path = findPath(tree, activeId);
    const target = path.at(-1);
    if (!target) return null;
    const ancestors = path.slice(0, -1);
    const boundary = ancestors.findIndex((ancestor) => openMap[ancestor.id] === false);
    if (boundary === -1) return target.id;
    for (let index = boundary; index >= 0; index -= 1) {
      if (ancestors[index].href) return ancestors[index].id;
    }
    return null;
  }, [tree, activeId, openMap]);

  /** 子层列表：depth > 1 才是嵌套层，类名供 docs.css 缩进。 */
  const renderList = (nodes: readonly DocTreeNode[], depth: number): ReactNode => (
    <ul className={depth > 1 ? 'docs-sidebar-list docs-sidebar-list--nested' : 'docs-sidebar-list'}>
      {nodes.map((node) => (
        <li className="docs-sidebar-item" key={node.id}>
          {renderItem(node, depth)}
        </li>
      ))}
    </ul>
  );

  /** 一行 = 左侧链接（或纯文件夹按钮）+ 右侧独立折叠按钮；收起时不挂载子树。 */
  const renderItem = (node: DocTreeNode, depth: number): ReactNode => {
    const group = node.children.length > 0;
    const open = group && isOpen(node);
    const rowClass = depth === 0 ? 'docs-sidebar-row docs-sidebar-section-row' : 'docs-sidebar-row';
    return (
      <>
        {group ? <div className={rowClass}>{renderRow(node, depth, open)}</div> : renderRow(node, depth, open)}
        {open && <div className="docs-sidebar-fold">{renderList(node.children, depth + 1)}</div>}
      </>
    );
  };

  const renderRow = (node: DocTreeNode, depth: number, open: boolean): ReactNode => {
    const isSection = depth === 0;
    const group = node.children.length > 0;
    /** 高亮胶囊的落点（可能停在被折叠分组的标题行上）。 */
    const rowActive = node.id === visibleActiveId;
    /** 精确选中项：只有它带 aria-current。 */
    const exactActive = node.id === activeId;
    const labelClass = `docs-sidebar-link__label relative z-20 [[data-glass-traveling]_&]:text-[var(--md-sys-color-on-surface-variant)]${
      isSection ? ' docs-sidebar-section-content' : ''
    }`;
    const label = (
      <span className={labelClass}>
        {isSection && (
          <Md3Icon name={sidebarSections[node.section].icon} size={18} className="docs-sidebar-section-icon" />
        )}
        {node.label}
        {node.badge && <small>{node.badge}</small>}
      </span>
    );
    const highlight = rowActive ? (
      <span aria-hidden data-glass-highlight="" className="docs-sidebar-link__highlight [[data-glass-moving]_&]:opacity-0" />
    ) : null;
    return (
      <>
        {node.href ? (
          <a
            role="tab"
            aria-selected={rowActive}
            aria-current={exactActive ? 'page' : undefined}
            href={node.href}
            className={`docs-sidebar-link md3-state-layer ${
              isSection ? 'docs-sidebar-section-link' : 'docs-sidebar-dir-link'
            }`}
            onClick={(event) => select(node, event)}
          >
            {highlight}
            {label}
          </a>
        ) : group ? (
          <button
            type="button"
            className="docs-sidebar-folder-btn md3-state-layer"
            aria-expanded={open}
            onClick={() => toggleGroup(node)}
          >
            {label}
          </button>
        ) : (
          <span className="docs-sidebar-folder-btn">{label}</span>
        )}
        {group && (
          <button
            type="button"
            className="docs-sidebar-caret-btn md3-state-layer"
            aria-expanded={open}
            aria-label={`${open ? '收起' : '展开'}${node.label}`}
            onClick={() => toggleGroup(node)}
          >
            <Md3Icon name="expand_more" size={19} className="docs-sidebar-caret" />
          </button>
        )}
      </>
    );
  };

  return (
    <nav
      ref={navRef}
      role="tablist"
      aria-orientation="vertical"
      data-glass-host=""
      className="docs-sidebar-nav relative isolate"
      aria-label="文档导航"
    >
      <GlassLens value={visibleActiveId} orientation="vertical" />
      {tree.map((node) => (
        <section className="docs-sidebar-section" key={node.id}>
          {renderItem(node, 0)}
        </section>
      ))}
    </nav>
  );
}

export default GlassDocsSidebar;
