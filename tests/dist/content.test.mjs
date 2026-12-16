import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** 产物根目录：所有断言都读真实构建结果，不读源码或中间缓存。 */
const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

async function readDist(relative) {
  return readFile(join(DIST, relative), 'utf8');
}

/** 递归收集 dist 下所有 HTML，跨页断言靠它保持一次遍历。 */
async function collectHtml(directory = DIST) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectHtml(full)));
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

let pagesPromise;

/** 全站页面只读一次；每个用例复用同一份内存快照。 */
function allPages() {
  pagesPromise ??= collectHtml().then((files) =>
    Promise.all(files.map(async (file) => ({ file, html: await readFile(file, 'utf8') }))),
  );
  return pagesPromise;
}

async function page(relative) {
  return readDist(join(relative, 'index.html'));
}

test('.md 的学术容器在产物里是真实 HTML，不是指令源码', async () => {
  const html = await page('docs/syntax/academic-containers');
  assert.match(html, /class="md3-academic"/);
  for (const kind of ['definition', 'stem', 'solution']) {
    assert.ok(html.includes(`data-academic="${kind}"`), `缺少 data-academic="${kind}"`);
  }
  assert.match(html, /md3-academic__kind/);
  // 新版头部只保留文字胶囊：定义读 DEFINITION，题干读「题目 + PROBLEM」，图形徽标已移除。
  assert.ok(html.includes('DEFINITION'), '定义胶囊不是 DEFINITION');
  assert.ok(!html.includes('md3-academic__emblem'), '学术容器仍在渲染已删除的图形徽标');
  assert.ok(html.includes('题目'), '题干缺少中文胶囊');
  const stem = html.slice(html.indexOf('data-academic="stem"'), html.indexOf('data-academic="solution"'));
  assert.ok(stem.indexOf('题目') !== -1 && stem.indexOf('PROBLEM') !== -1, '题干缺少「题目」或 PROBLEM 微标');
  assert.ok(stem.indexOf('题目') < stem.indexOf('PROBLEM'), '题干的「题目」胶囊应排在 PROBLEM 之前');
  // 解答仍保留折叠形变徽标与状态胶囊。
  for (const slot of ['md3-academic__state-pill', 'md3-academic__morph-badge']) {
    assert.ok(html.includes(slot), `学术容器缺少 ${slot}`);
  }
  // 代码围栏里演示 `:::` 骨架是合法的；段落里直接出现才是没解析。
  assert.equal(/<p>:::(definition|stem|solution)/.test(html), false, '指令标记泄漏成段落正文');
  assert.ok(!html.includes('<div class="md3-academic"></div>'), '空学术容器');
});

test('.mdx 里没有未解析的组件标签', async () => {
  const unresolved = /<(lyriccard|lyricline|songcard|courseindex|mindmap)[\s/>]/i;
  for (const { file, html } of await allPages()) {
    const match = html.match(unresolved);
    assert.equal(match, null, `${file} 残留未解析标签 ${match?.[1] ?? ''}`);
  }
});

test('自定义元素标签在产物里齐全', async () => {
  const nativeComponents = await page('docs/syntax/native-components');
  assert.ok(nativeComponents.includes('<md3-lyric-card'), '缺 md3-lyric-card');
  assert.ok(nativeComponents.includes('<md3-lyric-cover'), '缺 md3-lyric-cover');
  assert.ok(nativeComponents.includes('<md3-confetti'), '缺 md3-confetti');

  const mindmap = await page('docs/syntax/mindmap');
  assert.ok(mindmap.includes('<md3-mindmap'), '缺 md3-mindmap');
});

test('歌词卡与封面按新结构渲染，旧的显式按钮与底栏不再出现', async () => {
  const html = await page('docs/syntax/native-components');
  for (const slot of ['md3-lyric-cover__frame', 'md3-lyric-cover__glass', 'md3-lyric-cover__content']) {
    assert.ok(html.includes(slot), `封面上缺少 ${slot}`);
  }
  assert.ok(html.includes('lyric-card-furigana-toggle'), '缺少注音按钮');
  assert.ok(html.includes('ふりがな'), '注音按钮文案不是 ふりがな');
  assert.ok(html.includes('lyric-card-music-link'), '缺少音乐外链图标链接');
  assert.ok(html.includes('/icons/qq-music.svg'), '缺少 QQ 音乐图标');
  assert.ok(html.includes('/icons/wangyiyun.svg'), '缺少网易云图标');
  assert.ok(!html.includes('data-cover-reveal'), '旧的封面展开按钮仍在');
  assert.ok(!html.includes('md3-lyric-cover__bar'), '旧的封面底栏仍在');
});

test('示范页有 client:visible 的 React 岛', async () => {
  const html = await page('docs/syntax/music-player');
  assert.ok(html.includes('<astro-island'), '示范页没有 astro-island');
  assert.ok(html.includes('client="visible"'), 'SongCard 岛没有按 client:visible 水合');
  assert.ok(/component-url="\/_astro\/SongCardReact\.[^"]+\.js"/.test(html), '缺少 SongCardReact 岛入口');
  assert.ok(html.includes('data-song-card-shell'), '缺少卡片包壳');
  assert.ok(html.includes('md3-song-card__extra'), '缺少岛外附加内容容器');

  // 六张示范卡：两张静态可播、两张同 songId 重复实例、一张纯元数据、一张带附加笔记。
  assert.equal((html.match(/data-song-card-shell/g) ?? []).length, 6, '示范卡数量不符');
  assert.ok((html.match(/aria-label="播放"/g) ?? []).length >= 6, '缺少播放按钮');
  for (const contract of ['aria-label="播放进度"', 'aria-label="音量"', 'data-song-lyrics', 'role="status"', 'aria-live="polite"', 'data:audio/wav;base64,', 'md3-song-card__transport', 'song-card-preview', 'md3-song-card__volume-popover']) {
    assert.ok(html.includes(contract), `歌曲卡 DOM 契约缺少 ${contract}`);
  }
});

test('普通文章页不加载 SongCard 岛', async () => {
  for (const relative of ['docs/notes/calculus', 'docs/syntax/academic-containers']) {
    const html = await page(relative);
    assert.ok(!html.includes('SongCardReact'), `${relative} 意外加载了 SongCard 岛`);
    assert.ok(!html.includes('data-song-card'), `${relative} 意外出现歌曲卡 DOM`);
  }
});

test('全站标题 id 唯一', async () => {
  for (const { file, html } of await allPages()) {
    const ids = [...html.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${file} 出现重复标题 id`);
  }
});

test('时间线页面产物正常', async () => {
  const html = await page('timeline');
  assert.ok(html.includes('data-timeline'), '时间线缺少容器标记');
  assert.ok(html.includes('timeline-entry'), '时间线没有渲染任何条目');
  assert.ok(html.includes('timeline-card'), '时间线条目缺少卡片结构');
  assert.ok(html.includes('timeline-eyebrow-time'), '缺少等宽时间眉标');
  assert.ok(html.includes('timeline-details'), '缺少底部手风琴');
  assert.ok(html.includes('timeline-notes'), '缺少月份笔记列表');
  assert.ok(html.includes('data-timeline-reveal'), '缺少错峰进场标记');
});

test('课程索引卡片没有 tag 胶囊，封面与箭头齐备', async () => {
  const html = await page('docs/syntax/course-index');
  assert.ok(html.includes('md3-course-index__card'), '缺少课程卡');
  assert.ok(html.includes('md3-course-index__media'), '缺少全出血封面');
  assert.ok(html.includes('md3-course-index__arrow'), '缺少形变箭头徽章');
  assert.ok(!html.includes('md3-course-index__badge'), '课程卡仍在渲染标签胶囊');
});

test('全站不再输出 tags 标签与导图原文兜底块', async () => {
  for (const { file, html } of await allPages()) {
    assert.ok(!html.includes('class="docs-tags"'), `${file} 仍有 docs-tags`);
    assert.ok(!html.includes('data-mindmap-fallback'), `${file} 仍有导图兜底块`);
    assert.ok(!html.includes('查看导图原文'), `${file} 仍有查看导图原文`);
  }
  const gettingStarted = await page('docs/getting-started');
  assert.ok(!gettingStarted.includes('aria-label="标签"'), '页头仍在渲染标签列表');
});

test('既有 Mermaid / Shiki / code-group / callout 无回归', async () => {
  const architecture = await page('docs/guide/architecture');
  assert.ok(architecture.includes('data-mermaid-source'), 'Mermaid 容器丢失');

  const gettingStarted = await page('docs/getting-started');
  assert.ok(gettingStarted.includes('md3-code-group'), 'code-group 丢失');
  assert.ok(gettingStarted.includes('md3-callout'), 'callout 丢失');
  assert.match(gettingStarted, /class="astro-code/, 'Shiki 高亮产物丢失');
});

test('导航轨 7 项在首页与文档页按顺序齐全', async () => {
  const labels = ['首页', '时间线', '第四年', '第三年', '早期', '杂项', '实验室'];
  for (const relative of ['', 'docs/notes/calculus']) {
    const html = relative ? await page(relative) : await readDist('index.html');
    assert.ok(html.includes('data-md3-rail'), `${relative || '/'} 缺少导航轨外壳`);
    assert.ok(html.includes('aria-label="主导航"'), `${relative || '/'} 缺少主导航 nav`);

    // 只在 rail 岛内核对顺序，避免命中首页正文里的同名文字。
    const start = html.indexOf('data-md3-rail');
    const end = html.indexOf('</astro-island>', start);
    const rail = html.slice(start, end === -1 ? undefined : end);
    let cursor = -1;
    for (const label of labels) {
      const index = rail.indexOf(label, cursor + 1);
      assert.ok(index > cursor, `${relative || '/'} 的导航顺序缺少或错位：${label}`);
      cursor = index;
    }
    assert.equal((rail.match(/md3-rail-tab"/g) ?? []).length, 7, `${relative || '/'} 不是 7 个一级项`);
  }
});

test('杂项的金曲与更新日志生成静态页面', async () => {
  const pages = [
    ['docs/misc/golden-songs', '金曲'],
    ['docs/misc/changelog', '更新日志'],
  ];
  for (const [relative, title] of pages) {
    const html = await page(relative);
    assert.ok(html.includes('<h1'), `${relative} 缺少正文标题`);
    assert.ok(html.includes(title), `${relative} 没有渲染「${title}」`);
    assert.ok(html.includes('data-md3-rail'), `${relative} 缺少导航轨`);
  }
});
