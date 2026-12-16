/**
 * 全局唯一播放器的状态层：一个 store 服务所有 SongCard，任何时刻只响一张卡片。
 *
 * - 模块初始化只建闭包，不碰 window / document / Audio，SSR 也能安全导入；
 * - 快照只在内容变化时换新对象，满足 React 19 useSyncExternalStore 的引用稳定性要求；
 * - 每次加载都带 revision 与 AbortController，切歌 / 卸载只让最新一次请求生效。
 */
import { site } from '../../config/site';
import { createNeteaseClient, type AudioLevel, type NeteaseClient } from './netease';

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface PlaybackSource {
  songId?: string;
  audioUrl?: string;
  audioLevel?: AudioLevel;
  title?: string;
  artist?: string;
}

export interface PlayerSnapshot {
  owner: string | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  error: string | null;
}

export interface AudioLike {
  src: string;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  paused: boolean;
  play(): Promise<void>;
  pause(): void;
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
}

export interface PlayerStoreDeps {
  createAudio?: () => AudioLike;
  neteaseClient?: NeteaseClient;
  apiBase?: string;
}

export interface PlayerStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): PlayerSnapshot;
  getServerSnapshot(): PlayerSnapshot;
  play(owner: string, source: PlaybackSource): Promise<void>;
  toggle(owner: string, source: PlaybackSource): Promise<void>;
  pause(owner: string): void;
  seek(owner: string, seconds: number): void;
  setVolume(value: number): void;
  setMuted(value: boolean): void;
  release(owner: string): void;
  stopAll(): void;
}

/** 自动播放被拦截时的固定文案，界面直接展示，不再二次拼装。 */
const NOT_ALLOWED_MESSAGE = '浏览器阻止了播放，请再次点击重试';

const AUDIO_ERROR_MESSAGE = '音频加载失败，请检查网络后重试';

const INITIAL_SNAPSHOT: PlayerSnapshot = Object.freeze({
  owner: null,
  status: 'idle',
  currentTime: 0,
  duration: 0,
  volume: 1,
  muted: false,
  error: null,
});

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNamedError(name: string, error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === name;
}

function describeError(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim() !== '') return message.trim();
  }
  return '音频播放失败，请稍后重试';
}

function isSameSnapshot(a: PlayerSnapshot, b: PlayerSnapshot): boolean {
  return a.owner === b.owner
    && a.status === b.status
    && a.currentTime === b.currentTime
    && a.duration === b.duration
    && a.volume === b.volume
    && a.muted === b.muted
    && a.error === b.error;
}

/** HTMLAudioElement 结构上满足 AudioLike；这里只在调用时才触碰浏览器构造器。 */
function createDefaultAudio(): AudioLike {
  return new Audio();
}

export function createPlayerStore(deps: PlayerStoreDeps = {}): PlayerStore {
  const createAudio = deps.createAudio ?? createDefaultAudio;
  const netease = deps.neteaseClient ?? createNeteaseClient(deps.apiBase ?? site.music.neteaseApiBase);
  const defaultLevel: AudioLevel = site.music.defaultAudioLevel;

  const listeners = new Set<() => void>();
  let snapshot: PlayerSnapshot = INITIAL_SNAPSHOT;
  let audio: AudioLike | undefined;
  let requestRevision = 0;
  let playbackAbort: AbortController | undefined;

  const notify = (): void => {
    for (const listener of listeners) listener();
  };

  const setSnapshot = (patch: Partial<PlayerSnapshot>): void => {
    const next: PlayerSnapshot = { ...snapshot, ...patch };
    if (isSameSnapshot(snapshot, next)) return;
    snapshot = Object.freeze(next);
    notify();
  };

  const syncDuration = (element: AudioLike): void => {
    if (isFiniteNumber(element.duration)) setSnapshot({ duration: element.duration });
  };

  const bindAudioEvents = (element: AudioLike): void => {
    element.addEventListener('timeupdate', () => {
      if (isFiniteNumber(element.currentTime)) setSnapshot({ currentTime: element.currentTime });
    });
    element.addEventListener('loadedmetadata', () => syncDuration(element));
    element.addEventListener('durationchange', () => syncDuration(element));
    element.addEventListener('ended', () => {
      const total = isFiniteNumber(element.duration) && element.duration > 0 ? element.duration : snapshot.duration;
      setSnapshot({ status: 'paused', currentTime: total, duration: total });
    });
    element.addEventListener('play', () => {
      // 切换音轨时旧 audio 的 play/pause 事件不代表 loading 已经结束。
      if (snapshot.owner === null || snapshot.status === 'loading') return;
      setSnapshot({ status: 'playing', error: null });
    });
    element.addEventListener('pause', () => {
      if (snapshot.owner === null || snapshot.status === 'loading') return;
      setSnapshot({ status: 'paused' });
    });
    element.addEventListener('error', () => {
      setSnapshot({ status: 'error', error: AUDIO_ERROR_MESSAGE });
    });
  };

  const ensureAudio = (): AudioLike => {
    if (audio === undefined) {
      audio = createAudio();
      audio.volume = snapshot.volume;
      audio.muted = snapshot.muted;
      bindAudioEvents(audio);
    }
    return audio;
  };

  const failWith = (error: unknown): void => {
    setSnapshot({
      status: 'error',
      error: isNamedError('NotAllowedError', error) ? NOT_ALLOWED_MESSAGE : describeError(error),
    });
  };

  const resolveAudioUrl = (source: PlaybackSource, level: AudioLevel, signal: AbortSignal): Promise<string> => {
    const direct = typeof source.audioUrl === 'string' ? source.audioUrl.trim() : '';
    if (direct !== '') return Promise.resolve(direct);

    const songId = typeof source.songId === 'string' ? source.songId.trim() : '';
    if (songId === '') return Promise.reject(new Error('缺少歌曲 ID 或音频地址'));
    return netease.getAudioUrl(songId, level, signal);
  };

  /** 停掉一切在途请求与声音；release / stopAll 只在各自条件满足后调用。 */
  const halt = (): void => {
    requestRevision += 1;
    playbackAbort?.abort();
    playbackAbort = undefined;
    if (audio !== undefined) {
      audio.pause();
      audio.src = '';
    }
  };

  const play = async (owner: string, source: PlaybackSource): Promise<void> => {
    const element = ensureAudio();

    // 暂停后继续：地址与进度都还在，重新解析地址只会多一次请求并丢掉位置。
    if (snapshot.owner === owner && snapshot.status === 'paused' && element.src !== '') {
      requestRevision += 1;
      const resumeRevision = requestRevision;
      setSnapshot({ status: 'loading', error: null });
      try {
        await element.play();
      } catch (error) {
        if (resumeRevision === requestRevision) failWith(error);
        return;
      }
      if (resumeRevision === requestRevision && snapshot.owner === owner) setSnapshot({ status: 'playing' });
      return;
    }

    requestRevision += 1;
    const revision = requestRevision;
    playbackAbort?.abort();
    const controller = new AbortController();
    playbackAbort = controller;

    element.pause();
    setSnapshot({ owner, status: 'loading', currentTime: 0, duration: 0, error: null });

    let url: string;
    try {
      url = await resolveAudioUrl(source, source.audioLevel ?? defaultLevel, controller.signal);
    } catch (error) {
      // 已被新请求 / stopAll / release 取代：静默退出，不覆盖最新状态。
      if (revision !== requestRevision || snapshot.owner !== owner) return;
      playbackAbort = undefined;
      failWith(error);
      return;
    }

    if (revision !== requestRevision || snapshot.owner !== owner) return;

    element.src = url;
    try {
      await element.play();
    } catch (error) {
      if (revision !== requestRevision || snapshot.owner !== owner) return;
      failWith(error);
      return;
    }

    if (revision === requestRevision && snapshot.owner === owner) {
      playbackAbort = undefined;
      setSnapshot({ status: 'playing' });
    }
  };

  const pause = (owner: string): void => {
    if (snapshot.owner !== owner) return;

    requestRevision += 1;
    playbackAbort?.abort();
    playbackAbort = undefined;
    if (audio !== undefined) audio.pause();
    setSnapshot({ status: 'paused' });
  };

  const toggle = async (owner: string, source: PlaybackSource): Promise<void> => {
    if (snapshot.owner === owner && snapshot.status === 'playing') {
      pause(owner);
      return;
    }
    await play(owner, source);
  };

  const seek = (owner: string, seconds: number): void => {
    if (snapshot.owner !== owner || !isFiniteNumber(seconds)) return;

    const limit = snapshot.duration > 0 ? snapshot.duration : 0;
    const next = clamp(seconds, 0, limit);
    if (audio !== undefined) audio.currentTime = next;
    // 立刻写进快照，UI 不必等 timeupdate。
    setSnapshot({ currentTime: next });
  };

  const setVolume = (value: number): void => {
    if (!isFiniteNumber(value)) return;

    const next = clamp(value, 0, 1);
    if (audio !== undefined) audio.volume = next;
    setSnapshot({ volume: next });
  };

  const setMuted = (value: boolean): void => {
    if (audio !== undefined) audio.muted = value;
    setSnapshot({ muted: value });
  };

  const release = (owner: string): void => {
    // 卡片卸载时可能是别的 owner 在播，这里必须零副作用。
    if (snapshot.owner !== owner) return;

    halt();
    setSnapshot({ owner: null, status: 'idle', currentTime: 0, duration: 0, error: null });
  };

  const stopAll = (): void => {
    halt();
    setSnapshot({ owner: null, status: 'idle', currentTime: 0, duration: 0, error: null });
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    subscribe,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => INITIAL_SNAPSHOT,
    play,
    toggle,
    pause,
    seek,
    setVolume,
    setMuted,
    release,
    stopAll,
  };
}

/** 全站共用的单例；创建过程不访问任何浏览器 API。 */
export const playerStore: PlayerStore = createPlayerStore();

/** 同一个 store 只挂一次，客户端路由切换与页面离开都会停掉播放。 */
const lifecycleBound = new WeakSet<PlayerStore>();

export function bindPlayerLifecycle(store: PlayerStore): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (lifecycleBound.has(store)) return;
  lifecycleBound.add(store);

  const stop = () => store.stopAll();
  document.addEventListener('astro:before-swap', stop);
  window.addEventListener('pagehide', stop);
}
