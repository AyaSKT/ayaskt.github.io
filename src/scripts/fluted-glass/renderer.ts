import {
  GlassDistortionShapes, GlassGridShapes, ShaderFitOptions, ShaderMount,
} from '@paper-design/shaders';
import { frostedTexture } from './gaussian';
import { crystalShader, shader } from './shader';

export interface CrystalSettings {
  photoFade: number;
  glassFade: number;
  protection: number;
  highlights: number;
  dispersion: number;
}

export const crystalDefaults: CrystalSettings = {
  photoFade: 72, glassFade: 68, protection: 90, highlights: 62, dispersion: 28,
};

interface GlassSettings extends CrystalSettings {
  stripeWidth: number;
  frost: number;
  refraction: number;
  soften: boolean;
  originX: number;
  originY: number;
  pointerTarget: HTMLElement;
}

export interface FlutedGlassOptions extends Partial<GlassSettings> {
  finish?: 'classic' | 'crystal';
  contour?: HTMLImageElement;
  prefiltered?: HTMLImageElement;
  parallax?: boolean;
  glint?: boolean;
  /** 按原始图片像素计算条宽，预览缩放和导出时保持棱数。 */
  sourcePixels?: boolean;
  /** 已解码的纹理源。 */
  image: HTMLImageElement;
  /** 允许调用方在图片解码期间切到原图。 */
  original?: boolean;
  /** 当前磨砂纹理已发布，或磨砂已关闭。 */
  onReady?: () => void;
  onPending?: () => void;
  onFrostError?: (error: unknown) => void;
}

export class FlutedGlassError extends Error {
  constructor(readonly code: 'WEBGL2_UNAVAILABLE' | 'IMAGE_TOO_LARGE', cause?: unknown) {
    super(`Fluted Glass: ${code}`, { cause });
  }
}

// Paper defines pitch in fractions of the full cover-fitted texture, not the viewport.
export function sizeForWidth(
  glass: Pick<HTMLElement, 'clientWidth' | 'clientHeight'>,
  image: Pick<HTMLImageElement, 'naturalWidth' | 'naturalHeight'>,
  stripeWidth: number,
) {
  const ratio = image.naturalWidth / image.naturalHeight;
  const count = Math.max(glass.clientWidth, glass.clientHeight * ratio) / stripeWidth;
  return count < 5 ? 5 / count : (200 - count) / 195;
}

// 按时间缓动，接近目标后精确停住，悬停时无需持续重绘。
export function easeParallax(current: number, target: number, dt: number) {
  const remaining = (current - target) * Math.exp(-dt / 100);
  return Math.abs(remaining) < .002 ? target : target + remaining;
}

export function createFlutedGlass(host: HTMLElement, options: FlutedGlassOptions) {
  const {
    image, onReady, onFrostError, stripeWidth = 88, frost = 76, refraction = 72,
    soften = false, originX = .635, originY = .5, pointerTarget = host,
  } = options;
  const crystal = options.finish === 'crystal';
  const parallax = crystal && options.parallax;
  const settings: GlassSettings = {
    stripeWidth, frost, refraction, soften, originX, originY, pointerTarget,
    photoFade: options.photoFade ?? crystalDefaults.photoFade,
    glassFade: options.glassFade ?? crystalDefaults.glassFade,
    protection: options.protection ?? crystalDefaults.protection,
    highlights: options.highlights ?? crystalDefaults.highlights,
    dispersion: options.dispersion ?? crystalDefaults.dispersion,
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let currentPhoto = image;
  let original = options.original ?? false;
  let destroyed = false;
  let frostVersion = 0;
  let filtering = false;

  function size() {
    const box = options.sourcePixels
      ? { clientWidth: currentPhoto.naturalWidth, clientHeight: currentPhoto.naturalHeight }
      : host;
    return sizeForWidth(box, currentPhoto, Math.max(1, settings.stripeWidth));
  }

  function controls() {
    return {
      u_size: size(),
      u_distortion: settings.refraction * .006,
      u_response: settings.soften ? -.88 : .65,
      ...(crystal ? {
        u_photoFade: settings.photoFade / 100,
        u_glassFade: settings.glassFade / 100,
        u_protection: settings.protection / 100,
        u_highlights: settings.highlights / 100,
        u_dispersion: settings.dispersion / 100,
      } : {}),
    };
  }

  // ShaderMount 先插入 canvas 才请求 WebGL 2，构造失败时也要清理这个节点。
  const firstChild = host.firstChild;
  let mount: ShaderMount;
  try {
    mount = new ShaderMount(host, crystal ? crystalShader : shader, {
      ...(crystal ? { u_contour: options.contour, u_hasContour: !!options.contour, u_parallax: [0, 0], u_glint: 1 } : {}),
      u_image: currentPhoto, u_gaussian: undefined, u_blur: 0, u_fit: ShaderFitOptions.cover, u_scale: 1,
      u_original: original,
      u_rotation: 0, u_originX: originX, u_originY: originY, u_offsetX: 0, u_offsetY: 0,
      u_colorBack: [0, 0, 0, 0], u_colorShadow: [.015, .025, .06, 1],
      u_colorHighlight: [1, .98, .96, 1], u_shadows: .58, u_highlights: .5,
      u_shape: GlassGridShapes.lines, u_angle: 0,
      u_distortionShape: GlassDistortionShapes.lens, u_shift: 0, u_stretch: crystal ? .043 : .16,
      u_edges: .18, u_marginTop: 0, u_marginBottom: 0, u_marginLeft: 0, u_marginRight: 0,
      u_grainMixer: 0, u_grainOverlay: crystal ? .024 : .07, u_pointer: [.56, 0], ...controls(),
    }, undefined, 0, 0, crystal ? 1.6 : 1, 2_500_000);
  } catch (error) {
    const canvas = host.firstChild;
    if (canvas !== firstChild && canvas instanceof HTMLCanvasElement) {
      canvas.remove();
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    }
    throw new FlutedGlassError('WEBGL2_UNAVAILABLE', error);
  }

  const gl = mount.canvasElement.getContext('webgl2')!;
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (Math.max(image.naturalWidth, image.naturalHeight) > maxTextureSize) {
    mount.dispose();
    host.removeAttribute('data-paper-shader');
    throw new FlutedGlassError('IMAGE_TOO_LARGE');
  }

  // Coalesce slider input while a texture is being decoded. Never publish an
  // outdated blur over a newer photo or a zero-frost selection.
  async function refreshFrost() {
    if (destroyed) return;
    frostVersion++;
    if (settings.frost === 0) {
      mount.setUniforms({ u_blur: 0 });
      onReady?.();
      return;
    }
    options.onPending?.();
    if (filtering) return;
    filtering = true;
    const version = frostVersion;
    try {
      const texture = options.prefiltered && currentPhoto === image && settings.frost === frost
        ? options.prefiltered
        : await frostedTexture(currentPhoto, settings.frost / 100);
      if (version === frostVersion) {
        mount.setUniforms({ u_gaussian: texture, u_blur: crystal ? settings.frost / 100 : 1 });
        onReady?.();
      }
    } catch (error) {
      if (version === frostVersion) onFrostError?.(error);
    } finally {
      filtering = false;
      if (version !== frostVersion) void refreshFrost();
    }
  }

  let frame = 0;
  let lastFrame = 0;
  let lastMove = -Infinity;
  let glintStart: number | undefined;
  let glint = 1;
  let targetX = .56;
  let pointerX = targetX;
  let strength = 0;
  let shiftX = 0, shiftY = 0;
  let goalX = 0, goalY = 0;

  function pointerUniforms(still = false) {
    return {
      u_pointer: still ? [.5, 0] : [pointerX, reduced.matches ? strength * .25 : strength],
      ...(crystal ? { u_parallax: still ? [0, 0] : [shiftX, shiftY], u_glint: still ? 1 : glint } : {}),
    };
  }

  function draw(time: number) {
    // 和指针共用一条绘制回路。最后一帧回到原始光学参数，静止时不再重绘。
    if (glintStart !== undefined) {
      const t = Math.max(0, Math.min(1, (time - glintStart) / 1650));
      glint = reduced.matches ? 1 : t * t * (3 - 2 * t);
      if (glint === 1) glintStart = undefined;
    }
    const dt = Math.min(50, Math.max(0, time - lastFrame));
    lastFrame = time;
    const active = time - lastMove < 85;
    pointerX += (targetX - pointerX) * (1 - Math.exp(-dt / 38));
    strength += (Number(active) - strength) * (1 - Math.exp(-dt / (active ? 32 : 105)));
    // 折射脉冲会自行消退，视差则保留到鼠标离开。
    if (!active && strength < .008) strength = 0;
    if (parallax) {
      shiftX = reduced.matches ? 0 : easeParallax(shiftX, goalX, dt);
      shiftY = reduced.matches ? 0 : easeParallax(shiftY, goalY, dt);
    }
    mount.setUniforms(pointerUniforms());
    const moving = !reduced.matches && (shiftX !== goalX || shiftY !== goalY);
    frame = glintStart !== undefined || active || strength > 0 || moving ? requestAnimationFrame(draw) : 0;
  }

  function schedule() {
    if (frame) return;
    pointerX = targetX;
    lastFrame = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function follow(e: PointerEvent) {
    if (destroyed || original || reduced.matches) return;
    const box = host.getBoundingClientRect();
    if (!box.width || !box.height) return;
    targetX = (e.clientX - box.left) / box.width;
    // 折射可以监听整个首屏，只有鼠标进入玻璃本身才产生视差。
    if (parallax && e.pointerType === 'mouse' && e.composedPath().includes(host)) {
      goalX = 2 * targetX - 1;
      // 在画面中心悬停时，人物也会略微上浮。
      goalY = 2 * (e.clientY - box.top) / box.height - 1.25;
    }
    lastMove = performance.now();
    schedule();
  }

  function recenter() {
    if (!goalX && !goalY && !shiftX && !shiftY) return;
    goalX = goalY = 0;
    schedule();
  }

  function listen(target: HTMLElement) {
    const controller = new AbortController();
    const { signal } = controller;
    target.addEventListener('pointermove', follow, { signal });
    target.addEventListener('pointerdown', follow, { signal });
    if (parallax) {
      host.addEventListener('pointerenter', follow, { signal });
      host.addEventListener('pointerleave', recenter, { signal });
      host.addEventListener('pointercancel', recenter, { signal });
      window.addEventListener('blur', recenter, { signal });
      // WebKit 可能先送达指针事件，再更新媒体查询。按最新偏好重绘当前悬停位置。
      reduced.addEventListener('change', schedule, { signal });
    }
    return controller;
  }

  const observer = new ResizeObserver(() => {
    if (!destroyed && !options.sourcePixels) mount.setUniforms({ u_size: size() });
  });
  if (!options.sourcePixels) observer.observe(host);
  let listeners = listen(pointerTarget);
  const visibility = options.glint && crystal && !reduced.matches && 'IntersectionObserver' in window
    ? new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && glintStart === undefined && !reduced.matches) {
        glintStart = performance.now();
        schedule();
      } else if (!entry.isIntersecting && glintStart !== undefined) {
        glintStart = undefined;
        glint = 1;
        schedule();
      }
      if (!entry.isIntersecting || reduced.matches) visibility?.disconnect();
    }) : undefined;
  void refreshFrost().then(() => {
    if (!destroyed) visibility?.observe(host);
  });

  return {
    setOptions({ pointerTarget = settings.pointerTarget, ...partial }: Partial<GlassSettings>) {
      if (destroyed) return;
      if (pointerTarget !== settings.pointerTarget) {
        listeners.abort();
        settings.pointerTarget = pointerTarget;
        listeners = listen(pointerTarget);
      }
      Object.assign(settings, partial);
      mount.setUniforms({ ...controls(), u_originX: settings.originX, u_originY: settings.originY });
      if (partial.frost !== undefined) void refreshFrost();
    },

    setImage(img: HTMLImageElement, focus: Pick<FlutedGlassOptions, 'originX' | 'originY' | 'contour'> = {}) {
      if (destroyed) return;
      if (Math.max(img.naturalWidth, img.naturalHeight) > maxTextureSize) {
        throw new FlutedGlassError('IMAGE_TOO_LARGE');
      }
      currentPhoto = img;
      settings.originX = focus.originX ?? settings.originX;
      settings.originY = focus.originY ?? settings.originY;
      mount.setUniforms({
        ...(crystal ? { u_hasContour: !!focus.contour } : {}),
        ...(crystal && focus.contour ? { u_contour: focus.contour } : {}),
        u_image: img, u_size: size(),
        u_originX: settings.originX, u_originY: settings.originY, u_blur: 0,
      });
      void refreshFrost();
    },

    setOriginal(visible: boolean) {
      if (destroyed || original === visible) return;
      original = visible;
      mount.setUniforms({ u_original: visible });
    },

    /** Draw the current still at output resolution. Copy before WebGL clears
     * the drawing buffer and restore the preview before the next paint. */
    snapshot(width: number, height: number, background?: string) {
      if (destroyed || (filtering && settings.frost > 0)) throw new Error('玻璃纹理尚未就绪');
      const canvas = mount.canvasElement;
      const previous = [canvas.width, canvas.height];
      const result = document.createElement('canvas');
      result.width = width;
      result.height = height;
      const ctx = result.getContext('2d')!;
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, width, height);
      }
      try {
        canvas.width = width;
        canvas.height = height;
        if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) {
          throw new FlutedGlassError('IMAGE_TOO_LARGE');
        }
        gl.viewport(0, 0, width, height);
        mount.setUniforms({ u_resolution: [width, height], u_original: false, ...pointerUniforms(true) });
        ctx.drawImage(canvas, 0, 0);
      } finally {
        [canvas.width, canvas.height] = previous;
        gl.viewport(0, 0, canvas.width, canvas.height);
        mount.setUniforms({ u_resolution: previous, u_original: original, ...pointerUniforms() });
      }
      return result;
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;
      frostVersion++;
      observer.disconnect();
      visibility?.disconnect();
      listeners.abort();
      cancelAnimationFrame(frame);
      mount.dispose();
      host.removeAttribute('data-paper-shader');
    },
  };
}

export type FlutedGlassRenderer = ReturnType<typeof createFlutedGlass>;
export const instances = new WeakMap<HTMLElement, FlutedGlassRenderer>();
