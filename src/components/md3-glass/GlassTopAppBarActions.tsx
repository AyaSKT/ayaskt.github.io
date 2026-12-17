import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { useMonetTheme } from '@/components/md3-glass/useMonetTheme';

const searchTrigger = { 'data-md3-search-trigger': '' };
const studioTrigger = { 'data-md3-studio-trigger': '' };
const themeToggle = { 'data-md3-theme-toggle': '' };
const drawerOpen = { 'data-md3-drawer-open': '' };

/**
 * 文档页的移动端目录按钮。保留既有 `[data-md3-drawer-open]` 代理，
 * 由 docs-content.ts 打开抽屉并同步 aria-expanded。
 */
export function GlassDrawerButton() {
  return (
    <Md3GlassButton
      {...drawerOpen}
      size="md"
      aria-label="打开文档目录"
      aria-controls="md3-doc-drawer"
      aria-expanded={false}
      className="!hidden max-[1079px]:!inline-flex w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
    >
      <Md3Icon name="menu" />
    </Md3GlassButton>
  );
}

/** 顶栏右侧 40px 行高：搜索药丸 + 莫奈调色盘与明暗切换两颗独立按钮（≥960px 由 shell.css 整体隐藏）。 */
export function GlassTopAppBarActions() {
  const { mode } = useMonetTheme();
  const themeLabel = mode === 'dark' ? '切换到浅色' : '切换到深色';

  return (
    <div className="md3-topbar-actions gap-2">
      <Md3GlassButton
        {...searchTrigger}
        size="md"
        aria-label="搜索笔记、公式、标签"
        data-tooltip="搜索文档 ⌘K"
        className="max-[600px]:w-10 max-[600px]:!px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      >
        <Md3Icon name="search" />
        <span className="max-[600px]:hidden">搜索笔记、公式、标签…</span>
        <kbd className="ml-3 rounded-md bg-[var(--md-sys-color-surface-container-highest)] px-1.5 py-0.5 max-[600px]:hidden">
          ⌘K
        </kbd>
      </Md3GlassButton>
      <Md3GlassButton
        {...studioTrigger}
        size="md"
        aria-label="打开莫奈调色盘"
        data-tooltip="莫奈调色盘"
        className="relative w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      >
        <Md3Icon name="palette" />
        <span
          aria-hidden
          className="absolute right-0.5 top-0.5 size-2.5 rounded-full bg-[var(--md3-monet-seed)]"
        />
      </Md3GlassButton>
      <Md3GlassButton
        {...themeToggle}
        size="md"
        aria-label={themeLabel}
        data-tooltip={themeLabel}
        className="relative w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      >
        {mode === 'dark' ? <Md3Icon name="light_mode" /> : <Md3Icon name="dark_mode" />}
      </Md3GlassButton>
    </div>
  );
}

export default GlassTopAppBarActions;
