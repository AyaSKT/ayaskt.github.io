'use strict';

const path = require('node:path');
const { isNote, isProject, startWorker } = require('./project.cjs');
const { checkBlocks } = require('./checks.cjs');
const { catalog } = require('./catalog.cjs');
const { insert, completions } = require('./templates.cjs');
const { newNote, insertLink, insertImage, registerPaste } = require('./writing.cjs');
const { createPreview, sidebarHtml } = require('./preview.cjs');

function activate(context, vscode = require('vscode')) {
  if (!vscode.workspace.isTrusted) return;
  const { workspace, window, commands, languages, Uri } = vscode;
  const media = Uri.joinPath(context.extensionUri, 'media');
  const selector = { scheme: 'file', pattern: '**/src/content/docs/**/*.{md,mdx}' };
  const issues = languages.createDiagnosticCollection('Ayaskt 笔记');
  const workers = new Map();
  const config = uri => workspace.getConfiguration('ayasktNotes', uri);
  const keep = (...items) => context.subscriptions.push(...items);
  let roots = [];
  let sidebar;
  let lastEditor;
  let projectReady;
  let checkTimer;
  const rootFor = doc => doc?.uri.scheme === 'file' && roots.find(root => isNote(root, doc.uri.fsPath)) || undefined;
  function current() {
    const editor = window.activeTextEditor ?? lastEditor;
    return rootFor(editor?.document) && window.visibleTextEditors.includes(editor) ? editor : undefined;
  }
  function request(root, msg) {
    let worker = workers.get(root);
    if (!worker?.connected) {
      worker = startWorker(root, config().get('nodePath') || 'node');
      workers.set(root, worker);
    }
    clearTimeout(worker.idle);
    worker.idle = setTimeout(() => { worker.close(); workers.delete(root); }, 5 * 60000);
    return worker.request(msg);
  }
  function stopWorkers() {
    for (const worker of workers.values()) {
      clearTimeout(worker.idle);
      worker.close();
    }
    workers.clear();
  }
  function report(doc, extra = []) {
    if (doc.isClosed) return;
    const all = [...checkBlocks(doc.getText(), doc.fileName.endsWith('.mdx')), ...extra];
    const levels = vscode.DiagnosticSeverity;
    issues.set(doc.uri, all.map(({ line = 1, message, error }) => {
      const row = doc.lineAt(Math.max(0, Math.min(line - 1, doc.lineCount - 1)));
      const issue = new vscode.Diagnostic(row.range, message, error ? levels.Error : levels.Warning);
      issue.source = 'Ayaskt';
      return issue;
    }));
    return all.length;
  }
  function safe(fn) {
    return async (...args) => {
      try { return await fn(...args); }
      catch (err) { window.showErrorMessage('笔记助手 · ' + err.message); }
    };
  }
  const preview = createPreview({ vscode, media, request, report, rootFor, config, safe, insert, workspaceState: context.workspaceState });
  function updateSide() {
    const editor = current();
    sidebar?.webview.postMessage({ type: 'state', file: editor ? path.basename(editor.document.fileName) : '', catalog });
  }
  const follow = safe(async editor => {
    const diff = window.tabGroups.activeTabGroup.activeTab?.input instanceof vscode.TabInputTextDiff;
    const root = diff ? undefined : rootFor(editor?.document);
    void commands.executeCommand('setContext', 'ayasktNotes.active', !!root);
    // 点击 Webview 后 activeTextEditor 会暂时为空。回到同一篇笔记时，
    // 保留作者手动关闭的面板以及选区预览、模板示例。
    const opened = editor && lastEditor?.document !== editor.document;
    if (editor) lastEditor = root ? editor : undefined;
    updateSide();
    if (!root) return;
    const doc = editor.document;
    if (!issues.has(doc.uri)) report(doc);
    if (!opened || !doc.fileName.endsWith('.mdx') || !config(doc.uri).get('autoOpenMdx', true)) {
      return preview.follow(editor, root);
    }
    // 工作区初次启动时，等侧栏的 when 条件生效。快速切换只展开当前文章。
    await projectReady;
    if (editor !== window.activeTextEditor || doc.isClosed || rootFor(doc) !== root) return;
    preview.show(root, editor, 'preview');
    if (!sidebar?.visible) await commands.executeCommand('ayasktNotes.tools.focus', { preserveFocus: true });
  });
  function refresh() {
    roots = (workspace.workspaceFolders ?? []).filter(folder => folder.uri.scheme === 'file')
      .map(folder => folder.uri.fsPath).filter(isProject);
    projectReady = commands.executeCommand('setContext', 'ayasktNotes.project', roots.length > 0);
    follow(window.activeTextEditor);
  }
  async function act(id, sample) {
    if (id === 'sidebar') return commands.executeCommand('ayasktNotes.tools.focus');
    if (id === 'toggleScroll') {
      const linked = await preview.toggleScroll();
      window.setStatusBarMessage(linked ? '$(link) 左右滚动已绑定' : '$(link-external) 左右滚动已解绑', 2200);
      return;
    }
    const editor = current();
    const root = rootFor(editor?.document) ?? roots[0];
    if (!root) throw Error('请先在受信任的工作区中打开 Ayaskt 博客根目录。');
    const send = msg => request(root, msg);
    if (sample) return preview.show(root, editor, 'sample', sample);
    if (id === 'newNote') return newNote(vscode, root, editor, send);
    if (!editor) throw Error('请先打开 src/content/docs 下的 .md 或 .mdx 笔记。');
    switch (id) {
      case 'preview': case 'selection': return preview.show(root, editor, id);
      case 'insert': return insert(vscode, editor);
      case 'insertLink': return insertLink(vscode, root, editor, send);
      case 'insertImage': return insertImage(vscode, root, editor);
      case 'check': {
        const doc = editor.document;
        const version = doc.version;
        const result = await send({ file: doc.fileName, source: doc.getText() });
        if (doc.isClosed || doc.version !== version) return;
        const count = report(doc, result.issues);
        if (count) await commands.executeCommand('workbench.actions.view.problems');
        else window.setStatusBarMessage('$(check) 当前笔记未发现常见语法问题', 3500);
      }
    }
  }

  for (const { command } of context.extension.packageJSON.contributes.commands) {
    keep(commands.registerCommand(command, safe(() => act(command.split('.')[1]))));
  }
  keep(window.registerWebviewViewProvider('ayasktNotes.tools', {
    resolveWebviewView(view) {
      sidebar = view;
      view.webview.options = { enableScripts: true, localResourceRoots: [media] };
      view.onDidDispose(() => { if (sidebar === view) sidebar = undefined; });
      view.webview.onDidReceiveMessage(safe(async msg => {
        if (msg.type === 'ready') return updateSide();
        if (msg.type === 'action') return act(msg.id);
        const item = catalog.find(entry => entry.id === msg.id);
        if (!item) return;
        if (msg.type === 'sample') return act('preview', item);
        if (msg.type === 'snippet' && current()) return insert(vscode, current(), item);
      }));
      view.webview.html = sidebarHtml(view.webview, media);
    },
  }));
  keep(issues, preview, completions(vscode, selector, rootFor), registerPaste(vscode, selector, rootFor),
    workspace.onDidChangeWorkspaceFolders(refresh), window.onDidChangeActiveTextEditor(follow),
    workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('ayasktNotes.nodePath')) stopWorkers();
    }),
    workspace.onDidCloseTextDocument(doc => {
      if (lastEditor?.document === doc) lastEditor = undefined;
      issues.delete(doc.uri);
    }),
    workspace.onDidChangeTextDocument(({ document }) => {
      if (!rootFor(document)) return;
      clearTimeout(checkTimer);
      checkTimer = setTimeout(() => report(document), 75);
      preview.changed(document);
    }),
    { dispose() { clearTimeout(checkTimer); stopWorkers(); } },
  );
  refresh();
}

module.exports = { activate };
