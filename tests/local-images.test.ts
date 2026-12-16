import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import type { Element, Root } from 'hast';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { VFile } from 'vfile';
import { element } from '../src/plugins/markup';
import rehypeProse from '../src/plugins/rehype-prose';
import remarkLocalImages, { resolveLocalImageUrl } from '../src/plugins/remark-local-images';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** 用仓库里真实存在的 PNG 做命中依据，测试不依赖构建产物。 */
const GUIDE = join(ROOT, 'src/content/docs/syntax/markdown-guide.md');
const DEMO_COVER = join(ROOT, 'src/content/docs/syntax/attachments/demo-cover.png');
const WARM_COVER = join(ROOT, 'src/content/docs/syntax/attachments/demo-cover-warm.png');

/** 临时目录只在本文件内使用，跑完整体删除。 */
const sandboxes: string[] = [];

test('测试夹具用的是仓库里真实存在的两张 PNG', () => {
  for (const file of [DEMO_COVER, WARM_COVER]) assert.ok(existsSync(file), `${file} 不存在`);
});

after(() => {
  for (const dir of sandboxes) rmSync(dir, { recursive: true, force: true });
});

function sandbox(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  sandboxes.push(dir);
  return dir;
}

interface MdNode {
  type: string;
  value?: string;
  url?: string;
  alt?: string;
  title?: string;
  identifier?: string;
  name?: string;
  children?: MdNode[];
  attributes?: { type?: string; name?: string; value?: unknown }[];
  data?: { hProperties?: Record<string, unknown> };
}

function parse(source: string, filePath: string, projectRoot: string, mdx = false): MdNode {
  const processor = unified().use(remarkParse);
  if (mdx) processor.use(remarkMdx);
  processor.use(remarkLocalImages, { projectRoot });
  // vfile 不接受空 path，测试「没有路径」时干脆不传。
  const file = new VFile({ value: source, ...(filePath ? { path: filePath } : {}) });
  return processor.runSync(processor.parse(file), file) as unknown as MdNode;
}

/** `.md` 管线：普通 Markdown + 原始 HTML。 */
function mdTree(source: string, filePath = GUIDE, projectRoot = ROOT): MdNode {
  return parse(source, filePath, projectRoot);
}

/** `.mdx` 管线：remark-mdx 把 JSX 解析成 mdxJsx* 节点。 */
function mdxTree(source: string, filePath = GUIDE, projectRoot = ROOT): MdNode {
  return parse(source, filePath, projectRoot, true);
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

function images(root: MdNode): MdNode[] {
  return findAll(root, (node) => node.type === 'image');
}

test('相对图片保持相对路径并留在 image 节点里', () => {
  const tree = mdTree('![示意图](./attachments/demo-cover.png)\n');

  const found = images(tree);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.url, './attachments/demo-cover.png');
  assert.equal(found[0]?.alt, '示意图');
});

test('省略 ./ 的相对地址补成显式相对路径', () => {
  const tree = mdTree('![封面](attachments/demo-cover.png)\n');

  assert.equal(images(tree)[0]?.url, './attachments/demo-cover.png');
});

test('根相对地址按 docs 目录映射成相对当前文档的路径', () => {
  const helper = resolveLocalImageUrl('/syntax/attachments/demo-cover.png', GUIDE, ROOT);
  assert.equal(helper, './attachments/demo-cover.png');

  const tree = mdTree('![封面](/syntax/attachments/demo-cover.png)\n');
  assert.equal(images(tree)[0]?.url, './attachments/demo-cover.png');
});

test('/images 根相对地址按 src/assets/images 映射', () => {
  const projectRoot = sandbox('md3-local-images-assets-');
  mkdirSync(join(projectRoot, 'src/assets/images'), { recursive: true });
  mkdirSync(join(projectRoot, 'src/content/docs/syntax'), { recursive: true });
  copyFileSync(DEMO_COVER, join(projectRoot, 'src/assets/images/demo-cover.png'));
  const filePath = join(projectRoot, 'src/content/docs/syntax/page.md');

  const helper = resolveLocalImageUrl('/images/demo-cover.png', filePath, projectRoot);
  assert.equal(helper, '../../../assets/images/demo-cover.png');

  const tree = mdTree('![封面](/images/demo-cover.png)\n', filePath, projectRoot);
  assert.equal(images(tree)[0]?.url, '../../../assets/images/demo-cover.png');
});

test('找不到真实文件的根相对地址保留原样', () => {
  assert.equal(resolveLocalImageUrl('/images/missing.png', GUIDE, ROOT), null);

  const tree = mdTree('![封面](/images/missing.png)\n');
  assert.equal(images(tree)[0]?.url, '/images/missing.png');
});

test('imageReference 就地展开成 image 且不改写 definition', () => {
  const tree = mdTree('![示意图][demo]\n\n[demo]: /syntax/attachments/demo-cover.png "封面标题"\n');

  const found = images(tree);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.url, './attachments/demo-cover.png');
  assert.equal(found[0]?.alt, '示意图');
  assert.equal(found[0]?.title, '封面标题');

  const definitions = findAll(tree, (node) => node.type === 'definition');
  assert.equal(definitions.length, 1);
  assert.equal(definitions[0]?.url, '/syntax/attachments/demo-cover.png');
});

test('原始 HTML 单图转成 image 并保留静态属性', () => {
  const tree = mdTree(
    '<p><img src="./attachments/demo-cover-warm.png" alt="暖色调示例图" width="640" height="360" class="demo wide" loading="eager" style="object-fit: cover"></p>\n',
  );

  const found = images(tree);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.url, './attachments/demo-cover-warm.png');
  assert.equal(found[0]?.alt, '暖色调示例图');
  assert.deepEqual(found[0]?.data?.hProperties, {
    width: '640',
    height: '360',
    className: ['demo', 'wide'],
    loading: 'eager',
    style: 'object-fit: cover',
  });
  assert.equal(findAll(tree, (node) => node.type === 'html').length, 0);
});

test('figure 里只有一张图时同样转成 image', () => {
  const tree = mdTree('<figure><img src="./attachments/demo-cover.png" alt="单图"></figure>\n');

  const found = images(tree);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.alt, '单图');
});

test('段落中间的独立 img 原地替换，前后文字保留', () => {
  const tree = mdTree('前文 <img src="./attachments/demo-cover.png" alt="行内"> 后文\n');

  const paragraphs = findAll(tree, (node) => node.type === 'paragraph');
  assert.equal(paragraphs.length, 1);
  const kinds = (paragraphs[0]?.children ?? []).map((child) => child.type);
  assert.deepEqual(kinds, ['text', 'image', 'text']);
});

test('强调等行内容器里原地换成 image，不再多包一层段落', () => {
  const tree = mdTree('**<img src="./attachments/demo-cover.png" alt="行内图">**\n');

  const paragraphs = findAll(tree, (node) => node.type === 'paragraph');
  assert.equal(paragraphs.length, 1, '行内替换不应多出段落');
  const strong = findAll(paragraphs[0]!, (node) => node.type === 'strong')[0];
  assert.ok(strong, '缺少 strong');
  assert.deepEqual((strong.children ?? []).map((child) => child.type), ['image']);
  assert.equal(strong.children?.[0]?.url, './attachments/demo-cover.png');
});

/** 手工构造只含一个 HTML 节点的树：`.md` 解析器不接受未加引号且含 `/` 的属性值。 */
function htmlTree(value: string, parent: 'paragraph' | 'root'): MdNode {
  const html: MdNode = { type: 'html', value };
  return { type: 'root', children: [parent === 'root' ? html : { type: 'paragraph', children: [html] }] };
}

/** 跳过解析，直接把现成树交给插件，只验证 transform 阶段。 */
function runOn(tree: MdNode, filePath = GUIDE, projectRoot = ROOT): MdNode {
  const processor = unified().use(remarkLocalImages, { projectRoot });
  const file = new VFile({ value: '', path: filePath });
  return processor.runSync(tree as never, file) as unknown as MdNode;
}

test('HTML 节点里的自闭合 img 不会把尾斜杠吞进 src', () => {
  const inline = runOn(htmlTree('<img src=./attachments/demo-cover.png/>', 'paragraph'));
  const inlineParagraph = inline.children?.[0];
  assert.equal(inlineParagraph?.type, 'paragraph', '行内容器不应再多包一层段落');
  assert.deepEqual(inlineParagraph?.children?.map((child) => child.type), ['image']);
  assert.equal(images(inline)[0]?.url, './attachments/demo-cover.png');

  // 块级位置仍然补一层段落，src 同样干净。
  const block = runOn(htmlTree('<img src=./attachments/demo-cover.png/>', 'root'));
  assert.equal(block.children?.[0]?.type, 'paragraph');
  assert.equal(images(block)[0]?.url, './attachments/demo-cover.png');
});

test('/images 前缀不借道 ../ 跨目录命中其它根目录', () => {
  // 这个地址字面上能落到 src/content/docs 里真实存在的文件，必须按越界拒绝。
  assert.equal(resolveLocalImageUrl('/images/../syntax/attachments/demo-cover.png', GUIDE, ROOT), null);

  const tree = mdTree('![越界](/images/../syntax/attachments/demo-cover.png)\n');
  assert.equal(images(tree)[0]?.url, '/images/../syntax/attachments/demo-cover.png');
});

test('复杂 HTML 与带图注的 figure 原样保留', () => {
  const complex = mdTree('<div class="gallery"><img src="./attachments/demo-cover.png" alt="x"></div>\n');
  assert.equal(images(complex).length, 0);
  assert.equal(complex.children?.[0]?.type, 'html');

  const captioned = mdTree(
    '<figure><img src="./attachments/demo-cover.png" alt="x"><figcaption>说明</figcaption></figure>\n',
  );
  assert.equal(images(captioned).length, 0);
  assert.equal(captioned.children?.[0]?.type, 'html');
});

test('MDX 的纯字面量 JSX img 转成 image 并保留静态属性', () => {
  const tree = mdxTree('<img src="./attachments/demo-cover.png" alt="深色" width="320" height="240" class="wide" />\n');

  const found = images(tree);
  assert.equal(found.length, 1);
  assert.equal(found[0]?.alt, '深色');
  assert.deepEqual(found[0]?.data?.hProperties, { width: '320', height: '240', className: ['wide'] });
  assert.equal(findAll(tree, (node) => node.type === 'mdxJsxFlowElement').length, 0);
});

test('MDX 的表达式属性与 spread 不转换', () => {
  const expression = mdxTree('<img src={cover} alt="封面" />\n');
  assert.equal(images(expression).length, 0);
  assert.equal(findAll(expression, (node) => node.type === 'mdxJsxFlowElement').length, 1);

  const spread = mdxTree('<img {...props} src="./attachments/demo-cover.png" />\n');
  assert.equal(images(spread).length, 0);
});

test('svg、gif 与非本地地址一律跳过', () => {
  const skipped = [
    './attachments/logo.svg',
    './attachments/anim.gif',
    'https://cdn.example.com/a.png',
    '//cdn.example.com/a.png',
    'data:image/png;base64,AAAA',
    'mailto:hi@example.com',
    '#anchor',
    './attachments/demo-cover.png#cover',
  ];

  for (const url of skipped) {
    const tree = mdTree(`![跳过](${url})\n`);
    assert.equal(images(tree)[0]?.url, url, `${url} 不应被改写`);
    assert.equal(resolveLocalImageUrl(url, GUIDE, ROOT), null, `${url} 不应命中本地解析`);
  }
});

test('语法糖 svg 与 gif 的 HTML img 保持原样', () => {
  const tree = mdTree('<img src="./attachments/logo.svg" alt="图标">\n');

  assert.equal(images(tree).length, 0);
  assert.equal(tree.children?.[0]?.type, 'html');
});

test('路径穿越既不越出项目根，也不改写真实存在的外部文件', () => {
  const sandboxRoot = sandbox('md3-local-images-root-');
  const projectRoot = join(sandboxRoot, 'project');
  mkdirSync(join(projectRoot, 'src/content/docs/syntax'), { recursive: true });
  // 真实文件放在项目根之外：只要越界就必须放弃。
  copyFileSync(DEMO_COVER, join(sandboxRoot, 'outside.png'));
  const filePath = join(projectRoot, 'src/content/docs/syntax/page.md');

  assert.equal(resolveLocalImageUrl('../../../../../outside.png', filePath, projectRoot), null);
  assert.equal(resolveLocalImageUrl('/images/../../../../outside.png', filePath, projectRoot), null);
  assert.equal(resolveLocalImageUrl('/../../outside.png', filePath, projectRoot), null);

  const tree = mdTree('![越界](../../../../../outside.png)\n', filePath, projectRoot);
  assert.equal(images(tree)[0]?.url, '../../../../../outside.png');
});

test('没有 vfile.path 时插件直接跳过', () => {
  const tree = mdTree('![封面](/syntax/attachments/demo-cover.png)\n', '');
  assert.equal(images(tree)[0]?.url, '/syntax/attachments/demo-cover.png');
});

test('Astro 内置 .md 管线把两种写法都收集成本地图片并补上正文类名', async () => {
  // 直接用 @astrojs/markdown-remark 的真实管线：用户插件排在 remarkCollectImages 之前。
  const processor = await createMarkdownProcessor({
    syntaxHighlight: false,
    image: { domains: [], remotePatterns: [] },
    remarkPlugins: [remarkLocalImages],
    rehypePlugins: [rehypeProse],
  });
  const source = [
    '![示意图](./attachments/demo-cover.png)',
    '',
    '<img src="./attachments/demo-cover-warm.png" alt="暖色调示例图" />',
    '',
  ].join('\n');

  const result = await processor.render(source, { fileURL: pathToFileURL(GUIDE) });
  assert.deepEqual(
    [...result.metadata.localImagePaths].sort(),
    ['./attachments/demo-cover-warm.png', './attachments/demo-cover.png'],
  );
  assert.equal([...result.code.matchAll(/__ASTRO_IMAGE_/g)].length, 2, '两张图没有都交给 Astro 优化');
  assert.equal([...result.code.matchAll(/md3-note-image/g)].length, 2, '正文图片没有都补上 md3-note-image');
});

test('正文 img 补 md3-note-image，组件封面类名跳过', () => {
  const tree: Root = {
    type: 'root',
    children: [
      element('p', {}, [element('img', { src: './attachments/demo-cover.png', alt: '示意图' })]),
      element('img', { src: '/x.webp', className: ['wide'] }),
      element('img', { src: '/x.webp', className: ['md3-song-card__cover'] }),
      element('img', { src: '/x.webp', className: ['timeline-card__cover'] }),
    ],
  };

  rehypeProse()(tree, new VFile({ path: 'src/content/docs/syntax/page.md' }));

  const [paragraph, plain, songCover, timelineCover] = tree.children as Element[];
  const inParagraph = paragraph?.children[0] as Element;
  assert.deepEqual(inParagraph.properties.className, ['md3-note-image']);
  assert.deepEqual(plain?.properties.className, ['wide', 'md3-note-image']);
  assert.deepEqual(songCover?.properties.className, ['md3-song-card__cover']);
  assert.deepEqual(timelineCover?.properties.className, ['timeline-card__cover']);
});

test('MDX 正文 img 用 JSX 的 class 属性补类名', () => {
  const tree: Root = {
    type: 'root',
    children: [element('img', { src: './attachments/demo-cover.png', className: ['wide'] })],
  };

  rehypeProse()(tree, new VFile({ path: 'src/content/docs/syntax/page.mdx' }));

  const image = tree.children[0] as Element;
  assert.equal(image.properties.class, 'wide md3-note-image');
  assert.equal(image.properties.className, undefined);
});
