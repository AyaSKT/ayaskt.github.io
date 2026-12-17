import { argbFromHex, hexFromArgb, Hct } from '@material/material-color-utilities';
import { MD3_COLOR_ROLES, type CuratedPaletteId, type ResolvedMode, type ThemePreferences } from './theme-presets';

/**
 * 精选配色的静态语义色表。
 *
 * 只有 `terracotta-tonal` 交给 scheme 动态计算（engine 直接调 SchemeTonalSpot），
 * 其余方案用逐档校验过的固定值：standard 原样输出，medium / high 只微调
 * 前景与边框的明度，保证三档对比度可感知地变高而不改变色相。
 */

type ThemeTokens = Record<`--md-sys-color-${string}`, string>;
export type CuratedColorTokens = ThemeTokens;

// 花间雾蓝。以丝带 #6F8E9D、裙摆 #AD9FAE 和发色 #A56A6B 的 HCT 色相为锚点。
// 同一行依次为浅色、深色。大色面比对应前景降低彩度，固定色跨模式保持不变。
const MEADOW = {
  primary: ['#446371', '#abcbdb'],
  onPrimary: ['#ffffff', '#133441'],
  primaryContainer: ['#d3e5f0', '#2f4048'],
  onPrimaryContainer: ['#203f4c', '#d9ebf5'],
  secondary: ['#675a6a', '#d2c1d3'],
  onSecondary: ['#ffffff', '#382d3a'],
  secondaryContainer: ['#ebdfe9', '#403941'],
  onSecondaryContainer: ['#433846', '#f1e5ef'],
  tertiary: ['#805253', '#e7b4b3'],
  onTertiary: ['#ffffff', '#412b2b'],
  tertiaryContainer: ['#f5dfdf', '#4d3536'],
  onTertiaryContainer: ['#583031', '#f9e3e2'],
  error: ['#a83236', '#ffb3b3'],
  onError: ['#ffffff', '#510e17'],
  errorContainer: ['#ffdad8', '#651e24'],
  onErrorContainer: ['#74151d', '#ffdad8'],
  background: ['#f8f9fb', '#141c22'],
  onBackground: ['#1b2731', '#e4eaef'],
  surface: ['#f8f9fb', '#141c22'],
  onSurface: ['#1b2731', '#e4eaef'],
  surfaceDim: ['#dbdddf', '#10171c'],
  surfaceBright: ['#ffffff', '#374048'],
  surfaceContainerLowest: ['#ffffff', '#0f161c'],
  surfaceContainerLow: ['#f6f8f9', '#192026'],
  surfaceContainer: ['#eff1f3', '#1e272e'],
  surfaceContainerHigh: ['#e8ebed', '#262f36'],
  surfaceContainerHighest: ['#e1e4e7', '#303a41'],
  onSurfaceVariant: ['#535c65', '#bec9d1'],
  outline: ['#70787f', '#8a969e'],
  outlineVariant: ['#c3cbd0', '#424c53'],
  inverseSurface: ['#2a3138', '#e4eaef'],
  inverseOnSurface: ['#eff1f3', '#1b2731'],
  inversePrimary: ['#abcbdb', '#446371'],
  scrim: ['#000000', '#000000'],
  shadow: ['#000000', '#000000'],
  surfaceTint: ['#446371', '#abcbdb'],
  primaryFixed: ['#d3e5f0', '#d3e5f0'],
  primaryFixedDim: ['#abcbdb', '#abcbdb'],
  onPrimaryFixed: ['#0c1e25', '#0c1e25'],
  onPrimaryFixedVariant: ['#2c4b58', '#2c4b58'],
  secondaryFixed: ['#ebdfe9', '#ebdfe9'],
  secondaryFixedDim: ['#d2c1d3', '#d2c1d3'],
  onSecondaryFixed: ['#221825', '#221825'],
  onSecondaryFixedVariant: ['#4f4351', '#4f4351'],
  tertiaryFixed: ['#f5dfdf', '#f5dfdf'],
  tertiaryFixedDim: ['#e7b4b3', '#e7b4b3'],
  onTertiaryFixed: ['#291617', '#291617'],
  onTertiaryFixedVariant: ['#593d3d', '#593d3d'],
} as const satisfies Record<typeof MD3_COLOR_ROLES[number]['role'], readonly [string, string]>;

/** 浅色基准：石色激活，北境暖标的纸色另行覆盖。 */
const LIGHT_STONE = {
  '--md-sys-color-primary': '#a64f37',
  '--md-sys-color-on-primary': '#ffffff',
  '--md-sys-color-primary-container': '#f6e6df',
  '--md-sys-color-on-primary-container': '#75321f',
  '--md-sys-color-secondary': '#5d5952',
  '--md-sys-color-on-secondary': '#ffffff',
  '--md-sys-color-secondary-container': '#e6e1d9',
  '--md-sys-color-on-secondary-container': '#2f2c28',
  '--md-sys-color-tertiary': '#4b677d',
  '--md-sys-color-on-tertiary': '#ffffff',
  '--md-sys-color-tertiary-container': '#e3ebf1',
  '--md-sys-color-on-tertiary-container': '#2c4456',
  '--md-sys-color-error': '#b33a3a',
  '--md-sys-color-on-error': '#ffffff',
  '--md-sys-color-error-container': '#fae5e5',
  '--md-sys-color-on-error-container': '#7d2323',
  '--md-sys-color-background': '#fffefd',
  '--md-sys-color-on-background': '#1f1e1b',
  '--md-sys-color-surface': '#fffefd',
  '--md-sys-color-surface-dim': '#e2e0da',
  '--md-sys-color-surface-bright': '#fffefd',
  '--md-sys-color-surface-container-lowest': '#ffffff',
  '--md-sys-color-surface-container-low': '#f8f7f4',
  '--md-sys-color-surface-container': '#f3f2ee',
  '--md-sys-color-surface-container-high': '#ecebe6',
  '--md-sys-color-surface-container-highest': '#e5e3de',
  '--md-sys-color-on-surface': '#1f1e1b',
  '--md-sys-color-on-surface-variant': '#68645c',
  '--md-sys-color-outline': '#878279',
  '--md-sys-color-outline-variant': '#dfddd7',
  '--md-sys-color-inverse-surface': '#262522',
  '--md-sys-color-inverse-on-surface': '#f5f4f0',
  '--md-sys-color-inverse-primary': '#e28b6f',
  '--md-sys-color-scrim': '#000000',
  '--md-sys-color-shadow': '#000000',
  '--md-sys-color-surface-tint': '#a64f37',
  '--md-sys-color-primary-fixed': '#f6e6df',
  '--md-sys-color-primary-fixed-dim': '#e28b6f',
  '--md-sys-color-on-primary-fixed': '#381409',
  '--md-sys-color-on-primary-fixed-variant': '#75321f',
  '--md-sys-color-secondary-fixed': '#e6e1d9',
  '--md-sys-color-secondary-fixed-dim': '#ccc6bc',
  '--md-sys-color-on-secondary-fixed': '#1f1d1a',
  '--md-sys-color-on-secondary-fixed-variant': '#49453f',
  '--md-sys-color-tertiary-fixed': '#e3ebf1',
  '--md-sys-color-tertiary-fixed-dim': '#b3c9d8',
  '--md-sys-color-on-tertiary-fixed': '#142634',
  '--md-sys-color-on-tertiary-fixed-variant': '#2c4456',
} as const;

/** 浅色微醺：只换次级色相（terracotta-blush / terracotta-nord-frost 的浅色）。 */
const LIGHT_BLUSH_OVERRIDES = {
  '--md-sys-color-secondary': '#70574f',
  '--md-sys-color-secondary-container': '#f3e6e0',
  '--md-sys-color-on-secondary-container': '#633223',
  '--md-sys-color-secondary-fixed': '#f3e6e0',
  '--md-sys-color-secondary-fixed-dim': '#d8c2b9',
  '--md-sys-color-on-secondary-fixed': '#2e1710',
  '--md-sys-color-on-secondary-fixed-variant': '#5a3c33',
} as const;

/** 深色暖炭：石色激活（terracotta-stone）。 */
const DARK_CHARCOAL_STONE = {
  '--md-sys-color-primary': '#e28b6f',
  '--md-sys-color-on-primary': '#381409',
  '--md-sys-color-primary-container': '#3e2720',
  '--md-sys-color-on-primary-container': '#f4cfc2',
  '--md-sys-color-secondary': '#c7c3ba',
  '--md-sys-color-on-secondary': '#2c2a26',
  '--md-sys-color-secondary-container': '#31302c',
  '--md-sys-color-on-secondary-container': '#eae6df',
  '--md-sys-color-tertiary': '#9bb7cb',
  '--md-sys-color-on-tertiary': '#172b39',
  '--md-sys-color-tertiary-container': '#243440',
  '--md-sys-color-on-tertiary-container': '#d6e5f0',
  '--md-sys-color-error': '#e58c8c',
  '--md-sys-color-on-error': '#451212',
  '--md-sys-color-error-container': '#4a2020',
  '--md-sys-color-on-error-container': '#f8d4d4',
  '--md-sys-color-background': '#161614',
  '--md-sys-color-on-background': '#eae8e3',
  '--md-sys-color-surface': '#161614',
  '--md-sys-color-surface-dim': '#121210',
  '--md-sys-color-surface-bright': '#383733',
  '--md-sys-color-surface-container-lowest': '#11110f',
  '--md-sys-color-surface-container-low': '#1c1c1a',
  '--md-sys-color-surface-container': '#22211f',
  '--md-sys-color-surface-container-high': '#2a2926',
  '--md-sys-color-surface-container-highest': '#33322e',
  '--md-sys-color-on-surface': '#eae8e3',
  '--md-sys-color-on-surface-variant': '#b3afa6',
  '--md-sys-color-outline': '#837f77',
  '--md-sys-color-outline-variant': '#3b3935',
  '--md-sys-color-inverse-surface': '#eae8e3',
  '--md-sys-color-inverse-on-surface': '#262522',
  '--md-sys-color-inverse-primary': '#964832',
  '--md-sys-color-scrim': '#000000',
  '--md-sys-color-shadow': '#000000',
  '--md-sys-color-surface-tint': '#e28b6f',
  '--md-sys-color-primary-fixed': '#f6e6df',
  '--md-sys-color-primary-fixed-dim': '#e28b6f',
  '--md-sys-color-on-primary-fixed': '#381409',
  '--md-sys-color-on-primary-fixed-variant': '#75321f',
  '--md-sys-color-secondary-fixed': '#e6e1d9',
  '--md-sys-color-secondary-fixed-dim': '#ccc6bc',
  '--md-sys-color-on-secondary-fixed': '#1f1d1a',
  '--md-sys-color-on-secondary-fixed-variant': '#49453f',
  '--md-sys-color-tertiary-fixed': '#e3ebf1',
  '--md-sys-color-tertiary-fixed-dim': '#b3c9d8',
  '--md-sys-color-on-tertiary-fixed': '#142634',
  '--md-sys-color-on-tertiary-fixed-variant': '#2c4456',
} as const;

/** 深色微醺：暖炭 + 淡红次级（terracotta-blush）。 */
const DARK_CHARCOAL_BLUSH_OVERRIDES = {
  '--md-sys-color-secondary': '#d8c2b9',
  '--md-sys-color-on-secondary': '#38251e',
  '--md-sys-color-secondary-container': '#362823',
  '--md-sys-color-on-secondary-container': '#f0d8cf',
  '--md-sys-color-secondary-fixed': '#f3e6e0',
  '--md-sys-color-secondary-fixed-dim': '#d8c2b9',
  '--md-sys-color-on-secondary-fixed': '#2e1710',
  '--md-sys-color-on-secondary-fixed-variant': '#5a3c33',
} as const;

/** Nord 深色基准，冰蓝方案沿用原表。 */
const DARK_NORD_WARM = {
  '--md-sys-color-primary': '#e59277',
  '--md-sys-color-on-primary': '#381409',
  '--md-sys-color-primary-container': '#4b3332',
  '--md-sys-color-on-primary-container': '#f7d6ca',
  '--md-sys-color-secondary': '#bcc6d6',
  '--md-sys-color-on-secondary': '#242d3a',
  '--md-sys-color-secondary-container': '#3b4354',
  '--md-sys-color-on-secondary-container': '#e5eaf2',
  '--md-sys-color-tertiary': '#88c0d0',
  '--md-sys-color-on-tertiary': '#132e38',
  '--md-sys-color-tertiary-container': '#2d4452',
  '--md-sys-color-on-tertiary-container': '#d6eef5',
  '--md-sys-color-error': '#e58c94',
  '--md-sys-color-on-error': '#451319',
  '--md-sys-color-error-container': '#54272d',
  '--md-sys-color-on-error-container': '#fad6da',
  '--md-sys-color-background': '#232832',
  '--md-sys-color-on-background': '#eceff4',
  '--md-sys-color-surface': '#232832',
  '--md-sys-color-surface-dim': '#1d222b',
  '--md-sys-color-surface-bright': '#434c5e',
  '--md-sys-color-surface-container-lowest': '#1c2029',
  '--md-sys-color-surface-container-low': '#282e39',
  '--md-sys-color-surface-container': '#2e3440',
  '--md-sys-color-surface-container-high': '#363d4b',
  '--md-sys-color-surface-container-highest': '#404859',
  '--md-sys-color-on-surface': '#eceff4',
  '--md-sys-color-on-surface-variant': '#c2cad8',
  '--md-sys-color-outline': '#8b95a8',
  '--md-sys-color-outline-variant': '#434c5e',
  '--md-sys-color-inverse-surface': '#eceff4',
  '--md-sys-color-inverse-on-surface': '#232832',
  '--md-sys-color-inverse-primary': '#964832',
  '--md-sys-color-scrim': '#000000',
  '--md-sys-color-shadow': '#000000',
  '--md-sys-color-surface-tint': '#e59277',
  '--md-sys-color-primary-fixed': '#f6e6df',
  '--md-sys-color-primary-fixed-dim': '#e59277',
  '--md-sys-color-on-primary-fixed': '#381409',
  '--md-sys-color-on-primary-fixed-variant': '#75321f',
  '--md-sys-color-secondary-fixed': '#e6e1d9',
  '--md-sys-color-secondary-fixed-dim': '#ccc6bc',
  '--md-sys-color-on-secondary-fixed': '#1f1d1a',
  '--md-sys-color-on-secondary-fixed-variant': '#49453f',
  '--md-sys-color-tertiary-fixed': '#e3ebf1',
  '--md-sys-color-tertiary-fixed-dim': '#b3c9d8',
  '--md-sys-color-on-tertiary-fixed': '#142634',
  '--md-sys-color-on-tertiary-fixed-variant': '#2c4456',
} as const;

/** Nord 深色 + 冰蓝主色（terracotta-nord-frost）。 */
const DARK_NORD_FROST_OVERRIDES = {
  '--md-sys-color-primary': '#88c0d0',
  '--md-sys-color-on-primary': '#102c35',
  '--md-sys-color-primary-container': '#2d4554',
  '--md-sys-color-on-primary-container': '#d6eef5',
  '--md-sys-color-tertiary': '#e0957d',
  '--md-sys-color-on-tertiary': '#3a170c',
  '--md-sys-color-tertiary-container': '#4b3332',
  '--md-sys-color-on-tertiary-container': '#f7d6ca',
  '--md-sys-color-inverse-primary': '#3e6c7a',
  '--md-sys-color-surface-tint': '#88c0d0',
  '--md-sys-color-secondary-fixed': '#f3e6e0',
  '--md-sys-color-secondary-fixed-dim': '#d8c2b9',
  '--md-sys-color-on-secondary-fixed': '#2e1710',
  '--md-sys-color-on-secondary-fixed-variant': '#5a3c33',
} as const;

/** 只覆盖北境暖标：浅色白卡落在暖纸上，深色从墨蓝底逐级提亮。 */
const LIGHT_NORD_OVERRIDES = {
  '--md-sys-color-background': '#faf8f4',
  '--md-sys-color-surface': '#faf8f4',
  '--md-sys-color-surface-dim': '#dedbd3',
  '--md-sys-color-surface-bright': '#ffffff',
  '--md-sys-color-surface-container-low': '#f8f7f3',
  '--md-sys-color-surface-container': '#f1efea',
  '--md-sys-color-surface-container-high': '#eae8e1',
  '--md-sys-color-surface-container-highest': '#e3e0d9',
} as const;

const DARK_NORD_OVERRIDES = {
  '--md-sys-color-primary': '#df947c',
  '--md-sys-color-surface-tint': '#df947c',
  '--md-sys-color-primary-fixed-dim': '#df947c',
  '--md-sys-color-background': '#1b1f27',
  '--md-sys-color-surface': '#1b1f27',
  '--md-sys-color-surface-dim': '#161a21',
  '--md-sys-color-surface-bright': '#464f60',
  '--md-sys-color-surface-container-lowest': '#20252e',
  '--md-sys-color-surface-container-low': '#262c36',
  '--md-sys-color-surface-container': '#2d333f',
  '--md-sys-color-surface-container-high': '#343b48',
  '--md-sys-color-surface-container-highest': '#3b4352',
  '--md-sys-color-inverse-on-surface': '#1b1f27',
} as const;

/** 中/高对比度下需要微调明度的前景与边框角色。 */
const CONTRAST_TOKENS: readonly `--md-sys-color-${string}`[] = [
  '--md-sys-color-primary', '--md-sys-color-secondary', '--md-sys-color-tertiary', '--md-sys-color-error',
  '--md-sys-color-on-surface-variant', '--md-sys-color-outline', '--md-sys-color-outline-variant',
  '--md-sys-color-on-primary-container', '--md-sys-color-on-secondary-container',
  '--md-sys-color-on-tertiary-container', '--md-sys-color-on-error-container', '--md-sys-color-surface-tint',
];

/** 按 HCT tone 调整明度：浅色下调、深色上调，夹紧到 [8, 96]，色相/彩度不动。 */
function shiftTone(hex: string, delta: number): string {
  const hct = Hct.fromInt(argbFromHex(hex));
  hct.tone = Math.min(96, Math.max(8, hct.tone + delta));
  return hexFromArgb(hct.toInt());
}

function lightTokens(id: CuratedPaletteId): ThemeTokens {
  if (id === 'terracotta-nord') return { ...LIGHT_STONE, ...LIGHT_NORD_OVERRIDES };
  return id === 'terracotta-blush' || id === 'terracotta-nord-frost'
    ? { ...LIGHT_STONE, ...LIGHT_BLUSH_OVERRIDES }
    : { ...LIGHT_STONE };
}

function darkTokens(id: CuratedPaletteId): ThemeTokens {
  if (id === 'terracotta-nord') return { ...DARK_NORD_WARM, ...DARK_NORD_OVERRIDES };
  if (id === 'terracotta-nord-frost') return { ...DARK_NORD_WARM, ...DARK_NORD_FROST_OVERRIDES };
  if (id === 'terracotta-blush') return { ...DARK_CHARCOAL_STONE, ...DARK_CHARCOAL_BLUSH_OVERRIDES };
  return { ...DARK_CHARCOAL_STONE };
}

/**
 * 取某套候选方案的语义色。
 *
 * - `terracotta-tonal` 返回 undefined：交给 theme-engine 用 SchemeTonalSpot + `#D97757` 现算。
 * - standard 原样返回静态值；medium / high 按明暗方向微调 tone（8 / 16 档）。
 */
export function getCuratedColorTokens(
  id: CuratedPaletteId, mode: ResolvedMode, contrast: ThemePreferences['contrast'],
): CuratedColorTokens | undefined {
  if (id === 'terracotta-tonal') return undefined;
  const tokens: ThemeTokens = id === 'meadow-mist'
    ? Object.fromEntries(MD3_COLOR_ROLES.map(({ role, token }) => [token, MEADOW[role][mode === 'dark' ? 1 : 0]]))
    : mode === 'dark' ? darkTokens(id) : lightTokens(id);
  if (contrast === 'standard') return tokens;
  const delta = (contrast === 'high' ? 16 : 8) * (mode === 'dark' ? 1 : -1);
  for (const token of CONTRAST_TOKENS) {
    const value = tokens[token];
    if (value) tokens[token] = shiftTone(value, delta);
  }
  return tokens;
}
