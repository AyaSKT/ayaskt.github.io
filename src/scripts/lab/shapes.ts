import type { LabMount } from './types';

interface ShapeSelectDetail {
  key?: string;
  label?: string;
}

/** 与 ShapePlayground.astro 的 DEFAULT_SHAPE 一致。 */
const DEFAULT_SHAPE = 'cookie';

/** 读取 Astro 写在 section 上的键值对；解析失败时退回空表，播报用键名兜底。 */
function readLabels(root: HTMLElement): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(root.dataset.shapeLabels ?? '{}');
    if (!parsed || typeof parsed !== 'object') return {};
    const labels: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') labels[key] = value;
    }
    return labels;
  } catch {
    return {};
  }
}

/**
 * 形变展台：档位点击、按住展台预览、选择器派发的 lab:shape-select 与状态文本。
 * 形状选择本身归 GlassLabShapeSelector（React）所有，这里只按事件切几何。
 */
export const mountShapePlayground: LabMount = (root, signal) => {
  const stage = root.querySelector<HTMLElement>('[data-shape-stage]');
  const plate = root.querySelector<HTMLElement>('[data-shape-plate]');
  if (!stage || !plate) return;

  const graphics = Array.from(root.querySelectorAll<SVGGElement>('[data-shape-graphic]'));
  const corners = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-shape-corner]'));
  const firstCorner = corners.at(0);
  if (!firstCorner) return;

  const graphicKeys = graphics.map((graphic) => graphic.dataset.shapeKey ?? '').filter((key) => key !== '');
  const knownKeys = new Set(graphicKeys);
  const labels = readLabels(root);

  const morphOutput = root.querySelector<HTMLElement>('[data-shape-readout-morph]');
  const radiusOutput = root.querySelector<HTMLElement>('[data-shape-readout-radius]');
  const springOutput = root.querySelector<HTMLElement>('[data-shape-readout-spring]');
  const status = root.querySelector<HTMLElement>('[data-shape-status]');

  let selected = knownKeys.has(DEFAULT_SHAPE) ? DEFAULT_SHAPE : (graphicKeys.at(0) ?? '');
  let cornerToken = corners.find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset.shapeCorner ?? firstCorner.dataset.shapeCorner ?? '';
  let pressed: string | null = null;

  /** 读取继承到 root 上的 token 计算值。 */
  const readToken = (token: string): string => getComputedStyle(root).getPropertyValue(token).trim();

  const labelOf = (key: string, fallback?: string): string => labels[key] ?? fallback ?? key;

  const render = (announce?: string): void => {
    const active = pressed ?? selected;
    for (const graphic of graphics) {
      if (graphic.dataset.shapeKey === active) graphic.setAttribute('data-shape-active', '');
      else graphic.removeAttribute('data-shape-active');
    }
    stage.dataset.shapeMorph = pressed === null ? 'round' : 'press';
    stage.toggleAttribute('data-pressed', pressed !== null);
    plate.style.setProperty('--lab-shapes-plate-radius', `var(${cornerToken})`);
    if (morphOutput) morphOutput.textContent = `${pressed === null ? '圆润' : '按下'} · ${labelOf(active)}`;
    if (radiusOutput) {
      const value = readToken(cornerToken);
      const name = cornerToken.replace('--md-sys-shape-corner-', '');
      radiusOutput.textContent = value ? `${value} · ${name}` : name;
    }
    if (announce !== undefined && status) status.textContent = announce;
  };

  /* 直接按展台时预览当前选中形状的按下形；选择器的点击不经过这里。 */
  const pressCurrent = (): void => {
    if (!selected || pressed === selected) return;
    pressed = selected;
    render();
  };

  const release = (): void => {
    if (pressed === null) return;
    pressed = null;
    render();
  };

  root.addEventListener('pointerdown', (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const onStage = event.target instanceof Element && event.target.closest('[data-shape-viewport]') !== null;
    if (onStage) pressCurrent();
  }, { signal });

  root.addEventListener('pointerup', () => release(), { signal });
  root.addEventListener('pointercancel', () => release(), { signal });
  root.addEventListener('pointerleave', () => release(), { signal });

  root.addEventListener('click', (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const corner = target.closest<HTMLButtonElement>('[data-shape-corner]');
    if (!corner) return;
    const token = corner.dataset.shapeCorner;
    if (!token) return;
    cornerToken = token;
    for (const button of corners) button.setAttribute('aria-pressed', String(button === corner));
    render(`展台圆角已套用 ${corner.dataset.shapeCornerPx ?? ''}px（${corner.dataset.shapeCornerLabel ?? ''}）。`);
  }, { signal });

  /* 选择器只认自己的键，非法 key 一律忽略，读数与几何保持一致。 */
  root.addEventListener('lab:shape-select', (event) => {
    const detail = (event as CustomEvent<ShapeSelectDetail>).detail;
    const key = detail?.key;
    if (!key || !knownKeys.has(key)) return;
    selected = key;
    pressed = null;
    render(`已选中 ${labelOf(key, detail?.label)}：形变到圆润档。`);
  }, { signal });

  const duration = readToken('--md-sys-motion-duration-fast-spatial');
  if (springOutput && duration) springOutput.textContent = duration;

  render();

  signal.addEventListener('abort', () => {
    pressed = null;
    stage.removeAttribute('data-pressed');
    plate.style.removeProperty('--lab-shapes-plate-radius');
  }, { once: true });
};
