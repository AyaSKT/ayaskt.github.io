'use strict';

(() => {
  const vscode = acquireVsCodeApi();
  const saved = vscode.getState() ?? {};
  const expanded = new Set(saved.expanded ?? ['学术容器']);
  const app = document.getElementById('app');
  const groups = new Map();
  const actions = new Map();

  const paths = {
    file: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8L14 3Zm0 0v5h5M9 12h6M9 16h4',
    newNote: 'M5 12h14M12 5v14',
    preview: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm6 0v16m4-11h2m-2 4h2',
    selection: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M8 10h8m-8 4h5',
    insert: 'M8 5H5q-2 0-2 2v10q0 2 2 2h3M16 5h3q2 0 2 2v10q0 2-2 2h-3M8 12h8m-4-4v8',
    insertImage: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 17l5-5 4 4 4-5 5 5M15 8h.2',
    insertLink: 'M10 13.5a4.5 4.5 0 0 0 6.5 0l3-3a4.5 4.5 0 1 0-6.4-6.4l-2 2M14 10.5a4.5 4.5 0 0 0-6.5 0l-3 3a4.5 4.5 0 1 0 6.4 6.4l2-2',
    check: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9Zm-13 0 3 3 5-6',
    sample: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
    clear: 'M6 6l12 12M6 18 18 6',
    chevron: 'm9 5 7 7-7 7',
  };

  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(className, title, onClick) {
    const node = element('button', className);
    node.title = title;
    node.setAttribute('aria-label', title);
    node.addEventListener('click', onClick);
    return node;
  }

  function action(id, label, title) {
    const node = button(id, title, () => vscode.postMessage({ type: 'action', id }));
    node.append(icon(id), label);
    node.disabled = id !== 'newNote';
    actions.set(id, node);
    return node;
  }

  const header = element('header', 'tools');
  const current = element('div', 'current');
  const filename = element('span', 'filename');
  current.append(icon('file'), filename, action('newNote', '新建', '新建笔记'));
  const previews = element('div', 'previews');
  previews.append(action('preview', '实时预览', '在右侧实时预览笔记'), action('selection', '选区预览', '只预览选中的内容'));
  const shortcuts = element('div', 'shortcuts');
  shortcuts.append(
    action('insert', '插入', '选择片段插入笔记'),
    action('insertImage', '图片', '归档并插入图片'),
    action('insertLink', '链接', '插入笔记链接'),
    action('check', '检查', '检查当前笔记'),
  );
  header.append(current, previews, shortcuts);

  const search = element('div', 'search');
  const field = element('div', 'field');
  const input = element('input', 'query');
  input.type = 'search';
  input.spellcheck = false;
  input.placeholder = '搜索片段或组件';
  input.setAttribute('aria-label', '搜索片段或组件');
  input.value = saved.query ?? '';
  const clear = button('clear', '清空搜索', () => {
    input.value = '';
    filter();
    input.focus();
  });
  clear.append(icon('clear'));
  field.append(icon('search'), input, clear);
  const help = element('div', 'help');
  const status = element('span', 'status');
  status.setAttribute('role', 'status');
  help.append(status, icon('sample'), '看效果');
  search.append(field, help);

  const list = element('div', 'catalog');
  const empty = element('p', 'empty', '没有匹配的片段');
  empty.hidden = true;
  list.append(empty);
  app.append(header, search, list);

  function remember() {
    vscode.setState({ query: input.value, expanded: [...expanded] });
  }

  function insertionHelp() {
    return actions.get('insert').disabled ? '打开笔记后插入' : '点击名称插入';
  }

  function createGroup(name) {
    const section = element('details', 'group');
    const summary = element('summary', 'summary');
    const count = element('span', 'count');
    summary.append(icon('chevron'), name, count);
    section.append(summary);
    section.addEventListener('toggle', () => {
      // 搜索时临时展开匹配的分类，退出搜索后还原手动折叠状态。
      if (input.value.trim()) return;
      if (section.open) expanded.add(name);
      else expanded.delete(name);
      remember();
    });
    list.append(section);
    const group = { section, count, rows: [] };
    groups.set(name, group);
    return group;
  }

  function addSnippet(item) {
    const { id, label, prefix, description, mdxOnly } = item;
    const group = groups.get(item.group) ?? createGroup(item.group);
    const row = element('div', 'row');
    const insert = button('snippet', '插入' + label, () => vscode.postMessage({ type: 'snippet', id }));
    insert.append(element('span', 'label', label), element('code', 'prefix', ';' + prefix));
    const sample = button('sample', '预览示例 · ' + label, () => vscode.postMessage({ type: 'sample', id }));
    sample.append(icon('sample'));
    row.append(insert, sample);
    group.section.append(row);
    const keywords = [label, item.group, prefix, description, item.example].join(' ').toLowerCase();
    group.rows.push({ row, insert, keywords, prefix, mdxOnly, hint: description + '  ;' + prefix });
  }

  function filter() {
    const query = input.value.trim().toLowerCase();
    const byPrefix = /^[;；]/.test(query);
    const words = query.split(/\s+/);
    let total = 0;
    for (const [name, group] of groups) {
      let count = 0;
      for (const { row, keywords, prefix } of group.rows) {
        row.hidden = byPrefix ? !prefix.startsWith(query.slice(1)) : !words.every(word => keywords.includes(word));
        if (!row.hidden) count++;
      }
      group.count.textContent = count;
      group.section.hidden = !count;
      group.section.open = Boolean(query) || expanded.has(name);
      total += count;
    }
    list.scrollTop = 0;
    status.textContent = query ? '匹配 ' + total + ' 个片段' : insertionHelp();
    clear.hidden = !input.value;
    empty.hidden = total !== 0;
    remember();
  }

  input.addEventListener('input', filter);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      clear.click();
    }
    if (event.key === 'ArrowDown') {
      const first = list.querySelector('details[open]:not([hidden]) .row:not([hidden]) button:enabled');
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('message', ({ data }) => {
    if (data?.type !== 'state') return;
    const file = data.file;
    filename.textContent = file || '未打开笔记';
    filename.title = file || '打开 .md 或 .mdx 笔记后可插入片段';
    for (const [id, node] of actions) node.disabled = !file && id !== 'newNote';
    if (!groups.size) {
      data.catalog.forEach(addSnippet);
      filter();
    }
    // 切换笔记时只更新可用操作，保留滚动位置、键盘焦点和输入法状态。
    const isMdx = /\.mdx$/i.test(file);
    if (!input.value.trim()) status.textContent = insertionHelp();
    for (const { section, rows } of groups.values()) {
      section.classList.toggle('readonly', Boolean(file && !isMdx && rows.every(entry => entry.mdxOnly)));
      for (const { insert, mdxOnly, hint } of rows) {
        insert.disabled = !file || (mdxOnly && !isMdx);
        insert.title = !file ? '请先打开笔记' : insert.disabled ? '仅可在 .mdx 中插入' : hint;
      }
    }
  });
  vscode.postMessage({ type: 'ready' });
})();
