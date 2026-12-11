import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('markdown injects the pdf prop from frontmatter', () => {
  const config = read('docs/.vitepress/config.mts')

  assert.match(
    config,
    /const pdf = frontmatter\.pdf === false \? 'false' : 'true'/,
    'formatDocMeta should derive pdf from frontmatter.pdf'
  )
  assert.match(
    config,
    /<DocMeta :words="\$\{words\}" :minutes="\$\{minutes\}" author="\$\{md\.utils\.escapeHtml\(author\)\}" :pdf="\$\{pdf\}"><\/DocMeta>/,
    'DocMeta injection should pass the pdf prop'
  )
})

test('DocMeta exposes a borderless PDF print button with visible focus', () => {
  const docMeta = read('docs/.vitepress/theme/components/DocMeta.vue')

  assert.match(docMeta, /pdf\?: boolean/, 'DocMeta should accept an optional pdf prop')
  assert.match(docMeta, /data-pdf-theme/, 'DocMeta should set a temporary print theme marker')
  assert.match(docMeta, /setAttribute\('data-pdf-theme', 'light'\)/, 'DocMeta should print with the light theme directly')
  assert.match(docMeta, /window\.print\(\)/, 'DocMeta should call the browser print dialog')
  assert.match(docMeta, /originalTitle = document\.title/, 'DocMeta should remember the page title before printing')
  assert.match(docMeta, /document\.title = ''/, 'DocMeta should clear the browser print header title while printing')
  assert.match(docMeta, /<button class="doc-meta-pdf-trigger" type="button" @click="printPdf">下载 PDF<\/button>/)
  assert.match(docMeta, /\.doc-meta-pdf-trigger\s*\{[^}]*border:\s*none;[^}]*background:\s*transparent;/)
  assert.match(docMeta, /\.doc-meta-pdf-trigger:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--vp-c-brand-1\);/)
  assert.doesNotMatch(docMeta, /黑色 PDF/, 'Black PDF option should not be present')
  assert.doesNotMatch(docMeta, /doc-meta-pdf-menu/, 'PDF dropdown menu should not be present')
  assert.doesNotMatch(docMeta, /aria-haspopup="menu"/, 'PDF trigger should not expose removed menu semantics')
})

test('print CSS hides site chrome and supports the light print theme', () => {
  const css = read('docs/.vitepress/theme/style/index.css')
  const giscusComment = read('docs/.vitepress/theme/components/GiscusComment.vue')

  assert.match(css, /@media print/, 'global print styles should exist')
  assert.match(css, /@page\s*{[\s\S]*margin: 0;/, 'print page margins should suppress browser header/footer space')
  assert.match(css, /body\s*{[\s\S]*padding: 22mm 18mm !important;/, 'print body padding should replace page margins')
  assert.match(css, /\.VPNavBar[\s\S]*display: none !important/, 'print should hide the nav bar')
  assert.match(css, /\.VPSidebar[\s\S]*display: none !important/, 'print should hide the sidebar')
  assert.match(css, /\.VPDoc \.aside[\s\S]*display: none !important/, 'print should hide the article outline')
  assert.match(css, /\.aya-comments[\s\S]*display: none !important/, 'print should hide the comments section')
  assert.match(css, /\.giscus[\s\S]*display: none !important/, 'print should hide comments')
  assert.match(giscusComment, /class="aya-comments"/, 'the comments section should have a wrapper class for print hiding')
  assert.match(css, /\[data-pdf-theme="light"\]/, 'light PDF theme selector should exist')
  assert.doesNotMatch(css, /\[data-pdf-theme="dark"\]/, 'dark PDF theme selector should not remain')
  assert.match(css, /\.doc-meta-pdf[\s\S]*display: none !important/, 'print should hide the PDF button')
  assert.match(css, /\.example-solution\[data-collapsed\] \.solution-content[\s\S]*max-height: none !important/, 'print should expand collapsed solutions')
  assert.match(css, /\.solution-toggle[\s\S]*display: none !important/, 'print should hide solution toggle buttons')
})
