import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { getViteConfig } from 'astro/config';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { createServer } from 'vite';

test('空友链不渲染标题或占位，单条友链可独立渲染', async () => {
  // 只在进程内加载 .astro，不监听端口，也不启动内容同步或 HMR。
  const config = await getViteConfig({
    // noDiscovery 仍会预打包 Astro 指定的依赖，隔离缓存以免覆盖正在运行的开发服务。
    cacheDir: 'node_modules/.vite-home-components',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  }, { configFile: false, logLevel: 'silent' })({ mode: 'test', command: 'serve' });
  const server = await createServer(config);
  try {
    const { default: HomeFriends } = await server.ssrLoadModule('/src/components/HomeFriends.astro');
    const container = await AstroContainer.create();
    const empty = await container.renderToString(HomeFriends, { props: { friends: [] } });
    assert.equal(empty.trim(), '');
    const friends = [{ name: '学汇', href: 'https://study-hub.store/' }];
    const single = await container.renderToString(HomeFriends, { props: { friends } });
    assert.match(single, /aria-label="友情链接"/);
    assert.equal((single.match(/<a\b/g) ?? []).length, 1);
    assert.match(single, /aria-hidden="true">学<\/span>/);
  } finally {
    await server.close();
  }
});

test('标题使用 Google Sans Flex 的圆润轴，拉丁字不再使用文字棱纹', async () => {
  const component = await readFile(new URL('../src/components/DisplayTitle.astro', import.meta.url), 'utf8');
  const style = await readFile(new URL('../src/styles/display-title.css', import.meta.url), 'utf8');
  const tokens = await readFile(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
  assert.match(component, /@fontsource-variable\/google-sans-flex\/rond\.css/);
  assert.match(tokens, /--aw-font-expressive:\s*'Google Sans Flex Variable'/);
  assert.match(style, /\.display-title__latin\s*\{[^}]*var\(--aw-font-expressive\)[^}]*'ROND' 100/);
  assert.match(style, /from\s*\{[^}]*font-weight:\s*300;[^}]*'ROND' 0/);
  assert.match(style, /to\s*\{[^}]*font-weight:\s*780;[^}]*'ROND' 100/);
  assert.doesNotMatch(component + style, /background-clip:\s*text|repeating-linear-gradient|--ridge|--groove/i);
});

test('花名与卡片内部没有静态底板，笔记只在交互时显示状态色', async () => {
  const title = await readFile(new URL('../src/styles/display-title.css', import.meta.url), 'utf8');
  const home = await readFile(new URL('../src/styles/home.css', import.meta.url), 'utf8');
  const inner = /\.(?:display-title__words|home-update__notes|home-friend__identity|home-friend__logo|home-note__stats|home-note__code|home-monet__toolbar)\b/;
  for (const [, selector, declarations] of (title + home).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!inner.test(selector) || /::before|:hover|:active/.test(selector)) continue;
    assert.doesNotMatch(declarations, /\b(?:background(?:-color)?|border|box-shadow)\s*:/, selector);
  }
  assert.match(home, /\.home-update__notes a\s*\{[^}]*block-size:\s*32px/);
  assert.match(home, /\.home-update__notes a:hover\s*\{[^}]*currentColor 8%/);
});

test('首页禁止缩放，全站不使用旧展示字体或文字描边', async () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  for (const file of await readdir(src, { recursive: true })) {
    if (!/\.(astro|css|tsx?|jsx?)$/.test(file)) continue;
    const source = await readFile(join(src, file), 'utf8');
    assert.doesNotMatch(source, /bodoni|--aw-font-display-latin|text-stroke/i, file);
    if (file === 'styles/home.css') assert.doesNotMatch(source, /\bscale[XYZ3d]*\s*\(|\bzoom\s*:/i);
    if (file === 'pages/index.astro') assert.doesNotMatch(source, /compactStripeWidth/);
  }
});
