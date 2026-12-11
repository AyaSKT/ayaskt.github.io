<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { useData } from 'vitepress'
import VPSocialLinks from 'vitepress/dist/client/theme-default/components/VPSocialLinks.vue'
import ReactIsland from '../ReactIsland.vue'

const { theme } = useData()
const visible = useMediaQuery('(min-width: 1280px)')
const loadLinks = () => import('../../react/SocialLinksIsland')
</script>

<template>
  <ReactIsland
    v-if="theme.socialLinks?.length"
    wrapper-class="VPNavBarSocialLinks"
    :active="visible"
    :loader="loadLinks"
    :component-props="{ links: theme.socialLinks }"
  >
    <template #fallback>
      <VPSocialLinks :links="theme.socialLinks" />
    </template>
  </ReactIsland>
</template>
