import './navigation-motion';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let revealObserver: IntersectionObserver | undefined;
let mathObserver: IntersectionObserver | undefined;
let progress: HTMLProgressElement | null;
let progressPercent: ChildNode | null;
let progressBar: HTMLElement | null;
let currentMain: HTMLElement | null;
let contentObserver: ResizeObserver | undefined;
let progressFrame = 0;
let toastTimer = 0;

function updateProgress() {
  progressFrame = 0;
  if (!progress) return;
  const scroller = document.scrollingElement;
  const max = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
  // 与本页目录一致：无需滚动就能读完的短页视为已读完。
  const value = scroller && max > 0 ? Math.max(0, Math.min(1, scroller.scrollTop / max)) : 1;
  if (progress.value !== value) progress.value = value;
  const percent = `${Math.round(value * 100)}%`;
  if (progressPercent && progressPercent.nodeValue !== percent) progressPercent.nodeValue = percent;
  if (progressBar) {
    const transform = `scaleX(${value})`;
    if (progressBar.style.transform !== transform) progressBar.style.transform = transform;
  }
}

function requestProgressUpdate() {
  if (progress && !progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}

// 原生转场捕获会强制展开 content-visibility:auto 的整篇公式树。
// 仅按需唤醒有精确占位的视觉层，MathML、复制按钮、打印和无脚本阅读始终可用。
function prepareLongArticle(article: Element) {
  // 深链或恢复阅读位置时不能等首次观察回调，让浏览器直接排版落点。
  if (location.hash || document.documentElement.hasAttribute('data-restore-scroll')
    || !('IntersectionObserver' in window) || !CSS.supports('contain-intrinsic-block-size', 'auto 1em')) return;
  const formulas = article.querySelectorAll('.md3-math-sized:not([data-typeset])');
  if (formulas.length < 24) return;
  mathObserver ??= new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.target.isConnected) continue;
      entry.target.setAttribute('data-typeset', '');
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '1200px 0px' });
  article.setAttribute('data-defer-math', '');
  for (const [index, formula] of formulas.entries()) {
    if (index < 8) formula.setAttribute('data-typeset', '');
    else mathObserver.observe(formula);
  }
}

function initMotion() {
  const main = document.getElementById('main');
  if (!main || main === currentMain) return;
  currentMain = main;
  revealObserver?.disconnect();
  mathObserver?.disconnect();
  progress = document.querySelector<HTMLProgressElement>('[data-md3-reading-progress]');
  progressPercent = document.querySelector('[data-md3-progress-percent]')?.firstChild ?? null;
  progressBar = document.querySelector<HTMLElement>('[data-md3-progress-bar]');
  contentObserver?.disconnect();
  const article = document.querySelector('[data-md3-docs]');
  if (article) {
    prepareLongArticle(article);
    contentObserver ??= new ResizeObserver(requestProgressUpdate);
    contentObserver.observe(article);
  }
  requestProgressUpdate();

  const targets = main.querySelectorAll<HTMLElement>('[data-md3-reveal]:not([data-md3-reveal="visible"])');
  if (!targets.length) return;
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    targets.forEach((target) => { target.dataset.md3Reveal = 'visible'; });
    return;
  }

  revealObserver = new IntersectionObserver((entries, observer) => {
    let stagger = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
      entry.target.style.setProperty('--md3-reveal-delay', `${Math.min(stagger++, 5) * 62}ms`);
      entry.target.dataset.md3Reveal = 'visible';
      observer.unobserve(entry.target);
    }
  }, { threshold: 0, rootMargin: '0px 0px 48px' });

  targets.forEach((target) => {
    target.dataset.md3Reveal = 'pending';
    revealObserver?.observe(target);
  });
}

export function showMd3Toast(message: string) {
  window.dispatchEvent(new CustomEvent('md3:toast', { detail: { message } }));
}

window.addEventListener('md3:toast', (event) => {
  const message = (event as CustomEvent<{ message?: string }>).detail?.message;
  const snackbar = document.querySelector<HTMLElement>('[data-md3-snackbar]');
  if (!message || !snackbar) return;
  window.clearTimeout(toastTimer);
  snackbar.textContent = message;
  snackbar.dataset.open = '';
  toastTimer = window.setTimeout(() => {
    snackbar.textContent = '';
    delete snackbar.dataset.open;
  }, 3000);
});

document.addEventListener('astro:after-swap', initMotion);
reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  revealObserver?.disconnect();
  currentMain?.querySelectorAll('[data-md3-reveal="pending"]').forEach(target => target.setAttribute('data-md3-reveal', 'visible'));
});
window.addEventListener('scroll', requestProgressUpdate, { passive: true });
window.addEventListener('resize', requestProgressUpdate);
initMotion();
