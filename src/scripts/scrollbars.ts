// showModal 锁滚动之前量一次。WebKit 自定义滚动条在 overflow:hidden
// 时不保留 stable 槽位，系统浮动滚动条和短页面则应补 0px。
document.addEventListener('beforetoggle', (event) => {
  if (!(event.target instanceof HTMLDialogElement) || event.target.open || document.querySelector('dialog[open]')) return;
  const gutter = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
  document.body.style.setProperty('--md3-scrollbar-gap', `${gutter}px`);
}, true);

// 元素的 scroll 不冒泡。在捕获阶段只标记实际滚动的容器，嵌套面板各自计时。
const hideTimers = new WeakMap<Element, number>();

document.addEventListener('scroll', (event) => {
  const target = event.target === document ? document.documentElement : event.target;
  if (!(target instanceof Element)) return;

  const previous = hideTimers.get(target);
  if (previous === undefined) target.setAttribute('data-md3-scrolling', '');
  else window.clearTimeout(previous);

  hideTimers.set(target, window.setTimeout(() => {
    target.removeAttribute('data-md3-scrolling');
    hideTimers.delete(target);
  }, 750));
}, { capture: true, passive: true });
