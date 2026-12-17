import { getCuratedColorTokens } from '../lib/theme-curated-tokens';
import { getMd3ColorTokens } from '../lib/theme-material';
import { paletteKey } from '../lib/theme-palette';
import {
  CURATED_PALETTES, MD3_COLOR_ROLES, MONET_PRESETS, MONET_VARIANTS, THEME_CONTRASTS, type ThemePreferences,
} from '../lib/theme-presets';

export function buildPalettes() {
  const table: Record<string, string[]> = {};
  const add = (prefs: Omit<ThemePreferences, 'mode'>) => {
    const { seed, variant, contrast, curated } = prefs;
    table[paletteKey(prefs)] = (['light', 'dark'] as const).map(mode => {
      const colors = (curated && getCuratedColorTokens(curated, mode, contrast))
        ?? getMd3ColorTokens(seed, mode, variant, contrast);
      return MD3_COLOR_ROLES.map(({ token }) => colors[token].slice(1)).join('');
    });
  };
  for (const { id: contrast } of THEME_CONTRASTS) {
    for (const { seed, id } of CURATED_PALETTES) add({ seed, curated: id, contrast, variant: 'tonal-spot' });
    for (const { seed } of MONET_PRESETS) {
      for (const { id: variant } of MONET_VARIANTS) add({ seed, variant, contrast });
    }
  }
  return table;
}
