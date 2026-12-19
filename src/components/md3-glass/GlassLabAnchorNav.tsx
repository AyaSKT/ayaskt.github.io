import { useEffect, useRef, useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';
import type { IconName } from '@/lib/icons';

type StationId = 'colors' | 'type' | 'shapes' | 'motion' | 'gallery';

type Station = { value: StationId; label: string; icon: IconName };

const STATIONS: readonly Station[] = [
  { value: 'colors', label: '莫奈色板', icon: 'palette' },
  { value: 'type', label: 'Noto 排版', icon: 'article' },
  { value: 'shapes', label: '有机形变', icon: 'sparkles' },
  { value: 'motion', label: '弹簧竞速', icon: 'tune' },
  { value: 'gallery', label: '组件画廊', icon: 'science' },
];

const FIRST_STATION: StationId = 'colors';

const OPTIONS: GlassTabOption<StationId>[] = STATIONS.map(({ value, label, icon }) => ({
  value,
  label,
  icon: <Md3Icon name={icon} />,
}));

/** 平滑滚动期间玻璃透镜还在飞：这段时间内不回写激活项，避免交叉点把高亮拽走。 */
const LOCK_MS = 750;
/** 落点再多留一点呼吸，展台标题不会贴住吸顶外壳。 */
const BREATHING = 20;

/**
 * 把展台转到吸顶导航下方：顶栏高度读 `--layout-topbar-height` 的计算值，
 * 再加上外壳自身的吸顶间距与高度，不写死任何像素。
 */
function scrollToStation(id: StationId, shell: HTMLElement | null): void {
  const section = document.getElementById(id);
  if (!section) return;
  const rootStyle = getComputedStyle(document.documentElement);
  const topbar = Number.parseFloat(rootStyle.getPropertyValue('--layout-topbar-height')) || 0;
  const shellStyle = shell ? getComputedStyle(shell) : null;
  // 移动端外壳不粘顶（position: static）：这时用顶栏高度兜底，避免重复叠加。
  let sticky = 0;
  if (shellStyle && (shellStyle.position === 'sticky' || shellStyle.position === 'fixed')) {
    sticky = Number.parseFloat(shellStyle.top) || 0;
  }
  const offset = (sticky > 0 ? sticky : topbar) + (shell?.offsetHeight ?? 0) + BREATHING;
  const top = window.scrollY + section.getBoundingClientRect().top - offset;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
}

/**
 * 吸顶展台导航：横向玻璃 tabs + IntersectionObserver 反向同步。
 *
 * 点选或拖拽选中后锁定 750ms 再交给观察器，滚动落点避让顶栏与外壳自身高度。
 * 根元素是滚动层（`astro-island` 为 display: contents），透镜画布的溢出空间由 base.css 撑开。
 */
export function GlassLabAnchorNav() {
  const [active, setActive] = useState<StationId>(FIRST_STATION);
  const lockUntilRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const change = (next: StationId) => {
    setActive(next);
    lockUntilRef.current = performance.now() + LOCK_MS;
    // 外壳（nav.lab-anchors）在 astro-island 之外：用 closest 取，parentElement 只会拿到岛包装。
    scrollToStation(next, scrollRef.current?.closest<HTMLElement>('nav.lab-anchors') ?? null);
  };

  useEffect(() => {
    const sections = STATIONS
      .map(({ value }) => document.getElementById(value))
      .filter((section): section is HTMLElement => section !== null);
    if (sections.length === 0) return;

    // 只有落在视口中段窄带里的展台才算当前展台；锁定期间交还点击结果。
    const seen = new Set<string>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target.id);
        else seen.delete(entry.target.id);
      }
      if (performance.now() < lockUntilRef.current) return;
      const next = STATIONS.find(({ value }) => seen.has(value));
      if (next) setActive(next.value);
    }, { rootMargin: '-22% 0px -62% 0px' });

    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lab-anchors__scroll" ref={scrollRef}>
      <GlassTabs
        options={OPTIONS}
        value={active}
        onValueChange={change}
        aria-label="设计系统展台"
        size="md"
        highlightClassName={monetTabsHighlightClassName}
        className={`${monetTabsClassName} !w-auto`}
      />
    </div>
  );
}

export default GlassLabAnchorNav;
