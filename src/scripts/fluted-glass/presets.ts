import type { CrystalSettings } from './renderer';

export interface GlassPreset extends CrystalSettings {
  stripeWidth: number;
  refraction: number;
  frost: number;
}

export const presets: { name: string; values: GlassPreset }[] = [
  { name: '清透', values: { stripeWidth: 60, refraction: 29, frost: 9, highlights: 39, dispersion: 14, photoFade: 66, glassFade: 78, protection: 96 } },
  { name: '棱光', values: { stripeWidth: 104, refraction: 65, frost: 28, highlights: 72, dispersion: 32, photoFade: 72, glassFade: 68, protection: 93 } },
  { name: '柔雾', values: { stripeWidth: 128, refraction: 46, frost: 77, highlights: 42, dispersion: 8, photoFade: 86, glassFade: 51, protection: 83 } },
  { name: '冰晶', values: { stripeWidth: 78, refraction: 94, frost: 38, highlights: 92, dispersion: 87, photoFade: 80, glassFade: 47, protection: 71 } },
];

export const initial = presets[1].values;
