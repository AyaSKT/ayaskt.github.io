/**
 * 侧栏静态解析 + 课程目录生成。
 *
 * 侧栏配置直接来自旧站的 `.vitepress/config.mts`：这里用 acorn 的
 * `parseExpressionAt` 在源码里定位 `sidebar:` 后面的表达式并解析成 AST，
 * 全程零 `eval`，因此配置文件不需要被执行也能取到结构。
 *
 * 生成侧负责把「课程声明 + 文档清单 + 侧栏模型」拼成 `src/data/courses.ts`
 * 需要的 `CourseCatalogEntry`，并渲染成可直接 `tsc` 的源码。所有输出都是
 * 字面量、按固定顺序书写，重复运行结果一致。
 */
import { parseExpressionAt } from 'acorn';
import type { Expression, ObjectExpression } from 'acorn';

import {
  EXTRA_GROUPS,
  ORDER_OVERRIDES,
  SECTION_ORDER,
  SIDEBAR_LABELS,
  describeOrderPrefix,
} from './overrides.ts';
import type { ExtraGroupDefinition } from './overrides.ts';
import type {
  CourseDefinition,
  DocFormat,
  DocFrontmatter,
  MigrationDoc,
  SectionId,
} from './types.ts';
import type { CourseNode, CourseSpec } from '../../src/data/courses.ts';

/** 中文自然序：`第 2 讲` 排在 `第 10 讲` 前面。 */
const NATURAL_COLLATOR = new Intl.Collator('zh-CN', { numeric: true });

/** acorn 的解析选项：只解表达式，容忍 `.mts` 里常见的现代语法。 */
const PARSE_OPTIONS = { ecmaVersion: 'latest', sourceType: 'module' } as const;

/** 兜底分组名：VitePress 里没写 `text` 的节点用它。 */
const FALLBACK_GROUP_LABEL = '分组';

/** 侧栏没覆盖到的文档统一收进这个分组，不静默丢失。 */
const OTHER_GROUP_LABEL = '其他';

/** 侧栏的一项：`text` 是显示名；`link` 在以 `/` 开头时表示源根相对路径。 */
export interface SidebarItem {
  text: string;
  link?: string;
  items?: SidebarItem[];
}

/** 侧栏的一个分组：VitePress 里带 `items` 的节点。 */
export interface SidebarGroup {
  label: string;
  items: SidebarItem[];
}

/** 侧栏模型：分组树 + 深度优先去重后的链接序列。 */
export interface SidebarModel {
  groups: SidebarGroup[];
  links: string[];
}

/** 一门课程的生成结果：声明、`CourseSpec` 与侧栏树。 */
export interface CourseCatalogEntry {
  readonly course: CourseDefinition;
  readonly spec: CourseSpec;
  readonly children: CourseNode[];
}

/** 生成课程的入参。 */
export interface BuildCourseCatalogInput {
  readonly courses: readonly CourseDefinition[];
  readonly docs: readonly MigrationDoc[];
  readonly sidebars: Readonly<Record<string, SidebarModel>>;
  /** 课程索引里的中文短标题，键为不带扩展名的 targetBase。 */
  readonly indexTitles?: ReadonlyMap<string, string>;
  /** 目标文档格式覆盖：`targetBase` → `md` / `mdx`；缺省按 `.md` 处理。 */
  readonly formats?: Readonly<Record<string, DocFormat>>;
  /** 需要上报的告警（例如 aiml 找不到补充笔记）。 */
  readonly onWarning?: (message: string) => void;
}

/** 尾部分组的选材结果。 */
export interface ExtraGroupSelection {
  readonly docs: readonly MigrationDoc[];
  readonly warning?: string;
}

/** `early/ms/index.mdx` 的渲染结果。 */
export interface MsLandingPage {
  readonly targetBase: string;
  readonly format: DocFormat;
  readonly frontmatter: DocFrontmatter;
  readonly body: string;
}

/** 解析阶段的中间节点：链接已经按所在目录归一，`items` 是嵌套项。 */
interface RawSidebarEntry {
  readonly text: string;
  readonly link?: string;
  readonly items: readonly RawSidebarEntry[];
}

/** 课程树里的分组草稿：保留成员文档，方便排序与告警。 */
interface GroupDraft {
  readonly id: string;
  readonly label: string;
  readonly children: CourseNode[];
  readonly docs: readonly MigrationDoc[];
}

/** 生成过程中的共享上下文。 */
interface CatalogContext {
  readonly lookup: ReadonlyMap<string, MigrationDoc>;
  readonly used: Set<string>;
  readonly reserved: ReadonlySet<string>;
  readonly landing: MigrationDoc | undefined;
  readonly formats: Readonly<Record<string, DocFormat>> | undefined;
  readonly indexTitles: BuildCourseCatalogInput['indexTitles'];
  readonly groupIds: Set<string>;
}

/** 路径的 basename（POSIX 语义）。 */
function basename(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const index = normalized.lastIndexOf('/');
  return index === -1 ? normalized : normalized.slice(index + 1);
}

/** 把路径折成无 `..` 的 POSIX 写法，保留前导 `/`。 */
function collapsePath(path: string): string {
  const absolute = path.startsWith('/');
  const segments: string[] = [];
  for (const segment of path.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }
  const joined = segments.join('/');
  return absolute ? `/${joined}` : joined;
}

/** 外部链接（协议头或 `//` 开头）不参与站内路径归一。 */
function isExternalLink(link: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith('//');
}

/** 字符串字面量的转义写法：生成源码统一用单引号。 */
function quote(value: string): string {
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
}

/** 取字符串字面量或「无插值模板字符串」的值。 */
function literalString(node: Expression): string | undefined {
  if (node.type === 'Literal') {
    return typeof node.value === 'string' ? node.value : undefined;
  }
  if (node.type === 'TemplateLiteral') {
    if (node.expressions.length > 0) return undefined;
    const quasi = node.quasis[0];
    if (!quasi) return undefined;
    return quasi.value.cooked ?? quasi.value.raw;
  }
  return undefined;
}

/** 取对象字面量的键名；计算属性与非字面量键返回 `undefined`。 */
function propertyKey(property: { key: Expression; computed: boolean }): string | undefined {
  if (property.computed) return undefined;
  if (property.key.type === 'Identifier') return property.key.name;
  return literalString(property.key);
}

/** 表达式在源码里的行列描述，供报错使用。 */
function describePosition(source: string, index: number): string {
  const before = source.slice(0, index);
  const line = before.split('\n').length;
  const column = index - before.lastIndexOf('\n');
  return `第 ${line} 行第 ${column} 列`;
}

/** 统一错误信息里的 message 部分。 */
function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 跳过 `//` 行注释，返回下一行起点。 */
function skipLineComment(source: string, index: number): number {
  const newline = source.indexOf('\n', index + 2);
  return newline === -1 ? source.length : newline + 1;
}

/** 跳过块注释，返回注释结束之后的位置。 */
function skipBlockComment(source: string, index: number): number {
  const end = source.indexOf('*/', index + 2);
  return end === -1 ? source.length : end + 2;
}

/** 跳过单引号 / 双引号 / 模板字符串，返回闭合引号的下标。 */
function skipQuoted(source: string, index: number): number {
  const quoteChar = source[index];
  let cursor = index + 1;
  while (cursor < source.length) {
    const char = source[cursor];
    if (char === '\\') {
      cursor += 2;
      continue;
    }
    if (char === quoteChar) return cursor;
    if (char === '\n' && quoteChar !== '`') return cursor;
    cursor += 1;
  }
  return source.length;
}

/** 读一个标识符的结束位置。 */
function skipIdentifier(source: string, index: number): number {
  let cursor = index;
  while (cursor < source.length && /[A-Za-z0-9_$]/.test(source[cursor] ?? '')) cursor += 1;
  return cursor;
}

/** 跳过空白，返回下一个有意义的下标。 */
function nextSignificant(source: string, index: number): number {
  let cursor = index;
  while (cursor < source.length && /\s/.test(source[cursor] ?? '')) cursor += 1;
  return cursor;
}

/**
 * 收集所有可能是 sidebar 值的起点。
 *
 * 一类是 `sidebar:` 右侧（跳过注释与字符串，`// sidebar: ...` 之类的说明不会误判），
 * 另一类是 `const sidebar = …` 的初始化式，覆盖 `defineConfig({ sidebar })` 这种简写。
 * 候选位置要等真正解析成功后才算数，因此顺序不影响正确性。
 */
function collectSidebarCandidates(source: string): number[] {
  const candidates: number[] = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index] ?? '';
    if (char === '/' && source[index + 1] === '/') {
      index = skipLineComment(source, index);
      continue;
    }
    if (char === '/' && source[index + 1] === '*') {
      index = skipBlockComment(source, index);
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      const end = skipQuoted(source, index);
      const text = source.slice(index + 1, end);
      if (text === 'sidebar') {
        const colon = nextSignificant(source, end + 1);
        if (source[colon] === ':') candidates.push(nextSignificant(source, colon + 1));
      }
      index = end + 1;
      continue;
    }
    if (/[A-Za-z_$]/.test(char)) {
      const end = skipIdentifier(source, index);
      if (source.slice(index, end) === 'sidebar') {
        const colon = nextSignificant(source, end);
        if (source[colon] === ':') candidates.push(nextSignificant(source, colon + 1));
      }
      index = end;
      continue;
    }
    index += 1;
  }
  candidates.push(...findDeclarationStarts(source, 'sidebar'));
  // 含正则字面量或嵌套模板字符串的大型 TypeScript 配置会让简易引号扫描失步，
  // 兜底直接按行扫描未被行注释盖住的 `sidebar:` / `'sidebar':` / `"sidebar":`。
  for (const match of source.matchAll(/(?:^|[^\w$])(?:['"]sidebar['"]|sidebar)\s*:/gm)) {
    const lineStart = source.lastIndexOf('\n', match.index) + 1;
    const prefix = source.slice(lineStart, match.index);
    if (prefix.includes('//')) continue;
    const candidate = nextSignificant(source, match.index + match[0].length);
    if (!candidates.includes(candidate)) candidates.push(candidate);
  }
  return candidates;
}

/** 在源码里找 `const NAME =` 的全部初始化表达式起点（可能就是 `sidebar` 本身）。 */
function findDeclarationStarts(source: string, name: string): number[] {
  const starts: number[] = [];
  const pattern = new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*(?::[^=]+)?=\\s*`, 'g');
  for (const match of source.matchAll(pattern)) {
    const start = match.index + match[0].length;
    try {
      parseSidebarExpressionAt(source, start);
      starts.push(start);
    } catch {
      // 命中在注释或字符串里，跳过。
    }
  }
  return starts;
}

/** 侧栏值可接受的形态：对象、数组，以及字符串与无插值模板字符串。 */
function isSidebarShaped(expression: Expression): boolean {
  if (expression.type === 'ObjectExpression' || expression.type === 'ArrayExpression') return true;
  if (expression.type === 'Literal') return typeof expression.value === 'string';
  if (expression.type === 'TemplateLiteral') return expression.expressions.length === 0;
  return false;
}

/** 顺着标识符找到它的声明值；找不到或解不动时返回 `undefined`。 */
function resolveIdentifierChain(source: string, expression: Expression): Expression | undefined {
  let current = expression;
  const visited = new Set<string>();
  while (current.type === 'Identifier' && !visited.has(current.name) && visited.size < 4) {
    visited.add(current.name);
    const start = findDeclarationStarts(source, current.name)[0];
    if (start === undefined) return undefined;
    try {
      current = parseSidebarExpressionAt(source, start);
    } catch {
      return undefined;
    }
  }
  return current;
}

/**
 * 定位并解析 `sidebar` 的值。
 *
 * 逐个候选位置解析：第一处失败或被解析成类型标注（`const sidebar: Theme.Sidebar = …`
 * 里的 `sidebar:`）时继续往后试，直到拿到对象 / 数组形态的值；全都不成时抛错。
 */
function resolveSidebarExpression(source: string): Expression {
  const candidates = collectSidebarCandidates(source);
  let failure: string | undefined;
  for (const start of candidates) {
    let expression: Expression;
    try {
      expression = parseSidebarExpressionAt(source, start);
    } catch (error) {
      failure ??= messageOf(error);
      continue;
    }
    const resolved = resolveIdentifierChain(source, expression);
    if (resolved !== undefined && isSidebarShaped(resolved)) return resolved;
  }
  throw new Error(
    failure === undefined
      ? '[sidebar] 配置里找不到可静态解析的 sidebar 值'
      : `[sidebar] ${failure}`,
  );
}

/**
 * 找到从 `start` 开始的字面量（数组 / 对象）的结束下标。
 *
 * acorn 的 `parseExpressionAt` 会把紧跟字面量之后的逗号当成序列表达式，
 * 于是 `sidebar: [...]` + `,` 会一路读到外层的 `}` 并报错。这里先按括号配对
 * 截出完整字面量，再让 acorn 只解析这一片。
 */
function findLiteralEnd(source: string, start: number): number {
  let depth = 0;
  let index = start;
  while (index < source.length) {
    const char = source[index] ?? '';
    if (char === '"' || char === "'" || char === '`') {
      index = skipQuoted(source, index) + 1;
      continue;
    }
    if (char === '/' && source[index + 1] === '/') {
      index = skipLineComment(source, index);
      continue;
    }
    if (char === '/' && source[index + 1] === '*') {
      index = skipBlockComment(source, index);
      continue;
    }
    if (char === '[' || char === '{') {
      depth += 1;
      index += 1;
      continue;
    }
    if (char === ']' || char === '}') {
      depth -= 1;
      if (depth === 0) return index;
      index += 1;
      continue;
    }
    index += 1;
  }
  return -1;
}

/** 在指定位置解析表达式，失败时报告行列与原始信息。 */
function parseSidebarExpressionAt(source: string, start: number): Expression {
  const position = nextSignificant(source, start);
  const char = source[position] ?? '';
  try {
    if (char === '[' || char === '{') {
      const end = findLiteralEnd(source, position);
      if (end === -1) throw new Error('字面量没有闭合');
      return parseExpressionAt(source.slice(position, end + 1), 0, PARSE_OPTIONS);
    }
    // 简写 `sidebar`：直接按标识符处理，避免把后面的逗号吃成序列表达式。
    const identifier = /^[A-Za-z_$][\w$]*/.exec(source.slice(position));
    if (identifier) {
      const name = identifier[0];
      return { type: 'Identifier', name, start: 0, end: name.length } as Expression;
    }
    return parseExpressionAt(source, position, PARSE_OPTIONS);
  } catch (error) {
    throw new Error(
      `[sidebar] 解析失败（${describePosition(source, position)}）：${messageOf(error)}`,
    );
  }
}

/** 把 `link` 拼到目录前缀后面，返回源根相对写法。 */
function joinLink(baseDir: string, link: string): string {
  const trimmed = link.trim();
  if (!trimmed) return trimmed;
  if (isExternalLink(trimmed) || trimmed.startsWith('/')) return trimmed;
  if (!baseDir) return trimmed;
  const base = baseDir.endsWith('/') ? baseDir : `${baseDir}/`;
  const collapsed = collapsePath(`${base}${trimmed}`);
  return trimmed.endsWith('/') && !collapsed.endsWith('/') ? `${collapsed}/` : collapsed;
}

/** 把映射形态的键（`/Y3S1/CPS_N/`）补成以 `/` 开头、以 `/` 结尾的目录前缀。 */
function toBaseDirectory(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  const withSlash = trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
  return withSlash.startsWith('/') ? withSlash : `/${withSlash}`;
}

/** 判断链接指向目录（以 `/` 结尾或没有扩展名）。 */
function looksLikeDirectory(link: string): boolean {
  const trimmed = link.trim();
  if (!trimmed) return false;
  if (trimmed.endsWith('/')) return true;
  return !/\.[A-Za-z0-9]+$/.test(trimmed);
}

/** 从链接里取一个可读的兜底标题。 */
function textFromLink(link: string): string {
  const trimmed = link.trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
  const index = trimmed.lastIndexOf('/');
  const name = index === -1 ? trimmed : trimmed.slice(index + 1);
  return name.replace(/\.mdx?$/i, '') || trimmed || link.trim();
}

/** 数组字面量 → 中间节点；展开运算符无法静态求值，直接跳过。 */
function convertArray(node: Expression, baseDir: string): RawSidebarEntry[] {
  if (node.type !== 'ArrayExpression') {
    const item = convertEntry(node, baseDir);
    return item ? [item] : [];
  }
  const entries: RawSidebarEntry[] = [];
  for (const element of node.elements) {
    if (!element) continue;
    if (element.type === 'SpreadElement') continue;
    if (element.type === 'ArrayExpression') {
      entries.push(...convertArray(element, baseDir));
      continue;
    }
    const entry = convertEntry(element, baseDir);
    if (entry) entries.push(entry);
  }
  return entries;
}

/** 单个表达式 → 中间节点：对象、字符串、无插值模板字符串。 */
function convertEntry(node: Expression, baseDir: string): RawSidebarEntry | undefined {
  if (node.type === 'ObjectExpression') return convertItem(node, baseDir);
  const link = literalString(node);
  if (link === undefined) return undefined;
  return { text: textFromLink(link), link: joinLink(baseDir, link), items: [] };
}

/** 对象字面量 → 中间节点：读 `text` / `link` / `items`，忽略 `collapsed`。 */
function convertItem(node: ObjectExpression, baseDir: string): RawSidebarEntry {
  let text = '';
  let rawLink: string | undefined;
  let itemsNode: Expression | undefined;
  for (const property of node.properties) {
    if (property.type !== 'Property') continue;
    const key = propertyKey(property);
    if (key === 'text' || key === 'title') {
      text = literalString(property.value) ?? text;
      continue;
    }
    if (key === 'link') {
      rawLink = literalString(property.value) ?? rawLink;
      continue;
    }
    if (key === 'items') itemsNode = property.value;
  }

  let link = rawLink === undefined ? undefined : joinLink(baseDir, rawLink);
  let childBase = baseDir;
  if (link !== undefined && itemsNode !== undefined && looksLikeDirectory(link)) {
    // 分组自带的目录链接同时是子项的基准目录，补上尾斜杠后语义才稳定。
    if (!link.endsWith('/')) link = `${link}/`;
    childBase = link;
  }
  const items = itemsNode === undefined ? [] : convertArray(itemsNode, childBase);
  const label = text.trim() || (link === undefined ? '' : textFromLink(link)) || FALLBACK_GROUP_LABEL;
  return link === undefined ? { text: label, items } : { text: label, link, items };
}

/** 映射形态的对象字面量：键是目录前缀，值是该目录下的条目数组。 */
function convertMapping(node: ObjectExpression): RawSidebarEntry[] {
  const entries: RawSidebarEntry[] = [];
  for (const property of node.properties) {
    if (property.type !== 'Property') continue;
    const key = propertyKey(property);
    if (key === undefined) continue;
    const baseDir = toBaseDirectory(key);
    const value = property.value;
    if (value.type === 'ArrayExpression' || value.type === 'ObjectExpression') {
      entries.push(...convertArray(value, baseDir));
      continue;
    }
    const entry = convertEntry(value, baseDir);
    if (entry) entries.push(entry);
  }
  return entries;
}

/** 对象字面量是否是一个条目（含 `text` / `link` / `items` 键）。 */
function isItemObject(node: ObjectExpression): boolean {
  return node.properties.some((property) => {
    if (property.type !== 'Property') return false;
    const key = propertyKey(property);
    return key === 'text' || key === 'title' || key === 'link' || key === 'items';
  });
}

/** 顶层表达式 → 中间节点数组。 */
function toRootEntries(expression: Expression): RawSidebarEntry[] {
  if (expression.type === 'ArrayExpression') return convertArray(expression, '');
  if (expression.type === 'ObjectExpression') {
    return isItemObject(expression) ? [convertItem(expression, '')] : convertMapping(expression);
  }
  const entry = convertEntry(expression, '');
  return entry ? [entry] : [];
}

/** 深度优先收集链接，重复的只留第一次出现的位置。 */
function collectLinks(
  entries: readonly RawSidebarEntry[],
  into: string[],
  seen: Set<string>,
): void {
  for (const entry of entries) {
    if (entry.link !== undefined && !seen.has(entry.link)) {
      seen.add(entry.link);
      into.push(entry.link);
    }
    collectLinks(entry.items, into, seen);
  }
}

/** 中间节点 → `SidebarItem`。 */
function toSidebarItems(entries: readonly RawSidebarEntry[]): SidebarItem[] {
  return entries.map((entry) => {
    const item: SidebarItem = { text: entry.text };
    if (entry.link !== undefined) item.link = entry.link;
    if (entry.items.length > 0) item.items = toSidebarItems(entry.items);
    return item;
  });
}

/**
 * 静态解析侧栏配置。
 *
 * 支持 `[{ text, link, items, collapsed }]`、纯数组、单双引号、无插值模板
 * 字符串与任意层嵌套，也支持 `{ '/path/': [...] }` 这种映射写法（映射键会
 * 拼到相对链接前面）。解析失败抛带行列的错误。
 */
export function parseSidebarConfig(source: string): SidebarModel {
  const expression = resolveSidebarExpression(source);
  const entries = toRootEntries(expression);
  const links: string[] = [];
  collectLinks(entries, links, new Set());

  const groups: SidebarGroup[] = [];
  for (const entry of entries) {
    if (entry.items.length === 0) continue;
    const label = entry.text.trim() || FALLBACK_GROUP_LABEL;
    groups.push({ label, items: toSidebarItems(entry.items) });
  }
  return { groups, links };
}

/**
 * 侧栏链接 → 源根相对的源文件路径。
 *
 * 目录链接补 `index.md`，其余补 `.md`；`#锚点`、`?query` 与外部链接直接丢弃。
 */
function sidebarLinkToSourcePath(link: string): string | undefined {
  const trimmed = link.trim();
  if (!trimmed || isExternalLink(trimmed)) return undefined;
  const withoutTail = trimmed.split('#')[0]?.split('?')[0] ?? '';
  if (!withoutTail.trim()) return undefined;
  const isDirectory = withoutTail.endsWith('/');
  let sourcePath = collapsePath(withoutTail).replace(/^\/+/, '');
  if (!sourcePath) return undefined;
  if (isDirectory) return `${sourcePath}/index.md`;
  sourcePath = sourcePath.replace(/\.html?$/i, '');
  if (!/\.mdx?$/i.test(sourcePath)) sourcePath = `${sourcePath}.md`;
  return sourcePath;
}

/** 侧栏链接 → 深度优先序号，从 1 开始，同一路径只记第一次。 */
export function sidebarOrderHints(model: SidebarModel): Record<string, number> {
  const hints: Record<string, number> = {};
  let next = 1;
  for (const link of model.links) {
    const sourcePath = sidebarLinkToSourcePath(link);
    if (sourcePath === undefined) continue;
    if (hints[sourcePath] !== undefined) continue;
    hints[sourcePath] = next;
    next += 1;
  }
  return hints;
}

/** 文档排序：`order` 升序，同序再按源路径中文自然序。 */
function compareDocs(a: MigrationDoc, b: MigrationDoc): number {
  return a.order - b.order || NATURAL_COLLATOR.compare(a.sourcePath, b.sourcePath);
}

/** 文档排序：侧栏提示优先，其余按 `order`。 */
function compareWithHints(
  a: MigrationDoc,
  b: MigrationDoc,
  hints: Readonly<Record<string, number>>,
): number {
  const aHint: number | undefined = hints[a.sourcePath];
  const bHint: number | undefined = hints[b.sourcePath];
  if (aHint !== undefined || bHint !== undefined) {
    if (aHint === undefined) return 1;
    if (bHint === undefined) return -1;
    if (aHint !== bHint) return aHint - bHint;
  }
  return compareDocs(a, b);
}

/** 课程排序：分区 → 课程 order → id。 */
function compareCourses(a: CourseDefinition, b: CourseDefinition): number {
  return sectionIndex(a.section) - sectionIndex(b.section)
    || a.order - b.order
    || NATURAL_COLLATOR.compare(a.id, b.id);
}

/** 分区在导航轨里的序号，未知分区排到最后。 */
function sectionIndex(section: SectionId): number {
  const index = SECTION_ORDER.indexOf(section);
  return index === -1 ? SECTION_ORDER.length : index;
}

/** 分组标题 → 稳定的分组 id 片段。 */
function groupIdFromLabel(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[\s\u3000]+/g, '-')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'group';
}

/** 同一门课内唯一的记录 id。 */
function uniqueGroupId(label: string, context: CatalogContext): string {
  const base = groupIdFromLabel(label);
  let candidate = base;
  let suffix = 2;
  while (context.groupIds.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  context.groupIds.add(candidate);
  return candidate;
}

/** 文档节点的 id：默认 `.md`，`ms` 首页这类特例走 `.mdx`。 */
function nodeId(
  doc: MigrationDoc,
  formats: Readonly<Record<string, DocFormat>> | undefined,
): string {
  const override = formats === undefined ? undefined : formats[doc.targetBase];
  const format: DocFormat = override ?? (doc.courseId === 'ms' && doc.isLanding ? 'mdx' : 'md');
  return `${doc.targetBase}.${format}`;
}

/** 保留原站讲次、分卷和专业缩写，去掉重复的英文前缀及译名。 */
function sidebarDocLabel(doc: MigrationDoc, context: CatalogContext, text: string): string {
  const override = SIDEBAR_LABELS[doc.sourcePath];
  if (override) return override;
  const label = text.trim()
    .replace(/^(?:Lec(?:ture)?\.?|Ch|Ex|Rev)\s*(?=\d)/, '')
    .replace(/^Block (\d+) 例题 Examples$/, '第 $1 单元例题');
  if (/\p{Script=Han}/u.test(label)) return label;
  // EPMF 旧侧栏只有 Lecture 13 II 等编号，中文题名取自同一讲的课程卡片。
  const title = context.indexTitles?.get(doc.targetBase);
  if (!title) return '';
  return /^\d+(?:[.-]\d+)*(?: I{1,3})?$/.test(label) ? `${label} ${title}` : title;
}

function docNode(doc: MigrationDoc, context: CatalogContext, text = ''): CourseNode {
  const label = sidebarDocLabel(doc, context, text);
  return { kind: 'doc', id: nodeId(doc, context.formats), ...(label ? { label } : {}) };
}

/** 仅翻译显示文案，分组 id 仍由原始标题生成。 */
function sidebarGroupLabel(label: string): string {
  return label
    .replace(/^Week (\d+)$/, '第 $1 周')
    .replace(/^Block (\d+) /, '第 $1 单元 ')
    .replace(/^Part (I{1,2}) /, (_, roman: string) => `第 ${roman.length} 部分 `)
    .replace(/^Part (\d+) (?:— )?/, '第 $1 部分 ')
    .replace(/^MS Review Notes$/, '复习笔记')
    .replace(/^(?:Extra 复习|复习 Review)$/, '复习')
    .replace(/^(进化计算|机器学习) (?:Evolutionary Computation|Machine Learning)$/, '$1');
}

/** 认领一篇文档：落地页、保留文档与已用过的文档都不重复进树。 */
function claimDoc(context: CatalogContext, doc: MigrationDoc | undefined): boolean {
  if (!doc) return false;
  if (context.landing && doc.targetBase === context.landing.targetBase) return false;
  if (context.reserved.has(doc.targetBase)) return false;
  if (context.used.has(doc.targetBase)) return false;
  context.used.add(doc.targetBase);
  return true;
}

/** 按侧栏条目建树：叶子进文档节点，带 `items` 的节点进分组节点。 */
function buildSidebarNodes(
  items: readonly SidebarItem[],
  context: CatalogContext,
): { nodes: CourseNode[]; docs: MigrationDoc[] } {
  const nodes: CourseNode[] = [];
  const docs: MigrationDoc[] = [];
  for (const item of items) {
    const link = item.link;
    const linked = link === undefined ? undefined : context.lookup.get(sidebarLinkToSourcePath(link) ?? '');
    const nestedItems = item.items;
    if (nestedItems === undefined || nestedItems.length === 0) {
      if (linked && claimDoc(context, linked)) {
        nodes.push(docNode(linked, context, item.text));
        docs.push(linked);
      }
      continue;
    }

    const nested = buildSidebarNodes(nestedItems, context);
    const children: CourseNode[] = [];
    const claimed: MigrationDoc[] = [];
    if (linked && claimDoc(context, linked)) {
      children.push(docNode(linked, context, item.text));
      claimed.push(linked);
    }
    children.push(...nested.nodes);
    claimed.push(...nested.docs);
    if (children.length === 0) continue;
    const label = item.text.trim() || FALLBACK_GROUP_LABEL;
    nodes.push({ kind: 'group', id: uniqueGroupId(label, context), label: sidebarGroupLabel(label), children });
    docs.push(...claimed);
  }
  return { nodes, docs };
}

/** 读 frontmatter 里的字符串字段，缺失时返回空串。 */
function frontmatterString(doc: MigrationDoc, key: string): string {
  const value = doc.frontmatter[key];
  return typeof value === 'string' ? value : '';
}

/**
 * `supplementary` 规则的第二档关键词：AIML 的两篇补充资料按主题命名
 * （`特征选择vs降维区别.md`、`特征选择方法对比表.md`），标题与分类里都没有「补充」。
 */
const SUPPLEMENTARY_TOPIC_KEYWORD = '特征选择';

/** `supplementary` 规则按课程收紧时的课程 id：只有 `aiml` 用「非讲义即补充」这一档。 */
const SUPPLEMENTARY_FALLBACK_COURSE_ID = 'aiml';

/** AIML 目录里属于正课的讲义文件名前缀：`EC Lecture …` / `ML Lecture …`。 */
const AIML_LECTURE_PREFIXES: readonly string[] = ['EC Lecture', 'ML Lecture'];

/**
 * 判断一篇文档是不是 `supplementary` 规则要找的补充资料。
 *
 * 三档口径：标题 / 分类 / 文件名含声明的关键词；含主题关键词「特征选择」；`aiml` 里既不是
 * 落地页、也不是 `EC Lecture` / `ML Lecture` 讲义的其余文档（该目录只剩补充资料）。
 */
function isSupplementaryDoc(doc: MigrationDoc, courseId: string, keyword: string): boolean {
  const title = frontmatterString(doc, 'title');
  const category = frontmatterString(doc, 'category');
  // 旧站不少笔记靠文件名说话，frontmatter 里没有 title，这里一并匹配。
  const name = basename(doc.sourcePath).replace(/\.mdx?$/i, '');
  if (title.includes(keyword) || category.includes(keyword) || name.includes(keyword)) return true;
  const topic = SUPPLEMENTARY_TOPIC_KEYWORD;
  if (title.includes(topic) || category.includes(topic) || name.includes(topic)) return true;
  if (courseId !== SUPPLEMENTARY_FALLBACK_COURSE_ID || doc.isLanding) return false;
  return !AIML_LECTURE_PREFIXES.some((prefix) => name.startsWith(prefix));
}

/**
 * 按规则挑出尾部分组的文档。
 *
 * `legacy`：整门课的旧版材料；`supplementary`：见 {@link isSupplementaryDoc}，命中后取末尾
 * `limit` 篇；一条都没命中时退回该课末尾 `limit` 篇并给出告警。
 */
export function resolveExtraGroupDocs(
  definition: ExtraGroupDefinition,
  docs: readonly MigrationDoc[],
): ExtraGroupSelection {
  const ordered = [...docs].sort(compareDocs);
  if (definition.rule.kind === 'legacy') {
    return { docs: ordered.filter((doc) => doc.legacy) };
  }
  const { keyword, limit, warning } = definition.rule;
  const matched = ordered.filter((doc) => isSupplementaryDoc(doc, definition.courseId, keyword));
  if (matched.length > 0) {
    return { docs: matched.slice(Math.max(matched.length - limit, 0)) };
  }
  const tail = ordered.slice(Math.max(ordered.length - limit, 0));
  return tail.length === 0 ? { docs: tail } : { docs: tail, warning };
}

/** 分组是否对应某个顺序前缀（id、标题或成员文件名都能命中）。 */
function groupMatchesPrefix(group: GroupDraft, prefix: string): boolean {
  const needle = prefix.toUpperCase();
  if (group.id.toUpperCase().startsWith(needle)) return true;
  if (group.label.toUpperCase().includes(needle)) return true;
  return group.docs.some((doc) => basename(doc.sourcePath).toUpperCase().startsWith(needle));
}

/** 把顺序前缀分组挪到末尾，并按声明顺序排列（`ms`：B4P3 → B4P1 → B4P2 → B4P4）。 */
function applyPrefixGroupOrder(
  groups: readonly GroupDraft[],
  prefixes: readonly string[],
): GroupDraft[] {
  if (prefixes.length === 0) return [...groups];
  const matched = new Map<string, GroupDraft>();
  const rest: GroupDraft[] = [];
  for (const group of groups) {
    const prefix = prefixes.find((candidate) => groupMatchesPrefix(group, candidate));
    if (prefix === undefined) rest.push(group);
    else if (!matched.has(prefix)) matched.set(prefix, group);
    else rest.push(group);
  }
  const ordered = prefixes
    .map((prefix) => matched.get(prefix))
    .filter((group): group is GroupDraft => group !== undefined);
  return [...rest, ...ordered];
}

/**
 * 课程首页的目标主干（不含扩展名）：三门特例写死，其余走 `<targetDir>/index`。
 *
 * `ms` 的首页由 `renderMsLanding` 生成成 `.mdx`；`changelog` 没有自己的目录，
 * 落在 `misc/changelog`；`golden-songs` 由旧单文件升级成目录首页。
 */
const LANDING_OVERRIDES: Readonly<Record<string, string>> = {
  ms: 'early/ms/index',
  changelog: 'misc/changelog',
  'golden-songs': 'misc/golden-songs/index',
};

/**
 * 课程的 `category` 口径：与文档 frontmatter 的 `category` 保持一致。
 *
 * 杂项两门课写 `杂项`，其余课程写课程全名（`移动通信 MC`），而不是导航轨的
 * 分区名（`第四学年`）；这样课程入口与它下面的讲义用的是同一套说法。
 */
function courseCategoryLabel(course: CourseDefinition): string {
  return course.section === 'misc' ? course.category : course.title;
}

/**
 * 按课程声明推导课程首页 id。
 *
 * 扩展名优先取 `formats` 里登记的实际格式（课程首页真的落成 `.mdx` 时不能还写
 * `.md`）；`ms` 没有登记时固定 `.mdx`，其余退回 `.md`。
 */
export function courseLandingId(
  course: CourseDefinition,
  formats?: Readonly<Record<string, DocFormat>>,
): string {
  const base = LANDING_OVERRIDES[course.id] ?? `${course.targetDir}/index`;
  const format: DocFormat = formats?.[base] ?? (course.id === 'ms' ? 'mdx' : 'md');
  return `${base}.${format}`;
}

/** 生成一门课程：侧栏分组 + 未覆盖文档 + 尾部分组。 */
function buildCatalogEntry(
  course: CourseDefinition,
  docs: readonly MigrationDoc[],
  input: BuildCourseCatalogInput,
): CourseCatalogEntry {
  const landing = docs.find((doc) => doc.isLanding && !doc.legacy);
  const body = docs.filter((doc) => doc !== landing);
  const model: SidebarModel | undefined = input.sidebars[course.id];
  const hints: Readonly<Record<string, number>> = model === undefined ? {} : sidebarOrderHints(model);

  const extras = EXTRA_GROUPS
    .filter((definition) => definition.courseId === course.id)
    .map((definition) => ({ definition, selection: resolveExtraGroupDocs(definition, body) }));
  for (const extra of extras) {
    if (extra.selection.warning !== undefined && input.onWarning) {
      input.onWarning(`[catalog] ${extra.selection.warning}`);
    }
  }
  const reserved = new Set(
    extras.flatMap((extra) => extra.selection.docs.map((doc) => doc.targetBase)),
  );

  const context: CatalogContext = {
    lookup: new Map(
      body
        .filter((doc) => !reserved.has(doc.targetBase))
        .map((doc) => [doc.sourcePath, doc] as const),
    ),
    used: new Set<string>(),
    reserved,
    landing,
    formats: input.formats,
    indexTitles: input.indexTitles,
    groupIds: new Set<string>(),
  };

  const leading: CourseNode[] = [];
  const groups: GroupDraft[] = [];

  if (course.section !== 'misc' && model !== undefined) {
    for (const group of model.groups) {
      const built = buildSidebarNodes(group.items, context);
      if (built.nodes.length === 0) continue;
      const label = group.label.trim() || FALLBACK_GROUP_LABEL;
      // 原站 IT、AIML 的顶层只写中文课名，MS 则挂在 EP 下。统一后复用课程根节点。
      const isCourseRoot = `${label} ${course.shortName}` === course.title
        || (course.id === 'ms' && label === '嵌入式处理器 EP');
      groups.push({
        id: uniqueGroupId(label, context),
        label: isCourseRoot ? course.title : sidebarGroupLabel(label),
        children: built.nodes,
        docs: built.docs,
      });
    }
  }

  const pending = body
    .filter((doc) => !reserved.has(doc.targetBase) && !context.used.has(doc.targetBase))
    .sort((a, b) => compareWithHints(a, b, hints));
  const prefixes = ORDER_OVERRIDES[course.id] ?? [];

  if (course.section === 'misc') {
    // 杂项两门课没有讲义：children 保持空数组，文档只贡献首页与时间线。
  } else if (groups.length === 0 && prefixes.length > 0) {
    // 没有可用侧栏分组时按顺序前缀兜底，保证「末尾四组」的约定仍然成立。
    const buckets = prefixes.map((prefix) => ({ prefix, docs: [] as MigrationDoc[] }));
    const rest: MigrationDoc[] = [];
    for (const doc of pending) {
      const index = prefixes.findIndex((prefix) => (
        basename(doc.sourcePath).toUpperCase().startsWith(prefix.toUpperCase())
      ));
      if (index === -1) rest.push(doc);
      else buckets[index]?.docs.push(doc);
    }
    leading.push(...rest.map((doc) => docNode(doc, context)));
    for (const bucket of buckets) {
      if (bucket.docs.length === 0) continue;
      const label = describeOrderPrefix(bucket.prefix);
      groups.push({
        id: uniqueGroupId(label.title, context),
        label: label.title,
        children: bucket.docs.map((doc) => docNode(doc, context)),
        docs: bucket.docs,
      });
    }
  } else if (groups.length === 0) {
    leading.push(...pending.map((doc) => docNode(doc, context)));
  } else if (pending.length > 0) {
    groups.push({
      id: uniqueGroupId(OTHER_GROUP_LABEL, context),
      label: OTHER_GROUP_LABEL,
      children: pending.map((doc) => docNode(doc, context)),
      docs: pending,
    });
  }

  const orderedGroups = applyPrefixGroupOrder(groups, prefixes);
  const groupNodes: CourseNode[] = orderedGroups.map((group): CourseNode => ({
    kind: 'group',
    id: group.id,
    label: group.label,
    children: group.children,
  }));

  const extraNodes: CourseNode[] = extras
    .filter((extra) => extra.selection.docs.length > 0)
    .map((extra): CourseNode => ({
      kind: 'group',
      id: extra.definition.id,
      label: extra.definition.label,
      children: extra.selection.docs.map((doc) => docNode(doc, context)),
    }));

  const children: CourseNode[] = course.section === 'misc'
    ? []
    : [...leading, ...groupNodes, ...extraNodes];

  const spec: CourseSpec = {
    id: course.id,
    section: course.section,
    ...(course.semester === undefined ? {} : { semester: course.semester }),
    title: course.title,
    shortName: course.shortName,
    category: courseCategoryLabel(course),
    landingId: landing === undefined ? courseLandingId(course, input.formats) : nodeId(landing, input.formats),
    order: course.order,
    externalLinks: [...course.externalLinks],
    children,
  };

  return { course, spec, children };
}

/**
 * 把课程声明、文档清单与侧栏模型拼成课程目录。
 *
 * 结果按「分区 → 课程 order → id」排序；每门课的 children 顺序是
 * 侧栏分组 → 其他 → 尾部分组，篇目顺序完全由输入决定，不再二次随机。
 */
export function buildCourseCatalog(input: BuildCourseCatalogInput): CourseCatalogEntry[] {
  const byCourse = new Map<string, MigrationDoc[]>();
  for (const doc of input.docs) {
    const bucket = byCourse.get(doc.courseId);
    if (bucket) bucket.push(doc);
    else byCourse.set(doc.courseId, [doc]);
  }
  return [...input.courses]
    .sort(compareCourses)
    .map((course) => buildCatalogEntry(
      course,
      [...(byCourse.get(course.id) ?? [])].sort(compareDocs),
      input,
    ));
}

/**
 * `src/data/courses.ts` 的固定前半段：文件头注释与四个类型声明保持原文，
 * 生成器只替换最后的 `courses` 常量，类型不会随迁移漂移。
 */
const COURSES_FILE_PREAMBLE = `/**
 * 课程目录：迁移脚本生成的 13 门课程在这里落地，导航轨的课程入口、课程级侧边栏、
 * 面包屑与课程内上一篇 / 下一篇全部从这份数据推导。
 *
 * 迁移前的站点保持空数组：\`buildNavRailMenu\` 此时走原有分区逻辑，
 * \`buildCourseNavigation\` 也把所有文档交给分区树兜底，视觉与行为完全不变。
 */
import type { DocSemester } from '../config/site';

/** 课程的分区归属：与导航轨的四个分组一一对应。 */
export type CourseSection = 'year4' | 'year3' | 'early' | 'misc';

/** 课程级外链（DT5EDU 镜像等）：不参与站内路由，点击直接在新标签打开。 */
export interface CourseExternalLink {
  id: string;
  title: string;
  href: string;
  category: string;
}

/** 课程里的一个节点：一篇讲义，或一个可以嵌套的分组标题。 */
export type CourseNode =
  | { kind: 'doc'; id: string; label?: string }
  | { kind: 'group'; id: string; label: string; children: CourseNode[] };

export interface CourseSpec {
  id: string;
  section: CourseSection;
  semester?: DocSemester;
  title: string;
  shortName: string;
  category: string;
  /** 课程首页的文档 id，例如 \`year4/mc/index.md\`。 */
  landingId: string;
  /** 课程排序：同分区内升序。 */
  order: number;
  externalLinks?: readonly CourseExternalLink[];
  children: readonly CourseNode[];
}`;

/** 渲染 `children` 字段。 */
function renderChildren(nodes: readonly CourseNode[], depth: number): string[] {
  const pad = '  '.repeat(depth);
  if (nodes.length === 0) return [`${pad}children: [],`];
  const lines: string[] = [`${pad}children: [`];
  for (const node of nodes) lines.push(...renderNode(node, depth + 1));
  lines.push(`${pad}],`);
  return lines;
}

/** 渲染一个节点：文档压成一行，分组展开成多行。 */
function renderNode(node: CourseNode, depth: number): string[] {
  const pad = '  '.repeat(depth);
  if (node.kind === 'doc') {
    const fields = ["kind: 'doc'", `id: ${quote(node.id)}`];
    if (node.label !== undefined) fields.push(`label: ${quote(node.label)}`);
    return [`${pad}{ ${fields.join(', ')} },`];
  }
  const inner = '  '.repeat(depth + 1);
  return [
    `${pad}{`,
    `${inner}kind: 'group',`,
    `${inner}id: ${quote(node.id)},`,
    `${inner}label: ${quote(node.label)},`,
    ...renderChildren(node.children, depth + 1),
    `${pad}},`,
  ];
}

/** 渲染一条 `CourseSpec`。 */
function renderSpecLines(spec: CourseSpec, depth: number): string[] {
  const pad = '  '.repeat(depth);
  const inner = '  '.repeat(depth + 1);
  const lines: string[] = [`${pad}{`];
  lines.push(`${inner}id: ${quote(spec.id)},`);
  lines.push(`${inner}section: ${quote(spec.section)},`);
  if (spec.semester !== undefined) lines.push(`${inner}semester: ${quote(spec.semester)},`);
  lines.push(`${inner}title: ${quote(spec.title)},`);
  lines.push(`${inner}shortName: ${quote(spec.shortName)},`);
  lines.push(`${inner}category: ${quote(spec.category)},`);
  lines.push(`${inner}landingId: ${quote(spec.landingId)},`);
  lines.push(`${inner}order: ${spec.order},`);

  const links = spec.externalLinks ?? [];
  if (links.length === 0) {
    lines.push(`${inner}externalLinks: [],`);
  } else {
    lines.push(`${inner}externalLinks: [`);
    for (const link of links) {
      const fields = [
        `id: ${quote(link.id)}`,
        `title: ${quote(link.title)}`,
        `href: ${quote(link.href)}`,
        `category: ${quote(link.category)}`,
      ];
      lines.push(`${inner}  { ${fields.join(', ')} },`);
    }
    lines.push(`${inner}],`);
  }

  lines.push(...renderChildren(spec.children, depth + 1));
  lines.push(`${pad}},`);
  return lines;
}

/**
 * 渲染完整的 `src/data/courses.ts`。
 *
 * 前半段是固定的文件头与类型声明，后半段是 2 空格缩进、单引号的字面量数组，
 * 空目录时输出与手写文件一致的空数组写法。
 */
export function renderCoursesFile(entries: readonly CourseCatalogEntry[]): string {
  if (entries.length === 0) {
    return `${COURSES_FILE_PREAMBLE}\n\nexport const courses: readonly CourseSpec[] = [];\n`;
  }
  const lines: string[] = [
    COURSES_FILE_PREAMBLE,
    '',
    'export const courses: readonly CourseSpec[] = [',
  ];
  for (const entry of entries) lines.push(...renderSpecLines(entry.spec, 1));
  lines.push('];');
  return `${lines.join('\n')}\n`;
}

/** `ms` 首页里的一个分组：标题三元组 + 成员文档。 */
interface MsLandingGroup {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly subtitle: string;
  readonly docs: readonly MigrationDoc[];
}

/**
 * 渲染 `early/ms/index.mdx` 的课程索引。
 *
 * 正文只有一个 `<CourseIndex groups={[...]} hideCover />`，`groups` 全部是
 * 静态字面量：四个 Block 按 `ORDER_OVERRIDES.ms` 的顺序排列。
 */
export function renderMsLanding(
  course: CourseDefinition,
  docs: readonly MigrationDoc[],
  formats?: Readonly<Record<string, DocFormat>>,
): MsLandingPage {
  const courseDocs = docs
    .filter((doc) => doc.courseId === course.id)
    .sort(compareDocs);
  const landing = courseDocs.find((doc) => doc.isLanding && !doc.legacy);
  const body = courseDocs.filter((doc) => doc !== landing && !doc.legacy);

  const prefixes = ORDER_OVERRIDES[course.id] ?? [];
  const buckets = prefixes.map((prefix) => ({ prefix, docs: [] as MigrationDoc[] }));
  const rest: MigrationDoc[] = [];
  for (const doc of body) {
    const index = prefixes.findIndex((prefix) => (
      basename(doc.sourcePath).toUpperCase().startsWith(prefix.toUpperCase())
    ));
    if (index === -1) rest.push(doc);
    else buckets[index]?.docs.push(doc);
  }

  const groups: MsLandingGroup[] = [];
  for (const bucket of buckets) {
    if (bucket.docs.length === 0) continue;
    const label = describeOrderPrefix(bucket.prefix);
    groups.push({
      id: label.id,
      code: label.code,
      title: label.title,
      subtitle: `${bucket.docs.length} 篇讲义`,
      docs: bucket.docs,
    });
  }
  if (rest.length > 0) {
    groups.push({
      id: 'other',
      code: '其他',
      title: '其他讲义',
      subtitle: `${rest.length} 篇讲义`,
      docs: rest,
    });
  }

  const lines: string[] = ['<CourseIndex', '  groups={['];
  for (const group of groups) {
    lines.push('    {');
    lines.push(`      id: ${quote(group.id)},`);
    lines.push(`      code: ${quote(group.code)},`);
    lines.push(`      title: ${quote(group.title)},`);
    lines.push(`      subtitle: ${quote(group.subtitle)},`);
    if (group.docs.length === 0) {
      lines.push('      items: [],');
    } else {
      lines.push('      items: [');
      group.docs.forEach((doc, index) => {
        const title = frontmatterString(doc, 'title') || doc.slug;
        const subtitle = frontmatterString(doc, 'subtitle');
        const code = `${group.code}-${String(index + 1).padStart(2, '0')}`;
        const fields = [
          `id: ${quote(nodeId(doc, formats))}`,
          `title: ${quote(title)}`,
          `code: ${quote(code)}`,
        ];
        if (subtitle) fields.push(`subtitle: ${quote(subtitle)}`);
        lines.push(`        { ${fields.join(', ')} },`);
      });
      lines.push('      ],');
    }
    lines.push('    },');
  }
  lines.push('  ]}', '  hideCover', '/>');

  const frontmatter: DocFrontmatter = {
    title: course.title,
    subtitle: `${course.title} · 复习笔记`,
    courseCode: course.shortName,
    courseId: course.id,
    section: course.section,
    semester: course.semester ?? 'year1-spring',
    category: courseCategoryLabel(course),
    order: course.order,
    description: `${course.title} 的课程索引：按 Block 4 的四个部分整理讲义，逐篇进入笔记。`,
    // 课程首页只是入口：不显示元信息块，也不给 PDF 入口。
    docMeta: false,
    pdf: false,
  };

  return {
    targetBase: `${course.targetDir}/index`,
    format: 'mdx',
    frontmatter,
    body: `${lines.join('\n')}\n`,
  };
}
