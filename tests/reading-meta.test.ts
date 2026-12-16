import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateReadingStats, formatUpdatedDate } from '../src/lib/reading-meta';

test('汉字、日语假名与拉丁数字词分别计数', () => {
  const stats = estimateReadingStats('漢字かなテスト hello 123\n', 'src/content/docs/notes/plain.md');

  // 汉字 2 + 假名 5（かなテスト）+ 拉丁词 1（hello）+ 数字词 1（123）
  assert.equal(stats.words, 9);
  assert.equal(stats.minutes, 1);
});

test('日语假名不被低估：600 个假名计入阅读时长', () => {
  const stats = estimateReadingStats(`${'あ'.repeat(600)}\n`, 'src/content/docs/notes/lyric.md');

  assert.equal(stats.words, 600);
  assert.equal(stats.minutes, 3);
});

test('LyricLine 的 Ruby 读音不重复计数', () => {
  const withoutRuby = estimateReadingStats(
    '<LyricLine original="青空(あおぞら)" translation="蓝天" />\n',
    'src/content/docs/notes/lyric.mdx',
  );

  // 只应计入 青空 + 蓝天 = 4 个汉字；读音 あおぞら 不能加进来。
  assert.equal(withoutRuby.words, 4);

  const withKana = estimateReadingStats('青空 あおぞら\n', 'src/content/docs/notes/lyric.md');
  assert.equal(withKana.words, 6);
});

test('空正文也给出至少 1 分钟', () => {
  assert.deepEqual(estimateReadingStats('', 'src/content/docs/notes/empty.md'), { words: 0, minutes: 1 });
});

test('formatUpdatedDate 固定东八区中文长日期', () => {
  assert.equal(formatUpdatedDate(new Date('2026-12-16T00:00:00Z')), '2026年12月16日');
  // 20:00Z 已跨到东八区的次日，构建机时区不应影响结果。
  assert.equal(formatUpdatedDate(new Date('2026-12-16T20:00:00Z')), '2026年12月17日');
});
