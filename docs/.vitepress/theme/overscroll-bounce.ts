/**
 * 根滚动容器的弹性回弹，由主题接管。
 *
 * 浏览器原生回弹由合成器完成：Chrome 回弹期间 scrollY 钳在边界、不派发 scroll，
 * getBoundingClientRect 与 visualViewport 也都不变。液态玻璃按 DOM 取样背景，
 * 于是折射停在回弹前的画面。这里关掉原生回弹（overscroll-behavior-y: none），
 * 把位移写进内容层的 `translate`，DOM 能读到，玻璃才能跟上。
 *
 * 位移在玻璃引擎每帧测量之前写入（engine.drive），并在 body 上派发一次不冒泡的
 * scroll：玻璃层把“包含自己的容器滚动了”视为背景已变，当帧重新取样。window 上
 * 非捕获的 scroll 监听（大纲高亮、doc-orbit、时间线）收不到这个事件。
 */
import './style/overscroll-bounce.css'
import { readMotionDuration, readMotionEasing } from './motion-tokens'

type Driver = (step: (dt: number) => boolean) => () => void

const ATTR = 'data-aya-overscroll'
const TARGET_SELECTOR = '.VPContent > :not(.VPDoc), .VPDoc .content-container > :not(.back-top-container), .VPFooter'
/** 拉伸上限占视口高度的比例：与 macOS 原生回弹的最大露出量相近。 */
const LIMIT_RATIO = 0.14
const RESISTANCE = 0.55
const BLOCKING = '.VPLocalSearchBox, .VPNavScreen, [role="dialog"], [aria-modal="true"]'

let offset = 0
let pull = 0
let held = false
/** 1：顶端向下拉；-1：底端向上推；0：没有回弹。 */
let edge = 0
let activeAttr = ''
let targets: HTMLElement[] = []
let releaseFrom = 0
let releaseElapsed = 0
let releaseMs = 0
let ease: (t: number) => number = (t) => t
let idleTimer = 0
let touchY: number | null = null
let driving = false
let stopDrive: (() => void) | null = null
let driver: Driver | null | undefined
let reduced: MediaQueryList

function rubberBand(value: number, limit: number) {
  return Math.sign(value) * limit * (1 - 1 / ((Math.abs(value) * RESISTANCE) / limit + 1))
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t
  const slope = (a: number, b: number, t: number) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a
  return (x: number) => {
    if (x <= 0 || x >= 1) return Math.min(1, Math.max(0, x))
    let t = x
    for (let i = 0; i < 8; i++) {
      const d = slope(x1, x2, t)
      if (Math.abs(d) < 1e-6) break
      t -= (at(x1, x2, t) - x) / d
    }
    return at(y1, y2, Math.min(1, Math.max(0, t)))
  }
}

function parseEasing(raw: string) {
  const m = raw.match(/cubic-bezier\(([^)]+)\)/)
  const p = m?.[1].split(',').map(Number)
  if (p?.length === 4 && p.every(Number.isFinite)) return cubicBezier(p[0], p[1], p[2], p[3])
  return cubicBezier(0.16, 1, 0.3, 1)
}

function limit() {
  return window.innerHeight * LIMIT_RATIO
}

function maxScroll() {
  const root = document.scrollingElement ?? document.documentElement
  return Math.max(0, root.scrollHeight - root.clientHeight)
}

function apply(value: number) {
  const body = document.body
  if (Math.abs(value) < 0.25) value = 0
  if (value === offset) return
  offset = value
  if (value === 0) {
    if (activeAttr) {
      activeAttr = ''
      body.removeAttribute(ATTR)
    }
    for (const el of targets) el.style.translate = ''
    targets = []
  } else {
    const nextAttr = value > 0 ? 'top' : 'bottom'
    if (nextAttr !== activeAttr) {
      activeAttr = nextAttr
      body.setAttribute(ATTR, nextAttr)
    }
    if (!targets.length) {
      targets = Array.from(document.querySelectorAll<HTMLElement>(TARGET_SELECTOR))
    }
    const translate = `0 ${value.toFixed(2)}px`
    for (const el of targets) el.style.translate = translate
  }
  body.dispatchEvent(new Event('scroll'))
}

function step(dt: number) {
  if (held) {
    apply(rubberBand(pull, limit()))
    return true
  }
  if (offset === 0) {
    edge = 0
    return false
  }
  releaseElapsed += dt * 1000
  const t = releaseMs > 0 ? Math.min(1, releaseElapsed / releaseMs) : 1
  apply(releaseFrom * (1 - ease(t)))
  if (t >= 1) apply(0)
  if (offset === 0) edge = 0
  return offset !== 0
}

async function ensureDriver() {
  if (driver !== undefined) return driver
  try {
    const { getGlassEngine } = await import('./components/liquid-glass/engine')
    driver = getGlassEngine()?.drive ?? null
  } catch {
    driver = null
  }
  return driver
}

function rafDrive(fn: (dt: number) => boolean) {
  let last = 0
  let id = 0
  const tick = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    id = fn(dt) ? requestAnimationFrame(tick) : 0
  }
  id = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(id)
}

function run() {
  if (driving) return
  driving = true
  const go = (drive: Driver | null) => {
    const wrapped = (dt: number) => {
      const more = step(dt)
      if (!more) {
        driving = false
        stopDrive = null
      }
      return more
    }
    stopDrive = (drive ?? rafDrive)(wrapped)
  }
  if (driver !== undefined) go(driver)
  else void ensureDriver().then(go)
}

/** 开始或继续一次拉伸；`dy` 为本次输入的滚动量（向下为正）。 */
function stretch(dy: number) {
  if (!held) {
    held = true
    pull = offset === 0 ? 0 : pullFor(offset)
  }
  pull -= dy
  if (pull * edge <= 0) {
    pull = 0
    held = false
    edge = 0
    apply(0)
    return
  }
  run()
}

/** rubberBand 的反函数：从当前位移接回拉伸量，回弹途中再次拉动不跳变。 */
function pullFor(value: number) {
  const l = limit()
  const r = Math.min(Math.abs(value) / l, 0.999)
  return (Math.sign(value) * (l * (1 / (1 - r) - 1))) / RESISTANCE
}

function release() {
  if (!held) return
  held = false
  releaseFrom = offset
  releaseElapsed = 0
  releaseMs = readMotionDuration('--dur-overscroll-return', 520)
  ease = parseEasing(readMotionEasing('--ease-overscroll-return', 'cubic-bezier(0.16, 1, 0.3, 1)'))
  run()
}

function blocked(target: EventTarget | null) {
  if (reduced.matches) return true
  const el = target instanceof Element ? target : null
  if (el?.closest(BLOCKING)) return true
  const style = getComputedStyle(document.body)
  return style.overflowY === 'hidden' || getComputedStyle(document.documentElement).overflowY === 'hidden'
}

/** 事件起点到根之间，还有能朝 dy 方向继续滚的容器：交给它，不算根回弹。 */
function innerScrolls(target: EventTarget | null, dy: number) {
  for (let el = target instanceof Element ? target : null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue
    const oy = getComputedStyle(el).overflowY
    if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') continue
    if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true
  }
  return false
}

/** 1：在顶端且向上滚；-1：在底端且向下滚；0：不在边界上。 */
function edgeFor(dy: number) {
  const y = window.scrollY
  if (dy < 0 && y <= 0) return 1
  if (dy > 0 && y >= maxScroll() - 1) return -1
  return 0
}

function begin(dy: number, target: EventTarget | null) {
  if (offset !== 0) return true
  if (!dy || blocked(target) || innerScrolls(target, dy)) return false
  edge = edgeFor(dy)
  return edge !== 0
}

function onWheel(e: WheelEvent) {
  if (e.ctrlKey || e.deltaMode !== 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
  const dy = e.deltaY
  if (!begin(dy, e.target)) return
  clearTimeout(idleTimer)
  // 滚轮监听是 passive 的，反向滚动时页面已经在滚：位移直接回弹，不再跟随。
  if (dy * edge > 0) return release()
  stretch(dy)
  idleTimer = window.setTimeout(release, 140)
}

function onTouchStart(e: TouchEvent) {
  touchY = e.touches.length === 1 ? e.touches[0].clientY : null
}

function onTouchMove(e: TouchEvent) {
  if (touchY === null || e.touches.length !== 1) return
  const y = e.touches[0].clientY
  const dy = touchY - y
  touchY = y
  if (begin(dy, e.target)) stretch(dy)
}

function onTouchEnd() {
  touchY = null
  release()
}

export function setupOverscrollBounce() {
  if (typeof window === 'undefined') return
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  document.documentElement.classList.add('aya-overscroll-bounce')
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
  window.addEventListener('touchend', onTouchEnd, { passive: true })
  window.addEventListener('touchcancel', onTouchEnd, { passive: true })
  // 视口尺寸变化（移动端地址栏收起、旋转）会改变边界与上限：直接收回位移。
  window.visualViewport?.addEventListener('resize', settle, { passive: true })
  window.addEventListener('pagehide', settle)
}

function settle() {
  if (offset === 0 && !held) return
  held = false
  clearTimeout(idleTimer)
  stopDrive?.()
  stopDrive = null
  driving = false
  edge = 0
  apply(0)
}
