import { setCurrentPreferences, setTargetThemeMode } from './theme-prefs';
import { paletteKey, unpackColors } from './theme-palette';
import { fadeTheme, finishThemeFade } from './theme-transition';
import {
  CURATED_PALETTES, DEFAULT_THEME, MD3_COLOR_ROLES, THEME_STORAGE_KEY,
  type ResolvedMode, type ThemePreferences,
} from './theme-presets';

export { getTargetThemeMode, readMd3Theme } from './theme-prefs';

declare const __MD3_PRESETS__: Record<string, [string, string]>;

type ThemeTokens = Record<`--md-sys-color-${string}`, string>;
type PalettePair = { key: string; light: ThemeTokens; dark: ThemeTokens };

let themeRevision = 0;
let palettes: PalettePair | undefined;

// v3 已保存自选色的两套色表。刷新后第一次切换也可以离线完成。
function readCustomPalette(key: string): PalettePair | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? 'null');
    if (!saved || saved.curated || paletteKey(saved) !== key) return;
    const { resolvedMode, tokens, alternateTokens } = saved;
    if (resolvedMode !== 'light' && resolvedMode !== 'dark') return;
    for (const palette of [tokens, alternateTokens]) {
      if (!palette || Object.keys(palette).length !== MD3_COLOR_ROLES.length
        || !MD3_COLOR_ROLES.every(({ token }) => typeof palette[token] === 'string' && /^#[0-9a-f]{6}$/i.test(palette[token]))) return;
    }
    return resolvedMode === 'light'
      ? { key, light: tokens, dark: alternateTokens }
      : { key, light: alternateTokens, dark: tokens };
  } catch {
    // 存储不可读时仍可按种子色重新计算。
    return;
  }
}

export async function applyMd3Theme(prefs: ThemePreferences) {
  const interrupted = finishThemeFade();
  const revision = ++themeRevision;
  const root = document.documentElement;
  const { mode, contrast } = prefs;
  // 候选方案自带种子色，旧版 tonal 方案固定使用 TonalSpot。
  const preset = CURATED_PALETTES.find(({ id }) => id === prefs.curated);
  const curated = preset?.id;
  const sourceSeed = preset?.seed ?? prefs.seed;
  const seed = /^#[0-9a-f]{6}$/i.test(sourceSeed) ? sourceSeed.toUpperCase() : DEFAULT_THEME.seed;
  const variant = curated === 'terracotta-tonal' ? 'tonal-spot' : prefs.variant;
  const preferences: ThemePreferences = {
    mode, seed, variant, contrast, ...(curated ? { curated } : {}),
  };
  setCurrentPreferences(preferences);
  const resolvedMode: ResolvedMode = mode === 'system'
    ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : mode;
  setTargetThemeMode(resolvedMode);
  const key = paletteKey(preferences);
  if (palettes?.key !== key) {
    const pair = __MD3_PRESETS__[key];
    const cached = pair ? undefined : readCustomPalette(key);
    if (pair) {
      palettes = { key, light: unpackColors(pair[0]), dark: unpackColors(pair[1]) };
    } else if (cached) {
      palettes = cached;
    } else {
      // 只有用户自选的种子色需要下载 Material 色彩引擎。晚到的旧请求不能覆盖新偏好。
      const { getMd3ColorTokens } = await import('./theme-material');
      if (revision !== themeRevision) return;
      palettes = {
        key,
        light: getMd3ColorTokens(seed, 'light', variant, contrast),
        dark: getMd3ColorTokens(seed, 'dark', variant, contrast),
      };
    }
  }
  const tokens = palettes[resolvedMode];
  const alternateTokens = palettes[resolvedMode === 'light' ? 'dark' : 'light'];
  const state = { ...preferences, resolvedMode, tokens, alternateTokens };

  const apply = () => {
    root.dataset.theme = resolvedMode;
    root.dataset.monetSeed = seed;
    root.dataset.monetVariant = variant;
    if (curated) root.dataset.monetCurated = curated;
    else delete root.dataset.monetCurated;
    root.dataset.contrast = contrast;
    for (const [token, value] of Object.entries(tokens)) root.style.setProperty(token, value);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The in-memory preferences also survive client-side navigation.
    }
    window.dispatchEvent(new CustomEvent('md3:theme-change', { detail: state }));
  };

  // 连点直接落到最新选择，同一明暗模式内调整配色也无需截取画面。
  if (!interrupted && root.dataset.theme !== resolvedMode) return fadeTheme(apply);
  apply();
}
