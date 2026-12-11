<template>
  <section ref="section" class="aya-comments" aria-labelledby="aya-comments-title" :aria-busy="state === 'loading'">
    <header class="aya-comments-head">
      <div class="aya-comments-heading">
        <h2 id="aya-comments-title" class="aya-comments-title">评论</h2>
        <p class="aya-comments-meta" aria-live="polite">{{ summary }}</p>
      </div>
      <ReactIsland
        v-if="discussion"
        class="aya-comments-action"
        :loader="loadLinkButton"
        :component-props="{ href: discussion.url, text: '在 GitHub 中打开', external: true }"
      />
    </header>

    <div class="aya-comments-panel" :data-state="state">
      <div class="aya-comments-body">
        <div v-if="state === 'loading'" class="aya-comments-placeholder" role="status">
          <span class="aya-comments-spinner" :class="{ 'is-paused': !shouldMount }" aria-hidden="true" />
          <span>{{ shouldMount ? '正在载入评论…' : '滚动到此处自动载入评论' }}</span>
        </div>

        <div v-else-if="state === 'failed'" class="aya-comments-failed" role="alert">
          <p class="aya-comments-failed-title">评论暂时无法载入</p>
          <p class="aya-comments-failed-text">可能是当前网络访问不到 giscus.app 或 GitHub。</p>
          <div class="aya-comments-failed-actions">
            <button type="button" class="aya-comments-button is-primary" @click="retry">重试</button>
            <a class="aya-comments-button" :href="DISCUSSIONS_URL" target="_blank" rel="noopener noreferrer">在 GitHub 上查看</a>
          </div>
        </div>

        <div v-show="state !== 'failed'" class="aya-comments-frame" :class="{ 'is-ready': state === 'ready' }">
          <Giscus
            v-if="shouldMount"
            id="comments"
            :key="`${route.path}:${attempt}`"
            repo="AyaSKT/notes"
            repo-id="R_kgDORmImBg"
            category="Announcements"
            category-id="DIC_kwDORmImBs4C4Trq"
            mapping="pathname"
            strict="0"
            reactions-enabled="1"
            emit-metadata="1"
            input-position="top"
            lang="zh-CN"
            loading="lazy"
            :theme="theme"
          ></Giscus>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Giscus from '@giscus/vue'
import { useRoute, useData, withBase } from 'vitepress'
import ReactIsland from './ReactIsland.vue'

interface Discussion {
  url: string
  totalCommentCount: number
  totalReplyCount: number
}

const GISCUS_ORIGIN = 'https://giscus.app'
const DISCUSSIONS_URL = 'https://github.com/AyaSKT/notes/discussions'
// giscus 只在 iframe 进入视口附近时才加载（loading="lazy"），超时从面板可见时开始算
const LOAD_TIMEOUT_MS = 15000

const route = useRoute()
const { isDark } = useData()
const loadLinkButton = () => import('../react/LinkGlassButtonIsland')

const section = ref<HTMLElement | null>(null)
const shouldMount = ref(false)
const state = ref<'loading' | 'ready' | 'failed'>('loading')
const discussion = ref<Discussion | null>(null)
const attempt = ref(0)
let timer: ReturnType<typeof setTimeout> | undefined
let observer: IntersectionObserver | undefined

// 主题样式表由 giscus.app 的 iframe 跨域加载：线上 GitHub Pages 自带
// Access-Control-Allow-Origin，开发服务器的放行写在 config.mts 的 vite.server.cors。
const theme = computed(() => {
  if (typeof window === 'undefined') return isDark.value ? 'dark' : 'light'
  const file = isDark.value ? 'giscus/aya-dark.css' : 'giscus/aya-light.css'
  return new URL(withBase(`/${file}`), window.location.origin).href
})

const summary = computed(() => {
  if (state.value === 'loading') return '正在载入…'
  if (state.value === 'failed') return '暂时无法载入'
  const count = discussion.value?.totalCommentCount ?? 0
  if (!count) return '还没有评论，欢迎写下第一条'
  const replies = discussion.value?.totalReplyCount ?? 0
  return replies ? `${count} 条评论 · ${replies} 条回复` : `${count} 条评论`
})

function startTimer() {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (state.value === 'loading') state.value = 'failed'
  }, LOAD_TIMEOUT_MS)
}

function watchVisibility() {
  observer?.disconnect()
  if (!section.value) return
  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    observer?.disconnect()
    shouldMount.value = true
    startTimer()
  }, { rootMargin: '300px 0px' })
  observer.observe(section.value)
}

function reset() {
  clearTimeout(timer)
  shouldMount.value = false
  state.value = 'loading'
  discussion.value = null
  watchVisibility()
}

function retry() {
  attempt.value += 1
  reset()
}

function onMessage(event: MessageEvent) {
  if (event.origin !== GISCUS_ORIGIN) return
  const data = event.data?.giscus
  if (!data) return
  if (data.discussion) {
    discussion.value = data.discussion
    state.value = 'ready'
    clearTimeout(timer)
  } else if (typeof data.error === 'string') {
    // 还没有人评论的页面没有对应的 discussion，giscus 照常显示输入框
    discussion.value = null
    state.value = 'ready'
    clearTimeout(timer)
  }
}

watch(() => route.path, reset)

onMounted(() => {
  window.addEventListener('message', onMessage)
  watchVisibility()
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  clearTimeout(timer)
  observer?.disconnect()
})
</script>

<style scoped>
.aya-comments {
  /* 白字压在强调色上要有 4.5:1 的对比度：亮色把强调色压暗，暗色改用深色文字 */
  --aya-comments-accent-fill: color-mix(in srgb, rgb(var(--aya-c-ui-accent-rgb)) 82%, #000);
  --aya-comments-accent-text: var(--aya-comments-accent-fill);
  --aya-comments-on-accent: #fff;
  --aya-comments-pad: 14px;
  --aya-comments-inner-radius: 12px;
  margin-top: 56px;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}

.aya-comments-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
  padding-inline: 4px;
}

.aya-comments-title {
  margin: 0;
  padding: 0;
  border: 0;
  font-family: inherit;
  font-size: 22px;
  font-weight: 700;
  line-height: 28px;
  letter-spacing: 0.01em;
  color: var(--vp-c-text-1);
}

.aya-comments-meta {
  margin: 2px 0 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--vp-c-text-2);
}

.aya-comments-action {
  flex: none;
}

/* 评论属于内容层，用与例题容器相同的实色表面；液态玻璃只留给控件。
   外圆角 = 内层输入框圆角 + 内边距，保持同心。 */
.aya-comments-panel {
  position: relative;
  padding: var(--aya-comments-pad);
  border: 1px solid var(--aya-example-surface-border);
  border-radius: calc(var(--aya-comments-inner-radius) + var(--aya-comments-pad));
  corner-shape: squircle;
  background: var(--aya-example-surface-bg);
  background-clip: padding-box;
  box-shadow:
    var(--aya-example-surface-feather),
    var(--aya-example-surface-shadow);
}

.aya-comments-body {
  position: relative;
  min-height: 120px;
}

.aya-comments-frame {
  opacity: 0;
  transition: opacity var(--dur-menu) var(--ease-ios-fade);
}

.aya-comments-frame.is-ready {
  opacity: 1;
}

.aya-comments-frame :deep(giscus-widget) {
  display: block;
}

.aya-comments-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.aya-comments-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid color-mix(in srgb, var(--vp-c-text-2) 24%, transparent);
  border-top-color: var(--vp-c-text-2);
  border-radius: 50%;
  animation: aya-comments-spin 0.9s linear infinite;
}

.aya-comments-spinner.is-paused {
  animation-play-state: paused;
}

.aya-comments-failed {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 28px 16px;
  text-align: center;
}

.aya-comments-failed-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 22px;
  color: var(--vp-c-text-1);
}

.aya-comments-failed-text {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--vp-c-text-2);
}

.aya-comments-failed-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 12px;
}

.aya-comments-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  color: var(--aya-comments-accent-text);
  background: color-mix(in srgb, var(--vp-c-text-1) 8%, transparent);
  cursor: pointer;
  transition: opacity var(--dur-tap) var(--ease-ios-press);
}

.aya-comments-button.is-primary {
  color: var(--aya-comments-on-accent);
  background: var(--aya-comments-accent-fill);
}

.aya-comments-button:hover {
  opacity: 0.85;
}

.aya-comments-button:active {
  opacity: 0.6;
}

.aya-comments-button:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--aya-glass-focus-color, var(--vp-c-brand-1)) 75%, transparent);
  outline-offset: 2px;
}

.dark .aya-comments {
  --aya-comments-accent-fill: rgb(var(--aya-c-ui-accent-rgb));
  --aya-comments-accent-text: rgb(var(--aya-c-ui-accent-rgb));
  --aya-comments-on-accent: #1f2530;
}

@media (pointer: coarse) {
  .aya-comments-button {
    min-height: 44px;
  }
}

@media (max-width: 639px) {
  .aya-comments {
    --aya-comments-pad: 10px;
  }

  .aya-comments-head {
    align-items: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .aya-comments-frame {
    transition: none;
  }

  .aya-comments-spinner {
    animation: none;
  }
}

@keyframes aya-comments-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
