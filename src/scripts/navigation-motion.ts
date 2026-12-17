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

// WebKit 会缓存失败的预加载。只在失败后换一个请求地址，成功后继续复用它。
const styleRetries = new Map<string, string>();
let pendingStyles: HTMLLinkElement[] = [];

function retryStyleOnNextPage(link: HTMLLinkElement) {
  const url = new URL(link.href);
  url.searchParams.set('retry', String(Date.now()));
  styleRetries.set(url.pathname, url.pathname + url.search);
}

// 各路由共享布局样式。发布前后，缓存的 HTML 可能指向已经下线的 CSS。
// Astro 预加载失败仍会换页，且仅按 href 判断是否复用，不能让失效链接占住下一次重试。
function keepLayoutStyles(next: Document) {
  // 连点时撤下上一页尚未全部就绪的新样式，避免半套样式残留。
  for (const link of pendingStyles) link.remove();
  pendingStyles = [];
  const styles = (doc: Document) => Array.from(
    doc.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href^="/_astro/"]:not([media])'),
  );
  const current = styles(document).filter(link => {
    if (link.sheet?.cssRules.length) return true;
    retryStyleOnNextPage(link);
    link.remove();
    return false;
  });
  const incoming = styles(next);
  for (const link of incoming) {
    const retry = styleRetries.get(new URL(link.href).pathname);
    if (retry) link.setAttribute('href', retry);
  }
  const replaced = current.filter(link => !incoming.some(other => other.href === link.href));
  if (!replaced.length) return;

  // 在新 head 中补上同址链接，换页时 Astro 会保留已生效的原节点。
  for (const link of replaced) next.head.append(link.cloneNode());
  const added = incoming.filter(link => !current.some(other => other.href === link.href));
  if (!added.length) return;
  pendingStyles = added;
  const results = added.map(link => new Promise<boolean>(resolve => {
    link.media = 'not all';
    link.addEventListener('load', () => resolve(!!link.sheet?.cssRules.length), { once: true });
    link.addEventListener('error', () => resolve(false), { once: true });
  }));
  void Promise.all(results).then(loaded => {
    if (pendingStyles !== added) return;
    pendingStyles = [];
    if (loaded.every(Boolean)) {
      for (const link of added) link.removeAttribute('media');
      for (const link of replaced) link.remove();
    } else {
      added.forEach((link, index) => {
        if (!loaded[index]) retryStyleOnNextPage(link);
        link.remove();
      });
    }
  });
}

document.addEventListener('astro:before-swap', (event) => {
  const { viewTransition, newDocument } = event as TransitionBeforeSwapEvent;
  if (import.meta.env.PROD) keepLayoutStyles(newDocument);
  // 连点或浏览器取消快照时，新页面的 CSS 仍独立完成入场。
  void viewTransition.ready.catch(() => {});
  active = viewTransition;
  lastSwap = performance.now();
  void viewTransition.finished.finally(() => {
    if (active === viewTransition) active = undefined;
  });
  if (reduced.matches || !newDocument.documentElement.hasAttribute('data-crossfade')) viewTransition.skipTransition();
});
