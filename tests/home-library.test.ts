import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  academicYearRange,
  courseSummary,
  formatDay,
  libraryStats,
  recentNotes,
  recentTimelineCards,
  semesterLabel,
  splitCourse,
  withNoteCover,
  type HomeLibraryDoc,
} from '../src/lib/home-library';
import { buildTimeline } from '../src/lib/timeline';

type DocInit = {
  id: string;
  href?: string;
  title?: string;
  category?: string;
  section?: string;
  courseId?: string;
  legacy?: boolean;
  stub?: boolean;
  draft?: boolean;
  updatedAt?: Date;
};

/** 首页只读文档切片的最小实现：默认落到 year4，字段按需覆盖。 */
function makeDoc(init: DocInit): HomeLibraryDoc {
  return {
    id: init.id,
    href: init.href ?? `/docs/${init.id.replace(/\.mdx?$/, '')}`,
    body: '## 讲义正文\n\n复变函数与留数定理。\n',
    filePath: `src/content/docs/${init.id}`,
    data: {
      title: init.title ?? init.id,
      section: init.section ?? 'year4',
      category: init.category ?? '移动通信 MC',
      description: '',
      courseId: init.courseId,
      legacy: init.legacy,
      stub: init.stub,
      draft: init.draft,
      updatedAt: init.updatedAt,
    },
  };
}

test('课程名按末尾代码拆分，保留 & 和数字，只去掉 _N 后缀', () => {
  assert.deepEqual(splitCourse('高阶数字通信 ADC'), { name: '高阶数字通信', code: 'ADC' });
  assert.deepEqual(splitCourse('通信原理与系统  CPS_N'), { name: '通信原理与系统', code: 'CPS' });
  assert.deepEqual(splitCourse('工程项目管理与财务 EPM&F'), { name: '工程项目管理与财务', code: 'EPM&F' });
  assert.deepEqual(splitCourse('实验 Lab2'), { name: '实验', code: 'Lab2' });
  assert.deepEqual(splitCourse('实验 1'), { name: '实验 1', code: '' });
  assert.deepEqual(splitCourse('未分类'), { name: '未分类', code: '' });
});

test('首页按东八区的学年推算起止年，日期缺失时保留默认范围', () => {
  const doc = (date: string) => makeDoc({ id: 'year4/mc/a.md', courseId: 'mc', updatedAt: new Date(date) });
  assert.equal(academicYearRange([doc('2025-08-31T16:00:00Z')]), '2022—2026');
  assert.equal(academicYearRange([doc('2026-04-01')]), '2022—2026');
  assert.equal(academicYearRange([doc('2026-12-14')]), '2023—2027');
  assert.equal(academicYearRange([makeDoc({ id: 'early/ms/a.md', courseId: 'ms', section: 'early', updatedAt: new Date('2024-05-01') })]), '2023—2027');
  assert.equal(academicYearRange([]), '2023—2027');
});

test('近期更新前四组链接到对应课程首页，最近三篇讲义各自保留原链接和顺序', () => {
  const docs = [1, 2, 5, 3, 4].map((day) => makeDoc({
    id: `year4/adc/${day}.md`, courseId: 'adc', updatedAt: new Date(Date.UTC(2026, 11, day, 18)),
  }));
  const entries = buildTimeline([
    ...docs,
    ...[9, 11, 10, 12].map((month) => makeDoc({
      id: `year4/mc/${month}.md`, courseId: 'mc', updatedAt: new Date(Date.UTC(2026, month - 1, 15)),
    })),
  ], {
    title: '', kicker: '', section: 'year4',
    groupOverrides: {
      'adc::2026-12': { course: '高阶数字通信 ADC', order: 1, noteIds: docs.map(({ id }) => id) },
      'mc::2026-12': { course: '移动通信 MC', order: 2 },
    },
  });
  const landings = new Map([['adc', '/docs/year4/advanced-communications'], ['mc', '/docs/year4/mc']]);
  const cards = recentTimelineCards(entries, landings);
  assert.deepEqual(cards.map(({ code, period }) => [code, period]), [
    ['ADC', '2026-12'], ['MC', '2026-12'], ['MC', '2026-11'], ['MC', '2026-10'],
  ]);
  const [lead] = cards;
  assert.deepEqual(cards.map(({ href }) => href), [
    '/docs/year4/advanced-communications', '/docs/year4/mc', '/docs/year4/mc', '/docs/year4/mc',
  ]);
  assert.equal(lead.items.length, 5);
  assert.deepEqual(lead.notes.map(({ href }) => href), [5, 4, 3].map(day => `/docs/year4/adc/${day}`));
  assert.equal(lead.notes[0].date, '2026-12-06');
  assert.deepEqual(entries[0].items.map(({ id }) => id), docs.map(({ id }) => id));
  assert.equal(recentTimelineCards(entries, new Map())[0].href, '/docs/year4/adc/5');
  assert.equal(recentTimelineCards([{ ...entries[0], items: [] }], new Map())[0].href, '/timeline');
  for (const count of [0, 1, 2, 3]) {
    assert.deepEqual(recentTimelineCards(entries.slice(0, count), landings), cards.slice(0, count));
  }
});

test('首页主卡跟随当月最新笔记切换，独立笔记链接到最新一篇，课程仍指向课程首页', () => {
  const docs = [
    makeDoc({ id: 'year4/mc/lecture-1.md', courseId: 'mc', updatedAt: new Date('2026-12-01') }),
    makeDoc({ id: 'notes/x.md', section: 'notes', category: '硬件', updatedAt: new Date('2026-12-02') }),
    makeDoc({ id: 'notes/y.md', section: 'notes', category: '硬件', updatedAt: new Date('2026-12-03') }),
    makeDoc({ id: 'notes/z.md', section: 'notes', category: '通信', updatedAt: new Date('2026-12-04') }),
  ];
  const cards = () => recentTimelineCards(buildTimeline(docs, {
    title: '', kicker: '', sections: ['year4', 'notes'], groupOrder: 'latest',
    groupOverrides: { 'mc::2026-12': { order: 1, noteIds: [docs[0].id] } },
  }), new Map([['mc', '/docs/year4/mc']]));
  assert.deepEqual(cards().map(({ href }) => href), ['/docs/notes/z', '/docs/notes/y', '/docs/year4/mc']);
  docs.push(makeDoc({ id: 'year4/mc/lecture-2.md', courseId: 'mc', updatedAt: new Date('2026-12-05') }));
  assert.equal(cards()[0].href, '/docs/year4/mc');
  assert.equal(cards()[0].notes[0].href, '/docs/year4/mc/lecture-2');
});

test('最近更新只收课程讲义：排除演示分区、legacy / stub、更新日志与落地页', () => {
  const notes = recentNotes([
    makeDoc({ id: 'year4/mc/lecture-1.md', courseId: 'mc', updatedAt: new Date('2026-12-01T00:00:00Z') }),
    makeDoc({ id: 'year4/adc/lecture-1.mdx', courseId: 'adc', updatedAt: new Date('2026-11-05T10:00:00Z') }),
    makeDoc({ id: 'year4/mc/legacy/old.md', courseId: 'mc', legacy: true, updatedAt: new Date('2026-12-02T00:00:00Z') }),
    makeDoc({ id: 'year4/mc/stub.md', courseId: 'mc', stub: true, updatedAt: new Date('2026-12-03T00:00:00Z') }),
    makeDoc({ id: 'misc/changelog.md', section: 'misc', courseId: 'changelog', updatedAt: new Date('2026-12-04T00:00:00Z') }),
    makeDoc({ id: 'year3/cps/index.md', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-12-05T00:00:00Z') }),
    makeDoc({ id: 'year3/cps/index.mdx', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-12-06T00:00:00Z') }),
    makeDoc({ id: 'notes/plain.md', section: 'notes', courseId: 'notes', updatedAt: new Date('2026-12-07T00:00:00Z') }),
    makeDoc({ id: 'guide/quickstart.md', section: 'guide', courseId: 'guide', updatedAt: new Date('2026-12-08T00:00:00Z') }),
    makeDoc({ id: 'syntax/math.md', section: 'syntax', courseId: 'syntax', updatedAt: new Date('2026-12-09T00:00:00Z') }),
    makeDoc({ id: 'getting-started.md', section: 'notes', updatedAt: new Date('2026-12-10T00:00:00Z') }),
    makeDoc({ id: 'year4/mc/no-date.md', courseId: 'mc' }),
  ]);

  assert.deepEqual(notes.map((note) => note.id), ['year4/mc/lecture-1.md', 'year4/adc/lecture-1.mdx']);
  // 日期固定东八区，且是 YYYY-MM-DD。
  assert.equal(notes[0]?.date, '2026-12-01');
  assert.equal(notes[1]?.date, '2026-11-05');
});

test('最近更新最多 10 条，按更新时间倒序', () => {
  const docs = Array.from({ length: 12 }, (_, index) => makeDoc({
    id: `year4/mc/lecture-${index + 1}.md`,
    courseId: 'mc',
    updatedAt: new Date(Date.UTC(2026, 0, index + 1)),
  }));

  const notes = recentNotes(docs);

  assert.equal(notes.length, 10);
  assert.equal(notes[0]?.id, 'year4/mc/lecture-12.md');
  assert.equal(notes[9]?.id, 'year4/mc/lecture-3.md');
  assert.equal(recentNotes(docs, 3).length, 3);
});

test('近期更新截取最新四篇后按 id 配图，保留独立图注、略去重复标题', () => {
  const docs = [2, 3, 5, 1, 4].map((day) => makeDoc({
    id: `year4/mc/${day}.md`,
    title: `第 ${day} 讲`,
    courseId: 'mc',
    updatedAt: new Date(Date.UTC(2026, 0, day)),
  }));
  const cover = { src: 'diagram.png', width: 640, height: 320, format: 'png' } as const;
  const covers = new Map([
    ['year4/mc/4.md', { cover, coverAlt: '第 4 讲' }],
    ['year4/mc/5.md', { cover, coverAlt: '切换阈值与信号强度曲线' }],
  ]);
  const cards = recentNotes(docs, 4).map((note) => withNoteCover(note, covers.get(note.id)));
  assert.deepEqual(cards.map(({ title }) => title), ['第 5 讲', '第 4 讲', '第 3 讲', '第 2 讲']);
  assert.equal(cards[0].cover, cover);
  assert.equal(cards[0].coverAlt, '切换阈值与信号强度曲线');
  assert.equal(cards[1].cover, cover);
  assert.equal(cards[1].coverAlt, '');
  assert.equal(cards[2].cover, undefined);
  for (const count of [0, 1, 2, 3]) {
    assert.equal(recentNotes(docs.slice(0, count), 4).length, count);
  }
});

test('讲义计数排除落地页、legacy 与 stub，缺 courseId 时按落地页链接前缀归位', () => {
  const docs = [
    makeDoc({ id: 'year3/cps/index.md', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-01-01T00:00:00Z') }),
    makeDoc({ id: 'year3/cps/part-1/a.md', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-03-04T00:00:00Z') }),
    makeDoc({ id: 'year3/cps/part-1/b.md', section: 'year3', courseId: 'cps' }),
    makeDoc({ id: 'year3/cps/legacy/c.md', section: 'year3', courseId: 'cps', legacy: true }),
    makeDoc({ id: 'year3/cps/stub.md', section: 'year3', courseId: 'cps', stub: true }),
    makeDoc({ id: 'year3/cps/part-1/index.mdx', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-04-01') }),
    makeDoc({ id: 'year3/cps/draft.md', section: 'year3', courseId: 'cps', draft: true }),
    makeDoc({ id: 'year3/dsp/dsp-chapter-2.md', section: 'year3', courseId: 'dsp' }),
    // 迁移早期文档没有 courseId：靠落地页链接前缀认领。
    makeDoc({ id: 'year3/cps/part-1/old.md', section: 'year3', href: '/docs/year3/cps/part-1/old' }),
    makeDoc({ id: 'year3/cps2/part-1/other.md', section: 'year3', href: '/docs/year3/cps2/part-1/other' }),
  ];

  const summary = courseSummary({ id: 'cps', landingId: 'year3/cps/index.md' }, docs, '/docs/year3/cps');

  assert.equal(summary.count, 3);
  assert.equal(summary.text, '3 篇讲义 · 更新 2026-03');
});

test('书架概览只累计正式课程讲义的字数，包含未标日期和按链接归位的讲义', () => {
  const stats = libraryStats([
    { id: 'mc', section: 'year4', landingId: 'year4/mc/index.md' },
    { id: 'golden-songs', section: 'misc', landingId: 'misc/golden-songs/index.md' },
  ], [
    makeDoc({ id: 'year4/mc/index.md', href: '/docs/year4/mc', courseId: 'mc' }),
    { ...makeDoc({ id: 'year4/mc/one.md', courseId: 'mc' }), body: '通信原理' },
    { ...makeDoc({ id: 'year4/mc/two.md' }), body: '信号 DSP' },
    makeDoc({ id: 'year4/mc/old.md', courseId: 'mc', legacy: true }),
    makeDoc({ id: 'year4/mc/stub.md', courseId: 'mc', stub: true }),
    makeDoc({ id: 'misc/golden-songs/song.mdx', courseId: 'golden-songs', section: 'misc' }),
  ]);
  assert.deepEqual(stats, { courses: 1, lectures: 2, words: 7 });
});

test('首页字数和最近更新复用同步好的阅读统计，不再读取讲义正文', () => {
  const doc = makeDoc({ id: 'year4/mc/one.md', courseId: 'mc', updatedAt: new Date('2026-12-01') });
  doc.data.readingStats = { words: 800, minutes: 3 };
  Object.defineProperty(doc, 'body', { get() { throw new Error('不应重复解析正文'); } });
  const stats = libraryStats([{ id: 'mc', section: 'year4', landingId: 'year4/mc/index.md' }], [doc]);
  assert.equal(stats.words, 800);
  assert.equal(recentNotes([doc])[0]?.minutes, 3);
});

test('金曲用「篇收录」，更新日志固定「版本记录」', () => {
  const songs = [
    makeDoc({ id: 'misc/golden-songs/index.md', section: 'misc', courseId: 'golden-songs' }),
    makeDoc({ id: 'misc/golden-songs/song.mdx', section: 'misc', courseId: 'golden-songs' }),
  ];
  assert.equal(courseSummary({ id: 'golden-songs', landingId: 'misc/golden-songs/index.md' }, songs).text, '1 篇收录');

  const changelog = [makeDoc({ id: 'misc/changelog.md', section: 'misc', courseId: 'changelog' })];
  assert.equal(courseSummary({ id: 'changelog', landingId: 'misc/changelog.md' }, changelog).text, '版本记录');
});

test('学期短标签映射到分区名', () => {
  assert.equal(semesterLabel({ section: 'year4' }), '第四学年');
  assert.equal(semesterLabel({ section: 'year3', semester: 'year3-fall' }), '第三学年 · 上');
  assert.equal(semesterLabel({ section: 'year3', semester: 'year3-spring' }), '第三学年 · 下');
  assert.equal(semesterLabel({ section: 'early', semester: 'year1-spring' }), '早期笔记 · 大一春');
  assert.equal(semesterLabel({ section: 'early', semester: 'year2-fall' }), '早期笔记 · 大二上');
  assert.equal(semesterLabel({ section: 'early', semester: 'year2-spring' }), '早期笔记 · 大二下');
  assert.equal(semesterLabel({ section: 'misc' }), '杂项');
});

test('formatDay 固定东八区，跨日不漂移', () => {
  assert.equal(formatDay(new Date('2026-12-16T00:00:00Z')), '2026-12-16');
  // 20:00Z 已跨到东八区的次日。
  assert.equal(formatDay(new Date('2026-12-16T20:00:00Z')), '2026-12-17');
});
