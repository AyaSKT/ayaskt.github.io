import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';

// 数据属性走 spread：`@ui-sdk` 的 Button 不声明 data-*，逐字直写会撞 props 检查。
const searchTrigger = { 'data-md3-search-trigger': '' };

/** 窄屏保留全部三个入口，用搜索图标替代键盘快捷键。 */
export function GlassHomeHeroActions() {
  return (
    <div className="home-actions">
      <Md3GlassButton
        asChild
        size="lg"
        className="bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]"
      >
        <a href="#library">开始阅读 <Md3Icon name="arrow_forward" /></a>
      </Md3GlassButton>
      <Md3GlassButton
        asChild
        size="lg"
        className="bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
      >
        <a href="/lab"><Md3Icon name="science" />设计系统</a>
      </Md3GlassButton>
      <Md3GlassButton
        {...searchTrigger}
        size="lg"
        aria-label="打开全文搜索"
        title="打开全文搜索"
        className="w-12 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      >
        <Md3Icon name="search" className="sm:hidden" />
        <kbd className="max-sm:hidden">⌘K</kbd>
      </Md3GlassButton>
    </div>
  );
}

export default GlassHomeHeroActions;
