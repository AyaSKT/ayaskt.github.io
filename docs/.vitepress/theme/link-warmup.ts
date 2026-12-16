import { pathToFile } from 'vitepress/dist/client/app/utils.js'

type NetworkInformation = {
  effectiveType?: string
  saveData?: boolean
}

const warmed = new Set<string>()
let installed = false

function canWarmLinks() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false

  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection
  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? '')) return false

  return true
}

function isHtmlNavigation(anchor: HTMLAnchorElement) {
  if (anchor.target === '_blank' || anchor.hasAttribute('download')) return false

  const url = new URL(anchor.href, window.location.href)
  if (url.origin !== window.location.origin) return false
  if (url.pathname === window.location.pathname) return false

  const extension = url.pathname.match(/\.\w+$/)?.[0]
  return !extension || extension === '.html'
}

function addModulePreload(href: string) {
  if (warmed.has(href)) return
  warmed.add(href)

  const link = document.createElement('link')
  link.rel = 'modulepreload'
  link.href = href
  document.head.appendChild(link)
}

function warmAnchor(anchor: HTMLAnchorElement) {
  if (!canWarmLinks() || !isHtmlNavigation(anchor)) return

  const chunk = pathToFile(new URL(anchor.href).pathname)
  if (chunk) addModulePreload(chunk)
}

function warmEventTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return

  const anchor = target.closest<HTMLAnchorElement>('a[href]')
  if (anchor) warmAnchor(anchor)
}

export function setupLinkWarmup() {
  if (installed) return
  if (!canWarmLinks()) return

  installed = true

  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
      warmEventTarget(event.target)
    }
  }
  const onIntent = (event: Event) => warmEventTarget(event.target)

  document.addEventListener('pointerover', onPointerOver, { capture: true, passive: true })
  document.addEventListener('pointerdown', onIntent, { capture: true, passive: true })
  document.addEventListener('focusin', onIntent)
}
