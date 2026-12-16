import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';

import { GlassLens } from '@/components/liquid-glass/glass-lens';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';

/** 点击后的静默期：平滑滚动还没落定，这段时间不许滚动追踪抢走高亮。 */
const LOCK_MS = 650;
/** 当前项回到目录可视区时保留的呼吸边距。 */
const SCROLL_INSET = 10;
/** 顶栏高度读不到时的兜底高度。 */
const TOPBAR_FALLBACK = 64;
/** 小于 1px 的位移视为没有发生，避免逐帧重启平滑滚动。 */
const PIXEL_EPSILON = 1;

export type DocsTocHeading = {
  /** 2 = h2，3 = h3；h3 再缩进一级。 */
  depth: number;
  slug: string;
  text: string;
};

export type GlassDocsTocProps = {
  /** 已由 Astro 端过滤到 h2/h3 的标题，顺序与正文一致。 */
  headings: DocsTocHeading[];
};

/** 每次现取：用户随时可以在系统里切换减弱动态效果。 */
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 顶栏底边：吸顶时读实际位置，隐藏或未布局时（display: none / 已滚出）按兜底高度算。 */
function topbarBottom() {
  return document.querySelector('.md3-topbar')?.getBoundingClientRect().bottom ?? TOPBAR_FALLBACK;
}

/**
 * 文档右侧本页大纲：纵向 GlassLens 承担选中态，阅读进度、滚动追踪与返回顶部都在岛内完成。
 *
 * 外层 `<aside class="docs-toc" data-md3-toc>` 留在 DocsToc.astro：sticky 与网格列由它承担，
 * 岛包装（astro-island 为 display: contents）不参与布局。透镜契约要求容器 `data-glass-host`、
 * 全容器只有一个 `[data-glass-highlight]`，因此只给选中项内嵌高亮片。
 */
export function GlassDocsToc({ headings }: GlassDocsTocProps) {
  const [activeSlug, setActiveSlug] = useState<string | null>(headings[0]?.slug ?? null);
  const [percent, setPercent] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** 锁定到期的时刻（performance.now()）：早于它不写回激活项。 */
  const lockUntilRef = useRef(0);
  /** 待执行的复核帧。 */
  const frameRef = useRef(0);

  const select = (slug: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    lockUntilRef.current = performance.now() + LOCK_MS;
    setActiveSlug(slug);
    window.history.replaceState(null, '', `#${encodeURIComponent(slug)}`);
    // href 里写的是编码后的 slug：解回来才是标题 id（纯 ASCII slug 上是恒等变换）。
    const target = document.getElementById(decodeURIComponent(encodeURIComponent(slug)));
    // 标题自带 scroll-margin-block-start，落点避让顶栏交给浏览器处理。
    target?.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'instant' : 'smooth' });
  };

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'instant' : 'smooth' });
  };

  useEffect(() => {
    const list = listRef.current;
    if (!list || headings.length === 0) return;

    // 标题与条目一一对应：正文里没渲染出来的标题直接跳过，不参与追踪。
    const entries = headings.flatMap(({ slug }) => {
      const heading = document.getElementById(slug);
      return heading ? [{ slug, heading }] : [];
    });
    if (entries.length === 0) return;

    const links = new Map<string, HTMLAnchorElement>();
    list.querySelectorAll<HTMLAnchorElement>('a[role="tab"]').forEach((link, index) => {
      const slug = headings[index]?.slug;
      if (slug) links.set(slug, link);
    });

    /** 只在当前项跑出目录可视区时挪动滚动祖先，并记住在途目标，避免逐帧重启平滑滚动。 */
    let pendingScroll = -1;
    const revealLink = (link: HTMLAnchorElement) => {
      const scroller = rootRef.current?.closest<HTMLElement>('.docs-toc');
      if (!scroller || !scroller.hasAttribute('data-scrollable') || scroller.scrollHeight - scroller.clientHeight < PIXEL_EPSILON) return;
      const box = scroller.getBoundingClientRect();
      const rect = link.getBoundingClientRect();
      let top = Number.NaN;
      if (rect.top < box.top + SCROLL_INSET) top = scroller.scrollTop + rect.top - box.top - SCROLL_INSET;
      else if (rect.bottom > box.bottom - SCROLL_INSET) top = scroller.scrollTop + rect.bottom - box.bottom + SCROLL_INSET;
      if (Number.isNaN(top)) {
        pendingScroll = -1;
        return;
      }
      top = Math.round(Math.max(0, Math.min(top, scroller.scrollHeight - scroller.clientHeight)));
      if (Math.abs(top - scroller.scrollTop) < PIXEL_EPSILON) {
        pendingScroll = -1;
        return;
      }
      if (top === pendingScroll) return;
      pendingScroll = top;
      scroller.scrollTo({ top, behavior: reduceMotion() ? 'instant' : 'smooth' });
    };

    const update = () => {
      frameRef.current = 0;
      const scroller = document.scrollingElement;
      // 进度与激活项在同一帧里结算，避免两条独立的滚动回路互相追赶。
      if (scroller) {
        const travel = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
        const ratio = Math.round((scroller.scrollTop / travel) * 100);
        setPercent(Math.min(100, Math.max(0, ratio)));
      }
      if (performance.now() < lockUntilRef.current) return;

      const threshold = Math.max(topbarBottom() + 12, Math.min(window.innerHeight * 0.24, 170));
      const atEnd = scroller !== null
        && scroller.scrollTop > 0
        && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      const found = atEnd
        ? entries.at(-1)
        : entries.findLast(({ heading }) => heading.getBoundingClientRect().top <= threshold);
      // 还没滚过第一个标题时，首项就是当前章节。
      const landed = found ?? entries[0];
      if (!landed) return;
      setActiveSlug((previous) => (previous === landed.slug ? previous : landed.slug));
      const link = links.get(landed.slug);
      if (link) revealLink(link);
    };

    const schedule = () => {
      if (frameRef.current) return;
      frameRef.current = requestAnimationFrame(update);
    };

    // 观察器只负责“该复核了”，真正的判定统一在 rAF 里做，避免回调洪水。
    const observer = new IntersectionObserver(schedule, { rootMargin: '0px 0px -70% 0px' });
    for (const { heading } of entries) observer.observe(heading);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frameRef.current);
      frameRef.current = 0;
    };
  }, [headings]);

  return (
    <div className="docs-toc-inner" ref={rootRef}>
      <div className="docs-toc-head">
        <h2>本页目录</h2>
        <strong className="docs-toc-progress" aria-live="off">{percent}%</strong>
        <div className="docs-toc-progress__track" role="presentation" aria-hidden="true">
          <span className="docs-toc-progress__bar" style={{ inlineSize: `${percent}%` }} />
        </div>
      </div>
      <div
        ref={listRef}
        role="tablist"
        aria-orientation="vertical"
        data-glass-host=""
        className="docs-toc-list relative isolate"
      >
        <GlassLens value={activeSlug} orientation="vertical" />
        {headings.map(({ depth, slug, text }) => {
          const active = slug === activeSlug;
          return (
            <a
              key={slug}
              role="tab"
              aria-selected={active}
              aria-current={active ? 'location' : undefined}
              href={`#${encodeURIComponent(slug)}`}
              className={`docs-toc-link${depth === 3 ? ' docs-toc-link--indent' : ''}`}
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
          className="bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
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
