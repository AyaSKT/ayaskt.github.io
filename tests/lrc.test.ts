import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  findActiveLyric,
  mergeTimedLyrics,
  parseTimedLyrics,
  type LyricEntry,
} from '../src/components/music/lrc';

/** 单个 LRC 文件：标签行必须跳过，时间戳要换算成秒。 */
const SAMPLE = `[ti:夜行]
[ar:测试歌手]
[al:测试专辑]
[00:01.00]第一行
[00:03.50]第二行
[00:06]第三行`;

/** 只比较时间与正文，避免 translation 缺省键影响深比较。 */
function pairs(entries: readonly LyricEntry[]): [number, string][] {
  return entries.map((entry) => [entry.time, entry.text]);
}

const TIMED = parseTimedLyrics('[00:00.00]第 0 行\n[00:02.00]第 2 行\n[00:04.00]第 4 行');

test('parseTimedLyrics 跳过标签行，时间戳按秒解析', () => {
  assert.deepEqual(pairs(parseTimedLyrics(SAMPLE)), [
    [1, '第一行'],
    [3.5, '第二行'],
    [6, '第三行'],
  ]);
});

test('parseTimedLyrics 对空输入与无时间戳文本返回空数组', () => {
  for (const raw of ['', '\n\n', '   ', '[ti:只有标签]', '没有时间戳的正文']) {
    assert.deepEqual(parseTimedLyrics(raw), [], `应当解析为空：${JSON.stringify(raw)}`);
  }
});

test('parseTimedLyrics 去掉行尾空白，空文本行不产出条目', () => {
  const entries = parseTimedLyrics('[00:01.00]  有空白  \n[00:02.00]   \n[00:03.00]正常');
  assert.deepEqual(pairs(entries), [
    [1, '有空白'],
    [3, '正常'],
  ]);
});

test('parseTimedLyrics 展开单行多时间戳并按时间排序', () => {
  const entries = parseTimedLyrics('[00:04.00]副歌\n[00:02.00][00:06.00]重复句');
  assert.deepEqual(pairs(entries), [
    [2, '重复句'],
    [4, '副歌'],
    [6, '重复句'],
  ]);
});

test('mergeTimedLyrics 按时间配对译文，无译文行保持原样', () => {
  const original = parseTimedLyrics('[00:01.00]Hello\n[00:03.00]World');
  const translated = parseTimedLyrics('[00:01.00]你好\n[00:09.00]多出来的译文');

  const merged = mergeTimedLyrics(original, translated);

  assert.deepEqual(
    merged.map((entry) => [entry.time, entry.text, entry.translation]),
    [
      [1, 'Hello', '你好'],
      [3, 'World', undefined],
    ],
  );
  // 纯函数约定：入参不被就地改写，行数永远跟随原文
  assert.equal(original[0]?.translation, undefined);
  assert.equal(original.length, 2);
  assert.equal(merged.length, original.length);
});

test('mergeTimedLyrics 缺译文时退化为原词', () => {
  const original = parseTimedLyrics('[00:01.00]Hello');
  assert.deepEqual(pairs(mergeTimedLyrics(original, [])), [[1, 'Hello']]);
});

test('findActiveLyric 空数组与首行之前都无命中', () => {
  const sample = parseTimedLyrics(SAMPLE);
  assert.equal(findActiveLyric([], 5), -1);
  assert.equal(findActiveLyric(sample, -1), -1);
  assert.equal(findActiveLyric(sample, 0.99), -1, '还没唱到第一行时不高亮');
});

test('findActiveLyric 命中首行、行间取前一行、末尾取最后一行', () => {
  assert.equal(findActiveLyric(TIMED, 0), 0, '正好等于首行时间应命中首行');
  assert.equal(findActiveLyric(TIMED, 2), 1);
  assert.equal(findActiveLyric(TIMED, 3.99), 1, '行间保持前一行');
  assert.equal(findActiveLyric(TIMED, 4), 2);
  assert.equal(findActiveLyric(TIMED, 999), 2, '越过末尾停在最后一行');
});
