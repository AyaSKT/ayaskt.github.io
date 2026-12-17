import {
  argbFromHex, hexFromArgb, Hct, MaterialDynamicColors,
  SchemeExpressive, SchemeTonalSpot, SchemeNeutral, SchemeVibrant,
} from '@material/material-color-utilities';
import { MD3_COLOR_ROLES, THEME_CONTRASTS, type ResolvedMode, type ThemePreferences } from './theme-presets';

type ThemeTokens = Record<`--md-sys-color-${string}`, string>;

const schemes = {
  expressive: SchemeExpressive,
  'tonal-spot': SchemeTonalSpot,
  neutral: SchemeNeutral,
  vibrant: SchemeVibrant,
};

const colors = new MaterialDynamicColors();
const colorTokens = MD3_COLOR_ROLES.map(({ role, token }) => ({ token, color: colors[role]() }));

export function getMd3ColorTokens(
  seed: string, mode: ResolvedMode, variant: ThemePreferences['variant'], contrast: ThemePreferences['contrast'],
): ThemeTokens {
  const Scheme = schemes[variant];
  const level = THEME_CONTRASTS.find(({ id }) => id === contrast)?.level ?? 0;
  const scheme = new Scheme(Hct.fromInt(argbFromHex(seed)), mode === 'dark', level);
  return Object.fromEntries(colorTokens.map(({ token, color }) => [token, hexFromArgb(color.getArgb(scheme))]));
}
