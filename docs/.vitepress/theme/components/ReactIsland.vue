<script setup lang="ts">
import type { ComponentType } from 'react'
import type { Root } from 'react-dom/client'
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'

const props = withDefaults(defineProps<{
  loader: () => Promise<{ default: ComponentType<any> }>
  componentProps?: Record<string, unknown>
  tag?: string
  wrapperClass?: string
  wrapperStyle?: Record<string, string>
  active?: boolean
}>(), {
  tag: 'div',
  active: true,
})

const hostTag = props.tag
const host = shallowRef<HTMLElement | null>(null)
const showFallback = ref(true)
let disposed = false
let mounted = false
let loading = false
let root: Root | undefined
let render: (() => void) | undefined

async function mountIsland() {
  if (disposed || !mounted || loading || root || !props.active) return
  loading = true
  try {
    const [react, { createRoot }, { default: Component }] = await Promise.all([
      import('react'),
      import('react-dom/client'),
      props.loader(),
    ])
    if (disposed) return

    // Let Vue remove its fallback children before React takes ownership of the host.
    showFallback.value = false
    await nextTick()
    if (disposed || !host.value) return

    const islandRoot = createRoot(host.value)
    root = islandRoot
    render = () => islandRoot.render(react.createElement(Component, props.componentProps))
    render()
  } finally {
    loading = false
  }
}

watch(() => props.componentProps, () => render?.(), { deep: true })
watch(() => props.active, (isActive) => {
  if (isActive && mounted) void mountIsland()
})

onMounted(() => {
  mounted = true
  if (props.active) void mountIsland()
})

onBeforeUnmount(() => {
  disposed = true
  render = undefined
  root?.unmount()
})
</script>

<template>
  <component :is="hostTag" ref="host" :class="wrapperClass" :style="wrapperStyle">
    <slot v-if="showFallback" name="fallback" />
  </component>
</template>
