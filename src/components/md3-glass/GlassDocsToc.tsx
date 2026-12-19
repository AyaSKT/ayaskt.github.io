import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';

import { GlassLens } from '@/components/liquid-glass/glass-lens';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import type { DocsTocHeading } from '@/lib/doc-toc';

/** 点击后的静默期：平滑滚动还没落定，这段时间不许滚动追踪抢走高亮。 */
const LOCK_MS = 650;
/** 当前项回到目录可视区时保留的呼吸边距。 */
const SCROLL_INSET = 10;
/** 顶栏高度读不到时的兜底高度。 */
const TOPBAR_FALLBACK = 64;
/** 小于 1px 的位移视为没有发生，避免逐帧重启平滑滚动。 */
const PIXEL_EPSILON = 1;

export type GlassDocsTocProps = {
  /** Astro 已按课程和页面配置筛选并计算嵌套层级。 */
  headings: DocsTocHeading[];
};

/** 每次现取：用户随时可以在系统里切换减弱动态效果。 */
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 文档右侧本页大纲：纵向 GlassLens 承担选中态。百分比和进度条交给全站阅读进度脚本，
 * 滚动时不再为每 1% 的变化重新渲染所有目录项。
 *
 * 外层 `<aside class="docs-toc" data-md3-toc>` 留在 DocsToc.astro：sticky 与网格列由它承担，
 * 岛包装（astro-island 为 display: contents）不参与布局。透镜契约要求容器 `data-glass-host`、
 * 全容器只有一个 `[data-glass-highlight]`，因此只给选中项内嵌高亮片。
 */
export function GlassDocsToc({ headings }: GlassDocsTocProps) {
  const [activeSlug, setActiveSlug] = useState<string | null>(headings[0]?.slug ?? null);
  const listRef = useRef<HTMLDivElement>(null);
  /** 锁定到期的时刻（performance.now()）：早于它不写回激活项。 */
  const lockUntilRef = useRef(0);
  /** 待执行的复核帧。 */
  const frameRef = useRef(0);

  const select = (slug: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    lockUntilRef.current = performance.now() + LOCK_MS;
    setActiveSlug(slug);
    // 只替换锚点。ClientRouter 需要保留当前历史记录的索引和滚动位置来处理后退。
    window.history.replaceState(window.history.state, '', `#${encodeURIComponent(slug)}`);
    const target = document.getElementById(slug);
    // 标题自带 scroll-margin-block-start，落点避让顶栏交给浏览器处理。
    target?.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'instant' : 'smooth' });
  };

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'instant' : 'smooth' });
  };

  useEffect(() => {
    const list = listRef.current;
    const toc = list?.closest<HTMLElement>('.docs-toc');
    if (!list || !toc || !headings.length) return;
    const topbar = document.querySelector('.md3-topbar');

    // 标题与条目一一对应：正文里没渲染出来的标题直接跳过，不参与追踪。
    const links = list.querySelectorAll<HTMLAnchorElement>('a[role="tab"]');
    const entries = headings.flatMap(({ slug }, index) => {
      const heading = document.getElementById(slug);
      return heading ? [{ slug, heading, link: links[index] }] : [];
    });

    /** 只在当前项跑出目录可视区时挪动滚动祖先，并记住在途目标，避免逐帧重启平滑滚动。 */
    let pendingScroll = -1;
    const revealLink = (link: HTMLAnchorElement) => {
      if (!toc.hasAttribute('data-scrollable') || toc.scrollHeight - toc.clientHeight < PIXEL_EPSILON) return;
      const viewportTop = toc.getBoundingClientRect().top + toc.clientTop;
      const viewportBottom = viewportTop + toc.clientHeight;
      const rect = link.getBoundingClientRect();
      let top = Number.NaN;
      if (rect.top < viewportTop + SCROLL_INSET) top = toc.scrollTop + rect.top - viewportTop - SCROLL_INSET;
      else if (rect.bottom > viewportBottom - SCROLL_INSET) top = toc.scrollTop + rect.bottom - viewportBottom + SCROLL_INSET;
      if (Number.isNaN(top)) {
        pendingScroll = -1;
        return;
      }
      top = Math.round(Math.max(0, Math.min(top, toc.scrollHeight - toc.clientHeight)));
      if (Math.abs(top - toc.scrollTop) < PIXEL_EPSILON) {
        pendingScroll = -1;
        return;
      }
      if (top === pendingScroll) return;
      pendingScroll = top;
      toc.scrollTo({ top, behavior: reduceMotion() ? 'instant' : 'smooth' });
    };

    const update = () => {
      frameRef.current = 0;
      if (!entries.length || performance.now() < lockUntilRef.current || !toc.clientHeight) return;
      const scroller = document.scrollingElement;
      const barBottom = topbar?.getBoundingClientRect().bottom ?? TOPBAR_FALLBACK;
      const threshold = Math.max(barBottom + 12, Math.min(window.innerHeight * 0.24, 170));
      const atEnd = scroller !== null
        && scroller.scrollTop > 0
        && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      // 标题按正文顺序排列。二分查找最后一个越过阅读线的标题，无需缓存会因
      // 图片加载和折叠而变化的坐标，百项长目录每帧最多只需读取 7 个位置。
      let low = atEnd ? entries.length : 0;
      let high = entries.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (entries[mid].heading.getBoundingClientRect().top <= threshold) low = mid + 1;
        else high = mid;
      }
      const landed = entries[Math.max(0, low - 1)];
      setActiveSlug(landed.slug);
      if (landed.link) revealLink(landed.link);
    };

    const schedule = () => {
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(update);
    };

    // 观察正文尺寸和侧栏显隐，不再给每个标题额外挂交叉观察。
    const resize = new ResizeObserver(schedule);
    resize.observe(document.body);
    resize.observe(toc);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();

    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
  }, [headings]);

  return (
    <div className="docs-toc-inner">
      <div className="docs-toc-head">
        <h2>本页目录</h2>
        {/* 直达锚点或恢复阅读位置时，全局脚本可能在大纲水合前写入进度。 */}
        <strong className="docs-toc-progress" aria-live="off" data-md3-progress-percent="" suppressHydrationWarning>0%</strong>
        <svg className="docs-toc-progress__track" viewBox="0 0 196 12" preserveAspectRatio="none"
          aria-hidden="true" data-md3-progress-bar="" suppressHydrationWarning>
          <path className="docs-toc-progress__remaining" pathLength="1" d="M2 6H194" />
          <path className="docs-toc-progress__bar" pathLength="1" d="M2 6q8 -6 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0" />
          <circle cx="194" cy="6" r="2" fill="currentColor" />
        </svg>
      </div>
      <div
        ref={listRef}
        hidden={headings.length === 0}
        role="tablist"
        aria-orientation="vertical"
        data-glass-host=""
        className="docs-toc-list relative isolate"
      >
        {headings.length > 0 && <GlassLens value={activeSlug} orientation="vertical" />}
        {headings.map(({ level, slug, text }) => {
          const active = slug === activeSlug;
          return (
            <a
              key={slug}
              role="tab"
              aria-selected={active}
              aria-current={active ? 'location' : undefined}
              href={`#${encodeURIComponent(slug)}`}
              title={text}
              className="docs-toc-link md3-state-layer"
              data-level={level}
              style={{ '--toc-level': level } as CSSProperties}
              onClick={select(slug)}
            >
              {active && (
                <span
                  aria-hidden
                  data-glass-highlight=""
                  className="docs-toc-link__highlight [[data-glass-moving]_&]:opacity-0"
                />
              )}
              <span className="docs-toc-link__label relative z-20 block [[data-glass-traveling]_&]:text-[var(--md-sys-color-on-surface-variant)]">
                {text}
              </span>
            </a>
          );
        })}
      </div>
      <div className="docs-toc-controls">
        <Md3GlassButton
          size="md"
          icon={<Md3Icon name="arrow_upward" />}
          iconPosition="start"
          className="docs-toc-top"
          onClick={toTop}
          aria-label="返回页面顶部"
        >
          返回顶部
        </Md3GlassButton>
      </div>
    </div>
  );
}

export default GlassDocsToc;
