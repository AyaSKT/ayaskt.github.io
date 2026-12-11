import type { PageData } from 'vitepress'
import { withBase } from 'vitepress'
import type { DefaultTheme } from 'vitepress/theme'
import { isActive, isExternal, treatAsHtml } from 'vitepress/dist/client/shared.js'

export interface NavLink {
  text: string
  href: string
  external: boolean
  active: boolean
  target?: string
  rel?: string
  noIcon?: boolean
}

export interface NavGroup {
  text: string
  items: NavItem[]
  active: boolean
}

export type NavItem = NavLink | NavGroup

function normalizeLink(url: string, cleanUrls: boolean) {
  const { pathname, search, hash, protocol } = new URL(url, 'http://a.com')
  if (isExternal(url) || url.startsWith('#') || !protocol.startsWith('http') || !treatAsHtml(pathname)) {
    return url
  }

  // Match VitePress's VPLink normalization, including queries, hashes and relative paths.
  const normalized = pathname.endsWith('/') || pathname.endsWith('.html')
    ? url
    : url.replace(/(?:(^\.+)\/)?.*$/, `$1${pathname.replace(/(\.md)?$/, cleanUrls ? '' : '.html')}${search}${hash}`)
  return withBase(normalized)
}

export function resolveNavItems(items: DefaultTheme.NavItem[], page: PageData, cleanUrls: boolean): NavItem[] {
  return items.flatMap<NavItem>((item) => {
    if ('component' in item) return []
    if ('link' in item) {
      const link = typeof item.link === 'function' ? item.link(page) : item.link
      return [{
        text: item.text,
        href: normalizeLink(link, cleanUrls),
        external: isExternal(link),
        active: isActive(page.relativePath, item.activeMatch || link, !!item.activeMatch),
        target: item.target,
        rel: item.rel,
        noIcon: item.noIcon,
      }]
    }

    const children = resolveNavItems(item.items, page, cleanUrls)
    return [{
      text: item.text ?? '',
      items: children,
      active: isActive(page.relativePath, 'activeMatch' in item ? item.activeMatch : undefined, true) ||
        children.some((child) => child.active),
    }]
  })
}

export const isSecondaryNav = (item: NavItem): item is NavGroup =>
  'items' in item && (item.text === '早期资料' || item.text === '杂项')

export function compactNavItems(items: NavItem[]): NavItem[] {
  const overflow = items.filter(isSecondaryNav)
  if (!overflow.length) return items

  return [
    ...items.filter((item) => !isSecondaryNav(item)),
    { text: '更多', items: overflow, active: overflow.some((item) => item.active) },
  ]
}
