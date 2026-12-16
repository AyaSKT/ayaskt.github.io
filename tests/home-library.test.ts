import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  courseSummary,
  formatDay,
  recentNotes,
  semesterLabel,
  type HomeLibraryDoc,
} from '../src/lib/home-library';

type DocInit = {
  id: string;
  href?: string;
  title?: string;
  category?: string;
  section?: string;
  courseId?: string;
  legacy?: boolean;
  stub?: boolean;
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
      updatedAt: init.updatedAt,
    },
  };
}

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

test('讲义计数排除落地页、legacy 与 stub，缺 courseId 时按落地页链接前缀归位', () => {
  const docs = [
    makeDoc({ id: 'year3/cps/index.md', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-01-01T00:00:00Z') }),
    makeDoc({ id: 'year3/cps/part-1/a.md', section: 'year3', courseId: 'cps', updatedAt: new Date('2026-03-04T00:00:00Z') }),
    makeDoc({ id: 'year3/cps/part-1/b.md', section: 'year3', courseId: 'cps' }),
    makeDoc({ id: 'year3/cps/legacy/c.md', section: 'year3', courseId: 'cps', legacy: true }),
    makeDoc({ id: 'year3/cps/stub.md', section: 'year3', courseId: 'cps', stub: true }),
    makeDoc({ id: 'year3/dsp/dsp-chapter-2.md', section: 'year3', courseId: 'dsp' }),
    // 迁移早期文档没有 courseId：靠落地页链接前缀认领。
    makeDoc({ id: 'year3/cps/part-1/old.md', section: 'year3', href: '/docs/year3/cps/part-1/old' }),
    makeDoc({ id: 'year3/cps2/part-1/other.md', section: 'year3', href: '/docs/year3/cps2/part-1/other' }),
  ];

  const summary = courseSummary({ id: 'cps', landingId: 'year3/cps/index.md' }, docs, '/docs/year3/cps');

  assert.equal(summary.count, 3);
  assert.equal(summary.text, '3 篇讲义 · 更新 2026-03');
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
