/**
 * 把 `## 谱定理 {#spectral-theorem}` 的锚点落到 heading 节点上。
 *
 * `{#id}` 由 `remark-vitepress-syntax` 的 text 构造解析成临时的 `headingId` 节点
 * （占位 token → 中间节点），这里把它从可见文本里摘掉，改写成
 * `node.data.hProperties.id`。`@astrojs/markdown-remark` 的 `rehypeHeadingIds`
 * 只在 heading 还没有 id 时才生成 slug，所以自定义 id 会原样保留。
 *
 * 末尾 `{...}` 也可能是普通文本节点（例如 `.mdx` 里被别的插件改写过），
 * 因此额外保留一条基于尾部文本的正则兜底，两条路径都不会把 `{#...}` 留在标题里。
 */
import type { Properties } from 'hast';
import type { Heading, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { headingIdValue } from './remark-vitepress-syntax';

/** 标题末尾的自定义锚点：字母、数字、中文、连字符、下划线，长度上限 128。 */
const trailingId = /\{#([\p{L}\p{N}_-]{1,128})\}[ \t]*$/u;

export default function remarkHeadingIds() {
  return (tree: Root) => {
    visit(tree, 'heading', (node: Heading) => {
      const id = takeId(node);
      if (!id) {
        return;
      }

      const data = node.data ?? (node.data = {});
      const current = data.hProperties;
      const properties: Properties = current && typeof current === 'object'
        ? { ...(current as Properties) }
        : {};
      properties.id = id;
      data.hProperties = properties;
    });
  };
}

/** 摘掉标题末尾的锚点（语法扩展节点优先，其次才是尾部文本正则）。 */
function takeId(node: Heading): string | undefined {
  const children = node.children;
  const last = children[children.length - 1];
  if (!last) {
    return undefined;
  }

  const fromNode = headingIdValue(last);
  if (fromNode !== undefined) {
    children.pop();
    trimEnd(children);
    return fromNode;
  }

  if (last.type !== 'text') {
    return undefined;
  }

  const match = trailingId.exec(last.value);
  if (!match || !match[1]) {
    return undefined;
  }

  last.value = last.value.slice(0, match.index);
  trimEnd(children);
  return match[1];
}

/** 清掉锚点前面的尾随空白，避免标题渲染出多余空格。 */
function trimEnd(children: Heading['children']): void {
  while (children.length > 0) {
    const last = children[children.length - 1];
    if (!last || last.type !== 'text') {
      return;
    }

    last.value = last.value.replace(/[ \t]+$/u, '');
    if (last.value) {
      return;
    }

    children.pop();
  }
}
