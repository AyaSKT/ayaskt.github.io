declare module 'vitepress/dist/client/shared.js' {
  export function isActive(currentPath: string, matchPath?: string, asRegex?: boolean): boolean
  export function isExternal(path: string): boolean
  export function treatAsHtml(filename: string): boolean
}
