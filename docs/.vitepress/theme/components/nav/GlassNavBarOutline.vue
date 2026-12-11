<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { useData, useRoute, useRouter } from 'vitepress'
import { useLayout } from 'vitepress/theme'
import type { DefaultTheme } from 'vitepress/theme'
import ReactIsland from '../ReactIsland.vue'
import { requestOutlineJumpMotion } from '../../outline-jump-motion'
import type { OutlineEntry } from '../../react/OutlineMenuIsland'

const { theme } = useData()
const route = useRoute()
const router = useRouter()
const { hasSidebar, headers } = useLayout()
const visible = useMediaQuery('(min-width: 960px) and (max-width: 1279.98px)')
const loadMenu = () => import('../../react/OutlineMenuIsland')

const label = computed(() => {
  const outline = theme.value.outline
  return (typeof outline === 'object' && !Array.isArray(outline) && outline.label) || theme.value.outlineTitle || '本页目录'
})

function flatten(items: readonly DefaultTheme.OutlineItem[], level = 0): OutlineEntry[] {
  return items.flatMap((item) => [
    { title: item.title, link: item.link, level },
    ...flatten(item.children ?? [], level + 1),
  ])
}

const items = computed(() => flatten(headers.value))

// The heading the reader is in: the last one whose top has scrolled under the nav.
function activeLink() {
  const offset = (document.querySelector('.VPNav')?.getBoundingClientRect().bottom ?? 64) + 24
  let current: string | null = null
  for (const item of items.value) {
    const target = document.getElementById(decodeURIComponent(item.link.slice(1)))
    if (!target) continue
    if (target.getBoundingClientRect().top > offset) break
    current = item.link
  }
  return current
}

// `router.go` resolves against a fake host, so a bare `#id` would leave the page.
function onJump(link: string) {
  const href = location.pathname + location.search + link
  requestOutlineJumpMotion(href)
  void router.go(href)
}
</script>

<template>
  <ReactIsland
    v-if="hasSidebar && items.length"
    wrapper-class="aya-nav-outline"
    :active="visible"
    :loader="loadMenu"
    :component-props="{ items, label, routePath: route.path, activeLink, onJump }"
  >
    <template #fallback>
      <span class="aya-glass-fallback aya-nav-fallback-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <path d="M9 6h11M9 12h11M12 18h8M4 6h1M4 12h1M7 18h1" />
        </svg>
      </span>
    </template>
  </ReactIsland>
</template>
