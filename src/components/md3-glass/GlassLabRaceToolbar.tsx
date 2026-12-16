import { useState } from 'react';

import { GlassTabs, type GlassTabOption } from '@/components/liquid-glass/glass-tabs';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { monetTabsClassName, monetTabsHighlightClassName } from '@/components/md3-glass/tabsTheme';

type RaceMode = 'race' | 'pingpong';
type SpeedOption = '1' | '0.35';

interface RaceCommandDetail {
  command: 'start' | 'reset' | 'mode' | 'speed';
  mode?: RaceMode;
  speed?: number;
}

const MODE_OPTIONS: GlassTabOption<RaceMode>[] = [
  { value: 'race', label: '单程' },
  { value: 'pingpong', label: '往返' },
];

const SPEED_OPTIONS: GlassTabOption<SpeedOption>[] = [
  { value: '1', label: '1×' },
  { value: '0.35', label: '0.35×' },
];

/** 零描边胶囊：实心主色起跑，面板色复位。 */
const startFill = 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]';
const resetFill = 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]';

/**
 * 竞速控制栏：起跑与复位是玻璃按钮，行程模式与播放速度是两组玻璃胶囊。
 *
 * 每次交互都只把 `lab:race-command` 派发到 `#motion`，WAAPI 播放、共享 startTime、
 * 过冲读数与减少动态效果降级全部留在 race.ts。
 */
export function GlassLabRaceToolbar() {
  const [mode, setMode] = useState<RaceMode>('race');
  const [speed, setSpeed] = useState<SpeedOption>('1');

  const send = (detail: RaceCommandDetail) => {
    const root = document.querySelector<HTMLElement>('#motion');
    root?.dispatchEvent(new CustomEvent<RaceCommandDetail>('lab:race-command', { detail, bubbles: true }));
  };

  const changeMode = (next: RaceMode) => {
    setMode(next);
    send({ command: 'mode', mode: next });
  };

  const changeSpeed = (next: SpeedOption) => {
    setSpeed(next);
    send({ command: 'speed', speed: next === '0.35' ? 0.35 : 1 });
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Md3GlassButton
        size="md"
        className={startFill}
        onClick={() => send({ command: 'start' })}
      >
        重新起跑
      </Md3GlassButton>
      <GlassTabs
        options={MODE_OPTIONS}
        value={mode}
        onValueChange={changeMode}
        aria-label="行程模式"
        size="md"
        highlightClassName={monetTabsHighlightClassName}
        className={`${monetTabsClassName} !w-auto`}
      />
      <GlassTabs
        options={SPEED_OPTIONS}
        value={speed}
        onValueChange={changeSpeed}
        aria-label="播放速度"
        size="md"
        highlightClassName={monetTabsHighlightClassName}
        className={`${monetTabsClassName} !w-auto`}
      />
      <Md3GlassButton
        size="md"
        className={resetFill}
        onClick={() => send({ command: 'reset' })}
      >
        复位起点
      </Md3GlassButton>
    </div>
  );
}

export default GlassLabRaceToolbar;
