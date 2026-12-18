import type { TransitionBeforeSwapEvent } from 'astro:transitions/client';

// 磁吸反色指针。事件只记录最后一次输入，同一帧先测量目标，再更新固定叠层。
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const forcedColors = matchMedia('(forced-colors: active)');

const HIDDEN_SELECTOR = [
  'dialog', '[role="dialog"]', '[role="alertdialog"]', 'iframe', '[data-cursor="hidden"]',
  'input:not([type="checkbox"], [type="radio"], [type="range"])', 'textarea', 'select',
  '[contenteditable]:not([contenteditable="false"])',
].join(', ');
// 原生控件和玻璃控件共用交互语义，命中图标、文字时向上找最近的操作。
const INTERACTIVE_SELECTOR = [
  'a[href]', 'button', 'summary', 'input[type="checkbox"]', 'input[type="radio"]', 'label[for]',
  '[role="button"]', '[role="link"]', '[role="tab"]', '[role="switch"]', '[role="radio"]',
  '[role="checkbox"]', '[role="menuitem"]', '[data-cursor="chip"]', '[data-cursor="default"]',
  // 大卡片只在可见的操作入口上吸附。
  '.home-note__meta > svg', '.docs-next-card > svg', '.md3-course-index__arrow',
  '.home-friend__action', 'a.home-update .home-update__more',
].join(', ');
const DISABLED_SELECTOR = ':disabled, [aria-disabled="true"], [data-disabled], [inert]';
const DRAG_SELECTOR = '.lab-shape-stage, .lab-race__runway, [data-cursor="drag"]';
const SELECTED_SELECTOR = '[aria-pressed="true"], [aria-selected="true"], [aria-current="page"], [aria-checked="true"]';

type CursorMode = 'hidden' | 'chip' | 'drag' | 'default' | 'idle';

function chipBounds(target: Element) {
  if (target.matches('[data-cursor="chip"]')) return target.getBoundingClientRect();
  // 最宽覆盖正文的一行折叠标题。跨行链接、图文卡片仍让圆点跟随实际点击位置。
  const boxes = target.getClientRects();
  if (boxes.length !== 1) return null;
  const box = boxes[0];
  return box.width > 0 && box.width <= 720 && box.height > 0 && box.height <= 96 ? box : null;
}

function chipRadius(target: Element, box: DOMRect) {
  if (target.matches(SELECTED_SELECTOR)) return '10px';
  const radius = getComputedStyle(target).borderRadius;
  const half = Math.min(box.width, box.height) / 2;
  // rounded-full 的计算值可达数千万像素，按真实半径插值才能平滑过渡到小圆角。
  if (!radius || radius === '0px') return `${Math.min(half, 8)}px`;
  return /^\S+px$/.test(radius) && parseFloat(radius) > half ? `${half}px` : radius;
}

function startCursor() {
  let cursor: HTMLElement | null;
  let label: HTMLElement | null;
  let enabled = false;
  let dialogOpen = false;
  let touch = false;
  let inside = false;
  let pressed = false;
  let x = 0;
  let y = 0;
  let frame = 0;
  let hit: Element | null = null;
  let lastHit: Element | null = null;
  let active: Element | null = null;
  let bounds: DOMRect | null = null;
  let mode: CursorMode = 'hidden';
  let measure = false;
  let nativeScrollbar: HTMLElement | null = null;

  // 只在命中胶囊期间观察其尺寸、玻璃引擎的位移和选中态。静止时没有常驻 rAF。
  const chipResize = new ResizeObserver(updateChip);
  const chipChanges = new MutationObserver(updateChip);

  function schedule() {
    if (enabled && inside && !frame) frame = requestAnimationFrame(paint);
  }

  function updateChip() {
    if (mode !== 'chip') return;
    measure = true;
    schedule();
  }

  function retarget() {
    // 滚动时指针可能静止，原先的链接已移出指针下方。嵌套滚动区也必须重新命中。
    hit = null;
    measure = true;
    schedule();
  }

  // 部分内核在原生滚动条上不再派发移动事件；释放 DOM 圆点，由该滚动条的 CSS 光标接手。
  function scrollbar(target: HTMLElement | null) {
    if (target === nativeScrollbar) return;
    nativeScrollbar?.removeAttribute('data-md3-scrollbar-pointer');
    nativeScrollbar = target;
    nativeScrollbar?.setAttribute('data-md3-scrollbar-pointer', '');
  }

  function setTarget(next: Element | null, nextMode: CursorMode) {
    if (active === next && mode === nextMode) return;
    if (mode === 'chip') {
      chipResize.disconnect();
      chipChanges.disconnect();
    }
    active = next;
    mode = nextMode;
    if (next && mode === 'chip') {
      measure = true;
      chipResize.observe(next);
      chipChanges.observe(next, {
        attributes: true,
        attributeFilter: [
          'style', 'class', 'disabled', 'aria-disabled', 'data-disabled',
          'aria-pressed', 'aria-selected', 'aria-current', 'aria-checked',
        ],
      });
    }
  }

  function resolveTarget(node: Element) {
    if (node.closest(HIDDEN_SELECTOR)) return setTarget(null, 'hidden');
    const drag = node.closest(DRAG_SELECTOR);
    if (drag) return setTarget(drag, 'drag');
    const target = node.closest(INTERACTIVE_SELECTOR);
    if (!target || target.closest(DISABLED_SELECTOR)) return setTarget(null, 'idle');
    if (target instanceof HTMLLabelElement
      && !target.control?.matches('button:enabled, input:enabled:is([type="checkbox"], [type="radio"])')) {
      return setTarget(null, 'idle');
    }
    if (target.closest('[data-cursor="default"], [data-cursor-label]')) return setTarget(target, 'default');
    setTarget(target, 'chip');
  }

  function paint() {
    frame = 0;
    if (!enabled || !cursor || !inside) return;
    const previous = mode;
    const oldTarget = active;
    if (!hit?.isConnected) hit = document.elementFromPoint(x, y);
    if (!hit) setTarget(null, 'hidden');
    else if (hit !== lastHit || measure) resolveTarget(hit);
    lastHit = hit;

    // 同一磁吸目标内的普通鼠标移动无需再测量；滚动、按压和尺寸变化才刷新边界。
    const wasSnapped = !!bounds;
    if (mode !== 'chip' || !active) bounds = null;
    else if (measure) bounds = chipBounds(active);
    const rect = measure ? bounds : null;
    const radius = active && rect ? chipRadius(active, rect) : '';
    measure = false;

    if (previous !== mode || oldTarget !== active || wasSnapped !== !!bounds) {
      cursor.classList.toggle('is-visible', mode !== 'hidden');
      cursor.classList.toggle('-active', !!active);
      cursor.classList.toggle('-chip', !!bounds);
      cursor.classList.toggle('-drag', mode === 'drag');
      if (wasSnapped && !bounds) {
        cursor.style.width = cursor.style.height = cursor.style.borderRadius = '';
      }
      if (label) {
        const text = mode === 'default' ? active?.closest<HTMLElement>('[data-cursor-label]')?.dataset.cursorLabel?.trim() : '';
        label.textContent = text || '';
        label.classList.toggle('-active', !!text);
      }
    }
    cursor.classList.toggle('-pressed', pressed);
    if (mode === 'hidden') return;
    if (rect) {
      cursor.style.width = `${Math.max(24, rect.width)}px`;
      cursor.style.height = `${Math.max(24, rect.height)}px`;
      cursor.style.borderRadius = radius;
      cursor.style.translate = `${rect.left + rect.width / 2}px ${rect.top + rect.height / 2}px`;
    } else if (!bounds) {
      cursor.style.translate = `${x}px ${y}px`;
    }
    if (label?.textContent) {
      label.style.translate = `${x}px ${y}px`;
      label.classList.toggle('-flipped', x + 216 > window.innerWidth);
    }
  }

  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    hit = lastHit = null;
    bounds = null;
    pressed = false;
    scrollbar(null);
    setTarget(null, 'hidden');
    if (cursor) {
      cursor.classList.remove('is-visible', '-pressed', '-active', '-chip', '-drag');
      cursor.style.width = cursor.style.height = cursor.style.borderRadius = '';
    }
    if (label) {
      label.textContent = '';
      label.classList.remove('-active', '-flipped');
    }
  }

  function enable(value: boolean) {
    enabled = value;
    document.documentElement.classList.toggle('md3-custom-cursor', value);
    if (!value) reset();
    else retarget();
  }

  function supported() {
    return !touch && finePointer.matches && !reducedMotion.matches && !forcedColors.matches;
  }

  function refresh() {
    cursor = document.querySelector<HTMLElement>('[data-md3-cursor]');
    label = document.querySelector<HTMLElement>('[data-md3-cursor-label]');
    dialogOpen = !!document.querySelector('dialog[open]');
    enable(!!cursor && supported() && !dialogOpen);
  }

  function pointer(event: PointerEvent) {
    touch = event.pointerType === 'touch';
    if (touch) {
      inside = false;
      if (enabled) enable(false);
      return;
    }
    x = event.clientX;
    y = event.clientY;
    inside = true;
    // 触屏设备再次使用鼠标时可恢复。弹窗内记录位置，关闭后原地重新命中。
    if (!enabled && supported() && !dialogOpen && cursor) enable(true);
    if (!enabled) return;
    hit = event.target instanceof Element ? event.target : null;
    if (event.type === 'pointerdown' || event.type === 'pointerup') {
      pressed = event.type === 'pointerdown';
      measure = true;
      // 拖动原生滑块时，Chrome / WebKit 只有 scroll 事件，没有可用于跟随的坐标。
      if ((pressed || nativeScrollbar === hit) && hit instanceof HTMLElement) {
        const gutter = hit === document.documentElement
          ? x >= hit.clientWidth || y >= hit.clientHeight
          : (event.offsetX >= hit.clientWidth && hit.scrollHeight > hit.clientHeight)
            || (event.offsetY >= hit.clientHeight && hit.scrollWidth > hit.clientWidth);
        if (gutter) {
          const owner = hit;
          leave();
          scrollbar(owner);
          return;
        }
      }
    }
    if (nativeScrollbar) scrollbar(null);
    schedule();
  }

  function leave() {
    inside = false;
    reset();
  }

  const passive = { capture: true, passive: true };
  // 组件水合、折叠和入场动画都可能在鼠标静止时换掉命中元素。
  document.addEventListener('pointerover', pointer, passive);
  document.addEventListener('pointermove', pointer, passive);
  document.addEventListener('pointerdown', pointer, passive);
  document.addEventListener('pointerup', pointer, passive);
  document.addEventListener('pointercancel', leave);
  document.addEventListener('pointerleave', leave);
  document.addEventListener('pointerout', (event) => {
    if (!enabled || event.relatedTarget || event.pointerType === 'touch') return;
    leave();
    // WebKit 进入视口滚动槽时只发一次 pointerout，不触发 document 的 pointerleave。
    const root = document.documentElement;
    if (event.clientX >= root.clientWidth || event.clientY >= root.clientHeight) scrollbar(root);
  }, passive);
  document.addEventListener('scroll', retarget, passive);
  // 入场位移不会触发 ResizeObserver。菜单或其祖先停稳后，校准静止指针下的控件。
  function settle(event: Event) {
    if (bounds && event.target instanceof Element && event.target.contains(active)) retarget();
  }
  document.addEventListener('animationend', settle, passive);
  document.addEventListener('transitionend', settle, passive);
  window.addEventListener('resize', retarget);
  window.addEventListener('blur', leave);
  document.addEventListener('astro:before-swap', (event) => {
    reset();
    // 在脱离文档的根节点上预置状态，避免新页面完成首轮布局后再触发一次全页样式重算。
    const { newDocument } = event as TransitionBeforeSwapEvent;
    newDocument.documentElement.classList.toggle('md3-custom-cursor', supported());
  });
  document.addEventListener('astro:after-swap', refresh);
  document.addEventListener('astro:page-load', retarget);
  for (const media of [finePointer, reducedMotion, forcedColors]) media.addEventListener('change', refresh);

  // ClientRouter 会替换 body，监听稳定的根节点，避免旧 body 和失效的弹窗监听滞留。
  const dialogs = new MutationObserver((changes) => {
    if (changes.some(({ target }) => target instanceof HTMLDialogElement)) refresh();
  });
  dialogs.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'] });
  refresh();
}

const cursorWindow: Window & { md3CursorBound?: boolean } = window;
if (!cursorWindow.md3CursorBound) {
  cursorWindow.md3CursorBound = true;
  startCursor();
}

export {};
