// 页面跳转和明暗渐变共用浏览器的 View Transition，同一时刻只保留一个旧画面。
let fade: { view: ViewTransition; pending?: () => void } | undefined;

export function isThemeFading() {
  return !!fade;
}

function clearFade(view: ViewTransition) {
  if (fade?.view !== view) return;
  fade = undefined;
  document.documentElement.removeAttribute('data-md3-theme-fade');
}

export function finishThemeFade() {
  if (!fade) return false;
  const { view, pending } = fade;
  view.skipTransition();
  clearFade(view);
  // 快照捕获之前就换页或反切时，立即提交已选主题，迟到的回调不再写入。
  pending?.();
  return true;
}

export function fadeTheme(apply: () => void) {
  const root = document.documentElement;
  if (!document.startViewTransition || document.hidden || root.hasAttribute('data-astro-transition')
    || root.hasAttribute('data-sweep') || matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches) {
    return apply();
  }

  const view = document.startViewTransition(() => {
    if (fade?.view !== view) return;
    fade.pending = undefined;
    // 只在旧画面捕获完成后取消根快照，新页面继续响应点击和滚动。
    root.setAttribute('data-md3-theme-fade', '');
    apply();
  });
  fade = { view, pending: apply };
  void view.ready.catch(() => {}); // skipTransition 会拒绝 ready。
  void view.finished.then(() => clearFade(view), () => clearFade(view));
  return view.updateCallbackDone;
}
