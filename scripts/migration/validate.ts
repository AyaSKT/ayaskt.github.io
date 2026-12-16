/**
 * 迁移结果的内存端到端校验器。
 *
 * 输入的是渲染完成、还没写盘的文档（`RenderedDoc`），输出一份可以直接落成
 * `migration/report.json` 的报告。全程不碰文件系统：已知资源与时间线统计由调用方传入，
 * 因此同一份输入永远得到同一份报告（问题按 level + docId + message 排序，
 * 解析失败按 docId + 行列 + 原因排序）。
 */
import katex from 'katex';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { katexOptions } from '../../src/config/math.ts';
import { sectionOrder, semesterOrder } from '../../src/config/site.ts';
import { collectHeadingIdsSafe, readParseFailure, resolveAnchor } from './routes.ts';
import type { HeadingIndexEntry } from './routes.ts';
import type { DocFormat, RenderedDoc } from './types.ts';

/** 一条校验问题。 */
export interface ValidationIssue {
  /** `error` 表示迁移结果不可发布；`warning` 只是需要注意。 */
  level: 'error' | 'warning';
  /** 出问题的目标文档 id；全局问题（例如时间线为空）不带。 */
  docId?: string;
  message: string;
}

/** 一篇文档的解析失败：记进报告，供 `--dry-run` 一次列全。 */
export interface ValidationParseError {
  /** 出问题的目标文档 id。 */
  docId: string;
  /** 源仓库路径；调用方没给或不适用时不带。 */
  sourcePath?: string;
  /** 出错行号；拿不到有限数字时不带。 */
  line?: number;
  /** 出错列号；拿不到有限数字时不带。 */
  column?: number;
  /** 解析器给出的失败原因。 */
  reason: string;
}

/** 报告里的计数。 */
export interface ValidationStats {
  docs: number;
  mdx: number;
  math: number;
  links: number;
  anchors: number;
  assets: number;
  groups: number;
  notes: number;
  covers: number;
  dateOverrides: number;
}

/** `validateMigration` 的返回值。 */
export interface ValidationReport {
  ok: boolean;
  stats: ValidationStats;
  issues: ValidationIssue[];
  /** 解析失败的文档清单；非空时 `ok` 一定为 false。 */
  parseErrors: ValidationParseError[];
}

/** `validateMigration` 的入参。 */
export interface ValidationInput {
  readonly docs: readonly RenderedDoc[];
  /** 已知可用的资源路径（相对 `src/content/docs`）；省略时跳过资源存在性校验。 */
  readonly knownAssets?: readonly string[];
  /** 时间线统计；给定时要求阶段数与篇目数都大于 0，封面与日期覆盖只用于计数。 */
  readonly timeline?: { groups: number; notes: number; covers?: number; dateOverrides?: number };
  /** 调用方在渲染阶段收集到的解析失败；与模块内发现的合并去重。 */
  readonly parseErrors?: readonly ValidationParseError[];
}

/** 只描述本模块用到的字段：visit 的回调因此不必依赖 mdast 的完整节点联合。 */
interface MdNode {
  type: string;
  value?: unknown;
  children?: readonly MdNode[];
}

/** 解析器最小形态：只用到 parse 与 runSync。 */
interface MarkdownPipeline {
  parse(value: string): unknown;
  runSync(tree: unknown): unknown;
}

/** frontmatter 必填的文本字段（与 `src/content.config.ts` 的 schema 对齐）。 */
const REQUIRED_TEXT_FIELDS = ['title', 'description', 'section', 'category', 'courseId'] as const;

/** 学段 → 允许的分区，逐条抄自 `src/content.config.ts`（那边依赖 `astro:content`，脚本里不能 import）。 */
const SEMESTER_SECTIONS: Readonly<Record<string, readonly string[]>> = {
  'year3-fall': ['year3'],
  'year3-spring': ['year3'],
  'year1-spring': ['early'],
  'year2-fall': ['early'],
  'year2-spring': ['early'],
};

/**
 * 迁移残留标记：旧站语法必须清干净，否则渲染出来就是字面量。
 * `:::` 容器的判定在 {@link checkContainerMarkers} 里单独做：新站本身支持容器语法。
 */
const RESIDUAL_MARKERS: readonly {
  readonly pattern: RegExp;
  readonly level: ValidationIssue['level'];
  readonly message: string;
}[] = [
  {
    pattern: /\u00a0[ \t]*\$\$/,
    level: 'error',
    message: '正文残留 U+00A0$$（不间断空格贴在公式块前）',
  },
  {
    pattern: /<!--\s*@include/i,
    level: 'error',
    message: '正文残留 <!--@include 引用',
  },
  {
    pattern: /<!--\s*omit from toc/i,
    level: 'error',
    message: '正文残留 <!-- omit from toc 注释',
  },
];

/** 新站 `remark-md3-directives` 支持的容器名；`.md` / `.mdx` 里可以原样保留。 */
const SUPPORTED_CONTAINERS: ReadonlySet<string> = new Set([
  'note',
  'tip',
  'info',
  'important',
  'warning',
  'danger',
  'caution',
  'theorem',
  'proof',
  'details',
  'code-group',
  'definition',
  'stem',
  'solution',
]);

/** Markdown 正文里不允许出现的标签：PascalCase 组件、`<v-*>`、脚本 / 样式 / 模板块。 */
const COMPONENT_TAG = /<\/?[A-Z][A-Za-z0-9]*(?:\s[^>\n]*)?\/?>/;
const RAW_HTML_BLOCK = /<\/?(?:script|style|template|v-[A-Za-z0-9-]+)\b[^>\n]*>/i;
/** 行首 import / export 语句（`.md` 里一律不允许，`.mdx` 只允许 import）。 */
const IMPORT_STATEMENT = /^[ \t]*import\s[^\n]*$/m;
const EXPORT_STATEMENT = /^[ \t]*export\s[^\n]*$/m;
/**
 * 泄露到公式外的 LaTeX 花括号：反斜杠命令后接 `{`（`\frac{`、`\begin{`、`\text{`、
 * `\mathbf{`），或者下划线、脱字符后接 `{`（`_{…}`、`^{…}`）。
 *
 * 普通花括号是合法 Markdown 正文（`{red, green, blue}` 这类集合写法很常见），
 * `.md` 不该为它报错；只有这几种写法说明公式的 `$` 定界符丢了、LaTeX 直接漏进正文。
 */
const LATEX_BRACE_RESIDUE = /(?:\\[A-Za-z]+|[_^])\s*\{/u;
/** 正文里的图片 / 附件引用。 */
const ATTACHMENT_REFERENCE = /\.\/attachments\/[^\s"'()<>\[\]]+/g;
/** 有扩展名的站内文档链接。 */
const DOC_LINK = /\.mdx?$/i;
/** 带协议（http:、mailto: 等）的外链。 */
const PROTOCOL = /^[a-zA-Z][a-zA-Z\d+.-]*:/;

const mdPipeline = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkDirective);
const mdxPipeline = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkDirective)
  .use(remarkMdx);

const PIPELINES: Readonly<Record<DocFormat, MarkdownPipeline>> = {
  md: mdPipeline as unknown as MarkdownPipeline,
  mdx: mdxPipeline as unknown as MarkdownPipeline,
};

// ---------------------------------------------------------------------------
// 文本工具
// ---------------------------------------------------------------------------

/** 反斜杠统一成 POSIX 分隔符，并去掉 `./` 前导。 */
function normalizePath(value: string): string {
  return value
    .replace(/\\/g, '/')
    .replace(/\/{2,}/g, '/')
    .replace(/^(?:\.\/)+/, '')
    .replace(/^\/+/, '')
    .trim();
}

/** 按码位比较，保证跨语言环境的排序一致。 */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 消息里引用一段原文：压平空白并截断。 */
function snippet(value: string, limit = 60): string {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

/** 错误 → 一句话原因。 */
function reasonOf(error: unknown): string {
  if (error instanceof Error) return snippet(error.message, 120);
  return snippet(String(error), 120);
}

/** 行列号后缀：`（第 N 行第 M 列）`，只有一项就只写一项，都没有时为空串。 */
function positionSuffix(line: number | undefined, column: number | undefined): string {
  if (line !== undefined && column !== undefined) return `（第 ${line} 行第 ${column} 列）`;
  if (line !== undefined) return `（第 ${line} 行）`;
  if (column !== undefined) return `（第 ${column} 列）`;
  return '';
}

/** 文档 id：`<targetBase>.<format>`，与 content collection 的 id 口径一致。 */
function docIdOf(doc: RenderedDoc): string {
  return `${doc.doc.targetBase}.${doc.format}`;
}

/** 去掉代码块、行内代码与公式，只留下需要做文本检查的散文部分。 */
function stripCodeAndMath(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]*\$/g, ' ');
}

/** 读节点上的字符串字段（`value` / `url` / `alt`）。 */
function stringField(node: { type: string }, field: string): string | undefined {
  const record = node as unknown as Readonly<Record<string, unknown>>;
  const value = record[field];
  return typeof value === 'string' ? value : undefined;
}

/** 把 `a/b/../c` 这种相对路径拼到 `fromId` 所在目录上；越出 docs 根返回 `undefined`。 */
function resolveRelative(fromId: string, pathname: string): string | undefined {
  const parts = [...fromId.split('/').slice(0, -1), ...pathname.split('/')];
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (stack.length === 0) return undefined;
      stack.pop();
      continue;
    }
    stack.push(part);
  }
  return stack.length > 0 ? stack.join('/') : undefined;
}

/** 宽容解码百分号转义；非法转义按原文使用。 */
function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// ---------------------------------------------------------------------------
// frontmatter
// ---------------------------------------------------------------------------

function checkFrontmatter(doc: RenderedDoc, docId: string, issues: ValidationIssue[]): void {
  const frontmatter = doc.frontmatter as unknown as Readonly<Record<string, unknown>>;

  for (const field of REQUIRED_TEXT_FIELDS) {
    const value = frontmatter[field];
    if (typeof value !== 'string' || !value.trim()) {
      issues.push({ level: 'error', docId, message: `frontmatter 缺少必填字段 ${field}` });
    }
  }

  const order = frontmatter['order'];
  if (typeof order !== 'number' || !Number.isFinite(order)) {
    issues.push({ level: 'error', docId, message: 'frontmatter.order 必须是有限数字' });
  }

  const sectionRaw = frontmatter['section'];
  const section = typeof sectionRaw === 'string' ? sectionRaw.trim() : '';
  if (section && !(sectionOrder as readonly string[]).includes(section)) {
    issues.push({
      level: 'error',
      docId,
      message: `frontmatter.section「${section}」不是合法分区（${sectionOrder.join(' / ')}）`,
    });
  }

  const semesterRaw = frontmatter['semester'];
  const semester = typeof semesterRaw === 'string' ? semesterRaw.trim() : '';
  if (!semester) return;
  if (!(semesterOrder as readonly string[]).includes(semester)) {
    issues.push({
      level: 'error',
      docId,
      message: `frontmatter.semester「${semester}」不是合法学段（${semesterOrder.join(' / ')}）`,
    });
    return;
  }
  const allowed = SEMESTER_SECTIONS[semester] ?? [];
  if (section && !allowed.includes(section)) {
    issues.push({
      level: 'error',
      docId,
      message: `semester「${semester}」只能用于 ${allowed.join(' / ')}，当前文档属于 ${section}`,
    });
  }
}

// ---------------------------------------------------------------------------
// 正文语法
// ---------------------------------------------------------------------------

/** 从 `start`（指向 `{`）开始找配对的 `}`；跳过字符串字面量，考虑嵌套。找不到返回 `-1`。 */
function matchBrace(value: string, start: number): number {
  let depth = 0;
  let quote = '';
  for (let index = start; index < value.length; index += 1) {
    const char = value[index];
    if (quote) {
      if (char === '\\') {
        index += 1;
        continue;
      }
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/**
 * 抹掉 `groups={[...]}`：`CourseIndex` 的分组数组是多行、带嵌套对象的字面量，
 * 只能按括号配对整段跳过，正则数不干净。
 */
function stripGroupsExpression(text: string): string {
  let output = '';
  let cursor = 0;
  for (const match of text.matchAll(/groups=\s*\{/g)) {
    const start = match.index ?? 0;
    if (start < cursor) continue;
    const open = start + match[0].length - 1;
    const close = matchBrace(text, open);
    if (close === -1) break;
    output += `${text.slice(cursor, start)}groups=`;
    cursor = close + 1;
  }
  return output + text.slice(cursor);
}

/** 正文里第一个未许可的花括号；`-1` 表示干净。 */
function firstBrace(value: string): number {
  return value.indexOf('{');
}

/** `.md`：正文必须是纯 Markdown，组件、LaTeX 花括号残留与 import 都不允许。 */
function checkMarkdownSyntax(docId: string, body: string, issues: ValidationIssue[]): void {
  const text = stripCodeAndMath(body);

  const tag = COMPONENT_TAG.exec(text)?.[0] ?? RAW_HTML_BLOCK.exec(text)?.[0];
  if (tag) {
    issues.push({
      level: 'error',
      docId,
      message: `.md 正文不允许组件标签：${snippet(tag)}`,
    });
  }

  const importStatement = IMPORT_STATEMENT.exec(text);
  if (importStatement) {
    issues.push({
      level: 'error',
      docId,
      message: `.md 正文不允许 import 语句：${snippet(importStatement[0])}`,
    });
  }

  // 普通花括号是合法 Markdown 正文，不报错；只拦截 LaTeX 花括号残留（公式丢了 `$` 定界符）。
  // `## 标题 {#anchor}` 与 `:::name{...}` 的属性也不会命中这条正则，不必先剥掉。
  const residue = LATEX_BRACE_RESIDUE.exec(text);
  if (residue) {
    issues.push({
      level: 'error',
      docId,
      message: `.md 正文残留 LaTeX 花括号：${snippet(text.slice(residue.index, residue.index + 60))}`,
    });
  }
}

/** `.mdx`：允许 import、`{__imgN}` 与 `groups={[...]}`，其余花括号表达式一律报错。 */
function checkMdxSyntax(docId: string, body: string, issues: ValidationIssue[]): void {
  const text = stripCodeAndMath(body);

  const exportStatement = EXPORT_STATEMENT.exec(text);
  if (exportStatement) {
    issues.push({
      level: 'error',
      docId,
      message: `.mdx 正文不允许 export 语句：${snippet(exportStatement[0])}`,
    });
  }

  const remaining = stripGroupsExpression(
    text
      .replace(/^[ \t]*import\s[^\n]*$/gm, '')
      .replace(/^[ \t]{0,3}:::[^\n]*$/gm, ' ')
      .replace(/\{__img\d+\}/g, '')
      .replace(/\{#[\p{L}\p{N}_-]+\}/gu, ''),
  );

  const brace = firstBrace(remaining);
  if (brace !== -1) {
    issues.push({
      level: 'error',
      docId,
      message: `.mdx 正文出现未许可的花括号表达式：${snippet(remaining.slice(brace, brace + 60))}`,
    });
  }
}

/** 检查旧站语法残留。 */
function checkResidualMarkers(docId: string, body: string, issues: ValidationIssue[]): void {
  for (const marker of RESIDUAL_MARKERS) {
    const match = marker.pattern.exec(body);
    if (!match) continue;
    issues.push({
      level: marker.level,
      docId,
      message: `${marker.message}：${snippet(match[0])}`,
    });
  }
  checkContainerMarkers(docId, body, issues);
}

/**
 * 检查 `:::` 容器。
 *
 * 迁移后的规范写法是 `::: name`（冒号后带空格），由 `remark-vitepress-syntax`
 * 接管，属于合法输出；没有空格的 `:::name` 会落到 `remark-directive`，
 * 只接受新站支持的容器名，其余说明旧站容器还没清洗。
 */
function checkContainerMarkers(docId: string, body: string, issues: ValidationIssue[]): void {
  for (const line of body.split('\n')) {
    const spaced = /^[ \t]{0,3}:::+[ \t]+([A-Za-z][\w-]*)/.exec(line);
    if (spaced) continue;
    const tight = /^[ \t]{0,3}:::([A-Za-z][\w-]*)/.exec(line);
    if (!tight) continue;
    const name = tight[1] ?? '';
    if (SUPPORTED_CONTAINERS.has(name)) continue;
    issues.push({
      level: 'error',
      docId,
      message: `旧站 ::: 容器未清洗（冒号后缺空格）：${snippet(line)}`,
    });
    return;
  }
}

// ---------------------------------------------------------------------------
// 解析与公式
// ---------------------------------------------------------------------------

/** 正文解析结果：成功给语法树，失败给原始异常（由调用方转成 {@link ValidationParseError}）。 */
interface ParseOutcome {
  readonly tree?: MdNode;
  readonly error?: unknown;
}

/** 解析正文；解析失败交出异常本身，由调用方记成 error。 */
function parseTree(body: string, format: DocFormat): ParseOutcome {
  const pipeline = PIPELINES[format];
  try {
    const tree = pipeline.parse(body) as MdNode;
    pipeline.runSync(tree);
    return { tree };
  } catch (error) {
    return { error };
  }
}

/** 用 KaTeX 逐个渲染公式；不经过 rehype-katex，直接调用 renderToString。 */
function checkMath(docId: string, tree: MdNode, issues: ValidationIssue[]): number {
  let count = 0;
  visit(tree, (node) => {
    if (node.type !== 'math' && node.type !== 'inlineMath') return;
    const value = stringField(node, 'value') ?? '';
    count += 1;
    if (!value.trim()) return;
    try {
      katex.renderToString(value, {
        ...katexOptions,
        throwOnError: true,
        // 每次都给一份新的宏表：避免一个文档里的 \def 影响下一篇。
        macros: { ...katexOptions.macros },
      });
    } catch (error) {
      const kind = node.type === 'math' ? '块级公式' : '行内公式';
      issues.push({
        level: 'error',
        docId,
        message: `${kind}无法渲染：${snippet(value)}：${reasonOf(error)}`,
      });
    }
  });
  return count;
}

// ---------------------------------------------------------------------------
// 资源与站内链接
// ---------------------------------------------------------------------------

interface LinkContext {
  readonly docId: string;
  /** 当前文档 id，资源与链接都相对它解析。 */
  readonly selfId: string;
  readonly knownAssets: ReadonlySet<string> | undefined;
  readonly docs: ReadonlyMap<string, RenderedDoc>;
  readonly headingCache: Map<string, readonly HeadingIndexEntry[] | null>;
  readonly issues: ValidationIssue[];
  /** 全局已登记的附件路径，既用来计数也用来去重告警。 */
  readonly assets: Set<string>;
  readonly counters: { links: number; anchors: number };
}

/** 资源引用 → docs 根相对路径；`undefined` 表示越界。 */
function resolveAsset(selfId: string, url: string): string | undefined {
  const withoutQuery = url.split('#')[0].split('?')[0];
  return resolveRelative(selfId, decode(withoutQuery));
}

/**
 * 资源键统一成「相对 docs 根」：调用方可能传仓库相对路径（`src/content/docs/...`），
 * 也可能传绝对路径，这里都剥掉前缀，保证与正文里的 `./attachments/...` 对得上。
 */
function assetKey(value: string): string {
  const posix = value.replace(/\\/g, '/');
  const marker = 'src/content/docs/';
  const index = posix.indexOf(marker);
  return normalizePath(index === -1 ? posix : posix.slice(index + marker.length));
}

/** 校验一条 `./attachments/...` 引用。 */
function checkAsset(context: LinkContext, url: string): void {
  const resolved = resolveAsset(context.selfId, url);
  if (!resolved) {
    context.issues.push({
      level: 'error',
      docId: context.docId,
      message: `附件路径越出 docs 根目录：${snippet(url)}`,
    });
    return;
  }
  const key = assetKey(resolved);
  if (context.assets.has(key)) return;
  context.assets.add(key);

  if (/\.thumb\.webp$/i.test(key)) {
    context.issues.push({
      level: 'warning',
      docId: context.docId,
      message: `缩略图不参与资源校验：${key}`,
    });
    return;
  }
  if (!context.knownAssets) return;
  if (context.knownAssets.has(key)) return;
  context.issues.push({
    level: 'error',
    docId: context.docId,
    message: `附件不存在于迁移产物：${key}`,
  });
}

/** 标题索引：交给 routes.ts 的 collectHeadingIdsSafe，解析失败返回 `null` 记成 warning。 */
function headingsOf(
  doc: RenderedDoc,
  cache: LinkContext['headingCache'],
): readonly HeadingIndexEntry[] | null {
  const id = docIdOf(doc);
  const cached = cache.get(id);
  if (cached !== undefined) return cached;
  const { headings, failure } = collectHeadingIdsSafe(doc.body, { mdx: doc.format === 'mdx' });
  if (failure) {
    cache.set(id, null);
    return null;
  }
  cache.set(id, headings);
  return headings;
}

/** 节点纯文本：链接文字用于锚点回退匹配。 */
function plainText(node: MdNode): string {
  const value = stringField(node, 'value');
  if (value) return value;
  if (!node.children) return '';
  return node.children.map((child) => plainText(child)).join('');
}

/** 校验一条相对 `.md` / `.mdx` 站内链接。 */
function checkDocumentLink(context: LinkContext, url: string, linkText: string): void {
  const href = url.trim();
  if (!href || href.startsWith('//') || href.startsWith('/') || href.startsWith('#')) return;
  if (PROTOCOL.test(href)) return;

  const hashIndex = href.indexOf('#');
  const anchor = hashIndex === -1 ? '' : href.slice(hashIndex + 1);
  const beforeHash = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const queryIndex = beforeHash.indexOf('?');
  const pathname = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  if (!pathname || !DOC_LINK.test(pathname)) return;

  context.counters.links += 1;
  const targetId = resolveRelative(context.selfId, decode(pathname));
  if (!targetId) {
    context.issues.push({
      level: 'error',
      docId: context.docId,
      message: `站内链接越出 docs 根目录：${snippet(href)}`,
    });
    return;
  }

  const target = context.docs.get(targetId);
  if (!target) {
    context.issues.push({
      level: 'error',
      docId: context.docId,
      message: `站内链接指向不存在的文档：${targetId}`,
    });
    return;
  }
  if (!anchor) return;

  context.counters.anchors += 1;
  const headings = headingsOf(target, context.headingCache);
  if (!headings) {
    context.issues.push({
      level: 'warning',
      docId: context.docId,
      message: `无法取出 ${targetId} 的标题索引，已跳过锚点校验`,
    });
    return;
  }
  if (resolveAnchor(headings, decode(anchor), linkText) !== null) return;
  context.issues.push({
    level: 'error',
    docId: context.docId,
    message: `锚点不存在：#${anchor}（目标 ${targetId}）`,
  });
}

/** 从正文里收集附件引用：AST 里的图片 + 去除代码后的原始文本（覆盖 MDX 的 JSX 属性）。 */
function checkBodyReferences(context: LinkContext, tree: MdNode, body: string): void {
  visit(tree, (node) => {
    if (node.type === 'image') {
      const url = stringField(node, 'url');
      if (url && url.startsWith('./attachments/')) checkAsset(context, url);
    }
    if (node.type === 'link') {
      const url = stringField(node, 'url');
      if (url) checkDocumentLink(context, url, plainText(node));
    }
    if (node.type === 'definition') {
      const url = stringField(node, 'url');
      if (url) checkDocumentLink(context, url, '');
    }
  });

  const prose = stripCodeAndMath(body);
  for (const match of prose.matchAll(ATTACHMENT_REFERENCE)) checkAsset(context, match[0]);
}

// ---------------------------------------------------------------------------
// 报告
// ---------------------------------------------------------------------------

/** 问题去重：同 level + docId + message 只留一条（同一缩略图在多篇里重复出现时很常见）。 */
function dedupeIssues(issues: readonly ValidationIssue[]): ValidationIssue[] {
  const seen = new Set<string>();
  const result: ValidationIssue[] = [];
  for (const issue of issues) {
    const key = `${issue.level}\u0000${issue.docId ?? ''}\u0000${issue.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(issue);
  }
  return result;
}

/** 排序：error 在前，然后 docId、message。 */
function sortIssues(issues: readonly ValidationIssue[]): ValidationIssue[] {
  return [...issues].sort(
    (a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1)
      || compareText(a.docId ?? '', b.docId ?? '')
      || compareText(a.message, b.message),
  );
}

/**
 * 解析失败去重：同 docId + 行列 + 原因只留一条。
 * 调用方与本模块可能各记一次，缺 `sourcePath` 的那个由后面一条补上。
 */
function dedupeParseErrors(errors: readonly ValidationParseError[]): ValidationParseError[] {
  const merged = new Map<string, ValidationParseError>();
  for (const error of errors) {
    const key = `${error.docId}\u0000${error.line ?? ''}\u0000${error.column ?? ''}\u0000${error.reason}`;
    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, error);
      continue;
    }
    if (existing.sourcePath === undefined && error.sourcePath !== undefined) {
      merged.set(key, { ...existing, sourcePath: error.sourcePath });
    }
  }
  return [...merged.values()];
}

/** 解析失败排序：docId，然后行、列、原因；没有行列的排在最前。 */
function sortParseErrors(errors: readonly ValidationParseError[]): ValidationParseError[] {
  return [...errors].sort(
    (a, b) => compareText(a.docId, b.docId)
      || (a.line ?? 0) - (b.line ?? 0)
      || (a.column ?? 0) - (b.column ?? 0)
      || compareText(a.reason, b.reason),
  );
}

/**
 * 纯内存端到端校验：重复 id、frontmatter、正文语法、残留标记、公式、附件、站内链接与锚点、时间线统计。
 * 入参里的 `knownAssets` 省略时只统计附件引用，不判断文件是否存在。
 */
export async function validateMigration(input: ValidationInput): Promise<ValidationReport> {
  const issues: ValidationIssue[] = [];
  const docs = input.docs;
  const knownAssets = input.knownAssets
    ? new Set(input.knownAssets.map((asset) => assetKey(asset)))
    : undefined;

  // 1) id 与重复检查：后续链接与锚点校验都依赖这张表。
  const byId = new Map<string, RenderedDoc>();
  const duplicates = new Map<string, number>();
  for (const doc of docs) {
    const id = docIdOf(doc);
    duplicates.set(id, (duplicates.get(id) ?? 0) + 1);
    if (!byId.has(id)) byId.set(id, doc);
  }
  for (const [id, count] of duplicates) {
    if (count < 2) continue;
    issues.push({
      level: 'error',
      docId: id,
      message: `重复文档 id：${id} 出现 ${count} 次`,
    });
  }

  // 2) 逐篇：frontmatter、语法、残留标记、解析与公式、附件与链接。
  const headingCache = new Map<string, readonly HeadingIndexEntry[] | null>();
  const assets = new Set<string>();
  const counters = { links: 0, anchors: 0 };
  const parseErrors: ValidationParseError[] = [];
  let math = 0;
  let mdx = 0;

  for (const doc of docs) {
    const docId = docIdOf(doc);
    if (doc.format === 'mdx') mdx += 1;
    checkFrontmatter(doc, docId, issues);
    if (doc.format === 'mdx') checkMdxSyntax(docId, doc.body, issues);
    else checkMarkdownSyntax(docId, doc.body, issues);
    checkResidualMarkers(docId, doc.body, issues);

    const outcome = parseTree(doc.body, doc.format);
    if (!outcome.tree) {
      // 解析失败不中断：记下原因与行列，继续校验后面的文档，最后一次性列出。
      const failure = readParseFailure(outcome.error);
      const recorded: ValidationParseError = { docId, sourcePath: doc.doc.sourcePath, reason: failure.reason };
      if (failure.line !== undefined) recorded.line = failure.line;
      if (failure.column !== undefined) recorded.column = failure.column;
      parseErrors.push(recorded);
      issues.push({
        level: 'error',
        docId,
        message: `正文无法按 ${doc.format} 解析：${snippet(failure.reason, 120)}`
          + positionSuffix(failure.line, failure.column),
      });
      continue;
    }
    const tree = outcome.tree;
    math += checkMath(docId, tree, issues);

    const context: LinkContext = {
      docId,
      selfId: docId,
      knownAssets,
      docs: byId,
      headingCache,
      issues,
      assets,
      counters,
    };
    checkBodyReferences(context, tree, doc.body);
  }

  // 3) 时间线：统计存在时，阶段与篇目都必须大于 0。
  const timeline = input.timeline;
  if (timeline) {
    if (timeline.groups <= 0) {
      issues.push({ level: 'error', message: '时间线没有任何阶段（groups = 0）' });
    }
    if (timeline.notes <= 0) {
      issues.push({ level: 'error', message: '时间线没有任何篇目（notes = 0）' });
    }
  }

  const sorted = sortIssues(dedupeIssues(issues));
  const mergedParseErrors = sortParseErrors(dedupeParseErrors([
    ...(input.parseErrors ?? []),
    ...parseErrors,
  ]));
  const stats: ValidationStats = {
    docs: docs.length,
    mdx,
    math,
    links: counters.links,
    anchors: counters.anchors,
    assets: assets.size,
    groups: timeline?.groups ?? 0,
    notes: timeline?.notes ?? 0,
    covers: timeline?.covers ?? 0,
    dateOverrides: timeline?.dateOverrides ?? 0,
  };

  return {
    ok: !sorted.some((issue) => issue.level === 'error') && mergedParseErrors.length === 0,
    stats,
    issues: sorted,
    parseErrors: mergedParseErrors,
  };
}

/** 稳定 JSON：2 空格缩进 + 结尾换行，字段顺序固定。 */
export function serializeReport(report: ValidationReport): string {
  const payload = {
    ok: report.ok,
    stats: {
      docs: report.stats.docs,
      mdx: report.stats.mdx,
      math: report.stats.math,
      links: report.stats.links,
      anchors: report.stats.anchors,
      assets: report.stats.assets,
      groups: report.stats.groups,
      notes: report.stats.notes,
      covers: report.stats.covers,
      dateOverrides: report.stats.dateOverrides,
    },
    issues: report.issues.map((issue) => (issue.docId === undefined
      ? { level: issue.level, message: issue.message }
      : { level: issue.level, docId: issue.docId, message: issue.message })),
    parseErrors: report.parseErrors.map((error) => ({
      docId: error.docId,
      sourcePath: error.sourcePath,
      line: error.line,
      column: error.column,
      reason: error.reason,
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}
