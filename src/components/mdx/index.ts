// MDX 组件白名单入口：Phase 2/3 注册可在 .mdx 里直接使用的 Astro 组件时只在此处追加。
import Confetti from './Confetti.astro';
import CourseIndex from './CourseIndex.astro';
import LyricCard from './LyricCard.astro';
import LyricCover from './LyricCover.astro';
import LyricLine from './LyricLine.astro';
import MindMap from './MindMap.astro';
import SongCard from './SongCard.astro';

export const mdxComponents = {
  Confetti,
  CourseIndex,
  LyricCard,
  LyricCover,
  LyricLine,
  MindMap,
  SongCard,
} as const;
