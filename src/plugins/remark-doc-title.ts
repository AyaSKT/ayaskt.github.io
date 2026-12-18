import type { Root } from 'mdast';
import type { VFile } from 'vfile';
import { visit } from 'unist-util-visit';

/** 页头与正文共享同一条规则。显式 title 与首章不同时，保留该章节及其锚点。 */
export function takeDocTitle(tree: Root, explicit?: unknown): string | undefined {
  const first = tree.children[0];
  if (first?.type !== 'heading' || first.depth !== 1) return;
  let title = '';
  visit(first, node => {
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'inlineMath') title += node.value;
    if (node.type === 'image') title += node.alt ?? '';
  });
  title = title.trim();
  if (!title || (typeof explicit === 'string' && explicit.trim() && explicit.trim() !== title)) return;
  tree.children.shift();
  return title;
}

export default function remarkDocTitle() {
  return (tree: Root, file: VFile) => {
    takeDocTitle(tree, file.data.astro?.frontmatter?.title);
    visit(tree, 'heading', (node) => {
      if (node.depth === 1) node.depth = 2;
    });
  };
}
