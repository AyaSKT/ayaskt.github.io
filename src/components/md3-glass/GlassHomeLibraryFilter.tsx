import { useEffect, useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';
import { sectionOrder, sidebarSections, type DocSection } from '@/config/site';

const ALL = 'all';

export type GlassHomeLibraryFilterProps = {
  /** 首页实际有内容的分区；缺省时退回全部分区。 */
  sections?: readonly DocSection[];
};

/**
 * 文档库分类筛选：玻璃控件只负责选中态，
 * 卡片仍由 Astro 渲染，按 `data-home-note` 直接切换 `hidden`（首屏不隐藏任何卡片）。
 */
export function GlassHomeLibraryFilter({ sections = sectionOrder }: GlassHomeLibraryFilterProps) {
  const [filter, setFilter] = useState(ALL);
  // 「全部」永远在，其余只渲染有内容的分区。
  const options: GlassTabOption<string>[] = [
    { value: ALL, label: '全部' },
    ...sections.map((id) => ({ value: id, label: sidebarSections[id].label })),
  ];

  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>('[data-home-note]');
    let visible = 0;
    for (const card of cards) {
      card.hidden = filter !== ALL && card.dataset.homeNote !== filter;
      if (!card.hidden) visible++;
    }
    const empty = document.querySelector<HTMLElement>('[data-home-empty]');
    if (empty) empty.hidden = visible > 0;
  }, [filter]);

  return (
    <GlassTabs
      options={options}
      value={filter}
      onValueChange={setFilter}
      aria-label="文档分类"
      size="md"
      highlightClassName={monetTabsHighlightClassName}
      className={`${monetTabsClassName} !w-auto`}
    />
  );
}

export default GlassHomeLibraryFilter;
