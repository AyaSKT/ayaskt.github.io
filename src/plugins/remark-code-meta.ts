import type { Code, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { codeTitle } from './markup';

/**
 * 代码块 info string 的结构化结果。
 *
 * 上游（remark）把围栏信息串切成 `lang`（第一个空白分隔的 token）与 `meta`（其余部分），
 * 于是 `ts{1,3-5}` 会整段落进 `lang`，Shiki 认不出这个语言名就退回 plaintext。
 * 这里把 VitePress / Shiki 的几种写法统一拆开，供 Shiki transformer、卡片标题与搜索清洗共用。
 */
export interface CodeMetaInfo {
  /** 语言标识；已剥离 `{}` 与 `:line-numbers` 尾巴，统一小写。 */
  lang?: string;
  /** 卡片标题：`[app.ts]` 或 `title="app.ts"`。 */
  title?: string;
  /** 标题原始写法，写回时保持同一形态，避免改动作者习惯。 */
  titleStyle: 'bracket' | 'quoted';
  /** 范围高亮的行号表达式，归一化为 `1,3-5`（无空格）。 */
  ranges?: string;
  /** `:line-numbers`；`true` 表示启用但不指定起始行号。 */
  lineNumbers?: true | number;
  /** 其余未识别的 token（如 `twoslash`），原样保留给下游。 */
  extras: string[];
}

/** 合法的范围表达式：`1`、`1,3-5`、`2, 4-5`。 */
const RANGE_BODY = /^\s*\d+(?:\s*-\s*\d+)?(?:\s*,\s*\d+(?:\s*-\s*\d+)?)*\s*$/;
/** 合法的语言名：字母数字开头，允许 `+ # . - _`（覆盖 `c++`、`objective-c`、`vue`）。 */
const LANG_TOKEN = /^[A-Za-z0-9][\w+#.-]*$/;

/** 命中的片段换成空格（而不是删掉），保持其余 token 之间的分隔关系。 */
function extract(source: string, pattern: RegExp, apply: (match: RegExpExecArray) => boolean): string {
  const match = pattern.exec(source);
  if (!match) return source;
  if (!apply(match)) return source;
  return `${source.slice(0, match.index)} ${source.slice(match.index + match[0].length)}`;
}

/**
 * 解析代码块 info string。
 * 入参既可以是 remark 拆分后的 `meta`，也可以是完整信息串（`lang` 留空即可）。
 */
export function parseCodeMeta(rawMeta = '', rawLang = ''): CodeMetaInfo {
  let rest = `${rawLang} ${rawMeta}`.replace(/\s+/g, ' ').trim();
  const info: CodeMetaInfo = { titleStyle: 'bracket', extras: [] };

  // `{1,3-5}`：VitePress 范围高亮。不合法的大括号内容也一并摘掉，避免污染语言名。
  rest = extract(rest, /\{([^{}\n]*)\}/, (match) => {
    const body = match[1].trim();
    if (RANGE_BODY.test(body)) {
      const value = body.replace(/\s+/g, '');
      info.ranges = info.ranges ? `${info.ranges},${value}` : value;
    }
    return true;
  });

  // `[app.ts]`：VitePress 文件名。
  rest = extract(rest, /\[([^[\]\n]+)\]/, (match) => {
    const value = match[1].trim();
    if (!value) return true;
    if (!info.title) {
      info.title = value;
      info.titleStyle = 'bracket';
    } else {
      info.extras.push(`[${value}]`);
    }
    return true;
  });

  // `title="app.ts" / title='app.ts'`：Shiki 惯例写法。
  rest = extract(rest, /\btitle=(?:"([^"\n]*)"|'([^'\n]*)')/, (match) => {
    const value = (match[1] ?? match[2] ?? '').trim();
    if (!value) return true;
    if (!info.title) {
      info.title = value;
      info.titleStyle = 'quoted';
    } else {
      info.extras.push(`title="${value}"`);
    }
    return true;
  });

  // `:line-numbers` 与 `:line-numbers=10`。
  rest = extract(rest, /:line-numbers(?:=(\d+))?/, (match) => {
    const start = match[1] === undefined ? Number.NaN : Number(match[1]);
    info.lineNumbers = Number.isFinite(start) ? Math.max(1, Math.trunc(start)) : true;
    return true;
  });

  const tokens = rest.split(/\s+/).filter(Boolean);
  if (tokens.length) {
    const [head, ...tail] = tokens;
    const lang = head.replace(/[{}[\]'"`]/g, '').toLowerCase();
    if (LANG_TOKEN.test(lang)) info.lang = lang;
    info.extras.push(...tail);
  }

  return info;
}

/**
 * 稳定序列化：`[title] {ranges} :line-numbers=N` 开头，其余 token 原样排在后面。
 * 固定顺序让 Shiki transformer、code-group 标签与搜索清洗都能用同一套正则解析。
 */
export function formatCodeMeta(info: CodeMetaInfo): string {
  const parts: string[] = [];
  if (info.title) {
    parts.push(info.titleStyle === 'quoted' ? `title="${info.title.replace(/"/g, "'")}"` : `[${info.title}]`);
  }
  if (info.ranges) parts.push(`{${info.ranges}}`);
  if (info.lineNumbers === true) parts.push(':line-numbers');
  else if (typeof info.lineNumbers === 'number') parts.push(`:line-numbers=${info.lineNumbers}`);
  parts.push(...info.extras.filter(Boolean));
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * 取思维导图卡片标题。
 *
 * `mindmap CPS 复习总览` 这样的围栏经 `remarkCodeMeta` 归一化后是 `lang='mindmap'` +
 * `meta='CPS 复习总览'`，也就是说 meta 未必带 `[...]` / `title="..."` 的包装。
 * 所以先剔除 `{1-3}` 行高亮与 `:line-numbers` token（避免被这两者当成标题或整段丢弃），
 * 再按 `codeTitle` 的写法取显式标题，取不到就把剩余的自由标题整体返回。
 */
export function getMindMapTitle(meta?: string | null): string | undefined {
  if (typeof meta !== 'string') return undefined;
  const rest = meta
    .replace(/\{[^{}\n]*\}/g, ' ')
    .replace(/:line-numbers(?:=\d+)?/g, ' ')
    .trim();
  return rest ? codeTitle(rest) ?? rest : undefined;
}

/**
 * 在 Shiki 之前规范化代码块：`ts{1,3-5}`、`ts:line-numbers=10 [app.ts]`、
 * `ts [app.ts] {2,4-6}` 都会变成 `lang='ts'` + 稳定 meta 串，避免 Shiki 退回 plaintext。
 */
export default function remarkCodeMeta() {
  return (tree: Root) => {
    visit(tree, 'code', (node: Code) => {
      const info = parseCodeMeta(node.meta ?? '', node.lang ?? '');
      const meta = formatCodeMeta(info);
      node.lang = info.lang;
      node.meta = meta || undefined;
    });
  };
}
