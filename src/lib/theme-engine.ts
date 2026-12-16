import {
  argbFromHex, hexFromArgb, Hct, MaterialDynamicColors,
  SchemeExpressive, SchemeTonalSpot, SchemeNeutral, SchemeVibrant,
} from '@material/material-color-utilities';
import { setCurrentPreferences, setTargetThemeMode } from './theme-prefs';
import { getCuratedColorTokens } from './theme-curated-tokens';
import {
  CURATED_PALETTES, DEFAULT_THEME, MD3_COLOR_ROLES, THEME_CONTRASTS, THEME_STORAGE_KEY,
  type ResolvedMode, type ThemePreferences,
} from './theme-presets';

export { getTargetThemeMode, readMd3Theme } from './theme-prefs';

type ThemeTokens = Record<`--md-sys-color-${string}`, string>;

const schemes = {
  expressive: SchemeExpressive,
  'tonal-spot': SchemeTonalSpot,
  neutral: SchemeNeutral,
  vibrant: SchemeVibrant,
};

const colors = new MaterialDynamicColors();
const colorTokens = MD3_COLOR_ROLES.map(({ role, token }) => ({ token, color: colors[role]() }));

export function getMd3ColorTokens(
  seed: string, mode: ResolvedMode, variant: ThemePreferences['variant'], contrast: ThemePreferences['contrast'],
): ThemeTokens {
  const Scheme = schemes[variant];
  const level = THEME_CONTRASTS.find(({ id }) => id === contrast)?.level ?? 0;
  const scheme = new Scheme(Hct.fromInt(argbFromHex(seed)), mode === 'dark', level);
  return Object.fromEntries(colorTokens.map(({ token, color }) => [token, hexFromArgb(color.getArgb(scheme))]));
}

// 明暗切换交给 CSS 层的 500ms Standard 渐变，这里只负责挂 / 摘标记位。
const THEME_TRANSITION_MS = 540;
let transitionTimer = 0;
let transitionToken = 0;
let themeRevision = 0;
let palettes: { key: string; light: ThemeTokens; dark: ThemeTokens } | undefined;

// 切页若正好落在过渡中途，先把标记摘掉，避免过渡属性把下一页也拖进渐变。
if (typeof document !== 'undefined') {
  document.addEventListener('astro:before-swap', () => {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = 0;
    }
    transitionToken += 1;
    document.documentElement.removeAttribute('data-md3-theme-transition');
  });
}

export async function applyMd3Theme(prefs: ThemePreferences, _origin?: { x: number; y: number }) {
  const revision = ++themeRevision;
  const root = document.documentElement;
  const { mode, contrast } = prefs;
  // 候选方案自带种子色：静态方案只换语义色表，tonal 方案走标准 TonalSpot 现算。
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
  const key = `${seed}/${variant}/${contrast}/${curated ?? ''}`;
  if (palettes?.key !== key) {
    const buildTokens = (target: ResolvedMode): ThemeTokens => {
      if (curated === 'terracotta-tonal') return getMd3ColorTokens('#D97757', target, 'tonal-spot', contrast);
      const curatedTokens = curated ? getCuratedColorTokens(curated, target, contrast) : undefined;
      return curatedTokens ?? getMd3ColorTokens(seed, target, variant, contrast);
    };
    palettes = { key, light: buildTokens('light'), dark: buildTokens('dark') };
  }
  const tokens = palettes[resolvedMode];
  const alternateTokens = palettes[resolvedMode === 'light' ? 'dark' : 'light'];
  const state = { ...preferences, resolvedMode, tokens, alternateTokens };

  const update = () => {
    if (revision !== themeRevision) return;
    root.dataset.theme = resolvedMode;
    root.dataset.monetSeed = seed;
    root.dataset.monetVariant = variant;
    // 候选取色激活时打标，样式层与脚本据此区分「自由选色 / 候选方案」。
    if (curated) root.dataset.monetCurated = curated;
    else delete root.dataset.monetCurated;
    // Contrast is a pure CSS hook: standard / medium / high.
    root.dataset.contrast = contrast;
    for (const [token, value] of Object.entries(tokens)) root.style.setProperty(token, value);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The in-memory preferences also survive client-side navigation.
    }
    window.dispatchEvent(new CustomEvent('md3:theme-change', { detail: state }));
  };

  // 写入前先读当前已渲染模式：只有真正的明暗翻转才走全站渐变，
  // 色盘里拖色（同模式换方案）仍保持即时响应。
  const prevResolvedMode = root.dataset.theme === 'dark' || root.dataset.theme === 'light'
    ? root.dataset.theme
    : undefined;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prevResolvedMode === undefined || prevResolvedMode === resolvedMode || reduceMotion) {
    if (reduceMotion) {
      if (transitionTimer) {
        clearTimeout(transitionTimer);
        transitionTimer = 0;
        transitionToken += 1;
      }
      root.removeAttribute('data-md3-theme-transition');
    }
    update();
    return;
  }

  // 连点反切：只清旧计时器、不摘标记，让过渡从当前插值处平滑反向。
  if (transitionTimer) clearTimeout(transitionTimer);
  const token = ++transitionToken;
  if (!root.hasAttribute('data-md3-theme-transition')) {
    root.setAttribute('data-md3-theme-transition', '');
    // 先让各表层在旧色上挂好 transition，再写入新色，否则首帧会直接跳变。
    void root.offsetWidth;
  }
  update();
  transitionTimer = window.setTimeout(() => {
    if (token !== transitionToken) return;
    transitionTimer = 0;
    root.removeAttribute('data-md3-theme-transition');
    // 过渡结束后让 Liquid Glass 重新采样，落定表面与终态背景严格对齐。
    for (const host of document.querySelectorAll('[data-glass-host]')) {
      host.dispatchEvent(new Event('glass-measure'));
    }
  }, THEME_TRANSITION_MS);
}
