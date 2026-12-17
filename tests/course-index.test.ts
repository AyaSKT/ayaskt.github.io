import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getDocPreview,
  resolveCourseGroups,
  type CourseDocLike,
} from '../src/lib/course-index';

/** 测试样本只需要 CourseDocLike 的字段，不构造完整的 content collection 条目。 */
function doc(
  id: string,
  data: Partial<CourseDocLike['data']> = {},
  extra: Partial<CourseDocLike> = {},
): CourseDocLike {
  return {
    id,
    href: `/docs/${id.replace(/\.mdx?$/i, '')}`,
    body: '',
    filePath: `./src/content/docs/${id}`,
    data: { title: id, section: 'notes', category: '数学基础', order: 100, ...data },
    ...extra,
  };
}

test('自动聚合按 order、自然标题与 id 排序', () => {
  const docs = [
    doc('notes/b.md', { title: '第 10 讲', order: 1 }),
    doc('notes/a.md', { title: '第 2 讲', order: 1 }),
    doc('notes/c.md', { title: '先修', order: 0 }),
    doc('notes/d.md', { title: '同序同题', order: 2 }),
    doc('notes/e.md', { title: '同序同题', order: 2 }),
  ];

  const [group] = resolveCourseGroups(docs, { section: 'notes' });
  assert.equal(group.title, '数学基础');
  assert.deepEqual(
    group.items.map((item) => item.id),
    ['notes/c.md', 'notes/a.md', 'notes/b.md', 'notes/d.md', 'notes/e.md'],
  );
  // 编号跟着最终顺序走，补零交给组件。
  assert.deepEqual(group.items.map((item) => item.number), [1, 2, 3, 4, 5]);
});

test('排除当前页、目录落地页与 excludeIds', () => {
  const docs = [
    doc('notes/index.md', { title: '笔记索引', order: 0 }),
    doc('notes/sub/index.mdx', { title: '子目录索引', order: 1 }),
    doc('notes/current.md', { title: '当前页', order: 2 }, { href: '/docs/notes/current' }),
    doc('notes/hidden.md', { title: '被排除', order: 3 }),
    doc('notes/kept.md', { title: '保留', order: 4 }),
  ];

  const [group] = resolveCourseGroups(
    docs,
    { section: 'notes', excludeIds: ['notes/hidden.md'] },
    '/docs/notes/current',
  );
  assert.deepEqual(group.items.map((item) => item.id), ['notes/kept.md']);
});

test('按 category 收窄时只产出一组，组名就是分类名', () => {
  const docs = [
    doc('notes/la.md', { title: '线性代数', category: '数学基础', order: 1 }),
    doc('notes/prob.md', { title: '概率论', category: '概率与统计', order: 2 }),
    doc('notes/calc.md', { title: '微积分', category: '数学基础', order: 3 }),
  ];

  const groups = resolveCourseGroups(docs, { section: 'notes', category: '数学基础' });
  assert.equal(groups.length, 1);
  assert.equal(groups[0].title, '数学基础');
  assert.deepEqual(groups[0].items.map((item) => item.title), ['线性代数', '微积分']);
});

test('其他分区的文档不会混进自动聚合', () => {
  const docs = [
    doc('notes/a.md', { title: '笔记' }),
    doc('guide/b.md', { title: '指南', section: 'guide', category: '入门' }),
  ];

  const groups = resolveCourseGroups(docs, {});
  assert.deepEqual(groups.flatMap((group) => group.items.map((item) => item.id)), ['notes/a.md']);

  const guide = resolveCourseGroups(docs, { section: 'guide' });
  assert.equal(guide[0].title, '入门');
});

test('显式 groups 缺 id 时抛出含分组名、课程名与 id 的错误', () => {
  const docs = [doc('notes/linear-algebra.md', { title: '线性代数笔记' })];

  assert.throws(
    () => resolveCourseGroups(docs, {
      groups: [{ title: '数学基础', items: [{ id: 'notes/missing.md', title: '线性代数笔记' }] }],
    }),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.match(error.message, /数学基础/);
      assert.match(error.message, /线性代数笔记/);
      assert.match(error.message, /notes\/missing\.md/);
      return true;
    },
  );
});

test('显式 groups 保持书写顺序，并让 cover / hideCover 生效', () => {
  const docs = [
    doc('notes/a.md', { title: '甲', cover: 'https://example.com/a.png' }),
    doc('notes/b.md', { title: '乙', cover: 'https://example.com/b.png' }),
  ];

  const groups = resolveCourseGroups(docs, {
    groups: [{
      title: '路径',
      description: '先甲后乙',
      items: [{ id: 'notes/b.md', note: '自定义摘要', subtitle: 'Reading Path' }, { id: 'notes/a.md', hideCover: true }],
    }],
  });

  assert.equal(groups[0].description, '先甲后乙');
  assert.deepEqual(groups[0].items.map((item) => item.id), ['notes/b.md', 'notes/a.md']);
  assert.equal(groups[0].items[0].preview, '自定义摘要');
  assert.equal(groups[0].items[0].subtitle, 'Reading Path');
  assert.equal(groups[0].items[1].subtitle, undefined);
  assert.equal(groups[0].items[0].cover, 'https://example.com/b.png');
  assert.equal(groups[0].items[1].cover, undefined, 'hideCover 应当清掉单项封面');
});

test('两种索引默认隐藏文档 description，显式开启才生成摘要', () => {
  const docs = [doc('notes/a.md', { description: '一段描述' })];
  const groups = [{ title: '路径', items: [{ id: 'notes/a.md' }] }];
  for (const props of [{ section: 'notes' as const }, { groups }]) {
    assert.equal(resolveCourseGroups(docs, props)[0].items[0].preview, undefined);
    assert.equal(resolveCourseGroups(docs, { ...props, showPreview: true })[0].items[0].preview, '一段描述');
  }
});

test('showPreview=false 在两种模式下都关掉摘要', () => {
  const docs = [doc('notes/a.md', { title: '甲', description: '一段描述' })];

  const auto = resolveCourseGroups(docs, { section: 'notes', showPreview: false });
  assert.equal(auto[0].items[0].preview, undefined);

  const explicit = resolveCourseGroups(docs, {
    showPreview: false,
    groups: [{ title: '路径', items: [{ id: 'notes/a.md', note: '也不该出现' }] }],
  });
  assert.equal(explicit[0].items[0].preview, undefined);
});

test('摘要优先 description，回退正文纯文本', () => {
  const withDescription = doc('notes/a.md', { title: '甲', description: '  一句话描述  ' });
  assert.equal(getDocPreview(withDescription), '一句话描述');

  const withBody = doc('notes/b.md', { title: '乙', description: undefined }, {
    body: '## 小节\n\n正文里的第一段，用来生成摘要。\n',
  });
  const preview = getDocPreview(withBody);
  assert.ok(preview.includes('正文里的第一段'), `正文摘要不对：${preview}`);
  assert.ok(!preview.includes('##'), 'Markdown 标记没有清掉');
});

test('摘要按码点截断，不劈开代理对', () => {
  assert.equal(getDocPreview(doc('notes/a.md', { description: '一二三四五六七' }), 3), '一二三…');
  assert.equal(getDocPreview(doc('notes/a.md', { description: '😀😀😀😀' }), 2), '😀😀…');
  assert.equal(getDocPreview(doc('notes/a.md', { description: '短' }), 10), '短');
  assert.equal(getDocPreview(doc('notes/a.md', { description: '任意' }), 0), '');
});
