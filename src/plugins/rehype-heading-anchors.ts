import type { Root } from 'hast';
import { visit } from 'unist-util-visit';
import type { VFile } from 'vfile';
import { element } from './markup';

/** 参与重复 id 检查的标题层级。 */
const headingTags = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
/** 只有这几级标题追加复制链接锚点。 */
const anchoredTags = new Set(['h2', 'h3', 'h4']);

export default function rehypeHeadingAnchors() {
  return (tree: Root, file: VFile) => {
    const seen = new Set<string>();

    visit(tree, 'element', (node) => {
      const id = node.properties.id;
      if (!headingTags.has(node.tagName) || typeof id !== 'string' || !id) return;

      // 同一棵树里重复的 id 会让锚点跳到错误的标题：直接报错，并且不改写作者自定义的 ID。
      if (seen.has(id)) {
        throw new Error(`[rehype-heading-anchors] 重复的标题 id "${id}"（文件：${file?.path || file?.history?.[0] || '未知文件'}）`);
      }
      seen.add(id);

      if (!anchoredTags.has(node.tagName)) return;

      node.children.push(element('a', {
        className: ['md3-heading-anchor'],
        href: `#${encodeURIComponent(id)}`,
        ariaLabel: '复制章节链接',
      }, ['#']));
    });
  };
}
