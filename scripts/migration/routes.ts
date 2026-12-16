/**
 * 迁移脚本的链接、锚点与重定向。
 *
 * 两件事严格分开：
 * - **锚点口径**（{@link collectHeadingIds}）走真实管线：`remark-parse` + GFM + 数学
 *   （`.mdx` 再加 `remark-mdx`）解析出 mdast，再交给 `@astrojs/markdown-remark` 的
 *   `rehypeHeadingIds` 生成 id。这样脚本算出的锚点和 Astro 构建页面上的 `id` 完全同源，
 *   包括重复标题的 `-1` 后缀与自定义 `{#id}`。同一套实现还有容错版
 *   {@link collectHeadingIdsSafe}：解析失败时只回报原因与行列号，方便一次跑完全部文档。
 * - **链接改写**（{@link rewriteDocLinks}）先在源仓库路径空间里解析目标文档，
 *   再换成新站的相对路径；解析不到目标文档或锚点时只写 `problems`，由调用方决定报错。
 *   没有扩展名的相对链接在源路径空间里补 `.md` / `.mdx` / `/index.md` 再找，找不到就
 *   保持原样、不写 `problems`。
 *
 * 所有输出都按确定顺序生成：标题按文档顺序，重定向表按 `from` 排序。
 */
import { rehypeHeadingIds } from '@astrojs/markdown-remark';
import GithubSlugger from 'github-slugger';
import type { Element, ElementContent, Root as HastRoot, Text as HastText } from 'hast';
import type { Heading, PhrasingContent, Root as MdastRoot } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { VFile } from 'vfile';
import { docHref, sourceToRoute } from '../../src/lib/doc-routes.ts';
import type { MigrationDoc } from './types.ts';

/** 一个标题的索引项。 */
export interface HeadingIndexEntry {
  /** 标题层级：1 到 6。 */
  readonly depth: number;
  /** 标题纯文本（折叠空白、去掉 `{#id}`），用于按链接文字回退匹配。 */
  readonly text: string;
  /** 与 Astro 构建一致的锚点 id。 */
  readonly id: string;
}

/** 一次 Markdown / MDX 解析失败的原因与位置。 */
export interface MarkdownParseFailure {
  /** 失败原因：解析器的 `reason`，没有时退回 `message`。 */
  readonly reason: string;
  /** 出错行号；解析器给出的不是有限数字时不带。 */
  readonly line?: number;
  /** 出错列号；解析器给出的不是有限数字时不带。 */
  readonly column?: number;
}

/** {@link rewriteDocLinks} 的结果。 */
export interface RewriteDocLinksResult {
  readonly body: string;
  /** 地址被改写的链接数量（含"同文档链接收成纯锚点"）。 */
  readonly links: number;
  /** 其中成功解析并改写的锚点数量（页内纯锚点只在 id 确实变了时才算一条）。 */
  readonly anchors: number;
  /** 解析不了的目标文档 / 锚点，供调用方汇总报错。 */
  readonly problems: string[];
}

/** {@link rewriteDocLinks} 的入参。 */
export interface RewriteDocLinksInput {
  /** 待改写的正文。 */
  readonly body: string;
  /** 当前文档。 */
  readonly currentDoc: MigrationDoc;
  /** 当前文档在新站里的目标路径（相对 docs 根，含扩展名）。 */
  readonly currentTargetPath: string;
  /** 源路径 → 文档。 */
  readonly docsBySourcePath: ReadonlyMap<string, MigrationDoc>;
  /** 文档 → 新站目标路径（相对 docs 根，含扩展名）。 */
  readonly targetPathOf: (doc: MigrationDoc) => string;
  /** 目标路径 → 该文档的标题索引；缺失表示还没有索引，锚点保持原样。 */
  readonly headingsByTarget: ReadonlyMap<string, readonly HeadingIndexEntry[]>;
  /** 正文来自 `.mdx` 时按 MDX 解析（允许 JSX 与表达式）。 */
  readonly mdx?: boolean;
}

/** 重定向表的一条：旧路由 → 新路由。 */
export interface RedirectEntry {
  readonly from: string;
  readonly to: string;
}

/** 标题末尾的自定义锚点，与站点 `remark-heading-ids` 的正则一致。 */
const TRAILING_HEADING_ID = /\{#([\p{L}\p{N}_-]{1,128})\}[ \t]*$/u;
/** Markdown 文档扩展名。 */
const MARKDOWN_EXTENSION = /\.mdx?$/i;
/** 带协议的外链（`https:`、`mailto:` 等）。 */
const PROTOCOL = /^[a-zA-Z][a-zA-Z\d+.-]*:/;
/** 解析错误上可能带行号的字段，按优先级排列（`place.start` 是 VFileMessage 的写法）。 */
const LINE_FIELDS = [
  'line',
  'place.line',
  'place.start.line',
  'position.line',
  'position.start.line',
  'loc.line',
] as const;
/** 解析错误上可能带列号的字段，顺序与 {@link LINE_FIELDS} 一致。 */
const COLUMN_FIELDS = [
  'column',
  'place.column',
  'place.start.column',
  'position.column',
  'position.start.column',
  'loc.column',
] as const;
/** 无扩展名链接里不该出现的字符：空白与 Markdown / HTML / 表格里的符号。 */
const UNEXPECTED_LINK_CHAR = /[\s<>"'`\\^{}|\[\]]/u;
/** 无扩展名链接的最后一段：非空且不含 `.`（带点的一律当资源或文件）。 */
const BARE_DOC_NAME = /^[^.]+$/u;

/* -------------------------------------------------------------------------------------------------
 * 标题索引
 * ---------------------------------------------------------------------------------------------- */

/** 造一个 hast 文本节点。 */
function hastText(value: string): HastText {
  return { type: 'text', value };
}

/** 造一个 hast 元素节点。 */
function hastElement(tagName: string, children: ElementContent[]): Element {
  return { type: 'element', tagName, properties: {}, children };
}

/** 判断节点是否带子节点（MDX 的 JSX 节点不在 mdast 联合类型里，用结构判断）。 */
function hasChildren(value: PhrasingContent): value is PhrasingContent & { children: PhrasingContent[] } {
  return Array.isArray((value as { children?: unknown }).children);
}

/**
 * 把标题里的行内内容转成 hast。
 *
 * 这套映射刻意和 `mdast-util-to-hast` 对齐：text → 文本、inlineCode → `code`、
 * inlineMath → `span`（Rehype/KaTeX 也会读其中的文本）、强调/链接 → 嵌套元素、
 * 图片 → 空 `img`、HTML → 不产出文本（HTML 标签不参与 slug）。
 */
function phrasingToHast(nodes: readonly PhrasingContent[]): ElementContent[] {
  const output: ElementContent[] = [];
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        output.push(hastText(node.value));
        break;
      case 'inlineCode':
        output.push(hastElement('code', [hastText(node.value)]));
        break;
      case 'inlineMath':
        output.push(hastElement('span', [hastText(node.value)]));
        break;
      case 'emphasis':
        output.push(hastElement('em', phrasingToHast(node.children)));
        break;
      case 'strong':
        output.push(hastElement('strong', phrasingToHast(node.children)));
        break;
      case 'delete':
        output.push(hastElement('del', phrasingToHast(node.children)));
        break;
      case 'link':
      case 'linkReference':
        output.push(hastElement('a', phrasingToHast(node.children)));
        break;
      case 'break':
        output.push(hastElement('br', []));
        break;
      case 'image':
      case 'imageReference':
        output.push(hastElement('img', []));
        break;
      default:
        // HTML、脚注引用、MDX JSX 等：有子节点就继续向下取文本，否则不贡献字符。
        if (hasChildren(node)) output.push(...phrasingToHast(node.children));
        break;
    }
  }
  return output;
}

/** 标题的纯文本：text / inlineCode / 公式取原文，HTML 与图片不产出字符。 */
function headingText(nodes: readonly PhrasingContent[]): string {
  const parts: string[] = [];
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
      case 'inlineCode':
      case 'inlineMath':
        parts.push(node.value);
        break;
      case 'break':
        parts.push(' ');
        break;
      case 'image':
      case 'imageReference':
      case 'html':
        break;
      default:
        // 强调、链接、脚注引用等：只为拿到里面的文字，节点本身不产生字符。
        if (hasChildren(node)) parts.push(headingText(node.children));
        break;
    }
  }
  return parts.join('').replace(TRAILING_HEADING_ID, '').replace(/\s+/gu, ' ').trim();
}

/** 解析出标题元素，并摘掉末尾的 `{#id}`（与站点的 remark-heading-ids 一致）。 */
function headingElement(node: Heading): Element {
  const children = phrasingToHast(node.children);
  let id: string | undefined;
  const last = children[children.length - 1];
  if (last && last.type === 'text') {
    const match = TRAILING_HEADING_ID.exec(last.value);
    const value = match ? match[1] : undefined;
    if (match && value) {
      id = value;
      last.value = last.value.slice(0, match.index).replace(/[ \t]+$/u, '');
      if (!last.value) children.pop();
    }
  }
  const element = hastElement(`h${node.depth}`, children);
  if (id) element.properties.id = id;
  return element;
}

/** 用真实管线解析正文；`mdx` 时额外挂 `remark-mdx`。 */
function parseMarkdown(markdown: string, mdx: boolean): MdastRoot {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
  if (mdx) processor.use(remarkMdx);
  return processor.runSync(processor.parse(markdown)) as MdastRoot;
}

/**
 * 收集标题 id，口径与 Astro 构建一致。
 *
 * 做法：`remark-parse` + GFM + 数学（`.mdx` 再加 `remark-mdx`）解析成 mdast，取出全部
 * heading 按文档顺序转成 hast，再交给真实的 `rehypeHeadingIds` —— 于是重复标题的 `-1`
 * 后缀、行内代码、公式、自定义 `{#id}` 全部按构建时的规则处理。解析失败会抛错，
 * 由 {@link collectHeadingIdsSafe} 兜住。
 */
function collectHeadings(markdown: string, mdx: boolean): HeadingIndexEntry[] {
  const tree = parseMarkdown(markdown, mdx);
  const headings: Heading[] = [];
  visit(tree, 'heading', (node: Heading) => {
    headings.push(node);
  });
  if (headings.length === 0) return [];

  const elements = headings.map((node) => headingElement(node));
  const root: HastRoot = { type: 'root', children: elements };
  const file = new VFile({ path: mdx ? 'migrated.mdx' : 'migrated.md', value: markdown });
  // 真实插件、真实 unified 运行阶段：只跑 transform，不经过 parse / compile。
  unified().use(rehypeHeadingIds).runSync(root, file);

  const records = file.data.astro?.headings ?? [];
  const entries: HeadingIndexEntry[] = [];
  headings.forEach((node, index) => {
    const record = records[index];
    const generated = record ? record.slug : undefined;
    const own = elements[index]?.properties.id;
    const id = typeof own === 'string' && own ? own : typeof generated === 'string' ? generated : '';
    if (!id) return;
    entries.push({ depth: node.depth, text: headingText(node.children), id });
  });
  return entries;
}

/** 读对象上的字段：解析错误来自外部，只能按结构判断。 */
function readField(value: unknown, key: string): unknown {
  if (typeof value !== 'object' || value === null) return undefined;
  return (value as Readonly<Record<string, unknown>>)[key];
}

/** 只接受有限数字，其余一律当没有。 */
function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** 按候选字段取第一个有限数字；`place.start.line` 这种嵌套字段按 `.` 逐层下钻。 */
function firstFiniteNumber(source: unknown, fields: readonly string[]): number | undefined {
  for (const field of fields) {
    let cursor: unknown = source;
    for (const key of field.split('.')) cursor = readField(cursor, key);
    const value = finiteNumber(cursor);
    if (value !== undefined) return value;
  }
  return undefined;
}

/**
 * 从解析异常里提取原因与位置。
 *
 * 原因优先取 VFileMessage / micromark 的 `reason`（它们的 `message` 会带位置前缀），退回
 * `message`。位置先看顶层的 `line` / `column`，再退回 `place.start`、`position.start` 与
 * acorn 表达式错误写在 `loc` 上的行列；取到的值不是有限数字时不写进结果。
 */
export function readParseFailure(error: unknown): MarkdownParseFailure {
  const rawReason = readField(error, 'reason') ?? readField(error, 'message');
  const reason = typeof rawReason === 'string' && rawReason.trim() ? rawReason.trim() : String(error);
  const position: { line?: number; column?: number } = {};
  const line = firstFiniteNumber(error, LINE_FIELDS);
  const column = firstFiniteNumber(error, COLUMN_FIELDS);
  if (line !== undefined) position.line = line;
  if (column !== undefined) position.column = column;
  return { reason, ...position };
}

/** 把行列号拼成 `（第 N 行第 M 列）`；只有一项就只写一项，都没有时为空串。 */
function failureLocation(failure: MarkdownParseFailure): string {
  const { line, column } = failure;
  if (line !== undefined && column !== undefined) return `（第 ${line} 行第 ${column} 列）`;
  if (line !== undefined) return `（第 ${line} 行）`;
  if (column !== undefined) return `（第 ${column} 列）`;
  return '';
}

/**
 * 收集标题 id 的容错版本：解析异常不外抛，改成返回 `failure`，此时 `headings` 是空数组。
 * 一次跑完整个仓库（`--dry-run`）时靠它把每篇的解析失败都收集齐。
 */
export function collectHeadingIdsSafe(
  markdown: string,
  options: { mdx?: boolean } = {},
): { headings: HeadingIndexEntry[]; failure?: MarkdownParseFailure } {
  try {
    return { headings: collectHeadings(markdown, options.mdx === true) };
  } catch (error) {
    return { headings: [], failure: readParseFailure(error) };
  }
}

/**
 * 收集标题 id；解析失败时抛错，消息里带上原因与行列号，便于定位是哪一篇。
 * 需要继续往下跑时用 {@link collectHeadingIdsSafe}。
 */
export function collectHeadingIds(markdown: string, options: { mdx?: boolean } = {}): HeadingIndexEntry[] {
  const { headings, failure } = collectHeadingIdsSafe(markdown, options);
  if (failure) throw new Error(`[routes] 解析标题失败：${failure.reason}${failureLocation(failure)}`);
  return headings;
}

/* -------------------------------------------------------------------------------------------------
 * 锚点解析
 * ---------------------------------------------------------------------------------------------- */

/**
 * 显式锚点映射：只用于 `early/EP/Lecture3.md` 的三条历史链接
 * （旧站 slug 与新版 github-slugger 结果不同，自动对齐不成立）。
 */
const EXPLICIT_ANCHORS: Readonly<Record<string, string>> = {
  'bl-bx-分支链接-分支交换': 'bl--bx-分支链接分支交换',
  'adds-加法-设置符号位': 'adds-加法设置符号位',
  'subs-减法-设置符号位': 'subs-减法设置符号位',
};

/** 归一化锚点：去前导 `#`、解百分号编码、折叠首尾空白。 */
function normalizeAnchor(raw: string): string {
  const trimmed = raw.trim().replace(/^#+/, '');
  if (!trimmed) return '';
  try {
    return decodeURIComponent(trimmed).trim();
  } catch {
    return trimmed;
  }
}

/** "数字前导 `_`" 的两种变体：去掉已有的、补上没有的。 */
function anchorVariants(value: string): string[] {
  const variants: string[] = [value];
  const withoutUnderscore = value.replace(/^_+(?=\d)/u, '');
  if (withoutUnderscore !== value) variants.push(withoutUnderscore);
  if (/^\d/u.test(value)) variants.push(`_${value}`);
  return [...new Set(variants)];
}

/** 链接文字 / 标题文本的比较形式：折叠空白、忽略大小写。 */
function comparableText(value: string): string {
  return value
    .replace(/<[^>]*>/gu, ' ')
    .replace(/[*_`~]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

/** 更宽松的比较形式：连标点与符号一起忽略，只留文字（旧站锚点常和标题差个连字符）。 */
function looseText(value: string): string {
  return value
    .replace(/<[^>]*>/gu, ' ')
    .replace(/[\s\p{P}\p{S}]/gu, '')
    .toLowerCase();
}

/** 唯一命中才采用：同时命中多个标题时返回 `undefined`，交给下一档口径继续试。 */
function uniqueHeading(
  headings: readonly HeadingIndexEntry[],
  predicate: (heading: HeadingIndexEntry) => boolean,
): HeadingIndexEntry | undefined {
  let found: HeadingIndexEntry | undefined;
  for (const heading of headings) {
    if (!predicate(heading)) continue;
    if (found) return undefined;
    found = heading;
  }
  return found;
}

/**
 * 把旧锚点解析成新站 id。
 *
 * 依次尝试：
 * 1. 精确命中：解码后的锚点本身，以及数字前导 `_` 的两种变体；
 * 2. 显式映射表 {@link EXPLICIT_ANCHORS}（三条历史链接的旧 slug 与新版结果不同）；
 * 3. 按链接文字回退：文本全等 → `github-slugger` 结果与 id 全等 → 忽略标点与空格后全等，
 *    每一档都只接受唯一命中。
 * 全部失配返回 `null`，由调用方记为问题。
 */
export function resolveAnchor(
  headings: readonly HeadingIndexEntry[],
  rawAnchor: string,
  linkText?: string,
): string | null {
  const anchor = normalizeAnchor(rawAnchor);
  if (!anchor || headings.length === 0) return null;

  const ids = new Set(headings.map((heading) => heading.id));
  for (const variant of anchorVariants(anchor)) {
    if (ids.has(variant)) return variant;
  }

  for (const variant of anchorVariants(anchor)) {
    const mapped = EXPLICIT_ANCHORS[variant];
    if (mapped) return mapped;
  }

  const text = linkText?.trim() ?? '';
  if (text) {
    const target = comparableText(text);
    if (target) {
      const matched = uniqueHeading(headings, (heading) => comparableText(heading.text) === target);
      if (matched) return matched.id;
    }
    // 手动目录常把链接文字写成标题的 slug 形式（空格换成连字符），直接比 id。
    const slugged = new GithubSlugger().slug(text);
    if (slugged) {
      const matched = uniqueHeading(headings, (heading) => heading.id === slugged);
      if (matched) return matched.id;
    }
    const loose = looseText(text);
    if (loose) {
      const matched = uniqueHeading(headings, (heading) => looseText(heading.text) === loose);
      if (matched) return matched.id;
    }
  }

  return null;
}

/* -------------------------------------------------------------------------------------------------
 * 链接改写
 * ---------------------------------------------------------------------------------------------- */

/** 链接地址在原文中的位置（`start` / `end` 是绝对偏移）。 */
interface Destination {
  readonly start: number;
  readonly end: number;
  readonly value: string;
}

/** 拆开的链接：路径部分、query（带 `?`）、锚点（不带 `#`）。 */
interface ParsedHref {
  readonly pathname: string;
  readonly query: string;
  readonly hash: string;
}

/** 把 href 拆成路径 / query / 锚点，保留原文顺序。 */
function parseHref(href: string): ParsedHref {
  const hashIndex = href.indexOf('#');
  const hash = hashIndex === -1 ? '' : href.slice(hashIndex + 1);
  const beforeHash = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const queryIndex = beforeHash.indexOf('?');
  const query = queryIndex === -1 ? '' : beforeHash.slice(queryIndex);
  const pathname = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  return { pathname, query, hash };
}

/** 尝试解百分号编码，失败按原文。 */
function decodePath(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 在一条链接的原文里定位目标地址（支持 `](url)` 与定义式 `[label]: url`）。 */
function locateDestination(raw: string): Destination | undefined {
  // 取最后一次 `](`：链接文字里嵌图片（`[![alt](img)](doc.md)`）时，外层链接才是目标。
  const inline = raw.lastIndexOf('](');
  const definition = raw.lastIndexOf(']:');
  let cursor = -1;
  if (inline !== -1) cursor = inline + 2;
  else if (definition !== -1) cursor = definition + 2;
  if (cursor === -1) return undefined;

  while (cursor < raw.length && /\s/u.test(raw[cursor] ?? '')) cursor += 1;
  if (raw[cursor] === '<') {
    const close = raw.indexOf('>', cursor + 1);
    if (close === -1) return undefined;
    return { start: cursor + 1, end: close, value: raw.slice(cursor + 1, close) };
  }
  let end = cursor;
  while (end < raw.length && !/[\s)]/u.test(raw[end] ?? '')) end += 1;
  if (end === cursor) return undefined;
  return { start: cursor, end, value: raw.slice(cursor, end) };
}

/** POSIX 路径分段（忽略空段与 `.`）。 */
function pathSegments(value: string): string[] {
  return value
    .replace(/\\/g, '/')
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.');
}

/** 以 `currentSourcePath` 所在目录为基准解析相对路径。 */
function resolveSourceTarget(currentSourcePath: string, relative: string): string {
  const segments = pathSegments(currentSourcePath);
  segments.pop();
  for (const segment of relative.replace(/\\/g, '/').split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }
  return segments.join('/');
}

/**
 * 计算两个文档目标路径之间的相对链接。
 * 同目录只写文件名（不带 `./`），跨目录用 `../`，扩展名原样保留。
 */
export function relativeDocLink(fromTargetPath: string, toTargetPath: string): string {
  const from = pathSegments(fromTargetPath);
  const to = pathSegments(toTargetPath);
  const fromDir = from.slice(0, -1);
  let common = 0;
  while (common < fromDir.length && common < to.length - 1 && fromDir[common] === to[common]) common += 1;
  const parts: string[] = [];
  for (let index = common; index < fromDir.length; index += 1) parts.push('..');
  for (let index = common; index < to.length; index += 1) parts.push(to[index] ?? '');
  return parts.join('/');
}

/** 链接文字（用于按标题文本回退匹配锚点）。 */
function linkText(node: unknown): string {
  const children = (node as { children?: unknown }).children;
  if (!Array.isArray(children)) return '';
  const collect = (value: unknown): string => {
    if (!value || typeof value !== 'object') return '';
    const current = value as { value?: unknown; children?: unknown };
    if (typeof current.value === 'string') return current.value;
    if (Array.isArray(current.children)) return current.children.map(collect).join('');
    return '';
  };
  return children.map(collect).join('').replace(/\s+/gu, ' ').trim();
}

/** 在标题索引里按目标路径查表，兼容"带扩展名"与"不带扩展名"两种键。 */
function lookupHeadings(
  headingsByTarget: ReadonlyMap<string, readonly HeadingIndexEntry[]>,
  targetPath: string,
): readonly HeadingIndexEntry[] | undefined {
  const direct = headingsByTarget.get(targetPath);
  if (direct) return direct;
  return headingsByTarget.get(targetPath.replace(MARKDOWN_EXTENSION, ''));
}

/** 在源路径空间里查文档：先精确匹配，再忽略大小写。 */
function lookupDoc(
  docsBySourcePath: ReadonlyMap<string, MigrationDoc>,
  caseInsensitive: ReadonlyMap<string, MigrationDoc>,
  sourcePath: string,
): MigrationDoc | undefined {
  return docsBySourcePath.get(sourcePath) ?? caseInsensitive.get(sourcePath.toLowerCase());
}

/** 判断路径是不是"无扩展名的文档链接"：无怪字符，最后一段非空且不含 `.`。 */
function isBareDocLink(pathname: string): boolean {
  if (UNEXPECTED_LINK_CHAR.test(pathname)) return false;
  const last = pathname.slice(pathname.lastIndexOf('/') + 1);
  return BARE_DOC_NAME.test(last);
}

/** 无扩展名链接的源路径候选：目录本身就是文档时也会命中，故原样保留一项。 */
function bareDocCandidates(resolved: string): string[] {
  return [resolved, `${resolved}.md`, `${resolved}.mdx`, `${resolved}/index.md`];
}

/** 同目录 / 子目录的相对链接补 `./`，已经以 `.` 开头的（`../`）不动。 */
function withDotSlash(value: string): string {
  return value.startsWith('.') ? value : `./${value}`;
}

/** 把一条链接的目标地址翻译成新站写法；返回 `undefined` 表示这条链接不动。 */
interface LinkRewrite {
  readonly href: string;
  readonly anchored: boolean;
}

/**
 * 把源仓库里的 `.md` / `.mdx` 跨文档链接改成新站的相对路径。
 *
 * - 外链、绝对路径、非 Markdown 链接（图片、PDF、目录）一律不动；
 * - 页内纯锚点 `#anchor` 先和当前文档的标题索引比对（手动目录的 `<a href="#...">` 写法
 *   就靠这一条）：命中别的 id 才改写成新锚点，命中自身或没有标题索引时保持原样，
 *   确实匹配不到才保留原锚点并写 `problems`；
 * - 同文档链接收成纯锚点 `#id`；
 * - 跨文档链接改成相对当前文档的新目标路径（带扩展名的沿用旧口径：同目录不带 `./`，
 *   跨目录用 `../`，扩展名原样保留）；
 * - 没有扩展名的相对文档链接（`./hitchcock`）先按源路径补 `.md`、`.mdx`、`/index.md`
 *   找到目标文档再改写（同目录写成 `./hitchcock.md`，保留锚点），找不到就当普通链接
 *   交回原样，不写 `problems`；
 * - 目标文档的锚点用 {@link resolveAnchor} 重写，解析不到就保留原锚点并写 `problems`。
 */
export function rewriteDocLinks(input: RewriteDocLinksInput): RewriteDocLinksResult {
  let tree: MdastRoot;
  try {
    tree = parseMarkdown(input.body, input.mdx === true);
  } catch {
    // MDX 解析失败（JSX 写坏了之类）时退回普通 Markdown，至少把普通链接处理掉。
    tree = parseMarkdown(input.body, false);
  }

  const problems: string[] = [];
  const edits: { start: number; end: number; text: string }[] = [];
  let links = 0;
  let anchors = 0;

  const caseInsensitive = new Map<string, MigrationDoc>();
  for (const doc of input.docsBySourcePath.values()) {
    const key = doc.sourcePath.toLowerCase();
    if (!caseInsensitive.has(key)) caseInsensitive.set(key, doc);
  }

  /**
   * 页内纯锚点（`#anchor`）：只和当前文档的标题索引比对。
   *
   * 没有标题索引时保持原样、不记问题；解析出的 id 与原文（解码后）一致时也不动它；
   * 解析到别的 id 才改写成新锚点；确实匹配不到时保留原锚点并写一条问题。
   */
  const rewriteInPageAnchor = (node: unknown, href: string): LinkRewrite | undefined => {
    const anchor = normalizeAnchor(href.slice(1));
    if (!anchor) return undefined;
    const headings = lookupHeadings(input.headingsByTarget, input.currentTargetPath);
    if (!headings || headings.length === 0) return undefined;

    const resolved = resolveAnchor(headings, anchor, linkText(node));
    if (!resolved) {
      problems.push(`锚点无法解析：${input.currentDoc.sourcePath} → ${href}`);
      return undefined;
    }
    // 已核验、且原锚点解码后就是构建出的 id：不改写。`anchors` 沿用既有口径，只统计被
    // 改写的锚点（见 RewriteDocLinksResult 与 tests/migration.test.ts 的断言），这里不计数。
    if (resolved === anchor) return undefined;
    return { href: `#${resolved}`, anchored: true };
  };

  const rewrite = (url: string, node: unknown): LinkRewrite | undefined => {
    const href = url.trim();
    if (!href || href.startsWith('/') || href.startsWith('//')) return undefined;
    if (href.startsWith('#')) return rewriteInPageAnchor(node, href);
    if (PROTOCOL.test(href)) return undefined;

    const parsed = parseHref(href);
    if (!parsed.pathname) return undefined;
    const withExtension = MARKDOWN_EXTENSION.test(parsed.pathname);
    if (!withExtension && !isBareDocLink(parsed.pathname)) return undefined;

    const decoded = decodePath(parsed.pathname);
    const resolved = resolveSourceTarget(input.currentDoc.sourcePath, decoded);
    let target: MigrationDoc | undefined;
    if (withExtension) {
      target = lookupDoc(input.docsBySourcePath, caseInsensitive, resolved);
      if (!target) {
        problems.push(`未找到链接目标文档：${input.currentDoc.sourcePath} → ${url}`);
        return undefined;
      }
    } else {
      // 无扩展名的链接可能只是站内路由：补扩展名找不到目标文档就交回原样，不算问题。
      target = bareDocCandidates(resolved)
        .map((candidate) => lookupDoc(input.docsBySourcePath, caseInsensitive, candidate))
        .find((doc) => doc !== undefined);
      if (!target) return undefined;
    }

    const text = linkText(node);
    const sameDoc = target.sourcePath === input.currentDoc.sourcePath;
    const targetPath = sameDoc ? input.currentTargetPath : input.targetPathOf(target);
    const headings = lookupHeadings(input.headingsByTarget, targetPath);

    let hash = '';
    let anchored = false;
    if (parsed.hash) {
      if (headings && headings.length > 0) {
        const resolvedAnchor = resolveAnchor(headings, parsed.hash, text);
        if (resolvedAnchor) {
          hash = `#${resolvedAnchor}`;
          anchored = true;
        } else {
          problems.push(`锚点无法解析：${input.currentDoc.sourcePath} → ${url}`);
          hash = `#${parsed.hash}`;
        }
      } else {
        hash = `#${parsed.hash}`;
      }
    }

    if (sameDoc) {
      if (!hash) return undefined;
      return { href: `${parsed.query}${hash}`, anchored };
    }

    const relative = relativeDocLink(input.currentTargetPath, targetPath);
    // 无扩展名链接补 `./`，与旧站写法同形；带扩展名的链接保持原有输出。
    const path = withExtension ? relative : withDotSlash(relative);
    return { href: `${path}${parsed.query}${hash}`, anchored };
  };

  const handle = (node: unknown, url: string, start: number, end: number): void => {
    const rewritten = rewrite(url, node);
    if (!rewritten) return;
    if (rewritten.href === url) {
      if (rewritten.anchored) anchors += 1;
      return;
    }
    edits.push({ start, end, text: rewritten.href });
    links += 1;
    if (rewritten.anchored) anchors += 1;
  };

  visit(tree, (node) => {
    if (node.type !== 'link' && node.type !== 'definition') return undefined;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) return undefined;
    const raw = input.body.slice(start, end);
    const destination = locateDestination(raw);
    if (!destination) {
      problems.push(`无法定位链接地址：${input.currentDoc.sourcePath} → ${node.url}`);
      return undefined;
    }
    handle(node, destination.value, start + destination.start, start + destination.end);
    return undefined;
  });

  return { body: applyEdits(input.body, edits), links, anchors, problems };
}

/** 按起点顺序应用编辑；重叠的后者丢弃。 */
function applyEdits(source: string, edits: readonly { start: number; end: number; text: string }[]): string {
  if (edits.length === 0) return source;
  const sorted = [...edits].sort((left, right) => left.start - right.start || left.end - right.end);
  let cursor = 0;
  let output = '';
  for (const edit of sorted) {
    if (edit.start < cursor) continue;
    output += source.slice(cursor, edit.start) + edit.text;
    cursor = edit.end;
  }
  return output + source.slice(cursor);
}

/* -------------------------------------------------------------------------------------------------
 * 重定向
 * ---------------------------------------------------------------------------------------------- */

/** 旧站路由：`/<源路径去掉扩展名>`，`index` / `README` 落成目录形式。 */
function legacyPath(doc: MigrationDoc): string {
  const segments = pathSegments(doc.sourcePath);
  const file = segments.pop() ?? '';
  const base = file.replace(MARKDOWN_EXTENSION, '');
  if (/^(?:index|readme)$/iu.test(base)) {
    return segments.length > 0 ? `/${segments.join('/')}` : '/';
  }
  return `/${[...segments, base].join('/')}`;
}

/**
 * 生成旧站 → 新站的重定向表。
 *
 * `from` 是旧路由 `/源路径（去扩展名）`，落地页（`index.md` / `README.md`）落成目录形式；
 * `to` 用 `src/lib/doc-routes` 的 `sourceToRoute` / `docHref` 口径，即 `/docs/<路由>`。
 * 结果按 `from` 升序、`from` 相同时按 `to` 升序，保证幂等写盘。
 */
export function buildRedirects(
  docs: readonly MigrationDoc[],
  targetPathOf: (doc: MigrationDoc) => string,
): RedirectEntry[] {
  const map = new Map<string, string>();
  for (const doc of docs) {
    const from = legacyPath(doc);
    const to = docHref(sourceToRoute(targetPathOf(doc)));
    const existing = map.get(from);
    if (existing === undefined || to < existing) map.set(from, to);
  }
  return [...map.entries()]
    .map(([from, to]): RedirectEntry => ({ from, to }))
    .sort((left, right) => {
      if (left.from !== right.from) return left.from < right.from ? -1 : 1;
      if (left.to !== right.to) return left.to < right.to ? -1 : 1;
      return 0;
    });
}
