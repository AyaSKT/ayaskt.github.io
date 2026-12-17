import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import ranges from '@fontsource-variable/noto-serif-sc/unicode.json';
import subset from 'subset-font';

const require = createRequire(import.meta.url);

// 构建时只保留标题用到的字形，保留 wght、ROND 等可变轴。首帧无需等待字体网络请求。
async function face(family: string, file: string, text: string, weight: string, range = '') {
  const source = await readFile(require.resolve(`@fontsource-variable/${file}.woff2`));
  const bytes = await subset(source, text, { targetFormat: 'woff2' });
  return `@font-face{font-family:"${family}";font-weight:${weight};font-display:block;${range}src:url(data:font/woff2;base64,${bytes.toString('base64')}) format('woff2')}`;
}

export async function heroFonts(latin: string, title: string) {
  const faces = [face('Hero Flex', 'google-sans-flex/files/google-sans-flex-latin-rond-normal', latin, '1 1000')];
  // Fontsource 的中文分片随版本变化。从随包附带的 unicode-range 表定位，换站名也无需手调。
  const codes = Array.from(title, char => char.codePointAt(0)!);
  for (const [key, range] of Object.entries(ranges)) {
    if (!range.split(',').some((part) => {
      const [start, end = start] = part.slice(2).split('-').map(value => parseInt(value, 16));
      return codes.some(code => code >= start && code <= end);
    })) continue;
    const id = key.replace(/[\[\]]/g, '');
    faces.push(face('Hero Serif', `noto-serif-sc/files/noto-serif-sc-${id}-wght-normal`, title, '200 900', `unicode-range:${range};`));
  }
  return (await Promise.all(faces)).join('');
}
