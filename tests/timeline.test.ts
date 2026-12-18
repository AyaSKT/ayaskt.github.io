import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildTimeline,
  groupTimelineByYear,
  monthPeriod,
  type TimelineConfig,
  type TimelineDocLike,
} from '../src/lib/timeline';

function doc(
  id: string,
  updatedAt: Date | undefined,
  data: Partial<TimelineDocLike['data']> = {},
): TimelineDocLike {
  return {
    id,
    href: `/docs/${id.replace(/\.mdx?$/i, '')}`,
    body: '',
    filePath: `./src/content/docs/${id}`,
    data: { title: id, section: 'notes', category: '数学基础', order: 1, updatedAt, ...data },
  };
}

const config: TimelineConfig = { title: '学习时间线', kicker: 'TIMELINE', section: 'notes' };

test('年份和月份倒序，同月按输入顺序保留阶段，按归档月份统计笔记', () => {
  const [first, second, spring, previous] = buildTimeline([
    doc('notes/a.md', new Date('2026-12-10')),
    doc('notes/b.md', new Date('2026-12-11')),
    doc('notes/c.md', new Date('2026-12-12'), { category: '通信', order: 2 }),
    doc('notes/d.md', new Date('2026-03-10')),
    doc('notes/e.md', new Date('2026-01-01')),
  ], { ...config, dateOverrides: { 'notes/e.md': '2025-12-31T12:00:00+08:00' } });
  const entries = Object.freeze([spring, second, previous, first]);
  assert.deepEqual(groupTimelineByYear(entries), [
    {
      year: 2026, noteCount: 4, entryCount: 3,
      months: [
        { period: '2026-12', month: 12, entries: [second, first] },
        { period: '2026-03', month: 3, entries: [spring] },
      ],
    },
    {
      year: 2025, noteCount: 1, entryCount: 1,
      months: [{ period: '2025-12', month: 12, entries: [previous] }],
    },
  ]);
  assert.deepEqual(groupTimelineByYear([]), []);
});

test('月份按东八区切分，不受构建机时区影响', () => {
  assert.equal(monthPeriod(new Date('2026-12-16T20:00:00Z')), '2026-12');
  assert.equal(monthPeriod(new Date('2026-01-01T00:00:00+08:00')), '2026-01');
  // 东八区的 1 月 1 日 00:30 在 UTC 还是 12 月 31 日。
  assert.equal(monthPeriod(new Date('2026-01-01T00:30:00+08:00')), '2026-01');
  assert.equal(monthPeriod(new Date('2025-12-31T16:30:00Z')), '2026-01');
});

test('非法日期、非法时区与非法输入都被拦下', () => {
  assert.throws(() => monthPeriod(new Date('not-a-date')), /合法的 Date/);
  assert.throws(() => monthPeriod('2026-12-16' as unknown as Date), /合法的 Date/);
  assert.throws(() => monthPeriod(new Date('2026-12-16T00:00:00Z'), 'Not/AZone'), RangeError);
});

test('按分类与月份聚合，组内按更新时间倒序', () => {
  const docs = [
    doc('notes/a.md', new Date('2026-12-01T00:00:00+08:00'), { title: '甲', order: 1 }),
    doc('notes/b.md', new Date('2026-12-10T00:00:00+08:00'), { title: '乙', order: 1 }),
    doc('notes/c.md', new Date('2026-11-10T00:00:00+08:00'), { title: '丙', order: 2 }),
    doc('notes/d.md', new Date('2026-12-05T00:00:00+08:00'), { title: '丁', category: '概率与统计', order: 3 }),
  ];

  const entries = buildTimeline(docs, config);
  assert.deepEqual(entries.map((entry) => `${entry.period}/${entry.category}`), [
    '2026-12/数学基础',
    '2026-12/概率与统计',
    '2026-11/数学基础',
  ]);
  assert.deepEqual(entries[0].items.map((item) => item.title), ['乙', '甲']);
  assert.equal(entries[0].label, '2026 年 12 月');
});

test('没有合法 updatedAt、目录落地页与别的分区都不进时间线', () => {
  const docs = [
    doc('notes/a.md', new Date('2026-12-01T00:00:00+08:00')),
    doc('notes/skip.md', undefined),
    doc('notes/index.md', new Date('2026-12-02T00:00:00+08:00')),
    doc('guide/b.md', new Date('2026-12-03T00:00:00+08:00'), { section: 'guide' }),
  ];

  const entries = buildTimeline(docs, config);
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].items.map((item) => item.id), ['notes/a.md']);
});

test('override 的 cover: null 显式取消，undefined 保留自动回退', () => {
  const docs = [
    doc('notes/lead.md', new Date('2026-12-10T00:00:00+08:00'), { title: '首篇' }),
    doc('notes/second.md', new Date('2026-12-09T00:00:00+08:00'), {
      title: '次篇',
      cover: 'https://example.com/auto.png',
      coverAlt: '自动封面',
    }),
  ];

  // 首篇没有封面，回退到组内第一篇带封面的笔记。
  const fallback = buildTimeline(docs, config);
  assert.equal(fallback[0].cover, 'https://example.com/auto.png');
  assert.equal(fallback[0].coverAlt, '自动封面');

  // 显式 null 取消，并且不再回退。
  const cancelled = buildTimeline(docs, {
    ...config,
    overrides: { 'notes/lead.md': { cover: null } },
  });
  assert.equal(cancelled[0].cover, undefined);

  // 显式封面优先于组内任何回退。
  const explicit = buildTimeline(docs, {
    ...config,
    overrides: { 'notes/lead.md': { cover: 'https://example.com/custom.png', coverAlt: '自定义' } },
  });
  assert.equal(explicit[0].cover, 'https://example.com/custom.png');
  assert.equal(explicit[0].coverAlt, '自定义');
});

test('override 可以改写节点显示名与备注', () => {
  const docs = [doc('notes/a.md', new Date('2026-12-01T00:00:00+08:00'), { category: '数学基础' })];

  const entries = buildTimeline(docs, {
    ...config,
    overrides: { 'notes/a.md': { title: '数学基础（复习线）', note: '本月只推进了一节。' } },
  });
  assert.equal(entries[0].course, '数学基础（复习线）');
  assert.equal(entries[0].category, '数学基础');
  assert.equal(entries[0].note, '本月只推进了一节。');
});

test('条目按周期倒序，同月按 order 与分类稳定排序', () => {
  const docs = [
    doc('notes/a.md', new Date('2026-10-01T00:00:00+08:00'), { category: '第二组', order: 2 }),
    doc('notes/b.md', new Date('2026-12-01T00:00:00+08:00'), { category: '第二组', order: 2 }),
    doc('notes/c.md', new Date('2026-12-02T00:00:00+08:00'), { category: '第一组', order: 1 }),
    doc('notes/d.md', new Date('2026-11-01T00:00:00+08:00'), { category: '第三组', order: 3 }),
  ];

  const entries = buildTimeline(docs, config);
  assert.deepEqual(entries.map((entry) => `${entry.period}/${entry.course}`), [
    '2026-12/第一组',
    '2026-12/第二组',
    '2026-11/第三组',
    '2026-10/第二组',
  ]);
  // order 取组内最小值。
  assert.deepEqual(entries.map((entry) => entry.order), [1, 2, 3, 2]);
});

test('groupOverrides 覆盖课程名、阶段标题、描述与 order', () => {
  const docs = [
    doc('notes/lecture-11.md', new Date('2023-11-20T00:00:00+08:00'), {
      title: '第十一讲',
      courseId: 'emft',
      order: 3,
    }),
    doc('notes/lecture-12.md', new Date('2023-11-10T00:00:00+08:00'), {
      title: '第十二讲',
      courseId: 'emft',
      order: 7,
    }),
  ];
  const overrides = { 'notes/lecture-11.md': { title: '文档级标题', note: '文档级备注' } };

  // 没有组级覆盖时：文档级覆盖生效，order 仍是组内最小值。
  const auto = buildTimeline(docs, { ...config, overrides });
  assert.equal(auto[0].course, '文档级标题');
  assert.equal(auto[0].note, '文档级备注');
  assert.equal(auto[0].order, 3);
  assert.equal(auto[0].title, undefined);

  const entries = buildTimeline(docs, {
    ...config,
    overrides,
    groupOverrides: {
      'emft::2023-11': {
        course: '电磁场与传输线',
        title: 'Lecture 11 - 15',
        description: '从麦克斯韦方程走到传输线方程的这几周。',
        order: 1,
      },
    },
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].course, '电磁场与传输线');
  assert.equal(entries[0].title, 'Lecture 11 - 15');
  // 阶段描述落到 note，优先于文档级备注。
  assert.equal(entries[0].note, '从麦克斯韦方程走到传输线方程的这几周。');
  assert.equal(entries[0].order, 1);
  assert.equal(entries[0].courseId, 'emft');
  // 组级覆盖不改分类本身。
  assert.equal(entries[0].category, '数学基础');
});

test('groupOverrides 的 cover: null 禁用讲义封面，没有首页配图时仍然留空', () => {
  const docs = [
    doc('notes/lead.md', new Date('2023-11-20T00:00:00+08:00'), { title: '首篇', courseId: 'emft' }),
    doc('notes/second.md', new Date('2023-11-10T00:00:00+08:00'), {
      title: '次篇',
      courseId: 'emft',
      cover: 'https://example.com/auto.png',
      coverAlt: '自动封面',
    }),
  ];

  // 首篇没有封面时，照旧回退到组内第一篇带封面的笔记。
  const fallback = buildTimeline(docs, config);
  assert.equal(fallback[0].cover, 'https://example.com/auto.png');
  assert.equal(fallback[0].coverAlt, '自动封面');

  // 组级覆盖只写了别的字段，回退链路整套保留。
  const partial = buildTimeline(docs, {
    ...config,
    groupOverrides: { 'emft::2023-11': { course: '电磁场与传输线' } },
  });
  assert.equal(partial[0].cover, 'https://example.com/auto.png');

  // 显式 null：这一段不要封面，也不再捡组内其他笔记的封面。
  const cancelled = buildTimeline(docs, {
    ...config,
    groupOverrides: { 'emft::2023-11': { cover: null } },
  });
  assert.equal(cancelled[0].cover, undefined);
  assert.equal(cancelled[0].coverAlt, undefined);

  // 显式封面优先，替代文本与 object-position 都取自组级覆盖。
  const explicit = buildTimeline(docs, {
    ...config,
    groupOverrides: {
      'emft::2023-11': {
        cover: 'https://example.com/stage.png',
        imageAlt: '阶段封面',
        imagePosition: 'center 30%',
      },
    },
  });
  assert.equal(explicit[0].cover, 'https://example.com/stage.png');
  assert.equal(explicit[0].coverAlt, '阶段封面');
  assert.equal(explicit[0].imagePosition, 'center 30%');
});

test('无封面阶段跨月使用课程首页配图和歌词，课程索引不参与分月或篇数统计', () => {
  const course = { section: 'year4', courseId: 'example' };
  const artwork = { cover: '/intro.jpg', coverAlt: '课程配图', note: '首页歌词', hideCover: false };
  const landing = doc('year4/example/index.mdx', new Date('2026-12-16'), { ...course, artwork });
  const notes = [
    doc('year4/example/a.md', new Date('2026-08-10'), { ...course, cover: '/a.jpg' }),
    doc('year4/example/b.md', new Date('2026-09-10'), { ...course, cover: '/b.jpg' }),
    doc('year4/example/c.md', new Date('2026-10-10'), course),
    doc('year4/example/d.md', new Date('2026-11-10'), course),
  ];
  const settings: TimelineConfig = {
    ...config, section: 'year4',
    groupOverrides: {
      'example::2026-08': { cover: '/manual.jpg', imageAlt: '指定封面' },
      'example::2026-09': { cover: null, title: '保留讲次' },
      'example::2026-11': { description: '指定题注' },
    },
  };
  const entries = buildTimeline([...notes, landing], settings);
  assert.deepEqual(entries.map(e => [e.period, e.cover, e.coverAlt, e.note]), [
    ['2026-11', '/intro.jpg', '课程配图', '指定题注'],
    ['2026-10', '/intro.jpg', '课程配图', '首页歌词'],
    ['2026-09', '/intro.jpg', '课程配图', '首页歌词'],
    ['2026-08', '/manual.jpg', '指定封面', undefined],
  ]);
  assert.equal(entries[2].title, '保留讲次');
  assert.deepEqual(entries.flatMap(e => e.items.map(item => item.id)), notes.map(n => n.id).reverse());
  assert.deepEqual(buildTimeline([landing, ...notes], settings), entries);
});

test('整课 hideCover 可以用首页题记替代讲义图，普通课程、章节首页和草稿不干扰选择', () => {
  const course = { section: 'year4', courseId: 'test' };
  const settings = { ...config, section: 'year4' } as const;
  const artwork = { cover: '/intro.jpg', coverAlt: '课程配图', note: '首页歌词', hideCover: true };
  const landing = doc('year4/test/index.mdx', undefined, { ...course, artwork });
  const lecture = doc('year4/test/one.md', new Date('2026-09-10'), { ...course, cover: '/lecture.jpg' });
  const [hidden] = buildTimeline([lecture, landing], settings);
  assert.equal(hidden.cover, artwork.cover);
  assert.equal(hidden.note, artwork.note);
  for (const other of [
    doc(landing.id, undefined, { ...course, artwork: { ...artwork, hideCover: false } }),
    doc(landing.id, undefined, { ...landing.data, draft: true }),
    doc('year4/test/part/index.mdx', undefined, landing.data),
    doc('year4/other/index.mdx', undefined, { ...landing.data, courseId: 'other' }),
  ]) {
    const [normal] = buildTimeline([lecture, other], settings);
    assert.equal(normal.cover, lecture.data.cover);
    assert.equal(normal.note, undefined);
  }
});

test('groupOverrides.noteIds 显式排序，未列举的笔记按 course-order 追加', () => {
  const docs = [
    doc('notes/a.md', new Date('2023-11-03T00:00:00+08:00'), {
      title: '第三讲',
      courseId: 'emft',
      order: 3,
    }),
    doc('notes/b.md', new Date('2023-11-02T00:00:00+08:00'), {
      title: '第十讲',
      courseId: 'emft',
      order: 10,
    }),
    doc('notes/c.md', new Date('2023-11-01T00:00:00+08:00'), {
      title: '第二讲',
      courseId: 'emft',
      order: 2,
    }),
  ];

  // 默认仍是更新时间倒序。
  const byUpdated = buildTimeline(docs, config);
  assert.deepEqual(byUpdated[0].items.map((item) => item.id), [
    'notes/a.md',
    'notes/b.md',
    'notes/c.md',
  ]);

  // course-order 按 order 升序，`第十讲` 不会因为字符串顺序插到 `第二讲` 前面。
  const byCourse = buildTimeline(docs, { ...config, noteOrder: 'course-order' });
  assert.deepEqual(byCourse[0].items.map((item) => item.id), [
    'notes/c.md',
    'notes/a.md',
    'notes/b.md',
  ]);

  // noteIds 列举到的按列举下标排在前，没列举的按 course-order 追加。
  const entries = buildTimeline(docs, {
    ...config,
    noteOrder: 'course-order',
    groupOverrides: { 'emft::2023-11': { noteIds: ['notes/b.md', 'notes/a.md'] } },
  });
  assert.deepEqual(entries[0].items.map((item) => item.id), [
    'notes/b.md',
    'notes/a.md',
    'notes/c.md',
  ]);
});

test('dateOverrides 把文档切到历史月份，笔记更新时间仍是真实值', () => {
  const updatedAt = new Date('2026-12-01T00:00:00+08:00');
  const docs = [doc('notes/a.md', updatedAt, { title: '甲' })];

  const entries = buildTimeline(docs, {
    ...config,
    dateOverrides: { 'notes/a.md': '2023-11-20T00:00:00+08:00' },
    dateAccents: { '2023-11': '#b3261e' },
  });

  assert.equal(entries.length, 1);
  assert.equal(entries[0].period, '2023-11');
  assert.equal(entries[0].label, '2023 年 11 月');
  // 节点换了月份，笔记展示的更新时间不许被覆盖。
  assert.equal(entries[0].items[0].updatedAt.getTime(), updatedAt.getTime());
  assert.equal(entries[0].accent, '#b3261e');

  // 解析不了的覆盖值退回真实更新时间，不抛错。
  const invalid = buildTimeline(docs, {
    ...config,
    dateOverrides: { 'notes/a.md': 'not-a-date' },
  });
  assert.equal(invalid[0].period, '2026-12');
});

test('过滤旧资料、草稿、占位页和指定文档，不影响同一课程的新笔记', () => {
  const docs = [
    doc('notes/live.md', new Date('2023-11-20T00:00:00+08:00'), { title: '保留' }),
    doc('notes/old.md', new Date('2023-11-10T00:00:00+08:00'), { title: '旧材料', legacy: true }),
    doc('notes/stub.md', new Date('2023-11-05T00:00:00+08:00'), { title: '占位稿', stub: true }),
    doc('notes/draft.md', new Date('2023-11-21'), { draft: true }),
    doc('early/ms/b4p1.md', new Date('2023-11-19'), { section: 'early', courseId: 'ms' }),
    doc('early/ms/extra.md', new Date('2023-11-15'), { section: 'early', courseId: 'ms' }),
    doc('early/ms/lab/index.mdx', new Date('2023-11-16'), { section: 'early', courseId: 'ms' }),
    doc('notes/dropped.md', new Date('2023-11-01T00:00:00+08:00'), {
      title: '被排除',
      courseId: 'retired-course',
    }),
  ];

  const entries = buildTimeline(docs, {
    ...config, sections: ['early', 'notes'], groupOrder: 'latest',
    excludedCourseIds: ['retired-course'], excludedDocIds: ['early/ms/b4p1.md'],
  });
  assert.deepEqual(entries.map((entry) => entry.items.map((item) => item.id)), [
    ['notes/live.md'], ['early/ms/extra.md'],
  ]);
});

test('新笔记按月份与更新时间更新阶段顺序，同名的个人分类与课程独立归档', () => {
  const course = { section: 'year4', courseId: 'cc', category: '纠错编码 CC' };
  const initial = [
    doc('year4/mc/lecture-1.md', new Date('2026-12-02'), { section: 'year4', courseId: 'mc' }),
    doc('year4/cc/lecture-1.md', new Date('2026-12-03'), course),
    doc('year4/cc/lecture-2.md', new Date('2026-12-01'), course),
  ];
  const settings: TimelineConfig = {
    ...config,
    sections: ['year4', 'notes'],
    groupOrder: 'latest',
    groupOverrides: {
      'mc::2026-12': { noteIds: [initial[0].id], order: 1 },
      'cc::2026-12': {
        title: 'Lecture 1 - 2', description: '既有题注', cover: '/cover.jpg', order: 2,
        noteIds: [initial[1].id, initial[2].id],
      },
    },
  };
  const old = buildTimeline(initial, settings);
  assert.deepEqual(old.map(({ courseId }) => courseId), ['mc', 'cc']);
  assert.equal(old[1].title, 'Lecture 1 - 2');
  const withoutSecond = buildTimeline(initial.slice(0, 2), settings);
  assert.equal(withoutSecond[1].title, undefined);

  const added = [
    doc('year4/cc/lecture-3.md', new Date('2026-12-04'), course),
    doc('notes/another.md', new Date('2026-12-05'), { category: 'cc' }),
    doc('notes/january.md', new Date('2026-12-31T17:00:00Z'), { category: '数学' }),
  ];
  const entries = buildTimeline([...initial, ...added], settings);
  assert.deepEqual(entries.map(({ period, courseId, category }) => [period, courseId ?? category]), [
    ['2027-01', '数学'], ['2026-12', 'cc'], ['2026-12', 'cc'], ['2026-12', 'mc'],
  ]);
  assert.equal(entries[1].courseId, undefined);
  assert.equal(entries[1].cover, undefined);
  assert.equal(entries[2].courseId, 'cc');
  assert.equal(entries[2].cover, '/cover.jpg');
  assert.equal(entries[2].note, '既有题注');
  assert.equal(entries[2].title, undefined);
  assert.deepEqual(entries[2].items.map(({ id }) => id), [initial[1].id, initial[2].id, added[0].id]);
  assert.deepEqual(buildTimeline([...initial, ...added].reverse(), settings), entries);
});
