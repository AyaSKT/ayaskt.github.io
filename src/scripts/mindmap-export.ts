/**
 * 思维导图导出：把页面上已经渲染好的 markmap SVG 变成独立文件。
 *
 * 只在用户点「导出」时调用。markmap 的 Transformer 与 KaTeX 都不参与，这里只做
 * 克隆 → 内联计算样式 → 序列化 / 栅格化 / 打印，任何一步失败都抛带中文说明的 Error。
 */

export type MindMapExportFormat = 'svg' | 'png' | 'pdf';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const PNG_FALLBACK_MESSAGE = '导出 PNG 失败：导图含无法栅格化的内容，请改用 SVG 导出';

/** 需要内联的计算样式：覆盖文字、线条与节点层级，其余交给克隆里自带的 markmap 样式表。 */
const inlineProperties = [
  'color',
  'fill',
  'stroke',
  'stroke-width',
  'font-family',
  'font-size',
  'font-weight',
  'opacity',
  'text-anchor',
] as const;

/**
 * 导出文件里没有页面样式表，KaTeX 的关键排版规则必须自带一份常量文本。
 * 只保留字号、隐藏的 MathML 副本、分数与根号的必要项，保证公式可读，不追求像素级还原。
 */
const KATEX_EXPORT_CSS = `
.katex { font-family: KaTeX_Main, 'Noto Serif SC Variable', serif; font-size: 1.21em; line-height: 1.2; text-indent: 0; text-rendering: auto; }
.katex .katex-mathml { position: absolute; clip: rect(1px, 1px, 1px, 1px); padding: 0; border: 0; block-size: 1px; inline-size: 1px; overflow: hidden; }
.katex .base { position: relative; display: inline-block; white-space: nowrap; }
.katex .strut { display: inline-block; }
.katex .mfrac { vertical-align: middle; }
.katex .mfrac > span > span { text-align: center; }
.katex .mfrac .frac-line { display: inline-block; inline-size: 100%; border-bottom: 1px solid currentColor; }
.katex .sqrt > .sqrt-sign { position: relative; }
.katex .sqrt > .root { display: inline-block; }
.katex .vlist-t { display: inline-table; table-layout: fixed; border-collapse: collapse; }
.katex .vlist-r { display: table-row; }
.katex .vlist { display: table-cell; vertical-align: bottom; position: relative; }
.katex .vlist > span { display: block; block-size: 0; position: relative; }
.katex .vlist > span > span { display: inline-block; }
.katex .vlist-s { display: table-cell; vertical-align: bottom; font-size: 1px; inline-size: 1px; min-inline-size: 1px; }
`;

/** 打印文档只带页面与 KaTeX 基础样式，绝不引用任何远程资源。 */
const PDF_PAGE_CSS = `
@page { margin: 12mm; }
html, body { margin: 0; padding: 0; background: Canvas; color: CanvasText; }
body { font-family: 'Noto Sans SC Variable', sans-serif; }
svg { display: block; inline-size: 100%; block-size: auto; }
${KATEX_EXPORT_CSS}
`;

interface PreparedSvg {
  clone: SVGSVGElement;
  width: number;
  height: number;
  markup: string;
}

const htmlEscapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => htmlEscapes[character] ?? character);
}

/** 只从运行时的 MD3 token 取色，取不到时由调用方给兜底值。 */
function tokenColor(role: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--md-sys-color-${role}`).trim();
  return value || fallback;
}

/** 文件名去掉各平台都不接受的字符；标题全被过滤掉时退回 mindmap。 */
function fileName(title: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'mindmap';
}

/** 只写有意义的项：默认值、空值与 0 描边一律跳过，避免产出巨大的 style 属性。 */
function meaningful(property: string, value: string): boolean {
  if (!value) return false;
  if (value === 'auto' || value === 'normal' || value === 'inherit' || value === 'initial' || value === 'unset') return false;
  if (property === 'opacity' && value === '1') return false;
  if (property === 'text-anchor' && value === 'start') return false;
  if (property === 'stroke-width' && value === '0px') return false;
  if ((property === 'fill' || property === 'stroke') && value === 'none') return false;
  return true;
}

/**
 * 源树与克隆树结构一一对应，按同样顺序取计算样式写回克隆。
 * foreignObject 里的 HTML 节点同样有 style，所以文字颜色与字体也会被带上。
 */
function inlineComputedStyles(source: SVGSVGElement, target: SVGSVGElement): void {
  const sources = [source, ...source.querySelectorAll('*')];
  const targets = [target, ...target.querySelectorAll('*')];
  const count = Math.min(sources.length, targets.length);

  for (let index = 0; index < count; index += 1) {
    const computed = getComputedStyle(sources[index]);
    const element = targets[index] as SVGElement;
    for (const property of inlineProperties) {
      const value = computed.getPropertyValue(property).trim();
      if (!meaningful(property, value)) continue;
      element.style.setProperty(property, value);
    }
  }
}

/**
 * 补齐独立 SVG 需要的骨架：命名空间、宽高、viewBox、不透明背景、KaTeX 样式与内联样式。
 * markmap 的缩放变换留在 <g> 上，导出结果因此和用户在页面上看到的取景一致。
 */
function prepareSvg(svg: SVGSVGElement): PreparedSvg {
  const box = svg.viewBox.baseVal;
  const measured = svg.getBoundingClientRect();
  const hasBox = box.width > 0 && box.height > 0;
  const width = Math.round(hasBox ? box.width : Math.max(measured.width, 320));
  const height = Math.round(hasBox ? box.height : Math.max(measured.height, 240));

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', XLINK_NS);
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  if (!hasBox) clone.setAttribute('viewBox', `0 0 ${width} ${height}`);

  inlineComputedStyles(svg, clone);

  // 背景垫底：surface-container-lowest 取不到时退回白色，避免导出成透明底。
  const background = document.createElementNS(SVG_NS, 'rect');
  background.setAttribute('x', String(hasBox ? box.x : 0));
  background.setAttribute('y', String(hasBox ? box.y : 0));
  background.setAttribute('width', String(width));
  background.setAttribute('height', String(height));
  background.setAttribute('fill', tokenColor('surface-container-lowest', 'white'));
  clone.insertBefore(background, clone.firstChild);

  // KaTeX 基础规则紧跟背景，foreignObject 里的公式才不会散架。
  const style = document.createElementNS(SVG_NS, 'style');
  style.textContent = KATEX_EXPORT_CSS;
  clone.insertBefore(style, background.nextSibling);

  return { clone, width, height, markup: new XMLSerializer().serializeToString(clone) };
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  // Firefox 要求临时节点在文档里才会真正触发下载。
  document.body.append(link);
  link.click();
  link.remove();
  // 下载由浏览器异步接管，延后回收地址，避免 Safari 判定链接提前失效。
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function exportSvg(prepared: PreparedSvg, name: string): void {
  downloadBlob(new Blob([prepared.markup], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image), { once: true });
    // SVG 里的 foreignObject 在部分浏览器里直接加载失败：这里必须先拦下来。
    image.addEventListener('error', () => reject(new Error(PNG_FALLBACK_MESSAGE)), { once: true });
    image.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error(PNG_FALLBACK_MESSAGE));
      }, 'image/png');
    } catch {
      // 画布被 foreignObject 污染时 toBlob 会直接抛 SecurityError。
      reject(new Error(PNG_FALLBACK_MESSAGE));
    }
  });
}

async function exportPng(prepared: PreparedSvg, name: string): Promise<void> {
  const scale = Math.min(window.devicePixelRatio || 1, 3);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(prepared.width * scale));
  canvas.height = Math.max(1, Math.round(prepared.height * scale));

  const context = canvas.getContext('2d');
  if (!context) throw new Error('导出 PNG 失败：当前浏览器不支持 Canvas 2D，请改用 SVG 导出');

  const url = URL.createObjectURL(new Blob([prepared.markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = await loadImage(url);
    // 画布按像素放大，绘制仍用逻辑尺寸，避免依赖全局缩放状态。
    context.setTransform(scale, 0, 0, scale, 0, 0);
    try {
      context.drawImage(image, 0, 0, prepared.width, prepared.height);
    } catch {
      throw new Error(PNG_FALLBACK_MESSAGE);
    }
    downloadBlob(await canvasToBlob(canvas), `${name}.png`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function exportPdf(prepared: PreparedSvg, title: string): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('tabindex', '-1');
  frame.title = '思维导图打印';
  frame.style.cssText = 'position: fixed; inset-block-end: 0; inset-inline-end: 0; inline-size: 0; block-size: 0; border: 0; visibility: hidden;';
  document.body.append(frame);

  const remove = () => frame.remove();

  try {
    const doc = frame.contentDocument;
    const view = frame.contentWindow;
    if (!doc || !view) throw new Error('导出 PDF 失败：无法创建打印文档，请改用 SVG 导出');

    // 直接铺 head / body，不用已废弃的 document.write：内容就是上面这份构建期 SVG。
    doc.head.innerHTML = `<meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${PDF_PAGE_CSS}</style>`;
    doc.body.innerHTML = prepared.markup;

    // 打印对话框关闭后由 afterprint 收尾；个别浏览器不触发时靠兜底计时器清理。
    view.addEventListener('afterprint', remove, { once: true });
    window.setTimeout(remove, 60000);

    if (typeof view.print !== 'function') throw new Error('导出 PDF 失败：当前浏览器不支持打印，请改用 SVG 导出');
    view.focus();
    view.print();
  } catch (error) {
    remove();
    throw error instanceof Error ? error : new Error('导出 PDF 失败：浏览器拦截了打印窗口，请允许弹出窗口后重试');
  }
}

/**
 * 导出当前导图。
 *
 * @param svg 页面上已渲染好的 markmap SVG
 * @param title 卡片标题，去掉非法字符后作为文件名
 * @param format 导出格式；pdf 走浏览器打印，其它两种直接下载
 */
export async function exportMindMap(
  svg: SVGSVGElement,
  title: string,
  format: MindMapExportFormat,
): Promise<void> {
  const prepared = prepareSvg(svg);
  const name = fileName(title);

  if (format === 'svg') {
    exportSvg(prepared, name);
    return;
  }
  if (format === 'png') {
    await exportPng(prepared, name);
    return;
  }
  if (format === 'pdf') {
    exportPdf(prepared, title);
    return;
  }
  throw new Error('导出失败：不支持的导出格式');
}
