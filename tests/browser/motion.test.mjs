import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'astro';
import sharp from 'sharp';
import { site } from '../../src/config/site.ts';
import { courses } from '../../src/data/courses.ts';

async function checkEarlyThemeToggle(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: 'light' });
  page.setDefaultTimeout(10000);
  const { promise, resolve } = Promise.withResolvers();
  await page.route('https://**', route => route.abort());
  await page.route('**/_astro/BaseLayout.*.js', async route => {
    await promise;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'commit' });
    const toggle = page.locator('.md3-topbar [data-md3-theme-toggle]');
    await page.locator('.md3-rail astro-island:not([ssr]) .md3-rail-tabs').waitFor();
    assert.equal(await page.evaluate(() => !!window.md3Theme), false);
    await page.evaluate(() => {
      document.addEventListener('click', () => {
        window.firstThemeFrame = new Promise(resolve => requestAnimationFrame(() => {
          resolve(document.getAnimations().filter(a => /^(background-color|color)$/.test(a.transitionProperty)).length);
        }));
      }, { once: true });
    });
    await toggle.tap();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', '脚本加载期间的首次点击应立即生效');
    assert.equal(await page.evaluate(() => window.firstThemeFrame), 0, '脚本就绪前不能留下旧底色');
    await page.locator('.md3-rail-tab[href="/timeline"]').tap();
    await page.waitForURL('**/timeline', { waitUntil: 'commit' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', '脚本就绪前换页也要保留选择');
    resolve();
    await page.waitForFunction(() => window.md3Theme?.read().mode === 'dark');
    await page.reload();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', '首屏选择应能恢复');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await toggle.tap();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
  } finally {
    resolve();
    await page.close();
  }
}

async function checkStoredTheme(browser, baseURL) {
  const page = await browser.newPage({ baseURL, colorScheme: 'light' });
  await page.route('https://**', route => route.abort());
  await page.goto('/');
  const expected = await page.evaluate(async () => {
    const prefs = { ...window.md3Theme.read(), seed: '#1827AB', curated: undefined };
    await window.md3Theme.apply({ ...prefs, mode: 'dark' });
    const color = getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary');
    await window.md3Theme.apply({ ...prefs, mode: 'light' });
    return color;
  });
  await page.reload();
  // 已保存的自选色带有明暗两套色表，翻转时不应再依赖网络。
  await page.route('**/_astro/*.js', route => route.abort());
  await page.locator('.md3-rail [data-md3-theme-toggle]').click();
  assert.equal(await page.evaluate(() => window.md3Theme.targetMode()), 'dark');
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--md-sys-color-primary')), expected);
  await page.close();
}

async function checkThemeToggle(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  page.setDefaultTimeout(10000);
  await page.route('https://**', route => route.abort());
  await page.goto('/');
  const toggle = page.locator('.md3-rail [data-md3-theme-toggle]');
  await page.waitForFunction(() => window.md3Theme && document.querySelector('.md3-rail astro-island:not([ssr])'));
  await page.evaluate(() => {
    window.themeChanges = [];
    window.addEventListener('md3:theme-change', event => window.themeChanges.push(event.detail.resolvedMode));
  });
  const box = await toggle.boundingBox();
  const center = [box.x + box.width / 2, box.y + box.height / 2];
  // 模拟连点中上一次的图标在按下后才更新。旧 SVG 一旦离开 DOM，浏览器可能不再派发 click。
  await page.mouse.move(...center);
  await page.mouse.down();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.locator('.md3-rail [aria-label="切换到浅色"]').waitFor();
  await page.mouse.up();
  assert.deepEqual(await page.evaluate(() => window.themeChanges), ['dark', 'light']);
  for (let i = 0; i < 3; i++) await page.mouse.click(...center);
  await toggle.press('Enter');
  assert.equal(await page.evaluate(() => window.md3Theme.targetMode()), 'light');
  await page.waitForFunction(() => window.themeChanges.length >= 6);
  assert.deepEqual(await page.evaluate(() => window.themeChanges), ['dark', 'light', 'dark', 'light', 'dark', 'light']);

  // 按下和抬起横跨 Astro 移动常驻导航的时刻，原生点击和后备处理合计只应生效一次。
  await page.mouse.down();
  await page.locator('.md3-rail-tab[href="/timeline"]').evaluate(link => link.click());
  await page.waitForURL('**/timeline');
  await page.mouse.up();
  await page.waitForFunction(() => window.themeChanges.length > 6);
  await page.locator('.md3-rail [aria-label="切换到浅色"]').waitFor();
  assert.deepEqual(await page.evaluate(() => window.themeChanges.slice(6)), ['dark']);
  await page.close();
}

async function checkThemePaint(browser, baseURL) {
  const page = await browser.newPage({ baseURL, colorScheme: 'light' });
  page.setDefaultTimeout(10000);
  await page.route('https://**', route => route.abort());
  await page.goto('/');
  await page.locator('.md3-rail astro-island:not([ssr]) .md3-rail-tabs').waitFor();
  const frames = await page.locator('.md3-rail [data-md3-theme-toggle]').evaluate(async toggle => {
    const root = document.documentElement;
    const card = document.querySelector('.home-update--lead');
    const colors = () => [root, card].flatMap(el => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.color];
    });
    const before = colors();
    // 快照捕获期间仍显示旧页，检查新主题真正写入后的第一个绘制帧。
    const painted = new Promise(resolve => {
      window.addEventListener('md3:theme-change', () => requestAnimationFrame(resolve), { once: true });
    });
    toggle.click();
    const target = window.md3Theme.targetMode();
    await painted;
    const first = colors();
    const transitioning = document.getAnimations().filter(a => /^(background-color|color)$/.test(a.transitionProperty));
    for (const animation of transitioning) animation.finish();
    return { before, first, final: colors(), pending: transitioning.length, label: toggle.getAttribute('aria-label'), target };
  });
  assert.equal(frames.target, 'dark');
  assert.notDeepEqual(frames.before, frames.final);
  assert.deepEqual(frames.first, frames.final, '首帧的页面与卡片应同步使用目标前景色和底色');
  assert.equal(frames.pending, 0, '明暗切换不应给正文或控件挂上逐元素颜色渐变');
  assert.equal(frames.label, '切换到浅色');
  await page.close();
}

async function checkThemeFade(browser, baseURL) {
  const page = await browser.newPage({ baseURL, colorScheme: 'light', reducedMotion: 'no-preference' });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://**', route => route.abort());
  await page.goto('/docs/year3/emft/emft-chapter-8-p-i');
  const toggle = page.locator('.md3-rail [data-md3-theme-toggle]');
  const supported = await page.evaluate(() => {
    if (!document.startViewTransition) return false;
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (...args) => {
      const transition = start(...args);
      window.fadeSample = transition.ready.then(() => {
        const button = document.querySelector('.md3-rail [data-md3-theme-toggle]');
        const rect = button.getBoundingClientRect();
        const animations = document.getAnimations();
        const fades = animations.filter(a => a.animationName === 'md3-theme-fade');
        return {
          opacity: fades.map(a => a.effect.getKeyframes().map(frame => Number(frame.opacity))),
          hit: button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)),
          colorTransitions: animations.filter(a => /color$/.test(a.transitionProperty)).length,
        };
      });
      window.fadeFinished = transition.finished;
      return transition;
    };
    return true;
  });
  await toggle.click();
  if (supported) {
    assert.deepEqual(await page.evaluate(() => window.fadeSample), {
      opacity: [[1, 0]], hit: true, colorTransitions: 0,
    }, '长文只淡出旧画面且按钮始终可点击');
    await page.evaluate(() => window.fadeFinished);
    assert.equal(await page.locator('html[data-md3-theme-fade]').count(), 0);
    await page.evaluate(() => { window.fadeSample = null; });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
  assert.equal(await page.evaluate(() => Boolean(window.fadeSample)), false);
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkSidebarSwitch(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, hasTouch: true });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://**', route => route.abort());
  async function openNote(path, drawer = false) {
    if (drawer) await page.locator('[data-md3-drawer-open]').tap();
    // 在换页后首次绘制前采样，避免等待 locator 稳定把淡入延迟掩盖掉。
    await page.evaluate(() => {
      window.readingFrame = new Promise(resolve => {
        document.addEventListener('astro:after-swap', () => requestAnimationFrame(() => {
          const sections = document.querySelectorAll('.docs-sidebar, .docs-reading, .md3-article-header, .md3-article-header > h1, .docs-prose-body, .docs-toc');
          resolve({
            body: !!document.querySelector('.docs-prose-body'),
            hidden: [...sections].filter(el => getComputedStyle(el).opacity !== '1').map(el => el.className || el.tagName),
            oldPage: document.getAnimations().some(a => a.animationName === 'md3-depart'),
          });
        }), { once: true });
      });
    });
    const link = page.locator(`${drawer ? '.docs-drawer' : '.docs-sidebar'} a[href="${path}"]`);
    if (drawer) await link.tap();
    else await link.click();
    await page.waitForURL('**' + path);
    assert.deepEqual(await page.evaluate(() => window.readingFrame), { body: true, hidden: [], oldPage: false }, path);
    assert.equal(await page.locator('dialog[open]').count(), 0);
  }

  await page.goto('/docs/year4/mc/lecture-1');
  await openNote('/docs/year4/mc/lecture-2-i');
  await openNote('/docs/year4/mc/lecture-1');
  assert.ok(await page.locator('html').evaluate(el => el.hasAttribute('data-reverse')));
  assert.equal(await page.locator('.docs-sidebar [aria-current="page"]').getAttribute('href'), '/docs/year4/mc/lecture-1');

  // 按固定位置连点，让按下与松开能跨过页面替换。每次点击都应交给路由且只交一次。
  const sequence = ['lecture-2-i', 'lecture-2-ii', 'lecture-3-i', 'lecture-1', 'lecture-3-ii']
    .map(name => '/docs/year4/mc/' + name);
  const points = await page.evaluate(paths => {
    window.sidebarTargets = [];
    document.addEventListener('astro:before-preparation', event => window.sidebarTargets.push(event.to.pathname));
    return paths.map(path => {
      const rect = document.querySelector(`.docs-sidebar a[href="${path}"]`).getBoundingClientRect();
      return [rect.left + rect.width / 2, rect.top + rect.height / 2];
    });
  }, sequence);
  for (const [x, y] of points) {
    await page.mouse.click(x, y, { delay: 15 });
    await page.waitForTimeout(60);
  }
  await page.waitForURL('**' + sequence.at(-1));
  await page.locator('.docs-toc astro-island:not([ssr])').waitFor({ state: 'attached' });
  assert.deepEqual(await page.evaluate(() => window.sidebarTargets), sequence);
  assert.equal(await page.locator('.docs-sidebar [aria-current="page"]').getAttribute('href'), sequence.at(-1));
  await page.goto('/docs/notes');
  await openNote('/docs/syntax/academic-containers');
  await page.setViewportSize({ width: 390, height: 844 });
  await openNote('/docs/notes', true);
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkSidebarFallback(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 540 } });
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => Object.defineProperty(document, 'startViewTransition', { value: undefined }));
  await page.route('https://**', route => route.abort());
  await page.goto('/docs/year3/epmf/block-4/lecture-15');
  await page.waitForFunction(() => document.querySelector('.docs-sidebar[data-scrollable]')?.scrollTop > 0);
  // 在“下一篇”换页前后各取一次值，不能等高亮把滚动位置重新拉回后才检查。
  await page.evaluate(async () => {
    await document.fonts.ready;
    const sidebar = document.querySelector('.docs-sidebar');
    await Promise.all(sidebar.getAnimations().map(a => a.finished));
    document.addEventListener('astro:before-swap', () => {
      const top = sidebar.scrollTop;
      const fading = sidebar.parentElement.getAnimations().some(a => a.animationName === 'md3-wait');
      document.addEventListener('astro:after-swap', () => {
        window.keptSidebar = !fading && top > 0 && sidebar === document.querySelector('.docs-sidebar')
          && Math.abs(top - sidebar.scrollTop) < 1 && getComputedStyle(sidebar).opacity === '1';
      }, { once: true });
    }, { once: true });
    document.querySelector('.docs-next a[rel="next"]').click();
  });
  await page.waitForFunction(() => window.keptSidebar !== undefined);
  assert.equal(await page.evaluate(() => window.keptSidebar), true, '原生转场不可用时左栏应保持可见和原滚动位置');
  await page.close();
}

async function checkReadingTools(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  await page.route('https://**', route => route.abort());
  await page.goto('/docs/year4/wsn/lecture-15');
  await page.locator('.docs-toc astro-island:not([ssr])').waitFor({ state: 'attached' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied = text; } } });
    scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2);
  });
  await page.waitForFunction(() => document.querySelector('[data-md3-progress-percent]').textContent === '50%');
  const offset = await page.locator('.docs-toc-progress__bar').evaluate(el => parseFloat(getComputedStyle(el).strokeDashoffset));
  assert.ok(Math.abs(offset - .5) < .01, '半程时应显示一半波形');
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 780 });
    const formulas = page.locator('.docs-prose-body > .katex-display > .katex');
    const index = await formulas.evaluateAll(items => items.findIndex(el => el.scrollWidth > el.clientWidth + 50));
    assert.ok(index >= 0, '缺少可横滚的长公式');
    const formula = formulas.nth(index);
    const tex = await formula.evaluate(el => {
      window.copied = '';
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      el.scrollLeft = 0;
      return el.querySelector('annotation').textContent.trim();
    });
    const button = formula.locator('+ [data-math-copy]');
    const graphic = formula.locator('.katex-html');
    const start = await button.boundingBox();
    const left = (await graphic.boundingBox()).x;
    await formula.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    const end = await graphic.boundingBox();
    assert.ok(left - end.x > 40 && end.x + end.width <= start.x, '公式末尾应滚到复制按钮左侧');
    assert.ok(Math.abs((await button.boundingBox()).x - start.x) < 1, '横向滚动不应带走复制按钮');
    await button.tap();
    assert.equal(await page.evaluate(() => window.copied), tex);
  }
  await page.close();
}

async function checkNavigationStyles(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  page.setDefaultTimeout(10000);
  await page.route('https://**', route => route.abort());
  await page.goto('/docs/year4/mc');
  const layout = await page.evaluate(() => [...document.styleSheets]
    .find(sheet => sheet.href && [...sheet.cssRules].some(rule => rule.cssText.includes('.docs-layout')))
    ?.ownerNode.getAttribute('href'));
  assert.ok(layout, '缺少文档布局样式表');

  // 模拟发布时 HTML 与静态资源缓存不同步。第一次主样式 404，下一页同一地址恢复。
  const next = '/_astro/replacement.css';
  let available = false;
  await page.route('**/docs/year4/mc/lecture-3-*', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(layout, next) });
  });
  await page.route(url => url.pathname === next, route => available
    ? route.continue({ url: new URL(layout, baseURL).href })
    : route.fulfill({ status: 404, contentType: 'text/html', body: 'Not found' }));
  await page.evaluate(() => {
    window.styledSwaps = [];
    document.addEventListener('astro:after-swap', () => window.styledSwaps.push(
      getComputedStyle(document.querySelector('.md3-rail')).position === 'fixed'
      && getComputedStyle(document.querySelector('.docs-layout')).display === 'grid'));
  });
  const buttonPadding = [];
  for (const chapter of ['lecture-3-i', 'lecture-3-ii']) {
    const path = '/docs/year4/mc/' + chapter;
    await page.locator(`.docs-sidebar a[href="${path}"]`).click();
    await page.waitForURL('**' + path);
    assert.equal(await page.evaluate(() => window.styledSwaps.at(-1)), true, '切页瞬间不能丢失导航和正文布局');
    const obsolete = available ? layout : next;
    await page.locator(`link[rel="stylesheet"][href^="${obsolete}"]`).waitFor({ state: 'detached' });
    const expected = available ? next : layout;
    assert.ok(await page.locator(`link[rel="stylesheet"][href^="${expected}"]`).evaluate(el => el.sheet?.cssRules.length));
    buttonPadding.push(await page.locator('.docs-meta button').evaluate(el => getComputedStyle(el).paddingInlineStart));
    available = true;
  }
  assert.equal(buttonPadding[1], buttonPadding[0], '样式表换序后基础重置不能覆盖打印按钮的内边距');
  await page.close();
}

// 从首页书架独立取实际课程，包含没有源 index 的新课。按分区核对，防止漏项和错放抵消。
async function expectedRailLinks(page, groups) {
  const response = await page.request.get('/');
  assert.ok(response.ok(), '无法读取首页书架');
  const cards = await page.evaluate(html => {
    const home = new DOMParser().parseFromString(html, 'text/html');
    return Array.from(home.querySelectorAll('#library a[data-home-note]'),
      card => [card.dataset.homeNote, card.getAttribute('href')]);
  }, await response.text());
  assert.ok(cards.length, '首页书架缺少入口');
  const expected = new Map(groups.map(({ id }) => [id, []]));
  for (const [section, href] of cards) {
    assert.ok(expected.has(section) && href, `书架入口缺少分区或链接 ${section} ${href}`);
    expected.get(section).push(href);
  }
  expected.get('misc').push('/docs/notes');
  for (const course of courses) {
    for (const link of course.externalLinks ?? []) expected.get(course.section).push(link.href);
  }
  return expected;
}

async function checkMobileRail(browser, baseURL) {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 393, height: 780 },
    hasTouch: true,
    isMobile: browser.browserType() !== firefox,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://**', route => route.abort());
  await page.goto('/timeline', { waitUntil: 'domcontentloaded' });
  const tabs = page.locator('.md3-rail-tab:visible');
  const notes = page.getByRole('button', { name: '笔记', exact: true });
  const pane = page.locator('.md3-rail-pane[data-open]');
  const sections = pane.getByRole('radio');
  await notes.waitFor();
  assert.deepEqual(await tabs.allInnerTexts(), ['首页', '时间线', '笔记', '设计系统']);

  // 滚动到原来被年份导航切开的封面，检查固定层位置和实际点击命中。
  await page.locator('.timeline-card').filter({ hasText: '工程项目管理与财务' }).first().scrollIntoViewIfNeeded();
  for (const [width, height] of [[320, 640], [844, 390], [393, 780]]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const rail = rect('.md3-rail');
      const material = getComputedStyle(document.querySelector('.md3-rail'), '::before');
      const sample = document.createElement('canvas').getContext('2d');
      sample.fillStyle = material.backgroundColor;
      sample.fillRect(0, 0, 1, 1);
      const alpha = sample.getImageData(0, 0, 1, 1).data[3] / 255;
      const years = rect('.timeline-nav');
      const tools = rect('.md3-topbar-actions');
      const controls = [...document.querySelectorAll('.timeline-nav a, .md3-topbar-actions button, .md3-rail-tab')];
      return {
        inset: Math.min(rail.left, innerWidth - rail.right, innerHeight - rail.bottom),
        alpha,
        acrylic: alpha > 0 && alpha < .7 && (material.backdropFilter || material.webkitBackdropFilter).includes('blur(')
          && material.backgroundImage.includes('gradient') && material.backgroundImage.includes('url(')
          && material.pointerEvents === 'none',
        hit: controls.every(control => {
          const box = control.getBoundingClientRect();
          return control.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }),
        sameRow: years.right <= tools.left + 1 && tools.top >= years.top && tools.bottom <= years.bottom + 1,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    assert.ok(layout.inset >= 10 && layout.acrylic && layout.hit && layout.sameRow && layout.overflow === 0, JSON.stringify(layout));
  }

  const groups = site.navigation.filter(item => item.kind === 'group');
  const expected = await expectedRailLinks(page, groups);
  await notes.tap();
  await pane.waitFor();
  assert.deepEqual(await sections.allInnerTexts(), groups.map(item => item.label));
  const row = await sections.first().boundingBox();
  // 最后打开第三年，继续验证从菜单进入 DSP、收起和恢复焦点。
  const visitOrder = groups.filter(item => item.id !== 'year3').concat(groups.filter(item => item.id === 'year3'));
  for (const { id, label } of visitOrder) {
    const group = pane.getByRole('radio', { name: label, exact: true });
    await group.tap();
    assert.equal(await group.getAttribute('aria-checked'), 'true');
    assert.ok(Math.abs((await group.boundingBox()).y - row.y) < 1, '切换分区时选择器不应跳动');
    const links = await pane.locator('a').evaluateAll(items => items.map(item => item.href));
    if (id === 'year4') assert.match(await pane.locator('a[href="/docs/year4/wsn"]').innerText(), /无线传感器网络 WSN/);
    const targets = expected.get(id).map(href => new URL(href, baseURL).href);
    assert.deepEqual(links.sort(), targets.sort(), `${label} 的导航链接缺失、重复或分组不符`);
  }
  await pane.locator('a[href="/docs/year3/dsp"]').tap();
  await page.waitForURL('**/docs/year3/dsp');
  await pane.waitFor({ state: 'hidden' });
  assert.equal(await notes.getAttribute('aria-current'), 'location');
  await notes.tap();
  await pane.waitFor();
  assert.equal(await pane.locator('[aria-checked="true"]').innerText(), '第三年');
  await page.keyboard.press('Escape');
  assert.ok(await notes.evaluate(el => el === document.activeElement));
  await page.setViewportSize({ width: 1280, height: 840 });
  await page.locator('.md3-rail-tabs[data-orientation="vertical"]').waitFor();
  assert.equal(await tabs.count(), site.navigation.length);
  assert.equal(await page.locator('.md3-rail-tab[aria-current]').innerText(), '第三年');
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkCourseLyric(page) {
  const aligned = await page.locator('[data-course-landing] .docs-prose-body > .md3-lyric-card').evaluate(card => {
    const rect = selector => card.querySelector(selector).getBoundingClientRect();
    const lyrics = rect('.lyric-card-body');
    const cover = rect('.lyric-card-album-cover-frame');
    const title = rect('.lyric-card-title');
    const artist = rect('.lyric-card-artist');
    if (card.scrollWidth > card.clientWidth + 1 || title.bottom > artist.top) return false;
    if (matchMedia('(max-width: 640px)').matches) {
      return title.top >= lyrics.bottom && Math.abs(title.right - artist.right) < 1
        && title.right <= cover.left && cover.left - title.right <= 20;
    }
    const center = r => r.left + r.width / 2;
    return title.top >= cover.bottom && [title, artist].every(r =>
      r.left >= lyrics.right && Math.abs(center(r) - center(cover)) < 1);
  });
  assert.ok(aligned, '课程歌词的曲名与歌手应和右侧封面排在一起');
}

async function checkLyricCover(browser, baseURL) {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 393, height: 785 },
    hasTouch: true,
    isMobile: browser.browserType() !== firefox,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10000);
  await page.route('https://**', route => route.abort());
  await page.goto('/docs/year4/adc/lecture-15', { waitUntil: 'domcontentloaded' });
  const frame = page.locator('.md3-lyric-cover__frame').first();
  const toggle = frame.locator('[data-furigana-toggle]');
  await page.waitForFunction(() => customElements.get('md3-lyric-card') !== undefined);
  await frame.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.evaluate(() => document.fonts.ready);

  // 正好点在收起时的音乐链接位置，首击只能打开歌词，不能跳出站点。
  const tap = await frame.locator('.lyric-card-music-link').first().evaluate(el => {
    const box = el.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  });
  await page.touchscreen.tap(...tap);
  await toggle.waitFor();
  assert.equal(page.context().pages().length, 1);
  assert.equal(await frame.locator('.lyric-card-artist').innerText(), 'MyGO!!!!!');

  for (const width of [393, 320, 768]) {
    await page.setViewportSize({ width, height: 785 });
    for (const pressed of ['true', 'false']) {
      await toggle.tap();
      assert.equal(await toggle.getAttribute('aria-pressed'), pressed);
      const fits = await frame.evaluate(el => {
        const box = el.getBoundingClientRect();
        const content = el.querySelector('.md3-lyric-cover__content');
        const button = el.querySelector('[data-furigana-toggle]');
        const label = document.createRange();
        label.selectNodeContents(button);
        const layers = el.querySelectorAll('.md3-lyric-line, .lyric-card-title, .lyric-card-artist, .lyric-card-music-link, [data-furigana-toggle]');
        return content.scrollHeight <= content.clientHeight + 1
          && label.getBoundingClientRect().height < 24
          && button.clientHeight >= 44
          && [...layers].every(layer => {
            const r = layer.getBoundingClientRect();
            return r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom - 8;
          });
      });
      assert.ok(fits, `歌词卡越界或注音按钮折行，宽度 ${width}，注音 ${pressed}`);
    }
  }
  await page.touchscreen.tap(10, 100);
  await toggle.waitFor({ state: 'hidden' });
  await page.close();
}

async function checkMagneticCursor(browser, baseURL) {
  const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(10000);
  await page.route('https://**', route => route.abort());
  const cursor = page.locator('[data-md3-cursor]');

  async function snap(selector) {
    const target = page.locator(selector).first();
    // 入场时控件可能移动超过半个行高，等它停稳再把鼠标移过去。
    await target.scrollIntoViewIfNeeded();
    await page.waitForFunction(selector => {
      const el = document.querySelector(selector);
      return el && !el.closest('astro-island[ssr], [data-md3-reveal="pending"]') && !document.getAnimations().some(a =>
        ['md3-rise', 'md3-arrive'].includes(a.animationName) && a.effect.target.contains(el));
    }, selector);
    await target.hover();
    // 检查反色层实际位置和大小，不能只凭悬停时圆点变大判断。
    await page.waitForFunction(selector => {
      const dot = document.querySelector('[data-md3-cursor].is-visible.-chip');
      if (!dot) return false;
      const a = document.querySelector(selector).getBoundingClientRect();
      const b = dot.getBoundingClientRect();
      return Math.abs(b.width - Math.max(24, a.width)) < 1 && Math.abs(b.height - Math.max(24, a.height)) < 1
        && Math.abs(b.left + b.width / 2 - a.left - a.width / 2) < 1
        && Math.abs(b.top + b.height / 2 - a.top - a.height / 2) < 1;
    }, selector);
  }

  await page.goto('/');
  await snap('.home-actions a[href="#library"]');
  await page.locator('.home-actions button').click();
  await page.locator('dialog[open]').waitFor();
  await cursor.waitFor({ state: 'hidden' });
  await page.keyboard.press('Escape');
  await page.locator('html.md3-custom-cursor').waitFor();
  await snap('#library button[role="radio"]');
  await page.locator('.home-note').first().hover();
  await page.locator('[data-md3-cursor].-active:not(.-chip)').waitFor();
  assert.equal(await cursor.evaluate(el => el.style.width), '', '大卡片不能沿用上一枚胶囊的宽度');
  await snap('.home-note__meta > svg');
  await page.locator('.md3-rail-tab[href="/timeline"]').click();
  await snap('.timeline-nav a');
  await snap('.timeline-details summary');

  await page.goto('/docs/year4/mc/lecture-1');
  await snap('.docs-sidebar a[aria-current="page"]');
  await snap('.docs-toc-link');
  await snap('.md3-doc-print-btn');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await cursor.waitFor({ state: 'hidden' });
  await page.close();
}

// npm run build && npm run test:motion。只访问本地静态产物，外部诗句和歌曲不参与测试。
test('生产构建的页面动效和可交互性', async (t) => {
  const server = await preview({ configFile: false, logLevel: 'silent', server: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.stop());
  const baseURL = server.urls.local[0];
  for (const engine of [chromium, webkit, firefox]) {
    await t.test(engine.name(), async (t) => {
      const browser = await engine.launch(engine === chromium ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {});
      t.after(() => browser.close());
      await t.test('首屏脚本还未就绪时的明暗按钮', () => checkEarlyThemeToggle(browser, baseURL));
      await t.test('自选色恢复后可离线切换明暗', () => checkStoredTheme(browser, baseURL));
      await t.test('明暗切换支持连续点击、键盘和跨页按压', () => checkThemeToggle(browser, baseURL));
      await t.test('明暗切换首帧前景色和底色一致', () => checkThemePaint(browser, baseURL));
      await t.test('长文明暗切换只淡出旧画面并尊重减弱动效', () => checkThemeFade(browser, baseURL));
      await t.test('从课纲和移动目录切换讲义或独立笔记时首帧即可阅读', () => checkSidebarSwitch(browser, baseURL));
      await t.test('无原生转场时从页尾换篇保持左栏亮度与滚动位置', () => checkSidebarFallback(browser, baseURL));
      await t.test('本页目录的波形与阅读进度一致，移动端横滚公式仍能原位复制', () => checkReadingTools(browser, baseURL));
      await t.test('切页时主样式加载失败保留原布局，恢复后切换到新样式', () => checkNavigationStyles(browser, baseURL));
      await t.test('移动端悬浮导航、笔记分区与时间线', () => checkMobileRail(browser, baseURL));
      await t.test('触屏歌词封面、注音和歌曲署名', () => checkLyricCover(browser, baseURL));
      await t.test('反色指针吸附控件、释放大卡片并尊重系统偏好', () => checkMagneticCursor(browser, baseURL));
      const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://**', route => route.abort());
      await page.addInitScript(() => {
        window.swaps = 0;
        window.awNavigationTargets = [];
        document.addEventListener('astro:before-preparation', (event) => window.awNavigationTargets.push(event.to.pathname));
        document.addEventListener('astro:after-swap', () => window.swaps++);
        document.addEventListener('astro:before-swap', (event) => {
          event.viewTransition.ready.then(() => {
            const dest = document.querySelector('.md3-rail-tab[href="/lab"]').getBoundingClientRect();
            const hit = document.elementFromPoint(dest.left + 8, dest.top + 8);
            window.railClickable = !!hit?.closest('.md3-rail-tab');
            window.exit = document.getAnimations()
              .filter(a => a.animationName === 'md3-depart')
              .map(a => a.effect.getTiming().delay);
          }, () => {});
        });
      });
      async function navigate(selector, motion) {
        const count = await page.evaluate(() => window.swaps);
        await page.locator(selector).first().click();
        await page.waitForFunction(n => window.swaps > n, count);
        assert.equal(await page.locator('html').getAttribute('data-motion'), motion);
      }
      const geometry = () => page.locator('main, .home-hero__glass, .docs-reading, .timeline-page').evaluateAll(
        nodes => nodes.map(node => {
          const { x, width } = node.getBoundingClientRect();
          return [x, width, scrollY];
        }));
      async function modal(trigger) {
        const before = await geometry();
        await page.locator(trigger).click();
        await page.locator('dialog[open]').waitFor();
        assert.deepEqual(await geometry(), before, '弹窗打开时页面位移');
        await page.keyboard.press('Escape');
        await page.waitForSelector('dialog[open]', { state: 'detached' });
        assert.deepEqual(await geometry(), before, '弹窗关闭时页面位移');
      }

      await page.goto('/');
      await page.waitForFunction(() => document.querySelector('.md3-rail astro-island:not([ssr])'));
      await page.waitForFunction(() => ['Hero Flex', 'Hero Serif'].every(name =>
        [...document.fonts].some(font => font.family.includes(name) && font.status === 'loaded')));
      await page.waitForFunction(() => document.querySelector('[data-fluted-glass]')?.dataset.flutedGlass !== 'pending');
      await page.evaluate(() => document.fonts.ready);
      await modal('.md3-rail [data-md3-studio-trigger]');
      await modal('.md3-rail [data-md3-search-trigger]');
      await navigate('.home-actions a[href="/lab"]', 'rail');
      if (await page.evaluate(() => !!document.startViewTransition)) {
        await page.waitForFunction(() => window.exit !== undefined);
        assert.equal(await page.evaluate(() => window.railClickable), true);
        assert.ok(await page.evaluate(() => new Set(window.exit).size >= 2), '退场应有多个时间点');
      }
      await navigate('.md3-rail-tab[href="/timeline"]', 'rail');
      await navigate('.md3-rail-tab[href="/"]', 'rail');
      const swaps = await page.evaluate(() => window.swaps);
      await page.locator('.home-actions a[href="#library"]').click();
      await page.waitForURL('**/#library');
      assert.equal(await page.evaluate(() => window.swaps), swaps, '同页锚点不应换页');
      // Firefox 先写入 hash 才开始平滑滚动，不能在滚动途中点击移动中的卡片。
      await page.waitForFunction(() => {
        const target = document.getElementById('library');
        const y = target.getBoundingClientRect().top;
        return Math.abs(y - parseFloat(getComputedStyle(target).scrollMarginTop || '0')) < 2
          || scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
      });
      await navigate('#library a[href="/docs/year4/mc"]', 'detail');
      await checkCourseLyric(page);
      await page.evaluate(() => { window.sidebar = document.querySelector('.docs-sidebar'); });
      await navigate('.docs-sidebar a[href="/docs/year4/mc/lecture-1"]', 'lesson');
      assert.ok(await page.evaluate(() => window.sidebar === document.querySelector('.docs-sidebar')));
      await page.goBack();
      await page.waitForFunction(() => document.querySelector('.docs-layout[data-course-landing]') && document.documentElement.hasAttribute('data-reverse'));
      await page.locator('.md3-rail-tab[aria-label="第四年"]').click();
      // 分段检查展开过程，避免仅检查停稳后的面板而漏掉回弹时的缝隙。
      const maxGap = await page.locator('.md3-rail-pane[data-open]').evaluate(pane => {
        const edge = document.querySelector('.md3-rail-scroll').getBoundingClientRect().right;
        const slide = pane.getAnimations().find(animation => animation.transitionProperty === 'translate');
        if (!slide) throw new Error('未检测到侧栏的滑入动画');
        const duration = slide.effect.getTiming().duration;
        let gap = 0;
        for (let i = 0; i <= 24; i++) {
          slide.currentTime = duration * i / 24;
          gap = Math.max(gap, pane.getBoundingClientRect().left - edge);
        }
        return gap;
      });
      assert.ok(maxGap < 0.5, `侧栏展开时与图标栏之间出现 ${maxGap}px 的缝隙`);
      await navigate('.md3-rail-pane a[href="/docs/year4/adc"]', 'course');
      assert.ok(await page.evaluate(() => window.sidebar !== document.querySelector('.docs-sidebar')));
      // 使用物理坐标点击，不能依赖 locator 等待动画结束。连点时中间页面可以取消，
      // 每次输入都必须到达路由，且最后点击的页面必须胜出。
      const buttons = await page.locator('a.md3-rail-tab').evaluateAll(links => Object.fromEntries(links.map(link => {
        const rect = link.getBoundingClientRect();
        return [link.pathname, [rect.left + rect.width / 2, rect.top + rect.height / 2]];
      })));
      const sequence = ['/', '/timeline', '/lab', '/timeline', '/', '/lab'];
      await page.evaluate(() => { window.awNavigationTargets = []; });
      for (const path of sequence) {
        await page.mouse.click(...buttons[path]);
        await page.waitForTimeout(75);
      }
      await page.waitForFunction(() => location.pathname === '/lab' && !document.documentElement.hasAttribute('data-astro-transition'));
      assert.deepEqual(await page.evaluate(() => window.awNavigationTargets), sequence);
      await page.locator('.md3-rail-tab[aria-label="第四年"]').click();
      await navigate('.md3-rail-pane a[href="/docs/year4/adc"]', 'rail');
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
      await checkCourseLyric(page);
      await modal('[data-md3-drawer-open]');
      await navigate('.md3-rail-tab[href="/"]', 'still');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.evaluate(() => document.getAnimations().some(a => a.animationName === 'md3-arrive')), false);
      // 标题的链接覆盖整张主卡，但不能挡住单篇讲义。
      const recentTargets = await page.locator('.home-update--lead').evaluate(card => {
        card.scrollIntoView({ block: 'center', behavior: 'instant' });
        const course = card.querySelector('h3 a');
        const hit = (x, y) => document.elementFromPoint(x, y)?.closest('a');
        const box = card.getBoundingClientRect();
        return hit(box.right - 12, box.top + box.height / 2) === course
          && [...card.querySelectorAll('.media-card__cover, h3, .home-update__stage, .home-update__more, .home-update__notes a')]
            .every(el => {
              const rect = el.getBoundingClientRect();
              return hit(rect.left + rect.width / 2, rect.top + rect.height / 2) === (el.matches('a') ? el : course);
            });
      });
      assert.ok(recentTargets, '近期更新主卡的课程链接或讲义链接被遮挡');
      // 封面与玻璃层在悬停、键盘展开和移动端都沿用同一组圆角。
      const checkCover = async (selector, expected) => {
        const frame = page.locator(selector).first();
        const radii = await frame.evaluate(el => {
          const layers = el.querySelectorAll(':scope > img, :scope > .md3-lyric-cover__backdrop, :scope > .md3-lyric-cover__glass');
          return [el, ...layers].map(layer => getComputedStyle(layer).borderTopLeftRadius);
        });
        assert.ok(radii.length >= 2 && radii.every(value => value === expected), `${selector} 圆角不一致 ${radii}`);
      };
      await page.goto('/docs/syntax/native-components');
      await checkCover('.lyric-card-album-cover-frame', '16px');
      const cover = page.locator('.md3-lyric-cover__frame').first();
      await cover.focus();
      await checkCover('.md3-lyric-cover__frame', '20px');
      await cover.blur();
      await page.setViewportSize({ width: 1440, height: 900 });
      await cover.hover();
      await checkCover('.md3-lyric-cover__frame', '28px');

      // 相同的圆角半径也可能漏光。用纯白封面检查暗色蒙层的弧线是否比内侧更亮。
      await cover.evaluate(async el => {
        const white = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><rect width="16" height="9" fill="white"/></svg>';
        await Promise.all([...el.querySelectorAll('img')].map(img => {
          img.src = white;
          return img.decode();
        }));
      });
      const corner = await sharp(await cover.screenshot({ scale: 'css' }))
        .extract({ left: 0, top: 0, width: 28, height: 28 }).greyscale().raw().toBuffer();
      const inside = corner.at(-1);
      assert.ok(inside < 150 && Math.max(...corner) <= inside + 8, `歌词封面圆角过亮，峰值 ${Math.max(...corner)}，内侧 ${inside}`);

      await page.goto('/docs/syntax/music-player');
      await checkCover('.md3-song-card__cover-frame', '16px');
      assert.deepEqual(errors, []);
    });
  }
});
