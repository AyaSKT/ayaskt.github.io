/**
 * 迁移脚本的正文清洗。
 *
 * 每个步骤都遵守两条铁律：
 * 1. **永不改代码**：围栏代码块（``` / ~~~）与行内代码先被遮罩成等长占位符，定位在遮罩上做、
 *    替换回到原文上做，所以代码块里的 `#`、`$`、`|`、`:::definition` 原样保留；
 * 2. **输出确定**：遍历一律按文档顺序，集合先排序，不依赖对象键序或本地化比较。
 *
 * 入口是 {@link cleanMarkdown}，它按固定顺序串联各步；每个步骤也单独导出，便于测试与局部复用。
 */
import GithubSlugger from 'github-slugger';
import type { Heading, Paragraph, Root } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { EXIT, visit } from 'unist-util-visit';
import type { DocFrontmatter } from './types.ts';

/** 遮罩字符：占位用，不参与任何匹配（不是 `\s`，也不会出现在正文里）。 */
const MASK = '\u0000';
/** 围栏代码块的开头：最多三格缩进 + 三个以上的反引号或波浪号。 */
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
/** 行首标题：`#` 到 `######`，后面必须有空白；最后一个分组不含行尾空白与 `\r`。 */
const HEADING_LINE = /^ {0,3}(#{1,6})[ \t]+(.*?)[ \t]*\r?$/;
/** 行内代码的定界符（成对出现，长度相等）。 */
const BACKTICK = '`';
/** 整行都是遮罩：围栏代码块里的一行，`$` 围栏不该套住它。 */
const MASKED_LINE = /^\u0000+$/u;
/** HTML 注释：`<!-- … -->`，单行与跨行都收（非贪婪，遇到第一个 `-->` 就结束）。 */
const HTML_COMMENT = /<!--[\s\S]*?-->/g;

/** 原文中的一段区间，`end` 不含。 */
interface TextSpan {
  readonly start: number;
  readonly end: number;
}

/** 行内公式：`start` / `end` 含定界符，`inner*` 只覆盖公式体。 */
interface MathSpan extends TextSpan {
  readonly innerStart: number;
  readonly innerEnd: number;
}

/** 一次"在原文某处替换"的编辑；多条编辑按起点排序后应用。 */
interface Edit extends TextSpan {
  readonly text: string;
}

/** 一行文本及其在原文中的字符区间（`end` 不含换行符）。 */
interface TextLine extends TextSpan {
  readonly text: string;
}

/**
 * 把正文切成行，保留尾部空行（原文以换行结尾时最后一行是空串），
 * 这样 `splitLines(source).map((line) => line.text).join('\n') === source`。
 */
function splitLines(source: string): TextLine[] {
  const lines: TextLine[] = [];
  let start = 0;
  for (let index = 0; index < source.length; index += 1) {
    if (source[index] !== '\n') continue;
    lines.push({ start, end: index, text: source.slice(start, index) });
    start = index + 1;
  }
  lines.push({ start, end: source.length, text: source.slice(start) });
  return lines;
}

/** 二分查找 `offset` 落在哪一行（行首也算该行；`offset` 允许等于文末）。 */
function lineIndexAt(lines: readonly TextLine[], offset: number): number {
  let low = 0;
  let high = lines.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const line = lines[middle];
    if (line && line.start <= offset) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** 折叠连续空白并去掉首尾空白。 */
function collapseWhitespace(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

/** 判断 `index` 处的字符是否被反斜杠转义（前面有奇数个反斜杠）。 */
function isEscaped(source: string, index: number): boolean {
  let count = 0;
  let cursor = index - 1;
  while (cursor >= 0 && source[cursor] === '\\') {
    count += 1;
    cursor -= 1;
  }
  return count % 2 === 1;
}

/** 按起点顺序应用编辑；重叠的后者丢弃，保证结果与输入顺序无关。 */
function applyEdits(source: string, edits: readonly Edit[]): string {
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
 * 遮罩：围栏代码块与行内代码
 * ---------------------------------------------------------------------------------------------- */

/** 收集围栏代码块区间（未闭合的围栏一直延伸到文末）。 */
function fencedRanges(source: string): TextSpan[] {
  const ranges: TextSpan[] = [];
  let open: { readonly marker: string; readonly start: number } | undefined;
  for (const line of splitLines(source)) {
    const text = line.text.endsWith('\r') ? line.text.slice(0, -1) : line.text;
    if (open) {
      const closing = new RegExp(`^ {0,3}${open.marker[0]}{${open.marker.length},}[ \\t\\r]*$`);
      if (closing.test(text)) {
        ranges.push({ start: open.start, end: line.end });
        open = undefined;
      }
      continue;
    }
    const match = FENCE_OPEN.exec(text);
    const marker = match ? match[1] ?? '' : '';
    if (!marker) continue;
    // 反引号围栏的 info string 里不能再出现反引号，否则按普通段落处理。
    if (marker[0] === BACKTICK && (match ? match[2] ?? '' : '').includes(BACKTICK)) continue;
    open = { marker, start: line.start };
  }
  if (open) ranges.push({ start: open.start, end: source.length });
  return ranges;
}

/**
 * 收集行内代码区间：反引号串必须由等长反引号串闭合，且不与围栏代码块相交。
 * 返回值按起点升序，已包含传入的围栏区间。
 */
function protectedRanges(source: string, fences: readonly TextSpan[]): TextSpan[] {
  const ranges: TextSpan[] = [...fences];
  let fenceIndex = 0;
  const inFence = (index: number): boolean => {
    while (fenceIndex < fences.length) {
      const current = fences[fenceIndex];
      if (!current || current.end > index) break;
      fenceIndex += 1;
    }
    const current = fences[fenceIndex];
    return current !== undefined && index >= current.start && index < current.end;
  };

  let index = 0;
  while (index < source.length) {
    if (source[index] !== BACKTICK) {
      index += 1;
      continue;
    }
    if (inFence(index)) {
      index += 1;
      continue;
    }
    let run = 0;
    while (source[index + run] === BACKTICK) run += 1;
    let cursor = index + run;
    let close = -1;
    while (cursor < source.length) {
      if (source[cursor] !== BACKTICK) {
        cursor += 1;
        continue;
      }
      let length = 0;
      while (source[cursor + length] === BACKTICK) length += 1;
      if (length === run && !inFence(cursor)) {
        close = cursor;
        break;
      }
      cursor += length;
    }
    if (close === -1) {
      index += run;
      continue;
    }
    ranges.push({ start: index, end: close + run });
    index = close + run;
  }

  ranges.sort((left, right) => left.start - right.start || left.end - right.end);
  return ranges;
}

/**
 * 生成与原文等长的遮罩：围栏代码与行内代码换成 {@link MASK}，换行保留。
 * 之后所有"在哪儿匹配"的问题都在遮罩上问，"改成什么"仍然落到原文上。
 */
function maskSource(source: string): string {
  const ranges = protectedRanges(source, fencedRanges(source));
  if (ranges.length === 0) return source;
  const chars = source.split('');
  for (const range of ranges) {
    for (let index = range.start; index < range.end; index += 1) {
      if (chars[index] !== '\n') chars[index] = MASK;
    }
  }
  return chars.join('');
}

/* -------------------------------------------------------------------------------------------------
 * 行内文本与解析helper
 * ---------------------------------------------------------------------------------------------- */

/** 用站点同源的插件顺序解析正文（GFM + 数学），解析失败时抛错由调用方兜底。 */
function parseMarkdown(markdown: string): Root {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
  return processor.runSync(processor.parse(markdown)) as Root;
}

/**
 * 把一段行内 Markdown 压成纯文本：链接取文字、图片取 alt、去掉 HTML 标签与强调标记，
 * 去掉标题末尾的 `{#id}`，最后折叠空白。
 */
function plainInlineText(value: string): string {
  const text = value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/`+([^`]*)`+/g, '$1')
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/[*_~]{1,3}/g, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!|])/g, '$1')
    .replace(/\{#[\p{L}\p{N}_-]{1,128}\}[ \t]*$/u, '');
  return collapseWhitespace(text);
}

/** 从标题节点取"行内原文"：去掉行首 `#` 与 setext 下划线。 */
function headingRawInline(raw: string): string {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > 0) lines[0] = (lines[0] ?? '').replace(/^ {0,3}#{1,6}[ \t]*/, '');
  while (lines.length > 1 && /^[ \t]*(?:=+|-+)[ \t]*$/.test(lines[lines.length - 1] ?? '')) lines.pop();
  return lines.join('\n').trim();
}

/** 删掉 [start, end) 这一段，并把标题行剩下的换行与后续空行一起清掉。 */
function removeRange(source: string, start: number, end: number): string {
  let cutEnd = end;
  while (cutEnd < source.length && source[cutEnd] !== '\n') cutEnd += 1;
  if (cutEnd < source.length) cutEnd += 1;
  for (;;) {
    const lineEnd = source.indexOf('\n', cutEnd);
    if (lineEnd === -1) break;
    if (source.slice(cutEnd, lineEnd).trim() !== '') break;
    cutEnd = lineEnd + 1;
  }
  const before = source.slice(0, start);
  const cutStart = before.trim() === '' ? 0 : start;
  return source.slice(0, cutStart) + source.slice(cutEnd);
}

/** 取出首个 `depth=1` 标题的行内原文，并返回删掉它之后的正文。 */
interface ExtractedHeading {
  readonly body: string;
  readonly raw?: string;
  /** 标题在原文里的区间（`end` 不含），供需要往后补行的调用方使用。 */
  readonly start?: number;
  readonly end?: number;
}

function takeFirstH1(markdown: string): ExtractedHeading {
  let tree: Root;
  try {
    tree = parseMarkdown(markdown);
  } catch {
    return { body: markdown };
  }
  const found: Heading[] = [];
  visit(tree, 'heading', (node: Heading) => {
    if (node.depth !== 1) return undefined;
    found.push(node);
    return EXIT;
  });
  const node = found[0];
  const start = node?.position?.start.offset;
  const end = node?.position?.end.offset;
  if (!node || start === undefined || end === undefined) return { body: markdown };
  const raw = headingRawInline(markdown.slice(start, end));
  const range = { start, end };
  return raw
    ? { body: removeRange(markdown, start, end), raw, ...range }
    : { body: removeRange(markdown, start, end), ...range };
}

/* -------------------------------------------------------------------------------------------------
 * 1. 课程首页的 H1 拆分
 * ---------------------------------------------------------------------------------------------- */

/** {@link splitCourseHeading} 的返回值。 */
export interface CourseHeadingParts {
  /** 去掉 H1 之后的正文。 */
  readonly body: string;
  /** H1 第一段（`<br>` 之前）的纯文本，课程代码已剥离。 */
  readonly title?: string;
  /** `<span class="h2-in-h1">` 里的英文副标题。 */
  readonly subtitle?: string;
  /** 标题末尾的课程代码，例如 `CPS`、`EPM&F`、`MC`。 */
  readonly courseCode?: string;
}

/** `h2-in-h1` 那个 `span` 的开始标签（属性顺序随意，`<br>` 前后有无空白都行）。 */
const SUBTITLE_SPAN_OPEN = /<span\b[^>]*class\s*=\s*["'][^"']*h2-in-h1[^"']*["'][^>]*>/i;
/** 课程首页标题里的英文副标题（单次匹配，用于取 subtitle；内容可以跨行）。 */
const SUBTITLE_SPAN = new RegExp(`${SUBTITLE_SPAN_OPEN.source}([\\s\\S]*?)<\\/span>`, 'i');
/** 同一个 span 的全局版本：把副标题从 title 里整段摘掉。 */
const SUBTITLE_SPAN_ANY = new RegExp(SUBTITLE_SPAN.source, 'gi');
/** `<br>` 的几种写法。 */
const LINE_BREAK = /<br\b[^>]*\/?>/i;
/** 标题末尾的课程代码：前面必须有分隔符，避免把 `MIPS` 这类单词尾巴当成代码。 */
const TRAILING_COURSE_CODE = /^(.*?)[\s（(|—–-]+[（(]?\s*([A-Z][A-Z0-9]{1,7}(?:&[A-Z0-9]+)?)\s*[）)]?$/u;
/** 旧材料标题里的常见 HTML 实体（`&nbsp;` 分隔课程代码、`&amp;` 写课程代码）。 */
const HTML_ENTITY = /&(nbsp|amp|lt|gt|quot|apos|#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6}));/g;
/** span 被折断到后续行时最多往后补几行：够覆盖副标题，又不至于把正文吞进来。 */
const TITLE_CONTINUATION_LIMIT = 5;

/** 解开标题里的常见 HTML 实体；认不出的实体原样保留。 */
function decodeHtmlEntities(value: string): string {
  return value.replace(HTML_ENTITY, (entity, name?: string, decimal?: string, hex?: string) => {
    switch ((name ?? '').toLowerCase()) {
      case 'nbsp':
        return ' ';
      case 'amp':
        return '&';
      case 'lt':
        return '<';
      case 'gt':
        return '>';
      case 'quot':
        return '"';
      case 'apos':
        return "'";
      default:
        break;
    }
    const code = decimal !== undefined
      ? Number(decimal)
      : hex !== undefined
        ? Number.parseInt(hex, 16)
        : Number.NaN;
    if (!Number.isInteger(code) || code <= 0 || code > 0x10ffff) return entity;
    return String.fromCodePoint(code);
  });
}

/**
 * 补上被折断到后续行的 `h2-in-h1` span（旧材料偶尔把副标题换行写）。
 *
 * 只在 span 还没闭合时从标题行往后取值，遇到空行、标题、围栏即停；补进来的行
 * 同时从正文里删掉，免得它们当成正文渲染。span 在标题行里就闭合时原样返回。
 */
function withSpanContinuation(markdown: string, heading: ExtractedHeading): ExtractedHeading {
  const raw = heading.raw;
  const start = heading.start;
  const end = heading.end;
  if (raw === undefined || start === undefined || end === undefined) return heading;
  if (!SUBTITLE_SPAN_OPEN.test(raw) || SUBTITLE_SPAN.test(raw)) return heading;

  const lines = splitLines(markdown);
  const headIndex = lineIndexAt(lines, start);
  let text = raw;
  let close = -1;
  for (let index = headIndex + 1; index < lines.length && index <= headIndex + TITLE_CONTINUATION_LIMIT; index += 1) {
    const line = lines[index];
    const value = line ? line.text.trim() : '';
    if (!line || !value) break;
    if (HEADING_LINE.test(line.text) || FENCE_OPEN.test(line.text)) break;
    text += ` ${value}`;
    if (SUBTITLE_SPAN.test(text)) {
      close = index;
      break;
    }
  }
  if (close === -1) return heading;
  const line = lines[close];
  return { body: removeRange(markdown, start, line ? line.end : markdown.length), raw: text };
}

/**
 * 拆解课程 README 的 H1，并把它从正文里移除。
 *
 * 旧材料的写法形如
 * `# 通信原理与系统 CPS <br> <span class="h2-in-h1">Communication Principles and Systems</span>`，
 * 这里各自取回：`title` 是 `<br>` 之前的第一段纯文本（末尾的课程代码被剥掉），
 * `subtitle` 是 `h2-in-h1` 那个 `span` 的文字，`courseCode` 是标题末尾的大写代码。
 *
 * 标题里的 HTML 实体先解成字符（`&nbsp;` 换成空格，否则课程代码前就没有分隔符），
 * span 被换行折断时先用 {@link withSpanContinuation} 补回来再拆。
 */
export function splitCourseHeading(markdown: string): CourseHeadingParts {
  const extracted = withSpanContinuation(markdown, takeFirstH1(markdown));
  const raw = extracted.raw === undefined ? undefined : decodeHtmlEntities(extracted.raw);
  if (raw === undefined) return { body: extracted.body };

  const span = SUBTITLE_SPAN.exec(raw);
  const subtitle = span ? plainInlineText(span[1] ?? '') : '';

  const brIndex = raw.search(LINE_BREAK);
  const firstSegment = brIndex === -1 ? raw : raw.slice(0, brIndex);
  // subtitle 的文字属于副标题，不能混进 title（没有 `<br>` 时尤其明显）。
  const titleSource = firstSegment.replace(new RegExp(SUBTITLE_SPAN_ANY.source, SUBTITLE_SPAN_ANY.flags), ' ');
  const stripped = plainInlineText(titleSource);

  let title = stripped;
  let courseCode = '';
  const codeMatch = TRAILING_COURSE_CODE.exec(stripped);
  const head = (codeMatch ? codeMatch[1] ?? '' : '').trim();
  const code = codeMatch ? codeMatch[2] ?? '' : '';
  if (code && head) {
    title = head;
    courseCode = code;
  }

  return {
    body: extracted.body,
    ...(title ? { title } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(courseCode ? { courseCode } : {}),
  };
}

/**
 * 删掉首个 `depth=1` 标题（连同其后的空行），返回正文与被删标题的纯文本。
 *
 * 定位走 mdast 的 `position`，因此围栏代码块里的 `# 注释` 永远不会被当成标题。
 */
export function removeFirstH1(markdown: string): { body: string; heading?: string } {
  const extracted = takeFirstH1(markdown);
  const raw = extracted.raw;
  if (raw === undefined) return { body: extracted.body };
  const heading = plainInlineText(raw);
  return { body: extracted.body, ...(heading ? { heading } : {}) };
}

/* -------------------------------------------------------------------------------------------------
 * 2. 指令容器
 * ---------------------------------------------------------------------------------------------- */

/** 旧材料的 `:::definition` 这类写法：冒号后面紧跟容器名。 */
const DIRECTIVE_PREFIX = /^(:{3,})(definition|solution|stem|tip|warning|danger|info|details)(?=\s|$)/gm;

/**
 * 把行首的 `:::definition` 规范成 `::: definition`（冒号后补一个空格）。
 *
 * remark-directive 只认 `::: name` 这种带空白的写法，旧材料的紧凑写法会被整段当正文。
 * 围栏代码里的同名行不受影响。
 */
export function normalizeDirectiveContainers(markdown: string): { body: string; count: number } {
  const mask = maskSource(markdown);
  const edits: Edit[] = [];
  let count = 0;
  const pattern = new RegExp(DIRECTIVE_PREFIX.source, DIRECTIVE_PREFIX.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    const prefix = match[1] ?? '';
    const name = match[2] ?? '';
    if (!prefix || !name) continue;
    const start = match.index;
    edits.push({ start, end: start + prefix.length + name.length, text: `${prefix} ${name}` });
    count += 1;
  }
  return { body: applyEdits(markdown, edits), count };
}

/* -------------------------------------------------------------------------------------------------
 * 3. 公式围栏与单 $ 的跨行修复
 * ---------------------------------------------------------------------------------------------- */

/** 行首/行尾的 NBSP。 */
const NBSP = '\u00A0';
/** 独占一行的 `$$`（前后只允许空白，NBSP 也算空白）。 */
const MATH_FENCE_LINE = /^\s*\$\$\s*$/;
/** 单行写完的 `$$ … $$`，前后只允许空白，中间必须有 NBSP 才知道是旧材料。 */
const MATH_FENCE_INLINE = /^\s*\$\$[ \t\u00A0]+(.*?)[ \t\u00A0]+\$\$\s*$/;

/**
 * 成对修复旧 CPS 里带 U+00A0 的 `$$` 围栏。
 *
 * 旧材料把 `$$` 排成 `$$&nbsp;` / `&nbsp;$$`，remark-math 认不出来；这里把每一对
 * 重新写成规范块级公式：`$$` 独占一行、内容单独成行、公式块前后各留一个空行。
 * 围栏数量为奇数（落单）时抛错，让调用方拿到确切的错误。
 */
export function repairMathFences(markdown: string): { body: string; count: number } {
  const mask = maskSource(markdown);
  const lines = splitLines(markdown);
  const maskLines = splitLines(mask);

  const markers: number[] = [];
  const inlineBlocks = new Map<number, string>();
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index] ? lines[index].text : '';
    const masked = maskLines[index] ? maskLines[index].text : '';
    if (MATH_FENCE_LINE.test(masked)) {
      markers.push(index);
      continue;
    }
    if (!raw.includes(NBSP)) continue;
    const single = MATH_FENCE_INLINE.exec(masked);
    if (!single) continue;
    const body = raw.replace(/^\s*\$\$[ \t\u00A0]*/, '').replace(/[ \t\u00A0]*\$\$\s*$/, '').trim();
    inlineBlocks.set(index, body);
  }

  if (markers.length % 2 !== 0) {
    const line = (markers[markers.length - 1] ?? 0) + 1;
    throw new Error(`[markdown] 第 ${line} 行的 $$ 公式围栏没有配对，无法修复`);
  }

  interface Repair {
    readonly close: number;
    readonly rebuild: boolean;
  }
  const repairs = new Map<number, Repair>();
  for (let index = 0; index < markers.length; index += 2) {
    const open = markers[index] ?? 0;
    const close = markers[index + 1] ?? 0;
    const openText = lines[open] ? lines[open].text : '';
    const closeText = lines[close] ? lines[close].text : '';
    repairs.set(open, { close, rebuild: openText.includes(NBSP) || closeText.includes(NBSP) });
  }

  const output: string[] = [];
  let count = 0;
  for (let index = 0; index < lines.length; index += 1) {
    const repair = repairs.get(index);
    const text = lines[index] ? lines[index].text : '';
    if (!repair) {
      const single = inlineBlocks.get(index);
      if (single === undefined) {
        output.push(text);
        continue;
      }
      if (output.length > 0 && (output[output.length - 1] ?? '').trim() !== '') output.push('');
      output.push('$$');
      if (single) output.push(single);
      output.push('$$');
      const after = lines[index + 1];
      if (after && after.text.trim() !== '') output.push('');
      count += 1;
      continue;
    }
    if (!repair.rebuild) {
      for (let cursor = index; cursor <= repair.close; cursor += 1) {
        output.push(lines[cursor] ? lines[cursor].text : '');
      }
      index = repair.close;
      continue;
    }
    const content: string[] = [];
    for (let cursor = index + 1; cursor < repair.close; cursor += 1) {
      content.push((lines[cursor] ? lines[cursor].text : '').trim());
    }
    while (content.length > 0 && (content[0] ?? '') === '') content.shift();
    while (content.length > 0 && (content[content.length - 1] ?? '') === '') content.pop();
    if (output.length > 0 && (output[output.length - 1] ?? '').trim() !== '') output.push('');
    output.push('$$');
    for (const line of content) output.push(line);
    output.push('$$');
    const after = lines[repair.close + 1];
    if (after && after.text.trim() !== '') output.push('');
    index = repair.close;
    count += 1;
  }

  return { body: output.join('\n'), count };
}

/** 独占一行的单个 `$`：行首只允许缩进与 `>` 引用前缀（第一个分组就是这段前缀）。 */
const SINGLE_DOLLAR_LINE = /^([ \t]*(?:>[ \t]?)*)\$[ \t\r]*$/;
/** 展示公式围栏整行：`$$` 前后只允许空白，允许 `>` 引用前缀。 */
const DISPLAY_MATH_LINE = /^[ \t]*(?:>[ \t]?)*\$\$[ \t\r]*$/;
/** 列表项行首：`-` / `*` / `+` 或 `1.` / `1)`，后面必须跟空白。 */
const LIST_ITEM_LINE = /^[ \t]*(?:[-*+]|\d{1,9}[.)])(?:[ \t]|$)/;
/** GFM 表格行：以 `|` 开头或以 `|` 结尾（表格单元格里的公式不跨行）。 */
const TABLE_ROW_LINE = /^[ \t]*\||\|[ \t\r]*$/;
/** 行内公式合并的最大轮数：一条公式最多接几行，封顶保证异常输入不会原地打转。 */
const MAX_MERGE_ROUNDS = 4;

/** 代码之外的 HTML 注释区间；注释里的 `$` 不参与跨行修复。 */
function htmlCommentRanges(mask: string): TextSpan[] {
  const ranges: TextSpan[] = [];
  const pattern = new RegExp(HTML_COMMENT.source, HTML_COMMENT.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    ranges.push({ start: match.index, end: match.index + match[0].length });
  }
  return ranges;
}

/** `offset` 是否落在某个区间里。 */
function insideRanges(ranges: readonly TextSpan[], offset: number): boolean {
  return ranges.some((range) => offset >= range.start && offset < range.end);
}

/**
 * 判断两行之间能不能当作同一个公式块：中间不能有空行、不能夹着围栏代码，
 * 带 `>` 前缀时中间每一行都必须仍在引用块里。
 */
function spansFormulaBlock(
  lines: readonly TextLine[],
  maskLines: readonly TextLine[],
  open: number,
  close: number,
  prefix: string,
): boolean {
  const quoted = prefix.includes('>');
  for (let index = open + 1; index < close; index += 1) {
    if (!lines[index]) return false;
    const masked = maskLines[index] ? maskLines[index].text : '';
    // 空行把段落断开，`$$` 围栏不该跨过去。
    if (masked.trim() === '') return false;
    if (MASKED_LINE.test(masked)) return false;
    if (quoted && !/^[ \t]*>/u.test(masked)) return false;
  }
  return true;
}

/** 续行是不是块级写法（新列表项、标题、引用、表格或围栏）：是就不合并。 */
function startsBlockLine(line: string): boolean {
  if (HEADING_LINE.test(line)) return true;
  if (FENCE_OPEN.test(line)) return true;
  if (LIST_ITEM_LINE.test(line)) return true;
  if (/^[ \t]*>/u.test(line)) return true;
  return TABLE_ROW_LINE.test(line);
}

/**
 * 判断一行里有没有「未闭合的行内单 `$` 公式」，有就返回起始 `$` 的下标。
 *
 * 只看单 `$`：`$$` 整段跳过、被转义的 `$` 不是定界符、`$` 后必须紧跟非空白字符
 * （货币写法 `$ 5` 因此排除）。同一行里找不到合法收尾才算跨行折断，这样的行
 * 去掉 `$$` 与转义美元符号后必然剩奇数个 `$`。
 */
function unclosedInlineMathAt(line: string): number {
  let index = 0;
  while (index < line.length) {
    if (line[index] !== '$') {
      index += 1;
      continue;
    }
    let run = 0;
    while (line[index + run] === '$') run += 1;
    if (run > 1) {
      index += run;
      continue;
    }
    if (isEscaped(line, index)) {
      index += 1;
      continue;
    }
    const next = line[index + 1];
    if (next === undefined || /\s/u.test(next)) {
      index += 1;
      continue;
    }
    const close = inlineMathCloseAt(line, index);
    if (close === -1) return index;
    index = close + 1;
  }
  return -1;
}

/** 从 `open` 之后找行内公式的收尾 `$`：被转义、或前面是空白时继续往后找，`$$` 直接判为找不到。 */
function inlineMathCloseAt(line: string, open: number): number {
  let cursor = open + 1;
  while (cursor < line.length) {
    if (line[cursor] !== '$') {
      cursor += 1;
      continue;
    }
    let run = 0;
    while (line[cursor + run] === '$') run += 1;
    if (run > 1) return -1;
    if (isEscaped(line, cursor)) {
      cursor += 1;
      continue;
    }
    if (/\s/u.test(line[cursor - 1] ?? '')) {
      cursor += 1;
      continue;
    }
    return cursor;
  }
  return -1;
}

/** 续行里是否有合法的行内公式收尾 `$`（行首那个 `$` 不能算：合并后它前面是空格）。 */
function hasInlineMathClose(line: string): boolean {
  let cursor = 0;
  while (cursor < line.length) {
    if (line[cursor] !== '$') {
      cursor += 1;
      continue;
    }
    let run = 0;
    while (line[cursor + run] === '$') run += 1;
    if (run > 1) {
      cursor += run;
      continue;
    }
    if (cursor === 0 || isEscaped(line, cursor) || /\s/u.test(line[cursor - 1] ?? '')) {
      cursor += 1;
      continue;
    }
    return true;
  }
  return false;
}

/**
 * 把成对独占一行的单 `$` 改写成 `$$` 展示公式围栏。
 *
 * 旧材料有两种写法会让 remark-math 把 `$` 当正文吐出来：引用块里的
 * `> $` / `> …` / `> $`，以及列表缩进下的 `  $` / `  …` / `  $`。这里成对识别
 * 「只有缩进与 `>` 前缀 + 单个 `$`」的首尾行（两行前缀必须一致），中间不允许
 * 空行、不允许跳出引用块、不允许夹着代码块；首尾行各自补成 `$$`，中间行原样保留。
 *
 * 落单的单 `$` 行不改，只记一条 warning 交给报告暴露，绝不抛错。
 * 围栏代码、行内代码与 HTML 注释里的 `$` 由遮罩与区间挡掉。
 */
export function promoteSingleDollarBlocks(markdown: string): {
  body: string;
  count: number;
  warnings: string[];
} {
  const mask = maskSource(markdown);
  const lines = splitLines(markdown);
  const maskLines = splitLines(mask);
  const comments = htmlCommentRanges(mask);

  /** 候选行：行号与 `>` / 缩进前缀。 */
  const candidates: Array<{ readonly index: number; readonly prefix: string }> = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line || insideRanges(comments, line.start)) continue;
    const match = SINGLE_DOLLAR_LINE.exec(maskLines[index] ? maskLines[index].text : '');
    if (!match) continue;
    candidates.push({ index, prefix: match[1] ?? '' });
  }

  const edits: Edit[] = [];
  const warnings: string[] = [];
  let count = 0;
  let cursor = 0;
  while (cursor < candidates.length) {
    const open = candidates[cursor];
    const close = candidates[cursor + 1];
    if (open && close && close.prefix === open.prefix
      && spansFormulaBlock(lines, maskLines, open.index, close.index, open.prefix)) {
      for (const item of [open, close]) {
        const line = lines[item.index];
        if (!line) continue;
        const dollar = line.start + item.prefix.length;
        edits.push({ start: dollar, end: dollar + 1, text: '$$' });
      }
      count += 1;
      cursor += 2;
      continue;
    }
    if (open) warnings.push(`第 ${open.index + 1} 行落单的单 $ 围栏没有配对，已保持原样`);
    cursor += 1;
  }

  return { body: applyEdits(markdown, edits), count, warnings };
}

/**
 * 把「`$` 写在行尾、公式体折到下一行」的行内公式合并回同一行。
 *
 * 只处理确实以未闭合行内公式开头（`$` 后紧跟非空白）的行：紧邻的下一行必须
 * 非空、能把公式闭合，并且不是新的列表项、标题、引用、表格或围栏；满足时把两行
 * 之间的换行与两侧空白压成一个空格。货币 `$` 不会命中，正文软换行合并成空格
 * 在 Markdown 里也不改变渲染结果。
 *
 * 围栏代码、展示公式块与 HTML 注释整段跳过；一轮只合并一对相邻行，
 * 折成三行以上的公式由下一轮接着接。
 */
export function mergeBrokenInlineMath(markdown: string): { body: string; count: number } {
  let body = markdown;
  let count = 0;
  for (let round = 0; round < MAX_MERGE_ROUNDS; round += 1) {
    const merged = mergeInlineMathRound(body);
    if (merged.count === 0) break;
    body = merged.body;
    count += merged.count;
  }
  return { body, count };
}

/** 一轮合并：只处理相邻两行，返回合并次数。 */
function mergeInlineMathRound(markdown: string): { body: string; count: number } {
  const mask = maskSource(markdown);
  const lines = splitLines(markdown);
  const maskLines = splitLines(mask);
  const comments = htmlCommentRanges(mask);
  const edits: Edit[] = [];
  let count = 0;
  let inDisplay = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const next = lines[index + 1];
    if (!line || !next) continue;
    if (insideRanges(comments, line.start) || insideRanges(comments, next.start)) continue;
    const masked = maskLines[index] ? maskLines[index].text : '';
    // 展示公式块整段跳过：块里的 `$` 是公式内容，不是折断的行内公式。
    if (DISPLAY_MATH_LINE.test(masked)) {
      inDisplay = !inDisplay;
      continue;
    }
    if (inDisplay) continue;
    if (unclosedInlineMathAt(masked) === -1) continue;
    const nextMasked = maskLines[index + 1] ? maskLines[index + 1].text : '';
    // 空行说明段落已经断开，跨段落合并会把两段并成一段。
    if (nextMasked.trim() === '') continue;
    if (DISPLAY_MATH_LINE.test(nextMasked)) continue;
    if (startsBlockLine(nextMasked)) continue;
    if (!hasInlineMathClose(nextMasked)) continue;

    let start = line.end;
    while (start > line.start && /[ \t\r]/u.test(markdown[start - 1] ?? '')) start -= 1;
    let end = next.start;
    while (end < next.end && /[ \t\r]/u.test(markdown[end] ?? '')) end += 1;
    edits.push({ start, end, text: ' ' });
    count += 1;
    index += 1;
  }

  return { body: applyEdits(markdown, edits), count };
}

/* -------------------------------------------------------------------------------------------------
 * 4. 行内公式与货币符号
 * ---------------------------------------------------------------------------------------------- */

/**
 * 正文痕迹：中日韩文字与全角标点。
 * 含这些字符的 `$ … $` 只可能是正文（「$250,000 的估算值」「（$46M）高于…」），
 * 不会是公式；写在 LaTeX 命令里的中文（`\text{…}`）由反斜杠分支放行。
 */
const PROSE_MARKER = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303F\uFF00-\uFFEF]/u;

/**
 * 两个金额之间的破折号：`$1M-$5M` 里被夹住的 `1M-` 不是公式。
 * 只认「数字 + 可选 K/M/B + 破折号」这一种形状，`$R_-$`、`$Z_0^*$` 这类
 * 下标 / 上标符号照旧算公式。
 */
const MONEY_DASH = /^\d[\d,]*(?:\.\d+)?\s*[KkMmBb]?\s*[-–—]$/u;

/** 括号包住的紧凑记号：`(15,11)`、`(n,k)`、`(1, 0, 1, 1)`、`[0, T]`。 */
const BRACKETED_NOTATION = /^[[(][^[\]()]*[\])]$/u;

/**
 * 纯数字记号：`100, 010, 001`、`6.3, 3.9`、`1:1`、`0.5M`。
 * 作者用 `$…$` 包住的纯数字永远是公式；货币金额不会成对闭合在同一个 `$…$` 里。
 */
const NUMBER_LIST = /^\d[\d\s.,:]*[KkMmBb]?$/u;

/** 带下标的标识符：`h[n]`、`x[n]`、`y[n]`。 */
const INDEXED_IDENTIFIER = /^[A-Za-z][A-Za-z0-9]*(?:\[[^[\]()]*\])+$/u;

/** 比值写法：`S/N`、`n/k`、`11/15`。 */
const RATIO_NOTATION = /^[A-Za-z0-9]+(?:\s*\/\s*[A-Za-z0-9]+)+$/u;

/** 单字母记号连写：`k E`（`5 and` / `5 to` 这类英文单词不命中）。 */
const LETTER_RUN = /^(?:[A-Za-z]|\d+)(?:\s+(?:[A-Za-z]|\d+))+$/u;

/** 判断一段 `$ … $` 的内容像公式而不是货币金额（保守判定，只用明确的数学信号）。 */
function looksLikeInlineMath(inner: string): boolean {
  const value = inner.trim();
  if (!value) return false;
  // 公式里不会出现未转义的 `$`；出现说明这一对跨过了多个货币符号，不能当公式。
  if (value.replace(/\\\$/g, '').includes('$')) return false;
  // 尾部是金额之间的破折号说明内容没写完：`$501K-$1M` 的第一段就是这种形状。
  if (MONEY_DASH.test(value)) return false;
  // 中文正文永远不会是公式：它必须留给下面的货币转义。
  if (PROSE_MARKER.test(value) && !/\\[A-Za-z]+/u.test(value)) return false;
  if (value.includes('\\')) return true;
  if (/[{}^_]/u.test(value)) return true;
  if (/[=<>+\-±≠≈≤≥×÷∑∫√|]/u.test(value)) return true;
  if (/^[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)?$/u.test(value)) return true;
  if (/^[A-Za-z][A-Za-z0-9]*\([^()]*\)$/u.test(value)) return true;
  if (/^[\d\s.+\-*/×÷]+$/u.test(value)) return true;
  // 没有运算符的紧凑记号：`[0, T]`、`(15,11)`、`(n,k)`、`(1, 0, 1, 1)`、`100, 010, 001`、
  // `S/N`、`n/k`、`k E`、`h[n]`。这些一律是公式，绝不是美元金额。
  if (BRACKETED_NOTATION.test(value)) return true;
  if (NUMBER_LIST.test(value)) return true;
  if (INDEXED_IDENTIFIER.test(value)) return true;
  if (RATIO_NOTATION.test(value)) return true;
  if (LETTER_RUN.test(value)) return true;
  return false;
}

/**
 * 在 `[from, to)` 内找行内公式。要求与 remark-math 一致：单个 `$` 开头、
 * 紧邻非空白字符、同一行内以非空白前的单个 `$` 收尾；内容还要通过
 * {@link looksLikeInlineMath}，否则按货币符号处理。
 */
function inlineMathSpans(source: string, mask: string, from: number, to: number): MathSpan[] {
  const spans: MathSpan[] = [];
  let index = from;
  while (index < to) {
    if (mask[index] !== '$') {
      index += 1;
      continue;
    }
    let run = 0;
    while (index + run < to && mask[index + run] === '$') run += 1;
    if (run > 1) {
      index += run;
      continue;
    }
    if (isEscaped(source, index)) {
      index += 1;
      continue;
    }
    const next = source[index + 1];
    if (next === undefined || /\s/u.test(next)) {
      index += 1;
      continue;
    }
    let cursor = index + 1;
    let close = -1;
    while (cursor < to) {
      if (mask[cursor] === '\n') break;
      if (mask[cursor] !== '$') {
        cursor += 1;
        continue;
      }
      let length = 0;
      while (cursor + length < to && mask[cursor + length] === '$') length += 1;
      // `$$` 不是行内公式的收尾；被转义的、前面有空白的 `$` 只是公式里的普通字符，继续往后找。
      if (length > 1) break;
      if (isEscaped(source, cursor)) {
        cursor += 1;
        continue;
      }
      if (/\s/u.test(source[cursor - 1] ?? '')) {
        cursor += 1;
        continue;
      }
      close = cursor;
      break;
    }
    if (close === -1) {
      index += 1;
      continue;
    }
    const inner = source.slice(index + 1, close);
    if (!looksLikeInlineMath(inner)) {
      index += 1;
      continue;
    }
    spans.push({ start: index, end: close + 1, innerStart: index + 1, innerEnd: close });
    index = close + 1;
  }
  return spans;
}

/**
 * 处理 `$` 的两种含义：
 * - 行内公式里的 `\$` 改写成站点宏 `\usd{}`（KaTeX 里渲染成美元符号）；
 * - 公式之外正文里的货币 `$` 转义成 `\$`，免得 remark-math 把"$5 到 $10"吃成公式。
 *
 * 只有紧跟数字的 `$` 才是货币金额（真实语料里所有正文美元金额都是这种写法）；
 * `$S/N$`、`$(15,11)$`、`$[0, T]$`、`$k E$` 这些不以数字开头的片段就算没被认成公式，
 * 也一律不动——它们只可能是公式。
 *
 * 代码块与行内代码不参与；`$$` 一律当作块级公式定界符跳过。
 */
export function convertInlineMathCurrency(markdown: string): {
  body: string;
  mathRewrites: number;
  currencyEscapes: number;
} {
  const mask = maskSource(markdown);
  const spans = inlineMathSpans(markdown, mask, 0, markdown.length);
  const edits: Edit[] = [];
  let mathRewrites = 0;

  const escapedDollar = /(?<!\\)\\\$/g;
  for (const span of spans) {
    const inner = markdown.slice(span.innerStart, span.innerEnd);
    const pattern = new RegExp(escapedDollar.source, escapedDollar.flags);
    for (let match = pattern.exec(inner); match !== null; match = pattern.exec(inner)) {
      const start = span.innerStart + match.index;
      edits.push({ start, end: start + 2, text: '\\usd{}' });
      mathRewrites += 1;
    }
  }

  let currencyEscapes = 0;
  for (let index = 0; index < mask.length; index += 1) {
    if (mask[index] !== '$') continue;
    if (spans.some((span) => index >= span.start && index < span.end)) continue;
    if (isEscaped(markdown, index)) continue;
    let run = 1;
    while (mask[index + run] === '$') run += 1;
    if (run > 1) {
      index += run - 1;
      continue;
    }
    // 货币金额一定以数字开头：`$250,000`、`$1.5B`、`-$30M`。
    if (!/\d/u.test(markdown[index + 1] ?? '')) continue;
    edits.push({ start: index, end: index + 1, text: '\\$' });
    currencyEscapes += 1;
  }

  return { body: applyEdits(markdown, edits), mathRewrites, currencyEscapes };
}

/* -------------------------------------------------------------------------------------------------
 * 5. 表格里的公式管道符
 * ---------------------------------------------------------------------------------------------- */

/** GFM 表格的分隔行。 */
const TABLE_DELIMITER = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)+\|?[ \t]*\r?$/;
/** `\begin{array}{c|c}` 这类列格式声明：里面的 `|` 是合法 LaTeX，不能改。 */
const COLUMN_SPEC = /\\(?:begin)\s*\{(?:array|tabular|tabularx)\}\s*\{/g;

/** 找出一段公式里属于 `array` / `tabular` 列格式的区间。 */
function columnSpecRanges(source: string, from: number, to: number): TextSpan[] {
  const ranges: TextSpan[] = [];
  const pattern = new RegExp(COLUMN_SPEC.source, COLUMN_SPEC.flags);
  pattern.lastIndex = from;
  for (let match = pattern.exec(source); match !== null && match.index < to; match = pattern.exec(source)) {
    let depth = 1;
    let cursor = match.index + match[0].length;
    while (cursor < source.length && depth > 0) {
      const char = source[cursor];
      if (char === '\\') {
        cursor += 2;
        continue;
      }
      if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      cursor += 1;
    }
    ranges.push({ start: match.index + match[0].length, end: cursor - 1 });
  }
  return ranges;
}

/**
 * 把 GFM 表格行内公式里的裸 `|` 换成 KaTeX 命令，避免它被当成单元格分隔符。
 *
 * 同一个公式里：第一个给 `\lvert`、最后一个给 `\rvert`、中间给 `\vert`；
 * 只有一个时用中性的 `\vert`。已经写成 `\|` 的、以及 `array` 列格式里的 `|` 都不动。
 */
export function fixTableMathPipes(markdown: string): { body: string; count: number } {
  const mask = maskSource(markdown);
  const lines = splitLines(markdown);
  const maskLines = splitLines(mask);

  const tableLines = new Set<number>();
  for (let index = 1; index < lines.length; index += 1) {
    const masked = maskLines[index] ? maskLines[index].text : '';
    if (!TABLE_DELIMITER.test(masked)) continue;
    const header = maskLines[index - 1] ? maskLines[index - 1].text : '';
    if (!header.includes('|')) continue;
    tableLines.add(index - 1);
    tableLines.add(index);
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      const text = lines[cursor] ? lines[cursor].text : '';
      const maskedLine = maskLines[cursor] ? maskLines[cursor].text : '';
      if (text.trim() === '') break;
      if (!maskedLine.includes('|')) break;
      tableLines.add(cursor);
    }
  }

  const edits: Edit[] = [];
  let count = 0;
  const ordered = [...tableLines].sort((left, right) => left - right);
  for (const index of ordered) {
    const line = lines[index];
    if (!line) continue;
    for (const span of inlineMathSpans(markdown, mask, line.start, line.end)) {
      const specs = columnSpecRanges(markdown, span.start, span.end);
      const pipes: number[] = [];
      for (let cursor = span.start; cursor < span.end; cursor += 1) {
        if (mask[cursor] !== '|') continue;
        if (isEscaped(markdown, cursor)) continue;
        if (specs.some((spec) => cursor >= spec.start && cursor < spec.end)) continue;
        pipes.push(cursor);
      }
      const last = pipes.length - 1;
      pipes.forEach((position, order) => {
        const replacement = pipes.length === 1
          ? '\\vert '
          : order === 0
            ? '\\lvert '
            : order === last
              ? '\\rvert'
              : '\\vert ';
        edits.push({ start: position, end: position + 1, text: replacement });
        count += 1;
      });
    }
  }

  return { body: applyEdits(markdown, edits), count };
}

/* -------------------------------------------------------------------------------------------------
 * 6. HTML 图片
 * ---------------------------------------------------------------------------------------------- */

/** `<img …>` 标签。 */
const HTML_IMAGE = /<img\b([^>]*)>/gi;
/** 标签属性：`name="value"` / `name='value'` / `name=value`。 */
const HTML_ATTRIBUTE = /([A-Za-z_:][-A-Za-z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

/** 读取标签属性（键统一小写，重复键保留第一次出现）。 */
function readAttributes(text: string): Map<string, string> {
  const attributes = new Map<string, string>();
  const pattern = new RegExp(HTML_ATTRIBUTE.source, HTML_ATTRIBUTE.flags);
  for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
    const name = (match[1] ?? '').toLowerCase();
    if (!name || attributes.has(name)) continue;
    attributes.set(name, match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attributes;
}

/** Markdown 图片的 alt 文本转义。 */
function escapeAlt(value: string): string {
  return collapseWhitespace(value).replace(/[[\]]/gu, (char) => `\\${char}`);
}

/** Markdown 链接地址：含空白、括号时用尖括号包住。 */
function encodeDestination(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (!/[\s()<>]/u.test(trimmed)) return trimmed;
  return `<${trimmed.replace(/>/g, '%3E')}>`;
}

/**
 * 把 `Office`/Word 风格的 `<img src="…" alt="…">` 改写成 Markdown 图片，
 * 并用 `resolve` 把 src 换成新站里的相对路径（返回 `null` 表示解析不了，保留原样并告警）。
 *
 * `width` / `height` 这类排版属性 Markdown 表达不了，一律丢弃并记一条 warning。
 */
export function rewriteHtmlImages(
  markdown: string,
  resolve: (src: string) => string | null,
): { body: string; count: number; warnings: string[] } {
  const mask = maskSource(markdown);
  const warnings: string[] = [];
  const edits: Edit[] = [];
  let count = 0;
  const pattern = new RegExp(HTML_IMAGE.source, HTML_IMAGE.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    const start = match.index;
    const end = start + match[0].length;
    const raw = markdown.slice(start, end);
    const attributes = readAttributes(markdown.slice(start + 4, end - 1));
    const src = attributes.get('src') ?? '';
    if (!src) {
      warnings.push(`HTML 图片缺少 src，保留原样：${collapseWhitespace(raw)}`);
      continue;
    }
    if (attributes.has('width') || attributes.has('height')) {
      warnings.push(`HTML 图片丢弃 width/height：${src}`);
    }
    const resolved = resolve(src);
    if (resolved === null) {
      warnings.push(`HTML 图片无法解析，保留原样：${src}`);
      continue;
    }
    const alt = escapeAlt(attributes.get('alt') ?? '');
    edits.push({ start, end, text: `![${alt}](${encodeDestination(resolved)})` });
    count += 1;
  }
  return { body: applyEdits(markdown, edits), count, warnings };
}

/* -------------------------------------------------------------------------------------------------
 * 7. TOC 标记
 * ---------------------------------------------------------------------------------------------- */

/** `<!-- omit from toc -->`（也接受 VitePress 的 `omit in toc`，大小写不敏感）。 */
const TOC_MARKER = /<!--\s*omit\s+(?:from|in)\s+toc\s*-->/gi;
/** 标题末尾的自定义锚点 `{#id}`：与 routes 的 `collectHeadingIds` 同一口径。 */
const HEADING_CLIENT_ID = /\{#([\p{L}\p{N}_-]{1,128})\}[ \t]*$/u;

/** 把落在一行上的若干区间删掉（用于先抹掉行内标记，再按清洗后的标题行算 id）。 */
function stripLineSpans(text: string, spans: readonly TextSpan[], lineStart: number): string {
  let output = text;
  for (const span of [...spans].sort((left, right) => right.start - left.start)) {
    output = output.slice(0, span.start - lineStart) + output.slice(span.end - lineStart);
  }
  return output;
}

/**
 * 收集 `<!-- omit from toc -->` 标记所修饰的标题 id，并删掉注释。
 *
 * 两种形态都认：
 * - **行内**：标记写在 ATX 标题行里（`### Ex 2-2-1 梯度 Gradient <!-- omit from toc -->`），
 *   删注释并清掉标题行尾随空白；
 * - **独占一行**：标记上面最近的非空行是 ATX 标题，整行（含换行）删掉，
 *   上下都是空行时连同上方的空行一起删，避免留下连续空行。
 *
 * `tocExclude` 收的是标题 **id**：用同一个 `github-slugger` 实例按文档顺序给全部 ATX
 * 标题做 slug（重复标题得到 `-1` 后缀），口径与 `routes.ts` 的 `collectHeadingIds` 一致；
 * 标题带 `{#custom-id}` 时 id 用它，但同样让 slugger 消费这段文本，重复编号才对得上。
 * 围栏代码与行内代码由遮罩挡住，既不算标题也不算标记。找不到标题的标记保持原样。
 */
export function extractTocMarkers(markdown: string): { body: string; tocExclude: string[] } {
  const mask = maskSource(markdown);
  const lines = splitLines(markdown);
  const maskLines = splitLines(mask);
  const edits: Edit[] = [];
  /** 被标记修饰的标题行号。 */
  const marked = new Set<number>();

  const pattern = new RegExp(TOC_MARKER.source, TOC_MARKER.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    const start = match.index;
    const end = start + match[0].length;
    const lineIndex = lineIndexAt(lines, start);
    const line = lines[lineIndex];
    if (!line) continue;
    const ownLine = end <= line.end
      && markdown.slice(line.start, start).trim() === ''
      && markdown.slice(end, line.end).trim() === '';
    if (ownLine) {
      let previous = lineIndex - 1;
      while (previous >= 0 && (lines[previous]?.text.trim() ?? '') === '') previous -= 1;
      if (previous < 0) continue;
      if (!HEADING_LINE.test(maskLines[previous]?.text ?? '')) continue;
      const above = lines[lineIndex - 1];
      const next = lines[lineIndex + 1];
      const cutStart = above && above.text.trim() === '' && next && next.text.trim() === ''
        ? above.start
        : line.start;
      edits.push({ start: cutStart, end: next ? next.start : markdown.length, text: '' });
      marked.add(previous);
      continue;
    }
    // 行内形态：整段标记落在同一行，并且这行是 ATX 标题。
    if (end > line.end) continue;
    if (!HEADING_LINE.test(maskLines[lineIndex]?.text ?? '')) continue;
    let cutStart = start;
    while (cutStart > line.start && (markdown[cutStart - 1] === ' ' || markdown[cutStart - 1] === '\t')) {
      cutStart -= 1;
    }
    // 注释后面只剩空白时一并清掉，标题行不留尾随空格。
    const cutEnd = markdown.slice(end, line.end).trim() === '' ? line.end : end;
    edits.push({ start: cutStart, end: cutEnd, text: '' });
    marked.add(lineIndex);
  }

  const body = applyEdits(markdown, edits);
  if (marked.size === 0) return { body, tocExclude: [] };

  const slugger = new GithubSlugger();
  const tocExclude: string[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line) continue;
    if (!HEADING_LINE.test(maskLines[index]?.text ?? '')) continue;
    // 遮罩只用来判定"这行是不是标题"；标题文本仍取原文行，行内代码的文字要进 slug，
    // 与 `collectHeadingIds` 把 inlineCode 的内容计入标题文本一致。
    // 再按本行的删除结果还原"清洗后"的标题行，标题因此消失的不再进 slug。
    const inside = edits.filter((edit) => edit.start >= line.start && edit.end <= line.end);
    const cleaned = stripLineSpans(line.text, inside, line.start).replace(/[ \t]+$/u, '');
    const heading = HEADING_LINE.exec(cleaned);
    if (!heading) continue;
    const inline = heading[2] ?? '';
    const custom = HEADING_CLIENT_ID.exec(inline)?.[1];
    // 自定义 `{#id}` 也要让 slugger 消费同样的文本，重复标题的编号才和构建一致。
    const slug = slugger.slug(plainInlineText(inline));
    const id = custom ?? slug;
    if (marked.has(index) && id) tocExclude.push(id);
  }

  return { body, tocExclude: [...new Set(tocExclude)] };
}

/* -------------------------------------------------------------------------------------------------
 * 8. CHANGELOG 内联
 * ---------------------------------------------------------------------------------------------- */

/** `<!--@include: ../CHANGELOG.md-->`。 */
const INCLUDE_MARKER = /<!--\s*@?include:\s*([^\s<>]+)\s*-->/gi;

/** 准备要内联的 changelog 正文：必要时前置新站顶部记录。 */
function prepareChangelog(changelog: string, topRecord?: string): string {
  const body = changelog.replace(/\r\n?/g, '\n').trim();
  const top = topRecord === undefined ? '' : topRecord.trim();
  if (!top) return body;
  const firstHeading = /^##[ \t]+(.+)$/m.exec(body);
  const first = firstHeading ? (firstHeading[1] ?? '').trim() : '';
  if (/^2026-12/u.test(first)) return body;
  return body ? `${top}\n\n${body}` : top;
}

/**
 * 展开 `<!--@include: ../CHANGELOG.md-->`，把根 changelog 的正文内联进来。
 *
 * 新站的时间线以 2026-12 为顶部记录：若根 changelog 的首个 `##` 标题不是 2026-12，
 * 就把 `options.topRecord` 前置，避免迁移后顶部记录消失。只处理指向 `CHANGELOG.md`
 * 的 include，其余 include 原样保留。
 */
export function expandChangelogInclude(
  markdown: string,
  changelog: string,
  options: { topRecord?: string } = {},
): { body: string; count: number } {
  const mask = maskSource(markdown);
  const content = prepareChangelog(changelog, options.topRecord);
  const edits: Edit[] = [];
  let count = 0;

  const pattern = new RegExp(INCLUDE_MARKER.source, INCLUDE_MARKER.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    const target = (match[1] ?? '').replace(/\\/g, '/');
    if (!/(?:^|\/)changelog\.md$/iu.test(target)) continue;
    const start = match.index;
    const end = start + match[0].length;
    const lineStart = markdown.lastIndexOf('\n', start - 1) + 1;
    const lineEnd = markdown.indexOf('\n', end);
    const ownLine = markdown.slice(lineStart, lineEnd === -1 ? markdown.length : lineEnd).trim()
      === markdown.slice(start, end).trim();
    edits.push({ start: ownLine ? lineStart : start, end: ownLine ? (lineEnd === -1 ? markdown.length : lineEnd) : end, text: content });
    count += 1;
  }

  return { body: applyEdits(markdown, edits), count };
}

/* -------------------------------------------------------------------------------------------------
 * 9. HTML 注释
 * ---------------------------------------------------------------------------------------------- */

/**
 * 把连续 3 个以上的换行折成 2 个（即最多留一行空行），
 * 围栏代码与行内代码里的换行原样保留。
 */
function collapseBlankRuns(markdown: string): string {
  const ranges = protectedRanges(markdown, fencedRanges(markdown));
  const edits: Edit[] = [];
  const pattern = /\n{3,}/g;
  for (let match = pattern.exec(markdown); match !== null; match = pattern.exec(markdown)) {
    const start = match.index;
    const end = start + match[0].length;
    if (ranges.some((range) => start >= range.start && start < range.end)) continue;
    edits.push({ start, end, text: '\n\n' });
  }
  return applyEdits(markdown, edits);
}

/**
 * 删掉代码之外的 HTML 注释（单行与跨行），返回正文与移除个数。
 *
 * MDX 会把 `<!-- … -->` 当 JSX 解析并抛 `Unexpected character '!' (U+0021)`，
 * 所以迁移时必须清干净：
 * - 注释独占一行时整行删掉（含行尾换行）；
 * - 行内注释原位删除，连同一侧空白一起删，该行因此产生的尾随空白也清掉；
 * - 删完把连续 3 个以上的换行折成 2 个，并去掉文档开头的空行。
 *
 * 围栏代码块与行内代码里的同名文本由遮罩挡住，既不动也不计数；没有注释时原样返回。
 */
export function removeHtmlComments(markdown: string): { body: string; count: number } {
  const mask = maskSource(markdown);
  const lines = splitLines(markdown);
  const edits: Edit[] = [];
  let count = 0;

  const pattern = new RegExp(HTML_COMMENT.source, HTML_COMMENT.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    const start = match.index;
    const end = start + match[0].length;
    const first = lines[lineIndexAt(lines, start)];
    const last = lines[lineIndexAt(lines, end - 1)];
    if (!first || !last) continue;
    count += 1;
    // 独占一行（含跨行注释的首尾行）：整行连同换行一起删。
    if (markdown.slice(first.start, start).trim() === '' && markdown.slice(end, last.end).trim() === '') {
      const stop = last.end < markdown.length && markdown[last.end] === '\n' ? last.end + 1 : markdown.length;
      edits.push({ start: first.start, end: stop, text: '' });
      continue;
    }
    // 行内：先吃掉注释前紧邻的空白；前面没有空白时改吃后面的，避免留下双空格。
    let cutStart = start;
    while (cutStart > first.start && (markdown[cutStart - 1] === ' ' || markdown[cutStart - 1] === '\t')) {
      cutStart -= 1;
    }
    let cutEnd = end;
    if (cutStart === start) {
      while (cutEnd < last.end && (markdown[cutEnd] === ' ' || markdown[cutEnd] === '\t')) cutEnd += 1;
    }
    // 注释后面只剩空白时清到行尾，这一行不留尾随空白。
    if (markdown.slice(cutEnd, last.end).trim() === '') cutEnd = last.end;
    edits.push({ start: cutStart, end: cutEnd, text: '' });
  }

  if (count === 0) return { body: markdown, count: 0 };
  const body = collapseBlankRuns(applyEdits(markdown, edits)).replace(/^\n+/u, '');
  return { body, count };
}

/* -------------------------------------------------------------------------------------------------
 * 10. 公式存在性判定
 * ---------------------------------------------------------------------------------------------- */

/** 判断正文（代码之外）是否存在公式：`$$` 隐藏块级公式，`$ … $` 需要像公式。 */
export function detectMath(markdown: string): boolean {
  const mask = maskSource(markdown);
  for (let index = 0; index < mask.length; index += 1) {
    if (mask[index] !== '$') continue;
    if (isEscaped(markdown, index)) continue;
    let run = 1;
    while (mask[index + run] === '$') run += 1;
    if (run > 1) return true;
  }
  return inlineMathSpans(markdown, mask, 0, markdown.length).length > 0;
}

/* -------------------------------------------------------------------------------------------------
 * 11. 摘要
 * ---------------------------------------------------------------------------------------------- */

/** 从任意 mdast 片段收集纯文本：公式、图片与 HTML 一律不出字符。 */
function collectPlainText(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const current = value as { type?: string; value?: unknown; children?: unknown };
  switch (current.type) {
    case 'text':
    case 'inlineCode':
      return typeof current.value === 'string' ? current.value : '';
    case 'break':
      return ' ';
    case 'inlineMath':
    case 'math':
    case 'html':
    case 'image':
    case 'imageReference':
    case 'yaml':
      return '';
    default:
      break;
  }
  if (Array.isArray(current.children)) return current.children.map(collectPlainText).join('');
  return '';
}

/** 剥除 MDX 顶层组件块与 ESM 导入，避免摘要抽出 `<CourseIndex groups={[...` 源码。 */
function stripMdxBlocksForSummary(markdown: string): string {
  return markdown
    .replace(/^[ \t]*import\s+[^\n]+$/gm, '')
    .replace(/<(LyricCard|SongCard|CourseIndex|LyricCover|MindMap|Confetti)\b[\s\S]*?(?:\/>|<\/\1>)/g, '\n');
}

/** 首个非标题段落的纯文本；没有就返回空串。 */
function firstParagraphText(markdown: string): string {
  const tree = parseMarkdown(stripMdxBlocksForSummary(markdown));
  const found: string[] = [];
  visit(tree, 'paragraph', (node: Paragraph) => {
    const value = collapseWhitespace(collectPlainText(node));
    if (!value) return undefined;
    if (/^<(?:[A-Z]\w*|\/?[a-z][\w-]*)\b/.test(value)) return undefined;
    found.push(value);
    return EXIT;
  });
  return found[0] ?? '';
}

/**
 * 用首个非标题段落生成摘要：去 Markdown / 公式 / HTML，折叠空白，按码点截断加 `…`。
 * 空段落（例如一整段只是图片）会被跳过；一个可用段落都没有或解析失败时退回 `fallback`。
 */
export function deriveDescription(markdown: string, fallback: string, maxLength = 120): string {
  const limit = Number.isFinite(maxLength) && maxLength > 0 ? Math.floor(maxLength) : 120;
  let text = '';
  try {
    text = firstParagraphText(markdown);
  } catch {
    text = '';
  }
  if (!text) return fallback;
  const points = Array.from(text);
  if (points.length <= limit) return text;
  return `${points.slice(0, limit).join('').trimEnd()}…`;
}

/* -------------------------------------------------------------------------------------------------
 * 12. frontmatter 序列化
 * ---------------------------------------------------------------------------------------------- */

/** frontmatter 的固定键序：与 `DocFrontmatter` 的字段声明顺序一致。 */
const FRONTMATTER_ORDER = [
  'title',
  'description',
  'section',
  'semester',
  'category',
  'order',
  'courseId',
  'updatedAt',
  'math',
  'cover',
  'coverAlt',
  'subtitle',
  'courseCode',
  'stub',
  'legacy',
  'tocMaxDepth',
  'tocExclude',
  'docMeta',
  'pdf',
  'author',
  'badge',
] as const;

/** 单引号 YAML 标量：内部单引号双写，换行压成空格。 */
function yamlScalar(value: string): string {
  const normalized = collapseWhitespace(value);
  return `'${normalized.replace(/'/g, "''")}'`;
}

/** `readonly string[]` 的收窄判断。 */
function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/**
 * 序列化文档 frontmatter：固定键序、单引号字符串、数字与布尔裸写、数组行内写法，
 * 用 `---` 包裹并以换行结尾。`undefined` 与空数组的键直接跳过。
 */
export function serializeFrontmatter(data: DocFrontmatter): string {
  const lines: string[] = [];
  for (const key of FRONTMATTER_ORDER) {
    const value: unknown = data[key];
    if (value === undefined || value === null) continue;
    if (isStringArray(value)) {
      if (value.length === 0) continue;
      lines.push(`${key}: [${value.map((item) => yamlScalar(item)).join(', ')}]`);
      continue;
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) continue;
      lines.push(`${key}: ${value}`);
      continue;
    }
    if (typeof value === 'boolean') {
      lines.push(`${key}: ${value ? 'true' : 'false'}`);
      continue;
    }
    if (typeof value === 'string') {
      lines.push(`${key}: ${yamlScalar(value)}`);
    }
  }
  if (lines.length === 0) return '---\n---\n';
  return `---\n${lines.join('\n')}\n---\n`;
}

/* -------------------------------------------------------------------------------------------------
 * 13. 组合入口
 * ---------------------------------------------------------------------------------------------- */

/** {@link cleanMarkdown} 的各类改写次数。 */
export interface MarkdownCleanupCounts {
  /** `:::definition` → `::: definition` 的行数。 */
  readonly directives: number;
  /** 正文货币 `$` → `\$` 的数量。 */
  readonly currencyEscapes: number;
  /** 行内公式里 `\$` → `\usd{}` 的数量。 */
  readonly mathRewrites: number;
  /** 表格公式里被替换的裸 `|` 数量。 */
  readonly tablePipes: number;
  /** 被修复的 `$$` 公式围栏对数。 */
  readonly mathFences: number;
  /** 独占一行的单 `$` 改写成 `$$` 围栏的对数。 */
  readonly singleDollarFences: number;
  /** 跨行折断的行内公式合并次数。 */
  readonly mergedInlineMath: number;
  /** 改写成 Markdown 的 HTML 图片数量。 */
  readonly htmlImages: number;
  /** 被移除的首个 H1 数量（0 或 1）。 */
  readonly h1Removed: number;
  /** 展开的 CHANGELOG include 数量。 */
  readonly includes: number;
  /** 移除的 HTML 注释数量。 */
  readonly htmlComments: number;
}

/** {@link cleanMarkdown} 的入参。 */
export interface MarkdownCleanupInput {
  /** 原始正文。 */
  readonly body: string;
  /** 这篇文档就是 changelog 页（只影响告警，展开由 `rootChangelog` 决定）。 */
  readonly isChangelog?: boolean;
  /** 根 `CHANGELOG.md` 的内容；给出时展开正文里的 changelog include。 */
  readonly rootChangelog?: string;
  /** 新站 2026-12 顶部记录，用于补齐根 changelog 缺失的置顶项。 */
  readonly topRecord?: string;
  /** 可选：把 HTML 图片的 src 换成新相对路径；缺省保持原样（资源改写由后续阶段负责）。 */
  readonly resolveImage?: (src: string) => string | null;
}

/** {@link cleanMarkdown} 的结果。 */
export interface MarkdownCleanupResult {
  readonly body: string;
  readonly tocExclude: string[];
  readonly math: boolean;
  readonly warnings: string[];
  readonly counts: MarkdownCleanupCounts;
}

/** 正文里是否还有 CHANGELOG include（用于 changelog 页缺少根文件时告警）。 */
function hasChangelogInclude(markdown: string): boolean {
  const mask = maskSource(markdown);
  const pattern = new RegExp(INCLUDE_MARKER.source, INCLUDE_MARKER.flags);
  for (let match = pattern.exec(mask); match !== null; match = pattern.exec(mask)) {
    const target = (match[1] ?? '').replace(/\\/g, '/');
    if (/(?:^|\/)changelog\.md$/iu.test(target)) return true;
  }
  return false;
}

/**
 * 正文清洗主流程。固定顺序：
 * 代码围栏保护 → 指令容器 → 公式围栏 → 单 `$` 跨行修复 → 表格管道 → 行内货币 →
 * HTML 图片 → H1 → TOC 标记 → changelog 展开 → HTML 注释。
 *
 * "代码围栏保护"不是独立一步：每个步骤自己用遮罩跳过围栏与行内代码，
 * 因此顺序里它排最前只是提醒语义。换行在本步开头统一成 LF，输出恒为 LF。
 * 后两步的顺序不能调换：`<!--@include: ../CHANGELOG.md-->` 必须先展开再清注释，
 * `<!-- omit from toc -->` 必须先取出再清注释。
 * "单 `$` 跨行修复"（{@link promoteSingleDollarBlocks} 与 {@link mergeBrokenInlineMath}）
 * 必须排在 {@link convertInlineMathCurrency} 之前：换成 `$$` 围栏、把折行的公式接回一行
 * 之后，货币与行内公式的判定才准。
 * 公式围栏落单时会抛错（来自 {@link repairMathFences}），其余问题都进 `warnings`。
 */
export function cleanMarkdown(input: MarkdownCleanupInput): MarkdownCleanupResult {
  const warnings: string[] = [];
  let body = input.body.replace(/\r\n?/g, '\n');

  const directives = normalizeDirectiveContainers(body);
  body = directives.body;

  const mathFences = repairMathFences(body);
  body = mathFences.body;

  const singleDollar = promoteSingleDollarBlocks(body);
  body = singleDollar.body;
  warnings.push(...singleDollar.warnings);

  const mergedMath = mergeBrokenInlineMath(body);
  body = mergedMath.body;

  const tablePipes = fixTableMathPipes(body);
  body = tablePipes.body;

  const currency = convertInlineMathCurrency(body);
  body = currency.body;

  const images = rewriteHtmlImages(body, input.resolveImage ?? ((src: string): string => src));
  body = images.body;
  warnings.push(...images.warnings);

  const h1 = removeFirstH1(body);
  body = h1.body;

  const toc = extractTocMarkers(body);
  body = toc.body;

  let includes = 0;
  if (input.rootChangelog === undefined) {
    if (input.isChangelog && hasChangelogInclude(body)) {
      warnings.push('changelog 页里有 CHANGELOG include，但没有提供根 CHANGELOG.md 内容');
    }
  } else {
    const expanded = expandChangelogInclude(body, input.rootChangelog, { topRecord: input.topRecord });
    body = expanded.body;
    includes = expanded.count;
  }

  const comments = removeHtmlComments(body);
  body = comments.body;

  return {
    body,
    tocExclude: toc.tocExclude,
    math: detectMath(body),
    warnings,
    counts: {
      directives: directives.count,
      currencyEscapes: currency.currencyEscapes,
      mathRewrites: currency.mathRewrites,
      tablePipes: tablePipes.count,
      mathFences: mathFences.count,
      singleDollarFences: singleDollar.count,
      mergedInlineMath: mergedMath.count,
      htmlImages: images.count,
      h1Removed: h1.heading === undefined ? 0 : 1,
      includes,
      htmlComments: comments.count,
    },
  };
}
