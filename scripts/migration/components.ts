/**
 * 迁移脚本的「Vue 组件 → Astro MDX」模块。
 *
 * 旧站的 `.md` 里直接写着 Vue 组件（`<LyricCard :song-id="…">`、`:groups="[...]"` 等），
 * 这里把它们逐条翻译成 MDX 可用的形态：
 * - 属性名 camel 化（`album-cover` → `albumCover`），v-bind 转成 `{}` 表达式；
 * - 本地封面改写成静态 import 绑定（`albumCover={__img1}`），并把 import 收集出去；
 * - `CourseIndex` 的 `:groups` 用 acorn 静态求值，封面另外以 `CoverAssignment` 交出；
 * - `CourseIndex` 的组件级 `basePath` / `course` 只参与解析，条目的文档用 `id` 或 `link` 定位；
 * - 小写 `<confetti>` 归一为 `<Confetti>` 并补一条静态 import；
 * - 缺必填 `title` 的 `LyricCard` 依次取同页 `SongCard` 的 `song`、正文 H1、首条
 *   `LyricLine` 的 `original`、插槽首行歌词、文档标题、`songId` 兜底；
 * - 围栏代码块与 HTML 注释里的内容一律不动。
 *
 * 本模块只依赖契约与 acorn，不读文件：所有解析都通过入参的回调注入，
 * 因此可以在测试里用纯函数夹具跑。
 */
import { parseExpressionAt } from 'acorn';
import { DOCS_CONTENT_DIR } from './types.ts';
import type { ComponentImport, CoverAssignment, MigrationDoc } from './types.ts';

/**
 * 解析回调的可选上下文。
 * 给了 `basePath` 就按它（相对源仓库根）拼引用；没给就按当前文档所在目录解析。
 */
export interface ReferenceOptions {
  readonly basePath?: string;
}

/** `transformComponents` 的入参：回调都由主流程注入（`resolveCover` 可选），本模块不碰文件系统。 */
export interface ComponentTransformInput {
  readonly body: string;
  readonly doc: MigrationDoc;
  /** 课程索引里已定位到文档的卡片标题，可补充旧站侧栏缺失的中文讲义名。 */
  readonly onIndexTitle?: (id: string, title: string) => void;
  /**
   * 源文档的首个 H1（可选）。主流程在清洗阶段就把 H1 摘掉了，`LyricCard` 缺 `title` 时
   * 靠它取「正文 H1」这个兜底候选；不传时只看 `body` 里还剩下的 H1。
   */
  readonly docHeading?: string;
  /** 本地图片引用 → `.mdx` 里的相对 import 路径；解析不到返回 `null`。 */
  readonly resolveImage: (reference: string) => string | null;
  /** 源文档引用 → 目标文档 id（含 `.md`/`.mdx`）；解析不到返回 `null`。 */
  readonly resolveDoc: (reference: string, options?: ReferenceOptions) => string | null;
  /** 文档 id / 源文档引用 → `course-covers.json` 命中的源图绝对路径；没有则 `null`。 */
  readonly lookupCover: (reference: string, options?: ReferenceOptions) => string | null;
  /**
   * 相对引用 → 源仓库绝对路径（`CourseIndex` 条目自带 `cover` 时用）；解析不到返回 `null`。
   * 不提供时条目封面只能靠 `course-covers.json`。
   */
  readonly resolveCover?: (reference: string, options?: ReferenceOptions) => string | null;
}

/** `transformComponents` 的结果。 */
export interface ComponentTransformResult {
  readonly body: string;
  /** 按首次出现顺序去重的静态 import，绑定名 `__img1`、`__img2`…… */
  readonly imports: ComponentImport[];
  /** `CourseIndex` 交出的封面挂载任务。 */
  readonly coverAssignments: CoverAssignment[];
  /** 处理完之后正文里是否还含上述组件（决定 `.md` / `.mdx`）。 */
  readonly usesComponents: boolean;
  readonly warnings: string[];
}

/** `CourseIndex` 分组里的一项：只保留目标组件真实支持的字段。 */
export interface CourseIndexItemJson {
  id?: string;
  course?: string;
  code?: string;
  title?: string;
  subtitle?: string;
  note?: string;
  /**
   * 序号，统一存成字符串。
   * 目标组件 `CourseItem` 没有这个 prop，所以它只活在中间 JSON 里，不写进 JSX。
   */
  number?: string;
  cover?: string;
  hideCover?: boolean;
  link?: string;
  basePath?: string;
}

/** `CourseIndex` 的一个分组：`course` / `basePath` / `link` 只用于解析，不写进 JSX。 */
export interface CourseIndexGroupJson {
  id?: string;
  course?: string;
  code?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  basePath?: string;
  link?: string;
  /** 这一组卡片不要封面（CC 的讲义组会显式关掉）。 */
  hideCover?: boolean;
  items?: CourseIndexItemJson[];
}

/** `buildCourseIndex` 的可选钩子：回调都先带 `basePath` 试一次，失败再不带。 */
export interface CourseIndexBuildOptions {
  readonly onIndexTitle?: ComponentTransformInput['onIndexTitle'];
  /** 源文档引用 → 目标文档 id。 */
  readonly resolveDoc?: (reference: string, options?: ReferenceOptions) => string | null;
  /** 文档 id / 源文档引用 → `course-covers.json` 里的源图绝对路径。 */
  readonly lookupCover?: (reference: string, options?: ReferenceOptions) => string | null;
  /** 条目自带的相对封面 → 源仓库绝对路径。 */
  readonly resolveCover?: (reference: string, options?: ReferenceOptions) => string | null;
  /** 组件级 `basePath`：条目里的相对引用先按它拼。 */
  readonly basePath?: string;
  /** 组件级 `hide-cover`：整块索引不挂封面。 */
  readonly hideCover?: boolean;
  /** 组件级 `course`：只用于解析，不写进 JSX。 */
  readonly course?: string;
  /** 告警里用的文档路径。 */
  readonly contextPath?: string;
}

/** `buildCourseIndex` 的结果。 */
export interface CourseIndexBuildResult {
  /** 完整的 JSX 属性：`groups={[...]}`。 */
  readonly jsx: string;
  /** 只含数组的表达式部分，注入标签时用。 */
  readonly expression: string;
  readonly coverAssignments: CoverAssignment[];
  readonly warnings: string[];
}

/** 旧站里会出现、需要翻译的 Vue 组件白名单。 */
export const VUE_COMPONENTS: readonly string[] = [
  'LyricCover',
  'LyricCard',
  'LyricLine',
  'SongCard',
  'CourseIndex',
  'MindMap',
  'Confetti',
];

/** 白名单里的组件名（内部用，比 `string` 精确）。 */
type VueComponentName =
  | 'LyricCover'
  | 'LyricCard'
  | 'LyricLine'
  | 'SongCard'
  | 'CourseIndex'
  | 'MindMap'
  | 'Confetti';

/** 组件名集合，用于 O(1) 判定。 */
const COMPONENT_NAMES: ReadonlySet<string> = new Set(VUE_COMPONENTS);

/** 叶组件：没有插槽内容，写成自闭合才合法。 */
const LEAF_COMPONENTS: ReadonlySet<string> = new Set(['LyricLine', 'MindMap', 'Confetti']);

/** 这三个组件的本地封面要转成静态 import。 */
const COVER_COMPONENTS: ReadonlySet<string> = new Set(['LyricCover', 'LyricCard', 'SongCard']);

/**
 * camel 化之后仍需识别的封面属性名。
 * `image` 是 `LyricCover` 的必填封面（`LyricCoverProps.image`），漏掉它会把
 * `image="Lecture 11.attachments/cover.jpg"` 原样留在 MDX 里，浏览器随后 404。
 */
const COVER_ATTRIBUTES: ReadonlySet<string> = new Set(['albumCover', 'cover', 'image', 'src']);

/** 属性别名表：旧站写法 → 目标组件 props。 */
const ATTRIBUTE_ALIASES: Readonly<Record<string, string>> = {
  'album-cover': 'albumCover',
  'album-cover-alt': 'albumCoverAlt',
  'qq-url': 'qqUrl',
  'netease-url': 'neteaseUrl',
  'title-style': 'style',
  song: 'title',
  'song-id': 'songId',
  'lyric-preview': 'lyricPreview',
  'translation-preview': 'translationPreview',
  'hide-cover': 'hideCover',
  'base-path': 'basePath',
};

/** 需要补静态 import 的组件：绑定名 → 相对 `src/` 的落点。 */
const COMPONENT_IMPORT_SOURCES: Readonly<Record<string, string>> = {
  Confetti: 'components/mdx/Confetti.astro',
};

/** 内容根比 `src/` 深几层（`src/content/docs` → 2），算 import 相对路径时要用。 */
const CONTENT_ROOT_DEPTH = DOCS_CONTENT_DIR.split('/').length - 1;

/** `hasVueComponents` 的匹配口径：首字母大小写敏感，`<confetti` 单独放行。 */
const COMPONENT_PATTERN = new RegExp(`<(${[...VUE_COMPONENTS, 'confetti'].join('|')})(?=[\\s/>])`);

/** 属性值的写法：无值 / 引号字符串 / 花括号表达式。 */
type AttributeValueKind = 'bare' | 'quoted' | 'expression';

/** 解析出来的一个属性，保留书写顺序。 */
interface ParsedAttribute {
  name: string;
  value: string;
  kind: AttributeValueKind;
}

/** 一段不参与转换的区间。 */
interface SkipRange {
  start: number;
  end: number;
}

/** 组件开标签的起点：`<` + 组件名。 */
const TAG_START = /<([A-Za-z][\w.:-]*)/g;

/** 围栏代码块的起始行。 */
const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})/;

/** 围栏代码块的收尾行。 */
const FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;

/** H1 的写法：行首最多三个空格、单个井号、至少一个空格。 */
const HEADING_LINE = /^ {0,3}#[ \t]+(.+)$/u;

/** 逐行给出「行首下标 + 行文本」；行尾的 `\r` 会被剥掉，CRLF 文件也能认出围栏。 */
function splitLines(body: string): { start: number; text: string }[] {
  const lines: { start: number; text: string }[] = [];
  let start = 0;
  while (start <= body.length) {
    const newline = body.indexOf('\n', start);
    const text = newline === -1 ? body.slice(start) : body.slice(start, newline);
    lines.push({ start, text: text.endsWith('\r') ? text.slice(0, -1) : text });
    if (newline === -1) break;
    start = newline + 1;
  }
  return lines;
}

/** 找出围栏代码块与 HTML 注释的区间，按起点升序、互不重叠。 */
function findSkippedRanges(body: string): SkipRange[] {
  const ranges: SkipRange[] = [];

  let openFence: { marker: string; start: number } | null = null;
  for (const line of splitLines(body)) {
    if (openFence) {
      const close = FENCE_CLOSE.exec(line.text);
      if (close && close[1][0] === openFence.marker[0] && close[1].length >= openFence.marker.length) {
        ranges.push({ start: openFence.start, end: line.start + line.text.length });
        openFence = null;
      }
      continue;
    }
    const open = FENCE_LINE.exec(line.text);
    if (open) openFence = { marker: open[1], start: line.start };
  }
  if (openFence) ranges.push({ start: openFence.start, end: body.length });

  let commentStart = body.indexOf('<!--');
  while (commentStart !== -1) {
    const commentEnd = body.indexOf('-->', commentStart + 4);
    const end = commentEnd === -1 ? body.length : commentEnd + 3;
    ranges.push({ start: commentStart, end });
    commentStart = body.indexOf('<!--', end);
  }

  ranges.sort((left, right) => left.start - right.start);
  const merged: SkipRange[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }
  return merged;
}

/**
 * 去掉围栏代码块与 HTML 注释，只留正文。
 * 里面的 `LyricCard` 之类只是示例代码，不该触发组件转换，也不该决定文件格式。
 */
export function stripCodeAndComments(body: string): string {
  const ranges = findSkippedRanges(body);
  let result = '';
  let cursor = 0;
  for (const range of ranges) {
    result += body.slice(cursor, range.start);
    cursor = range.end;
  }
  return result + body.slice(cursor);
}

/** 正文是否还含需要翻译的 Vue 组件（围栏代码块与注释里的不算）。 */
export function hasVueComponents(body: string): boolean {
  return COMPONENT_PATTERN.test(stripCodeAndComments(body));
}

/**
 * 解析一段属性文本。
 * 支持单双引号、多行、无值属性（记为空串）、`:groups` 这类 v-bind 与 `{...}` 表达式；
 * 属性名原样保留，交给 `camelizeAttributes` 再映射。
 */
function parseAttributeList(source: string): ParsedAttribute[] {
  const attributes: ParsedAttribute[] = [];
  let index = 0;

  while (index < source.length) {
    while (index < source.length && /\s/.test(source[index])) index += 1;
    if (index >= source.length) break;
    // 自闭合的斜杠不属于属性。
    if (source[index] === '/') {
      index += 1;
      continue;
    }

    const nameStart = index;
    while (index < source.length && !/[\s=/>]/.test(source[index])) index += 1;
    const name = source.slice(nameStart, index);
    if (!name) {
      index += 1;
      continue;
    }

    while (index < source.length && /\s/.test(source[index])) index += 1;
    if (source[index] !== '=') {
      attributes.push({ name, value: '', kind: 'bare' });
      continue;
    }

    index += 1; // 吃掉 `=`
    while (index < source.length && /\s/.test(source[index])) index += 1;
    const quote = source[index];

    if (quote === '"' || quote === '\'') {
      const end = source.indexOf(quote, index + 1);
      const stop = end === -1 ? source.length : end;
      attributes.push({ name, value: source.slice(index + 1, stop), kind: 'quoted' });
      index = end === -1 ? source.length : end + 1;
      // 修复 `lang="ja"V`：引号后多出来的 V 是旧站的手误，紧跟分隔符时直接丢掉。
      if (source[index] === 'V' && (index + 1 >= source.length || /[\s/>]/.test(source[index + 1]))) {
        index += 1;
      }
      continue;
    }

    if (quote === '{') {
      const braced = readBracedExpression(source, index);
      attributes.push({ name, value: braced.value, kind: 'expression' });
      index = braced.next;
      continue;
    }

    const valueStart = index;
    while (index < source.length && !/[\s>]/.test(source[index])) index += 1;
    attributes.push({ name, value: source.slice(valueStart, index).replace(/\/$/, ''), kind: 'bare' });
  }

  return attributes;
}

/** 读取 `{...}` 表达式，返回花括号内的源码与下一个下标。 */
function readBracedExpression(source: string, start: number): { value: string; next: number } {
  let depth = 0;
  let index = start;
  while (index < source.length) {
    const char = source[index];
    if (char === '"' || char === '\'' || char === '`') {
      const end = source.indexOf(char, index + 1);
      index = end === -1 ? source.length : end + 1;
      continue;
    }
    if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) return { value: source.slice(start + 1, index), next: index + 1 };
    }
    index += 1;
  }
  return { value: source.slice(start + 1), next: source.length };
}

/**
 * 解析一个组件标签（整段 `<Tag .../>` 或只有属性部分都行）。
 * 返回属性表与是否自闭合；无值属性记为空串。
 */
export function parseComponentAttributes(source: string): { attributes: Record<string, string>; selfClosing: boolean } {
  let body = source.trim();
  let selfClosing = false;

  if (body.startsWith('<')) {
    const open = /^<[A-Za-z][\w.:-]*/.exec(body);
    if (open) body = body.slice(open[0].length);
    if (body.endsWith('/>')) {
      selfClosing = true;
      body = body.slice(0, -2);
    } else if (body.endsWith('>')) {
      body = body.slice(0, -1);
    }
  }
  if (!selfClosing) {
    const trimmed = body.trimEnd();
    if (trimmed.endsWith('/')) {
      selfClosing = true;
      body = trimmed.slice(0, -1);
    }
  }

  const attributes: Record<string, string> = {};
  for (const attribute of parseAttributeList(body)) attributes[attribute.name] = attribute.value;
  return { attributes, selfClosing };
}

/** 单个属性名的 camel 化；未知 kebab 属性原样保留并告警。 */
function camelizeName(name: string, warn?: (message: string) => void): string {
  const alias = ATTRIBUTE_ALIASES[name];
  if (alias !== undefined) return alias;
  if (name.includes('-')) warn?.(`未知的 kebab 属性「${name}」，原样保留`);
  return name;
}

/**
 * 批量 camel 化属性名，保持书写顺序。
 * 命中别名表就换名；不认识的 kebab 属性原样保留，并通过 `warn` 报出来。
 */
export function camelizeAttributes(
  record: Record<string, string>,
  warn?: (message: string) => void,
): Record<string, string> {
  const camelized: Record<string, string> = {};
  for (const [name, value] of Object.entries(record)) {
    camelized[camelizeName(name, warn)] = value;
  }
  return camelized;
}

/** 与站点组件一致：封面属性在三个组件上分别落到各自的 props。 */
function coverPropFor(component: string, attributeName: string): string {
  if (component === 'SongCard') return 'cover';
  if (component === 'LyricCard') return 'albumCover';
  // LyricCover 的 albumCover 在组件内部被强制留空，正文封面走必填的 image。
  return attributeName === 'albumCover' ? 'albumCover' : 'image';
}

/** 站外 / 内联引用：这些值保持字符串写法，不走静态 import。 */
function isRemoteReference(reference: string): boolean {
  const value = reference.trim().toLowerCase();
  return (
    value.startsWith('http://')
    || value.startsWith('https://')
    || value.startsWith('//')
    || value.startsWith('data:')
    || value.startsWith('blob:')
    || value.startsWith('mailto:')
  );
}

/** 引号化字符串：优先双引号；值里本来就有双引号时退到单引号，再不行用实体。 */
function quoteAttributeValue(value: string): string {
  if (!value.includes('"')) return `"${value}"`;
  if (!value.includes('\'')) return `'${value}'`;
  return `"${value.replace(/"/g, '&quot;')}"`;
}

/** 把属性写回 MDX：无值属性写裸名，表达式写 `{}`。 */
function serializeAttribute(attribute: ParsedAttribute): string {
  if (attribute.kind === 'bare' && attribute.value === '') return attribute.name;
  if (attribute.kind === 'expression') return `${attribute.name}={${attribute.value}}`;
  return `${attribute.name}=${quoteAttributeValue(attribute.value)}`;
}

/** JSX 字符串字面量：单引号 + 最小转义，保证输出稳定。 */
function formatJsxString(value: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, '\\\'')
    .replace(/\r\n|\r|\n/g, '\\n');
  return `'${escaped}'`;
}

/** acorn 节点的结构视图：只声明用得到的字段，避免在业务代码里出现 `any`。 */
interface AstNode {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly value?: unknown;
  readonly name?: string;
  readonly operator?: string;
  readonly argument?: AstNode;
  readonly properties?: readonly AstNode[];
  readonly elements?: readonly (AstNode | null)[];
  readonly key?: AstNode;
  readonly computed?: boolean;
  readonly expressions?: readonly AstNode[];
  readonly quasis?: readonly { readonly value: { readonly cooked: string | null; readonly raw: string } }[];
}

/** 简单对象判定：`ObjectExpression` 转出来的键值表。 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 属性键：`title` 或 `'title'` 都认，其余（计算属性、数字）一律不支持。 */
function readKeyName(node: AstNode): string | null {
  if (node.type === 'Identifier' && typeof node.name === 'string') return node.name;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  return null;
}

/** 把 acorn 的表达式树转成普通 JSON 值；遇到函数调用、变量引用等直接报错。 */
function toPlainValue(node: AstNode, where: string): unknown {
  switch (node.type) {
    case 'Literal': {
      const value = node.value;
      if (value === null) return null;
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
      throw new Error(`${where} 出现不支持的字面量`);
    }
    case 'TemplateLiteral': {
      const expressions = node.expressions ?? [];
      if (expressions.length > 0) throw new Error(`${where} 出现带插值的模板字符串`);
      return (node.quasis ?? []).map((quasi) => quasi.value.cooked ?? quasi.value.raw).join('');
    }
    case 'UnaryExpression': {
      const argument = node.argument;
      if ((node.operator === '-' || node.operator === '+') && argument
        && argument.type === 'Literal' && typeof argument.value === 'number') {
        return node.operator === '-' ? -argument.value : argument.value;
      }
      throw new Error(`${where} 出现不支持的一元表达式`);
    }
    case 'ArrayExpression': {
      return (node.elements ?? []).map((element, index) => {
        if (!element) throw new Error(`${where} 的数组第 ${index + 1} 项是空位`);
        return toPlainValue(element, `${where}[${index}]`);
      });
    }
    case 'ObjectExpression': {
      const record: Record<string, unknown> = {};
      for (const property of node.properties ?? []) {
        if (property.type !== 'Property' || property.computed === true) {
          throw new Error(`${where} 出现不支持的展开或计算属性`);
        }
        const key = property.key ? readKeyName(property.key) : null;
        if (key === null) throw new Error(`${where} 出现无法识别的属性名`);
        if (!property.value) throw new Error(`${where} 的属性「${key}」缺少值`);
        record[key] = toPlainValue(property.value as AstNode, `${where}.${key}`);
      }
      return record;
    }
    case 'Identifier':
      throw new Error(`${where} 引用了变量「${node.name ?? '?'}」，请改写成字面量`);
    default:
      throw new Error(`${where} 出现不支持的表达式 ${node.type}`);
  }
}

/** 读字符串字段：数字也接受（旧站偶尔把 code 写成数字）。 */
function readStringField(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

/** 读布尔字段：只认真正的布尔，字符串 `"true"` 不猜。 */
function readBooleanField(record: Record<string, unknown>, key: string): boolean | undefined {
  const value = record[key];
  return typeof value === 'boolean' ? value : undefined;
}

/** `CourseIndex` 单条 item：只挑目标组件认识的字段。 */
function toItemJson(value: unknown, where: string): CourseIndexItemJson {
  if (!isPlainObject(value)) throw new Error(`${where} 必须是对象`);
  const item: CourseIndexItemJson = {};
  const id = readStringField(value, 'id');
  const course = readStringField(value, 'course');
  const code = readStringField(value, 'code');
  const title = readStringField(value, 'title');
  const subtitle = readStringField(value, 'subtitle');
  const note = readStringField(value, 'note');
  const number = readStringField(value, 'number');
  const cover = readStringField(value, 'cover');
  const hideCover = readBooleanField(value, 'hideCover') ?? readBooleanField(value, 'hide-cover');
  const link = readStringField(value, 'link');
  const basePath = readStringField(value, 'basePath');
  if (id !== undefined) item.id = id;
  if (course !== undefined) item.course = course;
  if (code !== undefined) item.code = code;
  if (title !== undefined) item.title = title;
  if (subtitle !== undefined) item.subtitle = subtitle;
  if (note !== undefined) item.note = note;
  if (number !== undefined) item.number = number;
  if (cover !== undefined) item.cover = cover;
  if (hideCover !== undefined) item.hideCover = hideCover;
  if (link !== undefined) item.link = link;
  if (basePath !== undefined) item.basePath = basePath;
  return item;
}

/** `CourseIndex` 的一个分组。 */
function toGroupJson(value: unknown, where: string): CourseIndexGroupJson {
  if (!isPlainObject(value)) throw new Error(`${where} 必须是对象`);
  const group: CourseIndexGroupJson = {};
  const id = readStringField(value, 'id');
  const course = readStringField(value, 'course');
  const code = readStringField(value, 'code');
  const title = readStringField(value, 'title');
  const subtitle = readStringField(value, 'subtitle');
  const description = readStringField(value, 'description');
  const basePath = readStringField(value, 'basePath');
  const link = readStringField(value, 'link');
  if (id !== undefined) group.id = id;
  if (course !== undefined) group.course = course;
  if (code !== undefined) group.code = code;
  if (title !== undefined) group.title = title;
  if (subtitle !== undefined) group.subtitle = subtitle;
  if (description !== undefined) group.description = description;
  if (basePath !== undefined) group.basePath = basePath;
  if (link !== undefined) group.link = link;
  if (typeof value.hideCover === 'boolean') group.hideCover = value.hideCover;

  const rawItems = value.items;
  if (rawItems !== undefined) {
    if (!Array.isArray(rawItems)) throw new Error(`${where}.items 必须是数组`);
    const items = rawItems as unknown[];
    group.items = items.map((item, index) => toItemJson(item, `${where}.items[${index}]`));
  }
  return group;
}

/**
 * 静态解析 `:groups="[...]"`：用 acorn 的 `parseExpressionAt` 读成 AST，再折成普通对象。
 * 全程不求值，所以在迁移脚本里跑旧站的数据是安全的；解析失败会抛出带文档路径的错误。
 */
export function parseCourseIndexGroups(expression: string, contextPath = ''): CourseIndexGroupJson[] {
  const suffix = contextPath ? `（${contextPath}）` : '';
  try {
    const parsed = parseExpressionAt(expression, 0, { ecmaVersion: 'latest' }) as unknown as AstNode;
    const plain: unknown = toPlainValue(parsed, 'groups');
    if (!Array.isArray(plain)) throw new Error(`必须是数组，实际是 ${typeof plain}`);
    const groups = plain as unknown[];
    return groups.map((group, index) => toGroupJson(group, `groups[${index}]`));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`[components] CourseIndex 的 :groups 解析失败${suffix}：${reason}`);
  }
}

/** 一组 JSX 属性键值，按固定顺序渲染。 */
interface JsxField {
  readonly key: string;
  readonly value: string;
}

/** 渲染 `{ a: 1, b: 'x' }` 这样的单行对象。 */
function renderInlineObject(fields: readonly JsxField[]): string {
  return `{ ${fields.map((field) => `${field.key}: ${field.value}`).join(', ')} }`;
}

/**
 * item 的字段顺序：缺省字段直接不出现，保证输出稳定。
 * `number` 有意不写：目标组件 `CourseItem` 没有这个 prop，写进去 `astro check` 会报类型错。
 */
function itemFields(item: CourseIndexItemJson, id: string | undefined): JsxField[] {
  const fields: JsxField[] = [];
  if (id !== undefined) fields.push({ key: 'id', value: formatJsxString(id) });
  if (item.code !== undefined) fields.push({ key: 'code', value: formatJsxString(item.code) });
  if (item.title !== undefined) fields.push({ key: 'title', value: formatJsxString(item.title) });
  if (item.subtitle !== undefined) fields.push({ key: 'subtitle', value: formatJsxString(item.subtitle) });
  if (item.note !== undefined) fields.push({ key: 'note', value: formatJsxString(item.note) });
  if (item.hideCover !== undefined) fields.push({ key: 'hideCover', value: String(item.hideCover) });
  return fields;
}

/**
 * 生成 `CourseIndex` 的 `groups`：保留 `id`/`code`/`title`/`subtitle`/`description`/`items`，
 * 丢掉只用于解析的 `course`/`basePath`/`link`；封面不写进 JSX，改为 `CoverAssignment`。
 */
export function buildCourseIndex(
  groups: readonly CourseIndexGroupJson[],
  options: CourseIndexBuildOptions = {},
): CourseIndexBuildResult {
  const warnings: string[] = [];
  const coverAssignments: CoverAssignment[] = [];
  const coveredDocs = new Set<string>();
  const suffix = options.contextPath ? `（${options.contextPath}）` : '';
  const groupBlocks: string[] = [];

  for (const [groupIndex, group] of groups.entries()) {
    const groupFields: JsxField[] = [];
    if (group.id !== undefined) groupFields.push({ key: 'id', value: formatJsxString(group.id) });
    if (group.code !== undefined) groupFields.push({ key: 'code', value: formatJsxString(group.code) });
    if (group.title !== undefined) groupFields.push({ key: 'title', value: formatJsxString(group.title) });
    if (group.subtitle !== undefined) groupFields.push({ key: 'subtitle', value: formatJsxString(group.subtitle) });
    if (group.description !== undefined) {
      groupFields.push({ key: 'description', value: formatJsxString(group.description) });
    }
    if (group.hideCover !== undefined) {
      groupFields.push({ key: 'hideCover', value: String(group.hideCover) });
    }

    const itemLines: string[] = [];
    for (const [itemIndex, item] of (group.items ?? []).entries()) {
      const where = `分组 ${groupIndex + 1} 的第 ${itemIndex + 1} 项`;
      const warn = (message: string): void => {
        warnings.push(`[components] CourseIndex ${where}：${message}${suffix}`);
      };
      // 组上的 `basePath` 与组件级同名属性等价，条目自己写的优先。
      const basePath = item.basePath ?? group.basePath ?? options.basePath;

      const reference = resolveItemReference(options, item, basePath);
      if (!reference) {
        // `id` 与 `link` 都没有的条目在目标组件里无法定位文档，写进 JSX 只会在构建期抛错。
        warn('缺少文档 id 与 link，已跳过');
        continue;
      }
      if (reference.docId === null) {
        warn(`文档引用「${reference.reference}」未解析，保留原值`);
      }
      const resolvedId = reference.docId ?? reference.reference;
      if (reference.docId && item.title?.trim()) options.onIndexTitle?.(reference.docId, item.title.trim());

      const cover = resolveItemCover(options, item, basePath, resolvedId, warn);
      if (cover) {
        if (!coveredDocs.has(resolvedId)) {
          coveredDocs.add(resolvedId);
          coverAssignments.push({ docId: resolvedId, sourcePath: cover });
        }
      }

      itemLines.push(`      ${renderInlineObject(itemFields(item, resolvedId))},`);
    }

    const lines = ['  {'];
    for (const field of groupFields) lines.push(`    ${field.key}: ${field.value},`);
    if (itemLines.length > 0) {
      lines.push('    items: [');
      lines.push(...itemLines);
      lines.push('    ],');
    }
    lines.push('  },');
    groupBlocks.push(lines.join('\n'));
  }

  const expression = groupBlocks.length === 0
    ? '[]'
    : `[\n${groupBlocks.join('\n')}\n]`;
  return { jsx: `groups={${expression}}`, expression, coverAssignments, warnings };
}

/** 去掉空白后的引用；空串表示这一项没写。 */
function cleanReferences(...values: readonly (string | undefined)[]): string[] {
  return values
    .map((value) => value?.trim() ?? '')
    .filter((value) => value.length > 0);
}

/**
 * 解析回调的调用口径：先带 `basePath` 试一次（引用相对源仓库根的某个目录），
 * 失败再不带 `basePath` 试一次（回落到当前 README 所在目录）。拼接细节在主流程里。
 */
function resolveWithBasePath(
  callback: ((reference: string, options?: ReferenceOptions) => string | null) | undefined,
  reference: string,
  basePath: string | undefined,
): string | null {
  if (!callback) return null;
  if (basePath !== undefined && basePath !== '') {
    const hit = callback(reference, { basePath });
    if (hit) return hit;
  }
  return callback(reference);
}

/**
 * 条目指向哪篇文档：`id` 优先，解析不到再试 `link`；两者都缺返回 `null`。
 * `docId` 为 `null` 表示有引用但解析失败，由调用方决定保留原值并告警。
 */
function resolveItemReference(
  options: CourseIndexBuildOptions,
  item: CourseIndexItemJson,
  basePath: string | undefined,
): { reference: string; docId: string | null } | null {
  const references = cleanReferences(item.id, item.link);
  if (references.length === 0) return null;
  for (const reference of references) {
    const docId = resolveWithBasePath(options.resolveDoc, reference, basePath);
    if (docId) return { reference, docId };
  }
  return { reference: references[0] ?? '', docId: null };
}

/**
 * 条目的封面来源：`course-covers.json` 的登记优先（作者用查表统一覆盖），
 * 缺省时才用条目自己写的 `cover`。
 *
 * 条目级 / 组件级的 `hideCover` 一律不挂封面；查表与相对封面都拿不到时静默跳过，
 * 只有作者明确写了 `cover` 却解析不到时才值得报一条告警。
 */
function resolveItemCover(
  options: CourseIndexBuildOptions,
  item: CourseIndexItemJson,
  basePath: string | undefined,
  resolvedId: string,
  warn: (message: string) => void,
): string | null {
  if (item.hideCover === true || options.hideCover === true) return null;

  for (const reference of cleanReferences(item.link, item.id)) {
    const hit = resolveWithBasePath(options.lookupCover, reference, basePath);
    if (hit) return hit;
  }
  // 解析出来的目标 docId 本身就是查表键，不用再拼 basePath。
  const byDocId = options.lookupCover ? options.lookupCover(resolvedId) : null;
  if (byDocId) return byDocId;

  const explicit = item.cover?.trim() ?? '';
  // 远程封面交给目标组件自己处理，不走源仓库路径解析。
  if (!explicit || isRemoteReference(explicit)) return null;
  const absolute = resolveWithBasePath(options.resolveCover, explicit, basePath);
  if (absolute) return absolute;
  warn(`条目封面「${explicit}」解析不到源文件，已忽略`);
  return null;
}

/** 契约签名：只要 `groups={[...]}` 这一个属性，便于单独测试。 */
export function buildCourseIndexJsx(
  groups: readonly CourseIndexGroupJson[],
  options: CourseIndexBuildOptions = {},
): string {
  return buildCourseIndex(groups, options).jsx;
}

/** 转换过程中的累积状态：import 绑定、告警、封面都挂在它上面。 */
interface TransformState {
  readonly doc: MigrationDoc;
  readonly imports: ComponentImport[];
  readonly importBySource: Map<string, string>;
  readonly coverAssignments: CoverAssignment[];
  readonly coveredDocs: Set<string>;
  readonly warnings: string[];
  readonly input: ComponentTransformInput;
  /** 正文扫描结果：`LyricCard` 缺 `title` 时的前三个兜底候选。 */
  readonly hints: PageHints;
  /** 已分配的图片绑定数：组件 import 也进 `imports`，`__imgN` 的编号只数图片。 */
  imageCount: number;
}

/** 统一告警前缀，主流程汇总时可以按 `[components]` 过滤。 */
function warnWith(state: TransformState, message: string): void {
  state.warnings.push(`[components] ${state.doc.sourcePath}：${message}`);
}

/** 拿 source 对应的 import 绑定，首次出现时按 `__img1` 递增编号。 */
function bindingFor(state: TransformState, source: string): string {
  const existing = state.importBySource.get(source);
  if (existing) return existing;
  state.imageCount += 1;
  const binding = `__img${state.imageCount}`;
  state.importBySource.set(source, binding);
  state.imports.push({ binding, source });
  return binding;
}

/**
 * 给需要的组件补一条静态 import：同一组件只补一次，重复的 import 会让 MDX 重名报错。
 * 路径按 `doc.targetDir` 的层级算，文档在内容根下越深，`../` 越多。
 */
function ensureComponentImport(state: TransformState, component: VueComponentName): void {
  const relative = COMPONENT_IMPORT_SOURCES[component];
  if (relative === undefined) return;
  if (state.imports.some((entry) => entry.binding === component)) return;
  const depth = state.doc.targetDir.split('/').filter((segment) => segment.length > 0).length;
  state.imports.push({ binding: component, source: `${'../'.repeat(depth + CONTENT_ROOT_DEPTH)}${relative}` });
}

/** 拆开 v-bind 前缀：`:foo` 与 `v-bind:foo` 都等价于表达式绑定。 */
function splitBinding(name: string): { name: string; bound: boolean } {
  if (name.startsWith(':')) return { name: name.slice(1), bound: true };
  if (name.startsWith('v-bind:')) return { name: name.slice('v-bind:'.length), bound: true };
  return { name, bound: false };
}

/** 封面属性：本地图换成静态 import 绑定，远程与表达式原样保留。 */
function resolveCoverAttribute(
  component: string,
  attribute: ParsedAttribute,
  state: TransformState,
): ParsedAttribute {
  if (attribute.kind === 'expression') return attribute;
  const reference = attribute.value.trim();
  if (!reference || isRemoteReference(reference)) return attribute;

  const source = state.input.resolveImage(reference);
  if (!source) {
    warnWith(state, `<${component}> 的封面「${reference}」解析不到本地文件，保留原值`);
    return attribute;
  }
  return {
    name: coverPropFor(component, attribute.name),
    kind: 'expression',
    value: bindingFor(state, source),
  };
}

/** `CourseIndex` 标签上的组件级属性：只参与解析，或原样留在标签上。 */
interface CourseIndexTagOptions {
  /** 组件级课程代号，只用于解析。 */
  course?: string;
  /** 组件级 `basePath`：条目里的相对引用先按它拼。 */
  basePath?: string;
  /** 组件级 `hide-cover`：目标组件认识这个 prop，继续输出。 */
  hideCover: boolean;
}

/** 布尔属性口径：裸写与 `{true}` / `"true"` 都算真，只有明确的 `false` 才关。 */
function readBooleanAttribute(attribute: ParsedAttribute): boolean {
  return attribute.value.trim().toLowerCase() !== 'false';
}

/** 属性值：去掉首尾空白；表达式形态（`:base-path="'Y4S1/MC'"`）再剥掉外层引号。 */
function plainAttributeValue(attribute: ParsedAttribute): string {
  const value = attribute.value.trim();
  if (attribute.kind !== 'expression' || value.length < 2) return value;
  const head = value[0];
  if ((head === '\'' || head === '"') && value.endsWith(head)) return value.slice(1, -1).trim();
  return value;
}

/**
 * 先扫一遍原始属性，取出 `CourseIndex` 的 `course` / `basePath` / `hide-cover`。
 * 单独扫一遍是为了不依赖书写顺序：真实语料里 `groups` 经常写在它们前面。
 */
function readCourseIndexTagOptions(attributes: readonly ParsedAttribute[]): CourseIndexTagOptions {
  const options: CourseIndexTagOptions = { hideCover: false };

  for (const attribute of attributes) {
    const { name } = splitBinding(attribute.name);
    const key = ATTRIBUTE_ALIASES[name] ?? name;
    if (key === 'course') {
      const value = plainAttributeValue(attribute);
      if (value) options.course = value;
      continue;
    }
    if (key === 'basePath') {
      const value = plainAttributeValue(attribute);
      if (value) options.basePath = value;
      continue;
    }
    // 同一个标签写两遍时，只要有一次是开的就算开。
    if (key === 'hideCover' && readBooleanAttribute(attribute)) options.hideCover = true;
  }

  return options;
}

/** 处理 `CourseIndex` 的 groups 属性；返回 `null` 表示整段标签保持原样。 */
function rewriteCourseIndexGroups(
  attribute: ParsedAttribute,
  tagOptions: CourseIndexTagOptions,
  state: TransformState,
): ParsedAttribute | null {
  try {
    const groups = parseCourseIndexGroups(attribute.value, state.doc.sourcePath);
    const built = buildCourseIndex(groups, {
      onIndexTitle: state.input.onIndexTitle,
      resolveDoc: state.input.resolveDoc,
      lookupCover: state.input.lookupCover,
      resolveCover: state.input.resolveCover,
      basePath: tagOptions.basePath,
      hideCover: tagOptions.hideCover,
      course: tagOptions.course,
      contextPath: state.doc.sourcePath,
    });
    state.warnings.push(...built.warnings);
    for (const assignment of built.coverAssignments) {
      if (state.coveredDocs.has(assignment.docId)) continue;
      state.coveredDocs.add(assignment.docId);
      state.coverAssignments.push(assignment);
    }
    return { name: 'groups', kind: 'expression', value: built.expression };
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    // 解析层已经把 `[components]` 前缀写进消息里了，这里去掉一层，避免重复。
    const reason = raw.startsWith('[components] ') ? raw.slice('[components] '.length) : raw;
    warnWith(state, `${reason}；该 CourseIndex 保持原样，需要人工处理`);
    return null;
  }
}

/** 逐个属性做名字归一与值转换。 */
function normalizeAttributes(
  component: string,
  attributes: readonly ParsedAttribute[],
  state: TransformState,
): ParsedAttribute[] | null {
  const normalized: ParsedAttribute[] = [];
  // `CourseIndex` 的组件级属性先整体读一遍，`groups` 里的条目解析要用到它们。
  const tagOptions = component === 'CourseIndex' ? readCourseIndexTagOptions(attributes) : null;

  for (const attribute of attributes) {
    const binding = splitBinding(attribute.name);
    if (binding.name.startsWith('@')) {
      warnWith(state, `<${component}> 上的事件绑定「${attribute.name}」没有 MDX 对应写法，已原样保留`);
      normalized.push(attribute);
      continue;
    }

    const name = camelizeName(binding.name, (message) => warnWith(state, message));
    const kind: AttributeValueKind = binding.bound ? 'expression' : attribute.kind;
    const next: ParsedAttribute = { name, value: attribute.value, kind };

    if (tagOptions) {
      // `course` / `basePath` 目标组件都没有对应 prop，写进 JSX 只会让类型检查报错。
      if (name === 'course' || name === 'basePath') continue;
      if (name === 'groups') {
        const rewritten = rewriteCourseIndexGroups(next, tagOptions, state);
        if (!rewritten) return null;
        normalized.push(rewritten);
        continue;
      }
    }

    normalized.push(next);
  }

  if (COVER_COMPONENTS.has(component)) {
    for (let index = 0; index < normalized.length; index += 1) {
      const attribute = normalized[index];
      if (!COVER_ATTRIBUTES.has(attribute.name)) continue;
      normalized[index] = resolveCoverAttribute(component, attribute, state);
    }
  }

  return normalized;
}

/** 告警里的短引用：整行歌词塞进日志会刷屏，截到一个可读长度。 */
function shortQuote(value: string, limit = 24): string {
  const text = value.trim();
  return text.length <= limit ? text : `${text.slice(0, limit)}…`;
}

/**
 * 插槽首行歌词：空行、围栏、HTML、表格、容器指令与图片链接都不是歌词，跳过。
 * 命中后剥掉行首的引用 / 标题 / 列表标记与行尾的 `<br>`，其余原样保留。
 */
function firstSlotLine(slotText: string): string {
  for (const raw of slotText.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/^(?:<|```|~~~|:::|!\[|\||\[)/.test(line)) continue;
    const cleaned = line
      .replace(/^(?:[>#]+\s*|[-*+]\s+)/, '')
      .replace(/<br\s*\/?>\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned) return cleaned;
  }
  return '';
}

/** 兜底标题的第一层：文档自带的标题，frontmatter 优先，其次 slug；都没有返回空串。 */
function documentTitle(state: TransformState): string {
  const title = state.doc.frontmatter.title;
  if (typeof title === 'string' && title.trim()) return title.trim();
  return state.doc.slug.trim();
}

/** 正文扫描结果：`LyricCard` 缺 `title` 时的前三个兜底候选，都取自同一页。 */
interface PageHints {
  /** 首个 `SongCard` 的 `song`（原始属性值）。 */
  readonly song: string;
  /** 首个 H1 的纯文本。 */
  readonly heading: string;
  /** 首条 `LyricLine` 的 `original` 的原始属性值。 */
  readonly original: string;
}

/** H1 的行内标记：链接与图片只留文字，星号 / 下划线 / 反引号 / 内联 HTML 全剥掉。 */
function plainHeadingText(source: string): string {
  return source
    .replace(/\s*\{#[^{}]*\}\s*$/u, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .replace(/<[^>]*>/gu, '')
    .replace(/`+([^`]*)`+/gu, '$1')
    .replace(/(\*\*\*|\*\*|\*|___|__|_|~~)(.+?)\1/gu, '$2')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** 首个 H1 的纯文本；没有 H1 返回空串。 */
function firstHeadingText(visible: string): string {
  for (const line of splitLines(visible)) {
    const match = HEADING_LINE.exec(line.text);
    if (!match) continue;
    const text = plainHeadingText(match[1] ?? '');
    if (text) return text;
  }
  return '';
}

/** 在标签的属性文本里取某个原始属性的值（不经过别名映射）；没有返回空串。 */
function rawAttributeValue(attributesText: string, name: string): string {
  for (const attribute of parseAttributeList(attributesText)) {
    if (splitBinding(attribute.name).name !== name) continue;
    const value = plainAttributeValue(attribute);
    if (value) return value;
  }
  return '';
}

/**
 * 处理组件之前先扫一遍正文（围栏代码块与 HTML 注释已按区间剔掉），取三样兜底材料：
 * 首个 `SongCard` 的 `song`、首个 H1、首条 `LyricLine` 的 `original`。
 * 三者都按原始属性名取值，避免 `song` 已经被别名成 `title` 之后拿到二次加工的结果。
 */
function scanPageHints(body: string): PageHints {
  const visible = stripCodeAndComments(body);
  let song = '';
  let original = '';

  TAG_START.lastIndex = 0;
  let match = TAG_START.exec(visible);
  while (match) {
    const name = match[1];
    const nameEnd = match.index + 1 + name.length;
    const bounds = findTagEnd(visible, nameEnd);
    if (!bounds) break;
    const attributesText = visible.slice(nameEnd, bounds.selfClosing ? bounds.end - 2 : bounds.end - 1);
    if (!song && name === 'SongCard') song = rawAttributeValue(attributesText, 'song');
    if (!original && name === 'LyricLine') original = rawAttributeValue(attributesText, 'original');
    if (song && original) break;
    match = TAG_START.exec(visible);
  }

  return { song, heading: firstHeadingText(visible), original };
}

/** 一条兜底候选：值 + 告警里怎么描述它。 */
interface TitleCandidate {
  readonly value: string;
  readonly message: string;
}

/**
 * `LyricCard` 的 `title` 是必填：`song` 别名已经落到 `title`，还缺就按写手的真实意图依次取
 * 同页 `SongCard` 的 `song`、正文 H1、首条 `LyricLine` 的 `original`，之后才退回插槽首行歌词、
 * 文档标题（frontmatter.title → slug）、`songId` 与固定文案；
 * 每条分支都写一条告警，方便回头补源文件。
 */
function ensureLyricCardTitle(
  attributes: ParsedAttribute[],
  slotText: string,
  state: TransformState,
): void {
  const index = attributes.findIndex((attribute) => attribute.name === 'title');
  const current = index === -1 ? '' : attributes[index].value.trim();
  if (current) return;

  const songId = attributes.find((attribute) => attribute.name === 'songId')?.value.trim() ?? '';
  const candidates: TitleCandidate[] = [
    { value: state.hints.song, message: '已取同页 SongCard 的 song' },
    { value: state.hints.heading, message: '已取正文 H1 标题' },
    { value: state.hints.original, message: '已取首条 LyricLine 的 original' },
    { value: firstSlotLine(slotText), message: '已退回插槽首行歌词' },
    { value: documentTitle(state), message: '已用文档标题兜底' },
    { value: songId, message: '已用 songId 兜底，建议在源文件里写明 title' },
    { value: '未命名歌词', message: '已用固定文案兜底' },
  ];
  const hit = candidates.find((candidate) => candidate.value.trim().length > 0);
  const value = hit ? hit.value.trim() : '未命名歌词';
  const derived: ParsedAttribute = { name: 'title', kind: 'quoted', value };
  if (index === -1) attributes.push(derived);
  else attributes[index] = derived;

  warnWith(state, `LyricCard 缺少必填的 title，${hit?.message ?? '已用固定文案兜底'}「${shortQuote(value)}」`);
}

/** 组件名归一：只把错的 `<confetti>` 改成 `<Confetti>`，其余原样。 */
function resolveComponentName(name: string): VueComponentName | null {
  if (COMPONENT_NAMES.has(name)) return name as VueComponentName;
  if (name === 'confetti') return 'Confetti';
  return null;
}

/** 重写一个组件开标签；`null` 表示无法安全转换，调用方原样输出。 */
function rewriteTag(
  component: VueComponentName,
  attributesText: string,
  selfClosing: boolean,
  state: TransformState,
  slotText: string,
): { tag: string; selfClosingTag: string } | null {
  const normalized = normalizeAttributes(component, parseAttributeList(attributesText), state);
  if (!normalized) return null;

  // `Confetti` 的 import 也走 `imports`，同一篇文档只补一次。
  ensureComponentImport(state, component);
  if (component === 'LyricCard') ensureLyricCardTitle(normalized, slotText, state);

  const serialized = normalized.map(serializeAttribute).join(' ');
  const head = serialized ? `<${component} ${serialized}` : `<${component}`;
  return {
    tag: selfClosing ? `${head} />` : `${head}>`,
    selfClosingTag: `${head} />`,
  };
}

/**
 * 从标签名之后扫到标签结尾，返回结尾下标（含 `>`）与是否自闭合。
 *
 * 逐字符扫描而不是一条大正则：属性值里可以出现任意深度的 `{...}`（`groups={[{ items: […] }]}`）
 * 与 `>`（`title="a > b"`），深度与引号状态只有按字符走才不会截错。
 */
function findTagEnd(text: string, from: number): { end: number; selfClosing: boolean } | null {
  let depth = 0;
  let index = from;

  while (index < text.length) {
    const char = text[index];
    if (char === '"' || char === '\'') {
      const close = text.indexOf(char, index + 1);
      if (close === -1) return null;
      index = close + 1;
      continue;
    }
    if (char === '{') {
      depth += 1;
      index += 1;
      continue;
    }
    if (char === '}') {
      depth = Math.max(0, depth - 1);
      index += 1;
      continue;
    }
    if (char === '>' && depth === 0) {
      return { end: index + 1, selfClosing: text[index - 1] === '/' };
    }
    // 标签没闭合就遇到新的 `<`：当作不是标签，交给后面的扫描。
    if (char === '<' && depth === 0) return null;
    index += 1;
  }
  return null;
}

/** 收尾标签：`</Name>`，允许 `</Name >` 这种多一个空格的写法。 */
const CLOSE_TAG_AT = /^<\/([A-Za-z][\w.:-]*)\s*>/;

/** 起标签：`<Name`，只取名字，名字之后是不是分隔符由调用方比较。 */
const OPEN_TAG_AT = /^<([A-Za-z][\w.:-]*)/;

/**
 * 找与开标签配对的收尾标签，返回 `</Name>` 的区间；找不到返回 `null`。
 *
 * 同名开标签会累加深度，`<LyricCard />` 这类自闭合不算一层，
 * 这样嵌在插槽里的同名标签不会让配对跑偏。
 */
function findClosingTag(text: string, from: number, component: string): { start: number; end: number } | null {
  let depth = 0;
  let index = from;

  while (index < text.length) {
    const open = text.indexOf('<', index);
    if (open === -1) return null;
    const rest = text.slice(open);

    const close = CLOSE_TAG_AT.exec(rest);
    if (close) {
      if (close[1] === component) {
        if (depth === 0) return { start: open, end: open + close[0].length };
        depth -= 1;
      }
      index = open + close[0].length;
      continue;
    }

    const opening = OPEN_TAG_AT.exec(rest);
    if (!opening) {
      index = open + 1;
      continue;
    }
    const nameEnd = open + opening[0].length;
    if (opening[1] === component) {
      const bounds = findTagEnd(text, nameEnd);
      if (bounds) {
        if (!bounds.selfClosing) depth += 1;
        index = bounds.end;
        continue;
      }
    }
    index = nameEnd;
  }
  return null;
}

/** 把一段正文里的组件标签逐个重写；区间外的内容原样保留。 */
function transformSegment(text: string, state: TransformState): string {
  let output = '';
  let cursor = 0;

  TAG_START.lastIndex = 0;
  let match = TAG_START.exec(text);
  while (match) {
    const component = resolveComponentName(match[1]);
    if (!component) {
      match = TAG_START.exec(text);
      continue;
    }

    const nameEnd = match.index + 1 + match[1].length;
    const bounds = findTagEnd(text, nameEnd);
    if (!bounds) {
      match = TAG_START.exec(text);
      continue;
    }

    const { end: openEnd, selfClosing } = bounds;
    const attributesText = text.slice(nameEnd, selfClosing ? openEnd - 2 : openEnd - 1);
    output += text.slice(cursor, match.index);

    if (match[1] !== component) {
      warnWith(state, `组件名「${match[1]}」大小写不对，已归一为「${component}」`);
    }
    // 插槽文本只用来给 `LyricCard` 找标题，不参与标签重写。
    const slot = selfClosing ? null : findClosingTag(text, openEnd, component);
    const slotText = slot ? text.slice(openEnd, slot.start) : '';

    const rewritten = rewriteTag(component, attributesText, selfClosing, state, slotText);
    if (!rewritten) {
      output += text.slice(match.index, openEnd);
      cursor = openEnd;
      TAG_START.lastIndex = openEnd;
      match = TAG_START.exec(text);
      continue;
    }

    let consumed = openEnd;
    let tagText = rewritten.tag;
    if (!selfClosing) {
      const closing = /^\s*<\/([A-Za-z][\w.:-]*)\s*>/.exec(text.slice(openEnd));
      const closingName = closing?.[1] ?? '';
      // 小写标签归一之后，收尾标签的名字也要忽略大小写，否则会留下一个没有开头的 `</confetti>`。
      const sameName = closingName !== '' && (closingName === component
        || (match[1] !== component && closingName.toLowerCase() === component.toLowerCase()));
      if (closing && sameName) {
        // `<LyricLine ...></LyricLine>`：写成自闭合并吃掉收尾标签。
        consumed = openEnd + closing[0].length;
        tagText = rewritten.selfClosingTag;
      } else if (LEAF_COMPONENTS.has(component) && !text.includes(`</${component}`)) {
        // 叶组件本来就没有插槽，缺收尾标签时补成自闭合。
        tagText = rewritten.selfClosingTag;
      }
    }

    output += tagText;
    cursor = consumed;
    TAG_START.lastIndex = consumed;
    match = TAG_START.exec(text);
  }

  return output + text.slice(cursor);
}

/**
 * 把正文里的 Vue 组件翻译成 MDX。
 *
 * 围栏代码块与 HTML 注释内的片段整段跳过；`CourseIndex` 的 `:groups` 会静态求值成
 * `groups={[...]}`，封面另行交给 `coverAssignments`，由主流程补 `frontmatter.cover`。
 */
export function transformComponents(input: ComponentTransformInput): ComponentTransformResult {
  const hints = scanPageHints(input.body);
  const heading = hints.heading || plainHeadingText(input.docHeading ?? '');
  const state: TransformState = {
    doc: input.doc,
    imports: [],
    importBySource: new Map<string, string>(),
    coverAssignments: [],
    coveredDocs: new Set<string>(),
    warnings: [],
    input,
    hints: { ...hints, heading },
    imageCount: 0,
  };

  const ranges = findSkippedRanges(input.body);
  let body = '';
  let cursor = 0;
  for (const range of ranges) {
    body += transformSegment(input.body.slice(cursor, range.start), state);
    body += input.body.slice(range.start, range.end);
    cursor = range.end;
  }
  body += transformSegment(input.body.slice(cursor), state);

  return {
    body,
    imports: state.imports,
    coverAssignments: state.coverAssignments,
    usesComponents: hasVueComponents(body),
    warnings: state.warnings,
  };
}
