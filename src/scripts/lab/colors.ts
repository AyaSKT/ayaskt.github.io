import { showMd3Toast } from '../motion';
import type { LabMount } from './types';

const TOKEN_PREFIX = '--md-sys-color-';
const EMPTY_VALUE = '—';
const FILTERS = ['all', 'brand', 'surface', 'outline-fixed'] as const;
const COPY_MODES = ['css', 'hex'] as const;

type Filter = typeof FILTERS[number];
type CopyMode = typeof COPY_MODES[number];

const isFilter = (value: unknown): value is Filter => FILTERS.includes(value as Filter);
const isCopyMode = (value: unknown): value is CopyMode => COPY_MODES.includes(value as CopyMode);

function readCopyMode(root: HTMLElement): CopyMode {
  return root.dataset.labColorsCopy === 'hex' ? 'hex' : 'css';
}

function readFilter(root: HTMLElement): Filter {
  const filter = root.dataset.labColorsFilter;
  return isFilter(filter) ? filter : 'all';
}

function normalizeColor(raw: string): string {
  const value = raw.trim().toUpperCase();
  return value.length > 0 ? value : EMPTY_VALUE;
}

export const mountColorInspector: LabMount = (root, signal) => {
  if (signal.aborted) return;

  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-lab-color-token]'));
  if (cards.length === 0) return;

  const status = root.querySelector<HTMLElement>('[data-lab-colors-status]');
  const values = new Map<string, string>();

  const tokenOf = (card: HTMLElement): string => card.dataset.labColorToken ?? '';
  const nameOf = (token: string): string => token.slice(TOKEN_PREFIX.length);
  const groupOf = (card: HTMLElement): string | undefined =>
    card.closest<HTMLElement>('[data-lab-color-group]')?.dataset.labColorGroup;

  const refreshValues = (tokens?: Record<string, string>): void => {
    // 主题引擎已广播完整色表。仅首次显示时从 CSS 取值，读完全部变量再写卡片。
    let computed: CSSStyleDeclaration | undefined;
    values.clear();
    for (const card of cards) {
      const token = tokenOf(card);
      if (!token) continue;
      const raw = tokens?.[token] ?? (computed ??= getComputedStyle(document.documentElement)).getPropertyValue(token);
      values.set(token, normalizeColor(raw));
    }
  };

  const syncLabels = (): void => {
    const mode = readCopyMode(root);
    for (const card of cards) {
      const token = tokenOf(card);
      if (!token) continue;
      const name = nameOf(token);
      const value = values.get(token) ?? EMPTY_VALUE;
      const hexNode = card.querySelector<HTMLElement>('[data-lab-color-hex]');
      if (hexNode && hexNode.textContent !== value) hexNode.textContent = value;
      const readable = value === EMPTY_VALUE ? '' : value;
      const label = mode === 'hex'
        ? `复制 ${name} 的 Hex 值${readable ? ` ${readable}` : ''}`
        : `复制 ${name} 的 CSS 变量${readable ? `，当前值 ${readable}` : ''}`;
      if (card.getAttribute('aria-label') !== label) card.setAttribute('aria-label', label);
    }
  };

  const updateStatus = (): void => {
    if (!status) return;
    const filter = readFilter(root);
    const visible = filter === 'all'
      ? cards.length
      : cards.filter((card) => groupOf(card) === filter).length;
    const target = readCopyMode(root) === 'hex' ? 'Hex 值' : 'CSS 变量';
    status.textContent = `显示 ${visible} / ${cards.length} 项 · 点击卡片复制 ${target}`;
  };

  const copyCardValue = async (card: HTMLElement): Promise<void> => {
    const token = tokenOf(card);
    if (!token) return;
    const value = values.get(token) ?? EMPTY_VALUE;
    const useHex = readCopyMode(root) === 'hex' && value !== EMPTY_VALUE;
    const text = useHex ? value : token;
    try {
      await navigator.clipboard.writeText(text);
      if (signal.aborted) return;
      showMd3Toast(useHex ? `已复制 ${value}` : `已复制 ${token}`);
    } catch {
      if (signal.aborted) return;
      showMd3Toast(`复制失败，请手动复制 ${text}`);
    }
  };

  /**
   * 工具栏是玻璃 tabs：只广播 `lab:colors-change`，过滤与复制模式仍然写在
   * section 的 dataset 上（CSS 与状态文案都读它）。detail 先校验再落盘。
   */
  const handleColorsChange = (event: Event): void => {
    const detail = (event as CustomEvent<{ filter?: unknown; copy?: unknown }>).detail;
    if (!detail) return;

    const filter = isFilter(detail.filter) ? detail.filter : undefined;
    const copy = isCopyMode(detail.copy) ? detail.copy : undefined;
    if (!filter && !copy) return;

    if (!values.size) refreshValues();
    if (filter) root.dataset.labColorsFilter = filter;
    if (copy) root.dataset.labColorsCopy = copy;
    syncLabels();
    updateStatus();
  };

  const handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>('[data-lab-color-token]');
    if (!card || !root.contains(card)) return;
    if (!values.size) initialize();
    void copyCardValue(card);
  };

  const handleThemeChange = (event: Event): void => {
    refreshValues((event as CustomEvent<{ tokens?: Record<string, string> }>).detail?.tokens);
    syncLabels();
  };

  const initialize = (): void => {
    if (signal.aborted || values.size) return;
    refreshValues();
    syncLabels();
  };

  root.addEventListener('click', handleClick, { signal });
  root.addEventListener('lab:colors-change', handleColorsChange, { signal });
  window.addEventListener('md3:theme-change', handleThemeChange, { signal });

  // 与工具栏使用同一预热距离，换页期间不为屏外色卡强制排版整页。
  if (!('IntersectionObserver' in window)) return initialize();
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    initialize();
  }, { rootMargin: '300px' });
  observer.observe(root);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
};
