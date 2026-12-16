import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';

// 数据属性走 spread：`@ui-sdk` 的 Button 不声明 data-*，逐字直写会撞 props 检查。
const searchTrigger = { 'data-md3-search-trigger': '' };

/**
 * 首页 Hero 的行动区：两个玻璃 CTA + 既有的 ⌘K 搜索入口。
 * 根元素保留 `home-actions`，沿用 home.css 的排布与 ≤639px 的同排断点。
 */
export function GlassHomeHeroActions() {
  return (
    <div className="home-actions gap-3">
      <Md3GlassButton
        asChild
        size="lg"
        className="bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] max-[639px]:flex-1 max-[639px]:!px-2 max-[639px]:text-[12px]"
      >
        <a href="#library">开始阅读笔记 <Md3Icon name="arrow_forward" /></a>
      </Md3GlassButton>
      <Md3GlassButton
        asChild
        size="lg"
        className="bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] max-[639px]:flex-1 max-[639px]:!px-2 max-[639px]:text-[12px]"
      >
        <a href="/lab"><Md3Icon name="science" />探索 M3 实验室</a>
      </Md3GlassButton>
      <Md3GlassButton
        {...searchTrigger}
        size="lg"
        aria-label="打开全文搜索"
        title="打开全文搜索"
        className="w-12 !px-0 max-[639px]:hidden bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      >
        <kbd>⌘K</kbd>
      </Md3GlassButton>
    </div>
  );
}

export default GlassHomeHeroActions;
