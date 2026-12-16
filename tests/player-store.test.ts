import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AudioLevel, NeteaseClient, NeteaseLyrics } from '../src/components/music/netease';
import {
  bindPlayerLifecycle,
  createPlayerStore,
  playerStore,
  type AudioLike,
  type PlayerStore,
} from '../src/components/music/player-store';

/** 假音频元素：只记录调用与手动事件，绝不创建真实 HTMLMediaElement。 */
class FakeAudio implements AudioLike {
  src = '';
  currentTime = 0;
  duration = 0;
  volume = 1;
  muted = false;
  paused = true;
  playCalls = 0;
  pauseCalls = 0;
  /** 依次消费的播放失败，用来模拟浏览器拦截自动播放。 */
  readonly playFailures: Error[] = [];

  private readonly listeners = new Map<string, Set<(event: Event) => void>>();

  play(): Promise<void> {
    this.playCalls += 1;
    const failure = this.playFailures.shift();
    if (failure !== undefined) return Promise.reject(failure);
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.pauseCalls += 1;
    this.paused = true;
  }

  addEventListener(type: string, listener: (event: Event) => void): void {
    const bucket = this.listeners.get(type) ?? new Set<(event: Event) => void>();
    bucket.add(listener);
    this.listeners.set(type, bucket);
  }

  removeEventListener(type: string, listener: (event: Event) => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  /** 手动触发监听器，模拟 timeupdate / durationchange 等真实事件。 */
  emit(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener(new Event(type));
  }
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve(value: T): void;
  reject(error: unknown): void;
}

/** 让测试决定异步结算时机，用来制造「慢 A 快 B」。 */
function defer<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

interface AudioRequest {
  songId: string;
  level: AudioLevel | undefined;
  signal: AbortSignal | undefined;
}

interface FakeClientOverrides {
  getAudioUrl?: (
    songId: string,
    level: AudioLevel | undefined,
    signal: AbortSignal | undefined,
  ) => Promise<string>;
  getLyrics?: (songId: string, signal: AbortSignal | undefined) => Promise<NeteaseLyrics>;
}

interface Harness {
  store: PlayerStore;
  audios: FakeAudio[];
  audioRequests: AudioRequest[];
  lyricsRequests: string[];
}

/** 组装 store：音频与接口都换成替身，测试不碰网络与真实播放。 */
function setup(overrides: FakeClientOverrides = {}): Harness {
  const audios: FakeAudio[] = [];
  const audioRequests: AudioRequest[] = [];
  const lyricsRequests: string[] = [];

  const resolveAudioUrl: (
    songId: string,
    level: AudioLevel | undefined,
    signal: AbortSignal | undefined,
  ) => Promise<string> = overrides.getAudioUrl
    ?? ((songId) => Promise.resolve(`https://audio.test/${songId}.mp3`));

  const resolveLyrics: (songId: string, signal: AbortSignal | undefined) => Promise<NeteaseLyrics> =
    overrides.getLyrics ?? (() => Promise.resolve({ original: '[00:01.00]示例歌词' }));

  const neteaseClient: NeteaseClient = {
    async getTrack(songId) {
      return { id: songId, name: `曲目 ${songId}`, artists: '示例歌手', album: '示例专辑' };
    },
    getAudioUrl(songId, level, signal) {
      audioRequests.push({ songId, level, signal });
      return resolveAudioUrl(songId, level, signal);
    },
    getLyrics(songId, signal) {
      lyricsRequests.push(songId);
      return resolveLyrics(songId, signal);
    },
  };

  const store = createPlayerStore({
    createAudio: () => {
      const audio = new FakeAudio();
      audios.push(audio);
      return audio;
    },
    neteaseClient,
  });

  return { store, audios, audioRequests, lyricsRequests };
}

/** 把 play() 内部的多级 await 推到底：setTimeout(0) 比连续 Promise.resolve 稳。 */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function audioOf(harness: Harness): FakeAudio {
  const [audio] = harness.audios;
  assert.ok(audio !== undefined, '播放器应当已创建音频元素');
  return audio;
}

test('点击另一张卡片时停掉上一首，owner 始终唯一', async () => {
  const harness = setup();
  await harness.store.play('A', { songId: '1' });
  assert.equal(harness.store.getSnapshot().status, 'playing');

  const audio = audioOf(harness);
  const pauseBeforeSwitch = audio.pauseCalls;

  await harness.store.play('B', { songId: '2' });

  const snapshot = harness.store.getSnapshot();
  assert.equal(snapshot.owner, 'B');
  assert.equal(snapshot.status, 'playing');
  assert.equal(snapshot.error, null);
  assert.equal(audio.pauseCalls, pauseBeforeSwitch + 1, '切歌前必须先停掉 A');
  assert.equal(audio.src, 'https://audio.test/2.mp3');
  assert.deepEqual(
    harness.audioRequests.map((request) => request.songId),
    ['1', '2'],
  );
});

test('A 的地址解析晚于 B 返回时，迟到的结果被 revision 丢弃', async () => {
  const slowA = defer<string>();
  const harness = setup({
    getAudioUrl: (songId) =>
      songId === '1' ? slowA.promise : Promise.resolve('https://audio.test/2.mp3'),
  });

  const playA = harness.store.play('A', { songId: '1' });
  assert.equal(harness.store.getSnapshot().status, 'loading');

  await harness.store.play('B', { songId: '2' });

  const aRequest = harness.audioRequests[0];
  assert.ok(aRequest !== undefined);
  assert.equal(aRequest.signal?.aborted, true, 'A 的在途请求应被 abort');

  slowA.resolve('https://audio.test/1.mp3');
  await playA;
  await settle();

  const snapshot = harness.store.getSnapshot();
  assert.equal(snapshot.owner, 'B');
  assert.equal(snapshot.status, 'playing');
  assert.equal(audioOf(harness).src, 'https://audio.test/2.mp3', 'A 的迟到地址不能落到音频上');
  assert.equal(audioOf(harness).playCalls, 1, '只有 B 真正播放过');
});

test('loading 期间 stopAll 会 abort 请求、回到 idle 并忽略迟到结果', async () => {
  const slow = defer<string>();
  const harness = setup({ getAudioUrl: () => slow.promise });

  const playPromise = harness.store.play('A', { songId: '1' });
  assert.equal(harness.store.getSnapshot().status, 'loading');

  harness.store.stopAll();

  const stopped = harness.store.getSnapshot();
  assert.equal(stopped.status, 'idle');
  assert.equal(stopped.owner, null);
  assert.equal(harness.audioRequests[0]?.signal?.aborted, true);
  assert.equal(audioOf(harness).src, '');

  slow.resolve('https://audio.test/1.mp3');
  await playPromise;
  await settle();

  const snapshot = harness.store.getSnapshot();
  assert.equal(snapshot.status, 'idle');
  assert.equal(snapshot.owner, null);
});

test('pause 只作用于当前 owner，继续播放不重新解析地址', async () => {
  const harness = setup();
  await harness.store.play('A', { songId: '1' });
  const audio = audioOf(harness);

  harness.store.pause('B');
  assert.equal(harness.store.getSnapshot().status, 'playing', '别的 owner 暂停必须无效');

  const pauseBeforePause = audio.pauseCalls;
  harness.store.pause('A');
  assert.equal(harness.store.getSnapshot().status, 'paused');
  assert.equal(audio.pauseCalls, pauseBeforePause + 1, '暂停要真的落到音频上');

  const playBeforeResume = audio.playCalls;
  await harness.store.play('A', { songId: '1' });

  assert.equal(harness.store.getSnapshot().status, 'playing');
  assert.equal(harness.audioRequests.length, 1, '继续播放不应重新解析地址');
  assert.equal(audio.playCalls, playBeforeResume + 1, '直接复用已有音频');
});

test('seek 只对当前 owner 生效并 clamp 到 [0, duration]', async () => {
  const harness = setup();
  await harness.store.play('A', { songId: '1' });
  const audio = audioOf(harness);

  audio.duration = 210;
  audio.emit('durationchange');
  assert.equal(harness.store.getSnapshot().duration, 210, '时长由音频事件同步进快照');

  harness.store.seek('A', 30);
  assert.equal(harness.store.getSnapshot().currentTime, 30);
  assert.equal(audio.currentTime, 30);

  harness.store.seek('A', -5);
  assert.equal(harness.store.getSnapshot().currentTime, 0, '下界 clamp 到 0');

  harness.store.seek('A', 999);
  assert.equal(harness.store.getSnapshot().currentTime, 210, '上界 clamp 到时长');

  harness.store.seek('B', 42);
  assert.equal(harness.store.getSnapshot().currentTime, 210, '非当前 owner 的拖动必须忽略');

  audio.currentTime = 55;
  audio.emit('timeupdate');
  assert.equal(harness.store.getSnapshot().currentTime, 55, 'timeupdate 要同步进度');
});

test('歌词接口失败不影响播放：地址解析与播放照常完成', async () => {
  const lyricError = new Error('歌词接口 502');
  const harness = setup({ getLyrics: () => Promise.reject(lyricError) });

  await harness.store.play('A', { songId: '1' });

  const snapshot = harness.store.getSnapshot();
  assert.equal(snapshot.status, 'playing');
  assert.equal(snapshot.error, null);
  assert.deepEqual(
    harness.audioRequests.map((request) => request.songId),
    ['1'],
  );
  assert.equal(audioOf(harness).src, 'https://audio.test/1.mp3');
});

test('release 旧 owner 不影响新 owner 的音频', async () => {
  const harness = setup();
  await harness.store.play('A', { songId: '1' });
  await harness.store.play('B', { songId: '2' });

  const audio = audioOf(harness);
  const pauseBeforeRelease = audio.pauseCalls;

  harness.store.release('A');

  assert.equal(audio.pauseCalls, pauseBeforeRelease, '旧 owner 卸载不得暂停新 owner');
  assert.equal(audio.src, 'https://audio.test/2.mp3');
  const snapshot = harness.store.getSnapshot();
  assert.equal(snapshot.owner, 'B');
  assert.equal(snapshot.status, 'playing');

  harness.store.release('B');
  assert.equal(audio.src, '', '当前 owner 卸载才清空音频');
  assert.equal(harness.store.getSnapshot().status, 'idle');
  assert.equal(harness.store.getSnapshot().owner, null);
});

test('SSR：不触碰浏览器 API，server 快照冻结且与初始快照一致', () => {
  assert.equal('window' in globalThis, false, '测试环境本身没有 DOM');
  assert.equal('document' in globalThis, false);

  const harness = setup();
  const server = harness.store.getServerSnapshot();

  assert.ok(Object.isFrozen(server));
  assert.deepEqual(server, {
    owner: null,
    status: 'idle',
    currentTime: 0,
    duration: 0,
    volume: 1,
    muted: false,
    error: null,
  });
  assert.deepEqual(server, harness.store.getSnapshot(), '首个快照与 SSR 快照语义一致');
  assert.equal(harness.audios.length, 0, '只读快照不应创建音频');

  bindPlayerLifecycle(harness.store);
  assert.equal(harness.audios.length, 0, 'SSR 下绑定生命周期必须是空操作');
  assert.equal(playerStore.getSnapshot().status, 'idle', '单例创建过程不依赖 DOM');
});

test('NotAllowedError 转成「浏览器阻止了播放」的提示', async () => {
  const harness = setup();
  const blocked = new Error('play() failed because the user agent did not allow it');
  blocked.name = 'NotAllowedError';

  const playPromise = harness.store.play('A', { songId: '1' });
  audioOf(harness).playFailures.push(blocked);
  await playPromise;

  const snapshot = harness.store.getSnapshot();
  assert.equal(snapshot.status, 'error');
  assert.match(snapshot.error ?? '', /浏览器阻止了播放/);
});

test('toggle 在播放与暂停之间切换，恢复时复用已解析地址', async () => {
  const harness = setup();
  const source = { songId: '1' };

  await harness.store.toggle('A', source);
  assert.equal(harness.store.getSnapshot().status, 'playing');

  await harness.store.toggle('A', source);
  assert.equal(harness.store.getSnapshot().status, 'paused');

  await harness.store.toggle('A', source);
  assert.equal(harness.store.getSnapshot().status, 'playing');
  assert.equal(harness.audioRequests.length, 1, '恢复播放复用已解析的地址');
});

test('setVolume 与 setMuted 同步到音频并写入快照', async () => {
  const harness = setup();
  await harness.store.play('A', { songId: '1' });
  const audio = audioOf(harness);

  harness.store.setVolume(0.35);
  assert.equal(audio.volume, 0.35);
  assert.equal(harness.store.getSnapshot().volume, 0.35);

  harness.store.setVolume(4);
  assert.equal(harness.store.getSnapshot().volume, 1, '音量上界 1');
  assert.equal(audio.volume, 1);

  harness.store.setMuted(true);
  assert.equal(audio.muted, true);
  assert.equal(harness.store.getSnapshot().muted, true);
});

test('subscribe 只在快照内容变化时通知，保持引用稳定', async () => {
  const harness = setup();
  let notifications = 0;
  const unsubscribe = harness.store.subscribe(() => {
    notifications += 1;
  });

  const initial = harness.store.getSnapshot();
  harness.store.setMuted(false);
  assert.equal(notifications, 0, '内容没变不应通知 React');
  assert.deepEqual(harness.store.getSnapshot(), initial);

  harness.store.setMuted(true);
  assert.equal(notifications, 1);

  unsubscribe();
  harness.store.setMuted(false);
  assert.equal(notifications, 1, '退订后不再通知');
});
