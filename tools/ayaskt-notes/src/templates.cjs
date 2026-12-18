'use strict';

const { catalog } = require('./catalog.cjs');
const isMdx = document => document.fileName.endsWith('.mdx');
function candidates(document) {
  return catalog.filter(item => !item.mdxOnly || isMdx(document));
}

async function insert(vscode, editor, item) {
  const doc = editor.document;
  if (!item) {
    const pick = await vscode.window.showQuickPick(candidates(doc).map(template => ({
      label: template.label, description: template.group + '  ·  ;' + template.prefix,
      detail: template.description, template,
    })), { placeHolder: '输入名称或前缀，按 Enter 插入模板', matchOnDescription: true, matchOnDetail: true });
    if (!pick) return;
    item = pick.template;
  }
  if (item.mdxOnly && !isMdx(doc)) throw Error('此组件需要 .mdx 笔记。');
  if (doc.isClosed) return;
  await vscode.window.showTextDocument(doc, { viewColumn: editor.viewColumn, preserveFocus: false });
  let body = item.body;
  let range = item.body.includes('TM_SELECTED_TEXT') ? editor.selection : editor.selection.end;
  if (item.id === 'frontmatter') {
    if (/^\uFEFF?(---|\+\+\+)\s*$/.test(doc.lineAt(0).text)) throw Error('笔记已有文件头。');
    range = new vscode.Position(0, 0);
  } else if (!item.inline) {
    const start = range.start ?? range;
    const end = range.end ?? range;
    if (doc.lineAt(start.line).text.slice(0, start.character).trim()) body = '\n\n' + body;
    if (doc.lineAt(end.line).text.slice(end.character).trim()) body += '\n\n';
  }
  await editor.insertSnippet(new vscode.SnippetString(body), range);
}

function completions(vscode, selector, rootFor) {
  return vscode.languages.registerCompletionItemProvider(selector, {
    provideCompletionItems(doc, position, token, context) {
      if (!rootFor(doc) || token.isCancellationRequested) return;
      const left = doc.lineAt(position.line).text.slice(0, position.character);
      const match = left.match(/([;；]|:::|<)([a-zA-Z]*)$/);
      if (!match && context.triggerKind !== vscode.CompletionTriggerKind.Invoke) return;
      const [typed, trigger] = match || ['', ''];
      const start = position.translate(0, -typed.length);
      return candidates(doc).filter(item => {
        if (trigger === '<') return item.mdxOnly;
        if (trigger === ':::') return item.example.startsWith(':::');
        if (item.id === 'frontmatter') return start.line === 0 && start.character === 0;
        return true;
      }).map(item => {
        const name = item.label + '  ·  ' + item.prefix;
        const completion = new vscode.CompletionItem(name, vscode.CompletionItemKind.Snippet);
        completion.filterText = trigger + item.prefix + ' ' + item.label;
        completion.detail = item.group + '  ·  ' + item.description;
        completion.documentation = new vscode.MarkdownString().appendCodeblock(item.example, item.mdxOnly ? 'mdx' : 'markdown');
        completion.range = new vscode.Range(start, position);
        completion.insertText = new vscode.SnippetString(item.body);
        completion.sortText = '0' + item.label;
        return completion;
      });
    },
  }, ';', '；', ':', '<');
}

module.exports = { insert, completions };
