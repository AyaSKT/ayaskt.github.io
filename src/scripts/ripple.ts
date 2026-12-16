const selector = '[data-md3-ripple]';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pointerRipples = new Map<number, () => void>();

function startRipple(target: HTMLElement, origin?: { x: number; y: number }) {
  if (reducedMotion.matches || target.matches(':disabled, [aria-disabled="true"]')) return;

  const { width, height, left, top } = target.getBoundingClientRect();
  const x = origin ? origin.x - left : width / 2;
  const y = origin ? origin.y - top : height / 2;
  const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const clip = document.createElement('span');
  clip.className = 'md3-ripple-clip';
  clip.setAttribute('aria-hidden', 'true');

  const ripple = document.createElement('span');
  ripple.className = 'md3-ripple';
  ripple.style.inlineSize = ripple.style.blockSize = `${2 * radius}px`;
  ripple.style.left = `${x - radius}px`;
  ripple.style.top = `${y - radius}px`;
  clip.append(ripple);
  target.append(clip);

  return () => {
    requestAnimationFrame(() => {
      ripple.setAttribute('data-released', '');
      window.setTimeout(() => clip.remove(), 240);
    });
  };
}

function releasePressedRipples() {
  for (const release of pointerRipples.values()) release();
  pointerRipples.clear();
}

function bindRipples() {
  document.addEventListener('pointerdown', (event: PointerEvent) => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
    if (!target || event.button !== 0) return;
    const release = startRipple(target, { x: event.clientX, y: event.clientY });
    if (release) pointerRipples.set(event.pointerId, release);
  });

  const onRelease = ({ pointerId }: PointerEvent) => {
    pointerRipples.get(pointerId)?.();
    pointerRipples.delete(pointerId);
  };
  window.addEventListener('pointerup', onRelease);
  window.addEventListener('pointercancel', onRelease);
  window.addEventListener('blur', releasePressedRipples);

  // Released before the old document is swapped out so no ripple keeps detached nodes alive.
  document.addEventListener('astro:before-swap', releasePressedRipples);

  document.addEventListener('click', (event: MouseEvent) => {
    if (event.detail !== 0) return;
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
    if (!target) return;
    const release = startRipple(target);
    if (release) window.setTimeout(release, 180);
  });
}

const rippleWindow: Window & { md3RippleBound?: boolean } = window;
if (!rippleWindow.md3RippleBound) {
  rippleWindow.md3RippleBound = true;
  bindRipples();
}
