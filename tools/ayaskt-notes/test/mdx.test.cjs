'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const docs = (...parts) => path.resolve(__dirname, 'docs', ...parts);
const { before, test } = require('node:test');
const { tsImport } = require('tsx/esm/api');
const { projectComponents } = require('../src/mdx.cjs');

let processor, mdx, lyrics, courseIndex, buildLibrary, mindmap;
before(async () => {
  ({ createMarkdownProcessor: processor } = await import('@astrojs/markdown-remark'));
  mdx = (await import('remark-mdx')).default;
  lyrics = await tsImport('../../../src/lib/lyrics.ts', __filename);
  courseIndex = await tsImport('../../../src/lib/course-index.ts', __filename);
  ({ buildLibrary } = await tsImport('../../../src/lib/course-catalog.ts', __filename));
  mindmap = (await tsImport('../../../src/plugins/remark-mindmap.ts', __filename)).default;
});

async function render(source, index = () => assert.fail('普通预览不应扫描笔记库'), id = 'notes/current.mdx') {
  const warnings = [];
  const warn = (node, message) => warnings.push([node.position.start.line, message]);
  const project = () => (tree, file) => projectComponents(tree, file, { lyrics, courseIndex, buildLibrary, index, warn });
  const renderer = await processor({
    syntaxHighlight: false,
    remarkPlugins: [mdx, project, mindmap],
    rehypePlugins: [() => (_, file) => { file.data.astro.localImagePaths = []; }],
  });
  const { code } = await renderer.render(source, { fileURL: pathToFileURL(docs(id)) });
  return { code, warnings };
}

test('保留静态图片导入、标题语言、假名、译文插槽和歌曲正文，不加载音频', async () => {
  const { code, warnings } = await render([
    'import cover from "./attachments/demo.png";',
    '',
    '<LyricCover title="夜行" lang="ja" image={cover}>',
    '  <LyricLine original="夜空(よぞら)" translation="属性译文">',
    '    <span slot="translation">仰望<strong>星空</strong></span>',
    '  </LyricLine>',
    '</LyricCover>',
    '',
    '<LyricCard title="潮汐" lang="zh" albumCover={cover}>',
    '  <LyricLine original="潮汐" translation="Tide" />',
    '</LyricCard>',
    '',
    '<SongCard title="风" artist="作者" songId="123" audioUrl="https://example.com/track.wav" lyrics={`[00:01.00]晚风`}>',
    '  **歌曲笔记**',
    '</SongCard>',
  ].join('\n'));
  assert.deepEqual(warnings, []);
  assert.match(code, /<ruby>夜空<rt>よぞら<\/rt><\/ruby>/);
  assert.match(code, /仰望<strong>星空<\/strong>/);
  assert.match(code, /「夜行」/);
  assert.match(code, /《潮汐》/);
  assert.equal(code.match(/src="\.\/attachments\/demo.png"/g).length, 2);
  assert.match(code, /作者 · ID 123/);
  assert.match(code, /晚风/);
  assert.match(code, /<strong>歌曲笔记<\/strong>/);
  assert.doesNotMatch(code, /属性译文|<audio|track\.wav|import cover/);
});

test('多行 MindMap 由站点导图编译，彩带参数和示例开关状态可供预览交互', async () => {
  const { code, warnings } = await render([
    '<MindMap title="主线" source={`# 编码\n## 信道 Channel`} />',
    '<Confetti particleCount={45} spread={80} originY={0.4} />',
    '<ExpressiveSwitch checked disabled label="公式编号" description="实验" />',
  ].join('\n'));
  assert.deepEqual(warnings, []);
  assert.match(code, /<md3-mindmap/);
  assert.match(code, /data-mindmap-title="">主线/);
  assert.match(code, /data-mindmap-tree="">.*"children":\[\{"content":"[^"]*Channel/);
  assert.match(code, /data-confetti="" data-particle-count="45" data-spread="80" data-origin-y="0.4"/);
  assert.match(code, /role="switch" aria-checked="true" disabled/);
});

test('CourseIndex 复用博客的聚合、显式排序和缺失文档提示，一篇只取一次索引', async () => {
  let reads = 0;
  const { code, warnings } = await render([
    '<CourseIndex section="notes" category="数学" />',
    '<CourseIndex groups={[{title:"回顾", items:[{id:"notes/other.md", title:"复习题"}]}]} />',
    '<CourseIndex groups={[{title:"待补", items:[{id:"notes/missing.md"}]}]} />',
  ].join('\n'), async () => {
    reads++;
    return ['current.mdx', 'lesson.md', 'draft.md', 'other.md'].map(name => ({
      file: docs('notes', name), id: 'notes/' + name, href: '/docs/notes/' + name.split('.')[0],
      data: { title: name, section: 'notes', category: name === 'other.md' ? '其他' : '数学', draft: name === 'draft.md' },
    }));
  });
  assert.equal(reads, 1);
  assert.match(code, /href="\/docs\/notes\/lesson"/);
  assert.match(code, /回顾[\s\S]*复习题/);
  assert.doesNotMatch(code, /current\.mdx|draft\.md|other\.md/);
  assert.equal(warnings[0][0], 3);
  assert.match(warnings[0][1], /missing\.md/);
});

test('课程首页收录实际讲义，封面相对讲义路径解析', async () => {
  const files = ['index.mdx', 'part-1/lesson.md'].map(name => ({
    file: docs('year4', 'example', name), id: 'year4/example/' + name, href: '/docs/year4/example/' + name,
    data: { title: name, section: 'year4', cover: './attachments/example.png' },
  }));
  const { code, warnings } = await render('<CourseIndex />', async () => files, files[0].id);
  assert.deepEqual(warnings, []);
  assert.match(code, /part-1\/lesson\.md/);
  assert.match(code, /src="part-1\/attachments\/example.png"/);
});

test('MDX 的选择题保留字母编号和选项布局，丢弃无关属性', async () => {
  const { code, warnings } = await render([
    '<ol class="example-options" type="A" style="color: white">',
    '  <li>0</li>',
    '  <li>1</li>',
    '</ol>',
    '<div className="example-options"><div className="example-option">选项一</div></div>',
  ].join('\n'));
  assert.deepEqual(warnings, []);
  assert.match(code, /<ol type="A" class="example-options">/);
  assert.match(code, /<li>0<\/li>/);
  assert.match(code, /class="example-option">选项一/);
  assert.doesNotMatch(code, /style=/);
});

test('表达式、模块、展开属性、事件和未知标签均不会成为可执行代码', async () => {
  const { code, warnings } = await render([
    'import absent from "./not-a-real-module.js";',
    'export const run = globalThis.__previewEvaluated = true;',
    '',
    '<Confetti {...absent} particleCount={(globalThis.__previewEvaluated = true)} />',
    '<LyricLine original="&lt;img onerror=bad&gt;" />',
    '<Thing onClick={absent}>普通内容</Thing>',
    '<img src="javascript:bad" />',
    '<a href="javascript:bad">不安全的链接</a>',
    '{globalThis.__previewEvaluated = true}',
  ].join('\n'));
  assert.equal(globalThis.__previewEvaluated, undefined);
  assert.doesNotMatch(code, /<img|javascript:|__previewEvaluated|<Thing|onClick|absent/);
  assert.match(code, /普通内容/);
  assert.match(code, /不安全的链接/);
  assert.ok(warnings.length >= 4);
});
