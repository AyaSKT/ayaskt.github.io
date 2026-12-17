import { flutedGlassFragmentShader } from '@paper-design/shaders';

// 升级 Paper 时，任何一个注入点失效都必须指出对应的匹配式。
function checkedShader(source: string) {
  return {
    replace(pattern: string | RegExp, replacement: string) {
      const next = source.replace(pattern, replacement);
      if (next === source) throw new Error(`Fluted Glass shader injection failed at ${pattern}`);
      source = next;
      return this;
    },
    get source() { return source; },
  };
}

// Extend Paper's fluted glass (0.0.84, Apache-2.0) with a prefiltered texture.
// The lens and its highlights stay sharp even at maximum frost.
export const shader = checkedShader(flutedGlassFragmentShader)
  .replace('void main() {', `
    uniform vec2 u_pointer;
    uniform float u_response;
    uniform sampler2D u_gaussian;
    uniform bool u_original;
    void main() {
      vec2 point = gl_FragCoord.xy / u_resolution.xy;
      point.y = 1. - point.y;
    `)
  .replace('vec2 UvToFract = uv + curve;', `
    // Geometry and the feathered silhouette are independent of the pointer.
    vec2 UvToFract = uv + curve;
    float rib = floor(UvToFract.x);
    float heightNoise = .071 * sin(1.32 * rib) + .045 * cos(2.8 * rib);
    float radius = abs(point.x - .52);
    float shoulder = smoothstep(.17, .49, radius);
    float upper = .075 + .16 * shoulder + heightNoise;
    float lower = .136 + .13 * shoulder - .075 * sin(rib * 1.83 + 2.);
    float ends = smoothstep(upper, upper + .22, point.y)
               * smoothstep(lower, lower + .24, 1. - point.y);
    float amount = ends * (1. - smoothstep(.21, .48, radius));
    amount *= smoothstep(0., .18, point.y) * smoothstep(0., .21, 1. - point.y);

    // Finish fading the photo inside each rib, before the glass itself ends.
    // Use screen coordinates so refraction cannot pull color past this boundary.
    float photoMask = smoothstep(.18, .92, amount);
    if (u_original) {
      fragColor = texture(u_image, v_imageUV) * photoMask;
      return;
    }
  `)
  .replace('fractOrigUV.x += distortion;', `
    // One incidence change per vertical rib. Only the texture sample moves.
    float visibleRibs = patternSize * min(1., u_resolution.x / (u_resolution.y * u_imageAspectRatio));
    float pointerRib = UvToFract.x + (u_pointer.x - point.x) * visibleRibs;
    float distanceToRib = rib + .5 - pointerRib;
    float pulse = u_pointer.y * exp(-.83 * distanceToRib * distanceToRib);
    float interior = smoothstep(.045, .19, min(xNonSmooth, 1. - xNonSmooth));
    fractOrigUV.x += distortion * amount * (1. + u_response * pulse * interior);
  `)
  .replace(/vec4 image = getBlur\(u_image, [^;]+;/,
    'vec4 image = photoMask * (u_blur > 0. ? texture(u_gaussian, uv) : texture(u_image, uv));')
  .replace('fragColor = vec4(color, opacity);', `
    float rim = .13 * exp(-20. * xNonSmooth) + .025 * (1. - photoMask);
    vec4 surface = mix(vec4(color, opacity), vec4(.92, .96, 1., 1.), rim);
    fragColor = surface * sqrt(amount);
  `)
  .source;

// Paper supplies the grid, lens coordinates, frame and premultiplied lighting.
// Keep the original hero program intact. The editor uses this second finish.
export const crystalShader = checkedShader(flutedGlassFragmentShader)
  .replace('void main() {', `
    // Shared uniforms above must match Paper's mediump vertex stage on WebKit.
    precision highp float;
    uniform sampler2D u_gaussian;
    uniform sampler2D u_contour;
    uniform bool u_hasContour;
    uniform bool u_original;
    uniform vec2 u_pointer;
    uniform vec2 u_parallax;
    uniform float u_glint;
    uniform float u_response;
    uniform float u_photoFade;
    uniform float u_glassFade;
    uniform float u_protection;
    uniform float u_dispersion;

    float bell(float v) { return exp(-v * v); }
    float border(vec2 p, float radius) {
      vec2 d = min(p, 1. - p);
      vec2 a = smoothstep(vec2(0.), vec2(.78, 1.) * radius, d);
      return a.x * a.y;
    }
    // Unmasked uploads get a soft, centered silhouette in viewport space.
    vec3 contourAt(vec2 p, vec2 imageUV) {
      if (u_hasContour) return texture(u_contour, imageUV).rgb;
      vec2 centered = (p - .5) * 2.;
      float r = dot(centered, centered);
      return vec3(1. - smoothstep(.24, 1.26, r), 1. - smoothstep(.02, .52, r), 0.);
    }
    void main() {
      if (u_original) {
        fragColor = texture(u_image, v_imageUV);
        return;
      }
    `)
  .replace('vec2 UvToFract = uv + curve;', `
    vec2 UvToFract = uv + curve;
    float rib = floor(UvToFract.x);
    float lane = fract(UvToFract.x);
    vec2 p = gl_FragCoord.xy / u_resolution;
    p.y = 1. - p.y;
    float visibleRibs = patternSize * min(1., u_resolution.x / (u_resolution.y * u_imageAspectRatio));
    // 保护区跟随人物，玻璃的棱线和高低轮廓仍使用原坐标。
    vec2 shift = u_hasContour ? u_parallax * vec2(.008, .006) : vec2(0.);
    vec3 region = contourAt(p, v_imageUV - .75 * shift);
    float depth = smoothstep(.04, .52, max(region.g, region.b));
    float protect = u_protection * min(1., .96 * region.g + .28 * region.b);
    float photo = 1.;
    if (u_photoFade > 0.) {
      float falloff = pow(clamp(region.r, 0., 1.), .26 + u_photoFade * 1.9);
      float keep = smoothstep(0., .64, u_photoFade);
      float envelope = mix(.43, .14, region.g);
      photo = mix(1., falloff, keep) * border(p, envelope * u_photoFade);
    }
    float pane = 1.;
    if (u_glassFade > 0.) {
      vec2 jitter = vec2(.5 - lane, 0.);
      vec2 center = p + jitter / visibleRibs;
      vec2 centerUV = v_imageUV + jitter / patternSize;
      float offset = (.052 * sin(rib * 1.93 + .5) + .043 * cos(rib * 4.9)) * u_glassFade;
      float stretchY = .94 + .18 * cos(3.47 * rib + 1.);
      float v = (center.y - .5) * (stretchY - 1.) + offset;
      center.y += v;
      centerUV.y += v * min(1., u_imageAspectRatio * u_resolution.y / u_resolution.x);
      float coverage = contourAt(center, centerUV).r;
      float threshold = .205 * u_glassFade;
      float silhouette = smoothstep(threshold, threshold + .41, coverage);
      float tips = .34 + .12 * sin(2.1 * rib) + .098 * cos(2.29 * rib + 2.);
      float cut = (.10 + .10 * cos(4.42 * rib + .7)) * u_glassFade;
      pane = mix(1., silhouette, smoothstep(0., .74, u_glassFade))
             * border(p, tips * u_glassFade)
             * smoothstep(cut, cut + .12, min(p.y, 1. - p.y) + .12 * (1. - u_glassFade));
      pane = max(pane, region.g * border(p, .28 * u_glassFade));
    }
    float pointerRib = UvToFract.x + (u_pointer.x - p.x) * visibleRibs;
    float pulse = u_pointer.y * bell(pointerRib - rib - .5);
    float strength = pane * (1. - protect) * (1. + u_response * pulse);
    // 斜入射光经过每根棱的光轴。折射与色散随焦点掠过，人物沿用原来的保护遮罩。
    float light = 0.;
    float caustic = 0.;
    if (u_glint < 1.) {
      float axis = p.x + (.5 - lane) / visibleRibs + .145 * (p.y - .5);
      float phase = (axis - mix(-.26, 1.26, u_glint)) * 8.5;
      light = bell(phase) * pane * (1. - protect);
      caustic = light * bell((lane - .49 + .38 * phase) / .095);
      strength *= 1. - .62 * light;
    }
  `)
  .replace('fractOrigUV.x += distortion;', `
    // A convex center and a steeper shoulder bend neighboring details into
    // the rim. Retain a small amount of Paper's asymmetric lens profile.
    float t = 2. * lane - 1.;
    float slope = t * (.32 + .28 * inversesqrt(1.08 - t*t));
    float displacement = mix(-1.25 * u_distortion * slope, distortion, .14);
    fractOrigUV.x += strength * displacement;
  `)
  .replace('u_stretch * stretch);', 'u_stretch * stretch * strength);')
  .replace(/vec4 image = getBlur\(u_image, [^;]+;/, `
    // 人物顺向移动 3/4，背景反向移动 1/4。原图、磨砂和色散共用采样坐标。
    uv -= (depth - .25) * shift;
    vec4 image = texture(u_image, uv);
    if (u_blur > 0.) image = mix(image, texture(u_gaussian, uv), min(1., strength));
    vec2 fringe = vec2(u_dispersion * (strength + 1.6 * light) * slope * .105 / patternSize, 0.);
    vec4 warm = texture(u_image, uv + fringe);
    vec4 cool = texture(u_image, uv - fringe);
    float split = min(1., u_dispersion * 4.) * (1. - .76 * u_blur);
    image.rb = mix(image.rb, min(image.aa, vec2(warm.r, cool.b)), split);
    image *= photo;
    // Broad reflection plus a pair of narrow, slightly warm/cool rim lights.
    float glint = bell((p.y - .27 - .19 * sin(rib * 5.2)) / .16)
                + .72 * bell((p.y - .76 + .095 * cos(rib)) / .106);
    float ridge = bell((lane - .064) / .022) + .38 * bell((lane - .925) / .026);
    float sheen = .25 * bell((lane - .155) / .12) + .082 * bell((lane - .44) / .24);
    float intensity = pane * (1. - .51 * protect);
    highlights = (.27 * highlights + u_highlights * (.64 * ridge + sheen))
               * intensity * (.69 + .91 * glint);
    // Paper 在后段对剩余的阴影开平方，高光超过 1 会在棱边生成 NaN 黑线。
    highlights = min(1., highlights + .57 * caustic + light * (.88 * ridge + .42 * sheen));
    shadows = (.66 * shadows + .135 * bell((lane - .82) / .15)) * intensity;
  `)
  .replace('highlightColor.rgb *= highlightColor.a;', `
    vec3 spectrum = vec3(.22, .03, -.16) * (bell((lane - .10) / .04) - bell((lane - .89) / .055));
    spectrum += vec3(.42, .06, -.32) * light * sin(6.283 * lane);
    highlightColor.rgb = (highlightColor.rgb + u_dispersion * spectrum * (1. + glint)) * highlightColor.a;
  `)
  .replace('float frame = getUvFrame(uv, edgeDistortion);', 'float frame = mix(1., getUvFrame(uv, edgeDistortion), .05 * photo * u_photoFade);')
  .replace('grainOverlayStrength *= mask;', 'grainOverlayStrength *= mask * photo * pane;')
  .replace('fragColor = vec4(color, opacity);', `
    // Premultiplied alpha. A translucent cool facet outlives the pigment.
    float glaze = .24 * intensity * (.69 + .31 * cos(4. * lane)) * (1. - opacity);
    fragColor = vec4(min(color, vec3(opacity)) + vec3(.61,.74,.83) * glaze, opacity + glaze);
  `)
  .source;
