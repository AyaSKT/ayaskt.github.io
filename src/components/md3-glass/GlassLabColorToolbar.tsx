import { useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';

export type ColorFilter = 'all' | 'brand' | 'surface' | 'outline-fixed';
export type ColorCopyMode = 'css' | 'hex';

/** 四个分组的项数：由 ColorInspector 统计后传入，组件内不重复统计。 */
export type ColorFilterCounts = Record<ColorFilter, number>;

export type GlassLabColorToolbarProps = {
  counts: ColorFilterCounts;
};

/** 与 section 上的静态默认值（data-lab-colors-filter="all" / data-lab-colors-copy="css"）一致。 */
const DEFAULT_FILTER: ColorFilter = 'all';
const DEFAULT_COPY: ColorCopyMode = 'css';

const COPY_OPTIONS: GlassTabOption<ColorCopyMode>[] = [
  { value: 'css', label: '复制 CSS 变量' },
  { value: 'hex', label: '复制 Hex' },
];

/**
 * 色彩检视器的工具栏：分组筛选与复制模式两组玻璃 tabs。
 *
 * 组件只负责选中态与事件：过滤、复制与状态文案仍由 `colors.ts` 写在
 * `#colors` 的 dataset 上，这里只广播 `lab:colors-change`。
 */
export function GlassLabColorToolbar({ counts }: GlassLabColorToolbarProps) {
  const [filter, setFilter] = useState<ColorFilter>(DEFAULT_FILTER);
  const [copy, setCopy] = useState<ColorCopyMode>(DEFAULT_COPY);

  const filterOptions: GlassTabOption<ColorFilter>[] = [
    { value: 'all', label: `全部 ${counts.all}`, 'aria-label': `全部色彩，共 ${counts.all} 项` },
    { value: 'brand', label: 'Brand', 'aria-label': `品牌色 Brand，共 ${counts.brand} 项` },
    { value: 'surface', label: 'Surface', 'aria-label': `表面层级 Surface，共 ${counts.surface} 项` },
    {
      value: 'outline-fixed',
      label: 'Outline & Fixed',
      'aria-label': `描边与固定色 Outline & Fixed，共 ${counts['outline-fixed']} 项`,
    },
  ];

  const emit = (nextFilter: ColorFilter, nextCopy: ColorCopyMode) => {
    document.querySelector('#colors')?.dispatchEvent(new CustomEvent('lab:colors-change', {
      detail: { filter: nextFilter, copy: nextCopy },
      bubbles: true,
    }));
  };

  const changeFilter = (next: ColorFilter) => {
    setFilter(next);
    emit(next, copy);
  };

  const changeCopy = (next: ColorCopyMode) => {
    setCopy(next);
    emit(filter, next);
  };

  return (
    <div className="lab-colors__fields">
      <div className="lab-colors__field">
        <span className="lab-colors__field-label" aria-hidden="true">分组</span>
        <GlassTabs
          options={filterOptions}
          value={filter}
          onValueChange={changeFilter}
          aria-label="按色彩分组筛选"
          size="md"
          highlightClassName={monetTabsHighlightClassName}
          className={`${monetTabsClassName} !w-auto`}
        />
      </div>
      <div className="lab-colors__field">
        <span className="lab-colors__field-label" aria-hidden="true">复制模式</span>
        <GlassTabs
          options={COPY_OPTIONS}
          value={copy}
          onValueChange={changeCopy}
          aria-label="选择复制内容"
          size="md"
          highlightClassName={monetTabsHighlightClassName}
          className={`${monetTabsClassName} !w-auto`}
        />
      </div>
    </div>
  );
}

export default GlassLabColorToolbar;
