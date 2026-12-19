import { useSyncExternalStore } from 'react';
import { Md3GlassButton } from './Md3GlassButton';
import { Md3Icon } from './Md3Icon';

function subscribeMode(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

/** 图标直接跟随根主题，首屏和连续切换都不等待 React 换图或玻璃淡入。 */
export function GlassThemeToggle() {
  const dark = useSyncExternalStore(subscribeMode, () => document.documentElement.dataset.theme === 'dark', () => false);
  const label = dark ? '切换到浅色' : '切换到深色';
  return (
    <Md3GlassButton
      data-md3-theme-toggle=""
      size="md"
      aria-label={label}
      data-tooltip={label}
      className="relative w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
    >
      <Md3Icon name="light_mode" className="hidden dark:block" />
      <Md3Icon name="dark_mode" className="dark:hidden" />
    </Md3GlassButton>
  );
}
