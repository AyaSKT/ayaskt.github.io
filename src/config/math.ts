/**
 * KaTeX 配置集中在这里：astro.config.mjs 与后续需要预渲染公式的脚本共用同一份宏表，
 * 避免宏定义在构建配置与脚本之间各写一份。
 */

// 正文可直接书写这些命令；键名保留反斜杠，与 KaTeX 宏表一致。
export const mathMacros: Record<string, string> = {
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\C': '\\mathbb{C}',
  '\\E': '\\mathbb{E}',
  '\\Var': '\\operatorname{Var}',
  '\\Cov': '\\operatorname{Cov}',
  '\\dd': '\\,\\mathrm{d}',
  '\\argmin': '\\operatorname*{arg\\,min}',
  '\\argmax': '\\operatorname*{arg\\,max}',
  '\\usd': '\\$',
};

/**
 * rehype-katex 的选项：只声明实际传入的四个字段。
 * rehype-katex 自身只导出 Options（省略了 throwOnError），这里用本地结构以免依赖其内部类型名。
 */
export interface KatexOptions {
  strict: false;
  trust: false;
  throwOnError: false;
  macros: Record<string, string>;
}

export const katexOptions: KatexOptions = {
  strict: false,
  trust: false,
  throwOnError: false,
  macros: mathMacros,
};
