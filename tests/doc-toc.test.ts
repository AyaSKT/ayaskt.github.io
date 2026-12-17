import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDocToc } from '../src/lib/doc-toc';

const headings = [1, 2, 3, 4, 5, 6].map((depth) => ({
  depth, slug: `h${depth}`, text: `标题 ${depth}`,
}));

test('本页目录沿用 gp-blogs 的课程层级，MS 保留原 EP 子目录的深度', () => {
  for (const courseId of [undefined, 'adc', 'dsp']) {
    assert.deepEqual(buildDocToc(headings, { courseId }).map((item) => item.slug), ['h2']);
  }
  for (const courseId of ['it', 'epmf', 'ccd']) {
    assert.deepEqual(buildDocToc(headings, { courseId }).map((item) => item.slug), ['h2', 'h3']);
  }
  for (const courseId of ['ep', 'cad', 'ms']) {
    assert.deepEqual(buildDocToc(headings, { courseId }).map((item) => item.level), [0, 1, 2, 3, 4]);
  }
});

test('单页上限可收窄或放宽课程默认值，支持按 slug 和标题排除', () => {
  assert.deepEqual(buildDocToc(headings, { courseId: 'ep', maxDepth: 1 }), []);
  assert.deepEqual(buildDocToc(headings, { courseId: 'adc', maxDepth: 5, exclude: [' h3 ', '标题   4', ''] }), [
    { level: 0, slug: 'h2', text: '标题 2' },
    { level: 1, slug: 'h5', text: '标题 5' },
  ]);
});

test('跳级、回到上级及排除新章节时，缩进只计算当前可见的父标题', () => {
  const outline = [3, 2, 4, 6, 4, 3, 2, 3].map((depth, index) => ({
    depth, slug: String(index), text: `标题 ${index}`,
  }));
  const items = buildDocToc(outline, { maxDepth: 6, exclude: ['6'] });
  assert.deepEqual(items.map((item) => item.level), [0, 0, 1, 2, 1, 1, 0]);
});
