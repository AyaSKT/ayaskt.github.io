import assert from 'node:assert/strict';
import { test } from 'node:test';
import { navigationMotion, type MotionPage } from '../src/lib/navigation-motion';

const home: MotionPage = { rail: 0, courseOrder: -1, docOrder: -1 };
const lab = { ...home, rail: 6 };
const mc = { rail: 2, course: 'mc', section: 'year4', courseOrder: 0, docOrder: 0 };
const lecture = { ...mc, docOrder: 3 };
const adc = { ...mc, course: 'adc', courseOrder: 1 };
const misc = { ...mc, rail: 5, section: 'misc', course: 'golden-songs' };

test('课程内按课纲前后翻页，跨课程按书架顺序换课，左侧分组入口保持同一规则', () => {
  assert.deepEqual(navigationMotion(mc, lecture, 'content', false), { kind: 'lesson', reverse: false });
  assert.deepEqual(navigationMotion(lecture, mc, 'content', false), { kind: 'lesson', reverse: true });
  assert.deepEqual(navigationMotion(lecture, adc, 'rail', false), { kind: 'course', reverse: false });
  assert.deepEqual(navigationMotion(adc, lecture, 'content', true), { kind: 'course', reverse: true });
  assert.equal(navigationMotion(misc, { ...misc, docOrder: 1 }, 'content', false).kind, 'article');
});

test('同一目标从主导航、书架、搜索进入分别使用不同的动效，返回按相反方向播放', () => {
  assert.deepEqual(navigationMotion(home, lab, 'rail', false), { kind: 'rail', reverse: false });
  assert.deepEqual(navigationMotion(lab, home, 'rail', false), { kind: 'rail', reverse: true });
  assert.deepEqual(navigationMotion(home, mc, 'rail', false), { kind: 'rail', reverse: false });
  assert.deepEqual(navigationMotion(home, mc, 'content', false), { kind: 'detail', reverse: false });
  assert.deepEqual(navigationMotion(mc, home, 'content', true), { kind: 'detail', reverse: true });
  assert.equal(navigationMotion(home, mc, 'search', false).kind, 'search');
  assert.equal(navigationMotion(lecture, misc, 'rail', false).kind, 'rail');
});
