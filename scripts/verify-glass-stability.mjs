/**
 * Run against a production preview. Set PLAYWRIGHT_MODULE to an absolute index.mjs
 * path if Playwright is installed outside the project.
 * BASE=http://localhost:4173 node --test scripts/verify-glass-stability.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const origin = new URL(process.env.BASE || 'http://localhost:4173').origin
const lecture = '/Y4S1/ADC/Lecture%201.html'

async function withPage(mode, run) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.5 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route(url => url.origin !== origin, route => route.abort())
    await page.addInitScript(mode => {
      // Model the browser's capability decision. The positive case must also
      // exercise the real shader and loseContext on software-only CI machines.
      const original = HTMLCanvasElement.prototype.getContext
      const probe = window.glassProbe = { requests: [], contexts: [] }
      HTMLCanvasElement.prototype.getContext = function (kind, options) {
        if (kind !== 'webgl2') return original.apply(this, arguments)
        probe.requests.push(options)
        if (mode === 'disabled' || (mode === 'caveat' && options?.failIfMajorPerformanceCaveat)) return null
        const gl = original.call(this, kind, { ...options, failIfMajorPerformanceCaveat: false })
        if (gl) probe.contexts.push(gl)
        return gl
      }
    }, mode)
    await page.goto(origin + (mode === 'disabled' ? '/' : lecture) + (mode === 'manual' ? '?glass=css' : ''))
    await page.locator('.VPNavBar .aya-menu-anchor').waitFor()
    await run(page)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

async function checkFallback(page) {
  for (const selector of ['.VPNavBar .aya-menu-anchor', '.aya-glass-menu-surface']) {
    if (selector === '.aya-glass-menu-surface') {
      await page.getByRole('button', { name: '第三学年' }).first().click()
      await page.getByRole('menuitem', { name: /通信电路设计/ }).first().waitFor()
    }
    const surface = page.locator(selector).first()
    await surface.waitFor()
    const style = await surface.evaluate(el => {
      const css = getComputedStyle(el)
      return [el.hasAttribute('data-glass-ready'), css.backgroundColor, css.boxShadow]
    })
    assert.equal(style[0], false)
    assert.notEqual(style[1], 'rgba(0, 0, 0, 0)', 'glass needs a tint even without backdrop-filter')
    assert.match(style[2], /inset/, 'the CSS rim should remain visible on plain backgrounds')
  }
  await page.keyboard.press('Escape')
  await page.locator('.aya-glass-menu-surface').first().waitFor({ state: 'hidden' })
}

test('a major WebGL performance caveat keeps the navigation and menus on CSS', async () => {
  await withPage('caveat', async page => {
    await page.waitForFunction(() => window.glassProbe.requests.length > 0)
    const options = await page.evaluate(() => window.glassProbe.requests[0])
    assert.equal(options.failIfMajorPerformanceCaveat, true)
    assert.equal(options.depth, false)
    await checkFallback(page)
    assert.deepEqual(await page.evaluate(() => [glassProbe.requests.length, glassProbe.contexts.length]), [1, 0])
  })
})

test('losing the shared context releases the canvases and never starts a second engine', async () => {
  await withPage('accelerated', async page => {
    await page.locator('.VPNavBar .aya-menu-anchor[data-glass-ready]').waitFor()
    await page.evaluate(() => glassProbe.contexts[0].getExtension('WEBGL_lose_context').loseContext())
    await page.waitForFunction(() => !document.querySelector('.VPNavBar [data-glass-ready]'))
    await checkFallback(page)
    assert.equal(await page.evaluate(() => glassProbe.requests.length), 1)
    assert.equal(await page.locator('.VPNavBar [data-glass-host] > canvas').evaluateAll(
      nodes => nodes.filter(c => c.width * c.height > 0).length,
    ), 0)
  })
})

test('a CSS-only diagnostic URL never initializes WebGL, even on a capable device', async () => {
  await withPage('manual', async page => {
    await checkFallback(page)
    assert.equal(await page.evaluate(() => glassProbe.requests.length), 0)
  })
})

test('the CSS menu blurs its backdrop and keeps the same renderer across courses', async () => {
  await withPage('manual', async page => {
    await page.getByRole('button', { name: '第三学年' }).first().click()
    const panel = page.locator('.aya-glass-menu-panel').first()
    await panel.waitFor()
    assert.match(await panel.evaluate(el => getComputedStyle(el).backdropFilter), /blur\(/)
    await page.getByRole('menuitem', { name: /通信电路设计/ }).first().click()
    await page.waitForURL(/CCD-README/)
    await page.waitForFunction(() => document.documentElement.dataset.docOrbit === 'idle')
    assert.equal(await page.evaluate(() => document.documentElement.dataset.glassRenderer), 'css')
    assert.equal(await page.evaluate(() => glassProbe.requests.length), 0)
    assert.equal(await page.locator('.VPSidebar .nav').evaluate(el => getComputedStyle(el).opacity), '1')
  })
})

test('idle lectures skip unrelated page chunks, keyboard intent still warms one destination', async () => {
  await withPage('caveat', async page => {
    await page.waitForFunction(() => document.documentElement.dataset.docOrbit === 'idle')
    // Allow the built-in viewport prefetcher and any idle callbacks to run.
    await page.waitForTimeout(2500)
    const prefetches = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(entry => entry.name.includes('.md.') && !entry.name.endsWith('.lean.js')).length)
    assert.equal(prefetches, 0)
    await page.locator('.VPSidebar a[href*="Lecture%202"]').first().focus()
    await page.waitForFunction(() => [...document.querySelectorAll('link[rel=modulepreload]')]
      .some(link => decodeURI(link.href).includes('ADC_Lecture 2.md.')))
  })
})

test('dismissed notifications can be collected without a WebGL animation loop', async () => {
  await withPage('disabled', async page => {
    const cdp = await page.context().newCDPSession(page)
    await page.evaluate(() => {
      window.toastRefs = []
      new MutationObserver(() => {
        for (const toast of document.querySelectorAll('[data-glass-toast]')) {
          if (!toastRefs.some(ref => ref.deref() === toast)) toastRefs.push(new WeakRef(toast))
        }
      }).observe(document.body, { childList: true, subtree: true })
    })
    for (let i = 0; i < 4; i++) {
      await page.locator('.reading-mode-button[data-glass-host]').first().evaluate(button => button.click())
      await page.waitForTimeout(550)
    }
    await page.waitForFunction(() => toastRefs.length >= 2 && !document.querySelector('[data-glass-toast]'))
    await page.waitForTimeout(1000)
    await cdp.send('HeapProfiler.collectGarbage')
    await cdp.send('HeapProfiler.collectGarbage')
    assert.equal(await page.evaluate(() => toastRefs.filter(ref => ref.deref()).length), 0)
  })
})
