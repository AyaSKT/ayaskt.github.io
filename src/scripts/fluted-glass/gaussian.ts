// Truncate at three standard deviations. Normalize both halves of the kernel.
export function gaussianKernel(sigma: number) {
  const radius = Math.ceil(3 * sigma);
  const weights = Float32Array.from({ length: radius * 2 + 1 }, (_, i) =>
    Math.exp(-.5 * ((i - radius) / sigma) ** 2));
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map(weight => weight / sum);
}

// Each pass transposes its output, so both convolutions read contiguous rows.
function blurRows(src: Float32Array, dst: Float32Array, w: number, h: number, weights: Float32Array) {
  const radius = weights.length >> 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let i = 0; i < weights.length; i++) {
        const j = 4 * (y * w + Math.max(0, Math.min(w - 1, x + i - radius)));
        const k = weights[i];
        r += src[j] * k;
        g += src[j + 1] * k;
        b += src[j + 2] * k;
        a += src[j + 3] * k;
      }
      const pos = 4 * (x * h + y);
      dst[pos] = r;
      dst[pos + 1] = g;
      dst[pos + 2] = b;
      dst[pos + 3] = a;
    }
  }
}

export function gaussianBlur(pixels: ImageData, sigma: number) {
  const { width, height, data } = pixels;
  if (sigma <= 0) return;
  const weights = gaussianKernel(sigma);
  const rgba = new Float32Array(data);
  const temp = new Float32Array(data.length);
  // Premultiply transparent photos to avoid dark halos around cutouts.
  for (let i = 0; i < rgba.length; i += 4) {
    const alpha = rgba[i + 3] / 255;
    rgba[i] *= alpha;
    rgba[i + 1] *= alpha;
    rgba[i + 2] *= alpha;
  }
  blurRows(rgba, temp, width, height, weights);
  blurRows(temp, rgba, height, width, weights);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = rgba[i + 3];
    const scale = alpha > 0 ? 255 / alpha : 0;
    data[i] = rgba[i] * scale;
    data[i + 1] = rgba[i + 1] * scale;
    data[i + 2] = rgba[i + 2] * scale;
    data[i + 3] = alpha;
  }
}

export function frostDimensions(w: number, h: number, strength: number) {
  const sigma = Math.min(w, h) * .032 * strength ** 2;
  // At larger radii, scale the working resolution and sigma together.
  const scale = Math.min(1, 3.5 / sigma, 1440 / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)), sigma: sigma * scale };
}

export async function frostedTexture(photo: HTMLImageElement, strength: number) {
  const { width, height, sigma } = frostDimensions(photo.naturalWidth, photo.naturalHeight, strength);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  gaussianBlur(pixels, sigma);
  ctx.putImageData(pixels, 0, 0);

  // Paper's texture API takes a decoded HTMLImageElement.
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
  if (!blob) throw new Error('Failed to encode Gaussian texture');
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  try {
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
