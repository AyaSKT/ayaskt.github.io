'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { newNote, insertLink, insertImage, registerPaste } = require('../src/writing.cjs');

async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ayaskt-notes-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = name => path.join(root, 'src/content/docs', name);
  const put = async name => {
    await fs.mkdir(path.dirname(file(name)), { recursive: true });
    await fs.writeFile(file(name), 'existing');
    return file(name);
  };
  const uri = fsPath => ({ fsPath });
  const document = { uri: uri(await put('year4/cc/lecture 1.md')), getText: range => range.text || '' };
  const changes = [];
  class WorkspaceEdit {
    createFile(to, options) {
      assert.equal(options.overwrite, false);
      this.files ??= [];
      this.files.push({ path: to.fsPath, contents: options.contents });
    }
    replace(_uri, _selection, text) { this.text = text; }
  }
  const editor = {
    document, viewColumn: 3, selection: {},
    edit(fn) { fn({ replace(_range, text) { changes.push({ text }); } }); },
  };
  const inputs = [];
  const vscode = {
    Uri: { file: uri }, WorkspaceEdit, Range: class {},
    workspace: {
      applyEdit(edit) { changes.push(edit); return true; },
      getConfiguration: () => ({ get: () => true }),
    },
    window: {
      showInputBox: () => inputs.shift(),
      showQuickPick: choices => choices[0],
      showTextDocument(_uri, options) { assert.equal(options.viewColumn, editor.viewColumn); },
    },
    languages: { registerDocumentPasteEditProvider: (_, provider) => provider },
    DocumentDropOrPasteEditKind: { Empty: { append: (...parts) => parts.join('.') } },
    DocumentPasteEdit: class {
      constructor(snippet, _title, kind) { this.insertText = snippet.value; this.kind = kind; }
    },
    SnippetString: class {
      value = '';
      appendText(text) { this.value += text; return this; }
      appendPlaceholder(text) { return this.appendText(text); }
    },
  };
  const paste = (data, token = {}) => registerPaste(vscode, {}, () => root)
    .provideDocumentPasteEdits(document, [editor.selection], data, {}, token);
  return { vscode, root, file, put, editor, inputs, changes, paste };
}

test('新建默认使用 MDX，保留显式后缀，不覆盖文件或同址笔记', async t => {
  const { root, file, vscode, editor, changes } = await setup(t);
  const request = ({ op, files }) => {
    assert.equal(op, 'index');
    return files.map(file => ({ file, href: file.replace(/\.mdx?$/, '').replace(/ /g, '-') }));
  };
  const choices = ['year4/antennas/lecture-1', '天线', 'notes/复习.mdx', '复习', 'notes/摘录.md', '摘录'];
  vscode.window.showInputBox = options => {
    if (options.value === 'year4/cc/') {
      for (const bad of ['../x', 'notes/attachments/x', 'notes//x', 'C:\\x', 'notes/CON.md', 'a/lpt2', 'notes/x.js', 'year3/intro.md']) {
        assert.ok(options.validateInput(bad), bad);
      }
    }
    const value = choices.shift();
    assert.equal(options.validateInput(value), undefined);
    return value;
  };
  await newNote(vscode, root, editor, request);
  await newNote(vscode, root, editor, request);
  await newNote(vscode, root, editor, request);
  assert.equal(changes[0].files[0].path, file('year4/antennas/lecture-1.mdx'));
  assert.equal(changes[0].files[0].contents.toString(), '# 天线\n\n');
  assert.equal(changes[1].files[0].path, file('notes/复习.mdx'));
  assert.equal(changes[2].files[0].path, file('notes/摘录.md'));
  vscode.window.showInputBox = () => 'year4/cc/lecture 1.md';
  await assert.rejects(newNote(vscode, root, editor, request), /同名/);
  vscode.window.showInputBox = () => 'year4/cc/lecture-1';
  await assert.rejects(newNote(vscode, root, editor, request), /占用/);
  assert.equal(changes.length, 3);
});

test('站内链接过滤附件和草稿，保留选区、中文、多级路径与扩展名', async t => {
  const { root, vscode, editor, changes, put } = await setup(t);
  await put('notes/主题/讲义 1.mdx');
  await put('notes/draft.md');
  await put('notes/attachments/raw.md');
  editor.selection.text = '复习[1]';
  vscode.window.showQuickPick = choices => {
    assert.deepEqual(choices.map(item => item.description), ['notes/主题/讲义 1.mdx']);
    return choices[0];
  };
  await insertLink(vscode, root, editor, ({ files }) => files.map(file => ({ file, draft: file.endsWith('draft.md') })));
  assert.equal(changes[0].text, '[复习\\[1\\]](<../../notes/主题/讲义 1.mdx>)');
});

test('粘贴在 VS Code 选定方案前不写盘，重名和 Windows 设备名自动避让', async t => {
  const { put, paste, file, vscode } = await setup(t);
  const original = await put('year4/cc/attachments/lecture 1/image.png');
  const data = [
    ['image/png', { asFile: () => ({ name: '../../CON.png' }) }],
    ['image/x-png', { asFile: () => ({ name: 'image.png' }) }],
  ];
  const [edit] = await paste(data);
  assert.equal(edit.kind, 'markdown.link.image.attachment.ayaskt');
  assert.equal(edit.insertText, '![图片说明](<./attachments/lecture 1/image-2.png>)\n\n![图片说明](<./attachments/lecture 1/image-3.png>)');
  assert.equal(edit.additionalEdit.files[0].path, file('year4/cc/attachments/lecture 1/image-2.png'));
  assert.equal(await fs.readFile(original, 'utf8'), 'existing');
  await assert.rejects(fs.stat(edit.additionalEdit.files[0].path), { code: 'ENOENT' });
  assert.equal(await paste([['text/plain', {}]]), undefined);
  assert.equal(await paste(data, { isCancellationRequested: true }), undefined);
  vscode.workspace.getConfiguration = () => ({ get: () => false });
  assert.equal(await paste(data), undefined);
});

test('图片选择器复制文件与插入 Markdown 共用一次编辑，取消时不写入', async t => {
  const { root, file, put, vscode, editor, changes, inputs } = await setup(t);
  const selected = await put('notes/图 1.JPEG');
  vscode.window.showOpenDialog = () => [vscode.Uri.file(selected)];
  await insertImage(vscode, root, editor);
  assert.equal(changes.length, 0);
  inputs.push('图一');
  await insertImage(vscode, root, editor);
  assert.equal(changes[0].files[0].path, file('year4/cc/attachments/lecture 1/图-1.jpeg'));
  assert.equal(changes[0].text, '![图一](<./attachments/lecture 1/图-1.jpeg>)');
});

test('不沿着已有附件目录中的软链写文件', async t => {
  const { root, file, paste } = await setup(t);
  await fs.symlink(root, file('year4/cc/attachments'), 'junction');
  await assert.rejects(paste([['image/jpeg', { asFile: () => ({ name: 'a.jpg' }) }]]), /软链/);
});
