import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'astro';

// npm run build && npm run test:motion。只访问本地静态产物，外部诗句和歌曲不参与测试。
test('生产构建的页面动效和可交互性', async (t) => {
  const server = await preview({ configFile: false, logLevel: 'silent', server: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.stop());
  const baseURL = server.urls.local[0];
  for (const engine of [chromium, webkit, firefox]) {
    await t.test(engine.name(), async (t) => {
      const browser = await engine.launch(engine === chromium ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {});
      t.after(() => browser.close());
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
      await page.evaluate(() => { window.sidebar = document.querySelector('.docs-sidebar'); });
      await navigate('.docs-sidebar a[href="/docs/year4/mc/lecture-1"]', 'lesson');
      assert.ok(await page.evaluate(() => window.sidebar === document.querySelector('.docs-sidebar')));
      await page.goBack();
      await page.waitForFunction(() => document.querySelector('.docs-layout[data-course-landing]') && document.documentElement.hasAttribute('data-reverse'));
      await page.locator('.md3-rail-tab[aria-label="第四年"]').click();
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
      await modal('[data-md3-drawer-open]');
      await navigate('.md3-rail-tab[href="/"]', 'still');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await page.evaluate(() => document.getAnimations().some(a => a.animationName === 'md3-arrive')), false);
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
      await page.setViewportSize({ width: 1440, height: 900 });
      await cover.hover();
      await checkCover('.md3-lyric-cover__frame', '28px');
      await page.goto('/docs/syntax/music-player');
      await checkCover('.md3-song-card__cover-frame', '16px');
      assert.deepEqual(errors, []);
    });
  }
});
