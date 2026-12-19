import assert from 'node:assert/strict';
import { test } from 'node:test';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

async function readDist(relative) {
  return readFile(join(DIST, relative), 'utf8');
}

/** 从 HTML 里抓出所有 /_astro/ 静态资源引用（样式、脚本、图片）。 */
function astroAssets(html) {
  return [...new Set([...html.matchAll(/\/_astro\/[\w.-]+\.(?:css|js|webp|woff2?|avif|png|svg)/g)].map((m) => m[0]))];
}

async function exists(absolutePath) {
  try {
    await access(absolutePath);
    return true;
  } catch {
    return false;
  }
}

test('示范页引用的 /_astro 资源全部存在', async () => {
  const html = await readDist('docs/syntax/music-player/index.html');
  const assets = astroAssets(html);
  assert.ok(assets.length > 0, '示范页没有引用任何 /_astro 资源');

  const kinds = (extension) => assets.filter((asset) => asset.endsWith(extension));
  assert.ok(kinds('.css').length > 0, '示范页没有样式表');
  assert.ok(kinds('.js').length > 0, '示范页没有脚本');
  assert.ok(kinds('.webp').length > 0, '示范页封面没有转成 webp');

  for (const asset of assets) {
    assert.ok(await exists(join(DIST, asset)), `${asset} 不存在于 dist`);
  }
});

test('歌曲卡封面确实是 webp 且可访问', async () => {
  const html = await readDist('docs/syntax/music-player/index.html');
  const covers = [...new Set([...html.matchAll(/\/_astro\/demo-cover[\w.-]*\.webp/g)].map((m) => m[0]))];
  assert.ok(covers.length > 0, '两张示范封面没有输出 webp');
  for (const cover of covers) {
    assert.ok(await exists(join(DIST, cover)), `${cover} 不存在于 dist`);
  }
});

test('音乐外链图标从 public 原样进入产物', async () => {
  for (const icon of ['icons/qq-music.svg', 'icons/wangyiyun.svg']) {
    assert.ok(await exists(join(DIST, icon)), `${icon} 不存在于 dist`);
  }
});

test('无导图无彩带的页面不加载 markmap-view 与 canvas-confetti', async () => {
  const html = await readDist('docs/year4/mc/lecture-1/index.html');
  assert.ok(!html.includes('markmap-view'), '移动通信第一讲直接加载了 markmap-view');
  assert.ok(!html.includes('canvas-confetti'), '移动通信第一讲直接加载了 canvas-confetti');
});

test('普通文章页的样式与脚本同样存在', async () => {
  for (const relative of ['docs/year4/mc/lecture-1/index.html', 'docs/syntax/academic-containers/index.html']) {
    const html = await readDist(relative);
    const assets = astroAssets(html);
    assert.ok(assets.length > 0, `${relative} 没有引用 /_astro 资源`);
    for (const asset of assets) {
      assert.ok(await exists(join(DIST, asset)), `${relative} 引用了不存在的 ${asset}`);
    }
  }
});

/** 取正文里 alt 命中指定文案的 <img> 标签，找不到返回空串。 */
function imageTagByAlt(html, alt) {
  return new RegExp(`<img\\b[^>]*alt="${alt}"[^>]*>`).exec(html)?.[0] ?? '';
}

test('Markdown 图与原 HTML img 都编译成带 md3-note-image 的 webp', async () => {
  const html = await readDist('docs/syntax/markdown-guide/index.html');
  const sources = [];

  for (const alt of ['示意图', '暖色调示例图']) {
    const tag = imageTagByAlt(html, alt);
    assert.ok(tag, `正文缺少 alt="${alt}" 的图片`);
    assert.ok(tag.includes('md3-note-image'), `alt="${alt}" 的图片没有补 md3-note-image：${tag}`);

    const src = /\bsrc="([^"]+)"/.exec(tag)?.[1] ?? '';
    assert.match(src, /^\/_astro\/[\w.-]+\.webp$/, `alt="${alt}" 的图片没有编译成 webp：${src}`);
    assert.ok(!src.endsWith('.png'), `alt="${alt}" 的图片仍指向原始 png`);
    sources.push(src);
  }

  // 两张图来自不同源文件，产物必须是两个不同的 webp。
  assert.equal(new Set(sources).size, 2, '两张示例图共用了同一个 webp 产物');

  for (const src of sources) {
    const file = join(DIST, src);
    assert.ok(await exists(file), `${src} 不存在于 dist`);
    const buffer = await readFile(file);
    assert.equal(buffer.subarray(0, 4).toString('latin1'), 'RIFF', `${src} 不是 RIFF 容器`);
    assert.equal(buffer.subarray(8, 12).toString('latin1'), 'WEBP', `${src} 不是 webp 数据`);
  }

  // 正文图片不允许残留原始 png 地址。
  assert.equal(/<img\b[^>]*\bsrc="[^"]*\.png"/i.test(html), false, '正文仍残留指向 png 的 img');
});
