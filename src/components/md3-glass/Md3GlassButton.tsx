import { Button } from '@ui-sdk/react/button';
import { Children, cloneElement, useMemo, type ComponentProps, type ReactElement, type ReactNode } from 'react';

import type { GlassTempo } from '@/components/liquid-glass/engine';
import { GlassLayer, GlassSwap, type GlassOptics } from '@/components/liquid-glass/glass-layer';

/**
 * 克制的莫奈光学：静态外观只留极薄的高光与阴影，让按钮表面读作平面 MD3E 色块；
 * 悬停微膨胀（swell）、随光标微光、按压缩放与拖拽回弹（pull）仍由官方玻璃完整负责。
 */
export const MD3_QUIET_OPTICS: GlassOptics = {
  light: 0.12,
  rim: 0.2,
  bevel: 0.22,
  fresnel: 0.12,
  inner: 0.05,
  reflection: 0.16,
  caustic: 0.1,
  shadow: 0.08,
  shadowSoftness: 0.7,
  shadowOffset: 0.4,
  cursorLight: true,
};

export type Md3GlassButtonSize = 'sm' | 'md' | 'lg' | 'xl';

/** 行高与图标尺寸严格沿用 liquid-glass 的按钮体系，避免各页各自覆写高度。 */
const sizes: Record<Md3GlassButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
  xl: 'h-16 gap-2.5 px-8 text-lg [&_svg]:size-5',
};

export type Md3GlassButtonProps = {
  children?: ReactNode;
  /** 行高：sm 32px / md 40px / lg 48px / xl 64px。默认 `md`。 */
  size?: Md3GlassButtonSize;
  /** 图标元素（一般是 `<Md3Icon>`），尺寸由 `size` 统一接管。 */
  icon?: ReactNode;
  iconPosition?: 'start' | 'end';
  /** 按住拖拽的液态回弹。默认 `true`。 */
  pull?: boolean;
  /** 把玻璃渲染在唯一子元素（如 `<a>`）上。 */
  asChild?: boolean;
  tempo?: GlassTempo;
  /** 覆盖默认的克制光学。 */
  optics?: GlassOptics;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
} & Omit<ComponentProps<typeof Button>, 'children' | 'className' | 'render' | 'type'> & {
  /** 允许调用方直接写 `data-*`，不必再手写 spread。 */
  [key: `data-${string}`]: string | number | boolean | undefined;
};

/**
 * 文档站的统一玻璃按钮：静态外观是莫奈 MD3E 的平面胶囊，物理层交给官方 liquid-glass。
 *
 * 与 `GlassButton` 的差异只有三处：默认 `tinted` + 克制光学、莫奈主色焦点环、
 * 自动 `no-underline`（`asChild` 渲染 `<a>` 时不留默认下划线）。
 */
export function Md3GlassButton({
  children,
  size = 'md',
  icon,
  iconPosition = 'end',
  pull = true,
  asChild = false,
  tempo,
  optics,
  className = '',
  type = 'button',
  ...rest
}: Md3GlassButtonProps) {
  const resolvedOptics = optics ?? MD3_QUIET_OPTICS;
  // asChild 时圆角由子元素自带的类决定：先合并再判断，避免两条规则打架。
  const child = asChild ? (Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>) : null;
  const own = child ? `${child.props.className ?? ''} ${className}` : className;
  const classes = useMemo(() => {
    const corners = /(^|\s)!?rounded-/.test(own) ? '' : 'rounded-full';
    return `inline-flex shrink-0 cursor-pointer items-center justify-center no-underline ${corners} font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--md-sys-color-surface)] disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${sizes[size]}`;
  }, [own, size]);

  // 玻璃层必须是宿主的第一子元素；文字与图标经 GlassSwap 进出。
  const content = (label: ReactNode) => (
    <>
      <GlassLayer material="tinted" pull={pull} swell={true} optics={resolvedOptics} />
      {icon && iconPosition === 'start' && <GlassSwap>{icon}</GlassSwap>}
      <GlassSwap>{label}</GlassSwap>
      {icon && iconPosition === 'end' && <GlassSwap>{icon}</GlassSwap>}
    </>
  );

  if (child) {
    return cloneElement(
      child,
      {
        ...rest,
        'data-glass-host': '',
        'data-glass-tempo': tempo,
        className: `${classes} ${child.props.className ?? ''} ${className}`,
      } as Record<string, unknown>,
      content(child.props.children),
    );
  }

  return (
    <Button {...rest} data-glass-host="" data-glass-tempo={tempo} type={type} className={`${classes} ${className}`}>
      {content(children)}
    </Button>
  );
}

export default Md3GlassButton;
