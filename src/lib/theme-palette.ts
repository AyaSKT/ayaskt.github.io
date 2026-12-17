import { MD3_COLOR_ROLES, type ThemePreferences } from './theme-presets';

export function paletteKey({ seed, variant, contrast, curated }: Omit<ThemePreferences, 'mode'>) {
  return `${curated ?? `${seed.toUpperCase()}/${variant}`}/${contrast}`;
}

// 构建端、浏览器按同一个角色表读写，避免重复传输数千个 CSS 属性名。
export function unpackColors(hex: string) {
  return Object.fromEntries(MD3_COLOR_ROLES.map(({ token }, index) => [
    token, '#' + hex.slice(index * 6, index * 6 + 6),
  ]));
}
