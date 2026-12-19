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
 * 文档左侧目录：`<nav role="tablist" aria-orientation="vertical">` 作为纵向 GlassLens 宿主。
 *
 * 契约：每个指向文档的链接都是 `role="tab"` 选项，只有选中的那一个内嵌
 * `[data-glass-highlight]`（整个 nav 唯一），它的底色与圆角就是透镜的颜色与圆角。
 *
 * 折叠时保留子树以便做高度过渡，inert 让它退出键盘导航与透镜选区。`visibleActiveId`
 * 沿祖先回溯到最外层已折叠且带链接的分组标题，透镜平滑收回那一行。
 *
 * 桌面侧栏与移动端 `<dialog data-md3-drawer>` 抽屉各挂一份，逻辑必须两处都成立：
 * 点击先乐观换选让透镜立刻滑行，真正换页后按新页面的文档 id 同步。
 */
export function GlassDocsSidebar({ tree, currentId }: GlassDocsSidebarProps) {
  const [activeId, setActiveId] = useState(currentId);
  // 所有层级默认展开，只记录用户收起的分组。
  const [collapsed, setCollapsed] = useState(() => new Set<string>());
  const navRef = useRef<HTMLElement>(null);

  /** 换选时同时打开新选中项的所有祖先分组：页面切换的那一帧透镜就有落点。 */
  const activate = (id: string): void => {
    setActiveId(id);
    const path = findPath(tree, id);
    if (path.length < 2) return;
    const ancestors = path.slice(0, -1);
    setCollapsed((previous) => {
      if (!ancestors.some((node) => previous.has(node.id))) return previous;
      const next = new Set(previous);
      for (const node of ancestors) next.delete(node.id);
      return next;
    });
  };

  // 桌面侧栏在同一课纲内持久化，props 仍是首次渲染值。换页后以及从窄屏切回
  // 桌面首次水合时，直接读新布局的 id，避免中文路径编码、尾斜杠与占位页误选。
  useEffect(() => {
    const nav = navRef.current;
    const sidebar = nav?.closest<HTMLElement>('.docs-sidebar');
    if (!nav || !sidebar) return;
    // Astro 换 body 时临时把持久化侧栏移到 html 下。即使支持 moveBefore，
    // 中间布局失去高度约束也可能清零滚动位置，需在新页面第一次绘制前恢复。
    let scrollTop = 0;
    const rememberScroll = () => {
      scrollTop = sidebar.hasAttribute('data-scrollable') ? sidebar.scrollTop : 0;
    };
    const sync = () => {
      if (!nav.isConnected) return;
      if (scrollTop && sidebar.scrollTop !== scrollTop) sidebar.scrollTop = scrollTop;
      const id = nav.closest<HTMLElement>('[data-doc-id]')?.dataset.docId;
      if (id) activate(id);
    };
    sync();
    document.addEventListener('astro:before-swap', rememberScroll);
    document.addEventListener('astro:after-swap', sync);
    return () => {
      document.removeEventListener('astro:before-swap', rememberScroll);
      document.removeEventListener('astro:after-swap', sync);
    };
  }, [tree]);

  // 只在新选项超出可视范围时滚动侧栏或抽屉，不改变正文的阅读位置。
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const scroller = nav.closest<HTMLElement>('.docs-sidebar, dialog');
    if (!scroller) return;
    const drawer = scroller instanceof HTMLDialogElement;
    let frame = 0;
    const measure = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        // 桌面端只等第一次可滚动。之后用户折叠其他组时，不再把侧栏拉回当前讲义。
        if (!drawer) {
          if (!scroller.hasAttribute('data-scrollable')) return;
          observer.disconnect();
        }
        const link = nav.querySelector<HTMLElement>('[aria-current="page"]');
        if (!link || !scroller.clientHeight || link.closest('[inert]')) return;
        const viewportTop = scroller.getBoundingClientRect().top + scroller.clientTop;
        const item = link.getBoundingClientRect();
        if (item.top < viewportTop || item.bottom > viewportTop + scroller.clientHeight) {
          scroller.scrollTop += item.top - viewportTop - (scroller.clientHeight - item.height) / 2;
        }
      });
    };
    const observer = new MutationObserver(measure);
    observer.observe(scroller, { attributes: true, attributeFilter: [drawer ? 'open' : 'data-scrollable'] });
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [activeId]);

  /** 左键 + 无修饰键的点击先乐观换选，让透镜立即滑行；导航仍交回 Astro。 */
  const select = (node: DocTreeNode, event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    activate(node.id);
  };

  /** 折叠按钮只改开合：标题链接仍是普通跳转，不会误折叠。 */
  const toggleGroup = (node: DocTreeNode): void => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(node.id)) next.delete(node.id);
      else next.add(node.id);
      return next;
    });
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
    const boundary = ancestors.findIndex((ancestor) => collapsed.has(ancestor.id));
    if (boundary === -1) return target.id;
    for (let index = boundary; index >= 0; index -= 1) {
      if (ancestors[index].href) return ancestors[index].id;
    }
    return null;
  }, [tree, activeId, collapsed]);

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

  /** 一行 = 左侧链接（或纯文件夹按钮）+ 右侧独立折叠按钮。 */
  const renderItem = (node: DocTreeNode, depth: number): ReactNode => {
    const group = node.children.length > 0;
    const open = group && !collapsed.has(node.id);
    const rowClass = depth === 0 ? 'docs-sidebar-row docs-sidebar-section-row' : 'docs-sidebar-row';
    return (
      <>
        {group ? <div className={rowClass}>{renderRow(node, depth, open)}</div> : renderRow(node, depth, open)}
        {group && (
          <div className="docs-sidebar-fold" inert={!open}>
            <div>{renderList(node.children, depth + 1)}</div>
          </div>
        )}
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
    // 只分开讲义原有的编号，换行后续行与标题对齐。目录分组保留完整名称。
    const number = !group && node.label.match(/^(?:(?:Lec\.?|Lecture|Ch\.?|Ex|Rev|Block)\s+)?\d+(?:[.–-]\d+)*[a-z]?(?:\s+I{1,3})?\s+(?=\S)/i)?.[0];
    const labelClass = `docs-sidebar-link__label relative z-20 [[data-glass-traveling]_&]:text-[var(--md-sys-color-on-surface-variant)]${
      isSection ? ' docs-sidebar-section-content' : ''
    }`;
    const label = (
      <span className={labelClass}>
        {isSection && (
          <Md3Icon name={sidebarSections[node.section].icon} size={18} className="docs-sidebar-section-icon" />
        )}
        {number ? (
          <span className="docs-sidebar-numbered">
            <span className="docs-sidebar-number">{number}</span>
            <span>{node.label.slice(number.length)}</span>
          </span>
        ) : node.label}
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
      {/* 触屏上保留纵向滑动，让长目录和抽屉可以直接滚动。 */}
      <GlassLens
        value={visibleActiveId}
        orientation="vertical"
        dragEnabled={typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches}
      />
      {tree.map((node) => (
        <section className="docs-sidebar-section" key={node.id}>
          {renderItem(node, 0)}
        </section>
      ))}
    </nav>
  );
}

export default GlassDocsSidebar;
