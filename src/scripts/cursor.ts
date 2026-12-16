// 职责：为 M3 Expressive 布局提供磁吸反色指针（系统指针的接管层）。
// 仅在 (hover: hover) and (pointer: fine) 且未开启减弱动效时启用；
// 弹窗打开、输入类元素、触摸输入与离开视口时交还系统指针。
// 事件绑定只发生一次（window 标记），ClientRouter 换页时仅重建节点引用与状态。

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// 文本类输入控件交还系统指针；checkbox/radio/range 不在其列，保持自定义指针可见。
const HIDDEN_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select, [contenteditable="true"], iframe, [data-cursor="hidden"]';
const CHIP_SELECTOR = [
  '.md3-filter-chip',
  '.md3-rail-link',
  '.md3-rail-tab',
  '.md3-search-pill',
  '.md3-rail-glass__search',
  '.md3-rail-fab',
  '.md3-icon-button',
  '.md3-topbar-search',
  '.monet-swatch',
  '.lab-anchor',
  '.md3-code-copy',
  '.md3-code-group__tab',
  '.md3-mermaid-btn',
  'button[role="switch"]',
  '.monet-segment',
  '.monet-segments button',
  '[data-cursor="chip"]',
].join(', ');
const DRAG_SELECTOR = '.lab-shape-stage, .lab-race__runway, [data-cursor="drag"]';
const INTERACTIVE_SELECTOR = 'a, button, summary, .home-note, .docs-next-card, .lab-color-card, [data-cursor="default"]';
const SELECTED_SELECTOR = '[aria-pressed="true"], [aria-selected="true"], [aria-current="page"], [aria-checked="true"]';

type CursorMode = 'hidden' | 'chip' | 'drag' | 'default';

interface CursorTarget {
  mode: CursorMode;
  element: HTMLElement;
}

function startCursor() {
  let cursor = document.querySelector<HTMLElement>('[data-md3-cursor]');
  let label = document.querySelector<HTMLElement>('[data-md3-cursor-label]');
  let enabled = false;
  let dialogOpen = false;
  let activeTarget: HTMLElement | null = null;
  let activeMode: CursorMode | null = null;
  let chipTarget: HTMLElement | null = null;
  let chipFrame = 0;
  let leaveTimer = 0;

  function supportsCustomCursor() {
    return finePointer.matches && !reducedMotion.matches;
  }

  function hasOpenDialog() {
    return document.querySelector('dialog[open]') !== null;
  }

  // 元素带 transition:persist，换页后可能仍是同一节点，因此每次换页都重新查询。
  function refreshNodes() {
    cursor = document.querySelector<HTMLElement>('[data-md3-cursor]');
    label = document.querySelector<HTMLElement>('[data-md3-cursor-label]');
  }

  function setVisuallyHidden(hidden: boolean) {
    cursor?.classList.toggle('-visually-hidden', hidden);
    label?.classList.toggle('-visually-hidden', hidden);
  }

  function clearChipFrame() {
    if (chipFrame) cancelAnimationFrame(chipFrame);
    chipFrame = 0;
    chipTarget = null;
  }

  // 清理一次交互的临时态：尺寸、圆角、标签与磁吸 rAF。
  function clearInteractionState() {
    clearChipFrame();
    activeTarget = null;
    activeMode = null;
    cursor?.classList.remove('-active', '-chip');
    if (cursor) {
      cursor.style.width = '';
      cursor.style.height = '';
      cursor.style.borderRadius = '';
    }
    if (label) {
      label.textContent = '';
      label.classList.remove('-active');
      label.style.transform = '';
    }
  }

  // 停用或换页时复位到静止态。
  function resetState() {
    window.clearTimeout(leaveTimer);
    leaveTimer = 0;
    cursor?.classList.remove('-leaving', '-pressed');
    clearInteractionState();
  }

  function disableCursor() {
    enabled = false;
    dialogOpen = false;
    resetState();
    document.documentElement.classList.remove('md3-custom-cursor');
    cursor?.classList.remove('is-visible', '-visually-hidden');
    label?.classList.remove('-visually-hidden');
  }

  // 弹窗占用顶层时交还系统指针，关闭后按当前媒体条件恢复。
  function syncDialogState() {
    if (!enabled) return;
    dialogOpen = hasOpenDialog();
    document.documentElement.classList.toggle('md3-custom-cursor', !dialogOpen);
    setVisuallyHidden(dialogOpen);
    if (dialogOpen) resetState();
  }

  function applyEnabled() {
    refreshNodes();
    if (!supportsCustomCursor()) {
      disableCursor();
      return;
    }
    enabled = true;
    syncDialogState();
  }

  function refresh() {
    refreshNodes();
    resetState();
    applyEnabled();
  }

  function resolveTarget(target: EventTarget | null): CursorTarget | null {
    if (!(target instanceof Element)) return null;
    const dialog = target.closest<HTMLElement>('dialog');
    if (dialog) return { mode: 'hidden', element: dialog };
    const hidden = target.closest<HTMLElement>(HIDDEN_SELECTOR);
    if (hidden) return { mode: 'hidden', element: hidden };
    const chip = target.closest<HTMLElement>(CHIP_SELECTOR);
    if (chip) return { mode: 'chip', element: chip };
    const drag = target.closest<HTMLElement>(DRAG_SELECTOR);
    if (drag) return { mode: 'drag', element: drag };
    const interactive = target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
    if (interactive) return { mode: 'default', element: interactive };
    return null;
  }

  // 选中态用 10px 方形感圆角，其余沿用控件自身圆角。
  function chipRadius(target: HTMLElement) {
    if (target.matches(SELECTED_SELECTOR)) return '10px';
    const radius = getComputedStyle(target).borderRadius.trim();
    if (!radius || radius === '0px') return '999px';
    return radius;
  }

  function startChipTracking(target: HTMLElement) {
    chipTarget = target;
    if (chipFrame) return;
    const step = () => {
      chipFrame = 0;
      const element = chipTarget;
      if (!element || !cursor) return;
      const rect = element.getBoundingClientRect();
      cursor.style.left = `${rect.left + rect.width / 2}px`;
      cursor.style.top = `${rect.top + rect.height / 2}px`;
      cursor.style.width = `${Math.max(24, rect.width)}px`;
      cursor.style.height = `${Math.max(24, rect.height)}px`;
      cursor.style.borderRadius = chipRadius(element);
      chipFrame = requestAnimationFrame(step);
    };
    chipFrame = requestAnimationFrame(step);
  }

  function beginInteraction(element: HTMLElement, mode: CursorMode) {
    clearInteractionState();
    window.clearTimeout(leaveTimer);
    leaveTimer = 0;
    activeTarget = element;
    activeMode = mode;
    cursor?.classList.remove('-leaving');
    cursor?.classList.add('-active');
  }

  // 离开交互目标：回落到 26px 圆点并播放离开缓动，450ms 后清掉临时尺寸。
  function leaveInteraction() {
    if (!cursor) return;
    const wasActive = activeTarget !== null || chipTarget !== null || cursor.classList.contains('-active');
    if (!wasActive) return;
    clearInteractionState();
    window.clearTimeout(leaveTimer);
    cursor.classList.add('-leaving');
    cursor.style.width = '26px';
    cursor.style.height = '26px';
    cursor.style.borderRadius = '999px';
    leaveTimer = window.setTimeout(() => {
      leaveTimer = 0;
      if (!cursor) return;
      cursor.classList.remove('-leaving');
      cursor.style.width = '';
      cursor.style.height = '';
      cursor.style.borderRadius = '';
    }, 450);
  }

  function syncLabel(target: HTMLElement) {
    if (!label) return;
    const source = target.closest<HTMLElement>('[data-cursor-label]');
    const text = source?.dataset.cursorLabel?.trim() ?? '';
    if (!text) {
      label.textContent = '';
      label.classList.remove('-active');
      label.style.transform = '';
      return;
    }
    label.textContent = text;
    label.classList.add('-active');
    // 右侧空间不足时翻转到指针左侧，避免标签溢出视口。
    const rect = target.getBoundingClientRect();
    const flipped = rect.right + 16 + label.offsetWidth > window.innerWidth;
    label.style.transform = flipped ? 'translate3d(calc(-100% - 16px), -50%, 0)' : 'translate3d(0, -50%, 0)';
  }

  function handleMove(event: PointerEvent) {
    if (!enabled || !cursor) return;
    if (event.pointerType === 'touch') {
      disableCursor();
      return;
    }

    const { clientX: x, clientY: y } = event;
    // 弹窗打开时只同步坐标，指针本体由 -visually-hidden 隐藏。
    if (dialogOpen) {
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
      return;
    }

    const target = resolveTarget(event.target);
    if (!target) {
      leaveInteraction();
      cursor.classList.add('is-visible');
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
      return;
    }

    // 输入类元素与 iframe 保留系统指针，自定义指针让位隐藏。
    if (target.mode === 'hidden') {
      if (activeTarget !== null) clearInteractionState();
      cursor.classList.remove('is-visible');
      return;
    }

    cursor.classList.add('is-visible');
    if (label) {
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
    }

    if (target.mode === 'chip') {
      if (activeMode !== 'chip' || activeTarget !== target.element) {
        beginInteraction(target.element, 'chip');
        cursor.classList.add('-chip');
        startChipTracking(target.element);
      }
      return;
    }

    if (target.mode === 'drag') {
      if (activeMode !== 'drag' || activeTarget !== target.element) {
        beginInteraction(target.element, 'drag');
        cursor.style.borderRadius = '999px';
        cursor.style.width = '76px';
        cursor.style.height = '38px';
      }
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
      return;
    }

    if (activeMode !== 'default' || activeTarget !== target.element) {
      beginInteraction(target.element, 'default');
      cursor.style.borderRadius = '999px';
      syncLabel(target.element);
    }
    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;
  }

  function handleDown(event: PointerEvent) {
    if (!enabled || !cursor) return;
    if (event.pointerType === 'touch') {
      disableCursor();
      return;
    }
    if (dialogOpen) return;
    cursor.classList.add('-pressed');
    if (activeMode === 'drag') {
      cursor.style.width = '66px';
      cursor.style.height = '30px';
    }
  }

  function handleUp(event: PointerEvent) {
    if (!enabled || !cursor) return;
    if (event.pointerType === 'touch') {
      disableCursor();
      return;
    }
    cursor.classList.remove('-pressed');
    if (activeMode === 'drag') {
      cursor.style.width = '76px';
      cursor.style.height = '38px';
    }
  }

  // 离开视口或窗口失焦时只隐藏并停掉磁吸追踪，回来即可继续跟随。
  function handleLeave() {
    if (!enabled) return;
    clearInteractionState();
    cursor?.classList.remove('is-visible');
  }

  function handleBeforeSwap() {
    clearChipFrame();
    activeTarget = null;
    activeMode = null;
    window.clearTimeout(leaveTimer);
    leaveTimer = 0;
    cursor?.classList.remove('-active', '-chip', '-pressed', '-leaving');
    if (label) {
      label.textContent = '';
      label.classList.remove('-active');
      label.style.transform = '';
    }
    if (cursor) {
      cursor.style.width = '';
      cursor.style.height = '';
      cursor.style.borderRadius = '';
    }
  }

  document.addEventListener('pointermove', handleMove, { passive: true });
  document.addEventListener('pointerdown', handleDown, { passive: true });
  document.addEventListener('pointerup', handleUp, { passive: true });
  document.addEventListener('pointercancel', handleUp, { passive: true });
  document.addEventListener('pointerleave', handleLeave, { passive: true });
  document.addEventListener('mouseleave', handleLeave, { passive: true });
  window.addEventListener('blur', handleLeave);
  document.addEventListener('astro:before-swap', handleBeforeSwap);
  document.addEventListener('astro:after-swap', refresh);
  document.addEventListener('astro:page-load', refresh);
  document.addEventListener('toggle', syncDialogState, true);
  finePointer.addEventListener('change', refresh);
  reducedMotion.addEventListener('change', refresh);

  // 弹窗开关只改 open 属性，用 body 级观察者即可覆盖 ThemeStudio 与 SearchModal。
  const dialogObserver = new MutationObserver(syncDialogState);
  dialogObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  refresh();
}

const cursorWindow: Window & { md3CursorBound?: boolean } = window;
if (!cursorWindow.md3CursorBound) {
  cursorWindow.md3CursorBound = true;
  startCursor();
}

// 声明为模块，避免顶层 const 与同目录脚本落入同一全局作用域。
export {};
