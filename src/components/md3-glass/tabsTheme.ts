/**
 * GlassTabs 的莫奈主题类。
 *
 * `GlassTabs` 内置的 neutral 文字色写在 utilities 层，必须在同一层用更高特异性覆盖，
 * 才能保证「静态外观 100% 莫奈 MD3 Expressive」。高亮药丸（玻璃透镜的静止形态）
 * 取 secondary-container，容器轨道取 surface-container-high。
 */
export const monetTabsHighlightClassName = 'bg-[var(--md-sys-color-secondary-container)]';

export const monetTabsClassName = [
  'w-full',
  '!bg-[var(--md-sys-color-surface-container-high)]',
  'text-[var(--md-sys-color-on-surface)]',
  '[&_:is([role=radio],[role=tab])]:text-[var(--md-sys-color-on-surface-variant)]',
  '[&:not([data-glass-traveling])_:is([role=radio],[role=tab]):has([data-glass-highlight])]:text-[var(--md-sys-color-on-secondary-container)]',
].join(' ');
