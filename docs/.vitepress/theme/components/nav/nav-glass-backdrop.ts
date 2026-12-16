// The glass in the nav bar refracts a DOM snapshot of the page. That snapshot skips `.VPNavBar`
// (where the progressive blur pseudo-elements live). The blur itself is rendered on the GPU by
// the WebGL2 glass shader (`blur` prop, accelerated by scroll-buffered nav band snapshots,
// downsampled `FROST_PASS`, and 16-tap mipmap-matched Gaussian sampling) — avoiding invisible
// `backdrop-filter` GPU layers and 2D canvas `ctx.filter = 'blur(...)'` passes on scroll frames.
export const NAV_GLASS_BLUR_PX = 11.5

/** The GPU frost blur (CSS px) applied to the nav bar's glass controls (not dropdown menus). */
export function navGlassBlur() {
  if (typeof document === 'undefined') return 0
  if (document.documentElement.classList.contains('reading-mode-active')) return 0
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-transparency: reduce)').matches) return 0
  return NAV_GLASS_BLUR_PX
}
