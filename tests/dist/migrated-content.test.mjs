import assert from 'node:assert/strict';
import { test } from 'node:test';
import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 全站迁移的构建回归：只读 dist 产物，不 mock、不写快照。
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

async function exists(relative) {
  try {
    await access(join(DIST, relative));
    return true;
  } catch {
    return false;
  }
}

/** 15 篇示范页：内容源迁移完成后仍必须与课程页共存。 */
const DEMO_PAGES = [
  'docs/getting-started',
  'docs/guide',
  'docs/guide/architecture',
  'docs/notes',
  'docs/notes/calculus',
  'docs/notes/linear-algebra',
  'docs/notes/probability',
  'docs/syntax',
  'docs/syntax/academic-containers',
  'docs/syntax/course-index',
  'docs/syntax/interactive-mdx',
  'docs/syntax/markdown-guide',
  'docs/syntax/mindmap',
  'docs/syntax/music-player',
  'docs/syntax/native-components',
];

/** 15 个落地页：13 门课程 + 金曲 + 更新日志。 */
const LANDING_PAGES = [
  'docs/year4/mc',
  'docs/year4/adc',
  'docs/year4/cc',
  'docs/year3/cps',
  'docs/year3/it',
  'docs/year3/aiml',
  'docs/year3/dsp',
  'docs/year3/emft',
  'docs/year3/ccd',
  'docs/year3/epmf',
  'docs/early/ms',
  'docs/early/cad',
  'docs/early/ep',
  'docs/misc/golden-songs',
  'docs/misc/changelog',
];

/** 3 条 DT5EDU 站外入口：只在导航轨岛的序列化 props 里出现。 */
const DT5EDU_LINKS = [
  'https://mp.weixin.qq.com/s/-9nZpf5RWmMm46bBMuBrLg',
  'https://mp.weixin.qq.com/s/-_oFpk5asMRE_D6sqlMCsw',
  'https://mp.weixin.qq.com/s/Xqwg9KBZHkuYoXQAH-DfGw',
];

test('全站页面规模达标，示范页与 15 个落地页都在产物里', async () => {
  const docsPages = await collectHtml(join(DIST, 'docs'));
  assert.ok(docsPages.length >= 220, `dist/docs 下只有 ${docsPages.length} 个 HTML，少于源文档的 220 篇`);

  for (const relative of DEMO_PAGES) {
    assert.ok(await exists(join(relative, 'index.html')), `示范页 /${relative.replace(/^docs\//, '')} 没有产物`);
  }
  for (const relative of LANDING_PAGES) {
    assert.ok(await exists(join(relative, 'index.html')), `落地页 ${relative} 没有产物`);
  }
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
  assert.ok(checked >= 220, `只检查到 ${checked} 个文档页，少于 220`);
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
  // 布局里桌面侧栏与移动端抽屉各有一份，取第一份即可：两份 tree 相同。
  const sidebarOf = (html) => sliceRegion(html, '<aside class="docs-sidebar"', '</aside>');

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

test('导航轨课程模式：15 个落地页与 3 条外链，一级 7 项且高亮跟随当前页', async () => {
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
  ];

  for (const [name, html, expectedTab] of cases) {
    const rail = railOf(html);
    for (const landing of LANDING_PAGES) {
      const href = `/${landing}`;
      assert.ok(rail.includes(href), `${name} 的导航轨缺少落地页入口 ${href}`);
    }
    for (const link of DT5EDU_LINKS) {
      assert.ok(rail.includes(link), `${name} 的导航轨缺少 DT5EDU 外链 ${link}`);
    }
    assert.ok(externalTrue(rail) >= 3, `${name} 的导航轨 props 里只有 ${externalTrue(rail)} 条外链标记，少于 3 条`);

    const tabs = tabsOf(rail);
    assert.equal((tabs.match(/md3-rail-tab"/g) ?? []).length, 7, `${name} 的一级项不是 7 个`);
    const { aria, text } = highlightedTab(tabs);
    assert.equal(aria, expectedTab, `${name} 高亮 tab 的 aria-label 是「${aria}」，应为「${expectedTab}」`);
    assert.equal(text, expectedTab, `${name} 高亮 tab 的可见文字是「${text}」，应为「${expectedTab}」`);
  }
});

test('课程索引页齐备且不渲染文档元信息块', async () => {
  const adc = await page('docs/year4/adc');
  assert.ok(adc.includes('md3-course-index__card'), '/docs/year4/adc 缺少课程索引卡片');
  assert.ok(adc.includes('Lecture 01'), '/docs/year4/adc 的课程索引缺少 Lecture 01 编号');
  assert.ok(adc.includes('md3-course-index__media'), '/docs/year4/adc 缺少全出血封面位');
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

test('时间线精确基线：23 个阶段、166 条笔记，且跳过 legacy 与 MS 课程', async () => {
  // 正文限定在 <main> 内：导航轨 props 会带上全部课程落地 href（含 /docs/early/ms），不算时间线内容。
  const timeline = await page('timeline');
  const main = sliceRegion(timeline, '<main id="main"', '</main>');
  assert.ok(main.length > 0, '/timeline 的正文切片为空：选择器 main#main 没命中');

  const entries = (main.match(/class="timeline-entry"/g) ?? []).length;
  const notes = (main.match(/class="timeline-notes__item"/g) ?? []).length;
  assert.equal(entries, 23, `/timeline 渲染了 ${entries} 个阶段，基线是 23 个`);
  assert.equal(notes, 166, `/timeline 渲染了 ${notes} 条笔记，基线是 166 条`);

  assert.ok(main.includes('呼唤春日的暴风雨'), '/timeline 缺少 ADC 阶段的诗意描述');
  assert.ok(main.includes('移动通信 MC'), '/timeline 缺少「移动通信 MC」阶段');
  for (const gone of ['/docs/year3/cps/legacy', '/docs/early/ms', '/docs/notes/']) {
    assert.ok(!main.includes(gone), `/timeline 仍收录了应排除的 ${gone}`);
  }
});

test('首页收敛到 15 张卡片并带最近更新区，搜索索引覆盖全站', async () => {
  const home = await readDist('index.html');
  const cards = (home.match(/class="home-note md3-state-layer"/g) ?? []).length;
  assert.equal(cards, 15, `首页渲染了 ${cards} 张笔记卡，应收敛到 15 张示范页`);
  assert.ok(home.includes('data-home-note'), '首页笔记卡缺少 data-home-note 契约属性');

  const recentIndex = home.indexOf('data-home-recent');
  assert.ok(recentIndex !== -1, '首页缺少「最近更新」区的 data-home-recent 标记');
  const recent = home.slice(recentIndex);
  assert.ok(!recent.includes('/docs/year3/cps/legacy'), '首页「最近更新」仍列出 legacy 文档');

  const index = JSON.parse(await readDist('search-index.json'));
  assert.ok(Array.isArray(index), 'dist/search-index.json 不是数组');
  assert.ok(index.length >= 220, `搜索索引只有 ${index.length} 条，少于 220 篇文档`);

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
