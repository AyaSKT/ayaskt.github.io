import { navigate } from 'astro:transitions/client';

import { getThemeBridge } from '@/lib/theme-bridge';

/**
 * 与站点既有脚本共用的桥接层：只调用已有的 dialog / theme-engine，
 * 不重复注册监听器，也不改 localStorage 的存储格式。
 */

export type ThemeOrigin = { x: number; y: number };

export function openSearchModal(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-md3-search]');
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
  const input = dialog.querySelector<HTMLInputElement>('[data-md3-search-input]');
  requestAnimationFrame(() => input?.focus());
}

export function closeSearchModal(): void {
  document.querySelector<HTMLDialogElement>('[data-md3-search][open]')?.close();
}

export function openThemeStudio(): void {
  const studio = document.querySelector<HTMLDialogElement>('[data-md3-studio]');
  if (studio && !studio.open) studio.showModal();
}

export function closeThemeStudio(): void {
  document.querySelector<HTMLDialogElement>('[data-md3-studio][open]')?.close();
}

/** 与 `theme-studio.ts` 的 `[data-md3-theme-toggle]` 走同一套引擎，不产生双绑。 */
export function toggleThemeMode(origin?: ThemeOrigin): void {
  const bridge = getThemeBridge();
  if (!bridge) return;
  const mode = bridge.targetMode() === 'dark' ? 'light' : 'dark';
  void bridge.apply({ ...bridge.read(), mode }, origin);
}

export function openDocDrawer(): void {
  const drawer = document.querySelector<HTMLDialogElement>('[data-md3-drawer]');
  if (!drawer || drawer.open) return;
  drawer.showModal();
  const trigger = document.querySelector<HTMLElement>('[data-md3-drawer-open]');
  trigger?.setAttribute('aria-expanded', 'true');
  drawer.addEventListener('close', () => trigger?.setAttribute('aria-expanded', 'false'), { once: true });
}

export function closeDocDrawer(): void {
  document.querySelector<HTMLDialogElement>('[data-md3-drawer][open]')?.close();
}

/** 站内跳转走 ClientRouter；路由不可用时退回普通导航。 */
export function navigateTo(href: string): void {
  if (!href) return;
  void Promise.resolve(navigate(href)).catch(() => window.location.assign(href));
}
