import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'postcss';

const styles = new URL('../src/styles/', import.meta.url);

async function sheet(file: string) {
  return parse(await readFile(new URL(file, styles), 'utf8'), { from: file });
}

test('胶囊形变不从 9999px 起跳，指针吸附与触屏点击不闪直角', async () => {
  const animated = /var\(--aw-press-transition\)|border-radius\s+var\(--md3-fast-spring\)/;
  for (const file of ['academic.css', 'docs.css', 'home.css', 'mindmap.css', 'motion.css', 'shell.css']) {
    const css = await sheet(file);
    css.walkRules((rule) => {
      const hasSpring = rule.nodes.some((node) =>
        node.type === 'decl' && node.prop === 'transition' && animated.test(node.value));
      if (!hasSpring && !rule.selector.startsWith('.home-actions :is(')) return;
      rule.walkDecls('border-radius', (decl) => {
        assert.doesNotMatch(decl.value, /--md-sys-shape-corner-full|9999px/, `${file} ${rule.selector}`);
      });
    });
  }
  const cursor = await sheet('cursor.css');
  assert.match(cursor.toString(), /\.md3-cursor\.-active\s*\{[^}]*border-radius\s+[^,]*var\(--md-sys-motion-spring-fast-effects\)/);
  const home = await sheet('home.css');
  assert.match(home.toString(), /\.home-actions :is\(\.md3-button, \.md3-icon-button\)\s*\{[^}]*-webkit-tap-highlight-color:\s*transparent/);
});

test('指针坐标不触发布局或位置补间，换页先预置接管状态', async () => {
  const css = await sheet('cursor.css');
  const script = await readFile(new URL('../src/scripts/cursor.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(script, /\.style\.(?:top|left)\s*=/);
  assert.match(script, /cursor\.style\.translate\s*=/);
  assert.match(script, /newDocument\.documentElement\.classList\.toggle\('md3-custom-cursor'/);
  css.walkDecls('transition', (decl) => {
    assert.doesNotMatch(decl.value, /(?:^|,\s*)(?:all|top|left|translate)\b/);
  });
  assert.doesNotMatch(css.toString(), /html\.md3-custom-cursor\s+\*/);
  assert.match(css.toString(), /::-webkit-scrollbar-thumb/);
});

test('学术正文沿用外层底色，定义和解答没有装饰竖线，题解相邻仍留 4px', async () => {
  const css = await sheet('academic.css');
  let bodies = 0;
  css.walkRules((rule) => {
    assert.doesNotMatch(rule.selector, /(?:\.md3-academic(?:__body)?|\[data-academic=['"]?definition['"]?\])::?before\b/);
    if (!rule.selectors.some((selector) => /\.md3-academic__body(?:$|[:.\[])/.test(selector))) return;
    bodies++;
    rule.walkDecls(/^(?:background(?:-.*)?|border-radius|box-shadow)$/, (decl) => {
      assert.fail(`${rule.selector} 不应设置 ${decl.prop}`);
    });
  });
  assert.ok(bodies > 0, '未找到学术正文样式');
  assert.match(css.toString(), /\[data-academic='stem'\]:has\(\+ \[data-academic='solution'\]\)\s*\{[^}]*margin-block-end:\s*4px/);
  assert.match(css.toString(), /\[data-academic='stem'\] \+ \[data-academic='solution'\]\s*\{[^}]*margin-block-start:\s*4px/);
});

test('全站样式不使用左侧装饰边框', async () => {
  // 只放行指定选择器的指定声明，避免整个文件成为盲区。
  const exceptions = new Set([
    // 独立的长虹玻璃调试页不参与本次改版。
    'fluted-glass.css aside border-left: 1px solid var(--line)',
    // 弹簧图表用起终点标尺测量过冲，强制配色也要看得见。
    'lab/race.css .lab-race__gate::before, .lab-race__gate::after border-inline-start: 2px dashed var(--md-sys-color-outline)',
    'lab/race.css .lab-race__gate::before, .lab-race__gate::after border-inline-start-color: CanvasText',
  ]);
  for (const file of await readdir(styles, { recursive: true })) {
    if (!file.endsWith('.css')) continue;
    const css = await sheet(file);
    css.walkDecls(/^border-(?:left|inline-start)(?:-|$)/i, (decl) => {
      const selector = decl.parent?.type === 'rule' ? decl.parent.selector.replace(/\s+/g, ' ') : '';
      const key = `${file} ${selector} ${decl.prop}: ${decl.value}`;
      assert.ok(exceptions.has(key), key);
    });
  }
  for (const dir of ['components', 'layouts', 'pages']) {
    const root = new URL(`../src/${dir}/`, import.meta.url);
    for (const file of await readdir(root, { recursive: true })) {
      if (!/\.(?:astro|tsx)$/.test(file)) continue;
      const source = await readFile(new URL(file, root), 'utf8');
      assert.doesNotMatch(source, /\bborder-?(?:left|inline-?start)(?:-?color|-?width|-?style)?\s*:/i, `${dir}/${file}`);
    }
  }
});

test('引用、工具栏、搜索结果和实验室内层区块不自带静态底板', async () => {
  const targets = {
    'docs.css': [
      '.docs-prose-body blockquote', '.md3-callout__body', '.md3-code-block__toolbar',
      '.md3-mermaid-header', '.md3-code-group__tabs', '.docs-toc-link', '.docs-sidebar-link',
    ],
    'course-index.css': ['.md3-course-index__media', '.md3-course-index__body', '.md3-course-index__arrow'],
    'lyrics.css': ['.md3-lyric-cover__frame'],
    'mindmap.css': ['.md3-mindmap__header', '.md3-mindmap__viewport'],
    'music.css': ['.md3-song-card__cover-frame', '.md3-song-card__extra'],
    'shell.css': ['.md3-search-body', '.md3-search-result', '.md3-rail-pane__empty'],
    'lab/base.css': ['.lab-section', '.lab-hero-controls'],
    'lab/colors.css': ['.lab-colors__card'],
    'lab/gallery.css': ['.lab-gallery__sector', '.lab-gallery__summary'],
    'lab/race.css': ['.lab-race__track'],
    'lab/type.css': ['.lab-type__track--emphasized', '.lab-type__prose code'],
  };
  for (const [file, selectors] of Object.entries(targets)) {
    const css = await sheet(file);
    css.walkRules((rule) => {
      if (!rule.selectors.some((selector) => selectors.includes(selector))) return;
      rule.walkDecls(/^(?:background(?:-.*)?|border|box-shadow)$/, (decl) => {
        assert.match(decl.value, /^(?:transparent|none|0)$/, `${file} ${rule.selector} ${decl}`);
      });
    });
  }
  const docs = (await sheet('docs.css')).toString();
  assert.doesNotMatch(docs, /(?:blockquote|\.docs-sidebar-link__highlight|\.docs-toc-list)::?(?:before|after)\b/);
  assert.match(docs, /\.docs-prose-body blockquote\s*\{[^}]*padding-inline-start:\s*1\.25em/);
});
