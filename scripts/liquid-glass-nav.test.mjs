import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const theme = 'docs/.vitepress/theme'

test('nav items share one glass bar and dropdowns keep their trigger', () => {
  const menu = read(`${theme}/react/NavMenuIsland.tsx`)
  const panel = read(`${theme}/react/GlassMenuPanel.tsx`)
  assert.equal(menu.match(/<GlassButtonGroup\b/g)?.length, 1, 'the nav should render exactly one GlassButtonGroup')
  assert.doesNotMatch(menu, /\bGlassMenuTrigger\b|\bGlassMenuContent\b/, 'GlassMenu grows the trigger into the list and hides it')
  assert.match(menu, /<GlassMenuPanel sub\b/, 'submenus inside 更多 must render MenuSubContent')
  assert.match(panel, /sub \? MenuSubContent : MenuContent/)
  assert.match(panel, /data-glass-skip=""/, 'the menu must not sample itself into its own glass')
})

test('focus is a thin ring, not a thick outline around the menu', () => {
  const css = read(`${theme}/style/liquid-glass.css`)
  const focus = css.match(/\.aya-glass-focus:focus-visible \{[^}]*\}/)?.[0] ?? ''
  assert.match(focus, /outline: none/)
  assert.match(focus, /box-shadow: inset 0 0 0 2px/)
  assert.match(css, /\.aya-glass-menu-panel \{[^}]*outline: none/)
})

test('active nav items use a flat brand fill instead of an underline', () => {
  const css = read(`${theme}/style/nav-tabs.css`)
  assert.match(css, /--aya-nav-active-bg: color-mix\(in srgb, var\(--aya-c-brand-blue/)
  assert.match(css, /\.aya-nav-tab\[data-active\][^{]*\{[^}]*background-color: var\(--aya-nav-active-bg\)/)
  assert.doesNotMatch(css, /text-decoration: underline/)
})

test('glass controls drop the tint in dark mode and keep a light frost in light mode', () => {
  const hook = read(`${theme}/react/useGlassTint.ts`)
  assert.match(hook, /return dark \? 0 : LIGHT_TINT/)
  assert.match(hook, /attributeFilter: \['class'\]/)
  for (const file of ['NavMenuIsland', 'SocialLinksIsland', 'NavSearchButtonIsland', 'AppearanceButtonIsland', 'HamburgerButtonIsland', 'GlassSurfaceIsland', 'CommentFailedActionsIsland']) {
    const source = read(`${theme}/react/${file}.tsx`)
    assert.match(source, /const tint = useGlassTint\(\)/, `${file} should read the theme tint`)
    assert.match(source, /tint=\{tint\}/, `${file} should pass the theme tint`)
  }
})

test('social icons resolve their mask like VPSocialLink does', () => {
  const links = read(`${theme}/react/SocialLinksIsland.tsx`)
  const css = read(`${theme}/style/nav-tabs.css`)
  assert.match(links, /maskImage === 'none'[\s\S]*setProperty\('--icon'/)
  assert.match(css, /\.aya-nav-social-icon \{[^}]*mask-image: var\(--icon\);/)
})

test('the home orbit no longer renders a NOW badge', () => {
  assert.equal(existsSync(new URL(`../${theme}/react/OrbitNowBadgeIsland.tsx`, import.meta.url)), false)
  assert.doesNotMatch(read(`${theme}/components/HomeOrbitHero.vue`), /NOW|orbit-badge/)
})

test('root overscroll is owned by the theme so glass can resample during the bounce', () => {
  const bounce = read(`${theme}/overscroll-bounce.ts`)
  const css = read(`${theme}/style/overscroll-bounce.css`)
  const index = read(`${theme}/index.ts`)
  assert.match(index, /setupOverscrollBounce\(\)/)
  assert.match(css, /overscroll-behavior-y: none/)
  assert.doesNotMatch(css, /\.VPContent\s*\{|\.VPDoc \.content\s*\{/, 'never translate an ancestor of the fixed aside or back-to-top')
  assert.match(css, /:not\(\.back-top-container\)/)
  assert.match(bounce, /getGlassEngine\(\)\?\.drive/, 'the offset must be written before glass measures each frame')
  assert.match(bounce, /body\.dispatchEvent\(new Event\('scroll'\)\)/, 'glass resamples when a box containing it scrolls')
  assert.match(bounce, /readMotionDuration\('--dur-overscroll-return'/)
  assert.match(read(`${theme}/style/var.css`), /--dur-overscroll-return:/)
})

test('MindMap controls sit on a liquid glass layer', () => {
  const mindMap = read(`${theme}/components/MindMap.vue`)
  assert.equal(mindMap.match(/class="mind-map-glass"/g)?.length, 3, 'both pills and the export menu get glass')
  assert.match(mindMap, /data-glass-host=""/)
  assert.match(read(`${theme}/react/GlassSurfaceIsland.tsx`), /<GlassLayer material="clear" tint=\{tint\}/)
})

test('nav glass keeps 11.5px GPU frost blur with scroll-buffered band and fast frost pass', () => {
  const css = read(`${theme}/style/blur.css`)
  const surface = read(`${theme}/style/surface.css`)
  const backdrop = read(`${theme}/components/nav/nav-glass-backdrop.ts`)
  const layer = read(`${theme}/components/liquid-glass/glass-layer.tsx`)
  const engine = read(`${theme}/components/liquid-glass/engine.ts`)
  assert.doesNotMatch(css, /--aya-nav-shadow-band-bg/, 'progressive navbar shadow band is removed')
  assert.doesNotMatch(surface, /--aya-nav-shadow-band-bg/, 'progressive navbar shadow band token is removed')
  assert.doesNotMatch(css, /\.aya-nav-glass-backdrop/, 'no proxy backdrop strip needed without shadow tint')
  assert.match(backdrop, /NAV_GLASS_BLUR_PX = 11\.5/)
  assert.match(layer, /SHARED_BAND_SLACK_AHEAD/)
  assert.match(layer, /pinnedIn: EMPTY_REGION/)
  assert.match(engine, /const FROST_PASS = \{ area: 12_000,/)
  for (const file of ['NavMenuIsland', 'SocialLinksIsland', 'NavSearchButtonIsland', 'AppearanceButtonIsland', 'HamburgerButtonIsland', 'ReadingModeButtonIsland', 'NavExtraIsland', 'OutlineMenuIsland']) {
    const source = read(`${theme}/react/${file}.tsx`)
    assert.match(source, /const blur = useNavGlassBlur\(\)/, `${file} should read the shared GPU nav blur`)
    assert.match(source, /blur=\{[^}]*blur\}/, `${file} should pass the GPU nav blur`)
  }
})

test('dropdown panels use transparent interactive liquid glass directly on Content', () => {
  const panel = read(`${theme}/react/GlassMenuPanel.tsx`)
  assert.match(panel, /useGlassTint\(\)/)
  assert.doesNotMatch(panel, /useNavGlassOptics|useNavGlassBlur/)
  assert.match(panel, /clearBlur:\s*0/)
  assert.match(panel, /clearBlurEdge:\s*0/)
  assert.match(panel, /data-glass-host=""/)
  assert.doesNotMatch(panel, /aya-glass-menu-surface/, 'glass layer mounts directly on Content so hover/click light and swell respond')
  assert.doesNotMatch(panel, /swell=\{false\}/, 'dropdown glass should respond to hover and press')
  assert.match(panel, /blur=\{0\}/)
  assert.match(panel, /restHeight=/)
  assert.match(panel, /pull=\{false\}/)
  assert.doesNotMatch(read(`${theme}/style/liquid-glass.css`), /\.aya-glass-menu-panel \{[^}]*box-shadow/, 'the glass draws its own rim and shadow, as on the bar')
})

test('comments sit on a solid content surface, host action controls are liquid glass', () => {
  const comments = read(`${theme}/components/GiscusComment.vue`)
  const failedActions = read(`${theme}/react/CommentFailedActionsIsland.tsx`)
  assert.match(comments, /<section ref="section" class="aya-comments"/)
  assert.doesNotMatch(comments, /data-glass-host|GlassSurfaceIsland|backdrop-filter/, 'the panel is content, not a control')
  assert.match(comments, /\.aya-comments-panel \{[^}]*background: var\(--aya-example-surface-bg\)/)
  assert.match(comments, /LinkGlassButtonIsland/)
  assert.match(comments, /CommentFailedActionsIsland/)
  assert.doesNotMatch(comments, /aya-comments-button/, 'failed-state actions use GlassButton instead of plain CSS buttons')
  assert.match(failedActions, /<GlassButton[\s\S]*material="tinted"[\s\S]*重试/)
  assert.match(failedActions, /<GlassButton[\s\S]*asChild[\s\S]*material="clear"[\s\S]*在 GitHub 上查看/)
  assert.match(comments, /emit-metadata="1"/)
  assert.match(comments, /event\.origin !== GISCUS_ORIGIN/)
  assert.match(comments, /state === 'failed'[\s\S]*role="alert"/)
  assert.match(comments, /role="status"/)
  assert.match(comments, /external: true/)
})

test('content surfaces (sidebar window, example containers) stay off the glass material', () => {
  const sidebar = read(`${theme}/style/sidebar-window.css`)
  const index = read(`${theme}/style/index.css`)
  const surface = read(`${theme}/style/surface.css`)
  for (const [name, css] of [['sidebar-window.css', sidebar], ['index.css', index], ['surface.css', surface]]) {
    assert.doesNotMatch(css, /--aya-(clear|glass)-(surface|rim)/, `${name} must not borrow glass tokens`)
  }
  const exampleBlock = index.slice(index.indexOf('Example Container'), index.indexOf('.example-section-title {'))
  assert.doesNotMatch(exampleBlock, /backdrop-filter/)
})

test('giscus theme follows HIG: clear canvas, hairlines, capsules and 44px touch targets', () => {
  const base = read('docs/public/giscus/aya-base.css')
  assert.match(base, /--color-canvas-default: transparent/)
  assert.match(base, /@media \(pointer: coarse\) \{\s*main \{\s*--aya-control-height: 44px/)
  assert.match(base, /main \.btn \{[^}]*border-radius: 999px !important/)
  assert.match(base, /@media \(prefers-reduced-motion: reduce\)/)
  assert.match(base, /@media \(prefers-contrast: more\)/)
  for (const scheme of ['light', 'dark']) {
    const css = read(`docs/public/giscus/aya-${scheme}.css`)
    for (const token of ['--aya-label', '--aya-label-secondary', '--aya-separator', '--aya-fill-tertiary', '--aya-accent-fill', '--aya-on-accent']) {
      assert.match(css, new RegExp(`${token}:`), `${scheme} theme defines ${token}`)
    }
  }
})
