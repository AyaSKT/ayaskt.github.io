import type { LabMount } from './types';

const RACE_FRAMES: Keyframe[] = [
  { transform: 'translateX(0%)', offset: 0 },
  { transform: 'translateX(100%)', offset: 1 },
];

const PINGPONG_FRAMES: Keyframe[] = [
  { transform: 'translateX(0%)', offset: 0 },
  { transform: 'translateX(100%)', offset: 0.5 },
  { transform: 'translateX(0%)', offset: 1 },
];

const SLOW_RATE = 0.35;

type RaceMode = 'race' | 'pingpong';

interface RaceCommandDetail {
  command?: 'start' | 'reset' | 'mode' | 'speed';
  mode?: RaceMode;
  speed?: number;
}

interface RaceTrack {
  marker: HTMLElement;
  phase: HTMLElement;
  progress: HTMLElement;
  /** 单程时长（毫秒），取自 motion.css 的 duration token。 */
  duration: number;
  /** motion.css 中的曲线 token 名。 */
  curve: string;
}

interface RunEntry {
  track: RaceTrack;
  animation: Animation;
  /** 轨道内部行程宽度（100% 减两端留白）。 */
  travel: number;
}

/**
 * 弹簧竞速：五轨共享 startTime，往返、慢动作与复位。
 * 控制条归 GlassLabRaceToolbar（React），这里只消费它派发的 lab:race-command。
 */
export const mountSpringRace: LabMount = (root, signal) => {
  const trackNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-race-track]'));
  if (trackNodes.length === 0) return;

  const status = root.querySelector<HTMLElement>('[data-race-status]');
  const modeReadout = root.querySelector<HTMLElement>('[data-race-mode-readout]');
  const note = root.querySelector<HTMLElement>('[data-race-note]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const readToken = (token: string): string => getComputedStyle(root).getPropertyValue(token).replace(/\s+/g, ' ').trim();

  const tracks: RaceTrack[] = [];
  for (const node of trackNodes) {
    const marker = node.querySelector<HTMLElement>('[data-race-marker]');
    const phase = node.querySelector<HTMLElement>('[data-race-phase]');
    const progress = node.querySelector<HTMLElement>('[data-race-progress]');
    const durationOutput = node.querySelector<HTMLElement>('[data-race-duration-value]');
    const curve = node.dataset.raceCurve;
    const durationToken = node.dataset.raceDurationToken;
    if (!marker || !phase || !progress || !curve || !durationToken) continue;
    const resolved = Number.parseFloat(readToken(durationToken));
    const fallback = Number(node.dataset.raceFallback ?? 476);
    const duration = Number.isFinite(resolved) && resolved > 0 ? resolved : fallback;
    if (durationOutput) durationOutput.textContent = `${Math.round(duration)} ms`;
    tracks.push({ marker, phase, progress, duration, curve });
  }
  if (tracks.length === 0) return;

  let mode: RaceMode = 'race';
  let slow = false;
  let run: RunEntry[] = [];
  let frameHandle = 0;
  let started = false;

  const announce = (message: string): void => {
    if (status) status.textContent = message;
  };

  /** 读滑块的实际位移，换算成含过冲的行程百分比。 */
  const readOffset = (marker: HTMLElement, travel: number): number => {
    if (travel <= 0) return 0;
    const transform = getComputedStyle(marker).transform;
    if (transform === '' || transform === 'none') return 0;
    try {
      return (new DOMMatrixReadOnly(transform).m41 / travel) * 100;
    } catch {
      return 0;
    }
  };

  const createAnimation = (marker: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions): Animation => {
    try {
      return marker.animate(frames, options);
    } catch {
      return marker.animate(frames, { ...options, easing: 'linear' });
    }
  };

  const applyStatic = (): void => {
    root.removeAttribute('data-race-running');
    for (const track of tracks) {
      track.marker.style.transform = 'translateX(100%)';
      track.phase.textContent = '静态终态';
      track.progress.textContent = '100%';
    }
  };

  const cancelRun = (): void => {
    if (frameHandle !== 0) {
      cancelAnimationFrame(frameHandle);
      frameHandle = 0;
    }
    for (const entry of run) entry.animation.cancel();
    run = [];
    root.removeAttribute('data-race-running');
    for (const track of tracks) {
      track.marker.style.removeProperty('transform');
      track.phase.textContent = '待机';
      track.progress.textContent = '0%';
    }
  };

  const finishRun = (): void => {
    root.removeAttribute('data-race-running');
    announce(`全部抵达终点：${tracks.length} 条轨道完成${mode === 'pingpong' ? '往返' : '单程'}。`);
  };

  /** 只在文本变化时写入，避免每帧重复触发重排。 */
  const write = (node: HTMLElement, text: string): void => {
    if (node.textContent !== text) node.textContent = text;
  };

  interface FrameSample {
    entry: RunEntry;
    offset: number;
    state: AnimationPlayState;
    local: number;
  }

  const tick = (): void => {
    frameHandle = 0;
    let running = false;
    const samples: FrameSample[] = [];
    for (const entry of run) {
      const state = entry.animation.playState;
      if (state === 'running') running = true;
      samples.push({
        entry,
        offset: readOffset(entry.track.marker, entry.travel),
        state,
        local: Number(entry.animation.currentTime ?? 0),
      });
    }
    for (const sample of samples) {
      const { track } = sample.entry;
      write(track.progress, `${Math.round(sample.offset)}%`);
      if (sample.state === 'finished') write(track.phase, '抵达');
      else if (sample.local < 24) write(track.phase, '起跑');
      else if (mode === 'pingpong' && sample.local > track.duration) write(track.phase, '回程');
      else write(track.phase, '去程');
    }
    if (running) frameHandle = requestAnimationFrame(tick);
    else finishRun();
  };

  const startRun = (): void => {
    started = true;
    cancelRun();
    if (reduce.matches) {
      applyStatic();
      announce('已启用减少动态效果：轨道直接停在终点，曲线数值以静态文本展示。');
      return;
    }
    const frames = mode === 'pingpong' ? PINGPONG_FRAMES : RACE_FRAMES;
    const origin: CSSNumberish = document.timeline.currentTime ?? performance.now();
    const entries: RunEntry[] = [];
    for (const track of tracks) {
      const easing = readToken(track.curve) || 'linear';
      const options: KeyframeAnimationOptions = {
        duration: mode === 'pingpong' ? track.duration * 2 : track.duration,
        easing,
        fill: 'forwards',
      };
      const animation = createAnimation(track.marker, frames, options);
      animation.startTime = origin;
      entries.push({ track, animation, travel: track.marker.getBoundingClientRect().width });
      track.phase.textContent = '起跑';
      track.progress.textContent = '0%';
    }
    run = entries;
    if (slow) for (const entry of run) entry.animation.updatePlaybackRate(SLOW_RATE);
    root.setAttribute('data-race-running', '');
    frameHandle = requestAnimationFrame(tick);
    announce(
      mode === 'pingpong'
        ? `往返模式开跑：五轨共享 startTime${slow ? '，慢动作 0.35×' : ''}，去程与回程各占一个曲线时长。`
        : `同起点竞速开始：五轨共享 startTime${slow ? '，慢动作 0.35×' : ''}。`,
    );
  };

  /** 模式切换：读数与轨道文案同步，减少动态效果下保持静态终态。 */
  const setMode = (next: RaceMode | undefined): void => {
    if (next !== 'race' && next !== 'pingpong') return;
    started = true;
    mode = next;
    if (modeReadout) modeReadout.textContent = mode === 'pingpong' ? '往返模式（去程 + 回程）' : '同起点竞速（单程）';
    if (reduce.matches) {
      applyStatic();
      announce('往返切换依赖动画，减少动态效果下轨道保持在终点。');
      return;
    }
    startRun();
  };

  /** 播放速度：动态效果可用时只改播放速率，不重启动画。 */
  const setSpeed = (next: number | undefined): void => {
    started = true;
    if (reduce.matches) {
      announce('已启用减少动态效果：速度切换已忽略，动画不播放。');
      return;
    }
    slow = next === SLOW_RATE;
    for (const entry of run) entry.animation.updatePlaybackRate(slow ? SLOW_RATE : 1);
    announce(slow ? '慢动作 0.35×：五条动画的播放速率实时降为三成半。' : '已恢复 1× 常速。');
  };

  const resetRun = (): void => {
    started = true;
    cancelRun();
    announce('已复位：五条滑块回到起点。');
  };

  const syncReduced = (announceChange: boolean): void => {
    const reduced = reduce.matches;
    root.toggleAttribute('data-race-reduced', reduced);
    if (note) note.toggleAttribute('hidden', !reduced);
    if (reduced) {
      slow = false;
      cancelRun();
      applyStatic();
      if (announceChange) announce('已启用减少动态效果：动画不播放，滑块直接停在终点。');
      return;
    }
    cancelRun();
    if (announceChange) announce('减少动态效果已关闭，可重新起跑。');
  };

  /* 控制条的命令入口：校验 command 后再落到既有行为上。 */
  root.addEventListener('lab:race-command', (event) => {
    const detail = (event as CustomEvent<RaceCommandDetail>).detail;
    if (!detail) return;
    switch (detail.command) {
      case 'start':
        startRun();
        break;
      case 'reset':
        resetRun();
        break;
      case 'mode':
        setMode(detail.mode);
        break;
      case 'speed':
        setSpeed(detail.speed);
        break;
      default:
        break;
    }
  }, { signal });

  let observer: IntersectionObserver | null = null;
  const rail = root.querySelector<HTMLElement>('[data-race-tracks]');
  if (rail && typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || started) continue;
        observer?.disconnect();
        startRun();
      }
    }, { threshold: 0.35 });
    observer.observe(rail);
  }

  syncReduced(false);

  signal.addEventListener('abort', () => {
    if (frameHandle !== 0) cancelAnimationFrame(frameHandle);
    frameHandle = 0;
    for (const entry of run) entry.animation.cancel();
    run = [];
    observer?.disconnect();
    observer = null;
    root.removeAttribute('data-race-running');
    for (const track of tracks) {
      track.marker.style.removeProperty('transform');
      track.progress.textContent = '0%';
    }
  }, { once: true });

  reduce.addEventListener('change', () => syncReduced(true), { signal });
};
