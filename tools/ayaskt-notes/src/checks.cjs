'use strict';

const { catalog } = require('./catalog.cjs');
const containers = new Set(catalog.map(item => item.example.match(/^:{3,}\s*([\w-]+)/)?.[1]).filter(Boolean));
const components = new Set(catalog.filter(item => item.mdxOnly).map(item => item.example.match(/^<(\w+)/)?.[1]));

// 开篇的 --- 也可能是分隔线。只有后面出现 YAML 字段时才检查文件头是否闭合。
function startsYaml(lines) {
  if (!/^\uFEFF?---\s*$/.test(lines[0])) return false;
  const first = lines.find((line, i) => i > 0 && !/^\s*(?:#|$)/.test(line));
  return first && /^\s*(?:[\w-]+|"[^"]+"|'[^']+')\s*:/.test(first);
}

// 未打开预览时也检查未闭合的块，忽略围栏内的语法示例。
function checkBlocks(source, mdx) {
  const lines = source.split(/\r?\n/);
  const issues = [];
  const stack = [];
  let fence = startsYaml(lines) ? { token: '---', line: 1 } : undefined;
  let comment = false;
  function warn(line, message) { issues.push({ line, message }); }
  for (let i = fence ? 1 : 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = i + 1;
    if (fence) {
      const end = raw.trim();
      if (end.length >= fence.token.length && end.split(fence.token[0]).join('') === '') fence = undefined;
      continue;
    }
    // 列表首行可直接开始容器或围栏，后续行只保留列表内容的缩进。
    const indent = stack.at(-1)?.indent ?? '';
    const content = raw.startsWith(indent) ? raw.slice(indent.length) : raw;
    const text = content.replace(/^ {0,3}(?:[-*+]|\d{1,9}[.)])[ \t]+/, '');
    if (comment || /^ {0,3}<!--/.test(text)) {
      comment = !text.includes('-->');
      continue;
    }
    // 反引号和数学围栏都允许元信息，但元信息中不能包含同一种标记。
    const block = text.match(/^ {0,3}(`{3,}|~{3,}|[$]{2,})(.*)$/);
    if (block && (block[1][0] === '~' || !block[2].includes(block[1][0]))) {
      fence = { token: block[1], line };
      continue;
    }
    const tag = text.match(/^ {0,3}<([A-Z]\w*)\b/);
    if (!mdx && tag && components.has(tag[1])) warn(line, tag[1] + ' 组件需要 .mdx 文件。');
    const start = text.match(/^ {0,3}(:{3,})\s*([a-zA-Z][\w-]*)/);
    if (start) {
      const [, token, name] = start;
      if (!containers.has(name)) warn(line, '站点没有注册容器 ' + name + '。');
      if (stack.length && token.length >= stack.at(-1).token.length) warn(line, '嵌套时请给外层容器多加一个冒号。');
      stack.push({ token, name, line, indent: ' '.repeat(raw.length - text.length) });
    } else if (/^ {0,3}:{3,}\s*$/.test(text)) {
      if (!stack.length) warn(line, '这里的容器结束标记没有对应的开始标记。');
      else if (stack.at(-1).token.length > text.trim().length) warn(line, '结束标记的冒号数量不足。');
      else stack.pop();
    }
  }
  if (fence) warn(fence.line, '缺少结束标记 ' + fence.token + '。');
  for (const { line, name, token } of stack) warn(line, name + ' 容器缺少结束标记 ' + token + '。');
  return issues;
}

module.exports = { checkBlocks };
