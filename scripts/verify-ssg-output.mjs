#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { Parser } from 'htmlparser2'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

// Unique path coordinate fingerprint from docs/Index-assets/logos/UESTC.svg
const CREST_FINGERPRINT =
  'C1.08156057 0.00062124 1.08156057 0.00062124 2.18497086 0.00125504 C24.32307776 0.01716637'

const IGNORED_SCHEMES = /^(?:mailto:|tel:|javascript:|data:|blob:|about:|sms:)/i
const NON_FILE_LINK_RELS = new Set([
  'canonical',
  'alternate',
  'prev',
  'next',
  'preconnect',
  'dns-prefetch',
  'license',
  'author',
  'help',
  'search',
  'me',
])

function parseArgs(argv) {
  const args = {
    report: false,
    dist: path.resolve(repoRoot, 'docs/.vitepress/dist'),
    base: '/',
    json: null,
    compare: null,
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--report') {
      args.report = true
    } else if (arg === '--dist' && argv[i + 1]) {
      args.dist = path.resolve(repoRoot, argv[++i])
    } else if (arg === '--base' && argv[i + 1]) {
      args.base = argv[++i]
    } else if (arg === '--json' && argv[i + 1]) {
      args.json = path.resolve(repoRoot, argv[++i])
    } else if (arg === '--compare' && argv[i + 1]) {
      args.compare = path.resolve(repoRoot, argv[++i])
    } else {
      console.error(`Unknown argument: ${arg}`)
      process.exit(2)
    }
  }

  if (!args.base.startsWith('/')) args.base = `/${args.base}`
  if (!args.base.endsWith('/')) args.base = `${args.base}/`
  return args
}

function walkDir(dir, rootDir = dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkDir(full, rootDir, out)
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, full).split(path.sep).join('/')
      out.push({ full, rel })
    }
  }
  return out
}

function countOccurrences(haystack, needle) {
  if (!needle || !haystack.includes(needle)) return 0
  let count = 0
  let pos = 0
  while (true) {
    const idx = haystack.indexOf(needle, pos)
    if (idx === -1) break
    count++
    pos = idx + needle.length
  }
  return count
}

function gzipSize(bufOrStr) {
  return zlib.gzipSync(bufOrStr, { level: 6 }).length
}

function encodePathSegments(relPath) {
  return relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
}

function safeDecodeURIComponent(value) {
  try {
    return { ok: true, value: decodeURIComponent(value) }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
}

function parseHtmlFile(fullPath, relPath) {
  const buf = fs.readFileSync(fullPath)
  const content = buf.toString('utf8')

  const ids = new Set()
  const anchors = []
  const assetRefs = []
  const svgImageRefs = []
  const mjxErrors = []
  const parseErrors = []
  let inScript = false
  let currentScriptText = ''
  let siteDataCrestHits = 0

  const parser = new Parser(
    {
      onopentag(name, attribs) {
        const tag = name.toLowerCase()
        if (typeof attribs.id === 'string' && attribs.id.length > 0) {
          ids.add(attribs.id)
        }
        if (tag === 'a') {
          if (typeof attribs.name === 'string' && attribs.name.length > 0) {
            ids.add(attribs.name)
          }
          if (typeof attribs.href === 'string') {
            anchors.push(attribs.href)
          }
        } else if (tag === 'link') {
          if (typeof attribs.href === 'string') {
            const relTokens = (attribs.rel || '').toLowerCase().split(/\s+/).filter(Boolean)
            const isNonFile = relTokens.length > 0 && relTokens.every((r) => NON_FILE_LINK_RELS.has(r))
            if (!isNonFile) {
              assetRefs.push({ tag: 'link', attr: 'href', value: attribs.href, rel: attribs.rel || '' })
            }
          }
        } else if (tag === 'script') {
          if (typeof attribs.src === 'string') {
            assetRefs.push({ tag: 'script', attr: 'src', value: attribs.src })
          }
          inScript = true
          currentScriptText = ''
        } else if (tag === 'img') {
          if (typeof attribs.src === 'string') {
            assetRefs.push({ tag: 'img', attr: 'src', value: attribs.src })
          }
        } else if (tag === 'source') {
          if (typeof attribs.src === 'string') {
            assetRefs.push({ tag: 'source', attr: 'src', value: attribs.src })
          }
        } else if (tag === 'image') {
          const href = attribs.href || attribs['xlink:href']
          if (typeof href === 'string') {
            svgImageRefs.push(href)
            assetRefs.push({ tag: 'image', attr: attribs.href ? 'href' : 'xlink:href', value: href })
          }
        }

        if (Object.prototype.hasOwnProperty.call(attribs, 'data-mjx-error')) {
          mjxErrors.push({
            page: relPath,
            error: attribs['data-mjx-error'] || '(empty)',
            title: attribs.title || '',
          })
        }
      },
      ontext(text) {
        if (inScript) currentScriptText += text
      },
      onclosetag(name) {
        if (name.toLowerCase() === 'script' && inScript) {
          if (currentScriptText.includes('__VP_SITE_DATA__')) {
            siteDataCrestHits += countOccurrences(currentScriptText, CREST_FINGERPRINT)
          }
          inScript = false
          currentScriptText = ''
        }
      },
      onerror(err) {
        parseErrors.push({ page: relPath, error: err instanceof Error ? err.message : String(err) })
      },
    },
    { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true },
  )

  parser.write(content)
  parser.end()

  return {
    relPath,
    rawBytes: buf.length,
    gzipBytes: gzipSize(buf),
    crestHits: countOccurrences(content, CREST_FINGERPRINT),
    siteDataCrestHits,
    ids,
    anchors,
    assetRefs,
    svgImageRefs,
    mjxErrors,
    parseErrors,
  }
}

function createResolver(allFilesSet, htmlPagesMap, siteBase) {
  function resolveLocalTarget(rawUrl, sourcePageRel, { isAsset = false } = {}) {
    const trimmed = String(rawUrl ?? '').trim()
    if (!trimmed) return { skip: true, reason: 'empty' }
    if (IGNORED_SCHEMES.test(trimmed)) return { skip: true, reason: 'non-page-scheme' }
    if (trimmed.startsWith('//')) return { skip: true, reason: 'protocol-relative-external' }

    const baseUrl = new URL(encodePathSegments(sourcePageRel), `https://site.local${siteBase}`)
    let parsed
    try {
      parsed = new URL(trimmed, baseUrl)
    } catch (error) {
      return {
        skip: false,
        error: 'url-parse-error',
        detail: error instanceof Error ? error.message : String(error),
      }
    }

    if (parsed.origin !== 'https://site.local') {
      return { skip: true, reason: 'external-origin' }
    }

    let pathname = parsed.pathname
    if (!pathname.startsWith(siteBase)) {
      if (siteBase !== '/' && pathname === siteBase.slice(0, -1)) {
        pathname = siteBase
      } else {
        return {
          skip: false,
          error: 'outside-base',
          detail: `Pathname ${pathname} does not start with base ${siteBase}`,
        }
      }
    }

    const relEncoded = pathname.slice(siteBase.length)
    const decodedPathRes = safeDecodeURIComponent(relEncoded)
    if (!decodedPathRes.ok) {
      return {
        skip: false,
        error: 'path-decode-error',
        detail: decodedPathRes.error,
      }
    }

    const decodedPath = decodedPathRes.value
    const rawHash = parsed.hash || ''
    let fragment = ''
    if (rawHash.length > 1) {
      const decodedFragRes = safeDecodeURIComponent(rawHash.slice(1))
      if (!decodedFragRes.ok) {
        return {
          skip: false,
          error: 'fragment-decode-error',
          detail: decodedFragRes.error,
        }
      }
      fragment = decodedFragRes.value
    }

    // Resolve target file inside dist
    let targetFile = null
    if (isAsset) {
      if (allFilesSet.has(decodedPath)) {
        targetFile = decodedPath
      }
    } else {
      const candidates = []
      if (decodedPath === '' || decodedPath.endsWith('/')) {
        candidates.push(`${decodedPath}index.html`)
      } else {
        candidates.push(decodedPath)
        if (!decodedPath.endsWith('.html')) {
          candidates.push(`${decodedPath}.html`)
          candidates.push(`${decodedPath}/index.html`)
        }
      }
      for (const candidate of candidates) {
        if (allFilesSet.has(candidate)) {
          targetFile = candidate
          break
        }
      }
    }

    if (!targetFile) {
      return {
        skip: false,
        error: isAsset ? 'missing-asset' : 'missing-target',
        decodedPath,
        fragment,
      }
    }

    return {
      skip: false,
      ok: true,
      targetFile,
      isHtml: htmlPagesMap.has(targetFile),
      fragment,
    }
  }

  return { resolveLocalTarget }
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB (${bytes.toLocaleString('en-US')} B)`
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(2)} KiB (${bytes.toLocaleString('en-US')} B)`
  }
  return `${bytes.toLocaleString('en-US')} B`
}

async function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!fs.existsSync(args.dist)) {
    console.error(`Dist directory not found: ${args.dist}`)
    process.exit(1)
  }

  const allFiles = walkDir(args.dist)
  const allFilesSet = new Set(allFiles.map((f) => f.rel))

  const htmlFiles = allFiles.filter((f) => f.rel.endsWith('.html')).sort((a, b) => a.rel.localeCompare(b.rel))
  const jsFiles = allFiles.filter((f) => /\.(?:m?js)$/.test(f.rel))
  const cssFiles = allFiles.filter((f) => f.rel.endsWith('.css'))

  // 1. Parse all HTML files
  const htmlPagesMap = new Map()
  let totalHtmlRawBytes = 0
  let totalHtmlGzipBytes = 0
  let htmlCrestHits = 0
  let htmlCrestPages = 0
  let siteDataCrestHits = 0
  const allMjxErrors = []
  const allParseErrors = []

  for (const file of htmlFiles) {
    const parsed = parseHtmlFile(file.full, file.rel)
    htmlPagesMap.set(file.rel, parsed)
    totalHtmlRawBytes += parsed.rawBytes
    totalHtmlGzipBytes += parsed.gzipBytes
    htmlCrestHits += parsed.crestHits
    if (parsed.crestHits > 0) htmlCrestPages++
    siteDataCrestHits += parsed.siteDataCrestHits
    allMjxErrors.push(...parsed.mjxErrors)
    allParseErrors.push(...parsed.parseErrors)
  }

  // Scan JS and CSS for crest fingerprint
  let jsCrestHits = 0
  const jsCrestFiles = []
  for (const file of jsFiles) {
    const content = fs.readFileSync(file.full, 'utf8')
    const hits = countOccurrences(content, CREST_FINGERPRINT)
    if (hits > 0) {
      jsCrestHits += hits
      jsCrestFiles.push({ file: file.rel, hits })
      if (content.includes('__VP_SITE_DATA__')) {
        siteDataCrestHits += hits
      }
    }
  }

  let cssCrestHits = 0
  const cssCrestFiles = []
  for (const file of cssFiles) {
    const content = fs.readFileSync(file.full, 'utf8')
    const hits = countOccurrences(content, CREST_FINGERPRINT)
    if (hits > 0) {
      cssCrestHits += hits
      cssCrestFiles.push({ file: file.rel, hits })
    }
  }

  // 2. Check HTML links, fragments, and local asset references
  const { resolveLocalTarget } = createResolver(allFilesSet, htmlPagesMap, args.base)

  let localPageLinksChecked = 0
  let localFragmentLinksChecked = 0
  let localAssetsChecked = 0
  const brokenHtmlLinks = []
  const brokenHtmlFragments = []
  const missingAssets = []
  let crestSvgRefCount = 0
  let crestSvgRefPages = 0
  const expectedCrestRel = 'icons/uestc.svg'

  for (const page of htmlPagesMap.values()) {
    let pageHasCrestRef = false

    for (const rawHref of page.anchors) {
      const res = resolveLocalTarget(rawHref, page.relPath, { isAsset: false })
      if (res.skip) continue
      localPageLinksChecked++

      if (!res.ok) {
        brokenHtmlLinks.push({
          sourcePage: page.relPath,
          rawHref,
          error: res.error,
          detail: res.detail || res.decodedPath || '',
        })
        continue
      }

      if (res.fragment) {
        localFragmentLinksChecked++
        if (res.isHtml) {
          const targetPage = htmlPagesMap.get(res.targetFile)
          if (!targetPage.ids.has(res.fragment)) {
            brokenHtmlFragments.push({
              sourcePage: page.relPath,
              rawHref,
              targetPage: res.targetFile,
              fragment: res.fragment,
            })
          }
        }
      }
    }

    for (const asset of page.assetRefs) {
      const res = resolveLocalTarget(asset.value, page.relPath, { isAsset: true })
      if (res.skip) continue
      localAssetsChecked++
      if (!res.ok) {
        missingAssets.push({
          sourcePage: page.relPath,
          tag: asset.tag,
          attr: asset.attr,
          value: asset.value,
          error: res.error,
          detail: res.detail || res.decodedPath || '',
        })
      } else if (res.targetFile === expectedCrestRel) {
        crestSvgRefCount++
        pageHasCrestRef = true
      }
    }

    if (pageHasCrestRef) crestSvgRefPages++
  }

  // 3. Check external crest SVG file itself
  const crestFilePath = path.join(args.dist, expectedCrestRel)
  const crestFileInfo = {
    path: expectedCrestRel,
    exists: fs.existsSync(crestFilePath),
    rawBytes: 0,
    gzipBytes: 0,
    validSvg: false,
    hasFingerprint: false,
    refCount: crestSvgRefCount,
    refPages: crestSvgRefPages,
  }
  if (crestFileInfo.exists) {
    const crestBuf = fs.readFileSync(crestFilePath)
    const crestStr = crestBuf.toString('utf8')
    crestFileInfo.rawBytes = crestBuf.length
    crestFileInfo.gzipBytes = gzipSize(crestBuf)
    crestFileInfo.hasFingerprint = crestStr.includes(CREST_FINGERPRINT)
    let sawSvgTag = false
    let svgParseErr = false
    const svgParser = new Parser(
      {
        onopentag(name) {
          if (name.toLowerCase() === 'svg') sawSvgTag = true
        },
        onerror() {
          svgParseErr = true
        },
      },
      { xmlMode: true },
    )
    svgParser.write(crestStr)
    svgParser.end()
    crestFileInfo.validSvg = sawSvgTag && !svgParseErr
  }

  // 4. Check local search index chunks
  const chunksDir = path.join(args.dist, 'assets/chunks')
  const searchIndexFiles = fs.existsSync(chunksDir)
    ? fs
        .readdirSync(chunksDir)
        .filter((name) => /^@localSearchIndex.*\.js$/.test(name))
        .sort()
        .map((name) => ({
          name,
          rel: `assets/chunks/${name}`,
          full: path.join(chunksDir, name),
        }))
    : []

  const searchErrors = []
  const brokenSearchEntries = []
  const indexedPagesSet = new Set()
  const indexedUrls = []
  let searchTotalRawBytes = 0
  let searchTotalGzipBytes = 0
  let searchTotalEntries = 0
  let searchAnchoredEntries = 0

  if (searchIndexFiles.length === 0) {
    searchErrors.push('No @localSearchIndex*.js chunk found in dist/assets/chunks/')
  } else {
    for (const chunk of searchIndexFiles) {
      const buf = fs.readFileSync(chunk.full)
      searchTotalRawBytes += buf.length
      searchTotalGzipBytes += gzipSize(buf)

      try {
        const mod = await import(`data:text/javascript;base64,${buf.toString('base64')}`)
        const rawExport = mod.default
        const parsedIndex = typeof rawExport === 'string' ? JSON.parse(rawExport) : rawExport
        if (!parsedIndex || typeof parsedIndex !== 'object' || !parsedIndex.documentIds) {
          searchErrors.push(`${chunk.rel}: missing documentIds in parsed local search index`)
          continue
        }

        const docUrls = Object.values(parsedIndex.documentIds)
        for (const docUrl of docUrls) {
          searchTotalEntries++
          const urlStr = String(docUrl)
          indexedUrls.push(urlStr)

          const res = resolveLocalTarget(urlStr, 'index.html', { isAsset: false })
          if (res.skip || !res.ok) {
            brokenSearchEntries.push({
              chunk: chunk.rel,
              url: urlStr,
              error: res.error || res.reason || 'unresolvable',
              detail: res.detail || res.decodedPath || '',
            })
            continue
          }

          indexedPagesSet.add(res.targetFile)
          if (res.fragment) {
            searchAnchoredEntries++
            if (res.isHtml) {
              const targetPage = htmlPagesMap.get(res.targetFile)
              if (!targetPage.ids.has(res.fragment)) {
                brokenSearchEntries.push({
                  chunk: chunk.rel,
                  url: urlStr,
                  targetPage: res.targetFile,
                  fragment: res.fragment,
                  error: 'missing-fragment',
                })
              }
            }
          }
        }
      } catch (error) {
        searchErrors.push(
          `${chunk.rel}: failed to load/parse: ${error instanceof Error ? error.message : String(error)}`,
        )
      }
    }
  }

  if (searchTotalEntries === 0) {
    searchErrors.push('Local search index contains 0 document entries')
  }
  const minExpectedIndexedPages = Math.max(1, Math.floor(htmlFiles.length * 0.5))
  if (indexedPagesSet.size < minExpectedIndexedPages) {
    searchErrors.push(
      `Indexed page coverage too low: ${indexedPagesSet.size} / ${htmlFiles.length} (min expected ${minExpectedIndexedPages})`,
    )
  }

  // Sample pages for size tracking
  const sampleRelPaths = [
    'index.html',
    'Y3S2/CCD/Review/Review 3.html',
    'Y3S2/DSP/DSP Chapter 6.html',
    'Y3S1/CPS/未命名思维导图.html',
    '404.html',
  ]
  const samplePages = {}
  for (const rel of sampleRelPaths) {
    const page = htmlPagesMap.get(rel)
    if (page) {
      samplePages[rel] = {
        rawBytes: page.rawBytes,
        gzipBytes: page.gzipBytes,
        idCount: page.ids.size,
        crestHits: page.crestHits,
        mjxErrors: page.mjxErrors.length,
      }
    }
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    dist: path.relative(repoRoot, args.dist) || args.dist,
    base: args.base,
    counts: {
      htmlPages: htmlFiles.length,
      totalHtmlRawBytes,
      totalHtmlGzipBytes,
      localPageLinksChecked,
      localFragmentLinksChecked,
      localAssetsChecked,
      brokenHtmlLinks: brokenHtmlLinks.length,
      brokenHtmlFragments: brokenHtmlFragments.length,
      brokenHtmlFragmentPages: new Set(brokenHtmlFragments.map((x) => x.sourcePage)).size,
      missingAssets: missingAssets.length,
      mjxErrors: allMjxErrors.length,
      htmlParseErrors: allParseErrors.length,
      searchIndexFiles: searchIndexFiles.map((f) => f.rel),
      searchTotalRawBytes,
      searchTotalGzipBytes,
      searchIndexedPages: indexedPagesSet.size,
      searchTotalEntries,
      searchAnchoredEntries,
      brokenSearchEntries: brokenSearchEntries.length,
      brokenSearchPages: new Set(brokenSearchEntries.map((x) => x.targetPage || x.url)).size,
      searchErrors: searchErrors.length,
      crest: {
        htmlHits: htmlCrestHits,
        htmlPagesWithHits: htmlCrestPages,
        siteDataHits: siteDataCrestHits,
        jsHits: jsCrestHits,
        cssHits: cssCrestHits,
        file: crestFileInfo,
      },
    },
    samplePages,
    indexedPages: Array.from(indexedPagesSet).sort(),
    indexedUrls: Array.from(new Set(indexedUrls)).sort(),
    details: {
      brokenHtmlLinks,
      brokenHtmlFragments,
      missingAssets,
      mjxErrors: allMjxErrors,
      htmlParseErrors: allParseErrors,
      searchErrors,
      brokenSearchEntries,
      jsCrestFiles,
      cssCrestFiles,
    },
  }

  if (args.json) {
    fs.mkdirSync(path.dirname(args.json), { recursive: true })
    fs.writeFileSync(args.json, `${JSON.stringify(summary, null, 2)}\n`, 'utf8')
  }

  // Print report
  console.log('=== SSG Output Verification ===')
  console.log(`Dist: ${summary.dist} (base: ${summary.base})`)
  console.log(
    `HTML pages: ${summary.counts.htmlPages} | Total raw: ${formatBytes(totalHtmlRawBytes)} | Total gzip(6): ${formatBytes(totalHtmlGzipBytes)}`,
  )
  for (const [rel, info] of Object.entries(samplePages)) {
    console.log(
      `  - ${rel}: raw ${formatBytes(info.rawBytes)} | gzip ${formatBytes(info.gzipBytes)} | ids=${info.idCount} | crestHits=${info.crestHits} | mjxErrors=${info.mjxErrors}`,
    )
  }

  console.log('\n--- Links & Fragments ---')
  console.log(
    `Local page links checked: ${localPageLinksChecked} | Fragment links checked: ${localFragmentLinksChecked}`,
  )
  console.log(
    `Broken HTML links: ${brokenHtmlLinks.length} | Broken HTML fragments: ${brokenHtmlFragments.length} (across ${summary.counts.brokenHtmlFragmentPages} pages)`,
  )
  console.log(`Local assets checked: ${localAssetsChecked} | Missing local assets: ${missingAssets.length}`)
  console.log(`MathJax errors ([data-mjx-error]): ${allMjxErrors.length} | HTML parse errors: ${allParseErrors.length}`)

  console.log('\n--- Local Search Index ---')
  console.log(
    `Index chunks: ${searchIndexFiles.map((f) => f.name).join(', ') || '(none)'} | raw ${formatBytes(searchTotalRawBytes)} | gzip ${formatBytes(searchTotalGzipBytes)}`,
  )
  console.log(
    `Indexed pages: ${indexedPagesSet.size} | Total entries: ${searchTotalEntries} | Anchored entries: ${searchAnchoredEntries}`,
  )
  console.log(
    `Search loader/coverage errors: ${searchErrors.length} | Broken search entries: ${brokenSearchEntries.length} (across ${summary.counts.brokenSearchPages} pages)`,
  )

  console.log('\n--- UESTC Crest SVG ---')
  console.log(
    `Inline fingerprint hits -> HTML: ${htmlCrestHits} (${htmlCrestPages} pages), __VP_SITE_DATA__: ${siteDataCrestHits}, JS: ${jsCrestHits}, CSS: ${cssCrestHits}`,
  )
  console.log(
    `External file ${expectedCrestRel}: exists=${crestFileInfo.exists}, validSvg=${crestFileInfo.validSvg}, hasFingerprint=${crestFileInfo.hasFingerprint}, raw=${formatBytes(crestFileInfo.rawBytes)}, gzip=${formatBytes(crestFileInfo.gzipBytes)}, refs=${crestFileInfo.refCount} (${crestFileInfo.refPages} pages)`,
  )

  if (brokenHtmlLinks.length) {
    console.log('\n[Broken HTML Links]')
    for (const item of brokenHtmlLinks) {
      console.log(`  ${item.sourcePage} -> ${item.rawHref} (${item.error}: ${item.detail})`)
    }
  }
  if (brokenHtmlFragments.length) {
    console.log('\n[Broken HTML Fragments]')
    for (const item of brokenHtmlFragments) {
      console.log(`  ${item.sourcePage} -> ${item.targetPage}#${item.fragment} (raw: ${item.rawHref})`)
    }
  }
  if (missingAssets.length) {
    console.log('\n[Missing Local Assets]')
    for (const item of missingAssets) {
      console.log(`  ${item.sourcePage} <${item.tag} ${item.attr}="${item.value}"> (${item.error})`)
    }
  }
  if (allMjxErrors.length) {
    console.log('\n[MathJax Errors]')
    for (const item of allMjxErrors) {
      console.log(`  ${item.page}: ${item.error}`)
    }
  }
  if (searchErrors.length) {
    console.log('\n[Search Index Errors]')
    for (const err of searchErrors) console.log(`  ${err}`)
  }
  if (brokenSearchEntries.length) {
    console.log('\n[Broken Search Entries]')
    for (const item of brokenSearchEntries) {
      console.log(`  ${item.url} (${item.error}${item.fragment ? `: #${item.fragment}` : ''})`)
    }
  }

  // Baseline comparison if requested
  if (args.compare && fs.existsSync(args.compare)) {
    const baseline = JSON.parse(fs.readFileSync(args.compare, 'utf8'))
    console.log('\n--- Comparison vs Baseline ---')
    console.log(
      `HTML pages: ${baseline.counts.htmlPages} -> ${summary.counts.htmlPages}`,
    )
    console.log(
      `Total HTML raw: ${formatBytes(baseline.counts.totalHtmlRawBytes)} -> ${formatBytes(summary.counts.totalHtmlRawBytes)} (delta: ${formatBytes(summary.counts.totalHtmlRawBytes - baseline.counts.totalHtmlRawBytes)})`,
    )
    console.log(
      `Total HTML gzip: ${formatBytes(baseline.counts.totalHtmlGzipBytes)} -> ${formatBytes(summary.counts.totalHtmlGzipBytes)}`,
    )
    console.log(
      `Local fragment links: ${baseline.counts.localFragmentLinksChecked} -> ${summary.counts.localFragmentLinksChecked}`,
    )
    console.log(
      `Search indexed pages: ${baseline.counts.searchIndexedPages} -> ${summary.counts.searchIndexedPages}`,
    )
    console.log(
      `Search entries: ${baseline.counts.searchTotalEntries} -> ${summary.counts.searchTotalEntries} (anchored: ${baseline.counts.searchAnchoredEntries} -> ${summary.counts.searchAnchoredEntries})`,
    )

    const basePages = new Set(baseline.indexedPages || [])
    const currPages = new Set(summary.indexedPages || [])
    const addedPages = [...currPages].filter((p) => !basePages.has(p))
    const removedPages = [...basePages].filter((p) => !currPages.has(p))
    if (addedPages.length) console.log(`  Added indexed pages (${addedPages.length}):`, addedPages)
    if (removedPages.length) console.log(`  Removed indexed pages (${removedPages.length}):`, removedPages)

    const baseUrls = new Set(baseline.indexedUrls || [])
    const currUrls = new Set(summary.indexedUrls || [])
    const addedUrls = [...currUrls].filter((u) => !baseUrls.has(u))
    const removedUrls = [...baseUrls].filter((u) => !currUrls.has(u))
    if (addedUrls.length || removedUrls.length) {
      console.log(`  Added search URLs (${addedUrls.length}):`)
      for (const u of addedUrls) console.log(`    + ${u}`)
      console.log(`  Removed search URLs (${removedUrls.length}):`)
      for (const u of removedUrls) console.log(`    - ${u}`)
    }
  }

  const strictFailures = []
  if (allParseErrors.length > 0) strictFailures.push(`HTML parse errors: ${allParseErrors.length}`)
  if (allMjxErrors.length > 0) strictFailures.push(`MathJax errors: ${allMjxErrors.length}`)
  if (brokenHtmlLinks.length > 0) strictFailures.push(`Broken HTML links: ${brokenHtmlLinks.length}`)
  if (brokenHtmlFragments.length > 0) strictFailures.push(`Broken HTML fragments: ${brokenHtmlFragments.length}`)
  if (missingAssets.length > 0) strictFailures.push(`Missing local assets: ${missingAssets.length}`)
  if (searchErrors.length > 0) strictFailures.push(`Search errors: ${searchErrors.length}`)
  if (brokenSearchEntries.length > 0) strictFailures.push(`Broken search entries: ${brokenSearchEntries.length}`)
  if (htmlCrestHits > 0) strictFailures.push(`Inline UESTC crest hits in HTML: ${htmlCrestHits}`)
  if (siteDataCrestHits > 0) strictFailures.push(`Inline UESTC crest hits in __VP_SITE_DATA__: ${siteDataCrestHits}`)
  if (jsCrestHits > 0) strictFailures.push(`Inline UESTC crest hits in JS: ${jsCrestHits}`)
  if (cssCrestHits > 0) strictFailures.push(`Inline UESTC crest hits in CSS: ${cssCrestHits}`)
  if (!crestFileInfo.exists || !crestFileInfo.validSvg || !crestFileInfo.hasFingerprint) {
    strictFailures.push(`External crest file ${expectedCrestRel} missing or invalid`)
  }
  if (crestFileInfo.refCount === 0) {
    strictFailures.push(`External crest file ${expectedCrestRel} is not referenced in HTML`)
  }

  if (args.json) {
    console.log(`\nSaved JSON report to ${path.relative(repoRoot, args.json)}`)
  }

  if (!args.report && strictFailures.length > 0) {
    console.error('\nFAILED strict checks:')
    for (const f of strictFailures) console.error(`  - ${f}`)
    process.exit(1)
  }

  console.log(args.report ? '\nReport complete (--report mode).' : '\nALL SSG CHECKS PASSED.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
