/**
 * 构建期思维导图编译。
 *
 * markmap 的 Transformer 与 KaTeX 全部留在构建期：
 * - `markmap-lib/no-plugins` 的 builtInPlugins 是空数组，不会注入 highlight 等插件，
 *   KaTeX 由本模块自己注入，宏表与正文公式共用 src/config/math.ts；
 * - 浏览器端只会拿到纯数据（IPureNode），不下载 markdown-it / katex 任何运行时。
 */
import { createRequire } from 'node:module';
import katex from 'katex';
import { Transformer } from 'markmap-lib/no-plugins';
import type { IPureNode } from 'markmap-common';
import { katexOptions } from '../config/math';

export interface MindMapInput {
  /** 围栏代码块的原文（Markdown）。 */
  source: string;
  /** 卡片标题；缺省时退回 Markdown frontmatter 里的 title。 */
  title?: string;
}

export interface MindMapData {
  /** 卡片标题，取不到时是空串，占位文案由调用方决定。 */
  title: string;
  /** 原始 Markdown，供「查看导图原文」兜底使用。 */
  source: string;
  /** markmap 的纯数据树，可以直接 JSON.stringify 后交给浏览器。 */
  root: IPureNode;
}

/** markdown-it 插件的最小结构签名：只声明用得到的形参，避免把 markdown-it 类型带进业务代码。 */
type MarkdownItPlugin = (md: unknown, options?: Record<string, unknown>) => void;

const requireFromHere = createRequire(import.meta.url);

/**
 * `@vscode/markdown-it-katex` 是只有 CJS 入口的老包（package.json 没有 exports map），
 * 不同打包器给出的形态不一：既可能是函数本身，也可能被包成 `{ default }`，两种都兼容。
 */
const katexPluginModule = requireFromHere('@vscode/markdown-it-katex') as
  | MarkdownItPlugin
  | { default: MarkdownItPlugin };
const markdownItKatex = (
  typeof katexPluginModule === 'function' ? katexPluginModule : katexPluginModule.default
) as MarkdownItPlugin;

// 复用同一个 Transformer：markdown-it 实例没有跨次状态，
// 单实例可以省掉每次编译都重建解析器与重注册插件的开销。
const transformer = new Transformer();
// html: false —— 源码里的原始 HTML（<script> 等）一律按文本处理，不能变成节点内容。
transformer.md.set({ html: false });
// KaTeX 由我们自己注入；选项与正文公式共用 katexOptions（strict / trust / throwOnError / macros）。
transformer.md.use(markdownItKatex, { katex, ...katexOptions });

/**
 * 编译一段 Markdown 为思维导图数据。
 *
 * transform 抛错时故意不做降级：构建期失败比静默输出一张空导图更容易定位问题。
 */
export function compileMindMap(input: MindMapInput): MindMapData {
  const source = input.source ?? '';
  const fallbackTitle = input.title?.trim() ?? '';

  if (!source.trim()) {
    return {
      title: fallbackTitle,
      source,
      root: { content: fallbackTitle || '空白导图', children: [] },
    };
  }

  const result = transformer.transform(source);
  const title = fallbackTitle || result.frontmatter?.title?.trim() || '';

  return { title, source, root: result.root };
}
