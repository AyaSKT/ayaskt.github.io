import type { Element } from 'hast';
import type { ShikiTransformer, ShikiTransformerContextCommon } from '@shikijs/types';
import { addClasses } from './markup';
import { parseCodeMeta, type CodeMetaInfo } from './remark-code-meta';

/** 单行上的魔法注释状态（可叠加，例如 `focus` + `++`）。 */
interface LineFlags {
  highlight?: boolean;
  add?: boolean;
  remove?: boolean;
  focus?: boolean;
  error?: boolean;
  warning?: boolean;
}

/** 一次高亮调用的全部状态，挂在 Shiki 的 `this.meta` 上，绝不放到模块级。 */
interface CodeState {
  meta: CodeMetaInfo;
  /** 行号（1 起）→ 魔法注释标记。 */
  flags: Map<number, LineFlags>;
  /** `{1,3-5}` 展开后的行号集合。 */
  ranges: Set<number>;
  /** 是否启用行号。 */
  lineNumbers: boolean;
  /** `:line-numbers=N` 的起始行号，默认 1。 */
  startLine: number;
  /** 任意一行带 `has-focus` 时为真，供 `pre` 写 `has-focused-lines`。 */
  focused: boolean;
}

/** `ShikiTransformerContextMeta` 是空接口，这里给出可写入的形状。 */
interface MetaState {
  md3?: CodeState;
}

const MAGIC_COMMENT = /[ \t]*(?:\/\/+|#)[ \t]*\[!code[ \t]+([^\]]+?)\][ \t]*$/;
const MAGIC_NAMES: Record<string, keyof LineFlags> = {
  highlight: 'highlight',
  '++': 'add',
  '--': 'remove',
  focus: 'focus',
  error: 'error',
  warning: 'warning',
};

/** 把 `1,3-5` 展开成行号集合，忽略非法片段。 */
function parseRanges(spec?: string): Set<number> {
  const ranges = new Set<number>();
  if (!spec) return ranges;
  for (const chunk of spec.split(',')) {
    const part = chunk.trim();
    if (!part) continue;
    const [rawFrom, rawTo] = part.split('-');
    const from = Number(rawFrom);
    const to = rawTo === undefined ? from : Number(rawTo);
    if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
    const start = Math.max(1, Math.min(from, to));
    const end = Math.max(from, to);
    for (let line = start; line <= end; line += 1) ranges.add(line);
  }
  return ranges;
}

function createState(rawMeta: string): CodeState {
  const meta = parseCodeMeta(rawMeta);
  return {
    meta,
    flags: new Map<number, LineFlags>(),
    ranges: parseRanges(meta.ranges),
    lineNumbers: meta.lineNumbers !== undefined,
    startLine: typeof meta.lineNumbers === 'number' ? meta.lineNumbers : 1,
    focused: false,
  };
}

/** 取本次调用的状态；没走 `preprocess`（例如别的集成直接调用）时按需补建。 */
function readState(context: ShikiTransformerContextCommon, create = false): CodeState | undefined {
  const meta = context.meta as MetaState;
  if (!meta.md3 && create) meta.md3 = createState(context.options.meta?.__raw ?? '');
  return meta.md3;
}

function mark(state: CodeState, line: number, flag: keyof LineFlags) {
  const flags = state.flags.get(line) ?? {};
  flags[flag] = true;
  state.flags.set(line, flags);
}

/** 解析 `[!code focus:3]` 这类 payload：可带 `:N` 向后扩散若干行。 */
function applyPayload(state: CodeState, payload: string, line: number, totalLines: number) {
  for (const token of payload.trim().split(/\s+/)) {
    const [rawName, rawCount] = token.split(':');
    const flag = MAGIC_NAMES[(rawName ?? '').trim()];
    if (!flag) continue;
    const count = rawCount === undefined ? 1 : Math.max(1, Number.parseInt(rawCount, 10) || 1);
    for (let offset = 0; offset < count; offset += 1) {
      const target = line + offset;
      if (totalLines > 0 && target > totalLines) break;
      mark(state, target, flag);
    }
  }
}

/** 摘掉行尾魔法注释，返回剩余文本；注释内容写进状态。 */
function stripMagicComment(state: CodeState, source: string, line: number, totalLines: number): string {
  let rest = source;
  // 同一行可能叠了两段标记（罕见但合法），逐段剥离并保留缩进。
  for (let guard = 0; guard < 4; guard += 1) {
    const match = MAGIC_COMMENT.exec(rest);
    if (!match) break;
    applyPayload(state, match[1], line, totalLines);
    rest = rest.slice(0, match.index).replace(/[ \t]+$/, '');
  }
  return rest;
}

function addLineClass(node: Element, name: string) {
  const existing = Array.isArray(node.properties.className)
    ? node.properties.className.map(String).join(' ')
    : typeof node.properties.class === 'string'
      ? node.properties.class
      : typeof node.properties.className === 'string'
        ? node.properties.className
        : '';
  const value = existing ? `${existing} ${name}` : name;
  node.properties.class = value;
  delete node.properties.className;
}

/**
 * VitePress 风格的代码块增强：
 * - `preprocess`：摘掉 `// [!code ...]` / `# [!code ...]`，只保留换行与行号映射；
 * - `line`：合并范围高亮与魔法注释类，启用行号时写 `data-line`；
 * - `pre`：写 `dataMd3CodeTitle`、`has-line-numbers`、`has-focused-lines`。
 *
 * 行号只通过 CSS `::before { content: attr(data-line) }` 呈现，代码文本里永远不含行号。
 */
export default function shikiVitepress(): ShikiTransformer {
  return {
    name: 'md3:vitepress-code',
    preprocess(code) {
      const state = readState(this, true) as CodeState;
      const lines = code.split('\n');
      const cleaned = lines.map((line, index) =>
        stripMagicComment(state, line, index + 1, lines.length));
      return cleaned.join('\n');
    },
    line(node, lineNumber) {
      const state = readState(this);
      if (!state) return;
      const flags = state.flags.get(lineNumber);
      if (state.ranges.has(lineNumber)) addLineClass(node, 'is-highlighted');
      if (flags?.highlight) addLineClass(node, 'is-highlighted');
      if (flags?.add) addLineClass(node, 'is-diff-add');
      if (flags?.remove) addLineClass(node, 'is-diff-remove');
      if (flags?.error) addLineClass(node, 'is-error');
      if (flags?.warning) addLineClass(node, 'is-warning');
      if (flags?.focus) {
        state.focused = true;
        addLineClass(node, 'has-focus');
      }
      if (state.lineNumbers) node.properties['data-line'] = String(state.startLine + lineNumber - 1);
    },
    pre(node) {
      const state = readState(this);
      if (!state) return;
      if (state.meta.title) node.properties.dataMd3CodeTitle = state.meta.title;
      // 同时写 class 与同名属性：class 供样式选择器使用，属性供 rehype 阶段搬运到卡片外层。
      if (state.lineNumbers) {
        node.properties['has-line-numbers'] = '';
        addClasses(node, ['has-line-numbers']);
      }
      if (state.focused) {
        node.properties['has-focused-lines'] = '';
        addClasses(node, ['has-focused-lines']);
      }
    },
  };
}
