import { Buffer } from 'node:buffer';
import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { block, element } from './markup';

export default function remarkMermaid() {
  return (tree: Root) => {
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'mermaid' || index === undefined || !parent) return;

      const source = Buffer.from(node.value, 'utf8').toString('base64');
      parent.children[index] = block('div', { className: ['md3-mermaid-card'] }, [], [
        element('div', { className: ['md3-mermaid-header'] }, [
          element('span', { className: ['md3-mermaid-badge'] }, ['Mermaid']),
          element('div', { className: ['md3-mermaid-actions'] }, [
            element('button', { type: 'button', className: ['md3-mermaid-btn', 'md3-state-layer'], dataMermaidCopy: '', dataMd3Ripple: '' }, ['复制源码']),
          ]),
        ]),
        element('div', { className: ['md3-mermaid-viewport'], dataMermaidSource: source }, [
          element('pre', { className: ['md3-mermaid-loading'] }, ['正在渲染图表...']),
        ]),
      ]);
    });
  };
}
