'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { startWorker, docs, isProject, isNote } = require('../src/project.cjs');
const { catalog, sampleBody } = require('../src/catalog.cjs');

const root = path.resolve(__dirname, '../../..');
const note = name => path.join(root, docs, name);
const file = note('notes/preview-buffer.md');
let worker;
before(() => { worker = startWorker(root, process.execPath); });
after(() => worker.close());
const render = source => worker.request({ file, source });

test('只处理博客笔记，不把附件、维护文档和相似路径当作正文', async () => {
  assert.equal(isProject(root), true);
  assert.equal(isNote(root, note('notes/测试.mdx')), true);
  assert.equal(isNote(root, note('notes/attachments/x.md')), false);
  assert.equal(isNote(root, note('../docs-other/notes/x.md')), false);
  await assert.rejects(worker.request({ file: path.join(root, 'AGENTS.md'), source: '...' }), /笔记目录/);
});

test('真实配置可预览所有插入示例，包含 MDX、代码组、图表和数学宏', async () => {
  for (const item of catalog) {
    const result = await worker.request({ file, source: sampleBody(item), mdx: !!item.mdxOnly });
    assert.deepEqual(result.issues, [], item.id + ' ' + result.error);
    assert.doesNotMatch(result.code, /katex-error|__ASTRO_IMAGE_/);
    const marker = {
      definition: 'data-academic="definition"', exercise: 'data-academic="solution"', codegroup: 'role="tabpanel"',
      mermaid: 'data-mermaid-source', mindmap: 'data-mindmap-tree', mdxmindmap: 'data-mindmap-tree',
      aligned: 'katex-display', numbers: 'has-line-numbers', lyriccard: 'md3-lyric-line',
      confetti: 'data-confetti', coursegroups: 'notes-course', songcard: 'notes-song',
    }[item.id];
    if (marker) assert.ok(result.code.includes(marker), item.id);
  }
});

test('草稿使用内存内容，保留原行号、题头、站内链接和附件路径', async () => {
  const source = ['---','draft: true','---','','# 本地预览','','## 定义 {#def}', '',
    '![图](/syntax/attachments/demo-cover.png)', '', '[回顾](../syntax/index.md)', '', '$$', '\\E[X]', '$$'].join('\r\n');
  const result = await render(source);
  assert.equal(result.title, '本地预览');
  assert.equal(result.draft, true);
  assert.match(result.code, /id="def" data-source-line="7"/);
  assert.match(result.code, /data-source-line="13"/);
  assert.match(result.code, /href="\/docs\/syntax"/);
  assert.equal(result.images[0], fs.realpathSync(note('syntax/attachments/demo-cover.png')));
  assert.equal(fs.existsSync(file), false);
});

test('坏公式、重名锚点、错误 MDX、缺失链接与图片可定位且后续输入恢复', async () => {
  const bad = await render('# 标题\n\n$\\abcxyz$\n\n[链接](./missing.md)\n\n![图](./missing.png)');
  assert.deepEqual(bad.issues.map(issue => issue.line).sort(), [3, 5, 7]);
  const duplicate = await render('## A {#a}\n\n## B {#a}');
  assert.equal(duplicate.issues[0].line, 3);
  const mdx = await worker.request({ file: file + 'x', source: '## 章节\n\n<LyricCard>' });
  assert.ok(mdx.error);
  assert.ok((await render('---\ntitle: [\n---\n')).error);
  assert.deepEqual((await render('# 标题\n\n$\\R$')).issues, []);
});

test('索引复用站点 slug 规则，也返回待创建文件的 URL', async () => {
  const items = await worker.request({ op: 'index', files: [
    note('notes/汉字 ABC.md'), note('notes/汉字 ABC/index.mdx'), note('syntax/index.md'),
  ] });
  assert.equal(items[0].href, '/docs/notes/汉字-abc');
  assert.equal(items[1].href, items[0].href);
  assert.equal(items[2].href, '/docs/syntax');
  assert.ok(items[2].title);
});
