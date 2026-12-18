import type { Heading, Root } from 'mdast';
import type { MdxJsxFlowElement, MdxJsxTextElement } from 'mdast-util-mdx-jsx';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkMdx from 'remark-mdx';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import remarkAlerts from '../plugins/remark-alerts';
import remarkCodeMeta, { getMindMapTitle } from '../plugins/remark-code-meta';
import { takeDocTitle } from '../plugins/remark-doc-title';
import remarkHeadingIds from '../plugins/remark-heading-ids';
import remarkVitepressSyntax from '../plugins/remark-vitepress-syntax';
import { rubyBaseText } from './lyrics';

/** frontmatter 整段（含 BOM 与 `...` 收尾写法）。 */
const FRONTMATTER = /^\uFEFF?---[\t ]*\r?\n(?:[^\r\n]*\r?\n)*?(?:---|\.\.\.)[\t ]*(?:\r?\n|$)/;
/** `// [!code focus]`、`# [!code ++]` 之类的高亮指令。 */
const CODE_MARKERS = /[ \t]*(?:\/\/+|#)[ \t]*\[!code[^\]]*\][ \t]*/g;
/** `## 标题 {#custom-id}` 的花括号锚点。 */
const CUSTOM_ID = /\s*\{#[^}\n]*\}/g;
/** GitHub Alert 标记 `[!IMPORTANT]`。 */
const ALERT_MARKER = /\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi;
/**
 * MDX/HTML 标签：标签名必须是标识符形态，属性必须写成 `name` / `name="value"`，
 * 这样 `$a<b$ … $c>d$`、`f(x)<g(x)` 这类数学与正文不会被误当成标签整段删掉。
 */
const TAG = /<\/?[A-Za-z][\w.:-]*(?:\s+(?:[\w:@.-]+(?:=(?:"[^"<>]*"|'[^'<>]*'|[^\s<>"']+))?|\{[^<>]*\}))*\s*\/?>/g;
const FENCE_LINE = /^[ \t]{0,3}(?:`{3,}|~{3,})[^\n]*$/gm;
const ESM_LINE = /^[ \t]{0,3}(?:import|export)\b[^\n]*$/gm;

/** 只用来分隔语义块、本身不产出字符的节点。 */
const SPACERS = new Set([
  'paragraph', 'heading', 'blockquote', 'list', 'listItem',
  'table', 'tableRow', 'tableCell', 'emphasis', 'strong', 'delete',
  'link', 'linkReference', 'footnoteReference', 'containerDirective',
  'leafDirective', 'textDirective', 'thematicBreak',
]);

/**
 * 可检索的 JSX 属性白名单：只取作者直接写在标签上的字符串属性。
 * 组件在浏览器里渲染出的内容不在正文里，也不该进索引。
 */
const searchableProps: Record<string, readonly string[]> = {
  LyricCard: ['title', 'artist', 'albumCoverAlt'],
  LyricCover: ['title', 'artist', 'imageAlt'],
  LyricLine: ['original', 'translation'],
  SongCard: ['title', 'artist', 'album', 'lyricPreview', 'translationPreview', 'coverAlt'],
  MindMap: ['title', 'source'],
  CourseIndex: ['course'],
};

function stripFrontmatter(rawBody: string): string {
  return rawBody.replace(FRONTMATTER, '');
}

function stripTags(value: string): string {
  return value.replace(TAG, ' ');
}

/** 行内文本清洗：魔法注释、`{#id}`、Alert 标记都不进索引。 */
function cleanInlineText(value: string): string {
  return value.replace(CODE_MARKERS, ' ').replace(CUSTOM_ID, ' ').replace(ALERT_MARKER, ' ');
}

/** 代码块清洗：去掉高亮指令与 `import` / `export` 行，保留实现代码。 */
function cleanCode(value: string): string {
  return value.replace(CODE_MARKERS, ' ').replace(ESM_LINE, ' ');
}

/**
 * 插件组合：`.mdx` 额外挂 `remarkMdx`（需要解析 JSX 与 ESM），
 * 其余与站点渲染管线保持一致，保证提取出的文本和读者看到的内容同源。
 */
function createProcessor(isMdx: boolean) {
  const processor = unified().use(remarkParse).use(remarkMath).use(remarkGfm).use(remarkDirective);
  if (isMdx) processor.use(remarkMdx);
  return processor
    .use(remarkVitepressSyntax)
    .use(remarkHeadingIds)
    .use(remarkAlerts)
    .use(remarkCodeMeta);
}

const MDX_EXTENSION = /\.mdx$/i;
const MARKDOWN_EXTENSION = /\.mdx?$/i;
/** 调用方只给了 `doc.id`（没有扩展名）时，用这两个信号判断是不是 MDX。 */
const MDX_SIGNAL = /^[ \t]{0,3}(?:import|export)[ \t]|<[A-Z][\w.]*(?:\s[^<>]*)?>/m;

/** 依次尝试的解析模式：`.mdx` 只走 MDX，`.md` 只走 Markdown，未知则先猜 MDX。 */
function parseModes(sourcePath: string, body: string): boolean[] {
  const source = sourcePath.split(/[?#]/)[0] ?? '';
  if (MDX_EXTENSION.test(source)) return [true];
  if (MARKDOWN_EXTENSION.test(source)) return [false];
  return MDX_SIGNAL.test(body) ? [true, false] : [false];
}

/**
 * 遍历时只关心这几个字段：MDX 节点（`mdxjsEsm`、`mdxJsxFlowElement` 等）不在
 * `@types/mdast` 的联合类型里，用宽松结构避免逐类型断言。
 */
interface PlainNode {
  type: string;
  value?: unknown;
  alt?: string | null;
  lang?: string | null;
  meta?: string | null;
}

/** JSX 元素：流式与行内两种，属性结构一致。 */
type MdxJsxNode = MdxJsxFlowElement | MdxJsxTextElement;

function isMdxJsxElement(value: unknown): value is MdxJsxNode {
  if (!value || typeof value !== 'object') return false;
  const { type } = value as { type?: unknown };
  return type === 'mdxJsxFlowElement' || type === 'mdxJsxTextElement';
}

/**
 * 只取字符串字面量属性；`attr.value` 是对象说明作者写了表达式，
 * 这里绝不求值、解析或扫描任何 JS 表达式。
 */
function attrString(node: MdxJsxNode, name: string): string | undefined {
  for (const attr of node.attributes) {
    if (attr.type !== 'mdxJsxAttribute' || attr.name !== name) continue;
    if (typeof attr.value === 'string') return attr.value;
  }
  return undefined;
}

/**
 * 译文已经写成 `slot="translation"` 的子元素时，props 再取一次会重复计入。
 * 单独成块的 `<LyricLine>` 会把行内子元素包进段落，所以要往下逐层找。
 */
function translationSlot(node: MdxJsxNode): MdxJsxNode | undefined {
  const pending: unknown[] = [...node.children];
  while (pending.length) {
    const child = pending.pop();
    if (!child || typeof child !== 'object') continue;
    if (isMdxJsxElement(child) && attrString(child, 'slot') === 'translation') return child;
    const nested = (child as { children?: unknown }).children;
    if (Array.isArray(nested)) pending.push(...nested);
  }
}

/** 白名单属性文本：前后补空格防黏连，忽略空值与表达式属性。 */
function collectJsxText(node: MdxJsxNode): string {
  const name = node.name;
  if (!name) return '';
  const props: readonly string[] | undefined = searchableProps[name];
  if (!props?.length) return '';
  const skipTranslation = name === 'LyricLine' && translationSlot(node);
  const parts: string[] = [];
  for (const prop of props) {
    if (skipTranslation && prop === 'translation') continue;
    const raw = attrString(node, prop);
    if (!raw) continue;
    const text = (name === 'LyricLine' && prop === 'original' ? rubyBaseText(raw) : raw)
      .replace(/\s+/g, ' ')
      .trim();
    if (text) parts.push(` ${text} `);
  }
  return parts.join('');
}

/** 结构化取文本：ESM 与表达式整段丢弃，JSX 只取白名单属性与 children，公式取原始 value。 */
function collectAstText(tree: Root | Heading | MdxJsxNode): string {
  const parts: string[] = [];
  visit(tree, (node) => {
    const current = node as unknown as PlainNode;
    const value = typeof current.value === 'string' ? current.value : '';
    switch (current.type) {
      case 'yaml':
      case 'toml':
      case 'mdxjsEsm':
      case 'mdxFlowExpression':
      case 'mdxTextExpression':
      case 'definition':
        return SKIP;
      case 'text':
        parts.push(cleanInlineText(value));
        return;
      case 'inlineCode':
        parts.push(` ${value} `);
        return;
      case 'code': {
        parts.push(` ${cleanCode(value)} `);
        // 思维导图的标题只写在 info string 上，正文里看不到，这里补回来。
        if (current.lang === 'mindmap') {
          const title = getMindMapTitle(current.meta);
          if (title) parts.push(` ${title} `);
        }
        return;
      }
      case 'math':
      case 'inlineMath':
        parts.push(` ${value} `);
        return;
      case 'image':
      case 'imageReference':
        parts.push(` ${current.alt ?? ''} `);
        return;
      case 'html':
        parts.push(` ${stripTags(value)} `);
        return;
      case 'break':
        parts.push(' ');
        return;
      case 'mdxJsxFlowElement':
      case 'mdxJsxTextElement':
        // 只读白名单属性，不返回 SKIP：children 里的正文要继续遍历。
        parts.push(collectJsxText(node as unknown as MdxJsxNode));
        return;
      default:
        break;
    }
    if (SPACERS.has(current.type)) parts.push(' ');
  });
  return parts.join('');
}

/**
 * 最终清洗：清掉残留标记与多余空白，保证返回单行可检索文本。
 * `:::` 围栏只在正则兜底里剥离——AST 拼出的正文可能含 `:::` 代码，不能在这里整段删。
 */
function finalize(text: string): string {
  return text
    .replace(CODE_MARKERS, ' ')
    .replace(CUSTOM_ID, ' ')
    .replace(ALERT_MARKER, ' ')
    .replace(TAG, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function topLevelComponent(tree: Root, name: string) {
  return tree.children.find((node): node is MdxJsxFlowElement =>
    node.type === 'mdxJsxFlowElement' && node.name === name);
}

/** 首页独立配图和题记成对使用。专辑图、代码示例和段落里的插图都不充当课程封面。 */
function courseArtwork(tree: Root, index?: MdxJsxNode) {
  const card = topLevelComponent(tree, 'LyricCard');
  if (!card) return;
  const image = tree.children
    .flatMap(node => node.type === 'paragraph' && node.children.length === 1 ? node.children : [])
    .find(node => node.type === 'image' && !/^(?:[a-z]+:|\/\/|#)/i.test(node.url));
  if (image?.type !== 'image') return;

  const translations: string[] = [];
  const originals: string[] = [];
  visit(card, node => {
    if (!isMdxJsxElement(node) || node.name !== 'LyricLine') return;
    const slot = translationSlot(node);
    const translation = slot ? finalize(collectAstText(slot)) : attrString(node, 'translation')?.trim();
    const original = attrString(node, 'original')?.trim();
    if (translation) translations.push(translation);
    if (original) originals.push(rubyBaseText(original));
  });
  const lines = translations.length ? translations : originals;
  if (!lines.length) return;
  const hide = index?.attributes.find(attr => attr.type === 'mdxJsxAttribute' && attr.name === 'hideCover')?.value;
  return {
    cover: image.url,
    coverAlt: image.alt?.trim() ?? '',
    note: finalize(lines.slice(0, 2).join(' ')).replace(/([，。！？]) /g, '$1'),
    hideCover: hide === null || (typeof hide === 'object' && hide.value.trim() === 'true'),
  };
}

/** 兜底：解析失败时用正则去 frontmatter、围栏、标签与标记，永远返回字符串。 */
function regexFallback(rawBody: string, sourcePath: string): string {
  const source = sourcePath.split(/[?#]/)[0] ?? '';
  const isMdx = MDX_EXTENSION.test(source)
    || (!MARKDOWN_EXTENSION.test(source) && MDX_SIGNAL.test(rawBody));
  let text = stripFrontmatter(rawBody)
    .replace(FENCE_LINE, ' ')
    .replace(ESM_LINE, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
    .replace(/^\s{0,3}>\s?/gm, ' ')
    .replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?/gm, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, ' $1 ')
    .replace(/:[a-zA-Z-]+\[([^\]]*)\]\{[^}]*\}/g, ' $1 ')
    .replace(/:::+[ \t]*[a-zA-Z-]*(?:\[([^\]]*)\])?/g, ' $1 ')
    .replace(/[`*]|~~/g, ' ');
  if (isMdx) text = text.replace(/\{[^{}\n]*\}/g, ' ').replace(TAG, ' ');
  return finalize(text);
}

/**
 * 把任意 Markdown / MDX 正文压成可检索纯文本。
 *
 * - 不 import 任何 `astro:*`，可以在 Astro 之外（脚本、测试）直接调用；
 * - 解析失败时退回正则清洗，返回值恒为字符串；
 * - JSX 只取 `searchableProps` 白名单里的字符串属性，表达式属性一概不求值；
 * - 数学节点输出其 LaTeX `value`，保留公式关键词用于搜索。
 */
export function extractDocPlainText(rawBody: string, sourcePath: string): string {
  return extractDocText(rawBody, sourcePath).text;
}

/** 同一棵语法树同时提供阅读统计和检索数据，延迟渲染的 MDX 不必再整篇编译来取标题。 */
export function extractDocText(rawBody: string, sourcePath: string, explicitTitle?: unknown): {
  text: string; headings?: string[]; title?: string; inlineIndex?: boolean;
  artwork?: ReturnType<typeof courseArtwork>;
} {
  const body = typeof rawBody === 'string' ? rawBody : '';
  const source = typeof sourcePath === 'string' ? sourcePath : '';
  const stripped = stripFrontmatter(body);
  if (!stripped.trim()) return { text: '', headings: [] };

  for (const isMdx of parseModes(source, stripped)) {
    try {
      const processor = createProcessor(isMdx);
      const tree = processor.runSync(processor.parse(stripped)) as Root;
      // 解析成功就以 AST 结果为准：即使没有可取文本也直接返回，不跌落正则兜底，
      // 否则兜底会把 ESM 行、JSX 属性当正文塞进索引。
      const title = takeDocTitle(tree, explicitTitle);
      const index = isMdx ? topLevelComponent(tree, 'CourseIndex') : undefined;
      const inlineIndex = Boolean(index);
      const artwork = /(?:^|\/)index\.mdx$/i.test(source) ? courseArtwork(tree, index) : undefined;
      const headings: string[] = [];
      visit(tree, 'heading', (node) => {
        // 对齐 Astro 渲染标题时的英文撇号，正文仍保留原文用于检索和字数统计。
        const title = finalize(collectAstText(node)).replace(/(\p{L})'(?=\p{L})/gu, '$1’');
        if (title) headings.push(title);
      });
      return { text: finalize(collectAstText(tree)), headings, title, inlineIndex, artwork };
    } catch {
      // 当前模式解析失败，换下一种；全部失败才落到正则兜底。
    }
  }
  return { text: regexFallback(body, source) };
}
