import assert from 'node:assert/strict';
import { test } from 'node:test';

// 对已运行的 Astro 开发服务做检查。静态构建不会经过 React Fast Refresh。
const home = new URL('/', process.env.ASTRO_DEV_URL || 'http://localhost:4321');

test('开发模式可以加载首页引用的样式和脚本模块', async () => {
  const response = await fetch(home);
  assert.equal(response.status, 200);
  const html = await response.text();
  const modules = Array.from(html.matchAll(/<script\b[^>]*\bsrc="(\/(?!\/)[^"]+)"/g),
    ([, src]) => src.replaceAll('&amp;', '&'));
  assert.ok(modules.includes('/src/styles/home.css'), '请确认目标地址是 MD3 的开发服务');
  assert.ok(modules.some(src => src.startsWith('/src/layouts/BaseLayout.astro?')), '缺少布局脚本');

  for (const src of modules) {
    const result = await fetch(new URL(src, home));
    const body = await result.text();
    assert.equal(result.status, 200, `${src} 返回 ${result.status}，${body.slice(0, 300)}`);
    assert.match(result.headers.get('content-type') ?? '', /javascript/, src);
    assert.ok(body.trim(), `${src} 模块为空`);
  }
});

test('开发模式可以加载首页长虹玻璃渲染器引用的着色器', async () => {
  // 入口脚本即使返回 200，Vite 的预打包依赖仍可能因缓存被覆盖而返回 504。
  const renderer = await fetch(new URL('/src/scripts/fluted-glass/renderer.ts', home));
  assert.equal(renderer.status, 200);
  const shader = (await renderer.text()).match(/\bfrom\s+['"]([^'"]*paper-design[^'"]*)['"]/)?.[1];
  assert.ok(shader, '未找到 Paper 着色器模块');
  const result = await fetch(new URL(shader, renderer.url));
  assert.equal(result.status, 200, `${shader} 返回 ${result.status} ${result.statusText}`);
  assert.match(result.headers.get('content-type') ?? '', /javascript/, shader);
});
