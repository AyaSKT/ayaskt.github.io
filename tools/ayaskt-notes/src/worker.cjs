'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { createRequire } = require('node:module');
const { docs, assets, inside, isNote } = require('./project.cjs');

const root = process.cwd();
const base = path.join(root, docs);
const local = createRequire(path.join(root, 'package.json'));
const load = id => import(pathToFileURL(local.resolve(id)).href);
const realRoots = assets.map(dir => path.join(root, dir)).filter(dir => fs.existsSync(dir)).map(dir => fs.realpathSync(dir));
const core = Promise.all([load('@astrojs/markdown-remark'), load('./src/lib/doc-routes.ts'), load('./src/config/site.ts')]);
const cache = new Map();

function fallback(file) {
  const stem = path.parse(file).name;
  return stem === 'index' ? path.basename(path.dirname(file)) : stem;
}

async function index(files) {
  const [{ parseFrontmatter }, { docHref, sourceToRoute }, { sectionOrder }] = await core;
  files ??= (await fs.promises.readdir(base, { recursive: true }))
    .map(name => path.join(base, name)).filter(file => isNote(root, file));
  async function entry(file) {
    if (!isNote(root, file)) throw new Error('文件不在笔记目录。');
    const id = path.relative(base, file).split(path.sep).join('/');
    const href = docHref(sourceToRoute(file));
    const stat = await fs.promises.stat(file).catch(() => null);
    if (!stat?.isFile()) return { file, id, href, title: '', draft: false, data: {} };
    const key = stat.mtimeMs + '/' + stat.size;
    if (cache.get(file)?.key === key) return cache.get(file).value;
    const raw = await fs.promises.readFile(file, 'utf8');
    let meta;
    try { meta = parseFrontmatter(raw); }
    catch { return { file, id, href, title: fallback(file), draft: true, data: {} }; }
    const { frontmatter: data, content } = meta;
    // 批量选择链接只读开头的标题，不逐篇编译正文。
    const heading = content.trimStart().match(/^#\s+([^\n]+)/)?.[1].replace(/\s*\{#[^}]+\}\s*$/, '');
    const title = String(data.title || heading || fallback(file)).trim();
    const folder = id.split('/')[0];
    const section = sectionOrder.find(id => id === folder) ?? (sectionOrder.includes(data.section) ? data.section : 'notes');
    const value = { file, id, href, title, draft: data.draft === true, data: { order: 100, ...data, title, section } };
    cache.set(file, { key, value });
    return value;
  }
  const result = [];
  for (let i = 0; i < files.length; i += 16) result.push(...await Promise.all(files.slice(i, i + 16).map(entry)));
  return result;
}

function decode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

function imageFile(url, file) {
  if (!url || /^(?:[a-z]+:|\/\/|#)/i.test(url)) return;
  const src = decode(url.split(/[?#]/)[0]);
  if (!/\.(?:avif|bmp|gif|jpe?g|jfif|png|svg|webp|tiff?)$/i.test(src)) return;
  const candidates = src.startsWith('/')
    ? ['public', 'src/content/docs', 'src/assets', ''].map(dir => path.join(root, dir, src))
    : [path.resolve(path.dirname(file), src)];
  for (const candidate of candidates) {
    try {
      if (!inside(root, candidate)) continue;
      const real = fs.realpathSync(candidate);
      if (realRoots.some(dir => inside(dir, real)) && fs.statSync(real).isFile()) return real;
    } catch { /* 尝试下一种站内写法 */ }
  }
}

// 复用站点配置，只接管 MDX 的静态投影、Webview 图片与源码行号。
// 正文没有文件系统副本，也不进入 Astro 内容集合。
async function createRenderer(mdx) {
  const [{ unified }] = await core;
  const [{ default: config }, { visit, SKIP }, { takeDocTitle }] = await Promise.all([
    load('./astro.config.mjs'), load('unist-util-visit'), load('./src/plugins/remark-doc-title.ts'),
  ]);
  const options = config.markdown.processor.options;
  const plugins = [...options.remarkPlugins];
  if (mdx) plugins.unshift((await load('remark-mdx')).default);
  const lyrics = mdx && await load('./src/lib/lyrics.ts');
  const courseIndex = mdx && await load('./src/lib/course-index.ts');
  const buildLibrary = mdx && (await load('./src/lib/course-catalog.ts')).buildLibrary;
  function before(name, plugin) {
    const at = plugins.findIndex(p => (Array.isArray(p) ? p[0] : p).name === name);
    if (at < 0) throw new Error('博客插件配置已变更，未找到 ' + name);
    plugins.splice(at, 0, plugin);
  }
  before('remarkDocTitle', () => (tree, file) => {
    const meta = file.data.astro.frontmatter;
    meta.pageTitle = meta.title || takeDocTitle({ ...tree, children: [...tree.children] }) || fallback(file.path);
    meta.images = [];
    meta.issues = [];
    const ids = new Set();
    visit(tree, node => {
      const id = node.type === 'heading' && node.data?.hProperties?.id;
      if (id && ids.has(id)) {
        throw Object.assign(new Error('重复的标题锚点 #' + id), { line: node.position.start.line });
      }
      if (id) ids.add(id);
      if (node.type !== 'link' && node.type !== 'definition') return;
      const ref = decode(node.url.split(/[?#]/)[0]);
      if (/^(?:[a-z]+:|\/)/i.test(ref) || !/\.mdx?$/i.test(ref)) return;
      const target = path.resolve(path.dirname(file.path), ref);
      if (!isNote(root, target) || !fs.existsSync(target)) {
        meta.issues.push({ line: node.position?.start.line, message: '找不到笔记 ' + ref });
      }
    });
  });
  before('remarkMd3Directives', () => async (tree, file) => {
    const meta = file.data.astro.frontmatter;
    if (mdx) await require('./mdx.cjs').projectComponents(tree, file, {
      lyrics, index, courseIndex, buildLibrary,
      warn: (node, message) => meta.issues.push({ line: node.position?.start.line, message }),
    });
    // 自定义容器、图表会替换整个语法节点，先记住源位置。
    file.data.positions = tree.children.map(node => node.position);
  });
  plugins.push(() => (tree, file) => {
    tree.children.forEach((node, i) => { node.position ??= file.data.positions[i]; });
    // Shiki、KaTeX 和表格插件会生成不带位置的新外层节点。
    const lines = file.data.lines = { code: [], math: [], table: [] };
    visit(tree, node => {
      if (Object.hasOwn(lines, node.type)) lines[node.type].push(node.position?.start.line);
    });
  });
  function webview() {
    return (tree, file) => {
      const meta = file.data.astro.frontmatter;
      for (const message of file.messages) {
        if (message.source === 'rehype-katex') meta.issues.push({
          line: message.line ?? message.ancestors?.findLast(n => n.position)?.position.start.line,
          message: message.cause?.message || '公式无法排版。',
        });
      }
      file.data.astro.localImagePaths = [];
      file.data.astro.remoteImagePaths = [];
      visit(tree, 'element', node => {
        const props = node.properties;
        if (node.position && /^(p|h[1-6]|li|tr|div|aside|details|figure|blockquote|md3-mindmap)$/.test(node.tagName)) {
          props.dataSourceLine = node.position.start.line;
        }
        const classes = props.className || [];
        if (classes.includes('md3-code-block')) props.dataSourceLine = file.data.lines.code.shift();
        if (classes.includes('katex-display')) props.dataSourceLine = file.data.lines.math.shift();
        if (classes.includes('md3-table-wrap')) props.dataSourceLine = file.data.lines.table.shift();
        if (node.tagName === 'img') {
          const src = String(props.src || '');
          const image = imageFile(src, file.path);
          if (image) props.dataLocalImage = meta.images.push(image) - 1;
          else if (!/^(?:[a-z]+:|\/\/)/i.test(src)) meta.issues.push({
            line: node.position?.start.line, message: '找不到可预览的站内图片 ' + src,
          });
          else props.alt = '[外链图片] ' + (props.alt || '');
          delete props.src;
          delete props.srcSet;
        }
        if (props.className?.includes('katex')) return SKIP;
      });
    };
  }
  return unified({ ...options, remarkPlugins: plugins, rehypePlugins: [...options.rehypePlugins, webview] })
    .createRenderer(config.markdown);
}

const renderers = new Map();
async function render({ file, source, mdx = /\.mdx$/i.test(file) }) {
  if (!isNote(root, file)) throw new Error('请选择笔记目录下的 .md 或 .mdx 文件。');
  const [{ parseFrontmatter }] = await core;
  try {
    const { content, frontmatter } = parseFrontmatter(source, { frontmatter: 'empty-with-lines' });
    if (!renderers.has(mdx)) renderers.set(mdx, createRenderer(mdx));
    const renderer = await renderers.get(mdx);
    const { code, metadata } = await renderer.render(content, { frontmatter, fileURL: pathToFileURL(file) });
    const { pageTitle, draft, issues, images } = metadata.frontmatter;
    return { code, title: String(pageTitle), draft: draft === true, issues, images };
  } catch (err) {
    const line = err.line || err.linePos?.[0]?.line || err.position?.start?.line || 1;
    const message = (err.reason || err.message).replace(/^Failed to parse Markdown file .*?\n/, '');
    return { error: message, issues: [{ line, message, error: true }] };
  }
}

process.on('message', async msg => {
  try {
    const result = msg.op === 'index' ? await index(msg.files) : await render(msg);
    process.send({ id: msg.id, result });
  } catch (err) {
    process.send({ id: msg.id, error: err.message });
  }
});
process.on('disconnect', () => process.exit());
