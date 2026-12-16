import { showMd3Toast } from './motion';

const desktopSidebar = matchMedia('(min-width: 1080px)');
const mermaidImport = () => import('mermaid').then(({ default: mermaid }) => mermaid);
type MermaidInstance = Awaited<ReturnType<typeof mermaidImport>>;
const MERMAID_RENDER_DELAY = 110;
// MathCopy 用的两个图标（Material Symbols content_copy / check）：运行期直接建 SVG，不新增 icons.ts 条目。
const mathCopyIconPaths = [
  'M360-240q-33 0-56.5-23.5T280-320v-480q0-33 23.5-56.5T360-880h360q33 0 56.5 23.5T800-800v480q0 33-23.5 56.5T720-240H360Zm0-80h360v-480H360v480ZM200-80q-33 0-56.5-23.5T120-160v-560h80v560h440v80H200Z',
  'M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z',
];

let mermaidPromise: ReturnType<typeof mermaidImport> | undefined;
// Markmap 只在页面里真的出现 `<md3-mindmap>` 时才加载：普通 .md 页面零下载。
const mindmapImport = () => import('./mindmap');
type MindmapModule = Awaited<ReturnType<typeof mindmapImport>>;
let mindmapPromise: ReturnType<typeof mindmapImport> | undefined;
let mindmapModule: MindmapModule | undefined;
let renderQueue = Promise.resolve();
let renderRevision = 0;
let diagramSequence = 0;
let tabObserver: ResizeObserver | undefined;
let asideObserver: ResizeObserver | undefined;
let asideFrame = 0;
let stickyAsides: { aside: HTMLElement; content: HTMLElement }[] = [];
let mermaidTimer = 0;
let currentPage: HTMLElement | null = null;
// 单击公式复制时用 pointerdown 起点判断这次点击是否只是一次"没拖动"的点击。
let pointerOrigin: { x: number; y: number } | undefined;
// 打印前被临时展开的折叠块，打印结束或切页时逐个还原。
let printOpenedDetails: HTMLDetailsElement[] = [];
const copyTimers = new WeakMap<HTMLElement, number>();
const renderingMermaid = new WeakSet<HTMLElement>();

function decodeMermaid(value: string) {
  return new TextDecoder().decode(Uint8Array.from(atob(value), (character) => character.charCodeAt(0)));
}

function mermaidViewports(scope: ParentNode) {
  return Array.from(scope.querySelectorAll<HTMLElement>('[data-mermaid-source]'));
}

// Hidden tab panels report no client rects, so they are skipped until shown.
function isMermaidVisible(viewport: HTMLElement) {
  if (viewport.closest<HTMLElement>('[role="tabpanel"][hidden]')) return false;
  return viewport.getClientRects().length > 0;
}

function showMermaidSource(viewport: HTMLElement, source: string) {
  const fallback = document.createElement('pre');
  fallback.className = 'md3-mermaid-loading';
  fallback.tabIndex = 0;
  fallback.textContent = source;
  viewport.replaceChildren(fallback);
  viewport.dataset.mermaidFailed = '';
}

function configureMermaid(mermaid: MermaidInstance) {
  const root = document.documentElement;
  const tokens = getComputedStyle(root);
  const themeColor = (role: string) => tokens.getPropertyValue(`--md-sys-color-${role}`).trim();
  const fontFamily = "'Noto Sans SC Variable', sans-serif";
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    htmlLabels: false,
    suppressErrorRendering: true,
    theme: 'base',
    fontFamily,
    themeVariables: {
      darkMode: root.dataset.theme === 'dark',
      fontFamily,
      background: themeColor('surface-container-lowest'),
      primaryColor: themeColor('primary-container'),
      primaryTextColor: themeColor('on-primary-container'),
      primaryBorderColor: themeColor('primary'),
      secondaryColor: themeColor('secondary-container'),
      secondaryTextColor: themeColor('on-secondary-container'),
      tertiaryColor: themeColor('tertiary-container'),
      tertiaryTextColor: themeColor('on-tertiary-container'),
      tertiaryBorderColor: themeColor('outline-variant'),
      lineColor: themeColor('outline'),
      nodeBorder: themeColor('outline-variant'),
      edgeLabelBackground: themeColor('surface-container-lowest'),
      textColor: themeColor('on-surface'),
    },
  });
}

async function renderMermaidDiagram(mermaid: MermaidInstance, revision: number, viewport: HTMLElement) {
  if (revision !== renderRevision || !viewport.isConnected || !isMermaidVisible(viewport)) return;
  if (renderingMermaid.has(viewport) || viewport.dataset.mermaidRendered === String(revision)) return;

  renderingMermaid.add(viewport);
  const source = decodeMermaid(viewport.dataset.mermaidSource ?? '');
  diagramSequence += 1;
  const id = `md3-mmd-${revision}-${diagramSequence}`;
  try {
    const { svg } = await mermaid.render(id, source);
    if (revision !== renderRevision || !viewport.isConnected) return;
    viewport.innerHTML = svg;
    delete viewport.dataset.mermaidFailed;
    viewport.dataset.mermaidRendered = String(revision);
  } catch {
    if (revision !== renderRevision || !viewport.isConnected) return;
    showMermaidSource(viewport, source);
    viewport.dataset.mermaidRendered = String(revision);
  } finally {
    renderingMermaid.delete(viewport);
  }
}

async function renderMermaidBatch(revision: number, viewports: readonly HTMLElement[]) {
  const mermaid = await mermaidPromise;
  if (!mermaid || revision !== renderRevision) return;
  // Fonts are awaited once per pass so text metrics match the rendered labels.
  await document.fonts.ready;
  if (revision !== renderRevision) return;
  configureMermaid(mermaid);
  for (const viewport of viewports) {
    if (revision !== renderRevision) return;
    await renderMermaidDiagram(mermaid, revision, viewport);
  }
}

function scheduleMermaid(scope: ParentNode, invalidate: boolean) {
  if (invalidate) renderRevision += 1;
  const revision = renderRevision;
  const viewports = mermaidViewports(scope).filter((viewport) =>
    !renderingMermaid.has(viewport)
    && viewport.dataset.mermaidRendered !== String(revision)
    && isMermaidVisible(viewport));
  if (!viewports.length) return;

  mermaidPromise ??= mermaidImport();
  const batch = renderQueue.catch(() => undefined).then(() => renderMermaidBatch(revision, viewports));
  renderQueue = batch.catch(() => {
    mermaidPromise = undefined;
    for (const viewport of viewports) {
      const placeholder = viewport.querySelector<HTMLElement>('.md3-mermaid-loading');
      if (!viewport.isConnected || !placeholder) continue;
      placeholder.textContent = '图表组件加载失败';
    }
  });
}

function renderMermaid() {
  scheduleMermaid(document, true);
}

function loadMindmap() {
  mindmapPromise ??= mindmapImport()
    .then((module) => {
      mindmapModule = module;
      return module;
    })
    .catch((error: unknown) => {
      mindmapPromise = undefined;
      throw error;
    });
  return mindmapPromise;
}

/**
 * 只有真的存在导图的范围内才拉起 markmap chunk。
 * 加载失败不写任何全局状态：实例自己会退回 `data-state="error"` 与源码兜底。
 */
function scheduleMindmap(scope: ParentNode, invalidate: boolean) {
  if (!scope.querySelector('md3-mindmap')) return;
  void loadMindmap().then((module) => module.scheduleMindmaps(scope, invalidate)).catch(() => undefined);
}

// 展开折叠块或切换标签页后，只补渲染这次露出的可见范围，不做全局失效。
function enhanceVisibleContent(scope: ParentNode) {
  scheduleMermaid(scope, false);
  scheduleMindmap(scope, false);
}

function positionTabIndicator(tablist: HTMLElement) {
  const tab = tablist.querySelector<HTMLElement>('[aria-selected="true"]');
  if (!tab) return;
  tablist.style.setProperty('--md3-tab-offset', `${tab.offsetLeft}px`);
  tablist.style.setProperty('--md3-tab-width', `${tab.offsetWidth}px`);
}

function selectTab(selected: HTMLButtonElement) {
  const group = selected.closest<HTMLElement>('[data-code-group]');
  const tablist = selected.closest<HTMLElement>('[role="tablist"]');
  if (!group || !tablist) return;

  for (const tab of tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.dataset.active = String(active);
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
    if (panel && group.contains(panel)) {
      panel.hidden = !active;
      panel.dataset.active = String(active);
    }
  }
  tablist.scrollBy({
    left: Math.min(0, selected.offsetLeft - tablist.scrollLeft)
      + Math.max(0, selected.offsetLeft + selected.offsetWidth - tablist.scrollLeft - tablist.clientWidth),
  });
  positionTabIndicator(tablist);
}

function showTab(selected: HTMLButtonElement) {
  selectTab(selected);
  const group = selected.closest<HTMLElement>('[data-code-group]');
  // Diagrams inside the newly shown panel are rendered on demand.
  if (group) enhanceVisibleContent(group);
}

async function copy(text: string, success: string, button?: HTMLElement | null) {
  try {
    await navigator.clipboard.writeText(text);
    showMd3Toast(success);
    if (button) {
      const existing = copyTimers.get(button);
      if (existing) clearTimeout(existing);
      button.dataset.copied = '';
      copyTimers.set(button, window.setTimeout(() => {
        delete button.dataset.copied;
        copyTimers.delete(button);
      }, 1400));
    }
  } catch {
    showMd3Toast('复制失败，请手动复制');
  }
}

// KaTeX 把公式源码放在 annotation[encoding="application/x-tex"] 里：只取一次，复制出去的是 LaTeX。
function mathTex(scope: Element | null) {
  return scope?.querySelector('.katex annotation[encoding="application/x-tex"]')?.textContent?.trim() ?? '';
}

function mathCopyButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'md3-math-copy-btn md3-state-layer';
  button.dataset.mathCopy = '';
  button.dataset.md3Ripple = '';
  button.setAttribute('aria-label', '复制公式 LaTeX');
  for (const path of mathCopyIconPaths) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    button.append(svg);
  }
  return button;
}

// 块级公式右上角挂一枚复制按钮；思维导图、显式排除区与解析失败的公式一律跳过。
function enhanceMathCopy(scope: ParentNode) {
  for (const display of scope.querySelectorAll<HTMLElement>('.docs-prose-body .katex-display')) {
    if (display.closest('.md3-mindmap, [data-no-math-copy]')) continue;
    if (display.querySelector('.katex-error, [data-math-copy]')) continue;
    if (!display.querySelector('.katex-mathml annotation[encoding="application/x-tex"]')) continue;
    display.append(mathCopyButton());
  }
}

function restorePrintDetails() {
  for (const details of printOpenedDetails) {
    details.open = false;
    delete details.dataset.md3PrintOpen;
  }
  printOpenedDetails = [];
}

// beforeprint 先还原上一次的记录，再记下这次为打印临时展开的折叠块。
function openPrintDetails() {
  if (printOpenedDetails.length) restorePrintDetails();
  for (const details of document.querySelectorAll<HTMLDetailsElement>('[data-md3-docs] details.md3-details')) {
    if (details.open) continue;
    details.open = true;
    details.dataset.md3PrintOpen = '';
    printOpenedDetails.push(details);
  }
}

// 公式的位移判定：pointerdown 记录起点，非左键直接清空。
document.addEventListener('pointerdown', (event) => {
  pointerOrigin = event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined;
});

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const tab = event.target.closest<HTMLButtonElement>('[data-code-group] [role="tab"]');
  if (tab) showTab(tab);

  const codeButton = event.target.closest<HTMLElement>('[data-code-copy]');
  const code = codeButton?.closest('figure')?.querySelector('pre code');
  if (code) void copy(code.textContent ?? '', '代码已复制', codeButton);

  const mermaidButton = event.target.closest('[data-mermaid-copy]');
  const source = mermaidButton?.closest('.md3-mermaid-card')
    ?.querySelector<HTMLElement>('[data-mermaid-source]')?.dataset.mermaidSource;
  if (source !== undefined) void copy(decodeMermaid(source), 'Mermaid 源码已复制');

  const heading = event.target.closest<HTMLAnchorElement>('a.md3-heading-anchor');
  if (heading && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    void copy(heading.href, '章节链接已复制');
  }

  // 公式复制按钮自己拦截点击，避免继续落到「点公式即复制」那条分支。
  const mathButton = event.target.closest<HTMLElement>('[data-math-copy]');
  if (mathButton) {
    event.preventDefault();
    const tex = mathTex(mathButton.closest('.katex-display'));
    if (tex) void copy(tex, 'LaTeX 已复制', mathButton);
    return;
  }

  // 直接点公式：只认干净的左键单击——无修饰键、无拖选、不在可交互元素里、位移小于 8px。
  const formula = event.target.closest('.katex');
  if (formula && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    && !event.target.closest('a, button, summary, input, textarea, select, [contenteditable]')
    && !window.getSelection()?.toString()
    && pointerOrigin && Math.hypot(event.clientX - pointerOrigin.x, event.clientY - pointerOrigin.y) < 8
    && !formula.closest('.md3-mindmap, [data-no-math-copy], .katex-error')) {
    const tex = mathTex(formula);
    if (tex) void copy(tex, 'LaTeX 已复制');
  }

  const printButton = event.target.closest('[data-doc-print]');
  if (printButton) {
    event.preventDefault();
    window.print();
  }

  const drawer = document.querySelector<HTMLDialogElement>('[data-md3-drawer]');
  const drawerButton = event.target.closest('[data-md3-drawer-open]');
  if (drawerButton && drawer && !drawer.open) {
    drawer.showModal();
    drawerButton.setAttribute('aria-expanded', 'true');
    drawer.addEventListener('close', () => drawerButton.setAttribute('aria-expanded', 'false'), { once: true });
  }
  if (drawer?.open && (event.target === drawer || event.target.closest('.docs-drawer a'))) drawer.close();
});

document.addEventListener('keydown', (event) => {
  const tab = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-code-group] [role="tab"]') : null;
  if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;

  const tabs = Array.from(tab.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? []);
  const current = tabs.indexOf(tab);
  const step = event.key === 'ArrowLeft' ? -1 : 1;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + step + tabs.length) % tabs.length;
  event.preventDefault();
  showTab(tabs[next]);
  tabs[next].focus();
});

// Diagrams revealed by an opened disclosure are rendered on demand as well.
document.addEventListener('toggle', (event) => {
  if (event.target instanceof HTMLDetailsElement && event.target.open) enhanceVisibleContent(event.target);
}, true);

// 打印前后各一次：展开所有折叠块，打印结束再按记录还原。
window.addEventListener('beforeprint', openPrintDetails);
window.addEventListener('afterprint', restorePrintDetails);

// 桌面侧栏默认 overflow: visible，只有真实内容撑破 max-block-size 时才切到滚动容器。
// 判定用内容盒高度：scrollHeight 会把绝对定位的玻璃画布与透镜外扩一并算进来。
function syncStickyAside(aside: HTMLElement, content: HTMLElement) {
  const style = getComputedStyle(aside);
  if (style.display === 'none') {
    delete aside.dataset.scrollable;
    return;
  }
  const maxHeight = Number.parseFloat(style.maxBlockSize) || Number.parseFloat(style.maxHeight);
  if (!Number.isFinite(maxHeight) || maxHeight <= 0) {
    delete aside.dataset.scrollable;
    return;
  }
  const chrome = (Number.parseFloat(style.paddingTop) || 0)
    + (Number.parseFloat(style.paddingBottom) || 0)
    + (Number.parseFloat(style.borderTopWidth) || 0)
    + (Number.parseFloat(style.borderBottomWidth) || 0);
  const needed = content.getBoundingClientRect().height + chrome;
  if (needed > maxHeight + 1) {
    aside.dataset.scrollable = '';
    return;
  }
  delete aside.dataset.scrollable;
  if (aside.scrollTop !== 0) aside.scrollTop = 0;
}

function measureStickyAsides() {
  for (const { aside, content } of stickyAsides) syncStickyAside(aside, content);
}

// 折叠展开、标题换行与视口变化都可能连发：合并到同一帧，避免逐条测量互相抖动。
function scheduleStickyAsides() {
  if (asideFrame) return;
  asideFrame = requestAnimationFrame(() => {
    asideFrame = 0;
    measureStickyAsides();
  });
}

function detachContent() {
  renderRevision += 1;
  clearTimeout(mermaidTimer);
  // Already-loaded mindmap module tears its instances down; a module still in flight
  // relies on each element's own disconnectedCallback().
  mindmapModule?.destroyAllMindmaps();
  tabObserver?.disconnect();
  asideObserver?.disconnect();
  asideObserver = undefined;
  window.removeEventListener('resize', scheduleStickyAsides);
  cancelAnimationFrame(asideFrame);
  asideFrame = 0;
  stickyAsides = [];
  currentPage = null;
  restorePrintDetails();
}

function initContent() {
  const page = document.querySelector<HTMLElement>('[data-md3-docs]');
  if (!page || page === currentPage) return;
  currentPage = page;
  renderMermaid();
  enhanceVisibleContent(page);
  enhanceMathCopy(page);

  tabObserver = new ResizeObserver((entries) => {
    const tablists = new Set<HTMLElement>();
    for (const { target } of entries) {
      const tablist = target.closest<HTMLElement>('[role="tablist"]');
      if (tablist) tablists.add(tablist);
    }
    for (const tablist of tablists) positionTabIndicator(tablist);
  });
  for (const tablist of page.querySelectorAll<HTMLElement>('[data-code-group] [role="tablist"]')) {
    positionTabIndicator(tablist);
    tabObserver.observe(tablist);
    tablist.querySelectorAll('[role="tab"]').forEach((tab) => tabObserver?.observe(tab));
  }

  // 侧栏与 TOC 各观察自己的内容盒（nav / inner）：断点显隐与折叠都由它触发重新测量。
  const asidePairs: [string, string][] = [
    ['.docs-sidebar', '.docs-sidebar-nav'],
    ['.docs-toc', '.docs-toc-inner'],
  ];
  for (const [asideSelector, contentSelector] of asidePairs) {
    const aside = page.querySelector<HTMLElement>(asideSelector);
    const content = page.querySelector<HTMLElement>(contentSelector);
    if (aside && content) stickyAsides.push({ aside, content });
  }
  if (stickyAsides.length) {
    asideObserver = new ResizeObserver(scheduleStickyAsides);
    for (const { content } of stickyAsides) asideObserver.observe(content);
    window.addEventListener('resize', scheduleStickyAsides);
    measureStickyAsides();
    // 字体落定会改变标题换行与内容高度：补量一次，切页后不写旧节点。
    void document.fonts?.ready.then(() => {
      if (currentPage === page) measureStickyAsides();
    });
  }
}

desktopSidebar.addEventListener('change', () => {
  if (desktopSidebar.matches) document.querySelector<HTMLDialogElement>('[data-md3-drawer][open]')?.close();
});
window.addEventListener('md3:theme-change', () => {
  // Invalidates the in-flight pass immediately, then re-renders after the palette settles.
  renderRevision += 1;
  clearTimeout(mermaidTimer);
  // 导图自己监听主题事件刷新调色板；这里只补渲染还没落地的实例。
  scheduleMindmap(currentPage ?? document, false);
  if (!currentPage?.querySelector('[data-mermaid-source]')) return;
  mermaidTimer = window.setTimeout(renderMermaid, MERMAID_RENDER_DELAY);
});
document.addEventListener('astro:before-swap', detachContent);
document.addEventListener('astro:page-load', initContent);
initContent();
