'use strict';

// 行号和预览高度共用同一组递增坐标。两个方向用相同的分段插值，
// 避免一张图片或一组公式改变后面整篇笔记的滚动比例。
function createScrollBinding(content, button, send) {
  const bar = document.getElementById('bar');
  let linked = false;
  let active = false;
  let lineCount = 0;
  let anchors;
  let frame;
  let lastY = 0;
  let lastLine;

  function measure() {
    const points = [{ line: 1, y: 0 }];
    const offset = window.scrollY - bar.offsetHeight - 6;
    for (const node of content.querySelectorAll('[data-source-line]')) {
      const line = Number(node.dataset.sourceLine);
      if (line <= points.at(-1).line || line > lineCount || !Number.isFinite(line)) continue;
      // Chromium 中已折叠的 details 的子元素也可能报告非空矩形。
      if (node.parentElement.closest('details:not([open])') ||
          node.closest('[hidden],md3-mindmap[data-fullscreen="true"]') || !node.getClientRects().length) continue;
      const y = node.getBoundingClientRect().top + offset;
      if (y > points.at(-1).y) points.push({ line, y });
    }
    const end = content.getBoundingClientRect().bottom + offset;
    if (lineCount > points.at(-1).line && end > points.at(-1).y) points.push({ line: lineCount, y: end });
    return points;
  }

  function interpolate(from, to, value) {
    const points = anchors ??= measure();
    let lo = 0;
    let hi = points.length - 1;
    if (value <= points[lo][from]) return points[lo][to];
    if (value >= points[hi][from]) return points[hi][to];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid][from] <= value) lo = mid;
      else hi = mid;
    }
    const a = points[lo];
    const b = points[hi];
    return a[to] + (b[to] - a[to]) * ((value - a[from]) / (b[from] - a[from]));
  }

  function moveTo(y) {
    cancelAnimationFrame(frame);
    window.scrollTo(0, y);
    // 浏览器可能取整或在页尾截断，实际落点才是应忽略的回传事件。
    lastY = window.scrollY;
  }

  function follow(line) {
    if (!linked || !active || !Number.isFinite(line)) return;
    lastLine = line;
    moveTo(interpolate('line', 'y', line));
  }

  function setLinked(value) {
    cancelAnimationFrame(frame);
    linked = value;
    lastLine = undefined;
    lastY = window.scrollY;
    button.setAttribute('aria-pressed', String(linked));
    button.querySelector('span').textContent = linked ? '滚动已绑定' : '滚动已解绑';
    button.title = linked ? '点击解绑，左右独立滚动' : '点击绑定，先对齐到左侧编辑器的当前位置';
  }
  button.onclick = () => send('toggleScroll');

  window.addEventListener('scroll', () => {
    if (!linked || !active) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (Math.abs(window.scrollY - lastY) < 0.5) return;
      lastY = window.scrollY;
      const line = interpolate('y', 'line', lastY);
      if (line === lastLine) return;
      lastLine = line;
      send('reveal', { line });
    });
  }, { passive: true });

  // 只在发生重排时重新测量。展开答案、切换代码组、图表或图片加载都可能改变高度。
  function invalidate() { anchors = undefined; }
  const observer = new ResizeObserver(invalidate);
  observer.observe(content);
  observer.observe(bar);
  window.addEventListener('resize', invalidate);
  content.addEventListener('toggle', invalidate, true);
  content.addEventListener('load', invalidate, true);

  return {
    invalidate, follow,
    binding(msg) {
      setLinked(msg.linked);
      follow(msg.line);
    },
    render(msg, previousY) {
      button.hidden = msg.mode !== 'preview';
      active = !button.hidden && !msg.error;
      lineCount = msg.lineCount;
      invalidate();
      setLinked(msg.linked);
      if (linked && active) follow(msg.line);
      else moveTo(previousY);
    },
  };
}
