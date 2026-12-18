'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { docs: docsDir, inside, isNote } = require('./project.cjs');

const docs = root => path.join(root, docsDir);
const relative = (from, to) => path.relative(from, to).split(path.sep).join('/');
const noteFile = /\.mdx?$/;
// macOS 上创建的笔记也要能在 Windows 工作区检出。
const deviceName = /^(?:con|prn|aux|nul|conin\$|conout\$|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i;
const imageTypes = new Map([
  ['image/png', 'png'], ['image/jpeg', 'jpg'], ['image/webp', 'webp'],
  ['image/avif', 'avif'], ['image/gif', 'gif'], ['image/bmp', 'bmp'],
  ['image/tiff', 'tiff'], ['image/svg+xml', 'svg'],
  ['image/x-png', 'png'], ['image/jpg', 'jpg'], ['image/pjpeg', 'jpg'],
  ['image/x-ms-bmp', 'bmp'], ['image/tif', 'tiff'],
]);
const extensions = [...new Set(imageTypes.values()), 'jpeg', 'tif', 'jfif'];

async function stat(file) {
  try {
    return await fs.lstat(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

// 不跟随指向仓库外的课程目录或 attachments 软链，包括断链。
async function checkDirectory(root, dir) {
  if (!inside(root, dir)) throw Error('目录超出了工作区');
  let current = root;
  for (const part of path.relative(root, dir).split(path.sep)) {
    current = path.join(current, part);
    const entry = await stat(current);
    if (!entry) break;
    if (!entry.isDirectory()) throw Error('目录包含软链或同名文件 ' + current);
  }
}

async function noteFiles(root) {
  await checkDirectory(root, docs(root));
  const files = [];
  async function visit(dir) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'attachments') continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile() && isNote(root, file)) files.push(file);
    }
  }
  await visit(docs(root));
  return files.sort(new Intl.Collator('zh-CN', { numeric: true }).compare);
}

function validateNote(value) {
  const parts = value.split('/');
  if (parts.some(part => !part || part.startsWith('.') || part.endsWith('.') || part !== part.trim()
    || deviceName.test(part) || /[<>:\\|?*"\x00-\x1f]/.test(part) || /^attachments$/i.test(part))) {
    return '请输入有效的相对路径，避开隐藏目录、上级目录和 attachments';
  }
  if (/^(?:year3|year4|early)$/.test(parts[0]) && parts.length < 3) return '请在学年下填写课程目录和文件名';
  const ext = path.extname(parts.at(-1));
  if (ext && !noteFile.test(ext)) return '请使用 .md 或 .mdx 扩展名';
}

async function apply(vscode, edit) {
  if (!await vscode.workspace.applyEdit(edit)) throw Error('写入失败，请检查路径、文件重名和写入权限');
}

async function newNote(vscode, root, editor, request) {
  const files = await noteFiles(root);
  const current = editor && relative(docs(root), path.dirname(editor.document.uri.fsPath));
  const folders = new Set(['notes', ...files.map(file => relative(docs(root), path.dirname(file)))]);
  const folder = await vscode.window.showQuickPick([
    ...(current && folders.has(current) ? [{ label: current, description: '当前目录' }] : []),
    ...[...folders].filter(dir => dir && dir !== current).map(label => ({ label })),
    { label: '自定义目录', description: '新课程或新主题', custom: true },
  ], { placeHolder: '笔记放在哪里？输入目录名可快速筛选' });
  if (!folder) return;
  const prefix = folder.custom ? '' : folder.label + '/';
  const name = await vscode.window.showInputBox({
    title: '新建笔记 · 相对于 ' + docsDir + '，可同时新建目录',
    value: prefix, valueSelection: [prefix.length, prefix.length],
    placeHolder: '如 year4/cc/lecture-7 或 notes/嵌入式/esp32.mdx',
    prompt: '默认创建 .mdx 笔记。需要普通 Markdown 时，请在文件名末尾加 .md',
    validateInput: validateNote,
  });
  if (!name) return;
  const file = path.join(docs(root), noteFile.test(name) ? name : name + '.mdx');
  await checkDirectory(docs(root), path.dirname(file));
  if (await stat(file)) throw Error('已有同名文件或目录 ' + name);
  const [target, ...others] = await request({ op: 'index', files: [file, ...files] });
  const conflict = others.find(other => other.href === target.href);
  if (conflict) throw Error('网址 ' + target.href + ' 已由 ' + relative(docs(root), conflict.file) + ' 占用');
  const title = await vscode.window.showInputBox({
    title: '文章标题 · ' + target.href,
    value: path.parse(file).name,
    prompt: '将用一级标题开篇，保存后会自动收录',
    validateInput: value => value.trim() ? undefined : '请填写标题',
  });
  if (!title) return;
  const uri = vscode.Uri.file(file);
  const edit = new vscode.WorkspaceEdit();
  edit.createFile(uri, { overwrite: false, contents: Buffer.from('# ' + title.trim() + '\n\n') });
  await apply(vscode, edit);
  await vscode.window.showTextDocument(uri, { viewColumn: editor?.viewColumn ?? 1, preview: false, selection: new vscode.Range(2, 0, 2, 0) });
}

function destination(fromFile, toFile) {
  let url = relative(path.dirname(fromFile), toFile).replace(/[%#?<>]/g, encodeURIComponent);
  if (!url.startsWith('../')) url = './' + url;
  return /[\s()]/.test(url) ? '<' + url + '>' : url;
}

const label = text => text.replace(/\r?\n/g, ' ').replace(/[\\[\]]/g, '\\$&');

async function insertLink(vscode, root, editor, request) {
  const from = editor.document.uri.fsPath;
  const items = await request({ op: 'index', files: await noteFiles(root) });
  const choices = items.filter(item => item.file !== from && !item.draft).map(item => ({
    label: item.title || path.parse(item.file).name,
    description: relative(docs(root), item.file), file: item.file,
  }));
  const picked = await vscode.window.showQuickPick(choices, {
    placeHolder: '搜索文章标题或文件路径，选区文字将用作链接文字', matchOnDescription: true,
  });
  if (!picked) return;
  const text = label(editor.document.getText(editor.selection) || picked.label);
  const link = '[' + text + '](' + destination(from, picked.file) + ')';
  await editor.edit(edit => edit.replace(editor.selection, link));
}

// 仅规划目标路径。直到选定粘贴方案或确认导入时，才由 VS Code 连同正文一起写入。
async function imageTarget(root, note, name, ext, used) {
  const parsed = path.parse(note);
  if (!isNote(root, note) || !parsed.name || /^\.+$/.test(parsed.name)) throw Error('请在笔记正文中插入图片');
  const dir = path.join(parsed.dir, 'attachments', parsed.name);
  await checkDirectory(root, dir);
  const base = path.parse(name).name.replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-+|-+$/g, '');
  const stem = !base || deviceName.test(base) ? 'image' : base;
  for (let i = 1; ; i++) {
    const file = path.join(dir, stem + (i > 1 ? '-' + i : '') + '.' + ext);
    if (used.has(file) || await stat(file)) continue;
    used.add(file);
    return file;
  }
}

async function insertImage(vscode, root, editor) {
  const [selected] = await vscode.window.showOpenDialog({
    title: '选择要归档到当前笔记的图片', canSelectMany: false, filters: { 图片: extensions },
  }) ?? [];
  if (!selected) return;
  const from = editor.document.uri.fsPath;
  const image = path.parse(selected.fsPath);
  const ext = image.ext.slice(1).toLowerCase();
  if (!extensions.includes(ext)) throw Error('无法识别该图片格式');
  const alt = await vscode.window.showInputBox({
    title: '图片说明', value: editor.document.getText(editor.selection) || image.name,
  });
  if (alt === undefined) return;
  const edit = new vscode.WorkspaceEdit();
  let target = selected.fsPath;
  if (image.dir !== path.join(path.dirname(from), 'attachments', path.parse(from).name)) {
    target = await imageTarget(root, from, image.base, ext, new Set());
    edit.createFile(vscode.Uri.file(target), { overwrite: false, contents: await fs.readFile(selected.fsPath) });
  }
  edit.replace(editor.document.uri, editor.selection, '![' + label(alt) + '](' + destination(from, target) + ')');
  await apply(vscode, edit);
}

function registerPaste(vscode, selector, rootFor) {
  // 内置 Markdown 图片粘贴会优先采用 markdown.link.image.attachment 下的编辑。
  const kind = vscode.DocumentDropOrPasteEditKind.Empty.append('markdown', 'link', 'image', 'attachment', 'ayaskt');
  return vscode.languages.registerDocumentPasteEditProvider(selector, {
    async provideDocumentPasteEdits(document, ranges, data, _context, token) {
      const root = rootFor(document);
      if (!root || token.isCancellationRequested
        || !vscode.workspace.getConfiguration('ayasktNotes', document.uri).get('pasteImages', true)) return;
      const snippet = new vscode.SnippetString();
      const edit = new vscode.WorkspaceEdit();
      const used = new Set();
      const from = document.uri.fsPath;
      for (const [type, item] of data) {
        const ext = imageTypes.get(type);
        const file = ext && item.asFile();
        if (!file) continue;
        const target = await imageTarget(root, from, file.name, ext, used);
        if (token.isCancellationRequested) return;
        edit.createFile(vscode.Uri.file(target), { overwrite: false, contents: file });
        const alt = ranges.length === 1 && document.getText(ranges[0]);
        snippet.appendText(used.size > 1 ? '\n\n![' : '![')
          .appendPlaceholder(alt ? label(alt) : '图片说明')
          .appendText('](' + destination(from, target) + ')');
      }
      if (!used.size) return;
      const paste = new vscode.DocumentPasteEdit(snippet, '归档到当前笔记并插入图片', kind);
      paste.additionalEdit = edit;
      return [paste];
    },
  }, { providedPasteEditKinds: [kind], pasteMimeTypes: [...imageTypes.keys()] });
}

module.exports = { newNote, insertLink, insertImage, registerPaste };
