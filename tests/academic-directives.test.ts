import assert from 'node:assert/strict';
import { test } from 'node:test';
import remarkDirective from 'remark-directive';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import remarkCodeMeta from '../src/plugins/remark-code-meta';
import remarkMd3Directives from '../src/plugins/remark-md3-directives';
import remarkVitepressSyntax from '../src/plugins/remark-vitepress-syntax';

/**
 * 只看 `data.hName` / `data.hProperties`：这两个字段就是 mdast-util-to-hast 生成元素时
 * 读取的渲染契约，不引入 to-hast 也能断言最终 DOM 结构。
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

/** `element()` 直接产出的 hast 节点把属性放在 `properties`，`block()` 放在 `data.hProperties`。 */
function propertiesOf(node: MdNode): Record<string, unknown> {
  return node.data?.hProperties ?? node.properties ?? {};
}

function process(markdown: string): MdNode {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMath)
    .use(remarkDirective)
    .use(remarkVitepressSyntax)
    .use(remarkCodeMeta)
    .use(remarkMd3Directives);
  return processor.runSync(processor.parse(markdown)) as unknown as MdNode;
}

function tagOf(node: MdNode): string {
  return node.data?.hName ?? node.tagName ?? node.type;
}

function classesOf(node: MdNode): string[] {
  const value = propertiesOf(node).className;
  return Array.isArray(value) ? value.map(String) : [];
}

function propertyOf(node: MdNode, key: string): unknown {
  return propertiesOf(node)[key];
}

function childrenOf(node: MdNode): MdNode[] {
  // `block()` 的静态子节点写在 `data.hChildren` 里，`element()` 的子节点写在 `children`。
  return [...(node.children ?? []), ...((node.data?.hChildren ?? []) as MdNode[])];
}

function textOf(node: MdNode): string {
  if (typeof node.value === 'string') return node.value;
  return childrenOf(node).map(textOf).join('');
}

function findAll(root: MdNode, predicate: (node: MdNode) => boolean): MdNode[] {
  const found: MdNode[] = [];
  const walk = (node: MdNode) => {
    if (predicate(node)) found.push(node);
    for (const child of childrenOf(node)) walk(child);
  };
  walk(root);
  return found;
}

function findOne(root: MdNode, predicate: (node: MdNode) => boolean): MdNode | undefined {
  return findAll(root, predicate)[0];
}

function byClass(name: string) {
  return (node: MdNode) => classesOf(node).includes(name);
}

function academicKinds(root: MdNode): string[] {
  return findAll(root, (node) => ['definition', 'stem', 'solution'].includes(String(propertyOf(node, 'dataAcademic') ?? '')))
    .map((node) => String(propertyOf(node, 'dataAcademic')));
}

const HEADING = /^h[1-6]$/;

test('三冒号 definition 渲染成 div 卡片，英文胶囊不是标题元素', () => {
  const tree = process(':::definition\n离散熵 $H(X)$ 的定义。\n:::\n');
  const card = findOne(tree, byClass('md3-academic'));

  assert.ok(card, '缺少 .md3-academic 卡片');
  assert.equal(tagOf(card), 'div');
  assert.equal(propertyOf(card, 'dataAcademic'), 'definition');
  assert.equal(textOf(findOne(tree, byClass('md3-academic__kind'))!), 'DEFINITION');
  // 头部不再输出图形徽标，语义只由英文胶囊承担。
  assert.equal(findOne(tree, byClass('md3-academic__emblem')), undefined, 'definition 不应再有头部徽标');
  const header = findOne(tree, byClass('md3-academic__header'));
  assert.ok(header);
  // 不写标题时头部只剩一枚英文胶囊。
  assert.deepEqual(childrenOf(header).map((node) => classesOf(node)[0]), ['md3-academic__kind']);
  assert.deepEqual(academicKinds(tree), ['definition']);

  // 类型名必须是 span，否则会污染页面目录。
  assert.equal(findAll(tree, (node) => HEADING.test(tagOf(node))).length, 0);
});

test('四冒号 definition 的标题保留行内公式 AST，且不重复进正文', () => {
  const tree = process('::::definition[熵函数 $H(X)$]\n熵只依赖分布形状。\n::::\n');
  const title = findOne(tree, byClass('md3-academic__title'));

  assert.ok(title, '缺少 .md3-academic__title');
  assert.equal(tagOf(title), 'span');
  assert.equal(findOne(title, (node) => node.type === 'inlineMath')?.value, 'H(X)');
  assert.equal(textOf(title), '熵函数 H(X)');

  // 头部只有两段：英文胶囊在前，标题紧随其后。
  const header = findOne(tree, byClass('md3-academic__header'));
  assert.ok(header, '缺少 .md3-academic__header');
  assert.deepEqual(childrenOf(header).map((node) => classesOf(node)[0]), [
    'md3-academic__kind',
    'md3-academic__title',
  ]);
  assert.equal(textOf(childrenOf(header)[0]!), 'DEFINITION');
  assert.equal(findOne(header, byClass('md3-academic__emblem')), undefined);

  const body = findOne(tree, byClass('md3-academic__body'));
  assert.ok(body);
  assert.ok(!textOf(body).includes('熵函数'), '标题被重复渲染进了正文');
  assert.ok(textOf(body).includes('熵只依赖分布形状'));
  assert.deepEqual(academicKinds(tree), ['definition']);
});

test('stem 的编号胶囊保留行内 AST，正文里不再出现题号', () => {
  const tree = process('::::stem[L1-E1]\n设 $X$ 与 $Y$ 独立。\n::::\n');
  const label = findOne(tree, byClass('md3-academic__label'));

  assert.ok(label, '缺少 .md3-academic__label');
  assert.equal(tagOf(label), 'span');
  assert.equal(textOf(label), 'L1-E1');
  assert.equal(textOf(findOne(tree, byClass('md3-academic__kind'))!), '题目');
  // 题干头部不再输出图形徽标，只留中文胶囊与英文微标。
  assert.equal(findOne(tree, byClass('md3-academic__emblem')), undefined, 'stem 不应再有头部徽标');

  const group = findOne(tree, byClass('md3-academic__kicker-group'));
  assert.ok(group, '缺少题干微标组');
  const slots = childrenOf(group);
  // 微标组内部顺序固定：先「题目」胶囊，后 PROBLEM 微标。
  assert.deepEqual(slots.map((node) => classesOf(node)[0]), [
    'md3-academic__kind',
    'md3-academic__kicker',
  ]);
  assert.equal(textOf(slots[0]!), '题目');
  assert.equal(textOf(slots[1]!), 'PROBLEM');
  assert.equal(propertyOf(slots[1]!, 'ariaHidden'), 'true');

  // 头部两段：微标组在行首，题号胶囊在行尾。
  const header = findOne(tree, byClass('md3-academic__header'));
  assert.ok(header);
  assert.deepEqual(childrenOf(header).map((node) => classesOf(node)[0]), [
    'md3-academic__kicker-group',
    'md3-academic__label',
  ]);
  assert.ok(!textOf(findOne(tree, byClass('md3-academic__body'))!).includes('L1-E1'));
  assert.equal(propertyOf(findOne(tree, byClass('md3-academic'))!, 'dataAcademic'), 'stem');
});

test('solution 用原生 details + summary，默认折叠且没有 ARIA 伪装按钮', () => {
  const tree = process(':::solution[证明思路]\n由归纳法可得。\n:::\n');
  const details = findOne(tree, byClass('md3-details'));

  assert.ok(details, '缺少 details.md3-details');
  assert.equal(tagOf(details), 'details');
  assert.ok(classesOf(details).includes('md3-academic'));
  assert.equal(propertyOf(details, 'dataAcademic'), 'solution');
  assert.equal(propertyOf(details, 'open'), undefined, '解答不应默认展开');
  assert.equal(propertyOf(details, 'role'), undefined);
  assert.equal(propertyOf(details, 'ariaExpanded'), undefined);

  const summary = findOne(details, byClass('md3-details__summary'));
  assert.ok(summary);
  assert.equal(tagOf(summary), 'summary');
  assert.ok(classesOf(summary).includes('md3-academic__summary'));
  assert.equal(textOf(findOne(summary, byClass('md3-academic__kind'))!), '解答');
  assert.equal(textOf(findOne(summary, byClass('md3-academic__title'))!), '证明思路');

  const badge = findOne(summary, byClass('md3-academic__morph-badge'));
  assert.ok(badge, '缺少展开形变徽标');
  assert.equal(propertyOf(badge, 'ariaHidden'), 'true');
  assert.equal(badge.data?.hChildren?.length, 1);

  const statePill = findOne(summary, byClass('md3-academic__state-pill'));
  assert.ok(statePill, '缺少状态胶囊');
  assert.equal(propertyOf(statePill, 'ariaHidden'), 'true');
  assert.equal(textOf(statePill), '', '状态文案应当由 CSS 生成，节点本身留空');
  assert.ok(findOne(summary, byClass('md3-academic__summary-text')), '缺少 summary 文本槽');

  // summary 里不能嵌按钮，details 里也不能出现第二层可点击元素。
  assert.equal(findAll(details, (node) => tagOf(node) === 'button').length, 0);
  assert.equal(findAll(details, byClass('md3-academic__body')).length, 1);
});

test('三层嵌套（stem > solution > definition）全部展开', () => {
  const tree = process([
    ':::::stem[L2-E2]',
    '已知条件熵为零。',
    '',
    '::::solution',
    '解答正文。',
    '',
    ':::definition[条件熵]',
    '内层定义。',
    ':::',
    '::::',
    ':::::',
    '',
  ].join('\n'));

  assert.deepEqual(academicKinds(tree), ['stem', 'solution', 'definition']);
  const solution = findOne(tree, (node) => propertyOf(node, 'dataAcademic') === 'solution');
  assert.ok(findOne(solution!, (node) => propertyOf(node, 'dataAcademic') === 'definition'));
});

test('空方括号的 definition 与 stem 不输出空标题或空题号', () => {
  const definition = process(':::definition[]\n空标签定义。\n:::\n');
  assert.deepEqual(academicKinds(definition), ['definition']);
  assert.equal(findOne(definition, byClass('md3-academic__title')), undefined, 'definition[] 不应输出空标题');
  const definitionHeader = findOne(definition, byClass('md3-academic__header'));
  assert.ok(definitionHeader, '缺少 .md3-academic__header');
  assert.deepEqual(childrenOf(definitionHeader).map((node) => classesOf(node)[0]), ['md3-academic__kind']);

  const stem = process(':::stem[]\n空标签题干。\n:::\n');
  assert.deepEqual(academicKinds(stem), ['stem']);
  assert.equal(findOne(stem, byClass('md3-academic__label')), undefined, 'stem[] 不应输出空题号');
  const stemHeader = findOne(stem, byClass('md3-academic__header'));
  assert.ok(stemHeader, '缺少 .md3-academic__header');
  assert.deepEqual(childrenOf(stemHeader).map((node) => classesOf(node)[0]), ['md3-academic__kicker-group']);
});

test('code-group 里 mindmap 的标签标题取自由标题', () => {
  const markdown = [
    ':::code-group',
    '```mindmap CPS 复习总览',
    'mindmap',
    '  root((CPS))',
    '```',
    '```text title="容器骨架"',
    'definition / stem / solution',
    '```',
    ':::',
    '',
  ].join('\n');
  const tree = process(markdown);
  const tabs = findAll(tree, byClass('md3-code-group__tab'));

  assert.deepEqual(tabs.map(textOf), ['CPS 复习总览', '容器骨架']);
});

test('学术容器不产生 raw / html 节点', () => {
  const tree = process(':::definition\n正文\n:::\n\n:::solution\n解答\n:::\n');
  assert.equal(findAll(tree, (node) => node.type === 'html' || node.type === 'raw').length, 0);
});
