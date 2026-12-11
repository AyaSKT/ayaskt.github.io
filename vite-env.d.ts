/// <reference types="vite/client" />

declare module '*.svg?raw' {
  const content: string
  export default content
}

declare module 'vitepress/dist/client/shared.js' {
  export function isActive(currentPath: string, matchPath?: string, asRegex?: boolean): boolean
  export function isExternal(path: string): boolean
  export function treatAsHtml(path: string): boolean
}

declare module 'node:fs' {
  const fs: any
  export default fs
}

declare module 'node:path' {
  const path: any
  export default path
}



declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
