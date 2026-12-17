import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { homeGlass } from '../../lib/home-glass';
import { frostDimensions } from '../../scripts/fluted-glass/gaussian';

// 固定插画的磨砂层只算一次。浏览器仍然实时计算指针折射、色散和视差。
export const prerender = true;
export const GET: APIRoute = async () => {
  const { image, frost } = homeGlass;
  const { width, height, sigma } = frostDimensions(image.width, image.height, frost / 100);
  const pixels = await sharp('src/assets/fluted-meadow-wide.png')
    .resize(width, height)
    .blur(sigma)
    .webp({ quality: 94 })
    .toBuffer();
  return new Response(new Uint8Array(pixels), { headers: { 'Content-Type': 'image/webp' } });
};
