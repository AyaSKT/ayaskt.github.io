import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { gaussianBlur, gaussianKernel } from '../src/scripts/fluted-glass/gaussian';
import { easeParallax, sizeForWidth } from '../src/scripts/fluted-glass/renderer';
import { crystalShader, shader } from '../src/scripts/fluted-glass/shader';
import { initial, presets } from '../src/scripts/fluted-glass/presets';

test('高斯核在三倍标准差处截断，左右对称且权重归一化', () => {
  for (const sigma of [.35, 1, 2.75, 3.5]) {
    const weights = gaussianKernel(sigma);
    assert.equal(weights.length, Math.ceil(3 * sigma) * 2 + 1);
    assert.deepEqual(weights, weights.slice().reverse());
    assert.ok(Math.abs(weights.reduce((sum, weight) => sum + weight, 0) - 1) < 1e-6);
  }
});

test('高斯模糊沿两个方向扩散，透明边缘保持原色', () => {
  const data = new Uint8ClampedArray(7 * 7 * 4);
  const pixel = (x: number, y: number) => (y * 7 + x) * 4;
  data.set([255, 0, 0, 255], pixel(3, 3));
  gaussianBlur({ data, width: 7, height: 7, colorSpace: 'srgb' }, 1);
  const alpha = (x: number, y: number) => data[pixel(x, y) + 3];
  assert.ok(alpha(3, 3) > alpha(4, 3));
  assert.equal(alpha(4, 3), alpha(3, 4));
  assert.ok(alpha(4, 4) > 0);
  assert.equal(data[pixel(4, 4)], 255);
});

test('Paper 0.0.84 的五处注入全部生效，完整 GLSL 与原演示一致', () => {
  for (const snippet of [
    'uniform sampler2D u_gaussian;',
    'float photoMask = smoothstep(.18, .92, amount);',
    'u_response * pulse * interior',
    'texture(u_gaussian, uv)',
    'fragColor = surface * sqrt(amount);',
  ]) assert.ok(shader.includes(snippet), snippet);
  // 参考演示脚本在 0.0.84 上执行完整替换链后的 SHA-256。
  assert.equal(createHash('sha256').update(shader).digest('hex'),
    '60c415a2309db588557f4ce6e3983f754c58e84235d3dcb4f4cce3b3654be09d');
});

test('sizeForWidth 用 cover 后的纹理宽度计算条纹数，覆盖两段公式及分界点', () => {
  const image = { naturalWidth: 1200, naturalHeight: 600 };
  assert.equal(sizeForWidth({ clientWidth: 180, clientHeight: 100 }, image, 80), 5 / 2.5);
  assert.equal(sizeForWidth({ clientWidth: 400, clientHeight: 100 }, image, 80), 1);
  assert.equal(sizeForWidth({ clientWidth: 880, clientHeight: 300 }, image, 88), (200 - 10) / 195);
});

test('视差按经过时间跟随，悬停后停在目标，移开后完全复位', () => {
  const target = -.75;
  const first = easeParallax(0, target, 16);
  assert.ok(first < 0 && first > target);
  assert.ok(Math.abs(easeParallax(first, target, 16) - easeParallax(0, target, 32)) < 1e-6);

  let shift = first;
  for (let i = 0; i < 60; i++) shift = easeParallax(shift, target, 16);
  assert.equal(shift, target);
  for (let i = 0; i < 60; i++) shift = easeParallax(shift, 0, 16);
  assert.equal(shift, 0);
});

test('晶莹玻璃分开控制图像轮廓和镜面，沿用 Paper 顶点着色器的统一变量精度', () => {
  assert.match(crystalShader, /precision mediump float;[\s\S]+uniform vec2 u_resolution;[\s\S]+precision highp float;/);
  assert.ok(crystalShader.includes('texture(u_contour, imageUV)'));
  assert.ok(crystalShader.includes('if (u_photoFade > 0.)'));
  assert.ok(crystalShader.includes('if (u_glassFade > 0.)'));
  assert.ok(crystalShader.includes('image *= photo;'));
  assert.ok(crystalShader.includes('opacity + glaze'));
});

test('预设数值可由调节页完整还原，默认粗条纹在缩放时保留相同棱数', () => {
  for (const { values } of presets) {
    for (const [key, value] of Object.entries(values)) {
      assert.ok(Number.isInteger(value));
      assert.ok(key === 'stripeWidth' ? value >= 12 && value <= 220 : value >= 0 && value <= 100);
    }
  }
  const image = { naturalWidth: 1536, naturalHeight: 1024 };
  const size = sizeForWidth({ clientWidth: 1536, clientHeight: 1024 }, image, initial.stripeWidth);
  assert.ok(200 - size * 195 < 20);
  assert.equal(sizeForWidth({ clientWidth: 384, clientHeight: 256 }, image, initial.stripeWidth / 4), size);
});
