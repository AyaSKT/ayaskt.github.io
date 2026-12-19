import type { ResolvedMode, ThemePreferences } from './theme-presets';

/**
 * 主题引擎的浏览器桥：由 `src/scripts/theme-studio.ts` 注册。
 *
 * React 岛不直接导入 `theme-engine`（它会拉起 `@material/material-color-utilities`），
 * 只通过这份桥接调用页面里唯一的那份引擎实例，避免 SSR 解析失败与状态双份。
 */
export type Md3ThemeBridge = {
  apply: (prefs: ThemePreferences) => Promise<void>;
  read: () => ThemePreferences;
  targetMode: () => ResolvedMode;
};

declare global {
  interface Window {
    md3Theme?: Md3ThemeBridge;
    /** 主题模块加载前的选择，跨 ClientRouter 换页保留到引擎接管。 */
    md3PendingMode?: ResolvedMode;
  }
}

export function getThemeBridge(): Md3ThemeBridge | undefined {
  return typeof window === 'undefined' ? undefined : window.md3Theme;
}
