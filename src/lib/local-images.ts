import type { ImageMetadata } from 'astro';

/**
 * `src/assets` 下的栅格图在编译期一次性收集：键是 `/src/assets/...` 形式的仓库根相对路径。
 * 目录不存在时 Vite 返回空表，因此调用方不需要判空，也不会有构建告警。
 */
const localImageModules = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/**/*.{png,jpg,jpeg,jfif,webp,avif,bmp,tif,tiff}',
  { eager: true },
);

/** 路径 → 图片元数据。 */
const localImages = new Map<string, ImageMetadata>(
  Object.entries(localImageModules).map(([key, module]) => [key, module.default]),
);

/** 三种站内写法都指向 `src/assets`。 */
const ASSET_PREFIXES = ['/src/assets/', '/images/', '/assets/'] as const;

/** 百分号解码：非法转义保留原串，避免整条地址作废。 */
function decodeSafely(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 去掉查询串与片段，只留下可与文件名比较的部分。 */
function stripQuery(value: string): string {
  const cut = value.search(/[?#]/);
  return cut === -1 ? value : value.slice(0, cut);
}

/** 同一个站内地址对应的候选 glob 键，按先精确后回退的顺序排列。 */
function candidateKeys(clean: string): string[] {
  if (clean.startsWith('/src/assets/')) return [clean];
  if (clean.startsWith('/images/')) {
    const rest = clean.slice('/images/'.length);
    return [`/src/assets/images/${rest}`, `/src/assets/${rest}`];
  }
  if (clean.startsWith('/assets/')) {
    const rest = clean.slice('/assets/'.length);
    return [`/src/assets/${rest}`, `/src/assets/images/${rest}`];
  }
  return [];
}

/**
 * 站内图片地址收敛成 `ImageMetadata`：`/images/...`、`/assets/...`、`/src/assets/...`
 * 能对上 `src/assets` 里的真实文件时返回图片元数据，其余（外链、data:、缺文件）原样返回。
 */
export function resolveLocalImage(source: ImageMetadata | string): ImageMetadata | string {
  if (typeof source !== 'string') return source;
  const raw = source.trim();
  if (!raw || !ASSET_PREFIXES.some((prefix) => raw.startsWith(prefix))) return source;

  const cleanPath = stripQuery(raw);
  if (!cleanPath || !ASSET_PREFIXES.some((prefix) => cleanPath.startsWith(prefix))) return source;

  // 解码前后的两种写法都试一次，文件名本身带百分号时也能命中。
  for (const candidate of new Set([decodeSafely(cleanPath), cleanPath])) {
    for (const key of candidateKeys(candidate)) {
      const image = localImages.get(key);
      if (image) return image;
    }
  }
  return source;
}
