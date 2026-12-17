import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { argbFromHex, Contrast, lstarFromArgb } from '@material/material-color-utilities';

import { getCuratedColorTokens } from '../src/lib/theme-curated-tokens';
import { DEFAULT_PALETTE, DEFAULT_THEME, MD3_COLOR_ROLES } from '../src/lib/theme-presets';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const light = getCuratedColorTokens(DEFAULT_PALETTE.id, 'light', 'standard')!;
const dark = getCuratedColorTokens(DEFAULT_PALETTE.id, 'dark', 'standard')!;

function staticColors(selector: string) {
  const block = css.split(selector)[1]?.split('}')[0];
  assert.ok(block, `缺少 ${selector} 的首屏色表`);
  return Object.fromEntries(
    [...block.matchAll(/(--md-sys-color-[a-z-]+):\s*(#[\da-f]{6})/gi)].map(([, name, color]) => [name, color]),
  );
}

test('花间雾蓝为默认主题，首屏、系统深色回退与运行时色表一致', () => {
  assert.equal(DEFAULT_THEME.curated, 'meadow-mist');
  assert.equal(DEFAULT_THEME.seed, '#6F8E9D');
  assert.ok(css.includes(`--md3-monet-seed: ${DEFAULT_THEME.seed};`));
  assert.deepEqual(Object.keys(light).sort(), MD3_COLOR_ROLES.map(({ token }) => token).sort());
  assert.deepEqual(staticColors(':root {'), light);
  assert.deepEqual(staticColors(':root[data-theme="dark"] {'), dark);
  assert.deepEqual(staticColors(':root:not([data-theme]) {'), dark);
});

const tone = (hex: string) => lstarFromArgb(argbFromHex(hex));

test('花间雾蓝在两种模式和三档对比度下覆盖全部角色，文字与容器均清晰', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const contrast of ['standard', 'medium', 'high'] as const) {
      const palette = getCuratedColorTokens('meadow-mist', mode, contrast)!;
      assert.deepEqual(Object.keys(palette).sort(), MD3_COLOR_ROLES.map(({ token }) => token).sort());
      const check = (fg: string, bg: string, minimum = 4.5) => {
        const ratio = Contrast.ratioOfTones(tone(palette[`--md-sys-color-${fg}`]), tone(palette[`--md-sys-color-${bg}`]));
        assert.ok(ratio >= minimum, `${mode}/${contrast} ${fg} / ${bg} = ${ratio.toFixed(2)}`);
      };
      check('on-surface', 'surface', 12);
      for (const role of ['primary', 'secondary', 'tertiary', 'error']) {
        check('on-' + role, role);
        check('on-' + role + '-container', role + '-container');
      }
      for (const bg of ['surface', 'surface-container', 'surface-container-highest']) {
        for (const fg of ['primary', 'secondary', 'tertiary', 'on-surface-variant']) check(fg, bg);
      }
    }
  }
});

test('雾蓝浅色保留白卡，五级表面在浅色逐级压暗、深色逐级提亮', () => {
  assert.equal(light['--md-sys-color-surface-container-lowest'], '#ffffff');
  for (const palette of [light, dark]) {
    const levels = ['-lowest', '-low', '', '-high', '-highest'].map(
      (suffix) => tone(palette[`--md-sys-color-surface-container${suffix}`]),
    );
    for (const [index, level] of levels.slice(1).entries()) {
      const delta = level - levels[index];
      assert.ok(palette === light ? delta >= -3 && delta <= -2 : delta > 0, `第 ${index + 2} 级 ΔL* = ${delta}`);
    }
  }
});

test('默认主题的主色、正文与次要文字在底色和卡面上都有足够对比度', () => {
  for (const palette of [light, dark]) {
    for (const surface of ['background', 'surface', 'surface-container-lowest']) {
      const bg = tone(palette[`--md-sys-color-${surface}`]);
      for (const [role, min] of [['primary', 4.5], ['on-surface', 12], ['on-surface-variant', palette === dark ? 7 : 4.5]] as const) {
        const ratio = Contrast.ratioOfTones(tone(palette[`--md-sys-color-${role}`]), bg);
        assert.ok(ratio >= min, `${role} / ${surface} = ${ratio.toFixed(2)}，应至少为 ${min}`);
      }
    }
  }
});

test('构建期预设覆盖全部明暗、对比度和算法组合，颜色与 Material 逐项一致', async () => {
  const { buildPalettes } = await import('../src/plugins/build-palettes');
  const { paletteKey, unpackColors } = await import('../src/lib/theme-palette');
  const { getMd3ColorTokens } = await import('../src/lib/theme-material');
  const { CURATED_PALETTES, MONET_PRESETS, MONET_VARIANTS, THEME_CONTRASTS } = await import('../src/lib/theme-presets');
  const table = buildPalettes();
  assert.equal(Object.keys(table).length, (CURATED_PALETTES.length + MONET_PRESETS.length * MONET_VARIANTS.length) * THEME_CONTRASTS.length);
  for (const { id: contrast } of THEME_CONTRASTS) {
    for (const mode of ['light', 'dark'] as const) {
      const index = mode === 'dark' ? 1 : 0;
      for (const { seed, id: curated } of CURATED_PALETTES) {
        const key = paletteKey({ seed, curated, contrast, variant: 'tonal-spot' });
        const actual = unpackColors(table[key][index]);
        assert.deepEqual(actual, getCuratedColorTokens(curated, mode, contrast) ?? getMd3ColorTokens(seed, mode, 'tonal-spot', contrast));
      }
      for (const { seed } of MONET_PRESETS) {
        for (const { id: variant } of MONET_VARIANTS) {
          const key = paletteKey({ seed, variant, contrast });
          assert.deepEqual(unpackColors(table[key][index]), getMd3ColorTokens(seed, mode, variant, contrast));
        }
      }
    }
  }
});
