import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createNeteaseClient,
  type AudioLevel,
  type NeteaseClient,
} from '../src/components/music/netease';

/** 回退目标音质：所有降级断言都落到这个常量，改动契约时只需改一处。 */
const STANDARD: AudioLevel = 'standard';

/** 注入用的 fetch 与运行时 fetch 同形，避免实现换签名后测试类型漂移。 */
type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

interface RecordedCall {
  url: string;
  path: string;
  level: string | null;
}

type Responder = (call: RecordedCall, index: number) => Response | Promise<Response>;

/** 统一成 URL：apiBase 可能是相对路径，兜一层占位基址。 */
function toUrl(input: RequestInfo | URL): URL {
  if (input instanceof URL) return input;
  const raw = typeof input === 'string' ? input : input.url;
  return new URL(raw, 'https://placeholder.test');
}

/** 只记录可观测信息：路由、查询参数里的 level。 */
function stubFetch(respond: Responder): { fetchImpl: FetchLike; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const fetchImpl: FetchLike = async (input) => {
    const url = toUrl(input);
    const call: RecordedCall = { url: url.href, path: url.pathname, level: url.searchParams.get('level') };
    calls.push(call);
    return respond(call, calls.length - 1);
  };
  return { fetchImpl, calls };
}

/** 网易云接口统一返回 JSON；非 2xx 也带 body，便于覆盖两类失败。 */
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function makeClient(respond: Responder): { client: NeteaseClient; calls: RecordedCall[] } {
  const { fetchImpl, calls } = stubFetch(respond);
  return { client: createNeteaseClient('https://api.test', { fetchImpl }), calls };
}

/** /song/url/v1 的最小成功响应。 */
function audioBody(url: string | null): unknown {
  return { code: 200, data: [{ id: 7, url }] };
}

test('音频路由请求 /song/url/v1 并返回直链', async () => {
  const { client, calls } = makeClient(() => json(audioBody('https://audio.test/7.mp3')));

  assert.equal(await client.getAudioUrl('7'), 'https://audio.test/7.mp3');
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.path, '/song/url/v1');
  assert.match(calls[0]?.url ?? '', /[?&]id=7(&|$)/);
});

test('音频接口非 2xx 时抛错', async () => {
  const { client } = makeClient(() => json({ code: 500 }, 500));
  await assert.rejects(client.getAudioUrl('7'));
});

test('音频接口返回空 URL 或空列表时抛错', async () => {
  const bodies = [audioBody(null), audioBody(''), { code: 200, data: [] }];
  for (const body of bodies) {
    const { client } = makeClient(() => json(body));
    await assert.rejects(client.getAudioUrl('7'), `应当抛错：${JSON.stringify(body)}`);
  }
});

test('业务码非 200 时抛错，不把错误响应当成直链', async () => {
  const { client } = makeClient(() => json({ code: 404, data: [] }));
  await assert.rejects(client.getAudioUrl('7'));
});

test('高品质失效自动降级 standard：第二次请求带 level=standard', async () => {
  const { client, calls } = makeClient((_call, index) =>
    index === 0 ? json(audioBody(null)) : json(audioBody('https://audio.test/7.mp3')),
  );

  assert.equal(await client.getAudioUrl('7'), 'https://audio.test/7.mp3');
  assert.equal(calls.length, 2, '首发失败后只重试一次');
  assert.notEqual(calls[0]?.level, STANDARD, '首发不应已经是 standard');
  assert.equal(calls[1]?.level, STANDARD);
});

test('显式请求 standard 失败时不再重试', async () => {
  const { client, calls } = makeClient(() => json(audioBody(null)));
  await assert.rejects(client.getAudioUrl('7', STANDARD));
  assert.equal(calls.length, 1);
});

test('AbortError 直接上抛，不回退 standard', async () => {
  const abortError = new Error('已取消');
  abortError.name = 'AbortError';
  const { client, calls } = makeClient(() => {
    throw abortError;
  });

  await assert.rejects(
    client.getAudioUrl('7'),
    (error: unknown) => error instanceof Error && error.name === 'AbortError',
  );
  assert.equal(calls.length, 1, '取消不应触发第二次请求');
});

test('超时同样不回退，避免多等一轮', async () => {
  const { fetchImpl, calls } = stubFetch(() => new Promise<Response>(() => {}));
  const client = createNeteaseClient('https://api.test', { fetchImpl, timeoutMs: 5 });

  await assert.rejects(
    client.getAudioUrl('7'),
    (error: unknown) => error instanceof Error && error.name === 'TimeoutError',
  );
  assert.equal(calls.length, 1);
});

test('封面路由请求 /song/detail 并归一歌手、专辑与时长', async () => {
  const { client, calls } = makeClient(() =>
    json({
      code: 200,
      songs: [
        {
          id: 7,
          name: '夜に駆ける',
          ar: [{ name: 'YOASOBI' }],
          al: { name: 'THE BOOK', picUrl: 'https://img.test/7.jpg' },
          dt: 261_000,
        },
      ],
    }),
  );

  const track = await client.getTrack('7');
  assert.equal(calls[0]?.path, '/song/detail');
  assert.match(calls[0]?.url ?? '', /[?&]id=7(&|$)/);
  assert.deepEqual(track, {
    id: '7',
    name: '夜に駆ける',
    artists: 'YOASOBI',
    album: 'THE BOOK',
    coverUrl: 'https://img.test/7.jpg',
    durationMs: 261_000,
  });
});

test('歌曲信息缺失时抛错，避免渲染空卡片', async () => {
  const { client } = makeClient(() => json({ code: 200, songs: [] }));
  await assert.rejects(client.getTrack('7'));
});

test('歌词路由请求 /lyric，原词与译文都进入结果', async () => {
  const { client, calls } = makeClient(() =>
    json({
      code: 200,
      lrc: { lyric: '[00:01.00]夜に駆ける' },
      tlyric: { lyric: '[00:01.00]奔向黑夜' },
    }),
  );

  const lyrics = await client.getLyrics('7');
  assert.equal(calls[0]?.path, '/lyric');
  assert.match(calls[0]?.url ?? '', /[?&]id=7(&|$)/);
  assert.deepEqual(lyrics, { original: '[00:01.00]夜に駆ける', translated: '[00:01.00]奔向黑夜' });
});

test('歌词接口失败时抛错，交给播放器静默降级', async () => {
  const { client } = makeClient(() => json({ code: 404 }, 404));
  await assert.rejects(client.getLyrics('7'));
});
