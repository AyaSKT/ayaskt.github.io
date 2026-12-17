import type { ClientDirective } from 'astro';
import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';

declare global {
  namespace Astro {
    interface ClientDirectives {
      'client:lab'?: number;
    }
  }
}

// 首屏控件保留服务端 HTML。进入实验室时并行加载模块，让 React 在面板
// 展开后再接管；快速路过就取消，避免玻璃刚开始水合就被下一次换页卸载。
const hydrateLab: ClientDirective = (load, options, island) => {
  const controller = new AbortController();
  const { signal } = controller;
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const ready = load();
    const delay = Number(options.value);
    let leaving = false;
    const start = async () => {
      const hydrate = await ready;
      if (signal.aborted || leaving || !island.isConnected) return;
      controller.abort();
      await hydrate();
    };
    // 直达页面和已经开始交互的控件不用等入场。
    if (!document.documentElement.dataset.motion) {
      void start();
      return;
    }
    // 控件来自独立岛。按出场顺序错开初始化，避免同一帧启动全部玻璃透镜。
    let timer = window.setTimeout(start, delay);
    // 在下一页网络请求发出时就暂停。若切页被撤销，当前页面仍会接管控件。
    document.addEventListener('astro:before-preparation', (event) => {
      leaving = true;
      clearTimeout(timer);
      (event as TransitionBeforePreparationEvent).signal.addEventListener('abort', () => {
        leaving = false;
        timer = window.setTimeout(start, delay);
      }, { once: true, signal });
    }, { signal });
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    island.addEventListener('pointerdown', start, { signal, capture: true });
    island.addEventListener('pointerover', start, { signal });
    island.addEventListener('focusin', start, { signal });
  }, { rootMargin: '300px' });
  for (const child of island.children) observer.observe(child);
  document.addEventListener('astro:before-swap', () => {
    observer.disconnect();
    controller.abort();
  }, { signal, once: true });
};

export default hydrateLab;
