'use strict';

(() => {
  const api = acquireVsCodeApi();
  const script = document.currentScript;
  const $ = id => document.getElementById(id);
  const content = $('content');
  const state = api.getState() || {};
  const loading = new Map();
  const maps = new Map();
  let lastKey;
  let revision;
  let diagramId = 0;
  let fireConfetti;
  const send = (type, data = {}) => api.postMessage({ type, revision, ...data });

  function load(name) {
    if (!loading.has(name)) loading.set(name, new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.nonce = script.nonce;
      tag.src = script.dataset[name];
      tag.onload = resolve;
      tag.onerror = () => { loading.delete(name); reject(Error('无法加载 ' + name + '，请检查博客依赖。')); };
      document.head.appendChild(tag);
    }));
    return loading.get(name);
  }

  function setTheme() {
    const dark = document.body.matches('.vscode-dark,.vscode-high-contrast');
    const theme = state.theme ?? (dark ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
    $('theme').textContent = theme === 'dark' ? '浅色' : '深色';
    if (window.mermaid) {
      for (const node of content.querySelectorAll('[data-mermaid-source]')) {
        node.removeAttribute('data-drawn');
      }
      diagrams();
    }
  }
  $('theme').onclick = () => {
    state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    api.setState(state);
    setTheme();
  };
  new MutationObserver(setTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const scrollBinding = createScrollBinding(content, $('follow'), send);
  $('back').onclick = () => send('full');
  $('insert').onclick = () => send('insert');
  $('refresh').onclick = () => send('refresh');

  function decode(value) {
    return new TextDecoder().decode(Uint8Array.from(atob(value), ch => ch.charCodeAt(0)));
  }
  function showProblem(node, err) {
    const text = document.createElement('pre');
    text.className = 'diagram-error';
    text.textContent = err.message || String(err);
    node.replaceChildren(text);
  }
  async function diagram(node) {
    const id = String(++diagramId);
    node.dataset.drawn = id;
    try {
      if (node.matches('[data-mermaid-source]')) {
        await load('mermaid');
        if (!node.isConnected) return;
        window.mermaid.initialize({
          startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true,
          htmlLabels: false, theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'neutral',
        });
        const { svg } = await window.mermaid.render('diagram-' + id, decode(node.dataset.mermaidSource));
        if (node.isConnected && node.dataset.drawn === id) node.innerHTML = svg;
      } else {
        await load('d3');
        await load('map');
        if (!node.isConnected) return;
        const tree = JSON.parse(node.querySelector('[data-mindmap-tree]').textContent);
        function clean(branch) {
          branch.content = DOMPurify.sanitize(branch.content, { FORBID_TAGS: ['style', 'img', 'script'] });
          branch.children?.forEach(clean);
        }
        clean(tree);
        const svg = node.querySelector('.md3-mindmap__svg');
        const map = window.markmap.Markmap.create(svg, { duration: 0, autoFit: true, maxWidth: 300 }, tree);
        maps.set(node, map);
      }
    } catch (error) {
      if (node.isConnected) showProblem(node, error);
    }
  }
  // 折叠区和代码组必须展开后才有可测量的宽度。
  function diagrams() {
    for (const node of content.querySelectorAll('[data-mermaid-source],md3-mindmap')) {
      if (!node.dataset.drawn && node.getClientRects().length) void diagram(node);
    }
  }
  content.addEventListener('toggle', diagrams, true);
  function selectTab(tab) {
    const group = tab.closest('[data-code-group]');
    if (!group) return;
    scrollBinding.invalidate();
    const tabs = Array.from(group.querySelectorAll('[role=tab]'));
    const selected = tabs.indexOf(tab);
    tabs.forEach((item, i) => {
      const active = i === selected;
      item.setAttribute('aria-selected', String(active));
      item.dataset.active = String(active);
      item.tabIndex = active ? 0 : -1;
    });
    group.querySelectorAll('[role=tabpanel]').forEach((panel, i) => {
      panel.hidden = i !== selected;
      panel.dataset.active = String(!panel.hidden);
    });
  }
  function copy(button, text) {
    if (!text) return;
    send('copy', { text });
    button.dataset.copied = '';
    setTimeout(() => delete button.dataset.copied, 1100);
  }
  content.addEventListener('click', async event => {
    const anchor = event.target.closest('a');
    if (anchor) {
      event.preventDefault();
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('#')) {
        try { $(decodeURIComponent(href.slice(1)))?.scrollIntoView(); } catch { /* 非法转义 */ }
      } else if (href.startsWith('/docs/')) send('link', { href });
      else if (/^https?:\/\//i.test(href)) send('external', { href });
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('[role=tab]')) { selectTab(button); diagrams(); }
    if (button.matches('[data-code-copy]')) copy(button, button.closest('figure')?.querySelector('pre')?.textContent);
    if (button.matches('[data-math-copy]')) copy(button, button.parentElement.querySelector('annotation')?.textContent);
    if (button.matches('[data-mermaid-copy]')) {
      const src = button.closest('.md3-mermaid-card')?.querySelector('[data-mermaid-source]')?.dataset.mermaidSource;
      if (src) copy(button, decode(src));
    }
    const host = button.closest('md3-mindmap');
    const map = maps.get(host);
    if (map) {
      if (button.matches('[data-mindmap-fit]')) map.fit();
      if (button.matches('[data-mindmap-zoom-in]')) map.rescale(1.25);
      if (button.matches('[data-mindmap-zoom-out]')) map.rescale(0.8);
      if (button.matches('[data-mindmap-expand]')) {
        host.dataset.fullscreen = String(host.dataset.fullscreen !== 'true');
        requestAnimationFrame(() => map.fit());
      }
    }
    if (button.matches('.notes-switch')) button.setAttribute('aria-checked', String(button.getAttribute('aria-checked') !== 'true'));
    if (button.matches('[data-confetti]')) {
      await load('confetti');
      fireConfetti ??= window.confetti.create(null, { useWorker: false, resize: true });
      fireConfetti({
        disableForReducedMotion: true, particleCount: Math.min(300, Number(button.dataset.particleCount) || 100),
        spread: Number(button.dataset.spread), origin: { y: Number(button.dataset.originY) },
      });
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      for (const host of maps.keys()) host.dataset.fullscreen = 'false';
    }
    if (!event.target.matches('[role=tab]') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.target.parentElement.querySelectorAll('[role=tab]'));
    const next = tabs[(tabs.indexOf(event.target) + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
  content.addEventListener('dblclick', event => {
    if (event.target.closest('button,a,summary')) return;
    const line = Number(event.target.closest('[data-source-line]')?.dataset.sourceLine);
    if (line) send('source', { line });
  });
  // 只编辑图外文字时保留图表 DOM，避免反复布局，保留导图的缩放和折叠。
  function replaceContent(fragment, same) {
    const previous = new Map();
    const selector = '[data-mermaid-source],md3-mindmap';
    const key = el => el.dataset.mermaidSource ?? el.querySelector('[data-mindmap-tree]')?.textContent;
    if (same) {
      for (const old of content.querySelectorAll(selector)) {
        if (!old.querySelector('svg g')) continue;
        const id = key(old);
        if (!previous.has(id)) previous.set(id, []);
        previous.get(id).push(old);
      }
      for (const el of fragment.querySelectorAll(selector)) {
        const old = previous.get(key(el))?.shift();
        if (!old) continue;
        if (old.matches('md3-mindmap')) {
          old.dataset.sourceLine = el.dataset.sourceLine || '';
          old.querySelector('[data-mindmap-title]').textContent = el.querySelector('[data-mindmap-title]').textContent;
        }
        el.replaceWith(old);
      }
    }
    content.replaceChildren(fragment);
    for (const [node, map] of maps) {
      if (!node.isConnected) { map.destroy(); maps.delete(node); }
    }
  }

  function render(msg) {
    revision = msg.revision;
    const same = !!msg.key && lastKey === msg.key;
    const previousY = same ? window.scrollY : 0;
    $('back').hidden = msg.mode === 'preview' || !msg.hasEditor;
    $('insert').hidden = !!msg.error || msg.mode !== 'sample' || !msg.canInsert;
    $('problem').hidden = !msg.error;
    $('problem').textContent = msg.error ?? '';
    if (msg.error) {
      $('status').textContent = same ? '等待修正 · 保留上次预览' : '预览失败';
      if (!same) { replaceContent(document.createDocumentFragment(), false); $('title').textContent = ''; $('source').hidden = true; }
      scrollBinding.render(msg, previousY);
      return;
    }
    const open = new Set(Array.from(content.querySelectorAll('details[open]'), el => el.dataset.sourceLine));
    const tabs = Array.from(content.querySelectorAll('[role=tab][aria-selected=true]'), tab => tab.id);
    const sample = msg.mode === 'sample';
    $('status').textContent = sample ? '模板示例' : msg.mode === 'selection' ? '当前选区' : msg.draft ? '草稿 · 本地预览' : '实时预览';
    $('source').hidden = !sample;
    $('source').querySelector('pre').textContent = msg.source || '';
    $('title').textContent = msg.title;
    const fragment = DOMPurify.sanitize(msg.code, {
      RETURN_DOM_FRAGMENT: true, ADD_TAGS: ['md3-mindmap', 'annotation'],
      FORBID_TAGS: ['style', 'form', 'audio', 'video', 'source', 'iframe', 'object', 'embed'],
      FORBID_ATTR: ['src', 'srcset', 'formaction', 'action', 'autofocus'],
    });
    for (const img of fragment.querySelectorAll('img[data-local-image]')) {
      const uri = msg.images[Number(img.dataset.localImage)];
      if (uri) img.src = uri;
    }
    replaceContent(fragment, same);
    if (same) {
      for (const el of content.querySelectorAll('details[data-source-line]')) el.open = open.has(el.dataset.sourceLine);
      for (const id of tabs) if ($(id)?.matches('[role=tab]')) selectTab($(id));
    }
    lastKey = msg.key;
    diagrams();
    scrollBinding.render(msg, previousY);
  }
  window.addEventListener('message', ({ data }) => {
    if (data.type === 'render') render(data);
    if (data.type === 'binding') scrollBinding.binding(data);
    if (data.type === 'scroll' && revision === data.revision) scrollBinding.follow(data.line);
  });
  setTheme();
  send('ready');
})();
