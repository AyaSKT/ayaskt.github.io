/**
 * 迁移脚本的「图片资产」模块。
 *
 * 职责分三段，彼此可以单独调用：
 * 1. 扫描正文：从 Markdown、HTML 与组件属性里认出图片引用（跳过围栏代码块与注释）；
 * 2. 规划：把引用解析到源仓库里的真实文件，用魔数校正扩展名，算出目标路径与 SHA-256；
 * 3. 落地：把引用就地改写成相对当前文档的路径，并按内容幂等地写盘。
 *
 * 目标约定与 `src/lib/local-images.ts` 的站内图片口径一致：图片落在
 * `<doc.targetDir>/attachments/<doc.slug>/` 下，正文里写 `./attachments/<slug>/<file>`，
 * MDX 再用静态 import 把它变成 `ImageMetadata`。
 */
import { createHash } from 'node:crypto';
import { dirname, extname, posix, resolve as resolvePath } from 'node:path';
import type { MigrationDoc } from './types.ts';

/** 文件系统最小抽象：生产实现走 `node:fs`，测试用内存夹具。 */
export interface AssetFs {
  readFile(p: string): Uint8Array;
  writeFile(p: string, bytes: Uint8Array): void;
  mkdirp(p: string): void;
  exists(p: string): boolean;
}

/** 一张待落地的图片：源、目标、以及正文里要写的那条相对引用。 */
export interface AssetPlan {
  /** 源仓库里的绝对路径。 */
  sourcePath: string;
  /** 目标文件的绝对路径。 */
  targetPath: string;
  /** 目标文件相对 docs 根的 POSIX 路径，例如 `year3/cps/attachments/lecture-1/cover.jpg`。 */
  targetRelative: string;
  /** 正文里要写的引用：相对当前文档目录、以 `./` 开头。 */
  referenceRelative: string;
  /** 目标扩展名，带点，例如 `.jpg`（可能已按魔数修正）。 */
  extension: string;
  /** 源内容的 SHA-256（小写十六进制），同时用于重名去重与清单校验。 */
  hash: string;
  /** 源内容字节数。 */
  bytes: number;
}

/** 引用在正文里的位置：`length` 是原始片段长度，就地替换时用得到。 */
export interface ImageReferencePlacement {
  /** 引用值（Markdown 的 `<>` 已剥掉，其它原样）。 */
  reference: string;
  /** 引用出处：Markdown 图片、HTML `<img>`、组件属性。 */
  kind: 'md' | 'html' | 'component';
  /** 引用值在正文里的起始下标。 */
  start: number;
  /** 引用值在正文里的长度（不含 `<>` 与引号）。 */
  length: number;
}

/** `planAsset` 的入参。 */
export interface PlanAssetInput {
  reference: string;
  doc: MigrationDoc;
  /** 源仓库根（绝对路径）。 */
  sourceRoot: string;
  /** 目标 docs 根（绝对路径），即 `src/content/docs`。 */
  docsRoot: string;
  fs: AssetFs;
}

/** `migrateDocImages` 的入参。 */
export interface MigrateDocImagesInput {
  body: string;
  doc: MigrationDoc;
  sourceRoot: string;
  docsRoot: string;
  fs: AssetFs;
}

/** `migrateDocImages` 的结果：改写后的正文、去重后的计划与告警。 */
export interface MigrateDocImagesResult {
  body: string;
  plans: AssetPlan[];
  warnings: string[];
}

/** 一段不参与扫描的区间（围栏代码块或 HTML 注释）。 */
interface SkipRange {
  start: number;
  end: number;
}

/** 文件头最多读这么多字节做文本嗅探（SVG 的 XML 声明通常在最前面）。 */
const TEXT_SNIFF_BYTES = 1024;

/** 能被当成图片/资产落地的扩展名白名单之外的兜底：只保留安全的短扩展名。 */
const SAFE_EXTENSION = /^\.[a-z0-9]{1,8}$/;

/** 命名空间属性不在图片候选里，这里只认题面列出的几种写法。 */
const IMAGE_ATTRIBUTES: ReadonlySet<string> = new Set([
  'album-cover',
  'albumCover',
  'cover',
  ':cover',
  'src',
]);

/** 这些标签的 `src` / 属性不是文章插图，扫描时整体跳过。 */
const NON_IMAGE_TAGS: ReadonlySet<string> = new Set([
  'a',
  'audio',
  'circle',
  'embed',
  'foreignObject',
  'iframe',
  'image',
  'link',
  'object',
  'path',
  'script',
  'source',
  'style',
  'svg',
  'use',
  'video',
]);

/** Markdown 图片：`![alt](ref)`，允许 `<ref>` 写法与 `"title"` / `'title'` / `(title)`。 */
const MARKDOWN_IMAGE = /!\[[^\]]*\]\(\s*(<[^>\n]*>|[^\s()]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;

/** 通用标签：属性段允许引号里含 `>`，避免把 `title="a > b"` 截断。 */
const TAG_PATTERN = /<([A-Za-z][\w.:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)>/g;

/** 标签里的一个「有值」属性；无值属性与图片无关，直接忽略。 */
const TAG_ATTRIBUTE = /([:@]?[A-Za-z_][\w:.$-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

/** 围栏代码块的起止行。 */
const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/;

/** 只由空格与同类标记组成的收尾行。 */
const FENCE_CLOSE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;

/**
 * 计算 SHA-256（小写十六进制）。
 * 迁移清单、重名去重与幂等写盘都以它为准。
 */
export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** 头部字节是否是给定签名。 */
function startsWithBytes(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  for (let index = 0; index < signature.length; index += 1) {
    if (bytes[index] !== signature[index]) return false;
  }
  return true;
}

/** 指定偏移处的 ASCII 文本是否等于 `text`（大小写敏感）。 */
function startsWithAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (bytes.length < offset + text.length) return false;
  for (let index = 0; index < text.length; index += 1) {
    if (bytes[offset + index] !== text.charCodeAt(index)) return false;
  }
  return true;
}

/** 把头部字节解成文本；非法序列的替换字符不影响前缀判断。 */
function decodeHead(bytes: Uint8Array): string {
  const head = bytes.subarray(0, Math.min(bytes.length, TEXT_SNIFF_BYTES));
  return new TextDecoder('utf-8').decode(head);
}

/**
 * 用魔数识别图片格式，返回带点的扩展名；认不出来时返回 `null`。
 *
 * 只看文件头，不看文件名：`cover.PNG` 里装的 JPEG 会得到 `.jpg`。
 */
export function sniffImageExtension(bytes: Uint8Array): string | null {
  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) return '.jpg';
  if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47])) return '.png';
  if (startsWithAscii(bytes, 0, 'GIF8')) return '.gif';
  // WebP = RIFF 容器 + 偏移 8 的 WEBP 标识。
  if (startsWithAscii(bytes, 0, 'RIFF') && startsWithAscii(bytes, 8, 'WEBP')) return '.webp';
  // AVIF = ISO-BMFF：偏移 4 的 `ftyp` + 主品牌 `avif` / `avis`。
  if (
    startsWithAscii(bytes, 4, 'ftyp')
    && (startsWithAscii(bytes, 8, 'avif') || startsWithAscii(bytes, 8, 'avis'))
  ) {
    return '.avif';
  }
  const head = decodeHead(bytes).replace(/^\uFEFF/, '').trimStart().toLowerCase();
  if (head.startsWith('<svg') || head.startsWith('<?xml')) return '.svg';
  return null;
}

/**
 * 是否是站外 / 内联引用：`http(s)://`、`data:`、协议相对 `//`、`mailto:`、`blob:`。
 * 这些引用不参与迁移，原样保留。
 */
export function isRemoteReference(reference: string): boolean {
  const value = reference.trim().toLowerCase();
  if (!value) return false;
  return (
    value.startsWith('http://')
    || value.startsWith('https://')
    || value.startsWith('//')
    || value.startsWith('data:')
    || value.startsWith('mailto:')
    || value.startsWith('blob:')
  );
}

/**
 * 是否跳过这张图片：远程引用，或旧站的 `<name>.thumb.webp` 缩略图。
 * 缩略图由旧站构建产生，源仓库里一般没有对应文件。
 */
export function isSkippedImage(reference: string): boolean {
  if (isRemoteReference(reference)) return true;
  const clean = stripQueryAndFragment(reference.trim()).toLowerCase();
  return clean.endsWith('.thumb.webp');
}

/** 去掉查询串与片段，只留下路径。 */
function stripQueryAndFragment(reference: string): string {
  const cut = reference.search(/[?#]/);
  return cut === -1 ? reference : reference.slice(0, cut);
}

/** 百分号解码；非法转义保留原串，避免整条引用作废。 */
function decodeSafely(reference: string): string {
  if (!reference.includes('%')) return reference;
  try {
    return decodeURIComponent(reference);
  } catch {
    return reference;
  }
}

/** 逐行给出「行首下标 + 行文本」；行尾的 `\r` 会被剥掉，CRLF 文件也能认出围栏。 */
function splitLines(body: string): { start: number; text: string }[] {
  const lines: { start: number; text: string }[] = [];
  let start = 0;
  while (start <= body.length) {
    const newline = body.indexOf('\n', start);
    const text = newline === -1 ? body.slice(start) : body.slice(start, newline);
    lines.push({ start, text: text.endsWith('\r') ? text.slice(0, -1) : text });
    if (newline === -1) break;
    start = newline + 1;
  }
  return lines;
}

/** 找出围栏代码块（``` / ~~~）与 HTML 注释的区间，按起点升序且互不重叠。 */
function findSkipRanges(body: string): SkipRange[] {
  const ranges: SkipRange[] = [];

  let openFence: { marker: string; start: number } | null = null;
  for (const line of splitLines(body)) {
    if (openFence) {
      const close = FENCE_CLOSE.exec(line.text);
      if (close && close[1][0] === openFence.marker[0] && close[1].length >= openFence.marker.length) {
        ranges.push({ start: openFence.start, end: line.start + line.text.length });
        openFence = null;
      }
      continue;
    }
    const open = FENCE_LINE.exec(line.text);
    if (open) openFence = { marker: open[1], start: line.start };
  }
  if (openFence) ranges.push({ start: openFence.start, end: body.length });

  let commentStart = body.indexOf('<!--');
  while (commentStart !== -1) {
    const commentEnd = body.indexOf('-->', commentStart + 4);
    const end = commentEnd === -1 ? body.length : commentEnd + 3;
    ranges.push({ start: commentStart, end });
    commentStart = body.indexOf('<!--', end);
  }

  ranges.sort((left, right) => left.start - right.start);
  const merged: SkipRange[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

/** 区间是否与任何跳过区间相交。 */
function touchesSkipRange(ranges: readonly SkipRange[], start: number, end: number): boolean {
  return ranges.some((range) => start < range.end && end > range.start);
}

/**
 * 收集全部引用（含重复），按出现顺序返回。
 * 对外只暴露去重后的 `scanImageReferences`，正文改写需要每一个出现位置。
 */
function collectImageReferences(body: string): ImageReferencePlacement[] {
  const skipRanges = findSkipRanges(body);
  const found: ImageReferencePlacement[] = [];
  const push = (reference: string, kind: ImageReferencePlacement['kind'], start: number, length: number): void => {
    if (!reference.trim() || length <= 0) return;
    if (touchesSkipRange(skipRanges, start, start + length)) return;
    found.push({ reference, kind, start, length });
  };

  // 一、Markdown 图片。
  MARKDOWN_IMAGE.lastIndex = 0;
  let markdown = MARKDOWN_IMAGE.exec(body);
  while (markdown) {
    const token = markdown[1];
    const position = markdown.index + markdown[0].indexOf(token);
    if (token.startsWith('<') && token.endsWith('>')) {
      push(token.slice(1, -1), 'md', position + 1, token.length - 2);
    } else {
      push(token, 'md', position, token.length);
    }
    markdown = MARKDOWN_IMAGE.exec(body);
  }

  // 二、HTML `<img>` 与非图片标签上的封面属性。
  TAG_PATTERN.lastIndex = 0;
  let tag = TAG_PATTERN.exec(body);
  while (tag) {
    const tagName = tag[1];
    const lowerName = tagName.toLowerCase();
    const attributesText = tag[2];
    const attributesStart = tag.index + 1 + tagName.length;

    TAG_ATTRIBUTE.lastIndex = 0;
    let attribute = TAG_ATTRIBUTE.exec(attributesText);
    while (attribute) {
      const attributeName = attribute[1];
      const doubleQuoted = attribute[2];
      const singleQuoted = attribute[3];
      const value = doubleQuoted ?? singleQuoted ?? '';
      const valueStart = attributesStart + attribute.index + attribute[0].length - value.length - 1;
      if (lowerName === 'img') {
        if (attributeName.toLowerCase() === 'src') push(value, 'html', valueStart, value.length);
      } else if (!NON_IMAGE_TAGS.has(lowerName) && IMAGE_ATTRIBUTES.has(attributeName)) {
        push(value, 'component', valueStart, value.length);
      }
      attribute = TAG_ATTRIBUTE.exec(attributesText);
    }
    tag = TAG_PATTERN.exec(body);
  }

  return found.sort((left, right) => left.start - right.start || left.length - right.length);
}

/**
 * 扫描正文里的图片引用：Markdown、HTML `<img>`、组件封面属性。
 * 结果按出现顺序排列并按引用值去重，围栏代码块与 HTML 注释内的引用不算。
 */
export function scanImageReferences(body: string): ImageReferencePlacement[] {
  const seen = new Set<string>();
  const unique: ImageReferencePlacement[] = [];
  for (const reference of collectImageReferences(body)) {
    if (seen.has(reference.reference)) continue;
    seen.add(reference.reference);
    unique.push(reference);
  }
  return unique;
}

/**
 * 文件名主干：小写、非 `[a-z0-9]` 折成 `-`、合并并去掉首尾 `-`，空则 `image`。
 * 传入时带扩展名也可以，扩展名会先被剥掉（否则 `.jpg` 会变成 `-jpg`）。
 */
export function asciiStem(fileName: string): string {
  const base = posix.basename(fileName);
  const extension = extname(base);
  const withoutExtension = extension ? base.slice(0, base.length - extension.length) : base;
  const stem = withoutExtension
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return stem || 'image';
}

/**
 * 目标文件路径：`<doc.targetDir>/attachments/<doc.slug>/<fileName>`。
 * 不传 `docsRoot` 时返回相对 docs 根的 POSIX 路径，传了就返回绝对路径。
 */
export function resolveTargetPath(doc: MigrationDoc, fileName: string, docsRoot?: string): string {
  const relative = posix.join(doc.targetDir, 'attachments', doc.slug, fileName);
  return docsRoot ? resolvePath(docsRoot, relative) : relative;
}

/** 从文档目录出发解析引用，得到源仓库里的相对路径（POSIX，已折叠 `..`）。 */
function resolveFromDoc(sourcePath: string, reference: string): string {
  const normalized = reference.replace(/\\/g, '/');
  // 以 `/` 开头的引用按源仓库根解析：旧站把站内绝对路径写进正文时仍能找到文件。
  const base = normalized.startsWith('/') ? '' : posix.dirname(sourcePath);
  const relative = normalized.startsWith('/') ? normalized.slice(1) : normalized;
  return posix.normalize(posix.join(base, relative));
}

/** 到底用哪个扩展名：魔数优先，其次源扩展名（`.jpeg` 归一成 `.jpg`），都没有则放弃。 */
function resolveExtension(bytes: Uint8Array, reference: string): string | null {
  const sniffed = sniffImageExtension(bytes);
  if (sniffed) return sniffed;
  const sourceExtension = extname(stripQueryAndFragment(reference)).toLowerCase();
  if (sourceExtension === '.jpeg') return '.jpg';
  if (SAFE_EXTENSION.test(sourceExtension)) return sourceExtension;
  return null;
}

/**
 * 同一目录下的目标文件是否已被占用：内容相同就复用，不同内容才追加 `-<sha6>`。
 * 依次尝试 `<stem>`、`-sha6`、`-sha8`、`-sha12`，最后退回完整 hash，保证绝不覆盖别的图。
 */
function pickTargetName(
  doc: MigrationDoc,
  stem: string,
  extension: string,
  hash: string,
  docsRoot: string,
  fs: AssetFs,
): { targetRelative: string; targetPath: string } {
  const candidates = [stem, `${stem}-${hash.slice(0, 6)}`, `${stem}-${hash.slice(0, 8)}`, `${stem}-${hash.slice(0, 12)}`];
  for (const name of candidates) {
    const targetRelative = resolveTargetPath(doc, `${name}${extension}`);
    const targetPath = resolvePath(docsRoot, targetRelative);
    if (!fs.exists(targetPath)) return { targetRelative, targetPath };
    if (sha256Hex(fs.readFile(targetPath)) === hash) return { targetRelative, targetPath };
  }
  const targetRelative = resolveTargetPath(doc, `${stem}-${hash}${extension}`);
  return { targetRelative, targetPath: resolvePath(docsRoot, targetRelative) };
}

/**
 * 规划一张图片：解析本地路径 → 读文件 → 算 SHA-256 → 校正扩展名 → 选目标文件名。
 *
 * 引用不存在（或本来就是远程 / 缩略图）时返回 `null`，由调用方记 warning。
 * 函数本身无副作用：只读 `fs`，不写盘；同一源文件重复调用会得到同一个计划。
 */
export function planAsset(input: PlanAssetInput): AssetPlan | null {
  const rawReference = input.reference.trim();
  if (!rawReference || isSkippedImage(rawReference)) return null;

  const cleanReference = decodeSafely(stripQueryAndFragment(rawReference));
  const sourceRelative = resolveFromDoc(input.doc.sourcePath, cleanReference);
  const sourcePath = resolvePath(input.sourceRoot, sourceRelative);
  if (!input.fs.exists(sourcePath)) return null;

  const bytes = input.fs.readFile(sourcePath);
  const extension = resolveExtension(bytes, cleanReference);
  if (!extension) return null;

  const hash = sha256Hex(bytes);
  const stem = asciiStem(posix.basename(cleanReference));
  const target = pickTargetName(input.doc, stem, extension, hash, input.docsRoot, input.fs);
  const referenceRelative = `./${posix.relative(input.doc.targetDir, target.targetRelative)}`;

  return {
    sourcePath,
    targetPath: target.targetPath,
    targetRelative: target.targetRelative,
    referenceRelative,
    extension,
    hash,
    bytes: bytes.length,
  };
}

/** 告警前缀：和 components 模块保持同一种形态，便于汇总。 */
function assetWarning(doc: MigrationDoc, message: string): string {
  return `[assets] ${doc.sourcePath}：${message}`;
}

/**
 * 把正文里的本地图片引用改写成 `./attachments/<slug>/<file>`。
 *
 * - 远程引用与 `.thumb.webp` 缩略图原样保留并记 warning；
 * - 找不到的本地图片原样保留并记 warning；
 * - `plans` 按出现顺序去重，同一目标文件只出现一次。
 */
export function migrateDocImages(input: MigrateDocImagesInput): MigrateDocImagesResult {
  const occurrences = collectImageReferences(input.body);
  const plans: AssetPlan[] = [];
  const plansByTarget = new Set<string>();
  const warnings: string[] = [];
  const warned = new Set<string>();
  const planned = new Map<string, AssetPlan | null>();

  const warnOnce = (reference: string, message: string): void => {
    if (warned.has(reference)) return;
    warned.add(reference);
    warnings.push(assetWarning(input.doc, message));
  };

  const planFor = (reference: string): AssetPlan | null => {
    if (planned.has(reference)) return planned.get(reference) ?? null;
    const plan = planAsset({
      reference,
      doc: input.doc,
      sourceRoot: input.sourceRoot,
      docsRoot: input.docsRoot,
      fs: input.fs,
    });
    planned.set(reference, plan);
    if (plan && !plansByTarget.has(plan.targetPath)) {
      plansByTarget.add(plan.targetPath);
      plans.push(plan);
    }
    return plan;
  };

  let body = '';
  let cursor = 0;
  for (const occurrence of occurrences) {
    // 兜底：极端嵌套下两个引用可能重叠，已经走过的位置不再重复替换。
    if (occurrence.start < cursor) continue;
    body += input.body.slice(cursor, occurrence.start);
    const reference = occurrence.reference;
    if (isSkippedImage(reference)) {
      warnOnce(reference, isRemoteReference(reference)
        ? `保留远程图片引用 ${reference}`
        : `保留缩略图引用 ${reference}`);
      body += input.body.slice(occurrence.start, occurrence.start + occurrence.length);
    } else {
      const plan = planFor(reference);
      if (plan) {
        body += plan.referenceRelative;
      } else {
        warnOnce(reference, `找不到本地图片 ${reference}，引用保持原样`);
        body += input.body.slice(occurrence.start, occurrence.start + occurrence.length);
      }
    }
    cursor = occurrence.start + occurrence.length;
  }
  body += input.body.slice(cursor);

  return { body, plans, warnings };
}

/**
 * 落地图片：先 `mkdirp`，目标内容与源内容一致时跳过，因此重复运行写盘次数为 0。
 * 同一个 `targetPath` 只处理一次，顺序由入参决定（确定性）。
 */
export function writeAssets(plans: readonly AssetPlan[], fs: AssetFs): { written: number; skipped: number } {
  const handled = new Set<string>();
  let written = 0;
  let skipped = 0;

  for (const plan of plans) {
    if (handled.has(plan.targetPath)) continue;
    handled.add(plan.targetPath);

    if (!fs.exists(plan.sourcePath)) {
      skipped += 1;
      continue;
    }
    const source = fs.readFile(plan.sourcePath);
    const sourceHash = sha256Hex(source);
    if (fs.exists(plan.targetPath) && sha256Hex(fs.readFile(plan.targetPath)) === sourceHash) {
      skipped += 1;
      continue;
    }
    fs.mkdirp(dirname(plan.targetPath));
    fs.writeFile(plan.targetPath, source);
    written += 1;
  }

  return { written, skipped };
}
