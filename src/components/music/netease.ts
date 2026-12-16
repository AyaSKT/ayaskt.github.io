/**
 * 网易云接口的最小客户端：只负责把三条路由的 JSON 归一成播放器要的字段。
 *
 * - 播放地址按需解析、绝不缓存：这类地址带时效，留在内存里只会拿到过期链接；
 * - 每个请求都把外部取消信号与超时信号合并，组件卸载能立刻停掉在途请求。
 */

export type AudioLevel = 'standard' | 'higher' | 'exhigh' | 'lossless';

export interface NeteaseTrack {
  id: string;
  name: string;
  artists: string;
  album: string;
  coverUrl?: string;
  durationMs?: number;
}

export interface NeteaseLyrics {
  original: string;
  translated?: string;
}

export interface NeteaseClient {
  getTrack(songId: string, signal?: AbortSignal): Promise<NeteaseTrack>;
  getAudioUrl(songId: string, level?: AudioLevel, signal?: AbortSignal): Promise<string>;
  getLyrics(songId: string, signal?: AbortSignal): Promise<NeteaseLyrics>;
}

/** 三条路由与代理约定一致，拼接时只去掉基址尾部斜杠，保证地址里能看到路径。 */
const ROUTE = {
  audio: '/song/url/v1',
  track: '/song/detail',
  lyric: '/lyric',
} as const;

/** 代理偶尔挂住，默认 5s 就放弃，避免播放器一直停在 loading。 */
const DEFAULT_TIMEOUT_MS = 5000;

const DEFAULT_AUDIO_LEVEL: AudioLevel = 'exhigh';

type Query = Record<string, string>;

interface SignalScope {
  signal: AbortSignal;
  dispose(): void;
}

interface AbortSignalStatics {
  any?: (signals: AbortSignal[]) => AbortSignal;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 统一把「空串 / 全空白」当成缺失，下游不用重复判空。 */
function readText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function readIdentifier(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return readText(value);
}

/** 业务码既有数字也有字符串两种返回，统一成 number 再判断。 */
function readBusinessCode(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/** 取消与超时都不该被降级逻辑当成「接口失败」重试。 */
function isAbortLike(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted === true) return true;
  if (typeof error !== 'object' || error === null) return false;
  const name = (error as { name?: unknown }).name;
  return name === 'AbortError' || name === 'TimeoutError';
}

function createAbortError(): Error {
  const error = new Error('请求已取消');
  error.name = 'AbortError';
  return error;
}

function createTimeoutError(): Error {
  const error = new Error('网易云接口请求超时');
  error.name = 'TimeoutError';
  return error;
}

function readAbortReason(signal: AbortSignal): unknown {
  const reason: unknown = signal.reason;
  return reason ?? createAbortError();
}

/**
 * 把外部信号与超时信号合成一个：支持 AbortSignal.any 时直接合并，
 * 否则手动把外部 abort 转发给内部 controller，两种路径都在 dispose 里清定时器。
 */
function createSignalScope(external: AbortSignal | undefined, timeoutMs: number): SignalScope {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(createTimeoutError()), timeoutMs);
  const statics = AbortSignal as unknown as AbortSignalStatics;

  if (external !== undefined && typeof statics.any === 'function') {
    return {
      signal: statics.any([external, controller.signal]),
      dispose: () => clearTimeout(timer),
    };
  }

  if (external !== undefined) {
    const forward = () => controller.abort(external.reason);
    if (external.aborted) forward();
    else external.addEventListener('abort', forward, { once: true });
    return {
      signal: controller.signal,
      dispose: () => {
        clearTimeout(timer);
        external.removeEventListener('abort', forward);
      },
    };
  }

  return { signal: controller.signal, dispose: () => clearTimeout(timer) };
}

/** fetch 替身可能忽略 signal，这里再 race 一次，保证取消与超时一定能结算。 */
function raceSignal<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    promise.catch(() => {
      // 已取消：迟到的结果与拒绝都丢弃，避免未处理的 rejection。
    });
    return Promise.reject(readAbortReason(signal));
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      signal.removeEventListener('abort', onAbort);
      reject(readAbortReason(signal));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

function buildUrl(base: string, route: string, query: Query): string {
  const search = new URLSearchParams(query).toString();
  return search === '' ? `${base}${route}` : `${base}${route}?${search}`;
}

/** 网络层错误补一句中文，取消与业务错误保持原样（调用方要据此判断是否降级）。 */
function normalizeRequestError(error: unknown, route: string, signal: AbortSignal): unknown {
  if (isAbortLike(error, signal)) return error;
  if (error instanceof TypeError) return new Error(`网易云接口 ${route} 无法访问：${error.message}`);
  if (error instanceof SyntaxError) return new Error(`网易云接口 ${route} 返回了无法解析的 JSON`);
  return error;
}

/** 非对象、非 200 业务码都在这里拦下，三条路由共用同一份校验。 */
function assertPayload(payload: unknown, route: string): Record<string, unknown> {
  if (!isRecord(payload)) throw new Error(`网易云接口 ${route} 返回了无法解析的数据`);
  const code = readBusinessCode(payload.code);
  if (code !== undefined && code !== 200) throw new Error(`网易云接口 ${route} 返回失败状态：code=${code}`);
  return payload;
}

/** /song/url/v1 的 url 可能在数组首项、data 对象或顶层，按优先级取第一个非空值。 */
function pickAudioUrl(payload: Record<string, unknown>): string | undefined {
  const candidates: unknown[] = [];
  if (Array.isArray(payload.data)) {
    for (const item of payload.data) candidates.push(isRecord(item) ? item.url : undefined);
  }
  if (isRecord(payload.data)) candidates.push(payload.data.url);
  candidates.push(payload.url);

  for (const candidate of candidates) {
    const url = readText(candidate);
    if (url !== undefined) return url;
  }
  return undefined;
}

/** /song/detail 的歌曲既可能直接放在 songs，也可能包在 data / result 里。 */
function pickSong(payload: Record<string, unknown>): Record<string, unknown> | undefined {
  const bags: unknown[] = [payload.songs, payload.result, payload.data];

  for (const bag of bags) {
    if (Array.isArray(bag)) {
      const first = bag.find(isRecord);
      if (first !== undefined) return first;
      continue;
    }
    if (!isRecord(bag)) continue;
    for (const nested of [bag.songs, bag.data, bag.song]) {
      if (Array.isArray(nested)) {
        const first = nested.find(isRecord);
        if (first !== undefined) return first;
        continue;
      }
      if (isRecord(nested)) return nested;
    }
  }

  return undefined;
}

function readArtists(song: Record<string, unknown>): string {
  const list = song.ar ?? song.artists;
  if (Array.isArray(list)) {
    const names = list
      .map((item) => (isRecord(item) ? readText(item.name) : readText(item)))
      .filter((name): name is string => name !== undefined);
    if (names.length > 0) return names.join(' / ');
  }
  return readText(song.artist) ?? '未知歌手';
}

function readAlbum(song: Record<string, unknown>): { name: string; coverUrl?: string } {
  const album = song.al ?? song.album;
  if (isRecord(album)) {
    const coverUrl = readText(album.picUrl) ?? readText(album.pic_url);
    return { name: readText(album.name) ?? '未知专辑', ...(coverUrl === undefined ? {} : { coverUrl }) };
  }
  return { name: readText(album) ?? '未知专辑' };
}

function readDurationMs(song: Record<string, unknown>): number | undefined {
  const value = song.dt ?? song.duration;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** 歌词块既可能是整段字符串，也可能是 { lyric: string }。 */
function readLyricBlock(value: unknown): string | undefined {
  if (typeof value === 'string') return readText(value);
  if (isRecord(value)) return readText(value.lyric);
  return undefined;
}

export function createNeteaseClient(
  apiBase: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): NeteaseClient {
  const base = apiBase.replace(/\/+$/, '');
  const customFetch = options.fetchImpl;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  // 全局 fetch 在调用时才取，模块初始化阶段不依赖任何运行环境。
  const send = (url: string, signal: AbortSignal): Promise<Response> => (customFetch ?? fetch)(url, { signal });

  const request = async (route: string, query: Query, signal?: AbortSignal): Promise<Record<string, unknown>> => {
    const scope = createSignalScope(signal, timeoutMs);
    try {
      const response = await raceSignal(send(buildUrl(base, route, query), scope.signal), scope.signal);
      if (!response.ok) throw new Error(`网易云接口 ${route} 请求失败（HTTP ${response.status}）`);
      const payload = await raceSignal<unknown>(response.json(), scope.signal);
      return assertPayload(payload, route);
    } catch (error) {
      throw normalizeRequestError(error, route, scope.signal);
    } finally {
      scope.dispose();
    }
  };

  const requestAudioUrl = async (songId: string, level: AudioLevel, signal?: AbortSignal): Promise<string> => {
    const payload = await request(ROUTE.audio, { id: songId, level }, signal);
    const url = pickAudioUrl(payload);
    if (url === undefined) throw new Error(`网易云没有返回歌曲 ${songId} 的播放地址`);
    return url;
  };

  return {
    async getTrack(songId, signal) {
      const payload = await request(ROUTE.track, { id: songId }, signal);
      const song = pickSong(payload);
      if (song === undefined) throw new Error(`未找到歌曲 ${songId} 的信息`);

      const album = readAlbum(song);
      const durationMs = readDurationMs(song);
      return {
        id: readIdentifier(song.id) ?? songId,
        name: readText(song.name) ?? '未知曲目',
        artists: readArtists(song),
        album: album.name,
        ...(album.coverUrl === undefined ? {} : { coverUrl: album.coverUrl }),
        ...(durationMs === undefined ? {} : { durationMs }),
      };
    },

    async getAudioUrl(songId, level, signal) {
      const requested = level ?? DEFAULT_AUDIO_LEVEL;
      try {
        return await requestAudioUrl(songId, requested, signal);
      } catch (error) {
        // 只有真的失败才降级：用户取消与超时重试只会多等一轮。
        if (requested === 'standard' || isAbortLike(error, signal)) throw error;
        return requestAudioUrl(songId, 'standard', signal);
      }
    },

    async getLyrics(songId, signal) {
      const payload = await request(ROUTE.lyric, { id: songId }, signal);
      const root = isRecord(payload.data) ? payload.data : payload;
      const original = readLyricBlock(root.lrc) ?? readLyricBlock(root.lyric);
      if (original === undefined) throw new Error(`歌曲 ${songId} 暂无歌词`);

      const translated = readLyricBlock(root.tlyric) ?? readLyricBlock(root.translated);
      return { original, ...(translated === undefined ? {} : { translated }) };
    },
  };
}
