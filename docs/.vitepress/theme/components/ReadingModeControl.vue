<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch, watchEffect } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { useData, useRoute } from 'vitepress'
import ReactIsland from './ReactIsland.vue'
import { showSiteToast } from '../react/toast-bus'

type Region = 'nav' | 'sidebar' | 'aside'

const HIDE_DELAY_MS = 300
const SHAKE_DURATION_MS = 420

const route = useRoute()
const { frontmatter, page } = useData()

const active = ref(false)
const isPortrait = ref(false)
const isShaking = ref(false)
const control = ref<HTMLElement | null>(null)
const exitControl = ref<HTMLElement | null>(null)
const mobile = useMediaQuery('(width < 768px)')
const loadButton = () => import('../react/ReadingModeButtonIsland')
const loadExitButton = () => loadButton().then(({ ReadingModeExitButton }) => ({ default: ReadingModeExitButton }))

const visibleRegions = reactive<Record<Region, boolean>>({
  nav: false,
  sidebar: false,
  aside: false,
})

const armedRegions = reactive<Record<Region, boolean>>({
  nav: true,
  sidebar: true,
  aside: true,
})

const regionClassMap: Record<Region, string> = {
  nav: 'reading-mode-nav-visible',
  sidebar: 'reading-mode-sidebar-visible',
  aside: 'reading-mode-aside-visible',
}

const surfaceSelectors: Record<Region, string> = {
  nav: '.VPNavBar',
  sidebar: '.VPSidebar',
  aside: '.VPDoc .aside',
}

const hideTimers = new Map<Region, number>()
let shakeTimer = 0
let shakeFrame = 0
let mediaQuery: MediaQueryList | undefined
let detachSurfaceListeners: Array<() => void> = []

const isHome = computed(() => route.path === '/' || route.path === '/index.html')

const isDocumentPage = computed(() => {
  if (isHome.value) return false
  return !page.value?.isNotFound
})

const pageAllowsReading = computed(() => {
  const data = frontmatter.value as { readingMode?: boolean }
  return data.readingMode !== false
})

const canUseReadingMode = computed(() => (
  !isPortrait.value &&
  isDocumentPage.value &&
  pageAllowsReading.value
))

const showControl = computed(() => (
  !isPortrait.value &&
  (isHome.value || isDocumentPage.value)
))

const effectiveActive = computed(() => active.value && canUseReadingMode.value)

const buttonTitle = computed(() => {
  if (isHome.value) return '首页没有可隐藏的阅读辅助区域'
  if (!pageAllowsReading.value) return '本页未启用纯净阅读模式'
  return effectiveActive.value ? '退出纯净阅读模式' : '进入纯净阅读模式'
})

function updatePortraitState() {
  if (typeof window === 'undefined') return
  mediaQuery ??= window.matchMedia('(orientation: portrait)')
  isPortrait.value = mediaQuery.matches
}

function clearHideTimer(region: Region) {
  const timer = hideTimers.get(region)
  if (timer) {
    window.clearTimeout(timer)
    hideTimers.delete(region)
  }
}

function showRegion(region: Region) {
  clearHideTimer(region)
  visibleRegions[region] = true
}

function hideRegionSoon(region: Region) {
  clearHideTimer(region)
  hideTimers.set(region, window.setTimeout(() => {
    visibleRegions[region] = false
    hideTimers.delete(region)
  }, HIDE_DELAY_MS))
}

function clearVisibleRegions() {
  ;(Object.keys(visibleRegions) as Region[]).forEach((region) => {
    clearHideTimer(region)
    visibleRegions[region] = false
  })
}

function prepareActiveSession() {
  clearVisibleRegions()
  armedRegions.nav = false
  armedRegions.sidebar = true
  armedRegions.aside = true
}

function resetRegionArming() {
  ;(Object.keys(armedRegions) as Region[]).forEach((region) => {
    armedRegions[region] = true
  })
}

function enterHotZone(region: Region) {
  if (!armedRegions[region]) return
  showRegion(region)
}

function leaveHotZone(region: Region) {
  armedRegions[region] = true
  hideRegionSoon(region)
}

function shakeButton() {
  window.clearTimeout(shakeTimer)
  window.cancelAnimationFrame(shakeFrame)
  isShaking.value = false

  shakeFrame = window.requestAnimationFrame(() => {
    isShaking.value = true
    shakeTimer = window.setTimeout(() => {
      isShaking.value = false
    }, SHAKE_DURATION_MS)
  })
}

function rejectWithFeedback(text: string) {
  shakeButton()
  showSiteToast(text, { type: 'info', duration: 1800 })
}

function exitReadingMode() {
  active.value = false
  clearVisibleRegions()
  resetRegionArming()
  void nextTick(() => control.value?.querySelector('button')?.focus({ preventScroll: true }))
}

function onToggle() {
  if (isHome.value) {
    rejectWithFeedback('这里似乎没有可以隐藏的内容...')
    return
  }

  if (!canUseReadingMode.value) {
    rejectWithFeedback('本页未启用纯净阅读模式')
    return
  }

  if (effectiveActive.value) {
    exitReadingMode()
  } else {
    active.value = true
    prepareActiveSession()
  }
}

function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || !effectiveActive.value) return

  const focused = document.activeElement
  if (
    (focused instanceof HTMLElement && focused.isContentEditable) ||
    focused?.closest('input, select, textarea, [role="dialog"], [role="menu"]') ||
    [...document.querySelectorAll('.VPLocalSearchBox[aria-expanded="true"], .DocSearch-Modal, dialog[open], [role="dialog"][aria-modal="true"]')]
      .some((element) => element.getClientRects().length > 0)
  ) return

  event.preventDefault()
  exitReadingMode()
}

function detachSurfaces() {
  detachSurfaceListeners.forEach((detach) => detach())
  detachSurfaceListeners = []
}

function syncSurfaceListeners() {
  detachSurfaces()
  if (!effectiveActive.value || typeof document === 'undefined') return

  ;(Object.keys(surfaceSelectors) as Region[]).forEach((region) => {
    const element = document.querySelector(surfaceSelectors[region])
    if (!(element instanceof HTMLElement)) return

    const enter = () => showRegion(region)
    const leave = () => hideRegionSoon(region)
    element.addEventListener('pointerenter', enter)
    element.addEventListener('pointerleave', leave)
    detachSurfaceListeners.push(() => {
      element.removeEventListener('pointerenter', enter)
      element.removeEventListener('pointerleave', leave)
    })
  })
}

function removeRootClasses() {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.remove('reading-mode-active')
  Object.values(regionClassMap).forEach((className) => root.classList.remove(className))
}

function onMediaQueryChange() {
  updatePortraitState()
}

watch([canUseReadingMode, () => route.path], ([canUse]) => {
  if (!canUse) active.value = false
  if (active.value && canUse) {
    prepareActiveSession()
  } else {
    clearVisibleRegions()
    resetRegionArming()
  }
  void nextTick(syncSurfaceListeners)
})

watch([effectiveActive, () => route.path], () => {
  void nextTick(syncSurfaceListeners)
}, { immediate: true })

watch(effectiveActive, (enabled, _, onCleanup) => {
  if (!enabled) return
  exitControl.value?.querySelector('button')?.focus({ preventScroll: true })
  window.addEventListener('keydown', onEscape)
  onCleanup(() => window.removeEventListener('keydown', onEscape))
}, { flush: 'post' })

watchEffect((onCleanup) => {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  const nav = control.value?.closest<HTMLElement>('.VPNavBar')
  if (nav && effectiveActive.value && !visibleRegions.nav && !nav.inert) {
    nav.inert = true
    onCleanup(() => { nav.inert = false })
  }

  root.classList.toggle('reading-mode-active', effectiveActive.value)

  ;(Object.keys(regionClassMap) as Region[]).forEach((region) => {
    root.classList.toggle(regionClassMap[region], effectiveActive.value && visibleRegions[region])
  })
})

onMounted(() => {
  updatePortraitState()
  mediaQuery?.addEventListener('change', onMediaQueryChange)
  window.addEventListener('resize', updatePortraitState)
})

onUnmounted(() => {
  window.cancelAnimationFrame(shakeFrame)
  window.clearTimeout(shakeTimer)
  hideTimers.forEach((timer) => window.clearTimeout(timer))
  hideTimers.clear()
  detachSurfaces()
  removeRootClasses()
  mediaQuery?.removeEventListener('change', onMediaQueryChange)
  window.removeEventListener('resize', updatePortraitState)
})
</script>

<template>
  <div
    v-if="showControl"
    ref="control"
    class="reading-mode-control"
    :class="{ 'is-shaking': isShaking }"
  >
    <ReactIsland
      tag="span"
      :loader="loadButton"
      :component-props="{ active: effectiveActive, mobile, label: buttonTitle, onToggle }"
    >
      <template #fallback>
        <button
          class="reading-mode-button aya-glass-fallback aya-nav-fallback-icon aya-glass-focus"
          type="button"
          :title="buttonTitle"
          :aria-label="buttonTitle"
          :aria-pressed="effectiveActive"
          @click="onToggle"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M12 21H4V5h4a4 4 0 0 1 4 4 4 4 0 0 1 4-4h4v16h-8Zm0-12v12M6 10h3m-3 4h3m6-4h3m-3 4h3" />
          </svg>
        </button>
      </template>
    </ReactIsland>

    <Teleport to="body">
      <div v-if="effectiveActive" ref="exitControl" class="reading-mode-exit">
        <ReactIsland tag="span" :loader="loadExitButton" :component-props="{ onExit: exitReadingMode }">
          <template #fallback>
            <button class="reading-mode-exit-fallback aya-glass-fallback aya-glass-focus" type="button" @click="exitReadingMode">
              退出阅读
            </button>
          </template>
        </ReactIsland>
      </div>

      <div
        v-if="effectiveActive"
        class="reading-mode-hover-zones"
        aria-hidden="true"
      >
        <div
          class="reading-mode-hover-zone reading-mode-top-zone"
          @pointerenter="enterHotZone('nav')"
          @pointerleave="leaveHotZone('nav')"
        />
        <div
          class="reading-mode-hover-zone reading-mode-sidebar-zone"
          @pointerenter="enterHotZone('sidebar')"
          @pointerleave="leaveHotZone('sidebar')"
        />
        <div
          class="reading-mode-hover-zone reading-mode-aside-zone"
          @pointerenter="enterHotZone('aside')"
          @pointerleave="leaveHotZone('aside')"
        />
      </div>
    </Teleport>
  </div>
</template>
