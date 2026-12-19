import assert from 'node:assert/strict';
import { test } from 'node:test';
import { access, readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';
import { site } from '../../src/config/site.ts';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { courses } from '../../src/data/courses.ts';

/**
 * 全站迁移的构建回归。用源文件和手写课纲交叉核对静态产物，新增笔记时无需修改篇数快照。
 * 每个用例验证一条迁移契约（页面规模、标签解析、课程作用域、导航轨、时间线、搜索索引）。
 */
const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

async function readDist(relative) {
  return readFile(join(DIST, relative), 'utf8');
}

async function page(relative) {
  return readDist(join(relative, 'index.html'));
}

/** 递归收集 dist 下所有 HTML，跨页断言靠它保持一次遍历。 */
async function collectHtml(directory = DIST) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectHtml(full)));
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

let pagesPromise;

/** 全站页面只读一次；每个用例复用同一份内存快照。 */
function allPages() {
  pagesPromise ??= collectHtml().then((files) =>
    Promise.all(files.map(async (file) => ({ file, html: await readFile(file, 'utf8') }))),
  );
  return pagesPromise;
}

/** 按起止标记切一段 HTML：任一端缺失就返回空串，让对空切片的断言把选择器写错暴露出来。 */
function sliceRegion(html, startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  if (start === -1) return '';
  const end = html.indexOf(endMarker, start + startMarker.length);
  return end === -1 ? '' : html.slice(start, end);
}

// Astro 可能把持久化标记放在 class 之前。
function sidebarOf(html) {
  return html.match(/<aside\b[^>]*\bclass="docs-sidebar"[^>]*>[\s\S]*?<\/aside>/)?.[0] ?? '';
}

async function exists(relative) {
  try {
    await access(join(DIST, relative));
    return true;
  } catch {
    return false;
  }
}

/** 示范页：内容源迁移完成后仍必须与课程页共存。 */
const DEMO_PAGES = [
  'docs/getting-started',
  'docs/guide',
  'docs/guide/architecture',
  'docs/notes',
  'docs/syntax',
  'docs/syntax/academic-containers',
  'docs/syntax/course-index',
  'docs/syntax/interactive-mdx',
  'docs/syntax/markdown-guide',
  'docs/syntax/mindmap',
  'docs/syntax/music-player',
  'docs/syntax/native-components',
];

const DOCS = fileURLToPath(new URL('../../src/content/docs/', import.meta.url));
const COURSE_INDEX = /^(year[34]|early)\/[^/]+\/index\.mdx?$/i;
const INDEX_FILE = /(^|\/)index\.mdx?$/i;
const OLD_MS = /^early\/ms\/b4p[1-4]\.md$/;
const search = JSON.parse(await readDist('search-index.json'));
const byId = new Map(search.map((entry) => [entry.id, entry]));
const sources = new Map();
for (const path of await readdir(DOCS, { recursive: true })) {
  const id = path.replaceAll('\\', '/');
  if (!/\.mdx?$/.test(id) || /(^|\/)(?:\.|attachments\/)/.test(id)) continue;
  const { frontmatter } = parseFrontmatter(await readFile(join(DOCS, path), 'utf8'));
  sources.set(id, frontmatter);
}

// 首篇讲义可自动创建课程首页，索引中也会有这些虚拟文档。
const coursePages = search.filter(({ id }) => COURSE_INDEX.test(id));
const libraryPages = [
  ...coursePages,
  ...courses.filter(({ section }) => section === 'misc').map(({ landingId }) => byId.get(landingId)),
];
const publishedNotes = search.filter(({ id, section }) => {
  const data = sources.get(id);
  return ['year3', 'year4', 'early', 'notes'].includes(section) && !INDEX_FILE.test(id)
    && !data?.legacy && !data?.stub && !/^(year[34]|early)\/[^/]+\/legacy\//.test(id);
});

function notesFor(landing) {
  return publishedNotes.filter(({ section, href }) =>
    landing === '/docs/notes' ? section === 'notes' : href.startsWith(landing + '/'));
}

// 站外入口只出现在导航轨岛的序列化 props 中。地址与数量随课纲变化。
const externalLinks = courses.flatMap(course => course.externalLinks ?? []);

test('所有发布的 Markdown、搜索词条与静态页面一一对应，草稿不会上线', async () => {
  assert.equal(byId.size, search.length, '搜索索引中出现重复文档 id');
  for (const entry of publishedNotes) {
    if (/^(year[34]|early)\/[^/]+\//.test(entry.id)) {
      assert.ok(coursePages.some(({ href }) => entry.href.startsWith(href + '/')), `${entry.id} 缺少课程首页`);
    }
  }
  for (const [id, data] of sources) {
    // 同目录已有正式讲义时，草稿首页可能被同路径的自动目录替代。
    if (data.draft && COURSE_INDEX.test(id) && byId.has(id)) {
      assert.equal(byId.get(id).body, '', `${id} 的草稿正文进入了索引`);
      continue;
    }
    assert.equal(byId.has(id), data.draft !== true, id);
  }
  for (const { id } of search) {
    if (!sources.has(id)) assert.match(id, COURSE_INDEX, '无源文件的页面应为自动生成的课程首页');
    const folder = id.split('/')[0];
    if (['year3', 'year4', 'early', 'notes'].includes(folder)) assert.equal(byId.get(id).section, folder, id);
  }
  const docsPages = await collectHtml(join(DIST, 'docs'));
  assert.deepEqual(docsPages.map((file) => relative(DIST, file).replaceAll('\\', '/')).sort(),
    search.map(({ href }) => href.slice(1) + '/index.html').sort());

  for (const relative of DEMO_PAGES) {
    assert.ok(await exists(join(relative, 'index.html')), `示范页 /${relative.replace(/^docs\//, '')} 没有产物`);
  }
  for (const { landingId } of courses) assert.ok(byId.has(landingId), `缺少原有落地页 ${landingId}`);
});

test('全站不再残留未解析的组件标签与冒号指令正文', async () => {
  // 只抓“原样落到 HTML 里的 JSX 标签”：自定义元素 md3-* 与代码块里的转义写法都不算。
  const unresolved = /<(LyricCover|LyricCard|LyricLine|SongCard|CourseIndex|Mindmap|Confetti|confetti)[\s/>]/;
  const directive = /<p>:::(?:definition|stem|solution)/;
  for (const { file, html } of await allPages()) {
    const tag = unresolved.exec(html);
    assert.equal(tag, null, `${file} 残留未解析标签 <${tag?.[1] ?? ''}>`);
    assert.equal(directive.test(html), false, `${file} 把学术容器的 ::: 指令当正文输出`);
  }
});

test('每个文档页恰好只有一个 H1', async () => {
  const docsRoot = join(DIST, 'docs');
  let checked = 0;
  for (const { file, html } of await allPages()) {
    if (!file.startsWith(docsRoot)) continue;
    checked += 1;
    const count = (html.match(/<h1(?=[\s>])/g) ?? []).length;
    assert.equal(count, 1, `${file} 有 ${count} 个 <h1>，应该恰好 1 个`);
  }
  assert.equal(checked, search.length);
});

test('图片产物是带真实魔数的 WebP，且全站没有缩略图残留', async () => {
  const astroDir = join(DIST, '_astro');
  const webps = (await readdir(astroDir, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.webp'))
    .map((entry) => entry.name)
    .sort();
  assert.ok(webps.length >= 20, `dist/_astro 里只有 ${webps.length} 个 webp 文件，少于 20 个`);

  // 抽样前 12 个（按文件名排序，构建稳定）核对 RIFF/WEBP 魔数，避免只看扩展名。
  for (const name of webps.slice(0, 12)) {
    const buffer = await readFile(join(astroDir, name));
    assert.equal(buffer.subarray(0, 4).toString('latin1'), 'RIFF', `${name} 不是 RIFF 容器`);
    assert.equal(buffer.subarray(8, 12).toString('latin1'), 'WEBP', `${name} 的 8..12 字节不是 WEBP`);
  }

  assert.equal(
    webps.some((name) => name.includes('.thumb.webp')),
    false,
    'dist/_astro 里不应生成 .thumb.webp 缩略图产物',
  );

  // 检查 HTML 属性与 CSS url() 中的资源引用，不误伤更新日志正文里对旧机制的文字描述。
  const thumbRef = /(?:src|href|srcset|poster)\s*=\s*["'][^"']*\.thumb\.webp|url\(\s*["']?[^)"']*\.thumb\.webp/i;
  for (const { file, html } of await allPages()) {
    assert.equal(thumbRef.test(html), false, `${file} 仍在引用 .thumb.webp 缩略图资源`);
  }
});

test('课程作用域侧边栏只铺本课程，不串到别的学年', async () => {
  const adc = sidebarOf(await page('docs/year4/adc/lecture-11'));
  assert.ok(adc.length > 0, '/docs/year4/adc/lecture-11 的侧栏切片为空：选择器 aside.docs-sidebar 没命中');
  assert.ok(adc.includes('/docs/year4/adc/lecture-'), '/docs/year4/adc/lecture-11 的侧栏没有本课程讲义链接');
  for (const foreign of ['/docs/year3/dsp/', '/docs/year3/emft/', '/docs/early/cad/']) {
    assert.ok(!adc.includes(foreign), `/docs/year4/adc/lecture-11 的侧栏串到了别的课程：${foreign}`);
  }

  // legacy 目录存在独立页面，侧栏必须展开它自己的子讲义。
  const legacyHtml = await page('docs/year3/cps/legacy');
  const legacy = sidebarOf(legacyHtml);
  assert.ok(legacy.length > 0, '/docs/year3/cps/legacy 的侧栏切片为空：选择器 aside.docs-sidebar 没命中');
  assert.ok(legacy.includes('/docs/year3/cps/legacy/'), '/docs/year3/cps/legacy 的侧栏没有 legacy 子讲义链接');

  const ms = sidebarOf(await page('docs/early/ms'));
  assert.ok(ms.length > 0, '/docs/early/ms 的侧栏切片为空：选择器 aside.docs-sidebar 没命中');
  for (const part of ['b4p1', 'b4p2', 'b4p3', 'b4p4']) {
    assert.ok(ms.includes(`/docs/early/ms/${part}`), `/docs/early/ms 的侧栏缺少 ${part} 的链接`);
  }
});

test('同一课纲复用桌面侧栏，跨课更换，移动抽屉保留每页的真实选中项', async () => {
  async function sidebarKey(route) {
    const $ = load(await page(route));
    const key = $('aside.docs-sidebar').attr('data-astro-transition-persist');
    assert.ok(key, route);
    assert.ok($('.docs-layout').attr('data-doc-id'), route);
    assert.equal($('.docs-drawer [aria-current="page"]').attr('href'), '/' + route);
    assert.equal($('.docs-drawer[data-astro-transition-persist]').length, 0);
    return key;
  }
  const landing = await sidebarKey('docs/year4/adc');
  assert.equal(await sidebarKey('docs/year4/adc/lecture-11'), landing);
  assert.notEqual(await sidebarKey('docs/year4/cc'), landing);
});

test('讲义和独立笔记在各自首页与桌面、移动目录各出现一次，保留手写课纲的中文标题', async () => {
  const labels = new Map();
  function collectLabels(nodes) {
    for (const node of nodes) {
      if (node.kind === 'group') collectLabels(node.children);
      else if (node.label) labels.set(node.id, node.label);
    }
  }
  for (const course of courses) collectLabels(course.children);

  for (const { href } of [...coursePages, { href: '/docs/notes' }]) {
    const $ = load(await page(href));
    const links = (selector) => $(selector).toArray().map((el) => {
      const link = $(el);
      link.find('small').remove(); // 徽标不是目录标题的一部分。
      return [link.attr('href'), link.text().trim()];
    });
    const desktop = links('aside.docs-sidebar a');
    assert.deepEqual(links('.docs-drawer a'), desktop, href);
    const notes = notesFor(href);
    const expected = notes.map((entry) => entry.href).sort();
    const cards = $('.docs-prose-body .md3-course-index__card').toArray().map((el) => $(el).attr('href'));
    assert.deepEqual(cards.sort(), expected, href + ' 目录卡片缺失或重复');
    for (const { id, href: target } of notes) {
      const matches = desktop.filter(([path]) => path === target);
      assert.equal(matches.length, 1, target);
      const label = matches[0][1];
      assert.ok(label, target);
      if (labels.has(id)) {
        assert.match(label, /\p{Script=Han}/u, target);
        assert.equal(label, labels.get(id), target);
      }
    }
  }
  const adc = load(await page('docs/year4/adc/lecture-11'));
  assert.equal(adc('aside.docs-sidebar [aria-current="page"]').text().trim(), '11 解调与检测');
  assert.equal(adc('h1').text(), '11 Demodulation and Detection');
});

test('WSN 在书架显示缩写，双端目录保留首页顺序与合讲编号，检索使用贪心', async () => {
  const home = load(await page(''));
  assert.equal(home('#library a[href="/docs/year4/wsn"] h3').text().trim(), '无线传感器网络 WSN');
  const $ = load(await page('docs/year4/wsn'));
  const groups = $('.md3-course-index__group').toArray();
  for (const nav of ['.docs-sidebar', '.docs-drawer']) {
    const parts = $(nav).find('.docs-sidebar-folder-btn').filter((_, el) => /^Part \d+ /.test($(el).text()));
    assert.ok(parts.length >= 3);
    for (const [i, button] of parts.toArray().entries()) {
      const group = groups[i];
      const heading = $(group).find('.md3-course-index__group-title').text();
      const part = $(button).closest('li');
      assert.equal($(button).text(), `Part ${i + 1} ${heading}`);
      const hrefs = links => links.map((_, link) => $(link).attr('href')).get();
      assert.deepEqual(hrefs(part.find('a')), hrefs($(group).find('a')));
    }
    assert.deepEqual($(nav).find('.docs-sidebar-number').slice(0, 4).map((_, el) => $(el).text().trim()).get(),
      ['1–2', '3–4', '5–6', '7']);
  }
  assert.match(byId.get('year4/wsn/lecture-11.md').body, /贪心转发/);
  for (const entry of search.filter(entry => entry.id.startsWith('year4/wsn/'))) {
    assert.doesNotMatch(JSON.stringify(entry), /贪婪/);
  }
});

test('课程导航首次渲染时全部展开，课程总览与空的占位组不占一层', async () => {
  const html = await page('docs/year3/epmf/block-4/lecture-16');
  for (const nav of [sidebarOf(html), sliceRegion(html, '<dialog class="docs-drawer', '</dialog>')]) {
    assert.match(nav, /href="\/docs\/year3\/epmf\/block-1\/lecture-1"/);
    assert.match(nav, /href="\/docs\/year3\/epmf\/block-4\/lecture-16"/);
    assert.doesNotMatch(nav, /href="\/docs\/year3\/epmf\/block-3\/(block-3-additional-reading|course-revisit)"|aria-expanded="false"/);
    assert.doesNotMatch(nav, /aria-label="收起[^"]*课程总览"/);
  }
  assert.doesNotMatch(sliceRegion(html, '<nav class="docs-breadcrumb"', '</nav>'), /课程总览/);
});

test('笔记页保留搜索元数据，章节索引跳过自身，正文列表保留原样', async () => {
  const html = await page('docs/year3/emft/emft-chapter-5');
  assert.match(html, /<meta name="description" content="[^"]+"/);
  const header = sliceRegion(html, '<header class="md3-article-header"', '</header>');
  assert.match(header, /class="docs-meta"/);
  assert.doesNotMatch(header, /<p>/);
  assert.match(html, /<ul class="docs-chapter-index">\s*<li><a href="#5-1-/);
  assert.match(html, /<ul>\s*<li><a href="#5-2-1-/);
  const epmf = await page('docs/year3/epmf/block-4/lecture-16');
  assert.match(epmf, /<ul class="docs-chapter-index">\s*<li><a href="#lec-16-/);
});

test('导航轨包含所有课程、独立笔记与外链，一级项与配置一致且高亮跟随当前页', async () => {
  // 二级面板在 SSR 时刻意不渲染（renderedGroupId 初始为 null），课程与外链只存在于岛的 props JSON；
  // 该 JSON 里的引号被转义成 &quot;、布尔值序列化成 [0,true]，因此外链标记按真实序列化写法匹配。
  const railOf = (html) => {
    const rail = sliceRegion(html, 'data-md3-rail', '</astro-island>');
    assert.ok(rail.length > 0, '导航轨区域为空：data-md3-rail 到 </astro-island> 之间没有内容');
    return rail;
  };
  const tabsOf = (rail) => {
    const tabs = sliceRegion(rail, 'class="md3-rail-tabs"', '</nav>');
    assert.ok(tabs.length > 0, '导航轨里没有 md3-rail-tabs 区域');
    return tabs;
  };
  const externalTrue = (html) => (html.match(/(?:&quot;|")external(?:&quot;|"):(?:\[0,)?true/g) ?? []).length;
  /** 高亮只落在当前一级项上：按 tab 切片，找含 md3-rail-tab__highlight 的那一项。 */
  const highlightedTab = (tabs) => {
    const chunks = tabs.split('class="md3-rail-tab"').slice(1);
    const hits = chunks.filter((chunk) => chunk.includes('md3-rail-tab__highlight'));
    assert.equal(hits.length, 1, `高亮 tab 有 ${hits.length} 个，应该恰好 1 个`);
    return {
      aria: /aria-label="([^"]+)"/.exec(hits[0])?.[1] ?? '',
      text: /md3-rail-tab__label">([^<]*)</.exec(hits[0])?.[1] ?? '',
    };
  };

  const cases = [
    ['/', await readDist('index.html'), '首页'],
    ['/docs/year4/adc/lecture-11', await page('docs/year4/adc/lecture-11'), '第四年'],
    ['/docs/notes', await page('docs/notes'), '杂项'],
  ];

  for (const [name, html, expectedTab] of cases) {
    const rail = railOf(html);
    for (const { href } of [...libraryPages, { href: '/docs/notes' }]) {
      assert.ok(rail.includes(href), `${name} 的导航轨缺少落地页入口 ${href}`);
    }
    for (const { href } of externalLinks) {
      assert.ok(rail.includes(href.replaceAll('&', '&amp;')), `${name} 的导航轨缺少课程外链 ${href}`);
    }
    assert.equal(externalTrue(rail), externalLinks.length, `${name} 的导航轨外链标记与课纲不符`);

    const tabs = tabsOf(rail);
    assert.equal((tabs.match(/md3-rail-tab"/g) ?? []).length, site.navigation.length, `${name} 的一级导航与配置不符`);
    const { aria, text } = highlightedTab(tabs);
    assert.equal(aria, expectedTab, `${name} 高亮 tab 的 aria-label 是「${aria}」，应为「${expectedTab}」`);
    assert.equal(text, expectedTab, `${name} 高亮 tab 的可见文字是「${text}」，应为「${expectedTab}」`);
  }
});

test('课程 README 释放右栏，具体讲义与非课程页保留本页目录', async () => {
  for (const relative of [...coursePages.map(({ href }) => href), '/docs/year3/cps/legacy']) {
    const html = await page(relative);
    assert.match(html, /data-course-landing/, relative);
    assert.doesNotMatch(html, /<aside class="docs-toc"|data-md3-toc/, relative);
  }
  for (const relative of ['docs/year4/adc/lecture-1', 'docs/misc/golden-songs/hitchcock', 'docs/syntax/course-index']) {
    const html = await page(relative);
    assert.match(html, /<aside class="docs-toc"/, relative);
    assert.doesNotMatch(html, /<div class="docs-layout"[^>]*data-course-landing/, relative);
  }
});

test('课程索引页齐备且不渲染文档元信息块', async () => {
  const adc = await page('docs/year4/adc');
  const title = load(adc)('.display-title--page');
  assert.equal(title.find('.display-title__latin[aria-hidden="true"]').text(), 'ADC');
  assert.equal(title.find('h1').attr('aria-label'), '高阶数字通信 Advanced Digital Communication');
  assert.equal(title.find('h1 .display-title__char').text(), '高阶数字通信');
  assert.equal(title.find('h1 .display-title__subtitle[lang="en"]').text(), 'Advanced Digital Communication');
  assert.match(adc, /<p class="docs-subtitle">UESTC4028 \/ UESTCHN4001<\/p>/);
  assert.ok(adc.includes('md3-course-index__card'), '/docs/year4/adc 缺少课程索引卡片');
  assert.ok(adc.includes('Lecture 01'), '/docs/year4/adc 的课程索引缺少 Lecture 01 编号');
  assert.ok(adc.includes('md3-course-index__media'), '/docs/year4/adc 缺少全出血封面位');
  assert.doesNotMatch(adc, /md3-course-index__(scrim|preview)/);
  const timeline = await page('timeline');
  assert.match(timeline, /timeline-card__cover/);
  assert.doesNotMatch(timeline, /timeline-card__scrim/);
  assert.ok(!adc.includes('class="docs-meta"'), '/docs/year4/adc 设了 docMeta: false 却仍渲染元信息块');

  const cc = await page('docs/year4/cc');
  assert.ok(cc.includes('md3-course-index__card'), '/docs/year4/cc 缺少课程索引卡片');
  assert.ok(cc.includes('Lecture 01'), '/docs/year4/cc 的课程索引缺少 Lecture 01 编号');
  assert.ok(cc.includes('md3-course-index__seal'), '/docs/year4/cc 用了 hideCover 却没有序号印章');
  assert.ok(!cc.includes('md3-course-index__media'), '/docs/year4/cc 用了 hideCover 却仍输出封面位');
  assert.ok(!cc.includes('class="docs-meta"'), '/docs/year4/cc 设了 docMeta: false 却仍渲染元信息块');
});

test('公式、学术容器、表格与导图在迁移页里正常渲染', async () => {
  const epmf = await page('docs/year3/epmf/block-1/lecture-3');
  assert.ok(epmf.includes('katex'), '/docs/year3/epmf/block-1/lecture-3 的公式没有交给 KaTeX 渲染');
  assert.ok(epmf.includes('data-academic="definition"'), '/docs/year3/epmf/block-1/lecture-3 缺少定义容器');

  const ccd = await page('docs/year3/ccd/part-2/ccd-lecture-8-lc-circuits-and-matching-networks');
  assert.ok(ccd.includes('katex'), 'CCD 第 8 讲的公式没有交给 KaTeX 渲染');
  assert.ok(ccd.includes('<table'), 'CCD 第 8 讲的 Markdown 表格没有编译成 table');

  const mindmap = await page('docs/year3/epmf/block-3/mindmap');
  assert.ok(mindmap.includes('<md3-mindmap'), '/docs/year3/epmf/block-3/mindmap 缺少 md3-mindmap 元素');
});

test('金曲页的 SongCard 岛隔离，普通讲义不加载歌曲卡', async () => {
  for (const relative of ['docs/misc/golden-songs/hitchcock', 'docs/misc/golden-songs/shuki']) {
    const html = await page(relative);
    assert.ok(html.includes('SongCardReact'), `${relative} 缺少 SongCardReact 岛入口`);
    assert.ok(html.includes('<md3-lyric-card'), `${relative} 缺少 md3-lyric-card 自定义元素`);
  }
  for (const relative of ['docs/year4/adc/lecture-11', 'docs/year3/dsp/dsp-chapter-2']) {
    const html = await page(relative);
    assert.ok(!html.includes('SongCardReact'), `${relative} 意外加载了 SongCardReact 岛`);
  }
});

test('更新日志目录只到 H2，版本标题保留而 H3 小节被裁掉', async () => {
  // DocsToc 在 SSR 里只序列化 depth ≥ 2 且 depth ≤ tocMaxDepth(2) 的标题，H3 的「新增 / 修复」不进入目录。
  const changelog = await page('docs/misc/changelog');
  const toc = sliceRegion(changelog, '<aside class="docs-toc"', '</aside>');
  assert.ok(toc.length > 0, '/docs/misc/changelog 的目录切片为空：选择器 aside.docs-toc 没命中');
  assert.ok(toc.includes('V7.2.1'), '/docs/misc/changelog 的目录缺少 H2 版本标题 V7.2.1');
  assert.ok(!toc.includes('新增'), '/docs/misc/changelog 的目录仍收录 H3「新增」');
  assert.ok(!toc.includes('修复'), '/docs/misc/changelog 的目录仍收录 H3「修复」');
});

test('时间线收录每篇正式笔记且不重复，统计与正文一致', async () => {
  const $ = load(await page('timeline'));
  const expected = publishedNotes.filter(({ id }) => !OLD_MS.test(id));
  const links = $('.timeline-notes__item').toArray().map((item) => $(item).attr('href'));
  assert.deepEqual(links.sort(), expected.map(({ href }) => href).sort(), '时间线漏收、重复收录或误收了文档');

  const entries = $('article.timeline-card');
  const coursesInTimeline = coursePages.filter((course) =>
    expected.some(({ href }) => href.startsWith(course.href + '/')));
  const months = new Set(entries.map((_, el) => $(el).attr('data-period')).get());
  assert.deepEqual($('.timeline-page__stats dd').map((_, el) => Number($(el).text())).get(),
    [entries.length, expected.length, coursesInTimeline.length, months.size]);
  assert.match($('.timeline-card__note').text(), /呼唤春日的暴风雨/);
  const titles = $('.timeline-card__title');
  for (const [name, code] of [['移动通信', 'MC'], ['通信原理与系统', 'CPS'], ['工程项目管理与财务', 'EPM&F']]) {
    const title = titles.filter((_, el) => $(el).text() === `${name} ${code}`).first();
    assert.equal(title.find('.timeline-card__code').text().trim(), code, name);
  }
  const date = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai' });
  for (const time of $('.timeline-notes time')) {
    assert.equal($(time).text(), date.format(new Date($(time).attr('datetime'))).replace('/', '.'));
  }
});

test('近期更新展示时间线前四组，主卡链接组内最新三篇，书架列出所有课程', async () => {
  const home = await readDist('index.html');
  const $ = load(home);
  const recent = $('[data-home-recent]');
  const timeline = load(await page('timeline'));
  const groups = timeline('article.timeline-card').slice(0, 4);
  assert.equal(recent.find('h2').attr('aria-label'), '近期更新');
  assert.equal(recent.find('.home-section__link[href="/timeline"]').text(), `全部 ${timeline('.timeline-notes__item').length} 篇 →`);
  assert.equal(recent.find('.md3-shape-morph, a a, [href^="/docs/year3/cps/legacy/"]').length, 0);
  assert.equal(recent.find('[tabindex], [aria-hidden="true"][href]').length, 0);
  assert.equal(recent.find('article.home-update--lead').length, 1);
  assert.equal(recent.find('.home-recent__rest > a.home-update').length, groups.length - 1);
  const updates = recent.find('.home-update');
  assert.equal(updates.length, groups.length);
  for (let i = 0; i < updates.length; i++) {
    const card = updates.eq(i);
    const group = groups.eq(i);
    const notes = group.find('.timeline-notes__item').toArray().map((item) => ({
      href: timeline(item).attr('href'),
      title: timeline(item).find('.timeline-notes__title').text(),
      updated: Date.parse(timeline(item).find('time').attr('datetime')),
    })).sort((a, b) => b.updated - a.updated);
    assert.equal(card.find('.home-update__body > h3:first-child').length, 1);
    const course = card.find('.home-update__title > span').toArray().map((span) => $(span).text()).join(' ');
    assert.equal(course, group.find('.timeline-card__title').text());
    const landing = coursePages.find((page) => notes.every((note) => note.href.startsWith(page.href + '/')));
    const target = landing?.href ?? notes[0].href;
    if (i > 0) {
      assert.equal(card.attr('href'), target);
      assert.equal(card.find('.home-update__more').text(), notes.length + ' 篇笔记 →');
      assert.equal(card.find('.home-update__stage').text(), group.find('.timeline-card__stage').text());
      continue;
    }
    assert.equal(card.find('h3 a').attr('href'), target);
    const count = Math.min(3, notes.length);
    const remaining = notes.length - count;
    assert.equal(card.find('.home-update__more').text(), remaining ? `另外 ${remaining} 篇 →` : '');
    assert.equal(card.find('a').length, 1 + count);
    const stage = [group.find('.timeline-card__stage').text(), group.find('.timeline-card__note span').text()];
    assert.equal(card.find('.home-update__stage').text(), stage.filter(Boolean).join(' · '));
    const links = card.find('.home-update__notes li > a');
    assert.equal(links.length, count);
    for (const [j, { href, title, updated }] of notes.slice(0, 3).entries()) {
      const link = links.eq(j);
      assert.equal(link.attr('href'), href);
      assert.equal(link.find('span').text(), title);
      const footer = sliceRegion(await page(href), 'class="docs-article-footer"', '</footer>');
      assert.equal(Date.parse(footer.match(/<time datetime="([^"]+)"/)?.[1]), updated, href);
      const day = new Date(updated + 8 * 3600_000).toISOString().slice(0, 10);
      assert.equal(link.find('time').attr('datetime'), day);
      assert.equal(link.find('time').text(), day.slice(5).replace('-', '.'));
    }
  }

  const library = sliceRegion(home, 'id="library"', '</section>');
  assert.match(library, /GlassHomeLibraryFilter/);
  const cards = $('#library a.home-note[data-home-note]').toArray();
  assert.deepEqual(cards.map((node) => $(node).attr('href')).sort(), libraryPages.map(({ href }) => href).sort());
  for (const card of cards) {
    const href = $(card).attr('href');
    assert.equal($(card).attr('data-home-note'), href.split('/')[2], `${href} 分区错误`);
    if (!href.startsWith('/docs/misc/')) {
      const count = $(card).find('.home-note__stats').text().match(/(\d+) 篇讲义/);
      assert.equal(Number(count?.[1]), notesFor(href).length, `${href} 书架计数与课程不符`);
    }
  }
  assert.doesNotMatch(library, /md3-shape-morph/);
});

test('搜索索引覆盖全站', async () => {
  const index = search;
  assert.ok(Array.isArray(index), 'dist/search-index.json 不是数组');
  assert.ok(index.length > 0);

  const adc = index.find((entry) => entry.id === 'year4/adc/lecture-11.mdx');
  assert.ok(adc, '搜索索引缺少 year4/adc/lecture-11.mdx');
  assert.ok(
    adc.body.includes('解调') || adc.body.includes('Demodulation'),
    'year4/adc/lecture-11.mdx 的正文没有进入搜索索引',
  );

  const changelog = index.find((entry) => entry.id === 'misc/changelog.md');
  assert.ok(changelog, '搜索索引缺少 misc/changelog.md');
  assert.ok(changelog.body.length <= 6000, `misc/changelog.md 的正文有 ${changelog.body.length} 字符，超过 6000 上限`);
});

test('全站图片都经过 Sharp 编译，没有残留 .attachments/ 相对路径', async () => {
  // 源文档里的 ![](./xxx.attachments/y.png) 必须被 astro:assets 编译进 /_astro/*.webp；
  // 任何 <img> 仍带 .attachments/，都说明封面/歌词卡/正文图片走了源目录相对路径，上线即 404。
  const imgTag = /<img\b[^>]*>/gi;
  /** 失败信息只给命中的 src/srcset/poster，避免把整段标签贴进报告。 */
  const sourceOf = (tag) => /(?:src|srcset|poster)\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? tag;

  for (const { file, html } of await allPages()) {
    for (const tag of html.match(imgTag) ?? []) {
      assert.equal(
        tag.includes('.attachments/'),
        false,
        `${file} 的 <img> 仍指向源附件目录：${sourceOf(tag)}`,
      );
    }
  }
});

test('行内公式没有被误转义成货币', async () => {
  // 正文里的 $...$ 曾被当成美元金额转义，公式退化成字面文本；修复后源码必须原样交给 KaTeX。
  const MATH_LITERALS = ['$[0, T]$', '$(15,11)$', '$(n,k)$'];
  for (const relative of ['docs/year4/adc/lecture-11', 'docs/year4/adc/lecture-4-5']) {
    const html = await page(relative);
    assert.ok(html.includes('katex'), `/${relative} 的公式没有交给 KaTeX 渲染，不能靠删公式蒙混`);
    for (const literal of MATH_LITERALS) {
      assert.equal(
        html.includes(literal),
        false,
        `/${relative} 的正文仍留着字面量 ${literal}，说明行内公式又被当成了美元金额`,
      );
    }
  }

  // 反向守卫：真美元金额要继续转义成可见的 $，不能被公式规则吞掉。
  const epmf = await page('docs/year3/epmf/block-1/lecture-3');
  assert.ok(epmf.includes('katex'), '/docs/year3/epmf/block-1/lecture-3 的公式没有交给 KaTeX 渲染');
  assert.ok(
    epmf.includes('$250,000'),
    '/docs/year3/epmf/block-1/lecture-3 的美元金额没有转义成可见的美元符号',
  );

  // KaTeX 把 TeX 源码原样写进 <annotation encoding="application/x-tex">；
  // JS 字面量里反斜杠要写成 \\，否则 \u 会被当成非法 Unicode 转义直接抛 SyntaxError。
  const amountFormula = 'PV = 50\\% \\times \\usd{}1,000 = \\usd{}500';
  assert.ok(
    epmf.includes(amountFormula),
    '/docs/year3/epmf/block-1/lecture-3 的金额公式 annotation 不是修复后的形态：PV = 50\\% \\times \\usd{}1,000 = \\usd{}500',
  );
});
