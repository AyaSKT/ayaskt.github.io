import { useEffect, useState } from 'react';

export type MonetTheme = {
  mode: 'light' | 'dark';
  /** 解析后的 CSS 颜色（#rrggbb 或 rgb()/color() 字符串）。 */
  primary: string;
  secondary: string;
  tertiary: string;
  surfaceContainerHigh: string;
};

/**
 * 首屏与 SSR 的兜底值：与 `src/styles/tokens.css` 的默认莫奈调色盘一致。
 * 挂载后立即换成 `getComputedStyle` 读出的真实值（含主题引擎写入的内联样式）。
 */
const FALLBACK: MonetTheme = {
  mode: 'light',
  primary: '#446371',
  secondary: '#675a6a',
  tertiary: '#805253',
  surfaceContainerHigh: '#e8ebed',
};

const COLOR = /^(#|rgba?\(|color\(|oklch\(|lab\()/;

function token(style: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = style.getPropertyValue(name).trim();
  return value && COLOR.test(value) ? value : fallback;
}

function readTheme(): MonetTheme {
  if (typeof window === 'undefined' || !document.documentElement) return FALLBACK;
  const root = document.documentElement;
  const style = getComputedStyle(root);
  return {
    mode: root.dataset.theme === 'dark' ? 'dark' : 'light',
    primary: token(style, '--md-sys-color-primary', FALLBACK.primary),
    secondary: token(style, '--md-sys-color-secondary', FALLBACK.secondary),
    tertiary: token(style, '--md-sys-color-tertiary', FALLBACK.tertiary),
    surfaceContainerHigh: token(style, '--md-sys-color-surface-container-high', FALLBACK.surfaceContainerHigh),
  };
}

function same(a: MonetTheme, b: MonetTheme): boolean {
  return a.mode === b.mode
    && a.primary === b.primary
    && a.secondary === b.secondary
    && a.tertiary === b.tertiary
    && a.surfaceContainerHigh === b.surfaceContainerHigh;
}

/**
 * 订阅当前莫奈调色盘：`md3:theme-change`、astro 切页前后、以及根元素
 * `data-theme` / `data-contrast` / `data-monet-seed` / `style` 的变更。
 * 供 `Switch` / `Checkbox` / `RangeSlider` 的 `color` 与 `theme` prop 使用。
 */
export function useMonetTheme(): MonetTheme {
  const [theme, setTheme] = useState<MonetTheme>(FALLBACK);

  useEffect(() => {
    let frame = 0;
    const sync = () => {
      frame = 0;
      const next = readTheme();
      setTheme((prev) => (same(prev, next) ? prev : next));
    };
    // 主题引擎一次写入几十个 token，合并到下一帧再读。
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(sync);
    };

    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-contrast', 'data-monet-seed', 'data-monet-variant', 'style'],
    });
    window.addEventListener('md3:theme-change', schedule);
    document.addEventListener('astro:page-load', schedule);
    document.addEventListener('astro:after-swap', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('md3:theme-change', schedule);
      document.removeEventListener('astro:page-load', schedule);
      document.removeEventListener('astro:after-swap', schedule);
    };
  }, []);

  return theme;
}

export default useMonetTheme;
