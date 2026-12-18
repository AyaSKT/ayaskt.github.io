'use strict';

const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { assets, docs } = require('./project.cjs');
const { sampleBody } = require('./catalog.cjs');

const libraries = {
  purify: 'dompurify/dist/purify.min.js',
  mermaid: 'mermaid/dist/mermaid.min.js',
  d3: 'd3/dist/d3.min.js',
  map: 'markmap-view/dist/browser/index.js',
  confetti: 'canvas-confetti/dist/confetti.browser.js',
};
function page(webview, styles, scripts, body, dynamic = {}) {
  const nonce = randomBytes(20).toString('base64');
  const src = webview.cspSource;
  const policy = "default-src 'none'; img-src data: " + src + "; style-src " + src +
    " 'unsafe-inline'; font-src " + src + "; script-src 'nonce-" + nonce + "'; base-uri 'none'; form-action 'none'";
  const data = Object.entries(dynamic).map(([key, value]) => ' data-' + key + '="' + value + '"').join('');
  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    styles.map(url => '<link rel="stylesheet" href="' + url + '">').join('') +
    '</head><body>' + body + scripts.map(url =>
      '<script defer nonce="' + nonce + '" src="' + url + '"' + data + '></script>').join('') + '</body></html>';
}
function sidebarHtml(webview, media) {
  const url = file => webview.asWebviewUri(media.with({ path: media.path + '/' + file }));
  return page(webview, [url('sidebar.css')], [url('sidebar.js')], '<main id="app"></main>');
}

function previewHtml(webview, media, root, Uri) {
  const url = file => webview.asWebviewUri(Uri.file(path.join(root, file)));
  const own = file => webview.asWebviewUri(Uri.joinPath(media, file));
  const styles = ['tokens', 'reset', 'docs', 'academic', 'mindmap', 'lyrics'].map(name => url('src/styles/' + name + '.css'));
  styles.push(url('node_modules/katex/dist/katex.min.css'), own('mdx.css'), own('preview.css'));
  const deps = Object.fromEntries(Object.entries(libraries).map(([name, file]) => [name, url('node_modules/' + file)]));
  const { purify, ...lazy } = deps;
  return page(webview, styles, [purify, own('scroll.js'), own('preview.js')], `
    <header id="bar">
      <span id="status" role="status">正在载入笔记…</span>
      <button id="back" hidden>回到全文</button><button id="insert" hidden>插入模板</button>
      <button id="follow" aria-label="绑定左右滚动" hidden>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M10 6H7a6 6 0 0 0 0 12h3m4 0h3a6 6 0 0 0 0-12h-3"/>
          <path class="chain" d="M8 12h8"/><path class="break" d="M16 3 8 21"/>
        </svg><span></span>
      </button>
      <button id="theme" title="切换明暗模式">主题</button>
      <button id="refresh" title="重新渲染当前内容">刷新</button>
    </header>
    <p id="problem" role="alert" hidden></p>
    <article class="md3-prose"><h1 id="title"></h1><div id="content" class="docs-prose-body"></div>
    <details id="source" hidden><summary>查看模板源码</summary><pre></pre></details></article>`, lazy);
}

function createPreview({ vscode, media, request, report, rootFor, config, safe, insert, workspaceState }) {
  const { window, Uri, ViewColumn } = vscode;
  let panel;
  let target;
  let ready = false;
  let running = false;
  let revision = 0;
  let timer;
  let pending = false;
  let linked = workspaceState.get('scrollLinked', true);
  let ignoreEditorUntil = 0;
  let renderedRevision;
  const send = msg => panel?.webview.postMessage(msg);
  // 1 起算，小数部分描述同一行因自动换行而滚过的比例。
  function topLine(editor, ranges = editor.visibleRanges) {
    const start = ranges[0]?.start;
    if (!start) return 1;
    return start.line + 1 + (start.character ? start.character / (editor.document.lineAt(start.line).text.length + 1) : 0);
  }
  function canSync(editor) {
    return linked && panel?.visible && target?.mode === 'preview' && target.editor === editor
      && renderedRevision === revision && !editor.document.isClosed && window.visibleTextEditors.includes(editor);
  }
  async function toggleScroll() {
    linked = !linked;
    ignoreEditorUntil = 0;
    const editor = target?.editor;
    send({ type: 'binding', linked, line: editor && canSync(editor) ? topLine(editor) : undefined });
    await workspaceState.update('scrollLinked', linked);
    return linked;
  }
  function reveal(editor, line) {
    if (!canSync(editor) || !Number.isFinite(line)) return;
    const doc = editor.document;
    if (line < 1 || line >= doc.lineCount + 1) return;
    const row = Math.floor(line) - 1;
    const length = doc.lineAt(row).text.length;
    const col = Math.min(length, Math.round((line % 1) * (length + 1)));
    // revealRange 也会触发可见范围变化，包括平滑滚动的中间帧。
    ignoreEditorUntil = Date.now() + 200;
    editor.revealRange(new vscode.Range(row, col, row, col), vscode.TextEditorRevealType.AtTop);
  }
  function schedule(delay = 0) {
    if (!panel) return;
    revision++;
    clearTimeout(timer);
    pending = false;
    timer = setTimeout(() => { pending = true; void update(); }, delay);
  }
  async function update() {
    if (!panel || !target || !ready || running || !pending || !panel.visible) return;
    const { root, editor, mode, sample } = target;
    const doc = editor?.document;
    const full = mode === 'preview';
    if (!sample && (!doc || doc.isClosed)) return;
    const selection = mode === 'selection' && !editor.selection.isEmpty ? editor.selection : undefined;
    const file = doc?.fileName ?? path.join(root, docs, 'notes', 'example.md');
    const source = sample ? sampleBody(sample) : doc.getText(selection);
    const current = revision;
    running = true;
    pending = false;
    try {
      const result = await request(root, { file, source, mdx: sample ? !!sample.mdxOnly : file.endsWith('.mdx') });
      if (current !== revision || !panel) return;
      if (full) report(doc, result.issues);
      renderedRevision = result.error ? undefined : current;
      const images = result.images?.map(image => panel.webview.asWebviewUri(Uri.file(image)).toString());
      await send({
        type: 'render', revision: current, key: file + '/' + (sample?.id ?? mode), mode, hasEditor: !!doc,
        code: result.code, images, error: result.error, draft: result.draft,
        title: sample?.label ?? (full ? result.title : '选区预览'),
        source: sample ? source : undefined, canInsert: !!doc && (!sample?.mdxOnly || file.endsWith('.mdx')),
        linked, lineCount: doc?.lineCount, line: full ? topLine(editor) : undefined,
      });
    } catch (err) {
      if (current === revision) send({ type: 'render', revision: current, mode, linked, hasEditor: !!doc, error: err.message });
    } finally {
      running = false;
      if (pending) void update();
    }
  }
  async function onMessage(msg) {
    if (!target) return;
    const { editor, sample, root, mode } = target;
    if (msg.type === 'ready') { ready = true; return schedule(); }
    if (msg.type === 'refresh') return schedule();
    if (msg.type === 'toggleScroll' && mode === 'preview') return toggleScroll();
    if (msg.revision !== revision && msg.type !== 'full') return;
    if (msg.type === 'copy' && typeof msg.text === 'string') await vscode.env.clipboard.writeText(msg.text);
    if (msg.type === 'external' && typeof msg.href === 'string' && /^https?:\/\//i.test(msg.href)) {
      await vscode.env.openExternal(Uri.parse(msg.href));
    }
    if (msg.type === 'link' && typeof msg.href === 'string' && msg.href.startsWith('/docs/')) {
      const href = decodeURI(msg.href.split(/[?#]/)[0]).replace(/\/$/, '');
      const entry = (await request(root, { op: 'index' })).find(item => item.href === href);
      if (entry) await window.showTextDocument(Uri.file(entry.file), { viewColumn: editor?.viewColumn ?? ViewColumn.One });
      else window.showInformationMessage('没有找到这个链接对应的源文件。');
    }
    if (!editor || editor.document.isClosed) return;
    if (msg.type === 'reveal') return reveal(editor, msg.line);
    if (msg.type === 'insert' && sample) await insert(vscode, editor, sample);
    if (msg.type === 'full' || msg.type === 'insert') show(root, editor, 'preview');
    if (msg.type === 'source' && Number.isInteger(msg.line) && mode !== 'sample') {
      const offset = mode === 'selection' ? editor.selection.start.line : 0;
      const line = Math.max(0, Math.min(editor.document.lineCount - 1, msg.line + offset - 1));
      await window.showTextDocument(editor.document, { viewColumn: editor.viewColumn, selection: new vscode.Range(line, 0, line, 0) });
    }
  }
  function show(root, editor, mode, sample, automatic = false) {
    if (mode === 'selection' && editor.selection.isEmpty) throw Error('先选中一段公式、容器或其他正文。');
    if (target && target.root !== root) panel?.dispose();
    target = { root, editor, mode, sample };
    ignoreEditorUntil = 0;
    if (!panel) {
      const localResourceRoots = [media, ...[...assets, 'src/styles', 'node_modules/katex/dist',
        ...Object.values(libraries).map(file => 'node_modules/' + path.dirname(file))]
        .map(dir => Uri.file(path.join(root, dir)))];
      panel = window.createWebviewPanel('ayasktNotes.preview', '笔记预览',
        { viewColumn: ViewColumn.Beside, preserveFocus: true }, { enableScripts: true, localResourceRoots });
      panel.onDidDispose(() => {
        clearTimeout(timer);
        revision++;
        ready = false;
        panel = target = undefined;
      });
      panel.onDidChangeViewState(() => { if (panel?.visible && pending) void update(); });
      panel.webview.onDidReceiveMessage(safe(onMessage));
      panel.webview.html = previewHtml(panel.webview, media, root, Uri);
    } else if (!automatic) {
      const column = panel.viewColumn === editor?.viewColumn ? ViewColumn.Beside : panel.viewColumn;
      panel.reveal(column, true);
    }
    panel.title = sample ? '示例 · ' + sample.label : '预览 · ' + path.basename(editor.document.fileName);
    schedule();
  }
  const scroller = window.onDidChangeTextEditorVisibleRanges(({ textEditor, visibleRanges }) => {
    if (visibleRanges[0] && canSync(textEditor) && Date.now() >= ignoreEditorUntil) {
      send({ type: 'scroll', revision, line: topLine(textEditor, visibleRanges) });
    }
  });
  const selections = window.onDidChangeTextEditorSelection(({ textEditor }) => {
    if (target?.mode !== 'selection' || target.editor !== textEditor) return;
    if (textEditor.selection.isEmpty) target.mode = 'preview';
    schedule(config(textEditor.document.uri).get('delay', 260));
  });
  return {
    show, toggleScroll,
    follow(editor, root) {
      if (!panel || target.editor === editor || !rootFor(editor.document)) return;
      // 自动跟随只更新内容，不能抢占用户刚切过去的编辑器组。
      if (root !== target.root && !panel.visible) panel.dispose();
      else show(root, editor, 'preview', undefined, true);
    },
    changed(doc) {
      if (target?.editor?.document !== doc || target.mode === 'sample') return;
      schedule(config(doc.uri).get('delay', 260));
    },
    dispose() { panel?.dispose(); scroller.dispose(); selections.dispose(); },
  };
}

module.exports = { createPreview, sidebarHtml, previewHtml };
