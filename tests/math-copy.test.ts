import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import type { Element, Root } from 'hast';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { element } from '../src/plugins/markup';
import rehypeProse from '../src/plugins/rehype-prose';

test('编译期只为独立公式输出空复制按钮，按 KaTeX 行盒预留屏外高度', async () => {
  const processor = await createMarkdownProcessor({
    syntaxHighlight: false,
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex, rehypeProse],
  });
  const { code } = await processor.render('行内 $a^2$\n\n$$\nx+1\n$$\n\n$$\n\\frac{1}{2}\n$$');
  const buttons = code.match(/<button [^>]+><\/button>/g) ?? [];
  assert.equal(buttons.length, 2);
  for (const button of buttons) {
    assert.match(button, /data-math-copy/);
    assert.match(button, /data-md3-ripple/);
    assert.match(button, /aria-label="复制公式 LaTeX"/);
  }
  const heights = [...code.matchAll(/contain-intrinsic-block-size:auto ([\d.]+)em/g)].map(([, size]) => Number(size));
  assert.equal(heights.length, 2);
  assert.ok(heights[0] > 1 && heights[1] > heights[0]);
  assert.equal(code.match(/encoding="application\/x-tex"/g)?.length, 3);
});

test('复用现有复制按钮，跳过错误、无源码、导图和显式禁用区', () => {
  function formula(source = true) {
    const annotation = element('annotation', { encoding: 'application/x-tex' }, ['x']);
    return element('span', { className: ['katex-display'] }, [
      element('span', { className: ['katex'] }, [
        element('span', { className: ['katex-mathml'] }, source ? [annotation] : []),
      ]),
    ]);
  }
  const enabled = formula();
  const error = formula();
  error.children.push(element('span', { className: ['katex-error'] }));
  const absent = formula(false);
  const mindmap = formula();
  const muted = formula();
  const mdxMuted = formula();
  const tree: Root = {
    type: 'root',
    children: [
      enabled, error, absent,
      element('section', { className: ['md3-mindmap'] }, [mindmap]),
      element('div', { dataNoMathCopy: '' }, [muted]),
      {
        type: 'mdxJsxFlowElement',
        name: 'aside',
        attributes: [{ type: 'mdxJsxAttribute', name: 'data-no-math-copy', value: null }],
        children: [mdxMuted],
      },
    ],
  };
  const count = (display: Element) => display.children.filter((part) => part.type === 'element' && part.tagName === 'button').length;
  rehypeProse()(tree);
  rehypeProse()(tree);
  assert.equal(count(enabled), 1);
  for (const item of [error, absent, mindmap, muted, mdxMuted]) assert.equal(count(item), 0);
});
