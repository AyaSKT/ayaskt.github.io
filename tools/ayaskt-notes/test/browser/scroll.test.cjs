'use strict';

// 在插件目录运行 node --test test/browser/scroll.test.cjs，使用博客已有的 Playwright。
const path = require('node:path');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium, firefox, webkit } = require('playwright');

for (const engine of [chromium, firefox, webkit]) {
  test(engine.name() + ' 双向滚动、解绑后独立阅读、重排与回传抑制', async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 640, height: 500 } });
    await page.setContent(`
      <style>body{margin:0} #bar{position:sticky;top:0;height:48px} p{height:90px;margin:0} #content{padding-top:32px}</style>
      <header id="bar"><button id="follow"><span></span></button></header><div id="content"></div>
    `);
    await page.addStyleTag({ path: path.resolve(__dirname, '../../media/preview.css') });
    await page.addStyleTag({ content: '#bar { padding: 0; }' });
    await page.addScriptTag({ path: path.resolve(__dirname, '../../media/scroll.js') });
    await page.evaluate(() => {
      const content = document.getElementById('content');
      for (let i = 0; i < 75; i++) {
        const p = document.createElement('p');
        p.dataset.sourceLine = 4 * i + 4;
        content.append(p);
      }
      const tall = content.children[2];
      tall.style.height = '460px';
      tall.insertAdjacentHTML('afterend', '<details><summary>解答</summary><p data-source-line="14" style="height:570px">分步说明</p></details>');
      window.scrollMessages = [];
      window.sync = createScrollBinding(content, document.getElementById('follow'), (type, data) => scrollMessages.push({ type, ...data }));
      window.start = { mode: 'preview', line: 12, linked: true, lineCount: 303 };
      sync.render(start, 0);
    });
    async function checkPosition(y, count) {
      const result = await page.evaluate(() => new Promise(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
          resolve({ y: window.scrollY, events: scrollMessages });
        })));
      }));
      assert.ok(Math.abs(result.y - y) < 2, result.y + ' expected ' + y);
      assert.equal(result.events.length, count);
      return result.events;
    }

    await checkPosition(206, 0);
    await page.evaluate(() => { window.scrollTo(0, 306); window.scrollTo(0, 396); });
    const [event] = await checkPosition(396, 1);
    assert.equal(event.type, 'reveal');
    assert.ok(event.line > 13 && event.line < 14, '折叠的解答不能影响定位');
    await page.evaluate(() => sync.follow(scrollMessages[0].line));
    await checkPosition(396, 1);

    // Playwright 的自动定位会先把吸顶工具栏滚进 scroll-padding 区，改用按钮的可见中心。
    const button = await page.locator('#follow').boundingBox();
    await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
    assert.equal(await page.evaluate(() => scrollMessages.at(-1).type), 'toggleScroll');
    await page.evaluate(() => { sync.binding({ linked: false }); window.scrollTo(0, 1570); });
    await checkPosition(1570, 2);
    await page.evaluate(() => { sync.follow(17); sync.render({ ...start, linked: false }, window.scrollY); });
    await checkPosition(1570, 2);
    await page.evaluate(() => sync.binding({ linked: true, line: 12 }));
    await checkPosition(206, 2);

    const before = await page.evaluate(() => {
      sync.follow(50);
      const top = window.scrollY;
      document.querySelector('details').open = true;
      return top;
    });
    await checkPosition(before, 2);
    await page.evaluate(() => sync.follow(50));
    await checkPosition(before + 570, 2);
    await page.evaluate(() => { sync.render({ ...start, mode: 'selection' }, 0); window.scrollTo(0, 2200); });
    await checkPosition(2200, 2);
    await page.evaluate(() => sync.render({ ...start, line: 1 }, 0));
    await checkPosition(0, 2);
  });
}
