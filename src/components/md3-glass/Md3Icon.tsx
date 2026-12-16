import { iconPaths, iconTransform, type IconName } from '@/lib/icons';

export type Md3IconProps = {
  name: IconName;
  size?: number | string;
  label?: string;
  className?: string;
};

/**
 * Material Symbols 站点图标，供 React 玻璃控件使用。
 * 与 `src/components/Icon.astro` 完全相同的 viewBox 与 path 变换。
 */
export function Md3Icon({ name, size = 24, label, className }: Md3IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      focusable="false"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <path d={iconPaths[name]} transform={iconTransform(name)} />
    </svg>
  );
}

export default Md3Icon;
