<script setup lang="ts">
import confetti from 'canvas-confetti'
import { inBrowser } from 'vitepress'

if (inBrowser && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  /* 纸屑 */
  confetti({
    particleCount: 100,
    spread: 170,
    origin: { y: 0.6 },
    disableForReducedMotion: true,
  })
}
</script>