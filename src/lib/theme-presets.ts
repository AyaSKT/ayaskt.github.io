export const THEME_STORAGE_KEY = 'md3-monet-docs-theme-v3';

export const MONET_PRESETS = [
  { id: 'water-lilies', label: '吉维尼睡莲', subtitle: 'Water Lilies', seed: '#6B5B95', swatch: ['#6B5B95', '#9C8CC4', '#D9C8EA'] },
  { id: 'giverny-sage', label: '睡莲池绿', subtitle: 'Giverny Sage', seed: '#4E6E58', swatch: ['#4E6E58', '#86A891', '#CBE5D2'] },
  { id: 'vetheuil-mist', label: '晨雾海蓝', subtitle: 'Vétheuil Mist', seed: '#3B6EA5', swatch: ['#3B6EA5', '#7BA4D0', '#D1E4FA'] },
  { id: 'impression-sunrise', label: '日出印象', subtitle: 'Impression Sunrise', seed: '#C26D4A', swatch: ['#C26D4A', '#E29E7F', '#F9DCCF'] },
  { id: 'sunset-rose', label: '暮光蔷薇', subtitle: 'Sunset Rose', seed: '#9C546B', swatch: ['#9C546B', '#C98A9E', '#F5D6E0'] },
  { id: 'japanese-bridge', label: '日本桥青', subtitle: 'Japanese Bridge', seed: '#2D6B6F', swatch: ['#2D6B6F', '#6DA4A8', '#C6E7E9'] },
] as const;

/**
 * `#D97757` 的 5 套候选比对方案：前 4 套是显式校验过 WCAG 的静态语义色，
 * 第 5 套 `terracotta-tonal` 走标准 MD3 TonalSpot 原算法动态计算，作为对照。
 * 这里保持零第三方依赖：模块会被 React 岛与 SSR 直接导入。
 */
export const CURATED_PALETTES = [
  {
    id: 'terracotta-stone', label: '陶土纸感 · 石色', subtitle: '暖炭深 · 石色激活', seed: '#D97757',
    swatch: ['#D97757', '#E6E1D9', '#E3EBF1'],
  },
  {
    id: 'terracotta-blush', label: '陶土纸感 · 微醺', subtitle: '暖炭深 · 淡红激活', seed: '#D97757',
    swatch: ['#D97757', '#F3E6E0', '#362823'],
  },
  {
    id: 'terracotta-nord', label: '陶土北境 · 暖标', subtitle: 'Nord深 · 陶土主色', seed: '#D97757',
    swatch: ['#D97757', '#2E3440', '#88C0D0'],
  },
  {
    id: 'terracotta-nord-frost', label: '陶土北境 · 冰蓝', subtitle: 'Nord深 · 冰蓝主色', seed: '#D97757',
    swatch: ['#A64F37', '#88C0D0', '#2E3440'],
  },
  {
    id: 'terracotta-tonal', label: '陶土经典 · MD3 对照', subtitle: '#D97757 · TonalSpot 原算法', seed: '#D97757',
    swatch: ['#D97757', '#FFDBD0', '#F4E2A7'], fullWidth: true,
  },
] as const satisfies readonly {
  id: string;
  label: string;
  subtitle: string;
  seed: string;
  swatch: readonly [string, string, string];
  fullWidth?: boolean;
}[];

export type CuratedPaletteId = typeof CURATED_PALETTES[number]['id'];

export const MONET_VARIANTS = [
  { id: 'expressive', label: '表现力' },
  { id: 'tonal-spot', label: '经典' },
  { id: 'neutral', label: '雾感' },
  { id: 'vibrant', label: '鲜明' },
] as const;

export const THEME_MODES = [
  { id: 'light', label: '浅色' },
  { id: 'system', label: '系统' },
  { id: 'dark', label: '深色' },
] as const;

export const THEME_CONTRASTS = [
  { id: 'standard', label: '标准', level: 0 },
  { id: 'medium', label: '中对比', level: 0.5 },
  { id: 'high', label: '高对比', level: 1 },
] as const;

export type ResolvedMode = 'light' | 'dark';

export interface ThemePreferences {
  mode: typeof THEME_MODES[number]['id'];
  seed: string;
  variant: typeof MONET_VARIANTS[number]['id'];
  contrast: typeof THEME_CONTRASTS[number]['id'];
  /** 命中 `CURATED_PALETTES` 时优先于 seed/variant；缺省表示自由选色。 */
  curated?: CuratedPaletteId;
}

export const DEFAULT_THEME: ThemePreferences = {
  mode: 'system',
  seed: '#D97757',
  variant: 'tonal-spot',
  contrast: 'standard',
  curated: 'terracotta-nord',
};

const colorRoles = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
  'background', 'onBackground', 'surface', 'surfaceDim', 'surfaceBright',
  'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
  'onSurface', 'onSurfaceVariant', 'outline', 'outlineVariant',
  'inverseSurface', 'inverseOnSurface', 'inversePrimary', 'scrim', 'shadow', 'surfaceTint',
  'primaryFixed', 'primaryFixedDim', 'onPrimaryFixed', 'onPrimaryFixedVariant',
  'secondaryFixed', 'secondaryFixedDim', 'onSecondaryFixed', 'onSecondaryFixedVariant',
  'tertiaryFixed', 'tertiaryFixedDim', 'onTertiaryFixed', 'onTertiaryFixedVariant',
] as const;

export const MD3_COLOR_ROLES = colorRoles.map((role) => ({
  role,
  token: `--md-sys-color-${role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}` as const,
}));
