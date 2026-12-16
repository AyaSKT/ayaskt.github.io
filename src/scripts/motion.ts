const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let revealObserver: IntersectionObserver | undefined;
let progress: HTMLProgressElement | null;
let progressPercent: HTMLElement | null;
let contentObserver: ResizeObserver | undefined;
let progressFrame = 0;
let toastTimer = 0;

function updateProgress() {
  progressFrame = 0;
  if (!progress) return;
  const scroller = document.scrollingElement;
  const max = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
  const value = scroller && max > 0 ? Math.max(0, Math.min(1, scroller.scrollTop / max)) : 0;
  progress.value = value;
  if (progressPercent) progressPercent.textContent = `${Math.round(value * 100)}%`;
}

function requestProgressUpdate() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}

function initMotion() {
  revealObserver?.disconnect();
  progress = document.querySelector<HTMLProgressElement>('[data-md3-reading-progress]');
  progressPercent = document.querySelector<HTMLElement>('[data-md3-progress-percent]');
  contentObserver?.disconnect();
  const article = document.querySelector('[data-md3-docs]');
  if (article) {
    contentObserver ??= new ResizeObserver(requestProgressUpdate);
    contentObserver.observe(article);
  }
  updateProgress();

  const targets = document.querySelectorAll<HTMLElement>('[data-md3-reveal]:not([data-md3-reveal="visible"])');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    targets.forEach((target) => { target.dataset.md3Reveal = 'visible'; });
    return;
  }

  revealObserver = new IntersectionObserver((entries, observer) => {
    let stagger = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
      entry.target.style.setProperty('--md3-reveal-delay', `${Math.min(stagger++, 5) * 45}ms`);
      entry.target.dataset.md3Reveal = 'visible';
      observer.unobserve(entry.target);
    }
  }, { threshold: 0, rootMargin: '0px 0px -24px' });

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

document.addEventListener('astro:page-load', initMotion);
reducedMotion.addEventListener('change', initMotion);
window.addEventListener('scroll', requestProgressUpdate, { passive: true });
window.addEventListener('resize', requestProgressUpdate);
document.addEventListener('load', requestProgressUpdate, true);
void document.fonts.ready.then(requestProgressUpdate);
initMotion();
