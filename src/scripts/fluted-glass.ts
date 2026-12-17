import { FlutedGlassError, instances } from './fluted-glass/renderer';
import { initial, presets, type GlassPreset } from './fluted-glass/presets';

const byId = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T;
const main = byId<HTMLElement>('studio');
const scene = byId<HTMLElement>('scene');
const viewport = byId<HTMLElement>('viewport');
const art = byId<HTMLElement>('art');
const root = art.querySelector<HTMLElement>('[data-fluted-glass]')!;
const source = root.querySelector('img')!;
const renderer = () => instances.get(root);
const file = byId<HTMLInputElement>('file');
const message = byId<HTMLElement>('message');
const compare = byId('compare');
const soften = byId<HTMLInputElement>('soften');
const download = byId('download');
const alpha = byId<HTMLInputElement>('alpha');
const ranges = Array.from(main.querySelectorAll<HTMLInputElement>('input[type=range]'));
const swatches = main.querySelectorAll<HTMLButtonElement>('[data-bg]');
const thumbnails = main.querySelectorAll<HTMLButtonElement>('[data-preset]');
let objectUrl = '';
let requestId = 0;
let timer = 0;

function notify(text: string, persist = false) {
  clearTimeout(timer);
  message.textContent = text;
  if (!persist) timer = window.setTimeout(() => { message.textContent = ''; }, 3000);
}

function ready() {
  const fallback = root.dataset.flutedGlass === 'fallback';
  download.disabled = root.dataset.flutedGlass !== 'ready' || root.hasAttribute('aria-busy');
  if (fallback) {
    notify('无法启动玻璃效果，请在支持 WebGL 2 的浏览器中打开。', true);
    main.querySelectorAll<HTMLInputElement | HTMLButtonElement>('aside input, aside button, #compare')
      .forEach(control => { control.disabled = true; });
  }
  if (source.naturalWidth) byId('resolution').textContent = source.naturalWidth + ' × ' + source.naturalHeight + ' px';
}
new MutationObserver(ready).observe(root, { attributes: true, attributeFilter: ['data-fluted-glass', 'aria-busy'] });
source.addEventListener('load', ready);
ready();

function showOriginal(visible: boolean) {
  renderer()?.setOriginal(visible);
  compare.setAttribute('aria-pressed', String(visible));
  compare.querySelector('span')!.textContent = visible ? '返回效果' : '查看原图';
}
compare.onclick = () => showOriginal(compare.getAttribute('aria-pressed') !== 'true');

const defaults = { ...initial, soften: false };
type Options = typeof defaults;
const history: Options[] = [defaults];
let position = 0;
let current: Options = defaults;

function adjust(next: Options) {
  const updateFrost = current.frost !== next.frost;
  current = next;
  for (const input of ranges) {
    const id = input.id as keyof GlassPreset;
    const field = main.querySelector<HTMLInputElement>('[data-value="' + id + '"]')!;
    input.value = String(next[id]);
    field.value = input.value;
    input.setAttribute('aria-valuetext', input.value + (id === 'stripeWidth' ? ' px' : '%'));
    const fraction = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min));
    input.style.setProperty('--fill', fraction * 100 + '%');
  }
  soften.checked = next.soften;
  thumbnails.forEach((button, index) => {
    const preset = presets[index].values;
    const keys = Object.keys(preset) as (keyof GlassPreset)[];
    button.setAttribute('aria-pressed', String(keys.every(key => next[key] === preset[key])));
  });
  showOriginal(false);
  const { frost, ...rest } = next;
  renderer()?.setOptions(updateFrost ? next : rest);
}

function record() {
  if (JSON.stringify(history[position]) === JSON.stringify(current)) return;
  history.splice(position + 1);
  history.push(current);
  if (history.length > 80) history.shift();
  position = history.length - 1;
  buttons();
}

function buttons() {
  byId('undo').disabled = position === 0;
  byId('redo').disabled = position === history.length - 1;
}

function step(delta: number) {
  if (!history[position + delta]) return;
  position += delta;
  adjust(history[position]);
  buttons();
}

byId('undo').onclick = () => step(-1);
byId('redo').onclick = () => step(1);
for (const input of ranges) {
  const field = main.querySelector<HTMLInputElement>('[data-value="' + input.id + '"]')!;
  input.oninput = () => adjust({ ...current, [input.id]: input.valueAsNumber });
  input.onchange = record;
  field.onfocus = () => field.select();
  field.onkeydown = e => { if (e.key === 'Enter') field.blur(); };
  field.onchange = () => {
    if (field.value !== '') input.value = field.value;
    adjust({ ...current, [input.id]: input.valueAsNumber });
    record();
  };
}
soften.onchange = () => { adjust({ ...current, soften: soften.checked }); record(); };
byId('reset').onclick = () => { adjust(defaults); record(); zoomTo(1); };
byId('copy').onclick = async () => {
  const fields = Object.entries(current).map(([key, value]) => key + '={' + value + '}');
  const props = ['finish="crystal"', 'sourcePixels', 'focusX={0.5}', ...fields].join(' ');
  try {
    await navigator.clipboard.writeText(props);
    notify('已复制 FlutedGlass 组件参数');
  } catch {
    window.prompt('复制以下参数到 FlutedGlass 组件', props);
  }
};
thumbnails.forEach((button, i) => {
  button.onclick = () => { adjust({ ...current, ...presets[i].values }); record(); };
});
adjust(defaults);

const menus = main.querySelectorAll<HTMLButtonElement>('[data-menu]');
function openMenu(name?: string) {
  menus.forEach(button => {
    const active = button.dataset.menu === name;
    button.setAttribute('aria-expanded', String(active));
    byId(button.dataset.menu!).hidden = !active;
  });
}
menus.forEach(button => {
  button.onclick = () => openMenu(button.getAttribute('aria-expanded') === 'true' ? undefined : button.dataset.menu);
});
document.addEventListener('pointerdown', e => {
  if (!(e.target as Element).closest('.menu')) openMenu();
});

swatches.forEach(button => {
  button.onclick = () => {
    const background = button.dataset.bg!;
    swatches.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
    scene.style.backgroundColor = background;
    scene.classList.toggle('checker', background === 'transparent');
    alpha.disabled = background === 'transparent';
    if (alpha.disabled) alpha.checked = true;
  };
});

async function decode(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function loadPhoto(selected?: File | string, mask?: string) {
  if (!selected) return;
  openMenu();
  const id = ++requestId;
  const local = typeof selected !== 'string';
  const url = local ? URL.createObjectURL(selected) : selected;
  try {
    const [image, contour] = await Promise.all([decode(url), mask ? decode(mask) : undefined]);
    if (id !== requestId) return;
    const engine = renderer();
    if (!engine) { notify('玻璃效果尚未就绪，请稍后再试。'); return; }
    engine.setImage(image, { originX: .5, originY: .5, contour });
    source.src = url;
    art.style.setProperty('--ratio', String(image.naturalWidth / image.naturalHeight));
    root.setAttribute('aria-label', local ? selected.name : '长虹玻璃图片预览');
    source.alt = root.getAttribute('aria-label')!;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = local ? url : '';
    showOriginal(false);
    zoomTo(1);
    notify('');
  } catch (error) {
    if (id !== requestId) return;
    notify(error instanceof FlutedGlassError && error.code === 'IMAGE_TOO_LARGE'
      ? '图片超出显卡支持的尺寸，请选择较小的图片。' : '无法读取这张图片，请选择 JPG、PNG 或 WebP 格式的图片。');
  } finally {
    if (local && url !== objectUrl) URL.revokeObjectURL(url);
  }
}
main.querySelectorAll<HTMLButtonElement>('[data-photo]').forEach(button => {
  button.onclick = () => void loadPhoto(button.dataset.photo, button.dataset.contour);
});
file.onchange = () => { void loadPhoto(file.files?.[0]); file.value = ''; };
main.ondragover = event => { event.preventDefault(); main.classList.add('dragging'); };
main.ondragleave = event => {
  if (!main.contains(event.relatedTarget as Node | null)) main.classList.remove('dragging');
};
main.ondrop = event => {
  event.preventDefault();
  main.classList.remove('dragging');
  void loadPhoto(event.dataTransfer?.files[0]);
};

download.onclick = () => {
  const engine = renderer();
  if (!engine) return;
  openMenu();
  try {
    const fill = alpha.checked ? undefined : getComputedStyle(scene).backgroundColor;
    const result = engine.snapshot(source.naturalWidth, source.naturalHeight, fill);
    result.toBlob(blob => {
      if (!blob) { notify('导出失败，请选择较小的图片。'); return; }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = '长虹玻璃-' + result.width + 'x' + result.height + '.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  } catch { notify('无法导出当前画面，请等待渲染完成或换用较小的图片。'); }
};

let zoom = 1;
let dx = 0;
let dy = 0;
function pan(x: number, y: number) {
  const maxX = Math.max(0, (art.offsetWidth * zoom - viewport.clientWidth) / 2);
  const maxY = Math.max(0, (art.offsetHeight * zoom - viewport.clientHeight) / 2);
  dx = Math.max(-maxX, Math.min(maxX, x));
  dy = Math.max(-maxY, Math.min(maxY, y));
  art.style.setProperty('--dx', dx + 'px');
  art.style.setProperty('--dy', dy + 'px');
}
function zoomTo(value: number) {
  zoom = Math.min(3, Math.max(.5, value));
  pan(dx, dy);
  art.style.setProperty('--zoom', String(zoom));
  viewport.style.cursor = zoom > 1 ? 'grab' : 'default';
  byId('zoom').textContent = Math.round(zoom * 100) + '%';
  byId('zoomOut').disabled = zoom <= .5;
  byId('zoomIn').disabled = zoom >= 3;
}
byId('zoomOut').onclick = () => zoomTo(zoom - .25);
byId('zoomIn').onclick = () => zoomTo(zoom + .25);
byId('zoom').onclick = () => zoomTo(1);
new ResizeObserver(() => pan(dx,dy)).observe(viewport);
viewport.onpointerdown = e => {
  if (zoom <= 1) return;
  const x = e.clientX - dx, y = e.clientY - dy;
  viewport.setPointerCapture(e.pointerId);
  viewport.onpointermove = move => pan(move.clientX - x, move.clientY - y);
};
viewport.onlostpointercapture = () => { viewport.onpointermove = null; };
byId('expand').onclick = () => {
  const expanded = main.classList.toggle('expanded');
  byId('expand').setAttribute('aria-pressed', String(expanded));
  byId('expand').title = expanded ? '退出专注预览' : '专注预览';
};
let held = false;
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    openMenu();
    if (main.classList.contains('expanded')) byId('expand').click();
  }
  if (event.target instanceof HTMLInputElement && event.target.type === 'number') return;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    step(event.shiftKey ? 1 : -1);
  }
  if (event.code === 'Space' && !event.repeat && !(event.target instanceof HTMLButtonElement)
      && compare.getAttribute('aria-pressed') !== 'true') {
    event.preventDefault();
    held = true;
    showOriginal(true);
  }
});
function release() { if (held) { held = false; showOriginal(false); } }
window.addEventListener('keyup', e => { if (e.code === 'Space') release(); });
window.addEventListener('blur', release);
