import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

/** 搜索索引是纯 JSON，直接读产物即可验证索引与正文是否同源。 */
async function loadIndex() {
  return JSON.parse(await readFile(join(DIST, 'search-index.json'), 'utf8'));
}

function entryOf(index, id) {
  const entry = index.find((item) => item.id === id);
  assert.ok(entry, `索引里找不到 ${id}`);
  return entry;
}

test('示范页索引包含曲名、歌词原文与译文', async () => {
  const entry = entryOf(await loadIndex(), 'syntax/music-player.mdx');
  for (const expected of ['夜行', '帰り道', '青空', '灯り']) {
    assert.ok(entry.body.includes(expected), `索引缺少曲名「${expected}」`);
  }
  // LyricLine 的 original 是带注音的写法，索引里必须是去注音后的正文。
  assert.ok(entry.body.includes('青空の向こう'), '索引缺少去注音后的歌词原文');
  assert.ok(entry.body.includes('青空之彼方'), '索引缺少歌词译文');
  assert.ok(entry.body.includes('夜空中亮起灯火'), '索引缺少静态译文轨');
});

test('导图标题进入索引', async () => {
  const index = await loadIndex();
  const mindmap = entryOf(index, 'syntax/mindmap.md');
  assert.ok(mindmap.body.includes('CPS 复习总览'), '导图标题没有进入索引');
  assert.ok(mindmap.body.includes('采样定理'), '导图正文节点没有进入索引');
});

test('索引不泄漏 JSX 属性源码', async () => {
  const index = await loadIndex();
  const leaks = ['furigana=', 'albumCover=', 'albumCoverAlt=', 'lyrics={', 'translatedLyrics={', 'songId='];
  // 只有 MDX 会将组件与 import 解析为语法。Markdown 教程可以直接讨论 JSX 或 ESM 源码。
  for (const entry of index.filter(({ id }) => id.endsWith('.mdx'))) {
    for (const leak of leaks) {
      assert.ok(!entry.body.includes(leak), `${entry.id} 索引泄漏属性源码「${leak}」`);
    }
    // 属性源码只会以 `name=` 的形态出现；正文提到 import 这个词是正常的。
    assert.ok(!/import\s+\w+\s+from\s+['"]/.test(entry.body), `${entry.id} 索引泄漏 ESM 源码`);
  }
});

test('索引条目字段完整且 href 可路由', async () => {
  const index = await loadIndex();
  assert.ok(index.length > 0, '搜索索引为空');
  for (const entry of index) {
    assert.equal(typeof entry.title, 'string');
    assert.ok(entry.href.startsWith('/docs/'), `${entry.id} 的 href 形如 ${entry.href}`);
    assert.ok(Array.isArray(entry.headings), `${entry.id} 缺少 headings`);
    // tags 字段整体退场后，索引对象不该再带这个键。
    assert.equal(Object.hasOwn(entry, 'tags'), false, `${entry.id} 仍输出 tags`);
  }
});
