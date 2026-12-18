'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');
const { activate } = require('../src/extension.cjs');

const root = path.resolve(__dirname, '../../..');
const uri = fsPath => ({ scheme: 'file', fsPath });
function editor(name) {
  const fileName = path.join(root, 'src/content/docs', name);
  return { viewColumn: 1, document: { fileName, uri: uri(fileName), getText: () => '' } };
}

// 只模拟 VS Code 的注册和视图操作，实际使用插件的激活、文件筛选和预览复用逻辑。
function setup(t, initial, enabled = true) {
  const disposable = { dispose() {} };
  const noop = () => disposable;
  const panels = [];
  const focusCalls = [];
  const errors = [];
  const subscriptions = [];
  let follow;
  class TabInputTextDiff {}
  const window = {
    activeTextEditor: initial, visibleTextEditors: [initial],
    tabGroups: { activeTabGroup: {} },
    showErrorMessage: message => errors.push(message),
    onDidChangeActiveTextEditor(fn) { follow = fn; return disposable; },
    onDidChangeTextEditorVisibleRanges: noop, onDidChangeTextEditorSelection: noop,
    registerWebviewViewProvider: noop,
    createWebviewPanel(_type, _title, options) {
      const panel = {
        options, visible: true, viewColumn: 2, webview: { asWebviewUri: value => value, onDidReceiveMessage: noop },
        onDidDispose(fn) { this.dispose = fn; }, onDidChangeViewState() {},
        reveal(column, preserveFocus) { this.revealed = { column, preserveFocus }; },
      };
      panels.push(panel);
      return panel;
    },
  };
  const vscode = {
    window, TabInputTextDiff, ViewColumn: { Beside: -2 }, Uri: { joinPath: path.join, file: uri },
    workspace: {
      isTrusted: true, workspaceFolders: [{ uri: uri(root) }],
      getConfiguration: () => ({ get: (key, fallback) => key === 'autoOpenMdx' ? enabled : fallback }),
      onDidChangeWorkspaceFolders: noop, onDidChangeConfiguration: noop,
      onDidCloseTextDocument: noop, onDidChangeTextDocument: noop,
    },
    commands: {
      registerCommand: noop,
      async executeCommand(id, options) { if (id === 'ayasktNotes.tools.focus') focusCalls.push(options); },
    },
    languages: {
      createDiagnosticCollection: () => ({ ...disposable, has: () => true }),
      registerDocumentPasteEditProvider: noop, registerCompletionItemProvider: noop,
    },
    DocumentDropOrPasteEditKind: { Empty: { append: noop } },
  };
  activate({
    extensionUri: root, workspaceState: { get: () => true }, subscriptions,
    extension: { packageJSON: require('../package.json') },
  }, vscode);
  t.after(() => {
    for (const item of subscriptions) item.dispose();
    assert.deepEqual(errors, []);
  });
  function open(value, diff = false) {
    window.activeTextEditor = value;
    window.tabGroups.activeTabGroup.activeTab = { input: diff ? new TabInputTextDiff() : {} };
    return follow(value);
  }
  return { panels, focusCalls, open };
}

test('启动时打开 MDX 即显示侧栏和预览，再切换笔记复用分栏并保留源码焦点', async t => {
  const { panels, focusCalls, open } = setup(t, editor('notes/第一篇.mdx'));
  await Promise.resolve();
  assert.deepEqual(focusCalls, [{ preserveFocus: true }]);
  assert.deepEqual(panels[0].options, { viewColumn: -2, preserveFocus: true });
  assert.equal(panels[0].title, '预览 · 第一篇.mdx');
  await open(editor('year4/cc/第二篇.mdx'));
  assert.equal(panels.length, 1);
  assert.equal(panels[0].title, '预览 · 第二篇.mdx');
  assert.deepEqual(panels[0].revealed, { column: 2, preserveFocus: true });
});

test('手动关闭后重新聚焦不弹出，下一篇 MDX 仍然自动打开', async t => {
  const first = editor('notes/a.mdx');
  const { panels, focusCalls, open } = setup(t, first);
  await Promise.resolve();
  await open(undefined);
  panels[0].dispose();
  await open(first);
  assert.equal(panels.length, 1);
  assert.equal(focusCalls.length, 1);
  await open(editor('notes/b.mdx'));
  assert.equal(panels.length, 2);
});

test('跳过普通 Markdown、附件、仓库其他文件、差异视图和已切走的笔记', async t => {
  const { panels, focusCalls, open } = setup(t, editor('notes/a.md'));
  await open(editor('notes/attachments/file.mdx'));
  await open(editor('../../../example.mdx'));
  const doc = editor('notes/b.mdx');
  await open(doc, true);
  await Promise.all([open(doc), open(editor('notes/c.md'))]);
  assert.equal(panels.length, 0);
  assert.equal(focusCalls.length, 0);
  await open(doc);
  assert.equal(panels.length, 1);
});

test('关闭自动打开后，启动和切换均不会展开工具或预览', async t => {
  const { panels, focusCalls, open } = setup(t, editor('notes/a.mdx'), false);
  await open(editor('notes/b.mdx'));
  assert.equal(panels.length, 0);
  assert.equal(focusCalls.length, 0);
});
