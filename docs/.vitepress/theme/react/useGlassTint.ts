import { useSyncExternalStore } from 'react'
import { navGlassBlur } from '../components/nav/nav-glass-backdrop'

// Light glass keeps a little white frost so labels stay legible over cover images;
// dark glass stays clear because the engine's dark tint reads as a black wash.
const LIGHT_TINT = 0.4

const isDark = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

const darkListeners = new Set<() => void>()
const blurListeners = new Set<() => void>()
let sharedObserver: MutationObserver | null = null
let reducedTransparencyMq: MediaQueryList | null = null
let lastDark = false
let lastBlur = 0

function onSharedChange() {
  const nextDark = isDark()
  if (nextDark !== lastDark) {
    lastDark = nextDark
    for (const listener of darkListeners) listener()
  }
  const nextBlur = navGlassBlur()
  if (nextBlur !== lastBlur) {
    lastBlur = nextBlur
    for (const listener of blurListeners) listener()
  }
}

function ensureSharedObserver() {
  if (sharedObserver || typeof document === 'undefined') return
  lastDark = isDark()
  lastBlur = navGlassBlur()
  sharedObserver = new MutationObserver(onSharedChange)
  sharedObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  if (typeof matchMedia === 'function') {
    reducedTransparencyMq = matchMedia('(prefers-reduced-transparency: reduce)')
    reducedTransparencyMq.addEventListener('change', onSharedChange)
  }
}

function cleanupSharedObserver() {
  if (darkListeners.size > 0 || blurListeners.size > 0) return
  sharedObserver?.disconnect()
  sharedObserver = null
  reducedTransparencyMq?.removeEventListener('change', onSharedChange)
  reducedTransparencyMq = null
}

function subscribeDark(onChange: () => void) {
  ensureSharedObserver()
  darkListeners.add(onChange)
  return () => {
    darkListeners.delete(onChange)
    cleanupSharedObserver()
  }
}

function subscribeBlur(onChange: () => void) {
  ensureSharedObserver()
  blurListeners.add(onChange)
  return () => {
    blurListeners.delete(onChange)
    cleanupSharedObserver()
  }
}

export function useGlassTint() {
  const dark = useSyncExternalStore(subscribeDark, isDark, () => false)
  return dark ? 0 : LIGHT_TINT
}

export function useNavGlassBlur() {
  return useSyncExternalStore(subscribeBlur, navGlassBlur, () => 0)
}
