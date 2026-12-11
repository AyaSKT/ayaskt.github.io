<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import ReactIsland from '../ReactIsland.vue'

defineProps<{ text: string; ariaLabel?: string; ariaKeyshortcuts?: string }>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const mobile = useMediaQuery('(width < 768px)')
const wide = useMediaQuery('(min-width: 1040px)')
const loadButton = () => import('../../react/NavSearchButtonIsland')
const onClick = (event: MouseEvent) => emit('click', event)
</script>

<template>
  <ReactIsland
    tag="span"
    :loader="loadButton"
    :component-props="{ text, label: ariaLabel, shortcuts: ariaKeyshortcuts, mobile, wide, onClick }"
  >
    <template #fallback>
      <button
        class="VPNavBarSearchButton aya-glass-fallback aya-nav-fallback-search aya-glass-focus"
        type="button"
        :aria-label="ariaLabel ?? text"
        :aria-keyshortcuts="ariaKeyshortcuts"
        @click="onClick"
      >
        <span class="vpi-search" aria-hidden="true" />
        <span class="aya-nav-search-text">{{ text }}</span>
        <kbd class="aya-nav-shortcut aya-nav-search-text" aria-hidden="true">
          <span class="aya-nav-key-mac">⌘K</span>
          <span class="aya-nav-key-pc">Ctrl K</span>
        </kbd>
      </button>
    </template>
  </ReactIsland>
</template>
