import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';

// 数据属性走 spread：`@ui-sdk` 的 Button 不声明 data-*，逐字直写会撞 props 检查。
const studioTrigger = { 'data-md3-studio-trigger': '' };
const searchTrigger = { 'data-md3-search-trigger': '' };

/**
 * /lab Hero 的行动区：三枚 48px 玻璃 CTA。
 *
 * 根元素沿用 `lab-hero-actions`，换行与等分交给 base.css 的媒体查询处理，
 * 不给 Md3GlassButton 覆写高度，玻璃控件保持 size="lg" 的 48px 命中盒。
 */
export function GlassLabHeroActions() {
  return (
    <div className="lab-hero-actions gap-2.5">
      <Md3GlassButton
        {...studioTrigger}
        size="lg"
        className="bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]"
      >
        <Md3Icon name="palette" />打开莫奈调色盘
      </Md3GlassButton>
      <Md3GlassButton
        {...searchTrigger}
        size="lg"
        className="bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
      >
        <Md3Icon name="search" />全文搜索
      </Md3GlassButton>
      <Md3GlassButton
        asChild
        size="lg"
        className="bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]"
      >
        <a href="#colors">从色板开始<Md3Icon name="arrow_forward" /></a>
      </Md3GlassButton>
    </div>
  );
}

export default GlassLabHeroActions;
