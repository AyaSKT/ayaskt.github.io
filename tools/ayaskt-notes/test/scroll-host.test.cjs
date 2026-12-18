'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createPreview } = require('../src/preview.cjs');

// 模拟真实分栏：预览聚焦时源码编辑器可见，但不是 activeTextEditor。
async function setup(t, mode = 'preview', saved = new Map()) {
  const root = path.resolve(__dirname, '../../..');
  const messages = [];
  const reveals = [];
  const rendered = Promise.withResolvers();
  let receive, visibleChanged, closed;
  const disposable = { dispose() {} };
  class Range {
    constructor(line, character, endLine, endCharacter) {
      this.start = { line, character };
      this.end = { line: endLine, character: endCharacter };
    }
  }
  const editor = {
    document: {
      fileName: path.join(root, 'src/content/docs/notes/test.md'), lineCount: 100,
      lineAt: () => ({ text: '文'.repeat(100) }), getText: () => '正文',
    },
    visibleRanges: [new Range(10, 0, 24, 0)],
    selection: { isEmpty: false, start: { line: 3 }, active: { line: 4 } },
    revealRange(range, type) { reveals.push({ range, type }); },
  };
  const panel = {
    visible: true,
    onDidDispose(fn) { closed = fn; }, dispose() { closed(); },
    onDidChangeViewState() {},
    webview: {
      asWebviewUri: uri => uri,
      onDidReceiveMessage(fn) { receive = fn; },
      async postMessage(msg) {
        messages.push(msg);
        if (msg.type === 'render') rendered.resolve(msg);
        return true;
      },
    },
  };
  const window = {
    visibleTextEditors: [editor],
    createWebviewPanel: () => panel,
    onDidChangeTextEditorSelection: () => disposable,
    onDidChangeTextEditorVisibleRanges(fn) { visibleChanged = fn; return disposable; },
    showTextDocument: () => assert.fail('同步滚动不能把焦点切回源码'),
  };
  const preview = createPreview({
    vscode: { window, Range, TextEditorRevealType: { AtTop: 3 }, ViewColumn: { Beside: -2 },
      Uri: { file: file => file, joinPath: path.join } },
    media: 'media', safe: fn => fn, request: async () => ({ code: '<p>正文</p>', issues: [] }),
    report() {}, rootFor: () => root, config: () => ({ get: () => 0 }),
    workspaceState: { get: (key, fallback) => saved.get(key) ?? fallback, async update(key, value) { saved.set(key, value); } },
  });
  t.after(() => preview.dispose());
  preview.show(root, editor, mode, mode === 'sample' ? { id: 'demo', label: '示例', example: '正文' } : undefined);
  await receive({ type: 'ready' });
  const render = await rendered.promise;
  assert.equal(render.error, undefined);
  function scroll(line, character = 0) {
    editor.visibleRanges = [new Range(line, character, line + 14, 0)];
    visibleChanged({ textEditor: editor, visibleRanges: editor.visibleRanges });
  }
  const reveal = (line, revision = render.revision) => receive({ type: 'reveal', line, revision });
  return { preview, panel, editor, messages, reveals, receive, render, scroll, reveal };
}

test('滚动从首个可见位置同步，兼顾自动换行；反向定位不改变选区或焦点', async t => {
  const { render, scroll, reveal, messages, reveals, editor } = await setup(t);
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  assert.equal(render.linked, true);
  assert.equal(render.line, 11);
  const selection = structuredClone(editor.selection);
  scroll(22, 50);
  const sent = messages.at(-1);
  assert.equal(sent.type, 'scroll');
  assert.equal(sent.revision, render.revision);
  assert.ok(sent.line > 23 && sent.line < 24);
  await reveal(45.5);
  assert.equal(reveals.length, 1);
  assert.equal(reveals[0].type, 3);
  const { line, character } = reveals[0].range.start;
  assert.equal(line, 44);
  assert.ok(character > 0 && character < 100);
  assert.deepEqual(editor.selection, selection);
  scroll(line, character);
  assert.equal(messages.at(-1), sent, 'revealRange 引起的可见区变化不能回传');
  now += 300;
  scroll(49);
  assert.equal(messages.at(-1).line, 50, '自动滚动结束后仍能手动滚动源码');
});

test('按钮解绑后双向停止，重开沿用工作区状态，命令重绑时对齐当前首行', async t => {
  const saved = new Map();
  const first = await setup(t, 'preview', saved);
  await first.receive({ type: 'toggleScroll', revision: first.render.revision });
  assert.equal(saved.get('scrollLinked'), false);
  assert.equal(first.messages.at(-1).linked, false);
  first.scroll(26);
  await first.reveal(18);
  assert.equal(first.messages.at(-1).type, 'binding');
  assert.deepEqual(first.reveals, []);
  const next = await setup(t, 'preview', saved);
  assert.equal(next.render.linked, false);
  next.scroll(39);
  await next.preview.toggleScroll();
  const bound = next.messages.at(-1);
  assert.equal(bound.type, 'binding');
  assert.equal(bound.linked, true);
  assert.equal(bound.line, 40);
  assert.equal(saved.get('scrollLinked'), true);
  await next.reveal(10);
  assert.equal(next.reveals[0].range.start.line, 9);
});

test('旧修订与隐藏的面板均不滚动', async t => {
  const { render, reveal, scroll, panel, reveals, messages } = await setup(t);
  await reveal(40, render.revision - 1);
  for (const invalid of [0, -1, 101, NaN, '50']) await reveal(invalid);
  panel.visible = false;
  await reveal(40);
  scroll(32);
  assert.deepEqual(reveals, []);
  assert.equal(messages.at(-1), render);
});

test('选区和模板示例不参与全文同步', async t => {
  for (const mode of ['selection', 'sample']) {
    const { scroll, reveal, reveals, messages, render } = await setup(t, mode);
    scroll(35);
    await reveal(17);
    assert.deepEqual(reveals, []);
    assert.equal(messages.at(-1), render);
  }
});
