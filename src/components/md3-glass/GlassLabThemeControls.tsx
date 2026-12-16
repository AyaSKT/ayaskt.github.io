import { useEffect, useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';
import { getThemeBridge } from '@/lib/theme-bridge';
import { readMd3Theme } from '@/lib/theme-prefs';
import {
  DEFAULT_THEME, MONET_VARIANTS, THEME_CONTRASTS, THEME_MODES,
  type ThemePreferences,
} from '@/lib/theme-presets';

type Variant = ThemePreferences['variant'];
type Mode = ThemePreferences['mode'];
type Contrast = ThemePreferences['contrast'];

/** 三组选择器：顺序与文案沿用 theme-presets。 */
const VARIANT_OPTIONS: GlassTabOption<Variant>[] = MONET_VARIANTS.map(({ id, label }) => ({ value: id, label }));
const MODE_OPTIONS: GlassTabOption<Mode>[] = THEME_MODES.map(({ id, label }) => ({ value: id, label }));
const CONTRAST_OPTIONS: GlassTabOption<Contrast>[] = THEME_CONTRASTS.map(({ id, label }) => ({ value: id, label }));

/**
 * Hero 面板里的三组主题控件：配色算法、明暗模式与对比度。
 *
 * 写入只走 `getThemeBridge()`（页面里唯一的那份主题引擎实例），控件自身不挂
 * `data-monet-setting` / `data-value`，因此不会被 `theme-studio.ts` 的全局委托再应用一次；
 * 三组是 `.lab-hero-controls` 的直接网格子项（`astro-island` 为 display: contents）。
 */
export function GlassLabThemeControls() {
  const [prefs, setPrefs] = useState<ThemePreferences>(DEFAULT_THEME);

  useEffect(() => {
    const sync = () => setPrefs(readMd3Theme());
    // SSR 只有默认值：挂载后立刻跟上本地已存的偏好，之后跟随主题引擎广播与切页事件。
    sync();
    window.addEventListener('md3:theme-change', sync);
    document.addEventListener('astro:page-load', sync);
    return () => {
      window.removeEventListener('md3:theme-change', sync);
      document.removeEventListener('astro:page-load', sync);
    };
  }, []);

  const changeVariant = (variant: Variant) => {
    const next = { ...readMd3Theme(), variant, curated: undefined };
    setPrefs(next);
    void getThemeBridge()?.apply(next);
  };

  const changeMode = (mode: Mode) => {
    const next = { ...readMd3Theme(), mode };
    setPrefs(next);
    void getThemeBridge()?.apply(next);
  };

  const changeContrast = (contrast: Contrast) => {
    const next = { ...readMd3Theme(), contrast };
    setPrefs(next);
    void getThemeBridge()?.apply(next);
  };

  return (
    <div className="lab-theme-controls">
      <div className="lab-control-group">
        <span className="lab-control-label">配色算法</span>
        <GlassTabs
          options={VARIANT_OPTIONS}
          value={prefs.variant}
          onValueChange={changeVariant}
          aria-label="配色算法"
          size="sm"
          highlightClassName={monetTabsHighlightClassName}
          className={monetTabsClassName}
        />
      </div>
      <div className="lab-control-group">
        <span className="lab-control-label">明暗模式</span>
        <GlassTabs
          options={MODE_OPTIONS}
          value={prefs.mode}
          onValueChange={changeMode}
          aria-label="明暗模式"
          size="sm"
          highlightClassName={monetTabsHighlightClassName}
          className={monetTabsClassName}
        />
      </div>
      <div className="lab-control-group">
        <span className="lab-control-label">对比度</span>
        <GlassTabs
          options={CONTRAST_OPTIONS}
          value={prefs.contrast}
          onValueChange={changeContrast}
          aria-label="对比度"
          size="sm"
          highlightClassName={monetTabsHighlightClassName}
          className={monetTabsClassName}
        />
      </div>
    </div>
  );
}

export default GlassLabThemeControls;
