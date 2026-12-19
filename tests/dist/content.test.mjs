import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from 'cheerio';
import { site } from '../../src/config/site.ts';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** 产物根目录：所有断言都读真实构建结果，不读源码或中间缓存。 */
const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

async function readDist(relative) {
  return readFile(join(DIST, relative), 'utf8');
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

async function page(relative) {
  return readDist(join(relative, 'index.html'));
}

test('文档元信息只显示 frontmatter 明确填写的作者', async () => {
  const lecture = await page('docs/year4/mc/lecture-1');
  assert.match(lecture, /class="docs-meta"/);
  assert.doesNotMatch(lecture, /class="docs-meta-author"/);
  const example = await page('docs/syntax/academic-containers');
  assert.match(example, /class="docs-meta-author">作者：Ayaskt Workspace<\/span>/);
});

test('.md 的学术容器在产物里是真实 HTML，不是指令源码', async () => {
  const html = await page('docs/syntax/academic-containers');
  assert.match(html, /class="md3-academic"/);
  for (const kind of ['definition', 'stem', 'solution']) {
    assert.ok(html.includes(`data-academic="${kind}"`), `缺少 data-academic="${kind}"`);
  }
  assert.match(html, /md3-academic__kind/);
  // 新版头部只保留文字胶囊：定义读 DEFINITION，题干读「题目 + PROBLEM」，图形徽标已移除。
  assert.ok(html.includes('DEFINITION'), '定义胶囊不是 DEFINITION');
  assert.ok(!html.includes('md3-academic__emblem'), '学术容器仍在渲染已删除的图形徽标');
  assert.ok(html.includes('题目'), '题干缺少中文胶囊');
  const stem = html.slice(html.indexOf('data-academic="stem"'), html.indexOf('data-academic="solution"'));
  assert.ok(stem.indexOf('题目') !== -1 && stem.indexOf('PROBLEM') !== -1, '题干缺少「题目」或 PROBLEM 微标');
  assert.ok(stem.indexOf('题目') < stem.indexOf('PROBLEM'), '题干的「题目」胶囊应排在 PROBLEM 之前');
  // 解答仍保留折叠形变徽标与状态胶囊。
  for (const slot of ['md3-academic__state-pill', 'md3-academic__morph-badge']) {
    assert.ok(html.includes(slot), `学术容器缺少 ${slot}`);
  }
  // 代码围栏里演示 `:::` 骨架是合法的；段落里直接出现才是没解析。
  assert.equal(/<p>:::(definition|stem|solution)/.test(html), false, '指令标记泄漏成段落正文');
  assert.ok(!html.includes('<div class="md3-academic"></div>'), '空学术容器');
  const $ = load(html);
  const answers = $('[data-academic="stem"] > .md3-academic__body > details[data-academic="solution"]');
  assert.ok(answers.length > 0, '缺少嵌入题干的解答');
  for (const answer of answers) {
    assert.deepEqual($(answer).children().map((_, child) => child.tagName).get(), ['summary', 'div']);
    assert.equal($(answer).children('.md3-academic__body').length, 1);
  }
  assert.ok(answers.find('.md3-academic__body > [data-academic="definition"]').length, '缺少解答内的定义');
  assert.ok(answers.find('.md3-mermaid-card').length, '缺少解答内的图表');
});

test('.mdx 里没有未解析的组件标签', async () => {
  const unresolved = /<(lyriccard|lyricline|songcard|courseindex|mindmap)[\s/>]/i;
  for (const { file, html } of await allPages()) {
    const match = html.match(unresolved);
    assert.equal(match, null, `${file} 残留未解析标签 ${match?.[1] ?? ''}`);
  }
});

test('自定义元素标签在产物里齐全', async () => {
  const nativeComponents = await page('docs/syntax/native-components');
  assert.ok(nativeComponents.includes('<md3-lyric-card'), '缺 md3-lyric-card');
  assert.ok(nativeComponents.includes('<md3-lyric-cover'), '缺 md3-lyric-cover');
  assert.ok(nativeComponents.includes('<md3-confetti'), '缺 md3-confetti');

  const mindmap = await page('docs/syntax/mindmap');
  assert.ok(mindmap.includes('<md3-mindmap'), '缺 md3-mindmap');
});

test('歌词卡与封面按新结构渲染，旧的显式按钮与底栏不再出现', async () => {
  const html = await page('docs/syntax/native-components');
  for (const slot of ['md3-lyric-cover__frame', 'md3-lyric-cover__glass', 'md3-lyric-cover__content']) {
    assert.ok(html.includes(slot), `封面上缺少 ${slot}`);
  }
  assert.ok(html.includes('lyric-card-furigana-toggle'), '缺少注音按钮');
  assert.ok(html.includes('ふりがな'), '注音按钮文案不是 ふりがな');
  assert.ok(html.includes('lyric-card-music-link'), '缺少音乐外链图标链接');
  assert.ok(html.includes('/icons/qq-music.svg'), '缺少 QQ 音乐图标');
  assert.ok(html.includes('/icons/wangyiyun.svg'), '缺少网易云图标');
  assert.ok(!html.includes('data-cover-reveal'), '旧的封面展开按钮仍在');
  assert.ok(!html.includes('md3-lyric-cover__bar'), '旧的封面底栏仍在');
});

test('示范页有 client:visible 的 React 岛', async () => {
  const html = await page('docs/syntax/music-player');
  assert.ok(html.includes('<astro-island'), '示范页没有 astro-island');
  assert.ok(html.includes('client="visible"'), 'SongCard 岛没有按 client:visible 水合');
  assert.ok(/component-url="\/_astro\/SongCardReact\.[^"]+\.js"/.test(html), '缺少 SongCardReact 岛入口');
  assert.ok(html.includes('data-song-card-shell'), '缺少卡片包壳');
  assert.ok(html.includes('md3-song-card__extra'), '缺少岛外附加内容容器');

  // 六张示范卡：两张静态可播、两张同 songId 重复实例、一张纯元数据、一张带附加笔记。
  assert.equal((html.match(/data-song-card-shell/g) ?? []).length, 6, '示范卡数量不符');
  assert.ok((html.match(/aria-label="播放"/g) ?? []).length >= 6, '缺少播放按钮');
  for (const contract of ['aria-label="播放进度"', 'aria-label="音量"', 'data-song-lyrics', 'role="status"', 'aria-live="polite"', 'data:audio/wav;base64,', 'md3-song-card__transport', 'song-card-preview', 'md3-song-card__volume-popover']) {
    assert.ok(html.includes(contract), `歌曲卡 DOM 契约缺少 ${contract}`);
  }
});

test('普通文章页不加载 SongCard 岛', async () => {
  for (const relative of ['docs/year4/mc/lecture-1', 'docs/syntax/academic-containers']) {
    const html = await page(relative);
    assert.ok(!html.includes('SongCardReact'), `${relative} 意外加载了 SongCard 岛`);
    assert.ok(!html.includes('data-song-card'), `${relative} 意外出现歌曲卡 DOM`);
  }
});

test('全站标题 id 唯一', async () => {
  for (const { file, html } of await allPages()) {
    const ids = [...html.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${file} 出现重复标题 id`);
  }
});

test('时间线使用年份锚点、月份标题与原生笔记手风琴', async () => {
  const $ = load(await page('timeline'));
  const timeline = $('[data-timeline]');
  assert.equal(timeline.length, 1);
  assert.equal(timeline.find('.timeline-rail, .timeline-marker').length, 0);
  assert.equal(timeline.is('[data-ready]'), false, '无脚本时内容必须可见');
  const links = timeline.find('nav a');
  const months = timeline.find('.timeline-month');
  const periods = months.map((_, month) => $(month).find('h3 time').attr('datetime')).get();
  assert.ok(periods.length > 0);
  assert.deepEqual(periods, [...new Set(periods)].sort().reverse(), '月份需降序排列，每月只出现一次');
  const years = [...new Set(periods.map((period) => '#year-' + period.slice(0, 4)))];
  assert.deepEqual(links.map((_, a) => $(a).attr('href')).get(), years);
  assert.deepEqual(timeline.find('.timeline-year').map((_, section) => '#' + $(section).attr('id')).get(), years);
  assert.equal(links.filter('[aria-current="true"]').length, 1);
  assert.equal(links.first().attr('aria-current'), 'true');
  for (const link of links) {
    const section = $($(link).attr('href'));
    assert.ok(section.is('section'));
    assert.equal(section.find('h2').attr('id'), section.attr('aria-labelledby'));
    assert.equal(section.find('.timeline-notes__item').length, Number($(link).find('small').text()));
  }
  for (const month of months) {
    const period = $(month).find('h3 time').attr('datetime');
    assert.match(period, /^\d{4}-(?:0[1-9]|1[0-2])$/);
    assert.equal($(month).closest('.timeline-year').attr('id'), 'year-' + period.slice(0, 4));
    const cards = $(month).find('article.timeline-card[data-timeline-reveal]');
    assert.ok(cards.length);
    for (const card of cards) {
      assert.equal($(card).attr('data-period'), period);
      const details = $(card).find('details[name="timeline-accordion"]');
      assert.equal(details.length, 1);
      const count = details.find('.timeline-notes a').length;
      assert.ok(count > 0);
      assert.equal(details.children('summary').text().trim(), `查看 ${count} 篇笔记`);
    }
  }
  const images = timeline.find('img.timeline-card__cover');
  assert.equal(images.first().attr('loading'), 'eager');
  assert.equal(images.slice(1).not('[loading="lazy"]').length, 0);
  assert.equal(images.not('[width="720"]').length, 0);
  assert.equal(timeline.find('picture source[sizes][srcset]').length, images.not('[src$=".svg"]').length);
});

test('纠错编码的时间线封面取自首页插图，题注取自歌词卡，讲义目录仍为纯文字', async () => {
  const course = load(await page('docs/year4/cc'));
  const illustration = course('img.md3-note-image').first();
  const album = course('md3-lyric-card img').first();
  assert.ok(illustration.attr('alt'));
  assert.ok(album.attr('src'));
  assert.equal(course('.md3-course-index__media').length, 0);

  const $ = load(await page('timeline'));
  const card = $('a[href="/docs/year4/cc/lecture-1"]').closest('.timeline-card');
  assert.equal(card.length, 1);
  const cover = card.find('img.timeline-card__cover');
  // 不同宽度共享原始文件名与内容指纹，变换参数产生的后缀各不相同。
  const source = img => img.attr('src').replace(/_[^/]+\.webp$/, '');
  assert.equal(source(cover), source(illustration));
  assert.notEqual(source(cover), source(album));
  assert.equal(cover.attr('alt'), illustration.attr('alt'));
  const lyrics = course('md3-lyric-card').first().find('.md3-lyric-line__translation').slice(0, 2).text();
  assert.ok(lyrics);
  assert.equal(card.find('.timeline-card__note span').text(), lyrics);
});

test('时间线产物无轨道与描边字，卡片和封面始终保持静止', async () => {
  const $ = load(await page('timeline'));
  const styles = $('link[rel="stylesheet"]').toArray().map((link) => readDist($(link).attr('href')));
  const css = [(await Promise.all(styles)).join('\n'), $('style').text()].join('\n');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) => /\.timeline-|\.display-title/.test(selector));
  for (const [, selector, declarations] of rules) {
    assert.doesNotMatch(selector, /timeline-rail/);
    assert.doesNotMatch(declarations, /text-stroke/);
    if (/\.timeline-card/.test(selector)) {
      assert.doesNotMatch(declarations, /(?:^|;)\s*(?:zoom\s*:|(?:scale|translate|transform)\s*:(?!\s*none\b))|\bscale[XYZ3d]*\(/i, selector);
    }
  }
  const guard = css.match(/\.timeline-page :is\([^{}]*\.timeline-card[^{}]*\)\s*\{[^}]+/g)?.join(' ') ?? '';
  for (const part of ['.timeline-card,', '.timeline-card__media', '.timeline-card__cover', 'transform:none', 'scale:none', 'translate:none']) {
    assert.ok(guard.includes(part), `时间线静止规则缺少 ${part}`);
  }
});

test('课程索引卡片没有 tag 胶囊，封面与箭头齐备', async () => {
  const html = await page('docs/syntax/course-index');
  assert.ok(html.includes('md3-course-index__card'), '缺少课程卡');
  assert.ok(html.includes('md3-course-index__media'), '缺少全出血封面');
  assert.ok(html.includes('md3-course-index__arrow'), '缺少课程卡操作箭头');
  assert.ok(!html.includes('md3-course-index__badge'), '课程卡仍在渲染标签胶囊');
});

test('全站不再输出 tags 标签与导图原文兜底块', async () => {
  for (const { file, html } of await allPages()) {
    assert.ok(!html.includes('class="docs-tags"'), `${file} 仍有 docs-tags`);
    assert.ok(!html.includes('data-mindmap-fallback'), `${file} 仍有导图兜底块`);
    assert.ok(!html.includes('查看导图原文'), `${file} 仍有查看导图原文`);
  }
  const gettingStarted = await page('docs/getting-started');
  assert.ok(!gettingStarted.includes('aria-label="标签"'), '页头仍在渲染标签列表');
});

test('既有 Mermaid / Shiki / code-group / callout 无回归', async () => {
  const architecture = await page('docs/guide/architecture');
  assert.ok(architecture.includes('data-mermaid-source'), 'Mermaid 容器丢失');

  const gettingStarted = await page('docs/getting-started');
  assert.ok(gettingStarted.includes('md3-code-group'), 'code-group 丢失');
  assert.ok(gettingStarted.includes('md3-callout'), 'callout 丢失');
  assert.match(gettingStarted, /class="astro-code/, 'Shiki 高亮产物丢失');
  const $ = load(gettingStarted);
  assert.equal($('.md3-code-group__indicator').length, 0, '代码组选中项不再附加横线');
  for (const list of ['.md3-code-group__tabs', '.docs-toc-list', '.docs-sidebar-nav']) {
    const tabs = $(list).first().find('[role="tab"]');
    assert.ok(tabs.length, `${list} 缺少可选项`);
    assert.equal(tabs.filter('[aria-selected="true"]').length, 1, list);
    assert.equal(tabs.not('.md3-state-layer').length, 0, `${list} 缺少交互状态层`);
  }
});

test('调色室与紧凑色板共用八种配色，保留默认重置和两个独立的固定方案', async () => {
  const labels = ['花间雾蓝', '陶土北境', '吉维尼睡莲', '睡莲池绿', '晨雾海蓝', '日出印象', '暮光蔷薇', '日本桥青'];
  for (const html of [await readDist('index.html'), await page('lab'), await page('docs/year4/mc/lecture-5-ii')]) {
    const $ = load(html);
    const studio = $('[data-md3-studio]');
    assert.equal(studio.find('.monet-swatches').length, 1);
    assert.doesNotMatch(studio.text(), /精选配色|查看 Token|暖标/);
    assert.equal(studio.find('[data-monet-reset]').text().trim(), '重置为默认');
    assert.equal(studio.find('[role="radiogroup"]').length, 3);
    $('.monet-swatches').each((_, group) => {
      const swatches = $(group).find('button.monet-swatch');
      assert.deepEqual(swatches.toArray().map(el => $(el).attr('aria-label') ?? $(el).text().trim()), labels);
      assert.deepEqual(swatches.filter('[data-monet-curated]').toArray().map(el => $(el).attr('data-monet-curated')),
        ['meadow-mist', 'terracotta-nord']);
      assert.equal(swatches.filter('[data-monet-seed]').length, 6);
      assert.equal(swatches.filter('[aria-pressed="true"]').length, 1);
      assert.equal(swatches.first().attr('aria-pressed'), 'true');
    });
  }
});

test('首页唯一主标题、区块名与页头都提供完整可访问名称，装饰层不重复朗读', async () => {
  const home = load(await readDist('index.html'));
  assert.equal(home('title').text(), 'Ayaskt Workspace');
  assert.equal(home('h1').length, 1);
  const hero = home('.home-hero');
  const wordmark = hero.find('h1');
  assert.equal(wordmark.attr('id'), hero.attr('aria-labelledby'));
  assert.equal(wordmark.attr('aria-label'), 'Ayaskt 工作站');
  assert.equal(hero.find('.home-hero__author').text().trim(), 'Ayaskt');
  assert.equal(hero.find('.display-title--hero .display-title__latin[aria-hidden="true"]').text(), 'Workspace');
  assert.equal(wordmark.find('.display-title__char').text(), '工作站');
  assert.equal(hero.find('.home-hero__description').text(), 'Daphne, Ficus, Iris, Maackia.');
  assert.equal(hero.find('.home-hero__art figcaption').length, 0);
  assert.equal(hero.find('a[href="#recent"]').length, 1);
  assert.equal(home('#recent .home-section__header[data-md3-reveal]').length, 1);
  assert.equal(hero.find('svg:not([aria-hidden="true"])').length, 0);
  const titles = [
    [home('.home-recent .display-title'), 'Recent', '近期更新'],
    [home('.home-friends .display-title'), 'Links', '友情链接'],
    [home('.home-library .display-title'), 'Library', '课程书架'],
    [home('.home-monet .display-title'), 'Monet', '莫奈色彩'],
    [load(await page('lab'))('.display-title--page'), 'Lab', '看见色彩、形变与弹簧。'],
    [load(await page('timeline'))('.display-title--page'), 'Chronicle', '学习时间线'],
    [load(await readDist('404.html'))('.display-title--page'), '404', '找不到页面'],
    [load(await page('docs/year3/dsp'))('.display-title--page'), 'DSP', '数字信号处理', 'Digital Signal Processing'],
    [load(await page('docs/year3/aiml'))('.display-title--page'), 'AIML', '人工智能与机器学习', 'AI&ML Lecture Notes'],
  ];
  for (const [group, latin, title, subtitle] of titles) {
    assert.equal(group.find('.display-title__eyebrow').length, 0);
    const heading = group.find(group.is('.display-title--section') ? 'h2' : 'h1');
    assert.equal(heading.attr('aria-label'), [title, subtitle].filter(Boolean).join(' '));
    assert.equal(group.find('.display-title__latin[aria-hidden="true"]').text(), latin);
    const chars = heading.find('.display-title__char[aria-hidden="true"]');
    assert.equal(chars.length, Array.from(title).length);
    assert.equal(chars.text(), title);
    assert.equal(heading.find('.display-title__subtitle[aria-hidden="true"]').text(), subtitle ?? '');
  }
  for (const relative of ['docs/year4/adc/lecture-11', 'docs/year3/cps/legacy']) {
    assert.equal(load(await page(relative))('.display-title').length, 0, relative);
  }
});

test('扩展的草地长虹玻璃使用配套主体遮罩和独立的图片与棱纹渐隐，保留首屏三个入口', async () => {
  const hero = load(await readDist('index.html'))('.home-hero');
  assert.equal(hero.find('time, [data-glass-host], input, [data-setting]').length, 0);
  const glass = hero.find('[data-fluted-glass]');
  assert.equal(glass.length, 1);
  for (const [name, value] of Object.entries({
    'pointer-scope': '.home-hero', finish: 'crystal', 'source-pixels': 'true', 'focus-x': '0.5',
    'stripe-width': '48', refraction: '100', frost: '33', soften: 'true', parallax: 'true',
  })) assert.equal(glass.attr('data-' + name), value, name);
  assert.match(glass.attr('data-contour'), /^(?:data:image\/svg\+xml,.*fluted-meadow-wide|\/_astro\/fluted-meadow-mask-wide\..*\.svg)/);
  assert.deepEqual(JSON.parse(glass.attr('data-crystal')), {
    highlights: 61, dispersion: 69, photoFade: 61, glassFade: 75, protection: 96,
  });
  assert.match(glass.find('img[loading="eager"]').attr('src'), /^\/_astro\/fluted-meadow-wide\..*\.webp$/);
  assert.equal(glass.find('img').attr('alt'), '花丛中牵手的两人');
  assert.equal(hero.find('a.md3-button--tonal[href="#library"]').text(), '开始阅读');
  assert.equal(hero.find('a[href="/lab"]').text(), '设计系统');
  assert.equal(hero.find('button[data-md3-search-trigger]').length, 1);
});

test('友链按原名单与顺序展示，无跟踪参数，图片为双倍 WebP，学汇以首字占位', async () => {
  const $ = load(await readDist('index.html'));
  const links = $('.home-friends a.home-friend');
  const friends = [
    ['Glasgow College, UESTC', 'https://www.gla.uestc.edu.cn/', 'Click to get CW(s)', '毋庸置疑，世界上最伟大的学院。在格院，你只需要学会享受生活。'],
    ['Neuro Sama', 'https://space.bilibili.com/3546729368520811', 'Bilibili 主页', '来看看世界第一的AI主播！"爱，死亡与机器人。"'],
    ['Study-hub 学汇', 'https://study-hub.store/', '立刻弯道超车', '一个流淌着知识与蜜的地方。很适合查找各类复习资料。'],
    ['Cateds', 'https://cateds.github.io/', '点击以膜拜', '前端的神 & 后端的神 & Rust的神！电子信息专业直接去看🌟✌️笔记就可以考99！'],
  ];
  assert.equal(links.length, friends.length);
  for (const [i, [name, href, action, description]] of friends.entries()) {
    const link = links.eq(i);
    assert.equal(link.attr('target'), '_blank');
    assert.equal(link.attr('rel'), 'noopener');
    assert.equal(link.attr('href'), href);
    assert.equal(link.find('h3').text(), name);
    assert.equal(link.find('p').text(), description);
    assert.equal(link.find('.home-friend__action').text(), action + ' ↗');
    const image = link.find('img');
    if (i === 2) {
      assert.equal(image.length, 0);
      assert.equal(link.find('.home-friend__avatar').text(), '学');
    } else {
      assert.equal(image.attr('alt'), '');
      assert.match(image.attr('src'), /^\/_astro\/.+\.webp$/);
      assert.equal(image.attr('height'), i === 0 ? '48' : '72');
      assert.equal(image.hasClass('home-friend__logo'), i === 0);
    }
  }
});

test('首页区块顺序正确，书架和莫奈色彩标题旁不显示统计或说明', async () => {
  const home = await readDist('index.html');
  const main = home.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? '';
  assert.doesNotMatch(main, /home-stats|home-footer__wordmark|home-features|features-title/);
  assert.match(main, /data-home-recent[\s\S]*id="friends-title"[\s\S]*id="library"[\s\S]*id="home-monet-title"[\s\S]*<footer/);
  const $ = load(main);
  assert.equal($('.home-library header p, .home-monet header p').length, 0);
  assert.equal($('.home-monet__toolbar .monet-swatches').length, 1);
  assert.equal($('.home-monet__toolbar .home-monet-variants').length, 1);
});

test('近期更新的封面与时间线一致，无封面的卡片直接显示正文', async () => {
  const $ = load(await readDist('index.html'));
  const cards = $('[data-home-recent] .home-update');
  const timeline = load(await page('timeline'));
  const groups = timeline('article.timeline-card').slice(0, 4);
  assert.equal(cards.length, groups.length);
  for (const [i, node] of cards.toArray().entries()) {
    const card = $(node);
    const expected = groups.eq(i).find('img.timeline-card__cover');
    if (!expected.length) {
      assert.equal(card.children().length, 1);
      assert.ok(card.children().is('.home-update__body'));
      assert.equal(card.find('.media-card__cover, img, svg').length, 0);
      continue;
    }
    const image = card.children('.media-card__cover[aria-hidden="true"]:first-child').find('img');
    assert.equal(image.length, 1);
    assert.equal(image.attr('alt'), expected.attr('alt'));
    assert.equal(image.attr('style'), expected.attr('style'));
    const src = image.attr('src');
    assert.match(src, /^\/_astro\/.+\.(?:webp|svg)$/);
    const bytes = await readFile(join(DIST, src));
    if (src.endsWith('.svg')) assert.match(bytes.toString(), /<svg\b/);
    else assert.equal(bytes.subarray(8, 12).toString('latin1'), 'WEBP');
  }
});

test('首页一言在花名与操作按钮之间，仅显示可阅读的文字，不提供点击入口', async () => {
  const $ = load(await readDist('index.html'));
  const quote = $('aw-hitokoto');
  assert.equal(quote.length, 1);
  assert.equal(quote.closest('.home-hero__copy').length, 1);
  assert.ok(quote.prev().hasClass('home-hero__description'));
  assert.ok(quote.nextAll(':not(script)').first().hasClass('home-actions'));
  const line = quote.find('p[aria-live="polite"]');
  assert.equal(line.length, 1);
  const fallback = line.find('noscript').remove();
  assert.equal(line.text().trim(), '', '接口返回前不应先显示另一句诗');
  assert.ok(fallback.text().trim(), '禁用脚本时仍有静态诗句');
  assert.equal(quote.attr('data-fallback'), fallback.text().trim(), '站内切页移除 noscript 后仍有备用诗句');
  assert.equal(quote.find('a, button, svg, [role="button"], [tabindex]').length, 0);
});

test('首页卡片与图板禁用缩放，滚动入场只有透明度变化', async () => {
  const home = await readDist('index.html');
  const styles = [...home.matchAll(/<link\b[^>]*href="(\/_astro\/[^"]+\.css)"/g)];
  const css = (await Promise.all(styles.map(([, href]) => readDist(href)))).join('\n');
  const selectors = /\.(?:home-(?:card|update|recent-list|friend|note)|media-card)(?:\b|__)/;
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) => selectors.test(selector));
  for (const [, selector, declarations] of rules) {
    assert.doesNotMatch(declarations, /(?:^|;)\s*(?:zoom\s*:|(?:scale|translate|transform)\s*:(?!\s*none\b))|\bscale[XYZ3d]*\(/i, selector);
  }
  const guard = css.match(/\.home-content :is\([^{}]*\.home-card[^{}]*\)\s*\{[^}]+/g)?.join(' ') ?? '';
  for (const part of ['.home-recent-list', '.media-card__cover', '.media-card__cover img', 'transform:none', 'scale:none', 'translate:none']) {
    assert.ok(guard.includes(part), `首页静止规则缺少 ${part}`);
  }
  assert.match(css, /\.home-content \[data-md3-reveal=["']?visible["']?\]\s*\{[^}]*animation:home-fade-in/);
  assert.match(css, /@keyframes home-fade-in\s*\{(?:0%|from)\{opacity:0;?\}\}/);
});

test('导航轨按站点配置在首页与文档页按顺序齐全', async () => {
  const labels = site.navigation.map(item => item.label);
  for (const relative of ['', 'docs/year4/mc/lecture-1']) {
    const html = relative ? await page(relative) : await readDist('index.html');
    assert.ok(html.includes('data-md3-rail'), `${relative || '/'} 缺少导航轨外壳`);
    assert.ok(html.includes('aria-label="主导航"'), `${relative || '/'} 缺少主导航 nav`);

    // 只在 rail 岛内核对顺序，避免命中首页正文里的同名文字。
    const start = html.indexOf('data-md3-rail');
    const end = html.indexOf('</astro-island>', start);
    const rail = html.slice(start, end === -1 ? undefined : end);
    assert.match(rail, /<a\b[^>]*href="\/"[^>]*aria-label="Ayaskt Workspace 首页"/);
    let cursor = -1;
    for (const label of labels) {
      const index = rail.indexOf(label, cursor + 1);
      assert.ok(index > cursor, `${relative || '/'} 的导航顺序缺少或错位：${label}`);
      cursor = index;
    }
    assert.equal((rail.match(/md3-rail-tab"/g) ?? []).length, labels.length, `${relative || '/'} 的一级导航与配置不符`);
  }
});

test('杂项的金曲与更新日志生成静态页面', async () => {
  const pages = [
    ['docs/misc/golden-songs', '金曲'],
    ['docs/misc/changelog', '更新日志'],
  ];
  for (const [relative, title] of pages) {
    const html = await page(relative);
    assert.ok(html.includes('<h1'), `${relative} 缺少正文标题`);
    assert.ok(html.includes(title), `${relative} 没有渲染「${title}」`);
    assert.ok(html.includes('data-md3-rail'), `${relative} 缺少导航轨`);
  }
});

test('首屏内联可变字体子集，长虹玻璃使用独立的预计算磨砂纹理', async () => {
  const home = load(await readDist('index.html'));
  const css = home('head style').text();
  for (const name of ['Hero Flex', 'Hero Serif']) assert.ok(css.includes(name));
  const embedded = [...css.matchAll(/url\(data:font\/woff2;base64,([^)]*)\)/g)];
  assert.ok(embedded.length >= 2);
  for (const [, data] of embedded) assert.equal(Buffer.from(data, 'base64').subarray(0, 4).toString(), 'wOF2');
  const glass = home('[data-fluted-glass][data-glint]');
  const texture = new URL(glass.attr('data-frost-src'), 'https://localhost');
  const bytes = await readFile(join(DIST, texture.pathname));
  assert.equal(bytes.subarray(8, 12).toString(), 'WEBP');
  assert.ok(bytes.length > 1000);
  assert.ok(!(await readDist('lab/index.html')).includes('Hero Flex'));
});

test('实际构建在 KaTeX 之后生成复制按钮、公式占位和课内前后顺序', async () => {
  const page = load(await readDist('docs/year3/ccd/review/review-3/index.html'));
  assert.equal(page('[data-md3-docs]').attr('data-course-id'), 'ccd');
  assert.ok(Number(page('[data-md3-docs]').attr('data-doc-order')) > 0);
  const displays = page('.katex-display');
  assert.ok(displays.length > 100);
  assert.equal(displays.children('[data-math-copy]').length, displays.length);
  assert.ok(displays.filter('.md3-math-sized[style*="contain-intrinsic-block-size"]').length > 0);
});
