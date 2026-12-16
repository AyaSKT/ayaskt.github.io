import { useEffect, useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';
import { getThemeBridge } from '@/lib/theme-bridge';
import { readMd3Theme } from '@/lib/theme-prefs';
import { DEFAULT_THEME, MONET_VARIANTS, type ThemePreferences } from '@/lib/theme-presets';

type Variant = ThemePreferences['variant'];

const options: GlassTabOption<Variant>[] = MONET_VARIANTS.map(({ id, label }) => ({ value: id, label }));
// 数据属性走 spread：`@ui-sdk` 的 Button 不声明 data-*。
const studioTrigger = { 'data-md3-studio-trigger': '' };

/**
 * 莫奈算法切换 + 「打开调色盘」：
 * 变体交给 theme-engine（与 ThemeStudio 同一份偏好），并订阅 `md3:theme-change` 与 `astro:page-load` 保持同步；
 * 种子色仍由 `<MonetSwatches compact />` 负责（走既有的 `data-monet-seed` 代理）。
 */
export function GlassHomeMonetVariants() {
  // 初始值取常量默认值：SSR 与首帧渲染一致，挂载后再补读本地偏好，避免 hydration 失配。
  const [variant, setVariant] = useState<Variant>(DEFAULT_THEME.variant);

  useEffect(() => {
    const sync = () => setVariant(readMd3Theme().variant);
    // 挂载后立刻读一次，之后跟随主题事件与 ClientRouter 的页面加载。
    sync();
    window.addEventListener('md3:theme-change', sync);
    document.addEventListener('astro:page-load', sync);
    return () => {
      window.removeEventListener('md3:theme-change', sync);
      document.removeEventListener('astro:page-load', sync);
    };
  }, []);

  const change = (next: Variant) => {
    setVariant(next);
    void getThemeBridge()?.apply({ ...readMd3Theme(), variant: next, curated: undefined });
  };

  return (
    <div className="home-monet-variants items-center gap-2">
      <GlassTabs
        options={options}
        value={variant}
        onValueChange={change}
        aria-label="莫奈算法"
        size="md"
        highlightClassName={monetTabsHighlightClassName}
        className={`${monetTabsClassName} !w-auto`}
      />
      <Md3GlassButton
        {...studioTrigger}
        size="md"
        className="bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      >
        <Md3Icon name="palette" />打开调色盘
      </Md3GlassButton>
    </div>
  );
}

export default GlassHomeMonetVariants;
