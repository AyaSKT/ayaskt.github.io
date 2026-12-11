<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { showSiteToast } from '../react/toast-bus'

function findMathContainer(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('mjx-container[jax="SVG"]') : null
}

function getLatex(container: HTMLElement) {
  const mathNode = container.querySelector('[data-mml-node="math"][data-latex]')
  return mathNode?.getAttribute('data-latex')?.trim() ?? ''
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }

  const input = document.createElement('textarea')
  input.value = text
  input.setAttribute('readonly', '')
  input.style.position = 'fixed'
  input.style.left = '-9999px'
  document.body.appendChild(input)
  try {
    input.select()
    if (!document.execCommand('copy')) throw new Error('Copy failed')
  } finally {
    input.remove()
  }
}

function showCopyHint(event: PointerEvent) {
  const container = findMathContainer(event.target)
  if (container && !container.hasAttribute('title') && getLatex(container)) {
    container.title = '点击复制 LaTeX'
  }
}

async function handleClick(event: MouseEvent) {
  const container = findMathContainer(event.target)
  if (!container) return

  const latex = getLatex(container)
  if (!latex) return

  try {
    await copyText(latex)
    showSiteToast('已复制 LaTeX', { type: 'success', duration: 1500 })
  } catch {
    showSiteToast('复制失败', { type: 'error', duration: 1800 })
  }
}

onMounted(() => {
  document.addEventListener('pointerover', showCopyHint)
  document.addEventListener('click', handleClick)
})

onUnmounted(() => {
  document.removeEventListener('pointerover', showCopyHint)
  document.removeEventListener('click', handleClick)
})
</script>

<template>
  <div style="display: none" aria-hidden="true" />
</template>

<style>
@media (hover: hover) {
  mjx-container[jax="SVG"][title="点击复制 LaTeX"]:hover {
    border-radius: 4px;
    background-color: color-mix(in srgb, var(--vp-c-brand-1) 14%, transparent);
    cursor: copy;
  }
}
</style>
