import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';

/**
 * 搜索弹窗的关闭键：关窗仍由 `form[method=dialog]` 负责，玻璃只接外观。
 * 胶囊取莫奈 surface-container-high，与搜索框所在的面板同层同调。
 */
export function GlassSearchClose() {
  return (
    <Md3GlassButton
      type="submit"
      size="md"
      className="w-10 !px-0 bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface-variant)]"
      aria-label="关闭搜索"
    >
      <Md3Icon name="close" />
    </Md3GlassButton>
  );
}

export default GlassSearchClose;
