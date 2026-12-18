'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { catalog, sampleBody } = require('../src/catalog.cjs');

const get = id => catalog.find(entry => entry.id === id);
const example = id => sampleBody(get(id));

test('每个片段都有唯一的入口和可检索的中文说明', () => {
  for (const key of ['id', 'prefix']) {
    assert.equal(new Set(catalog.map(entry => entry[key])).size, catalog.length);
    for (const entry of catalog) assert.match(entry[key], /^[a-z][a-z0-9]*$/);
  }
  for (const entry of catalog) {
    for (const key of ['group', 'label', 'description']) {
      assert.match(entry[key], /\p{Script=Han}/u, entry.id);
    }
  }
});

test('去掉制表位和转义后，预览示例与插入内容一致', () => {
  for (const entry of catalog) {
    assert.ok(entry.body.endsWith('$0'), entry.id);
    let index = 0;
    let depth = 0;
    const expanded = entry.body.slice(0, -2).replace(
      /\\([\\$}])|\$\{(TM_SELECTED_TEXT|\d+):|[\\$}]/g,
      (token, escaped, name) => {
        if (escaped) return escaped;
        if (name) {
          if (name !== 'TM_SELECTED_TEXT') assert.equal(+name, ++index, entry.id);
          depth++;
        } else {
          assert.equal(token, '}', entry.id);
          assert.ok(--depth >= 0, entry.id);
        }
        return '';
      },
    );
    assert.equal(depth, 0, entry.id);
    assert.ok(index > 0, entry.id);
    assert.equal(expanded, sampleBody(entry), entry.id);
  }
});

test('选区可包进定义、例题、公式、图表和代码，TeX 与锚点保持原文', () => {
  for (const id of ['definition', 'exercise', 'solution', 'math', 'equation', 'boxed', 'code', 'mermaid', 'mindmap']) {
    assert.ok(get(id).body.includes('TM_SELECTED_TEXT:'), id);
  }
  assert.equal(get('math').inline, true);
  assert.equal(example('math'), '$x(t)$');
  assert.equal(example('equation'), '$$\nR=\\frac{k}{n}\n$$');
  assert.ok(example('aligned').includes('\\Var(X) &= \\E[(X-\\mu)^2] \\\\\n'));
  assert.ok(example('heading').endsWith(' {#trellis}'));
  assert.match(example('frontmatter'), /^---\ntitle: .+\n[\s\S]*\n---\n\n$/);
});

test('容器层级、提示块与代码组均使用站点支持的写法', () => {
  const directives = new Set();
  const alerts = new Set();
  for (const entry of catalog) {
    const stack = [];
    for (const line of sampleBody(entry).split('\n')) {
      const fence = line.match(/^(:{3,})\s*([\w-]+)?/);
      if (fence?.[2]) {
        directives.add(fence[2]);
        if (stack.length) assert.ok(fence[1].length < stack.at(-1).length, entry.id);
        stack.push(fence[1]);
      } else if (fence) {
        assert.equal(stack.pop(), line, entry.id);
      }
      const marker = line.match(/^> \[!([A-Z]+)\]/);
      if (marker) alerts.add(marker[1]);
    }
    assert.equal(stack.length, 0, entry.id);
  }
  assert.deepEqual(directives, new Set([
    'note', 'tip', 'important', 'warning', 'info', 'caution', 'danger', 'proof', 'theorem',
    'definition', 'stem', 'solution', 'details', 'code-group',
  ]));
  assert.deepEqual(alerts, new Set(['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']));
  assert.match(example('codegroup'), /^:::code-group\n```python[\s\S]*\n```mermaid[\s\S]*\n```\n:::$/);
});

test('MDX 专用模板与站点组件白名单一致，普通 Markdown 不插入组件', () => {
  const registry = readFileSync(path.resolve(__dirname, '../../../src/components/mdx/index.ts'), 'utf8');
  const registered = registry.match(/export const mdxComponents\s*=\s*\{([^}]+)\}/)[1];
  const names = registered.split(',').map(name => name.trim()).filter(Boolean);
  const components = new Set();
  for (const entry of catalog) {
    const tag = sampleBody(entry).match(/^<([A-Z]\w*)\b/);
    assert.equal(Boolean(tag), Boolean(entry.mdxOnly), entry.id);
    if (tag) components.add(tag[1]);
  }
  assert.deepEqual(components, new Set(names));
});
