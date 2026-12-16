import assert from 'node:assert/strict';
import { test } from 'node:test';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { compileMindMap } from '../src/lib/mindmap.server';
import remarkCodeMeta from '../src/plugins/remark-code-meta';
import remarkMindmap from '../src/plugins/remark-mindmap';

/**
 * 只看 `data.hName` / `data.hProperties`：这两个字段就是 mdast-util-to-hast 的渲染契约，
 * 不引入 to-hast 也能断言最终 DOM 结构。
 */
interface MdNode {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: MdNode[];
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
    hChildren?: unknown[];
  };
}

function propertiesOf(node: MdNode): Record<string, unknown> {
  return node.data?.hProperties ?? node.properties ?? {};
}

function tagOf(node: MdNode): string {
  return node.data?.hName ?? node.tagName ?? node.type;
}

function childrenOf(node: MdNode): MdNode[] {
  return [...(node.children ?? []), ...((node.data?.hChildren ?? []) as MdNode[])];
}

/** 深度优先收集节点，用来断言「零 raw」与「存在某个 data 属性」。 */
function walk(node: MdNode, visit: (node: MdNode) => void): void {
  visit(node);
  for (const child of childrenOf(node)) walk(child, visit);
}

function textOf(node: MdNode): string {
  if (typeof node.value === 'string') return node.value;
  return childrenOf(node).map(textOf).join('');
}

function process(markdown: string): MdNode {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMath)
    .use(remarkCodeMeta)
    .use(remarkMindmap);
  return processor.runSync(processor.parse(markdown)) as unknown as MdNode;
}

test('构建期用同一份宏表渲染公式，不产出 katex-error', () => {
  const { root } = compileMindMap({
    source: ['# 线性代数', '## $\\R^n$ 上的投影', '### 正交基 $\\{\\boldsymbol{e}_i\\}$'].join('\n'),
    title: '宏验证',
  });
  const html = JSON.stringify(root);

  assert.ok(html.includes('katex'), '公式没有在构建期渲染成 KaTeX 标记');
  assert.ok(!html.includes('katex-error'), '\\R 宏没有被 katexOptions 解析');
  // 第一个 `#` 标题就是根节点内容；CJK 在节点 HTML 里以数字实体保存。
  const decoded = html.replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)));
  assert.ok(root.content.length > 0, '根节点没有内容');
  assert.ok(decoded.includes('线性代数'), '根节点丢了第一个标题');
  assert.ok(root.children.length > 0);
});

test('html: false 把源码里的 script 转义成文本节点', () => {
  const { root } = compileMindMap({
    source: '# 安全\n## <script>alert(1)</script>',
  });
  const html = JSON.stringify(root);

  assert.ok(!html.includes('<script'), '原始 HTML 泄漏成了节点标记');
  assert.ok(html.includes('&lt;script&gt;'), '转义后的文本没有保留');
});

test('remark 插件把 mindmap 围栏换成 md3-mindmap 卡片且零 raw 节点', () => {
  const tree = process(['```mindmap CPS 复习总览', '# CPS', '## 数字调制', '```', ''].join('\n'));

  const cards: MdNode[] = [];
  const raws: MdNode[] = [];
  walk(tree, (node) => {
    if (tagOf(node) === 'md3-mindmap') cards.push(node);
    if (node.type === 'raw') raws.push(node);
  });

  assert.equal(cards.length, 1, '应当恰好产出一张导图卡片');
  assert.deepEqual(raws, [], '存在 raw 节点，MDX 管线会报错');

  const card = cards[0];
  assert.deepEqual(propertiesOf(card).className, ['md3-mindmap']);
  assert.equal(propertiesOf(card).dataState, 'idle');

  let treeSpan: MdNode | undefined;
  let titleSpan: MdNode | undefined;
  const formats: string[] = [];
  const leftovers: string[] = [];
  walk(card, (node) => {
    const properties = propertiesOf(node);
    if (properties.dataMindmapTree !== undefined) treeSpan = node;
    if (properties.dataMindmapTitle !== undefined) titleSpan = node;
    if (properties.dataMindmapFallback !== undefined) leftovers.push('data-mindmap-fallback');
    if (tagOf(node) === 'details') leftovers.push('details');
    if (typeof properties.dataExportFormat === 'string') formats.push(properties.dataExportFormat);
  });

  assert.ok(titleSpan, '缺少 data-mindmap-title 的标题节点');
  assert.equal(textOf(titleSpan!).trim(), 'CPS 复习总览');
  // 兜底块整体移除后，卡片里不该再有 details 或查看原文的入口。
  assert.deepEqual(leftovers, [], '导图卡片里仍有兜底折叠块');
  assert.ok(!textOf(card).includes('查看导图原文'), '仍残留查看导图原文的文案');
  assert.deepEqual(formats, ['svg', 'png', 'pdf']);

  // 导图数据是纯文本 JSON，不做 Base64。
  assert.ok(treeSpan, '缺少 data-mindmap-tree 的数据节点');
  const payload = textOf(treeSpan!);
  assert.ok(payload.startsWith('{'), '导图数据不是 JSON 文本');
  assert.equal(JSON.parse(payload).content.includes('CPS'), true);
});

test('无标题围栏回落到占位标题，非 mindmap 代码块不受影响', () => {
  const tree = process(['```mindmap', '# 只有内容', '```', '', '```ts', 'const a = 1;', '```', ''].join('\n'));

  const titles: string[] = [];
  const codeLangs: string[] = [];
  walk(tree, (node) => {
    if (propertiesOf(node).dataMindmapTitle !== undefined) titles.push(textOf(node).trim());
    if (node.type === 'code') codeLangs.push(String((node as unknown as { lang?: string }).lang));
  });

  assert.deepEqual(titles, ['思维导图']);
  assert.deepEqual(codeLangs, ['ts']);
});
