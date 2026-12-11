<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { useData, useRoute, useRouter } from 'vitepress'
import VPMenu from 'vitepress/dist/client/theme-default/components/VPMenu.vue'
import { computed, onMounted, ref } from 'vue'
import ReactIsland from '../ReactIsland.vue'
import { mountNavGlassBackdrop } from './nav-glass-backdrop'
import { isSecondaryNav, resolveNavItems } from './nav-items'

const { theme, site } = useData()
const route = useRoute()
const router = useRouter()
const showMenu = useMediaQuery('(min-width: 768px)')
const compact = useMediaQuery('(width < 960px)')
const items = computed(() => resolveNavItems(theme.value.nav ?? [], route.data, !!site.value.cleanUrls))
const secondary = computed(() => items.value.filter(isSecondaryNav))
const nativeGroups = computed(() => (theme.value.nav ?? []).filter((item) => 'items' in item && item.items !== undefined))
const navigate = (href: string) => { void router.go(href) }
const loadMenu = () => import('../../react/NavMenuIsland')
const menu = ref<HTMLElement | null>(null)

onMounted(() => {
  // The fixed header sits in front of the page sampled by the glass.
  menu.value?.closest('.VPNavBar')?.setAttribute('data-glass-skip', '')
  mountNavGlassBackdrop(menu.value?.closest('.VPNav'))
})
</script>

<template>
  <nav v-if="theme.nav" ref="menu" class="VPNavBarMenu" aria-label="主导航">
    <ReactIsland :active="showMenu" :loader="loadMenu" :component-props="{ items, compact, routePath: route.path, navigate }">
      <template #fallback>
        <div class="aya-nav-fallback-row">
          <template v-for="item in items" :key="item.text">
            <a
              v-if="'href' in item"
              class="aya-glass-fallback aya-glass-focus"
              :href="item.href"
              :target="item.target ?? (item.external ? '_blank' : undefined)"
              :rel="item.rel ?? (item.external ? 'noopener noreferrer' : undefined)"
              :aria-current="item.active ? 'page' : undefined"
              v-html="item.text"
            />
            <details v-else :class="{ 'aya-nav-secondary': isSecondaryNav(item) }">
              <summary class="aya-glass-fallback aya-glass-focus" :data-active="item.active || undefined">
                <span v-html="item.text || '更多'" />
                <span class="vpi-chevron-down" aria-hidden="true" />
              </summary>
              <VPMenu :items="nativeGroups.find(({ text }) => text === item.text)?.items" />
            </details>
          </template>
          <details v-if="secondary.length" class="aya-nav-fallback-overflow">
            <summary class="aya-glass-fallback aya-glass-focus" :data-active="secondary.some((item) => item.active) || undefined">更多</summary>
            <div class="aya-nav-fallback-overflow-panel">
              <VPMenu :items="nativeGroups.filter(({ text }) => secondary.some((item) => item.text === text))" />
            </div>
          </details>
        </div>
      </template>
    </ReactIsland>
  </nav>
</template>
