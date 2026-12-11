<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { useData } from 'vitepress'
import VPSocialLinks from 'vitepress/dist/client/theme-default/components/VPSocialLinks.vue'
import ReactIsland from '../ReactIsland.vue'

const { theme } = useData()
const visible = useMediaQuery('(min-width: 768px) and (max-width: 1279.98px)')
const loadExtra = () => import('../../react/NavExtraIsland')
</script>

<template>
  <ReactIsland
    v-if="theme.socialLinks?.length"
    wrapper-class="VPNavBarExtra"
    :active="visible"
    :loader="loadExtra"
    :component-props="{ links: theme.socialLinks }"
  >
    <template #fallback>
      <details class="aya-nav-fallback-row">
        <summary class="aya-glass-fallback aya-nav-fallback-icon aya-glass-focus" aria-label="社交链接">
          <span class="vpi-more-horizontal" aria-hidden="true" />
        </summary>
        <VPSocialLinks :links="theme.socialLinks" />
      </details>
    </template>
  </ReactIsland>
</template>
