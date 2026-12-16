import {
  CURATED_PALETTES, DEFAULT_THEME, MONET_VARIANTS, THEME_CONTRASTS, THEME_MODES, THEME_STORAGE_KEY,
  type ResolvedMode, type ThemePreferences,
} from './theme-presets';

/**
 * 主题偏好的纯读取层：不依赖 `@material/material-color-utilities`，
 * 因此可以在 React 岛（含 SSR 渲染）里安全导入。真正的调色与写入仍在 theme-engine。
 */

let currentPreferences: ThemePreferences | undefined;
let targetMode: ResolvedMode | undefined;

/** theme-engine 每次应用偏好后写回，供同一次会话内的读取保持一致。 */
export function setCurrentPreferences(prefs: ThemePreferences | undefined) {
  currentPreferences = prefs;
}

/** 最近一次请求的目标明暗模式，转场进行中也保持最新。 */
export function setTargetThemeMode(mode: ResolvedMode | undefined) {
  targetMode = mode;
}

export function readMd3Theme(): ThemePreferences {
  if (currentPreferences) return { ...currentPreferences };
  try {
    const saved = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) ?? 'null');
    if (saved && THEME_MODES.some(({ id }) => id === saved.mode)
      && typeof saved.seed === 'string' && /^#[0-9a-f]{6}$/i.test(saved.seed)
      && MONET_VARIANTS.some(({ id }) => id === saved.variant)
      && THEME_CONTRASTS.some(({ id }) => id === saved.contrast)) {
      // curated 只认 5 套候选方案里的 id：旧偏好或手改的值一律当作自由选色。
      const curated = CURATED_PALETTES.find(({ id }) => id === saved.curated)?.id;
      return {
        mode: saved.mode, seed: saved.seed.toUpperCase(), variant: saved.variant, contrast: saved.contrast,
        ...(curated ? { curated } : {}),
      };
    }
  } catch {
    // The default also covers sessions with storage disabled.
  }
  return { ...DEFAULT_THEME };
}

function systemMode(): ResolvedMode {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** 解析下一次绘制要去的明暗模式，新的请求优先。 */
export function getTargetThemeMode(): ResolvedMode {
  if (targetMode) return targetMode;
  const mode = currentPreferences?.mode;
  if (mode === 'light' || mode === 'dark') return mode;
  if (mode === 'system') return systemMode();
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
