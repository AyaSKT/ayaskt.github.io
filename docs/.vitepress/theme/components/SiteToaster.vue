<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ReactIsland from './ReactIsland.vue'
import { onFirstSiteToast } from '../react/toast-bus'

const loadToaster = () => import('../react/SiteToasterIsland')
const active = ref(false)
let stopListening: (() => void) | undefined

onMounted(() => {
  stopListening = onFirstSiteToast(() => {
    active.value = true
  })
})

onBeforeUnmount(() => {
  stopListening?.()
})
</script>

<template>
  <ReactIsland :active="active" :loader="loadToaster" />
</template>
