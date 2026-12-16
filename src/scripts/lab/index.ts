import { mountColorInspector } from './colors';
import { mountSpringRace } from './race';
import { mountShapePlayground } from './shapes';
import type { LabMount } from './types';

const stations: readonly (readonly [string, LabMount])[] = [
  ['colors', mountColorInspector],
  ['shapes', mountShapePlayground],
  ['race', mountSpringRace],
];

let controller: AbortController | undefined;
let mountedPage: HTMLElement | null = null;

function unmountLab() {
  controller?.abort();
  controller = undefined;
  mountedPage = null;
}

function mountLab() {
  const page = document.querySelector<HTMLElement>('[data-lab-page]');
  if (!page) {
    unmountLab();
    return;
  }
  if (page === mountedPage) return;

  unmountLab();
  mountedPage = page;
  const abort = new AbortController();
  controller = abort;

  for (const [key, mount] of stations) {
    for (const root of page.querySelectorAll<HTMLElement>(`[data-lab-mount="${key}"]`)) {
      try {
        mount(root, abort.signal);
      } catch (error) {
        console.error(`[lab] ${key} 挂载失败`, error);
      }
    }
  }
}

document.addEventListener('astro:before-swap', unmountLab);
document.addEventListener('astro:page-load', mountLab);

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountLab, { once: true });
else mountLab();
