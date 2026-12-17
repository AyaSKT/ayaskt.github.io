import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { MouseEvent, ReactNode } from 'react';

import { GlassLens } from '@/components/liquid-glass/glass-lens';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';
import { useMonetTheme } from '@/components/md3-glass/useMonetTheme';
import {
  navScopeCovers,
  resolveActiveNavItem,
  type NavRailGroupId,
  type NavRailGroupPanel,
  type NavRailMenuData,
  type NavRailMenuLink,
} from '@/lib/nav-rail';

// 低于 960px 时侧栏变成底部导航栏（见 shell.css 的同名断点），透镜随之转成横向。
const mobileQuery = typeof window === 'undefined' ? null : window.matchMedia('(max-width: 959px)');

function subscribeMobile(onChange: () => void) {
  mobileQuery?.addEventListener('change', onChange);
  return () => mobileQuery?.removeEventListener('change', onChange);
}

function getMobile() {
  return mobileQuery?.matches ?? false;
}

/** ClientRouter 切页后 pathname 变了，但持久化的 rail 不会重新渲染：自己订阅路由事件。 */
function subscribePath(onChange: () => void) {
  document.addEventListener('astro:page-load', onChange);
  document.addEventListener('astro:after-swap', onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    document.removeEventListener('astro:page-load', onChange);
    document.removeEventListener('astro:after-swap', onChange);
    window.removeEventListener('popstate', onChange);
  };
}

function getPathname() {
  return window.location.pathname;
}

// 数据属性走 spread，避免逐字重复。
const searchTrigger = { 'data-md3-search-trigger': '' };
const studioTrigger = { 'data-md3-studio-trigger': '' };
const themeToggle = { 'data-md3-theme-toggle': '' };

/** 乐观高亮的兜底时长：导航被取消、或点的就是当前页时，高亮最多提前这么久就还给真实态。 */
const OPTIMISTIC_TIMEOUT = 1800;

/** 第二栏的固定 id：面板与触发按钮的 aria-controls 共用。 */
const PANE_ID = 'md3-rail-pane';

export type GlassNavRailProps = {
  /** 由 Astro 渲染的头像首页链接。 */
  children: ReactNode;
  /** 首屏的 pathname（SSR 与 hydration 快照）。 */
  pathname: string;
  /** 桌面七项与移动四项共用同一份分区和课程数据。 */
  menu: NavRailMenuData;
};

export function GlassNavRail({ children, pathname, menu }: GlassNavRailProps) {
  const currentPath = useSyncExternalStore(subscribePath, getPathname, () => pathname);
  const mobile = useSyncExternalStore(subscribeMobile, getMobile, () => false);
  const { mode } = useMonetTheme();
  // ClientRouter 要等换页才更新 pathname，点击瞬间先自己把高亮与透镜挪过去。
  const [optimisticId, setOptimisticId] = useState<string | null>(null);
  const [openGroupId, setOpenGroupId] = useState<NavRailGroupId | null>(null);
  // 关闭时仍保留最后一次的面板数据，让收起动画中内容平滑退场；初始为 null，避免 SSR 吐出隐藏菜单 HTML。
  const [renderedGroupId, setRenderedGroupId] = useState<NavRailGroupId | null>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLElement>(null);

  const groups = useMemo(() => menu.items.filter((item): item is NavRailGroupPanel => item.kind === 'group'), [menu]);
  const sections = useMemo(() => groups.map(({ id, label }) => ({ value: id, label })), [groups]);
  const activeItem = resolveActiveNavItem(currentPath, menu);
  const currentGroup = groups.find(group => group.id === activeItem?.id);
  // 复用当前分区的位置，SSR 时就能通过媒体查询显示四项和唯一选中态。
  const notesSlot = currentGroup ?? groups[0];
  const activeId = optimisticId ?? activeItem?.id ?? null;
  const notesSelected = mobile && (openGroupId !== null || groups.some(group => group.id === activeId));
  const lensId = notesSelected ? 'notes' : activeId;
  const orientation = mobile ? 'horizontal' : 'vertical';
  const themeLabel = mode === 'dark' ? '切换到浅色' : '切换到深色';
  const isOpen = openGroupId !== null;
  const renderedPanel = groups.find(group => group.id === renderedGroupId);

  /** 收起第二栏；`restoreFocus` 用于 Escape 与关闭按钮，把焦点还给触发按钮。 */
  const closePane = (restoreFocus = false) => {
    if (restoreFocus) {
      const trigger = railRef.current?.querySelector<HTMLButtonElement>('.md3-rail-tab[aria-expanded="true"]');
      trigger?.focus({ preventScroll: true });
    }
    setOpenGroupId(null);
  };

  // 真实路由落定（换页完成）时退回真实态，并收起任何展开的面板。
  useEffect(() => {
    setOptimisticId(null);
    setOpenGroupId(null);
  }, [currentPath]);

  // 后退/前进、往返缓存恢复与导航被取消同样要退回真实态；
  // 点的就是当前页时 pathname 不会变，只能靠 1800ms 兜底定时器收尾。
  // 只有存在乐观值时才挂监听与定时器，清空后立刻拆掉。
  useEffect(() => {
    if (!optimisticId) return;
    const clear = () => setOptimisticId(null);
    document.addEventListener('astro:after-swap', clear);
    document.addEventListener('astro:page-load', clear);
    window.addEventListener('popstate', clear);
    const timer = window.setTimeout(clear, OPTIMISTIC_TIMEOUT);
    return () => {
      document.removeEventListener('astro:after-swap', clear);
      document.removeEventListener('astro:page-load', clear);
      window.removeEventListener('popstate', clear);
      window.clearTimeout(timer);
    };
  }, [optimisticId]);

  // 换页开始时先收起面板：Starlight/ClientRouter 的两段事件都接上，后退也要收。
  useEffect(() => {
    const close = () => setOpenGroupId(null);
    document.addEventListener('astro:before-preparation', close);
    document.addEventListener('astro:after-swap', close);
    window.addEventListener('popstate', close);
    return () => {
      document.removeEventListener('astro:before-preparation', close);
      document.removeEventListener('astro:after-swap', close);
      window.removeEventListener('popstate', close);
    };
  }, []);

  // 点击第二栏与 Rail 外部、搜索/调色盘/目录按钮时收起第二栏。
  useEffect(() => {
    if (!openGroupId) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // 第二栏内部照常交互。
      if (paneRef.current?.contains(target)) return;
      // 遮罩自己收起；它在 Rail 内部，所以要先于 Rail 判断。
      if (target.closest('[data-md3-rail-scrim]')) {
        closePane(false);
        return;
      }
      // 这三个入口会打开自己的浮层，先让导航面板让位。
      if (target.closest('[data-md3-search-trigger], [data-md3-studio-trigger], [data-md3-drawer-open]')) {
        closePane(false);
        return;
      }
      if (railRef.current?.contains(target)) return;
      closePane(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [openGroupId]);

  // Escape 收起并把焦点归还触发按钮；页面里已有原生 <dialog open> 时不拦截、不抢焦点，
  // 让对话框自己的取消流程关掉它，否则一次 Esc 会同时收起面板与关闭对话框。
  useEffect(() => {
    if (!openGroupId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      closePane(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openGroupId]);

  // 搜索、调色盘与移动端目录各自是原生 <dialog>：只要它们的 open 属性出现就收起面板，
  // 焦点留给对话框自己，不把焦点抢回触发按钮。
  useEffect(() => {
    if (!openGroupId) return;
    const dialogs = document.querySelectorAll(
      'dialog[data-md3-search], dialog[data-md3-studio], dialog[data-md3-drawer]',
    );
    if (dialogs.length === 0) return;
    const observer = new MutationObserver(() => {
      if (![...dialogs].some((dialog) => dialog.hasAttribute('open'))) return;
      closePane(false);
    });
    for (const dialog of dialogs) observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    return () => observer.disconnect();
  }, [openGroupId]);

  // ⌘K / Ctrl+K 打开搜索对话框：先让面板让位，快捷键本身继续交给搜索脚本处理。
  useEffect(() => {
    if (!openGroupId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      closePane(false);
    };
    // 捕获阶段先收起：搜索脚本在冒泡阶段打开对话框，此时面板已经不在。
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [openGroupId]);

  // 仅打开时移动焦点，切换学年时焦点留在分段控件上。
  useEffect(() => {
    if (!isOpen) return;
    paneRef.current?.querySelector<HTMLButtonElement>('[data-md3-pane-close]')?.focus({ preventScroll: true });
  }, [isOpen]);

  /** 修饰键与中键是新标签打开：当前页不该先亮起来，也不收起面板，直接交给浏览器。 */
  const plainClick = (event: MouseEvent<HTMLElement>) =>
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;

  const selectLink = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!plainClick(event)) return;
    setOptimisticId(id);
    setOpenGroupId(null);
  };

  const showGroup = (id: NavRailGroupId) => {
    setOpenGroupId(id);
    setRenderedGroupId(id);
  };

  const toggleGroup = (id: NavRailGroupId) => {
    if (isOpen && (mobile || openGroupId === id)) return closePane();
    // 课程内重开直接回到对应分区，其他页面记住上次浏览的分区。
    showGroup(mobile ? currentGroup?.id ?? renderedGroupId ?? id : id);
  };

  const renderPanelLink = (link: NavRailMenuLink, group: NavRailGroupPanel) => {
    const target = activeItem?.matchedHref ?? activeItem?.pageHref;
    const current = activeItem?.id === group.id && target === link.href;
    // 课程内的子讲义页：命中的是课程首页，当前路径仍落在这门课的作用域里。
    const inCourse = Boolean(activeItem?.matchedHref
      && activeItem.matchedHref !== activeItem.pageHref
      && link.scope
      && navScopeCovers(link.scope, activeItem.pageHref));
    const meta = <span className="md3-rail-pane__link-meta">{link.category}</span>;
    if (link.external) {
      return (
        <a
          className="md3-rail-pane__link md3-rail-pane__link--external"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          data-active={inCourse ? 'true' : undefined}
          onClick={(event) => {
            if (!plainClick(event)) return;
            closePane(false);
          }}
        >
          <span className="md3-rail-pane__link-title">
            {link.title}
            <Md3Icon name="open_in_new" size={14} />
          </span>
          {meta}
        </a>
      );
    }
    return (
      <a
        className="md3-rail-pane__link"
        href={link.href}
        aria-current={current ? 'page' : undefined}
        data-active={inCourse ? 'true' : undefined}
        onClick={(event) => selectLink(event, group.id)}
      >
        <span className="md3-rail-pane__link-title">{link.title}</span>
        {meta}
      </a>
    );
  };

  return (
    <div className="md3-rail-glass" ref={railRef}>
      <div className="md3-rail-scroll">
        {children}
        <Md3GlassButton
          {...searchTrigger}
          size="lg"
          aria-label="搜索文档"
          data-tooltip="搜索文档 ⌘K"
          className="md3-rail-glass__search max-[959px]:!hidden w-12 !px-0 rounded-2xl bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]"
        >
          <Md3Icon name="search" />
        </Md3GlassButton>
        <nav
          className="md3-rail-tabs"
          aria-label="主导航"
          data-orientation={orientation}
          data-glass-host=""
        >
          <GlassLens value={lensId} orientation={orientation} dragEnabled={false} />
          {menu.items.map((item) => {
            const notes = item === notesSlot;
            if (mobile && item.kind === 'group' && !notes) return null;
            const selected = lensId === (mobile && notes ? 'notes' : item.id);
            const highlight = selected ? (
              <span aria-hidden data-glass-highlight="" className="md3-rail-tab__highlight" />
            ) : null;
            if (item.kind === 'link') {
              return (
                <a
                  key={item.id}
                  className="md3-rail-tab"
                  href={item.href}
                  aria-label={item.label}
                  aria-current={activeItem?.id === item.id ? 'page' : undefined}
                  onClick={(event) => selectLink(event, item.id)}
                >
                  {highlight}
                  <Md3Icon name={item.icon} size={24} className="md3-rail-tab__icon" />
                  <span className="md3-rail-tab__label">{item.label}</span>
                </a>
              );
            }
            const expanded = mobile ? isOpen : openGroupId === item.id;
            return (
              <button
                key={mobile ? 'notes' : item.id}
                type="button"
                className="md3-rail-tab"
                data-notes-slot={notes ? '' : undefined}
                aria-label={mobile ? '笔记' : item.label}
                aria-current={activeItem?.id === item.id ? 'location' : undefined}
                aria-expanded={expanded}
                aria-controls={PANE_ID}
                data-expanded={expanded ? 'true' : undefined}
                onClick={() => toggleGroup(item.id)}
              >
                {highlight}
                <Md3Icon name={mobile ? 'menu_book' : item.icon} size={24} className="md3-rail-tab__icon" />
                {!mobile && <span className="md3-rail-tab__label">{item.label}</span>}
                {notes && <span className="md3-rail-tab__label md3-rail-tab__notes-label">笔记</span>}
              </button>
            );
          })}
        </nav>
        <div className="md3-rail-actions">
          <Md3GlassButton
            {...studioTrigger}
            size="md"
            aria-label="打开莫奈调色盘"
            data-tooltip="莫奈调色盘"
            className="relative w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
          >
            <Md3Icon name="palette" />
            <span
              aria-hidden
              className="absolute right-0.5 top-0.5 size-2.5 rounded-full bg-[var(--md3-monet-seed)]"
            />
          </Md3GlassButton>
          <Md3GlassButton
            {...themeToggle}
            size="md"
            aria-label={themeLabel}
            data-tooltip={themeLabel}
            className="relative w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
          >
            {mode === 'dark' ? <Md3Icon name="light_mode" /> : <Md3Icon name="dark_mode" />}
          </Md3GlassButton>
        </div>
      </div>

      <div
        className="md3-rail-scrim"
        data-md3-rail-scrim=""
        aria-hidden="true"
        onPointerDown={() => closePane(false)}
      />

      <aside
        id={PANE_ID}
        ref={paneRef}
        className="md3-rail-pane"
        data-open={isOpen ? 'true' : undefined}
        aria-label={mobile ? '笔记' : renderedPanel ? `${renderedPanel.title}二级导航` : '二级导航'}
        inert={!isOpen}
      >
        {renderedPanel && (
          <div className="md3-rail-pane__inner">
            <header className="md3-rail-pane__head">
              <h2 className="md3-rail-pane__title">{mobile ? '笔记' : renderedPanel.title}</h2>
              {!mobile && <span className="md3-rail-pane__count">{renderedPanel.count} {renderedPanel.unitLabel ?? '篇'}</span>}
              <button
                type="button"
                className="md3-rail-pane__close md3-state-layer"
                data-md3-pane-close=""
                aria-label="收起菜单"
                onClick={() => closePane(true)}
              >
                <Md3Icon name="close" size={20} />
              </button>
            </header>
            <div className="md3-rail-pane__body" key={renderedPanel.id}>
              {renderedPanel.links.length > 0 && (
                <ul className="md3-rail-pane__list">
                  {renderedPanel.links.map((link) => (
                    <li key={link.id}>{renderPanelLink(link, renderedPanel)}</li>
                  ))}
                </ul>
              )}
              {renderedPanel.sections.map((section) => (
                <section
                  key={section.id}
                  className="md3-rail-pane__group"
                  aria-labelledby={`${PANE_ID}-${section.id}`}
                >
                  <h3 id={`${PANE_ID}-${section.id}`} className="md3-rail-pane__group-title">
                    {section.label}
                  </h3>
                  {section.links.length > 0 ? (
                    <ul className="md3-rail-pane__list">
                      {section.links.map((link) => (
                        <li key={link.id}>{renderPanelLink(link, renderedPanel)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="md3-rail-pane__empty">{section.emptyText ?? '暂无已迁移笔记'}</p>
                  )}
                </section>
              ))}
              {renderedPanel.links.length === 0 && renderedPanel.sections.length === 0 && (
                <p className="md3-rail-pane__empty">暂无已迁移笔记</p>
              )}
            </div>
            {mobile && (
              <div className="md3-rail-pane__sections">
                <GlassTabs
                  aria-label="笔记分区"
                  options={sections}
                  value={renderedPanel.id}
                  onValueChange={showGroup}
                  size="lg"
                  className={monetTabsClassName}
                  highlightClassName={monetTabsHighlightClassName}
                />
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

export default GlassNavRail;
