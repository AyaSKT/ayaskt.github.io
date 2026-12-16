import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';
import { getThemeBridge } from '@/lib/theme-bridge';
import { readMd3Theme } from '@/lib/theme-prefs';
import {
  CURATED_PALETTES, DEFAULT_THEME, MONET_PRESETS, MONET_VARIANTS, THEME_CONTRASTS, THEME_MODES,
  type ThemePreferences,
} from '@/lib/theme-presets';

/** 三组选择器：顺序与文案沿用 theme-presets，值类型由 const 数组推断。 */
const VARIANT_OPTIONS = MONET_VARIANTS.map(({ id, label }) => ({ value: id, label }));
const MODE_OPTIONS = THEME_MODES.map(({ id, label }) => ({ value: id, label }));
const CONTRAST_OPTIONS = THEME_CONTRASTS.map(({ id, label }) => ({ value: id, label }));

/** 玻璃胶囊的莫奈配色：面板层、次级容器、主容器各一档。 */
const quietChip = 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]';
const tonalChip = 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]';
const accentChip = 'bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]';

/**
 * 莫奈调色室的内容：预设、自定义种子与三组 GlassTabs。
 *
 * 所有写入都只走 `theme-studio.ts` 的既有代理与 `applyMd3Theme`：预设与重置按钮
 * 不绑点击，选择器不在标签上挂 `data-monet-*`（否则代理会再应用一次主题），
 * 组件只跟随 `md3:theme-change` 与 `astro:page-load` 同步，因此不存在双绑。
 */
export function GlassThemeStudio() {
  // 初始值取常量默认值：SSR 与首帧渲染一致，挂载后再补读本地偏好，避免 hydration 失配。
  const [prefs, setPrefs] = useState<ThemePreferences>(DEFAULT_THEME);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setPrefs(readMd3Theme());
    // 挂载后立刻读一次，之后跟随主题事件与 ClientRouter 的页面加载。
    sync();
    window.addEventListener('md3:theme-change', sync);
    document.addEventListener('astro:page-load', sync);

    // 调色室在原生 <dialog> 里：打开前尺寸为 0，打开后让面板内的玻璃重新测量一次。
    const dialog = panelRef.current?.closest('dialog') ?? null;
    let frame = 0;
    let observer: MutationObserver | undefined;
    if (dialog) {
      observer = new MutationObserver(() => {
        if (!dialog.open) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          frame = 0;
          for (const host of dialog.querySelectorAll('[data-glass-host]')) {
            host.dispatchEvent(new Event('glass-measure'));
          }
        });
      });
      observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    }

    return () => {
      window.removeEventListener('md3:theme-change', sync);
      document.removeEventListener('astro:page-load', sync);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  /** View Transition 的圆心：聚焦控件优先，退回面板中心。 */
  function focusOrigin() {
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.getBoundingClientRect() : undefined;
    const box = focused && (focused.width || focused.height) ? focused : panelRef.current?.getBoundingClientRect();
    return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined;
  }

  function change(next: Partial<ThemePreferences>) {
    const current = readMd3Theme();
    const merged: ThemePreferences = { ...current, ...next };
    // 与既有脚本一致：值没变就不重放主题与转场；curated 命中时 seed/variant 已不参与取色，同样要比。
    if (merged.mode === current.mode && merged.seed === current.seed
      && merged.variant === current.variant && merged.contrast === current.contrast
      && merged.curated === current.curated) return;
    void getThemeBridge()?.apply(merged, merged.mode === current.mode ? undefined : focusOrigin());
  }

  return (
    <div ref={panelRef}>
      <div className="monet-studio-header">
        <span className="monet-studio-icon"><Md3Icon name="palette" /></span>
        <h2 id="monet-studio-title">莫奈调色室</h2>
        <form method="dialog">
          <Md3GlassButton type="submit" size="md" className={`w-10 !px-0 ${quietChip}`} aria-label="关闭调色室">
            <Md3Icon name="close" />
          </Md3GlassButton>
        </form>
      </div>

      {/* 预设交给 theme-studio.ts 的委托代理：这里不绑点击，aria-pressed 与脚本的比较逻辑保持一致。 */}
      <div className="monet-swatches" role="group" aria-label="莫奈种子色">
        {MONET_PRESETS.map(({ label, subtitle, seed, swatch: [a, b, c] }) => (
          <button
            key={seed}
            className="monet-swatch md3-state-layer"
            type="button"
            data-monet-seed={seed}
            aria-pressed={!prefs.curated && prefs.seed.toUpperCase() === seed.toUpperCase()}
          >
            <span className="monet-swatch-disc" aria-hidden="true" style={{ '--swatch-a': a, '--swatch-b': b, '--swatch-c': c } as CSSProperties}>
              <span className="monet-swatch-check"><Md3Icon name="check" size={16} /></span>
            </span>
            <span className="monet-swatch-label">{label}<small>{subtitle}</small></span>
          </button>
        ))}
      </div>

      {/* 候选比对同样交给 theme-studio.ts 的委托代理：只留 data-monet-curated，绝不挂 onClick。 */}
      <fieldset className="monet-setting monet-curated-section">
        <legend>#D97757 候选比对</legend>
        <div className="monet-curated-grid">
          {CURATED_PALETTES.map((preset) => {
            const { id, label, subtitle, swatch: [a, b, c] } = preset;
            // 第 5 套是 TonalSpot 原算法对照，用 in 运算符窄化联合类型后才敢读 fullWidth。
            const fullWidth = 'fullWidth' in preset && preset.fullWidth;
            return (
              <button
                key={id}
                className={`monet-swatch monet-curated-item md3-state-layer${fullWidth ? ' monet-curated-item--full' : ''}`}
                type="button"
                data-monet-curated={id}
                aria-pressed={prefs.curated === id}
              >
                <span className="monet-swatch-disc" aria-hidden="true" style={{ '--swatch-a': a, '--swatch-b': b, '--swatch-c': c } as CSSProperties}>
                  <span className="monet-swatch-check"><Md3Icon name="check" size={16} /></span>
                </span>
                <span className="monet-swatch-label">{label}<small>{subtitle}</small></span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* 取色器保持非受控：value 由脚本在提交后写回，output 跟着当前 seed。 */}
      <label className="monet-custom md3-state-layer">
        <input type="color" defaultValue={prefs.seed} data-monet-custom="" />
        <span>自定义取色</span>
        <output data-monet-hex="" suppressHydrationWarning>{prefs.seed}</output>
      </label>

      <fieldset className="monet-setting">
        <legend>莫奈算法</legend>
        <GlassTabs options={VARIANT_OPTIONS} value={prefs.variant} onValueChange={(variant) => change({ variant, curated: undefined })}
          aria-label="莫奈算法" size="md" highlightClassName={monetTabsHighlightClassName} className={monetTabsClassName} />
      </fieldset>
      <fieldset className="monet-setting">
        <legend>明暗模式</legend>
        <GlassTabs options={MODE_OPTIONS} value={prefs.mode} onValueChange={(mode) => change({ mode })}
          aria-label="明暗模式" size="md" highlightClassName={monetTabsHighlightClassName} className={monetTabsClassName} />
      </fieldset>
      <fieldset className="monet-setting">
        <legend>对比度</legend>
        <GlassTabs options={CONTRAST_OPTIONS} value={prefs.contrast} onValueChange={(contrast) => change({ contrast })}
          aria-label="对比度" size="md" highlightClassName={monetTabsHighlightClassName} className={monetTabsClassName} />
      </fieldset>

      <footer className="flex flex-wrap items-center justify-between gap-2 pt-3">
        <Md3GlassButton type="button" size="md" className={tonalChip} data-monet-reset="">
          重置为陶土北境
        </Md3GlassButton>
        <Md3GlassButton asChild size="md" className={accentChip}>
          <a href="/lab">查看 Token <Md3Icon name="arrow_forward" /></a>
        </Md3GlassButton>
      </footer>
    </div>
  );
}

export default GlassThemeStudio;
