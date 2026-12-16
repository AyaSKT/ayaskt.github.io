import { useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';

export type LabShapeFigure = {
  key: string;
  label: string;
  glyph: string;
};

export type GlassLabShapeSelectorProps = {
  /** 由 ShapePlayground.astro 生成：键、标签与静态轮廓，形状数学不在此重复。 */
  figures: LabShapeFigure[];
};

/** 与 ShapePlayground.astro 的 DEFAULT_SHAPE 一致。 */
const DEFAULT_SHAPE = 'cookie';

/**
 * 有机形状选择轨：横向玻璃胶囊，每个选项的图标就是该形状自身的轮廓。
 *
 * 选中变化只派发 `lab:shape-select`，双 path 形变、读数与播报仍由 shapes.ts 独占，
 * 因此 React 侧只管选中态，不碰展台 DOM。
 */
export function GlassLabShapeSelector({ figures }: GlassLabShapeSelectorProps) {
  const [selected, setSelected] = useState(DEFAULT_SHAPE);

  const options: GlassTabOption<string>[] = figures.map((figure) => ({
    value: figure.key,
    label: figure.label,
    icon: (
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <path d={figure.glyph} fill="currentColor" />
      </svg>
    ),
  }));

  const select = (key: string) => {
    if (key === selected) return;
    setSelected(key);
    const label = figures.find((figure) => figure.key === key)?.label ?? key;
    const root = document.querySelector<HTMLElement>('#shapes');
    root?.dispatchEvent(new CustomEvent('lab:shape-select', { detail: { key, label }, bubbles: true }));
  };

  return (
    <div className="lab-shapes__tabs">
      <GlassTabs
        options={options}
        value={selected}
        onValueChange={select}
        aria-label="有机形状"
        size="md"
        highlightClassName={monetTabsHighlightClassName}
        className={`${monetTabsClassName} !w-max`}
      />
    </div>
  );
}

export default GlassLabShapeSelector;
