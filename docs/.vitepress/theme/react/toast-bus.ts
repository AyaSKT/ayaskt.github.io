export interface SiteToastOptions {
  type?: 'default' | 'success' | 'info' | 'warning' | 'error'
  description?: string
  duration?: number
  id?: string
}

type ToastRequest = [message: string, options: SiteToastOptions]
type ToastHandler = (...request: ToastRequest) => void

const pending: ToastRequest[] = []
const wakeListeners = new Set<() => void>()
let handler: ToastHandler | undefined

export function showSiteToast(message: string, options: SiteToastOptions = {}) {
  if (typeof window === 'undefined') return

  if (handler) {
    handler(message, options)
    return
  }

  pending.push([message, { ...options }])
  for (const notify of [...wakeListeners]) notify()
}

/** 订阅首次 toast 触发信号，用于按需懒加载 SiteToasterIsland。 */
export function onFirstSiteToast(listener: () => void) {
  if (handler || pending.length > 0) {
    listener()
    return () => {}
  }
  wakeListeners.add(listener)
  return () => {
    wakeListeners.delete(listener)
  }
}

export function bindSiteToaster(nextHandler: ToastHandler) {
  handler = nextHandler
  wakeListeners.clear()
  for (const request of pending.splice(0)) nextHandler(...request)

  return () => {
    if (handler === nextHandler) handler = undefined
  }
}
