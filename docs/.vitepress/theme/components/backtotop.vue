<script setup>
import { onBeforeUnmount, onMounted, ref, computed } from "vue";
import ReactIsland from "./ReactIsland.vue";

const loadBackToTop = () => import("../react/BackToTopIsland");

const showBackTop = ref(false); // 初始状态设为false
const hasEverShown = ref(false);
const scrollProgress = ref(0);

// 圆形进度条计算
const radius = 42;
const circumference = computed(() => 2 * Math.PI * radius);

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });
}

const buttonProps = { onScrollToTop: scrollToTop };

// 使用更高效的节流函数
function throttle(fn, delay = 50) {
  let timer = null;
  function throttled(...args) {
    if (!timer) {
      timer = setTimeout(() => {
        fn.apply(this, args);
        timer = null;
      }, delay);
    }
  }

  throttled.cancel = () => {
    if (!timer) return
    clearTimeout(timer)
    timer = null
  }

  return throttled;
}

const updateScrollProgress = () => {
  const { scrollY, innerHeight } = window;
  const { scrollHeight } = document.documentElement;
  const totalScroll = scrollHeight - innerHeight;
  scrollProgress.value = totalScroll > 0 ? Math.min(scrollY / totalScroll, 1) : 0;
};

const handleScroll = throttle(() => {
  // 当滚动超过100px时显示，否则隐藏
  const shouldShow = window.scrollY > 100;
  showBackTop.value = shouldShow;
  if (shouldShow) hasEverShown.value = true;
  updateScrollProgress();
});

onMounted(() => {
  window.addEventListener("scroll", handleScroll, { passive: true });
  updateScrollProgress();
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", handleScroll);
  handleScroll.cancel?.();
});
</script>

<template>
  <Transition name="fade">
    <div class="back-top-container" v-show="showBackTop">
      <svg class="progress-ring" viewBox="0 0 100 100">
        <circle class="progress-ring-background" cx="50" cy="50" r="42" />
        <circle 
          class="progress-ring-circle" 
          cx="50" 
          cy="50" 
          r="42"
          :style="{'stroke-dashoffset': circumference - (scrollProgress * circumference)}"
        />
      </svg>
      <ReactIsland
        :active="hasEverShown"
        :loader="loadBackToTop"
        :component-props="buttonProps"
        wrapper-class="back-top-island"
      />
    </div>
  </Transition>
</template>

<style scoped>
.back-top-container {
  position: fixed;
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  right: calc(20px + env(safe-area-inset-right, 0px));
  width: 64px;
  height: 64px;
  z-index: 999;
}

.back-top-island {
  position: absolute;
  inset: 8px;
  z-index: 2;
}

.progress-ring {
  position: absolute;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
  z-index: 1;
}

.progress-ring-background {
  fill: none;
  stroke: color-mix(in srgb, var(--vp-c-brand-2) 15%, transparent);
  stroke-width: 3;
}

.progress-ring-circle {
  fill: none;
  stroke: var(--vp-c-brand-3);
  stroke-width: 3;
  stroke-dasharray: 264; /* 2 * π * 42 */
  stroke-linecap: round;
  transition: stroke-dashoffset 0.15s ease-out;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
