<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import ReactIsland from '../ReactIsland.vue'

defineProps<{ active: boolean }>()
const emit = defineEmits<{ click: [] }>()
const onClick = () => emit('click')
const visible = useMediaQuery('(max-width: 767.98px)')
const loadButton = () => import('../../react/HamburgerButtonIsland')
</script>

<template>
  <ReactIsland
    tag="span"
    wrapper-class="VPNavBarHamburger"
    :active="visible"
    :loader="loadButton"
    :component-props="{ active, onClick }"
  >
    <template #fallback>
      <button
        class="aya-glass-fallback aya-nav-fallback-icon aya-glass-focus"
        type="button"
        aria-label="移动导航"
        :aria-expanded="active"
        aria-controls="VPNavScreen"
        @click="onClick"
      >
        <span :class="active ? 'vpi-close' : 'vpi-align-left'" aria-hidden="true" />
      </button>
    </template>
  </ReactIsland>
</template>
