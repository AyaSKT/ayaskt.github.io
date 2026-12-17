import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'astro';
import sharp from 'sharp';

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
  assert.deepEqual(await tabs.allInnerTexts(), ['首页', '时间线', '笔记', '实验室']);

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

  await notes.tap();
  await pane.waitFor();
  assert.deepEqual(await sections.allInnerTexts(), ['第四年', '第三年', '早期', '杂项']);
  const row = await sections.first().boundingBox();
  const links = new Set();
  for (const name of ['第四年', '早期', '杂项', '第三年']) {
    const group = pane.getByRole('radio', { name });
    await group.tap();
    assert.equal(await group.getAttribute('aria-checked'), 'true');
    assert.ok(Math.abs((await group.boundingBox()).y - row.y) < 1, '切换分区时选择器不应跳动');
    for (const href of await pane.locator('a').evaluateAll(items => items.map(item => item.href))) links.add(href);
  }
  assert.equal(links.size, 18, '课程、杂项和外链均需可达');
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
  assert.equal(await tabs.count(), 7);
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

// npm run build && npm run test:motion。只访问本地静态产物，外部诗句和歌曲不参与测试。
test('生产构建的页面动效和可交互性', async (t) => {
  const server = await preview({ configFile: false, logLevel: 'silent', server: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.stop());
  const baseURL = server.urls.local[0];
  for (const engine of [chromium, webkit, firefox]) {
    await t.test(engine.name(), async (t) => {
      const browser = await engine.launch(engine === chromium ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {});
      t.after(() => browser.close());
      await t.test('切页时主样式加载失败保留原布局，恢复后切换到新样式', () => checkNavigationStyles(browser, baseURL));
      await t.test('移动端悬浮导航、笔记分区与时间线', () => checkMobileRail(browser, baseURL));
      await t.test('触屏歌词封面、注音和歌曲署名', () => checkLyricCover(browser, baseURL));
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
