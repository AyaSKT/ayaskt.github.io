import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { supportsViewTransitions } from 'astro:transitions/client';
import { navigationMotion, type MotionPage } from '../lib/navigation-motion';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let active: ViewTransition | undefined;
let lastSwap = -Infinity;

function plainClick(event: MouseEvent) {
  return event.isTrusted && !event.defaultPrevented && event.button === 0
    && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
}

// WebKit 移动持久化导航时，如果按下和松开发生在两个 body 上，可能丢失 click。
// 仅限同一枚主导航项上的鼠标短按。浏览器只要正常送达 click 就取消补偿。
let press: { tab: HTMLElement; x: number; y: number; swap: number } | undefined;
let recovery = 0;
document.addEventListener('pointerdown', (event) => {
  press = undefined;
  if (event.pointerType !== 'mouse' || !plainClick(event) || !(event.target instanceof Element)) return;
  const tab = event.target.closest<HTMLElement>('.md3-rail-tab');
  if (tab) press = { tab, x: event.clientX, y: event.clientY, swap: lastSwap };
}, true);
document.addEventListener('pointercancel', () => { press = undefined; });
document.addEventListener('pointerup', (event) => {
  const down = press;
  press = undefined;
  if (!down || down.swap === lastSwap || !plainClick(event) || event.pointerType !== 'mouse'
    || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) return;
  recovery = window.setTimeout(() => {
    if (down.tab.isConnected && !document.querySelector('dialog[open]')
      && down.tab.contains(document.elementFromPoint(down.x, down.y))) down.tab.click();
  }, 40);
}, true);

// 快照更新的那一帧，浏览器偶尔把真实点击派给 html。此时 elementFromPoint
// 也只能拿到 html，按常驻导航项的实际位置命中，不转发到刚换入的正文。
document.addEventListener('click', (event) => {
  clearTimeout(recovery);
  if (event.target !== document.documentElement || !plainClick(event)) return;
  if (!active && !document.documentElement.hasAttribute('data-astro-transition') && performance.now() - lastSwap >= 320) return;
  if (document.querySelector('dialog[open]')) return;
  const { clientX, clientY } = event;
  const rail = document.querySelector('[data-md3-rail]');
  for (const item of rail?.querySelectorAll<HTMLElement>('.md3-rail-tab, .md3-rail-brand, .md3-rail-tab__label') ?? []) {
    const rect = item.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom) continue;
    item.click();
    return;
  }
}, true);

function page(main: HTMLElement): MotionPage {
  const doc = main.firstElementChild instanceof HTMLElement ? main.firstElementChild.dataset : undefined;
  return {
    rail: Number(main.dataset.railOrder),
    section: doc?.docSection,
    course: doc?.courseId,
    courseOrder: Number(doc?.courseOrder),
    docOrder: Number(doc?.docOrder),
  };
}

document.addEventListener('astro:before-preparation', (event) => {
  const nav = event as TransitionBeforePreparationEvent;
  const current = document.getElementById('main');
  if (!current) return;
  const loader = nav.loader;
  const rapid = !!active || performance.now() - lastSwap < 320;
  active?.skipTransition();
  const same = nav.from.pathname.replace(/\/+$/, '') === nav.to.pathname.replace(/\/+$/, '');
  const source = nav.sourceElement?.closest('[data-md3-rail]') ? 'rail'
    : nav.sourceElement?.closest('[data-md3-search]') ? 'search' : 'content';
  // 没有原生快照的浏览器只在请求期间淡化旧内容，不为动画推迟换页。
  if (!supportsViewTransitions && !reduced.matches && !same) current.dataset.depart = 'fallback';
  nav.signal.addEventListener('abort', () => { delete current.dataset.depart; }, { once: true });
  nav.loader = async () => {
    await loader();
    if (nav.signal.aborted || nav.defaultPrevented) return;
    const next = nav.newDocument.getElementById('main');
    if (!next) return;
    const root = nav.newDocument.documentElement;
    if (nav.to.hash) next.querySelector('.docs-prose-body')?.setAttribute('data-anchor', '');
    if (nav.navigationType === 'traverse') root.dataset.restoreScroll = '';
    if (same || reduced.matches) {
      root.dataset.motion = 'still';
      return;
    }
    const plan = navigationMotion(page(current), page(next), source, nav.direction === 'back');
    root.dataset.motion = plan.kind;
    if (plan.reverse) root.dataset.reverse = '';
    const sidebar = (main: HTMLElement) => main.querySelector('.docs-sidebar')?.getAttribute('data-astro-transition-persist');
    const key = sidebar(current);
    if (key && key === sidebar(next)) root.dataset.keepSidebar = '';
    if (supportsViewTransitions && !rapid) {
      current.dataset.depart = root.hasAttribute('data-keep-sidebar') ? 'reading' : 'page';
      root.dataset.crossfade = '';
    }
  };
});

document.addEventListener('astro:before-swap', (event) => {
  const { viewTransition, newDocument } = event as TransitionBeforeSwapEvent;
  // 连点或浏览器取消快照时，新页面的 CSS 仍独立完成入场。
  void viewTransition.ready.catch(() => {});
  active = viewTransition;
  lastSwap = performance.now();
  void viewTransition.finished.finally(() => {
    if (active === viewTransition) active = undefined;
  });
  if (reduced.matches || !newDocument.documentElement.hasAttribute('data-crossfade')) viewTransition.skipTransition();
});
