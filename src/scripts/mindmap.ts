/**
 * `<md3-mindmap>` 的浏览器端交互。
 *
 * - markmap 的渲染只在需要时通过动态 import() 拉取：没有导图的页面零下载；
 * - 监听与 Observer 全部挂在 AbortController 与实例字段上，disconnectedCallback 负责清理，
 *   配合 Astro ClientRouter 的切页时序（整合者在 astro:page-load / astro:before-swap 里
 *   调 scheduleMindmaps / destroyAllMindmaps 即可）；
 * - 异步分支一律用 revision 过期保护，切页、主题变化之后不再回写旧节点。
 */
import { exportMindMap, type MindMapExportFormat } from './mindmap-export';
import { showMd3Toast } from './motion';

type MarkmapModule = typeof import('markmap-view');
type MarkmapInstance = InstanceType<MarkmapModule['Markmap']>;
/** markmap 节点里只用到深度；不把 markmap-common 的运行时依赖带进客户端。 */
type ColorableNode = { state: { depth: number } };
/** 交给 Markmap.create 的纯数据树类型，直接取自渲染库的 setData 签名。 */
type PureNode = Parameters<MarkmapInstance['setData']>[0];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
/** 五色来自 MD3 角色 token，按节点深度循环。 */
const paletteRoles = ['primary', 'secondary', 'tertiary', 'primary-fixed-dim', 'outline'] as const;
const FIT_DEBOUNCE = 90;
const exportLabels: Record<MindMapExportFormat, string> = { svg: 'SVG', png: 'PNG', pdf: 'PDF' };

let modulePromise: Promise<MarkmapModule> | undefined;

function loadMarkmap(): Promise<MarkmapModule> {
  modulePromise ??= import('markmap-view').catch((error: unknown) => {
    // 加载失败不缓存坏 Promise：切页或网络恢复后还能重试。
    modulePromise = undefined;
    throw error;
  });
  return modulePromise;
}

function readToken(role: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--md-sys-color-${role}`).trim();
}

function readPalette(): string[] {
  return paletteRoles.map((role) => readToken(role)).filter(Boolean);
}

/** 关闭的 details、隐藏的 tab 面板和尚未撑开尺寸（如 details 刚展开首帧）都不渲染，避免 d3-zoom 算出 NaN。 */
function isRenderable(element: HTMLElement): boolean {
  if (element.closest('[role="tabpanel"][hidden]')) return false;
  const details = element.closest('details');
  if (details && !details.open) return false;
  const target = element.querySelector<HTMLElement>('[data-mindmap-viewport]') ?? element;
  const rect = target.getBoundingClientRect();
  return rect.width > 16 && rect.height > 16;
}

class Md3MindmapElement extends HTMLElement {
  map?: MarkmapInstance;
  revision = 0;
  observer?: ResizeObserver;
  abort?: AbortController;
  palette: string[] = [];

  private loading = false;
  private resizeTimer = 0;
  private colorFor = (node: ColorableNode) => this.palette[node.state.depth % this.palette.length] ?? 'currentColor';

  connectedCallback() {
    this.setup();
  }

  // ClientRouter 换页时节点被移除：这里必须把监听、Observer、markmap 实例一起清干净。
  disconnectedCallback() {
    this.destroy();
  }

  /** 让正在进行的渲染作废；revision 只加不减。 */
  invalidate() {
    this.revision += 1;
  }

  destroy() {
    this.observer?.disconnect();
    this.observer = undefined;
    this.setFallbackFullscreen(false, false);
    this.invalidate();
    this.loading = false;
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = 0;
    if (document.fullscreenElement === this) void document.exitFullscreen().catch(() => undefined);
    this.map?.destroy();
    this.map = undefined;
    this.abort?.abort();
    this.abort = undefined;
    this.palette = [];
    this.toggleMenu(false);
    this.setError(false);
    this.dataset.state = 'idle';
  }

  async render(): Promise<void> {
    if (this.map || this.loading) return;
    if (!isRenderable(this)) return;

    this.loading = true;
    const revision = this.revision;
    try {
      const markmap = await loadMarkmap();
      // 字体落定后再测量，节点宽度才和最终排版一致。
      await document.fonts.ready;
      if (!this.isConnected || revision !== this.revision || !isRenderable(this)) return;

      const svg = this.querySelector<SVGSVGElement>('.md3-mindmap__svg');
      const tree = this.querySelector<HTMLElement>('[data-mindmap-tree]')?.textContent ?? '';
      if (!svg) {
        this.fail();
        return;
      }

      let root: PureNode;
      try {
        root = JSON.parse(tree) as PureNode;
      } catch {
        this.fail();
        return;
      }

      const palette = readPalette();
      if (palette.length) this.palette = palette;
      this.syncSurface();

      // 等一帧让刚展开的 tab / details 完成布局测量，避免 foreignObject 宽高为 0 引发 fit() 除零 NaN。
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (!this.isConnected || revision !== this.revision || !isRenderable(this)) return;

      this.map = markmap.Markmap.create(svg, {
        color: this.colorFor,
        duration: reducedMotion.matches ? 0 : 500,
        autoFit: false,
      }, root);
      await this.safeFit();
      if (!this.isConnected || revision !== this.revision) return;
      this.setError(false);
      this.dataset.state = 'ready';
    } catch {
      // 渲染失败不阻塞正文：卡片切到 error 态，视口内只留一行提示。
      if (revision === this.revision) this.fail();
    } finally {
      this.loading = false;
    }
  }

  private setup() {
    this.abort?.abort();
    const controller = new AbortController();
    this.abort = controller;
    const { signal } = controller;

    this.addEventListener('click', this.handleClick, { signal });
    window.addEventListener('md3:theme-change', this.handleThemeChange, { signal });
    document.addEventListener('pointerdown', this.handlePointerDown, { signal });
    document.addEventListener('keydown', this.handleDocumentKeydown, { signal });
    // 折叠块展开后才露出导图：捕获阶段就能收到 toggle。
    document.addEventListener('toggle', this.handleToggle, { capture: true, signal });

    this.observer?.disconnect();
    const viewport = this.querySelector<HTMLElement>('[data-mindmap-viewport]');
    if (viewport) {
      this.observer = new ResizeObserver(this.handleResize);
      this.observer.observe(viewport);
    }

    this.syncSurface();
    void this.render();
  }

  private fail() {
    this.dataset.state = 'error';
    this.setError(true);
  }

  /**
   * 失败提示只放在视口里，绝不回吐源码。
   * 用独立的 <p> 而不是替换 svg：切主题、切页后还可能重试，markmap 的挂载点必须留着。
   */
  private setError(active: boolean) {
    const viewport = this.querySelector<HTMLElement>('[data-mindmap-viewport]');
    if (!viewport) return;
    const existing = viewport.querySelector<HTMLElement>('[data-mindmap-error]');
    if (!active) {
      existing?.remove();
      return;
    }
    if (existing) return;

    const message = document.createElement('p');
    message.className = 'md3-mindmap__error';
    message.dataset.mindmapError = '';
    message.textContent = '思维导图渲染失败，请刷新或切换主题重试';
    viewport.append(message);
  }

  /**
   * markmap 自带的全局样式写死了文字色、字体与几处底色，而且是无层规则，
   * @layer md3 里的同名声明赢不过它，只能用行内变量覆盖。切主题后重算一遍；
   * 视图区的点阵背景仍交给 CSS，所以这里不写 svg 的 background-color。
   */
  private syncSurface() {
    const svg = this.querySelector<SVGSVGElement>('.md3-mindmap__svg');
    if (!svg) return;
    const tokens = getComputedStyle(document.documentElement);
    const apply = (property: string, role: string) => {
      const value = readToken(role);
      if (value) svg.style.setProperty(property, value);
      else svg.style.removeProperty(property);
    };
    apply('--markmap-text-color', 'on-surface');
    apply('--markmap-code-color', 'on-surface-variant');
    apply('--markmap-code-bg', 'surface-container');
    apply('--markmap-circle-open-bg', 'surface-container-lowest');
    apply('--markmap-a-color', 'primary');
    apply('--markmap-a-hover-color', 'primary');
    apply('--markmap-highlight-bg', 'tertiary-container');

    // 正文字体跟着 MD3 排版走：markmap 的 font 简写同样写在它的无层样式里。
    const family = tokens.getPropertyValue('--md-sys-typescale-font-plain').trim();
    if (family) svg.style.setProperty('--markmap-font', `400 .95rem/1.5 ${family}`);
    else svg.style.removeProperty('--markmap-font');
  }

  private readTitle(): string {
    return this.querySelector('[data-mindmap-title]')?.textContent?.trim() || '思维导图';
  }

  private async safeFit(): Promise<void> {
    const map = this.map;
    if (!map || !this.isConnected || !isRenderable(this)) return;
    const svg = this.querySelector<SVGSVGElement>('.md3-mindmap__svg');
    const svgRect = svg?.getBoundingClientRect();
    const stateRect = (map as unknown as { state?: { rect?: { x1: number; y1: number; x2: number; y2: number } } }).state?.rect;
    if (!svgRect || svgRect.width <= 16 || svgRect.height <= 16) return;
    if (!stateRect || !(stateRect.x2 > stateRect.x1) || !(stateRect.y2 > stateRect.y1)) return;
    await map.fit().catch(() => undefined);
  }

  private withMap(run: (map: MarkmapInstance) => Promise<unknown>) {
    const map = this.map;
    if (!map) {
      showMd3Toast('导图尚未渲染完成，请稍候');
      return;
    }
    void run(map).catch(() => undefined);
  }

  private toggleMenu(open: boolean) {
    const menu = this.querySelector<HTMLElement>('[data-mindmap-menu]');
    if (!menu) return;
    menu.hidden = !open;
    this.querySelector('[data-mindmap-export]')?.setAttribute('aria-expanded', String(open));
  }

  private setFallbackFullscreen(active: boolean, restoreFocus = true) {
    if (active) {
      this.dataset.fullscreen = 'true';
      return;
    }
    if (this.dataset.fullscreen !== 'true') return;
    delete this.dataset.fullscreen;
    if (restoreFocus) this.querySelector<HTMLElement>('[data-mindmap-expand]')?.focus();
  }

  private async toggleFullscreen() {
    if (this.dataset.fullscreen === 'true') {
      this.setFallbackFullscreen(false);
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
      return;
    }
    try {
      if (typeof this.requestFullscreen !== 'function') throw new Error('unsupported');
      await this.requestFullscreen();
    } catch {
      // 原生全屏不可用或被策略拒绝：改成样式全屏。不移动 DOM 节点，markmap 持有的 svg 引用才不会失效。
      this.setFallbackFullscreen(true, false);
    }
  }

  private async exportAs(format: MindMapExportFormat) {
    const svg = this.querySelector<SVGSVGElement>('.md3-mindmap__svg');
    try {
      if (!svg) throw new Error('导出失败：导图尚未渲染完成');
      await exportMindMap(svg, this.readTitle(), format);
      if (format === 'pdf') showMd3Toast('已打开打印对话框，可选择「另存为 PDF」');
      else showMd3Toast(`已导出 ${exportLabels[format]} 文件`);
    } catch (error) {
      showMd3Toast(error instanceof Error && error.message ? error.message : '导出失败，请稍后重试');
    }
  }

  private handleClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest<HTMLButtonElement>('button');
    if (!button || !this.contains(button)) return;

    // 菜单项的 data-export-format 先收窄成字面量，避免把任意字符串漏进导出分支。
    const format = button.getAttribute('data-export-format');
    if (format === 'svg' || format === 'png' || format === 'pdf') {
      event.preventDefault();
      this.toggleMenu(false);
      void this.exportAs(format);
      return;
    }

    if (button.hasAttribute('data-mindmap-zoom-in')) {
      this.withMap((map) => map.rescale(1.18));
      return;
    }
    if (button.hasAttribute('data-mindmap-zoom-out')) {
      this.withMap((map) => map.rescale(0.84));
      return;
    }
    if (button.hasAttribute('data-mindmap-fit')) {
      void this.safeFit();
      return;
    }
    if (button.hasAttribute('data-mindmap-expand')) {
      void this.toggleFullscreen();
      return;
    }
    if (button.hasAttribute('data-mindmap-export')) {
      this.toggleMenu(this.querySelector<HTMLElement>('[data-mindmap-menu]')?.hidden ?? false);
    }
  };

  private handlePointerDown = (event: Event) => {
    const menu = this.querySelector<HTMLElement>('[data-mindmap-menu]');
    if (!menu || menu.hidden) return;
    if (event.target instanceof Node && this.contains(event.target)) return;
    this.toggleMenu(false);
  };

  private handleDocumentKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    this.toggleMenu(false);
    this.setFallbackFullscreen(false);
  };

  private handleToggle = (event: Event) => {
    if (!(event.target instanceof HTMLDetailsElement) || !event.target.open) return;
    if (!event.target.contains(this)) return;
    void this.render();
  };

  private handleThemeChange = () => {
    const palette = readPalette();
    if (palette.length) this.palette = palette;
    this.syncSurface();
    // setData(undefined) 只重放已折叠状态与配色，不会重建整棵树。
    if (this.map && this.palette.length) void this.map.setData(undefined, { color: this.colorFor }).catch(() => undefined);
  };

  private handleResize = () => {
    // 还没有实例：视图区从 0 变成真实尺寸，说明它刚从隐藏的 tab 面板里露出来，补一次渲染。
    if (!this.map) {
      void this.render();
      return;
    }
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      void this.safeFit();
    }, FIT_DEBOUNCE);
  };
}

function mindmapElements(scope: ParentNode): Md3MindmapElement[] {
  const elements = Array.from(scope.querySelectorAll<Md3MindmapElement>('md3-mindmap'));
  if (scope instanceof Md3MindmapElement) elements.unshift(scope);
  return elements;
}

/**
 * 为 scope 内的导图排一次渲染。
 * invalidate 为 true 时先让每个实例作废当前渲染（切主题、切页后重来），再做可见性渲染。
 */
export function scheduleMindmaps(scope: ParentNode, invalidate?: boolean): void {
  const elements = mindmapElements(scope);
  if (invalidate) {
    for (const element of elements) element.invalidate();
  }
  for (const element of elements) void element.render();
}

/** 整页销毁：ClientRouter 换页时由整合者调用，断开观察者并释放 markmap 实例。 */
export function destroyAllMindmaps(): void {
  for (const element of document.querySelectorAll<Md3MindmapElement>('md3-mindmap')) element.destroy();
}

// 单例守卫：ClientRouter 来回切页时同一份模块可能被再次执行。
if (!customElements.get('md3-mindmap')) {
  customElements.define('md3-mindmap', Md3MindmapElement);
}
