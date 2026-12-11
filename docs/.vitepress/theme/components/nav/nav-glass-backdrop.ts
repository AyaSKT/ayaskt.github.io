// The glass in the nav bar refracts a DOM snapshot of the page. That snapshot skips `.VPNavBar`
// (where the progressive blur pseudo-elements live). We keep a single invisible tint band here
// so the snapshot picks up `--aya-nav-shadow-band-bg`, while the blur itself is rendered on the
// GPU by the WebGL2 glass shader (`blur` prop) — avoiding 6 invisible `backdrop-filter` GPU layers
// and 2D canvas `ctx.filter = 'blur(...)'` passes on every scroll frame.
export const NAV_GLASS_BLUR_PX = 11.5

export function mountNavGlassBackdrop(nav: Element | null | undefined) {
  if (!nav || nav.querySelector(':scope > .aya-nav-glass-backdrop')) return
  const root = document.createElement('div')
  root.className = 'aya-nav-glass-backdrop'
  root.setAttribute('aria-hidden', 'true')
  nav.prepend(root)
}

/** The GPU frost blur (CSS px) applied to the nav bar's glass controls and dropdown panels. */
export function navGlassBlur() {
  if (typeof document === 'undefined') return 0
  if (document.documentElement.classList.contains('reading-mode-active')) return 0
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-transparency: reduce)').matches) return 0
  return NAV_GLASS_BLUR_PX
}
