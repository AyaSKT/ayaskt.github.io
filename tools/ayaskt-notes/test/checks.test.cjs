'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { checkBlocks } = require('../src/checks.cjs');

test('开篇分隔线不吞正文，真正的 YAML 文件头仍需闭合', () => {
  assert.deepEqual(checkBlocks('---\n\n# 题目\n\n正文'), []);
  assert.deepEqual(checkBlocks('---\n\n# 题目\n\n:::tip').map(issue => issue.line), [5]);
  const yaml = '\uFEFF---\r\n# 文件头\r\ntitle: 例题\r\ndescription: |\r\n  :::示范';
  assert.deepEqual(checkBlocks(yaml), [{ line: 1, message: '缺少结束标记 ---。' }]);
  assert.deepEqual(checkBlocks(yaml + '\r\n---\r\n正文'), []);
});

test('识别无序和有序列表里的容器、嵌套解答和代码示例', () => {
  assert.deepEqual(checkBlocks([
    '- :::tip[注意]', '  文字', '  :::',
    '10. ::::stem[题目]', '    - :::solution', '      解答', '      :::', '    ::::',
    '- ```markdown', '  :::未注册', '  <LyricLine />', '  ```',
  ].join('\n')), []);
  assert.deepEqual(checkBlocks('1. :::note[注意]\n   文字'), [{ line: 1, message: 'note 容器缺少结束标记 :::。' }]);
});

test('HTML 注释和缩进代码内的标签不报错，退出注释后继续检查', () => {
  const sample = [
    '<!--', ':::tip', '<LyricLine />', '-->', '<!-- <SongCard /> -->',
    '    <MindMap />', '\t<Confetti />', '', '<SongCard />',
  ].join('\n');
  assert.deepEqual(checkBlocks(sample, false), [{ line: 9, message: 'SongCard 组件需要 .mdx 文件。' }]);
  assert.deepEqual(checkBlocks('<SongCard />', true), []);
});

test('行首的行内代码、同行公式和带元信息的数学围栏可以共存', () => {
  assert.deepEqual(checkBlocks([
    '```const a = 1;```', '$$x+y$$', '$$ eq', 'x+y', '$$',
    '~~~ `demo`', '<!--', ':::note', '~~~~', ':::tip', ':::',
  ].join('\n')), []);
  for (const [open, token] of [['```js', '```'], ['~~~', '~~~'], ['$$', '$$'], ['$$ eq', '$$']]) {
    assert.deepEqual(checkBlocks('# 标题\n' + open + '\n内容'), [{ line: 2, message: '缺少结束标记 ' + token + '。' }]);
  }
});

test('未知容器、错误嵌套、结束标记过短和孤立结束标记仍定位到原行', () => {
  const issues = checkBlocks(':::wrong\n:::tip\n:::\n:::\n::::details\n:::\n::::\n:::');
  assert.deepEqual(issues, [
    { line: 1, message: '站点没有注册容器 wrong。' },
    { line: 2, message: '嵌套时请给外层容器多加一个冒号。' },
    { line: 6, message: '结束标记的冒号数量不足。' },
    { line: 8, message: '这里的容器结束标记没有对应的开始标记。' },
  ]);
});
