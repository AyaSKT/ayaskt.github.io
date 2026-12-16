import path from 'node:path';
import { slug } from 'github-slugger';

/** 文档根目录，相对仓库根；所有路由都从这棵目录树推导。 */
export const DOCS_CONTENT_DIR = 'src/content/docs';

const DOCS_MARKERS = [`${DOCS_CONTENT_DIR}/`, '/docs/', 'docs/'] as const;
const MARKDOWN_EXTENSION = /\.mdx?$/i;
const PROTOCOL = /^[a-zA-Z][a-zA-Z\d+.-]*:/;

/**
 * 统一成 POSIX 风格、去掉 `./` 前导与 docs 目录前缀的仓库相对路径。
 * 绝对路径只保留 docs 根之后的部分。
 */
export function normalizeSourcePath(source: string): string {
  let value = String(source ?? '').replace(/\\/g, '/').trim();
  if (!value) return '';
  for (const marker of DOCS_MARKERS) {
    const index = value.indexOf(marker);
    if (index !== -1) {
      value = value.slice(index + marker.length);
      break;
    }
  }
  return value.replace(/^(?:\.\/)+/, '').replace(/^\/+/, '');
}

/** 源文件路径 → 站点路由（不含 `/docs` 前缀），逐段使用 github-slugger 规范化。 */
export function sourceToRoute(source: string): string {
  const normalized = normalizeSourcePath(source);
  if (!normalized) return '';
  const segments = normalized
    .replace(MARKDOWN_EXTENSION, '')
    .split('/')
    .map((segment) => segment.trim())
    .filter((segment) => segment && segment !== '.')
    .map((segment) => slug(segment))
    .filter(Boolean);
  if (segments[segments.length - 1] === 'index') segments.pop();
  return segments.join('/');
}

/** 路由 → 站点 URL；根目录索引页对应 `/docs`。 */
export function docHref(route: string): string {
  const clean = String(route ?? '').replace(/^\/+/, '').replace(/\/+$/, '');
  return clean ? `/docs/${clean}` : '/docs';
}

/**
 * 把相对 `.md` / `.mdx` 互链解析成 `/docs/...`。
 * 保留 query 与 hash 原文，避免二次编码；外链、纯锚点、根路径与静态资源返回 null。
 */
export function resolveDocLink(currentFilePath: string, rawHref: string, docsRootAbs: string): string | null {
  const href = String(rawHref ?? '').trim();
  if (!href || href.startsWith('//') || href.startsWith('/') || href.startsWith('#')) return null;
  if (PROTOCOL.test(href)) return null;

  const hashIndex = href.indexOf('#');
  const hash = hashIndex === -1 ? '' : href.slice(hashIndex);
  const beforeHash = hashIndex === -1 ? href : href.slice(0, hashIndex);
  const queryIndex = beforeHash.indexOf('?');
  const query = queryIndex === -1 ? '' : beforeHash.slice(queryIndex);
  const pathname = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  if (!pathname || !MARKDOWN_EXTENSION.test(pathname)) return null;

  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // 非法转义按原文解析。
  }

  const root = path.resolve(docsRootAbs);
  const current = path.isAbsolute(currentFilePath)
    ? currentFilePath
    : path.resolve(root, normalizeSourcePath(currentFilePath));
  const target = path.resolve(path.dirname(current), decoded);
  const relative = path.relative(root, target).replace(/\\/g, '/');
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;

  return `${docHref(sourceToRoute(relative))}${query}${hash}`;
}
