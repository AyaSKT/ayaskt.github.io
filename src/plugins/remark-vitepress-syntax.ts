/**
 * VitePress 风格语法的原生解析扩展。
 *
 * 两条语法全部走 micromark 扩展 + fromMarkdown 扩展注册，不做任何全局正则预处理：
 *
 * 1. 空格容器 `::: info` / `::: tip 自定义标题` / `::: details 点击展开` …
 *    克隆 `micromark-extension-directive` 的 directiveContainer 思路（concrete 容器，
 *    一次吞掉开围栏到配对闭围栏之间的全部内容，正文交给 chunkDocument 重新解析），
 *    因此围栏代码块、列表、引用块里的 `:::` 天然原样保留，不同冒号长度的嵌套也能处理。
 *    token 名沿用 directive* 约定，`mdast-util-directive` 会直接把 token 变成标准
 *    containerDirective（name 已就位，自由标题成为 `data.directiveLabel` 的 paragraph）。
 *
 * 2. 自定义标题锚点 `{#custom-id}`（text 构造），产出 `headingId` 节点，由
 *    `remark-heading-ids` 消费。`.md` 与 `.mdx` 通用：`micromark-util-combine-extensions`
 *    会把后注册的构造前置，所以本扩展追加到 micromarkExtensions 末尾，才能抢在
 *    remark-mdx 的 `{expression}` 之前识别行内 `{#abc}`，同时不影响 `{1+1}` 交给 Acorn。
 *
 * 现有 `:::tip[标题]` / `:::code-group`（`:::` 后无空格的紧凑写法）仍由
 * remark-directive 的构造处理：本扩展在冒号后面没看到空白就 `nok` 回落。
 */
import type { Root, RootContent } from 'mdast';
import type { Processor } from 'unified';
import { asciiAlpha, asciiAlphanumeric, markdownLineEnding, markdownSpace } from 'micromark-util-character';
import { visit } from 'unist-util-visit';
import type {} from 'remark-directive';

type ContainerDirective = Extract<RootContent, { type: 'containerDirective' }>;

/* -------------------------------------------------------------------------- */
/* micromark 结构类型：只在插件内部使用，不把 micromark 的类型泄漏到调用方        */
/* -------------------------------------------------------------------------- */

type Code = number | null;

/** 状态函数可以返回下一个状态（`return next`），与 micromark 的约定一致。 */
type State = (code: Code) => State | void;

interface Point {
  line: number;
  column: number;
  offset: number;
}

interface Token {
  type: string;
  start: Point;
  end: Point;
  next?: Token;
}

interface Effects {
  attempt(construct: Construct | Construct[], ok: State, nok: State): State;
  check(construct: Construct | Construct[], ok: State, nok: State): State;
  consume(code: Code): void;
  enter(type: string, fields?: Record<string, unknown>): Token;
  exit(type: string): Token;
}

interface TokenizeContext {
  events: Array<[string, Token, TokenizeContext?]>;
  previous: Code;
  interrupt: boolean;
  now(): Point;
  parser: {
    lazy: Record<number, boolean>;
    constructs: { disable: { null: Array<unknown> } };
  };
  sliceSerialize(token: Token, expandTabs?: boolean): string;
}

type Tokenizer = (this: TokenizeContext, effects: Effects, ok: State, nok: State) => State;

interface Construct {
  tokenize: Tokenizer;
  partial?: boolean;
  concrete?: boolean;
}

interface MarkdownSyntax {
  flow?: Record<number, Construct[]>;
  text?: Record<number, Construct[]>;
}

interface CompileContext {
  stack: Array<Record<string, unknown>>;
  enter(node: Record<string, unknown>, token: unknown): void;
  exit(token: unknown): void;
  sliceSerialize(token: unknown, expandTabs?: boolean): string;
}

interface ExtensionHost {
  data(key: string): unknown;
  data(key: string, value: unknown): unknown;
}

/* -------------------------------------------------------------------------- */
/* 常量                                                                        */
/* -------------------------------------------------------------------------- */

const codes = {
  colon: 58,
  numberSign: 35,
  leftBracket: 91,
  rightBracket: 93,
  leftBrace: 123,
  rightBrace: 125,
  hyphen: 45,
  underscore: 95,
} as const;

/** 空格容器只认这批名字，其余 `:::` 行按普通文本处理，避免误吞正文。 */
const containerNames = new Set([
  'info',
  'tip',
  'warning',
  'danger',
  'caution',
  'note',
  'important',
  'theorem',
  'proof',
  'definition',
  'stem',
  'solution',
  'details',
  'code-group',
]);

const maxHeadingIdLength = 128;

const spaceContainer: Construct = { tokenize: tokenizeSpaceContainer, concrete: true };
const headingId: Construct = { tokenize: tokenizeHeadingId };
const nonLazyLine: Construct = { tokenize: tokenizeNonLazyLine, partial: true };

/* -------------------------------------------------------------------------- */
/* 空格容器 tokenizer                                                          */
/* -------------------------------------------------------------------------- */

function tokenizeSpaceContainer(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
  const self = this;
  const tail = self.events.length > 0 ? self.events[self.events.length - 1] : undefined;
  const initialSize = tail && tail[1].type === 'linePrefix' && tail[2]
    ? tail[2].sliceSerialize(tail[1], true).length
    : 0;

  let sizeOpen = 0;
  let name = '';
  let previous: Token | undefined;

  const closingFence: Construct = { tokenize: tokenizeClosingFence, partial: true };
  const bracketLabel: Construct = { tokenize: tokenizeBracketLabel, partial: true };

  return start;

  function start(code: Code): State | void {
    effects.enter('directiveContainer');
    effects.enter('directiveContainerFence');
    effects.enter('directiveContainerSequence');
    return sequenceOpen(code);
  }

  function sequenceOpen(code: Code): State | void {
    if (code === codes.colon) {
      effects.consume(code);
      sizeOpen += 1;
      return sequenceOpen;
    }

    // 至少 3 个冒号，且冒号后必须是空白：`:::tip[标题]` 留给 remark-directive。
    if (sizeOpen < 3 || !markdownSpace(code)) {
      return nok(code);
    }

    effects.exit('directiveContainerSequence');
    return consumeSpaces(effects, afterSpace, 'whitespace')(code);
  }

  function afterSpace(code: Code): State | void {
    if (code === null || markdownLineEnding(code) || !asciiAlpha(code)) {
      return nok(code);
    }

    name = '';
    effects.enter('directiveContainerName');
    return nameContinue(code);
  }

  function nameContinue(code: Code): State | void {
    if (isNameCharacter(code)) {
      name += String.fromCharCode(code as number);
      effects.consume(code);
      return nameContinue;
    }

    effects.exit('directiveContainerName');

    if (!containerNames.has(name)) {
      return nok(code);
    }

    return afterName(code);
  }

  function afterName(code: Code): State | void {
    if (code === null || markdownLineEnding(code)) {
      return afterFence(code);
    }

    // `::: tip[标题]`：冒号后有空格、标题改用方括号，这里顺手兼容。
    if (code === codes.leftBracket) {
      return effects.attempt(bracketLabel, afterLabelLine, nok)(code);
    }

    if (!markdownSpace(code)) {
      return nok(code);
    }

    return consumeSpaces(effects, afterTitleSpaces, 'whitespace')(code);
  }

  function afterLabelLine(code: Code): State | void {
    if (code === null || markdownLineEnding(code)) {
      return afterFence(code);
    }

    return consumeSpaces(effects, afterLabelEnd, 'whitespace')(code);
  }

  function afterLabelEnd(code: Code): State | void {
    if (code === null || markdownLineEnding(code)) {
      return afterFence(code);
    }

    return nok(code);
  }

  function afterTitleSpaces(code: Code): State | void {
    if (code === null || markdownLineEnding(code)) {
      return afterFence(code);
    }

    // 自由标题：进 label 容器 + chunkText，行内 Markdown 由 text 构造照常解析。
    effects.enter('directiveContainerLabel');
    effects.enter('chunkText', { _contentTypeTextTrailing: true, contentType: 'text' });
    return titleContinue(code);
  }

  function titleContinue(code: Code): State | void {
    if (code === null || markdownLineEnding(code)) {
      effects.exit('chunkText');
      effects.exit('directiveContainerLabel');
      return afterFence(code);
    }

    effects.consume(code);
    return titleContinue;
  }

  function afterFence(code: Code): State | void {
    effects.exit('directiveContainerFence');

    if (code === null) {
      return after(code);
    }

    if (markdownLineEnding(code)) {
      if (self.interrupt) {
        return ok(code);
      }

      return effects.attempt(nonLazyLine, contentStart, after)(code);
    }

    return nok(code);
  }

  function contentStart(code: Code): State | void {
    if (code === null) {
      return after(code);
    }

    if (markdownLineEnding(code)) {
      return effects.check(nonLazyLine, emptyContentLineAfter, after)(code);
    }

    effects.enter('directiveContainerContent');
    return lineStart(code);
  }

  function emptyContentLineAfter(code: Code): State | void {
    effects.enter('directiveContainerContent');
    return lineStart(code);
  }

  function lineStart(code: Code): State | void {
    return effects.attempt(
      closingFence,
      afterContent,
      initialSize ? consumeSpaces(effects, chunkStart, 'linePrefix', initialSize + 1) : chunkStart,
    )(code);
  }

  function chunkStart(code: Code): State | void {
    if (code === null) {
      return afterContent(code);
    }

    if (markdownLineEnding(code)) {
      return effects.check(nonLazyLine, chunkNonLazyStart, afterContent)(code);
    }

    return chunkNonLazyStart(code);
  }

  function contentContinue(code: Code): State | void {
    if (code === null) {
      const token = effects.exit('chunkDocument');
      self.parser.lazy[token.start.line] = false;
      return afterContent(code);
    }

    if (markdownLineEnding(code)) {
      return effects.check(nonLazyLine, nonLazyLineAfter, lineAfter)(code);
    }

    effects.consume(code);
    return contentContinue;
  }

  function chunkNonLazyStart(code: Code): State | void {
    const token = effects.enter('chunkDocument', { contentType: 'document', previous });
    if (previous) previous.next = token;
    previous = token;
    return contentContinue(code);
  }

  function nonLazyLineAfter(code: Code): State | void {
    effects.consume(code);
    const token = effects.exit('chunkDocument');
    self.parser.lazy[token.start.line] = false;
    return lineStart;
  }

  function lineAfter(code: Code): State | void {
    const token = effects.exit('chunkDocument');
    self.parser.lazy[token.start.line] = false;
    return afterContent(code);
  }

  function afterContent(code: Code): State | void {
    effects.exit('directiveContainerContent');
    return after(code);
  }

  function after(code: Code): State | void {
    effects.exit('directiveContainer');
    return ok(code);
  }

  function tokenizeClosingFence(effects: Effects, ok: State, nok: State): State {
    let size = 0;

    return consumeSpaces(
      effects,
      closingPrefixAfter,
      'linePrefix',
      self.parser.constructs.disable.null.includes('codeIndented') ? undefined : 4,
    );

    function closingPrefixAfter(code: Code): State | void {
      effects.enter('directiveContainerFence');
      effects.enter('directiveContainerSequence');
      return closingSequence(code);
    }

    function closingSequence(code: Code): State | void {
      if (code === codes.colon) {
        effects.consume(code);
        size += 1;
        return closingSequence;
      }

      if (size < sizeOpen) {
        return nok(code);
      }

      effects.exit('directiveContainerSequence');
      return consumeSpaces(effects, closingSequenceEnd, 'whitespace')(code);
    }

    function closingSequenceEnd(code: Code): State | void {
      if (code === null || markdownLineEnding(code)) {
        effects.exit('directiveContainerFence');
        return ok(code);
      }

      return nok(code);
    }
  }

  function tokenizeBracketLabel(effects: Effects, ok: State, nok: State): State {
    return start;

    function start(code: Code): State | void {
      // 永远是 `[`
      effects.enter('directiveContainerLabel');
      effects.enter('directiveContainerLabelMarker');
      effects.consume(code);
      effects.exit('directiveContainerLabelMarker');
      return labelStart;
    }

    function labelStart(code: Code): State | void {
      if (code === null || markdownLineEnding(code)) {
        return nok(code);
      }

      if (code === codes.rightBracket) {
        effects.enter('directiveContainerLabelString');
        effects.exit('directiveContainerLabelString');
        return closingBracket(code);
      }

      effects.enter('directiveContainerLabelString');
      effects.enter('chunkText', { _contentTypeTextTrailing: true, contentType: 'text' });
      return value(code);
    }

    function value(code: Code): State | void {
      if (code === null || markdownLineEnding(code)) {
        return nok(code);
      }

      if (code === codes.rightBracket) {
        effects.exit('chunkText');
        effects.exit('directiveContainerLabelString');
        return closingBracket(code);
      }

      effects.consume(code);
      return value;
    }

    function closingBracket(code: Code): State | void {
      effects.enter('directiveContainerLabelMarker');
      effects.consume(code);
      effects.exit('directiveContainerLabelMarker');
      effects.exit('directiveContainerLabel');
      return ok(code);
    }
  }
}

function isNameCharacter(code: Code): boolean {
  return asciiAlpha(code) || asciiAlphanumeric(code) || code === codes.hyphen || code === codes.underscore;
}

/**
 * 消费零到 `max` 个 markdown 空白（空格 / 制表符 / 虚拟空格）。
 *
 * 与 `micromark-factory-space` 的 `factorySpace` 等价，但使用本地类型，
 * 避免把 micromark 的 `Effects` 内部结构引入本文件。
 */
function consumeSpaces(effects: Effects, ok: State, type: string, max?: number): State {
  const limit = max ? max - 1 : Number.POSITIVE_INFINITY;
  let size = 0;

  return start;

  function start(code: Code): State | void {
    if (markdownSpace(code)) {
      effects.enter(type);
      return prefix(code);
    }

    return ok(code);
  }

  function prefix(code: Code): State | void {
    if (markdownSpace(code) && size++ < limit) {
      effects.consume(code);
      return prefix;
    }

    effects.exit(type);
    return ok(code);
  }
}

function tokenizeNonLazyLine(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
  const self = this;

  return start;

  function start(code: Code): State | void {
    effects.enter('lineEnding');
    effects.consume(code);
    effects.exit('lineEnding');
    return lineStart;
  }

  function lineStart(code: Code): State | void {
    if (self.parser.lazy[self.now().line]) {
      return nok(code);
    }

    return ok(code);
  }
}

/* -------------------------------------------------------------------------- */
/* `{#custom-id}` text 构造                                                    */
/* -------------------------------------------------------------------------- */

function tokenizeHeadingId(this: TokenizeContext, effects: Effects, ok: State, nok: State): State {
  let size = 0;

  return start;

  function start(code: Code): State | void {
    // 永远是 `{`
    effects.enter('headingId');
    effects.enter('headingIdMarker');
    effects.consume(code);
    effects.exit('headingIdMarker');
    return afterBrace;
  }

  function afterBrace(code: Code): State | void {
    if (code !== codes.numberSign) {
      return nok(code);
    }

    effects.enter('headingIdMarker');
    effects.consume(code);
    effects.exit('headingIdMarker');
    effects.enter('headingIdValue');
    return value;
  }

  function value(code: Code): State | void {
    if (code === codes.rightBrace) {
      if (size === 0) {
        return nok(code);
      }

      effects.exit('headingIdValue');
      effects.enter('headingIdMarker');
      effects.consume(code);
      effects.exit('headingIdMarker');
      effects.exit('headingId');
      return ok(code);
    }

    if (code === null || markdownLineEnding(code) || !isIdCharacter(code) || size >= maxHeadingIdLength) {
      return nok(code);
    }

    size += 1;
    effects.consume(code);
    return value;
  }
}

function isIdCharacter(code: Code): boolean {
  if (code === null) {
    return false;
  }

  // 字母、数字、连字符、下划线；非 ASCII 一律放行（中文、带音标的拉丁字母等）。
  return (code >= 48 && code <= 57)
    || (code >= 65 && code <= 90)
    || (code >= 97 && code <= 122)
    || code === codes.hyphen
    || code === codes.underscore
    || code > 127;
}

/* -------------------------------------------------------------------------- */
/* fromMarkdown 扩展：`headingId` token → `headingId` 节点                      */
/* -------------------------------------------------------------------------- */

function enterHeadingId(this: CompileContext, token: unknown): void {
  this.enter({ type: 'headingId', value: '' }, token);
}

function exitHeadingIdValue(this: CompileContext, token: unknown): void {
  const node = this.stack[this.stack.length - 1];
  if (node && node.type === 'headingId') {
    node.value = this.sliceSerialize(token);
  }
}

function exitHeadingId(this: CompileContext, token: unknown): void {
  this.exit(token);
}

function headingIdFromMarkdown(): Record<string, unknown> {
  return {
    enter: { headingId: enterHeadingId },
    exit: { headingId: exitHeadingId, headingIdValue: exitHeadingIdValue },
  };
}

/* -------------------------------------------------------------------------- */
/* 公共工具                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * 判断一个节点是不是 `headingId` 节点，是则返回锚点 id。
 *
 * `headingId` 不在 mdast 的节点联合里（它是本插件临时的中间节点），
 * 所以这里用结构化断言而不是放宽 mdast 类型。
 */
export function headingIdValue(node: unknown): string | undefined {
  if (!node || typeof node !== 'object') {
    return undefined;
  }

  const candidate = node as { type?: unknown; value?: unknown };
  return candidate.type === 'headingId' && typeof candidate.value === 'string' ? candidate.value : undefined;
}

/* -------------------------------------------------------------------------- */
/* 插件：注册扩展 + 兜底清理                                                    */
/* -------------------------------------------------------------------------- */

function vitepressSyntax(): MarkdownSyntax {
  return {
    flow: { [codes.colon]: [spaceContainer] },
    text: { [codes.leftBrace]: [headingId] },
  };
}

function asExtensionList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export default function remarkVitepressSyntax(this: Processor) {
  const host = this as unknown as ExtensionHost;

  // 追加到末尾：combineExtensions 会把后注册的构造前置，只有排在 remark-mdx 之后，
  // `{#id}` 才不会在 `.mdx` 里被 `{expression}` 先吃掉交给 Acorn；`{1+1}` 仍回落给 MDX。
  host.data('micromarkExtensions', [...asExtensionList(host.data('micromarkExtensions')), vitepressSyntax()]);
  // fromMarkdown 侧保持前置：headingId 的 enter/exit 键与 remark-mdx 不冲突，
  // 前置能保证 headingId 节点在其它插件读取前就已产出。
  host.data('fromMarkdownExtensions', [headingIdFromMarkdown(), ...asExtensionList(host.data('fromMarkdownExtensions'))]);

  return (tree: Root) => {
    visit(tree, (node, index, parent) => {
      if (index === undefined || !parent) {
        return;
      }

      const id = headingIdValue(node);

      if (id !== undefined) {
        // 只有标题末尾的 `{#id}` 才是锚点，其余位置还原成字面量文本。
        const isHeadingTail = parent.type === 'heading' && index === parent.children.length - 1;
        if (!isHeadingTail) {
          const siblings = parent.children as unknown as RootContent[];
          siblings[index] = { type: 'text', value: `{#${id}}` };
        }
        return;
      }

      if (node.type === 'containerDirective') {
        trimLabel(node);
      }
    });
  };
}

/** 去掉自由标题末尾的空白（`::: tip 标题 ` 这类手写尾随空格）。 */
function trimLabel(node: ContainerDirective): void {
  const label = node.children[0];
  if (!label || label.type !== 'paragraph' || label.data?.directiveLabel !== true) {
    return;
  }

  const last = label.children[label.children.length - 1];
  if (last && last.type === 'text') {
    last.value = last.value.replace(/[ \t]+$/u, '');
  }
}
