import { isNavItemActive } from '../config/site';
import { applyMd3Theme, getTargetThemeMode, readMd3Theme } from '../lib/theme-engine';
import type { Md3ThemeBridge } from '../lib/theme-bridge';
import {
  CURATED_PALETTES, DEFAULT_THEME, MONET_VARIANTS, THEME_CONTRASTS, THEME_MODES, type ThemePreferences,
} from '../lib/theme-presets';

const systemMode = matchMedia('(prefers-color-scheme: dark)');
const hexPattern = /^#[0-9a-f]{6}$/i;
let customColorTimer = 0;
// Custom seed typed in the picker but not committed to the theme yet.
let pendingPrefs: ThemePreferences | undefined;

function syncControls() {
  const prefs = readMd3Theme();
  const seed = pendingPrefs?.seed ?? prefs.seed;
  for (const button of document.querySelectorAll<HTMLElement>('[data-monet-seed], [data-monet-setting], [data-monet-curated]')) {
    const key = button.dataset.monetSetting as 'variant' | 'mode' | 'contrast' | undefined;
    // 候选方案命中时普通种子按钮一律不亮；从候选方案切回自由选色才算按下。
    const pressed = key
      ? prefs[key] === button.dataset.value
      : button.hasAttribute('data-monet-curated')
        ? prefs.curated === button.dataset.monetCurated
        : !prefs.curated && seed === button.dataset.monetSeed;
    button.setAttribute('aria-pressed', String(pressed));
  }
  const color = document.querySelector<HTMLInputElement>('[data-monet-custom]');
  const hex = document.querySelector('[data-monet-hex]');
  // A seed being picked owns the input and the seed variable until it is committed.
  const editing = pendingPrefs !== undefined || color === document.activeElement;
  if (color && !editing) color.value = prefs.seed;
  if (hex) hex.textContent = seed;
  document.documentElement.style.setProperty('--md3-monet-seed', seed);

  const label = getTargetThemeMode() === 'dark' ? '切换到浅色' : '切换到深色';
  for (const button of document.querySelectorAll<HTMLElement>('[data-md3-theme-toggle]')) {
    button.setAttribute('aria-label', label);
    button.title = label;
  }
}

function syncPage() {
  syncControls();
  for (const link of document.querySelectorAll<HTMLElement>('[data-nav-href]')) {
    const href = link.dataset.navHref;
    if (href && isNavItemActive(href, location.pathname)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function clearPendingSeed() {
  window.clearTimeout(customColorTimer);
  customColorTimer = 0;
  pendingPrefs = undefined;
}

function commitPendingSeed() {
  window.clearTimeout(customColorTimer);
  customColorTimer = 0;
  const seed = pendingPrefs?.seed;
  if (!seed) return;
  void applyMd3Theme({ ...readMd3Theme(), seed, curated: undefined }).finally(() => {
    // A newer keystroke keeps ownership of the pending value.
    if (pendingPrefs?.seed === seed) {
      pendingPrefs = undefined;
      syncControls();
    }
  });
}

function buttonOrigin(button: HTMLElement, event: MouseEvent) {
  if (event.detail) return { x: event.clientX, y: event.clientY };
  const rect = button.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const studio = document.querySelector<HTMLDialogElement>('[data-md3-studio]');
  if (studio?.open && event.target.closest('a') && studio.contains(event.target)) {
    studio.close();
    return;
  }
  const button = event.target.closest<HTMLButtonElement>('button');
  if (!button) {
    if (studio?.open && event.target === studio) {
      const { left, right, top, bottom } = studio.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) studio.close();
    }
    return;
  }
  if (button.hasAttribute('data-md3-studio-trigger')) {
    if (studio && !studio.open) studio.showModal();
    return;
  }

  const prefs = readMd3Theme();
  const { monetSeed, monetCurated, monetSetting, value } = button.dataset;
  if (monetSeed) {
    clearPendingSeed();
    // 手选种子色即退出候选方案，回到自由选色。
    void applyMd3Theme({ ...prefs, seed: monetSeed, curated: undefined });
  } else if (monetCurated) {
    const preset = CURATED_PALETTES.find(({ id }) => id === monetCurated);
    if (preset) {
      clearPendingSeed();
      void applyMd3Theme({
        ...prefs, seed: preset.seed, curated: preset.id,
        ...(preset.id === 'terracotta-tonal' ? { variant: 'tonal-spot' as const } : {}),
      });
    }
  } else if (button.hasAttribute('data-monet-reset')) {
    clearPendingSeed();
    void applyMd3Theme(DEFAULT_THEME);
  } else if (button.hasAttribute('data-md3-theme-toggle')) {
    const mode = getTargetThemeMode() === 'dark' ? 'light' : 'dark';
    void applyMd3Theme({ ...prefs, mode }, buttonOrigin(button, event));
  } else if (monetSetting === 'mode') {
    const mode = THEME_MODES.find(({ id }) => id === value)?.id;
    if (mode && mode !== prefs.mode) void applyMd3Theme({ ...prefs, mode }, buttonOrigin(button, event));
  } else if (monetSetting === 'variant') {
    const variant = MONET_VARIANTS.find(({ id }) => id === value)?.id;
    // 处于候选方案时即使算法同名也要退出，否则点了没反应。
    if (variant && (variant !== prefs.variant || prefs.curated)) {
      void applyMd3Theme({ ...prefs, variant, curated: undefined });
    }
  } else if (monetSetting === 'contrast') {
    const contrast = THEME_CONTRASTS.find(({ id }) => id === value)?.id;
    if (contrast && contrast !== prefs.contrast) void applyMd3Theme({ ...prefs, contrast });
  }
});

document.addEventListener('input', (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.hasAttribute('data-monet-custom')) return;
  window.clearTimeout(customColorTimer);
  customColorTimer = 0;
  if (!hexPattern.test(target.value)) return;
  const seed = target.value.toUpperCase();
  pendingPrefs = { ...readMd3Theme(), seed };
  const hex = document.querySelector('[data-monet-hex]');
  if (hex) hex.textContent = seed;
  customColorTimer = window.setTimeout(commitPendingSeed, 75);
});

document.addEventListener('change', (event: Event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.hasAttribute('data-monet-custom')) return;
  if (!pendingPrefs) return;
  commitPendingSeed();
});

systemMode.addEventListener('change', () => {
  const prefs = readMd3Theme();
  if (prefs.mode === 'system') void applyMd3Theme(prefs);
});
window.addEventListener('md3:theme-change', syncControls);
document.addEventListener('astro:after-swap', syncPage);
document.addEventListener('astro:page-load', syncPage);
syncPage();

// React 岛只经这份桥调用引擎：页面里只有这一份主题状态。
window.md3Theme = {
  apply: applyMd3Theme,
  read: readMd3Theme,
  targetMode: getTargetThemeMode,
} satisfies Md3ThemeBridge;
