<script setup lang="ts">
import type { MouseEvent as ReactMouseEvent } from 'react'
import { useMediaQuery } from '@vueuse/core'
import { useData } from 'vitepress'
import { inject, ref, watchPostEffect } from 'vue'
import ReactIsland from '../ReactIsland.vue'
import type { AppearanceClickEvent } from './appearance-event'

const { isDark, theme } = useData()
const mobile = useMediaQuery('(width < 768px)')
const toggle = inject<(event: AppearanceClickEvent) => void>('toggle-appearance', () => {
  isDark.value = !isDark.value
})
const checked = ref(false)
const label = ref(theme.value.darkModeSwitchTitle || '切换到深色主题')
watchPostEffect(() => {
  checked.value = isDark.value
  label.value = isDark.value
    ? theme.value.lightModeSwitchTitle || '切换到浅色主题'
    : theme.value.darkModeSwitchTitle || '切换到深色主题'
})
const onToggle = (event: ReactMouseEvent<HTMLElement>) => toggle(event)
const loadButton = () => import('../../react/AppearanceButtonIsland')
</script>

<template>
  <ReactIsland
    tag="span"
    :loader="loadButton"
    :component-props="{ dark: checked, label, mobile, onToggle }"
  >
    <template #fallback>
      <button
        type="button"
        class="VPSwitchAppearance aya-appearance-switch aya-glass-fallback aya-nav-fallback-icon aya-glass-focus"
        role="switch"
        :aria-checked="checked"
        :aria-label="label"
        :title="label"
        @click="toggle"
      >
        <span class="vpi-sun aya-appearance-sun" aria-hidden="true" />
        <span class="vpi-moon aya-appearance-moon" aria-hidden="true" />
      </button>
    </template>
  </ReactIsland>
</template>
