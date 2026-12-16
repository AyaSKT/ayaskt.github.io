import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Root } from 'hast';
import remarkDirective from 'remark-directive';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { VFile } from 'vfile';
import rehypeHeadingAnchors from '../src/plugins/rehype-heading-anchors';
import { element } from '../src/plugins/markup';
import remarkHeadingIds from '../src/plugins/remark-heading-ids';
import remarkVitepressSyntax from '../src/plugins/remark-vitepress-syntax';

interface MdNode {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}

/** `.mdx` 管线：remarkMdx 先注册，vitepressSyntax 追加到 micromarkExtensions 末尾。 */
function mdxTree(source: string): MdNode {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMath)
    .use(remarkDirective)
    .use(remarkMdx)
    .use(remarkVitepressSyntax)
    .use(remarkHeadingIds);
  return processor.runSync(processor.parse(source)) as unknown as MdNode;
}

function textOf(node: MdNode): string {
  if (typeof node.value === 'string') return node.value;
  return (node.children ?? []).map(textOf).join('');
}

function findAll(root: MdNode, predicate: (node: MdNode) => boolean): MdNode[] {
  const found: MdNode[] = [];
  const walk = (node: MdNode) => {
    if (predicate(node)) found.push(node);
    for (const child of node.children ?? []) walk(child);
  };
  walk(root);
  return found;
}

function headings(root: MdNode): MdNode[] {
  return findAll(root, (node) => node.type === 'heading');
}

function headingId(node: MdNode): unknown {
  return node.data?.hProperties?.id;
}

test('.mdx 里 `## 标题 {#abc}` 得到固定锚点且不残留花括号', () => {
  const tree = mdxTree('## 标题 {#abc}\n\n正文。\n');
  const [heading] = headings(tree);

  assert.ok(heading);
  assert.equal(headingId(heading), 'abc');
  assert.equal(textOf(heading).trim(), '标题');
  assert.ok(!textOf(heading).includes('{#'));
});

test('.mdx 里行内公式与自定义锚点共存，公式保留 AST', () => {
  const tree = mdxTree('## 测试 $x$ {#foo}\n\n正文。\n');
  const [heading] = headings(tree);

  assert.ok(heading);
  assert.equal(headingId(heading), 'foo');
  assert.ok(!textOf(heading).includes('{#'));
  const math = findAll(heading, (node) => node.type === 'inlineMath');
  assert.equal(math.length, 1);
  assert.equal(math[0]?.value, 'x');
});

test('.mdx 里 `{1+1}` 仍然是表达式，不被锚点语法吃掉', () => {
  const tree = mdxTree('结果是 {1+1} 结束。\n');
  const expressions = findAll(tree, (node) => node.type === 'mdxTextExpression');

  assert.equal(expressions.length, 1);
  assert.equal(expressions[0]?.value, '1+1');
  assert.equal(findAll(tree, (node) => node.type === 'headingId').length, 0);
});

test('正文中间的 `{#id}` 回退成字面量文本', () => {
  const tree = mdxTree('正文 {#not-a-heading} 继续。\n');
  const paragraphs = findAll(tree, (node) => node.type === 'paragraph');

  assert.equal(paragraphs.length, 1);
  assert.ok(textOf(paragraphs[0]!).includes('{#not-a-heading}'));
  assert.equal(findAll(tree, (node) => node.type === 'headingId').length, 0);
});

test('自定义锚点保留作者写法，未被 slug 改写', () => {
  const tree = mdxTree('## 带空格与中文 标题 {#Academic_Anchor-1}\n');
  const [heading] = headings(tree);

  assert.ok(heading);
  assert.equal(headingId(heading), 'Academic_Anchor-1');
});

test('同一页面重复标题 id 时抛错并带上文件路径', () => {
  const tree: Root = {
    type: 'root',
    children: [
      element('h2', { id: 'dup' }, ['第一次']),
      element('h3', { id: 'dup' }, ['第二次']),
    ],
  };
  const transform = rehypeHeadingAnchors();

  assert.throws(
    () => transform(tree, new VFile({ path: 'src/content/docs/notes/dup.md' })),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /重复的标题 id "dup"/);
      assert.match(error.message, /src\/content\/docs\/notes\/dup\.md/);
      return true;
    },
  );
});

test('id 唯一时只给 h2–h4 追加锚点', () => {
  const tree: Root = {
    type: 'root',
    children: [
      element('h1', { id: 'one' }, ['一级']),
      element('h2', { id: 'two' }, ['二级']),
    ],
  };
  rehypeHeadingAnchors()(tree, new VFile({ path: 'src/content/docs/notes/ok.md' }));

  const [h1, h2] = tree.children;
  assert.ok(h1 && h1.type === 'element');
  assert.ok(h2 && h2.type === 'element');
  assert.equal(h1.children.length, 1);
  assert.equal(h2.children.length, 2);
  assert.equal(h2.children[1]?.type === 'element' ? h2.children[1].tagName : '', 'a');
});
