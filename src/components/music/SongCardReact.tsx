/**
 * 歌曲卡播放岛：一个全局 store + 每张卡片自己的 owner。
 *
 * - 入参全部可 JSON 序列化：曲名与专辑名由 SongCard.astro 预先格式化，岛上只负责排版；
 * - 首帧走 getServerSnapshot，水合前后 DOM 完全一致，不存在 SSR 与客户端状态打架的问题；
 * - 封面与歌词都是「锦上添花」：任何一步失败只静默降级，绝不阻塞音频播放。
 */
import {
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ChangeEvent,
} from 'react';

import { site } from '@/config/site';
import type { TitleStyle } from '@/lib/lyrics';
import { findActiveLyric, mergeTimedLyrics, parseTimedLyrics, type LyricEntry } from './lrc';
import { createNeteaseClient, type AudioLevel } from './netease';
import {
  bindPlayerLifecycle,
  playerStore,
  type PlaybackSource,
  type PlaybackStatus,
} from './player-store';

/** 岛的全部入参；title 已是格式化结果，titleStyle 只用来选排版（例如斜体）。 */
export interface SongCardReactProps {
  title: string;
  titleStyle?: TitleStyle;
  artist?: string;
  album?: string;
  coverUrl?: string;
  coverAlt?: string;
  coverPosition?: string;
  neteaseUrl?: string;
  songId?: string;
  audioUrl?: string;
  audioLevel?: AudioLevel;
  lyricPreview?: string;
  translationPreview?: string;
  lyrics?: string;
  translatedLyrics?: string;
}

/** useId 的原始值带分隔符，清洗后再加前缀：同页重复同一首歌也不会共用 owner。 */
export function songOwnerFromId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9]/g, '');
  return `song-${cleaned === '' ? 'card' : cleaned}`;
}

/** 秒 → mm:ss；时长未知时给 00:00，界面永远不会出现 NaN。等宽补零，时间行不会左右跳。 */
export function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const total = Math.floor(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** 比例转百分比交给 CSS 变量，非法值一律落 0%。 */
function percentOf(value: number, total: number): string {
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) return '0%';
  const ratio = Math.min(Math.max(value / total, 0), 1);
  return `${(ratio * 100).toFixed(2)}%`;
}

/** 预览行字号的三档密度：句子越长缩得越多，两行预览不会被挤破。 */
type LyricDensity = '' | 'is-original-balanced' | 'is-original-dense' | 'is-original-compact';

function lyricDensity(text: string): LyricDensity {
  const length = [...text.replace(/\s+/gu, '')].length;
  if (length <= 16) return '';
  if (length <= 28) return 'is-original-balanced';
  if (length <= 42) return 'is-original-dense';
  return 'is-original-compact';
}

/** 图标只是形状，语义全部由按钮的 aria-label 承担。 */
function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 5v14l11-7z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7 5h4v14H7zm6 0h4v14h-4z" fill="currentColor" />
    </svg>
  );
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
      {muted ? (
        <path d="M15.5 9.5 19 13m0-3.5L15.5 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M15.5 8.7a4 4 0 0 1 0 6.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
}

/** 没有封面时的音符占位：只用 currentColor，跟着卡片前景一起明暗。 */
function NoteGlyph() {
  return (
    <svg className="md3-song-card__placeholder" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M9 17.4V6.6l8-1.9v10.7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="6.6" cy="17.6" rx="2.4" ry="2" fill="currentColor" />
      <ellipse cx="14.6" cy="15.6" rx="2.4" ry="2" fill="currentColor" />
    </svg>
  );
}

export function SongCardReact({
  title,
  titleStyle,
  artist,
  album,
  coverUrl,
  coverAlt,
  coverPosition,
  neteaseUrl,
  songId,
  audioUrl,
  audioLevel,
  lyricPreview,
  translationPreview,
  lyrics,
  translatedLyrics,
}: SongCardReactProps) {
  const owner = songOwnerFromId(useId());
  const snapshot = useSyncExternalStore(
    playerStore.subscribe,
    playerStore.getSnapshot,
    playerStore.getServerSnapshot,
  );

  // 别的卡片在播时，本卡一律读作 idle，避免多张卡同时高亮进度。
  const isOwner = snapshot.owner === owner;
  const status: PlaybackStatus = isOwner ? snapshot.status : 'idle';
  const currentTime = isOwner ? snapshot.currentTime : 0;
  const duration = isOwner ? snapshot.duration : 0;
  const canPlay = Boolean(audioUrl || songId);

  const [remoteCover, setRemoteCover] = useState<string | undefined>(undefined);
  // 封面请求落定（成功或失败）后就不再扫微光，空框比一直闪的框安静。
  const [coverSettled, setCoverSettled] = useState(false);
  const [remoteLyrics, setRemoteLyrics] = useState<{ original: string; translated?: string } | undefined>(
    undefined,
  );
  // 进度条拖动期间用本地值，松手后交还给 store，避免 timeupdate 把滑块拽回去。
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  // 页面级生命周期只需绑一次；store 内部有 WeakSet 去重，这里按挂载语义调用即可。
  useEffect(() => {
    bindPlayerLifecycle(playerStore);
  }, []);

  useEffect(() => () => playerStore.release(owner), [owner]);

  // 封面：有 songId 且没给显式封面时才请求，失败只少了张图。
  useEffect(() => {
    if (!songId || coverUrl) return;
    const controller = new AbortController();
    createNeteaseClient(site.music.neteaseApiBase)
      .getTrack(songId, controller.signal)
      .then((track) => {
        if (track.coverUrl) setRemoteCover(track.coverUrl);
      })
      .catch(() => {
        // 静默降级：封面请求与音频加载互不影响。
      })
      .finally(() => {
        // 已卸载的卡不必再改状态，避免卸载后还排一次渲染。
        if (!controller.signal.aborted) setCoverSettled(true);
      });
    return () => controller.abort();
  }, [songId, coverUrl]);

  const staticLyrics = lyrics?.trim() ?? '';

  // 歌词：与封面各自独立请求，任何失败都不进入播放链路。
  useEffect(() => {
    if (!songId || staticLyrics !== '') return;
    const controller = new AbortController();
    createNeteaseClient(site.music.neteaseApiBase)
      .getLyrics(songId, controller.signal)
      .then((payload) => setRemoteLyrics(payload))
      .catch(() => {
        // 静默降级：没有歌词就只显示静态预览或干脆不显示。
      });
    return () => controller.abort();
  }, [songId, staticLyrics]);

  const entries = useMemo<LyricEntry[]>(() => {
    // 静态歌词优先；只有没写静态歌词时才用接口结果。
    const originalText = staticLyrics !== '' ? staticLyrics : (remoteLyrics?.original ?? '');
    if (originalText === '') return [];

    const original = parseTimedLyrics(originalText);
    if (original.length === 0) return original;

    const translatedText = staticLyrics !== ''
      ? (translatedLyrics?.trim() ?? '')
      : (remoteLyrics?.translated ?? '');
    return translatedText === '' ? original : mergeTimedLyrics(original, parseTimedLyrics(translatedText));
  }, [staticLyrics, translatedLyrics, remoteLyrics]);

  const activeIndex = useMemo(() => {
    const playable = status === 'playing' || status === 'paused';
    if (!isOwner || !playable || entries.length === 0) return -1;
    return findActiveLyric(entries, currentTime);
  }, [entries, isOwner, status, currentTime]);

  const source = useMemo<PlaybackSource>(
    () => ({ songId, audioUrl, audioLevel, title, artist }),
    [songId, audioUrl, audioLevel, title, artist],
  );

  const onToggle = () => {
    if (!canPlay) return;
    void playerStore.toggle(owner, source);
  };

  const onRetry = () => {
    if (!canPlay) return;
    void playerStore.play(owner, source);
  };

  const onProgressChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.currentTarget.value);
    if (!Number.isFinite(next)) return;
    setScrubTime(next);
    playerStore.seek(owner, next);
  };

  const onVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.currentTarget.value);
    if (Number.isFinite(next)) playerStore.setVolume(next);
  };

  const cover = coverUrl ?? remoteCover;
  const coverStyle = coverPosition ? { objectPosition: coverPosition } : undefined;
  // 封面只有 songId 一条来路时才可能迟到，等它的时候给一层微光而不是空框。
  const coverPending = Boolean(songId) && !cover && !coverSettled;
  const sliderTime = duration > 0 ? Math.min(scrubTime ?? currentTime, duration) : 0;
  const progressStyle = { '--song-progress': percentOf(sliderTime, duration) } as CSSProperties;
  const volumeStyle = { '--song-progress': percentOf(snapshot.volume, 1) } as CSSProperties;
  const hintId = `${owner}-hint`;
  const isPlaying = status === 'playing';
  // 状态栏只承载 loading / error 这类会变化的阶段性信息，timeupdate 永远改不到它。
  const statusMessage = status === 'loading'
    ? '正在加载音频…'
    : status === 'error'
      ? (snapshot.error?.trim() || '音频加载失败')
      : '';
  const retryable = status === 'error';

  // 歌词预览只有两行：未开播读静态预览，开播后跟着高亮行走。
  const activeEntry = activeIndex >= 0 ? entries[activeIndex] : undefined;
  const showActive = isOwner
    && (status === 'playing' || status === 'paused')
    && activeEntry !== undefined;
  const previewOriginal = showActive && activeEntry ? activeEntry.text : (lyricPreview ?? '');
  const previewTranslation = showActive && activeEntry
    ? (activeEntry.translation ?? '')
    : (translationPreview ?? '');
  // 没有专辑名也没有译文时，补一句下一行原文做上下文，用更淡的字色。
  const previewNext = showActive && activeEntry && !activeEntry.translation && !album
    ? (entries[activeIndex + 1]?.text ?? '')
    : '';
  // key 变化即重挂载：高亮行切换时重放一次 translateY(10px) → 0 的淡入。
  const previewKey = showActive ? `line-${activeIndex}` : `preview-${previewOriginal === '' ? 'empty' : 'static'}`;
  const density = lyricDensity(previewOriginal);

  return (
    <div
      className="md3-song-card"
      data-song-card=""
      data-playback={status}
      data-playable={canPlay ? 'true' : 'false'}
      role="group"
      aria-label={artist ? `歌曲卡：${title} · ${artist}` : `歌曲卡：${title}`}
    >
      <div
        className="md3-song-card__cover-frame"
        data-empty={cover ? undefined : 'true'}
        data-loading={coverPending ? 'true' : undefined}
      >
        {cover ? (
          <img
            className="md3-song-card__cover"
            src={cover}
            alt={coverAlt ?? ''}
            width={256}
            height={256}
            loading="lazy"
            decoding="async"
            style={coverStyle}
          />
        ) : (
          <NoteGlyph />
        )}
      </div>

      <div className="md3-song-card__body">
        <div className="md3-song-card__meta">
          {album && <span className="md3-song-card__album">{album}</span>}
          {title !== '' && (
            <span className="md3-song-card__title" data-title-style={titleStyle}>{title}</span>
          )}
          {(artist || neteaseUrl) && (
            <div className="md3-song-card__byline">
              {artist && <span className="md3-song-card__artist">{artist}</span>}
              {neteaseUrl && (
                <a
                  className="md3-song-card__link"
                  href={neteaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="在网易云音乐打开这首歌"
                >
                  <img src="/icons/wangyiyun.svg" alt="" width="14" height="14" loading="lazy" decoding="async" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="song-card-preview" data-song-lyrics="">
          <span key={previewKey} className="song-card-preview__line">
            {previewOriginal !== '' && (
              <span className={['song-card-preview__original', density].filter(Boolean).join(' ')}>
                {previewOriginal}
              </span>
            )}
            {previewTranslation !== '' && (
              <span className="song-card-preview__translation">{previewTranslation}</span>
            )}
            {previewNext !== '' && (
              <span className="song-card-preview__next">{previewNext}</span>
            )}
          </span>
        </div>

        <div className="md3-song-card__transport">
          <button
            type="button"
            className="md3-song-card__toggle"
            aria-label={isPlaying ? '暂停' : '播放'}
            aria-describedby={canPlay ? undefined : hintId}
            onClick={onToggle}
            disabled={!canPlay}
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>

          <div className="md3-song-card__progress-column">
            <input
              className="md3-song-card__progress"
              type="range"
              aria-label="播放进度"
              aria-valuetext={`${formatPlaybackTime(sliderTime)}，共 ${formatPlaybackTime(duration)}`}
              min={0}
              max={duration > 0 ? duration : 0}
              step={0.1}
              value={sliderTime}
              style={progressStyle}
              disabled={duration <= 0}
              onChange={onProgressChange}
              onPointerUp={() => setScrubTime(null)}
              onPointerCancel={() => setScrubTime(null)}
              onKeyUp={() => setScrubTime(null)}
              onBlur={() => setScrubTime(null)}
            />
            <div className="md3-song-card__time-row">
              <span className="md3-song-card__time">{formatPlaybackTime(sliderTime)}</span>
              <span className="md3-song-card__status-cell">
                <span className="md3-song-card__status" role="status" aria-live="polite">
                  {statusMessage}
                </span>
                {retryable && (
                  <button type="button" className="md3-song-card__retry" onClick={onRetry}>
                    重试
                  </button>
                )}
              </span>
              <span className="md3-song-card__time">{formatPlaybackTime(duration)}</span>
            </div>
          </div>

          <div className="md3-song-card__volume">
            <button
              type="button"
              className="md3-song-card__mute"
              aria-label={snapshot.muted ? '取消静音' : '静音'}
              aria-pressed={snapshot.muted ? 'true' : 'false'}
              onClick={() => playerStore.setMuted(!snapshot.muted)}
            >
              <VolumeIcon muted={snapshot.muted} />
            </button>
            <div className="md3-song-card__volume-popover">
              <input
                className="md3-song-card__volume-input"
                type="range"
                aria-label="音量"
                min={0}
                max={1}
                step={0.01}
                value={snapshot.volume}
                style={volumeStyle}
                onChange={onVolumeChange}
              />
            </div>
          </div>
        </div>

        {!canPlay && (
          <p className="md3-song-card__hint" id={hintId}>
            缺少音频源，仅展示元数据
          </p>
        )}
      </div>
    </div>
  );
}

export default SongCardReact;
