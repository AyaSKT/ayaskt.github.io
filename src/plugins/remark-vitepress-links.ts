import path from 'node:path';
import type { Root } from 'mdast';
import type { VFile } from 'vfile';
import { visit } from 'unist-util-visit';
import { DOCS_CONTENT_DIR, resolveDocLink } from '../lib/doc-routes';

/** `src/content/docs/` 在绝对路径里的定界片段。 */
const DOCS_MARKER = `/${DOCS_CONTENT_DIR}/`;

/**
 * 由当前文件路径反推 docs 根的绝对路径。
 * 找不到标记（例如测试里传了仓库相对路径）时退回 `cwd + DOCS_CONTENT_DIR`。
 */
export function docsRootOf(filePath: string): string {
  const normalized = String(filePath ?? '').replace(/\\/g, '/');
  const index = normalized.indexOf(DOCS_MARKER);
  if (index !== -1) return path.resolve(normalized.slice(0, index + DOCS_MARKER.length - 1));
  return path.resolve(process.cwd(), DOCS_CONTENT_DIR);
}

/**
 * 把 mdast 里的相对 `.md` / `.mdx` 互链改写成 `/docs/...`，query 与 hash 原样保留。
 *
 * 依赖 `file.path`（Astro 6 提供）定位当前文档；外链、纯锚点、图片与非 md 资源
 * 由 `resolveDocLink` 直接返回 `null`，这里不做兜底猜测。带 `data` 的节点
 * （`remark-directive` 生成、带自定义 hName/hProperties）不参与改写，避免破坏指令输出。
 */
export default function remarkVitepressLinks() {
  return (tree: Root, file: VFile) => {
    const source = typeof file?.path === 'string' ? file.path : '';
    if (!source) return;
    const docsRoot = docsRootOf(source);

    visit(tree, (node) => {
      if (node.type !== 'link' && node.type !== 'definition') return;
      if (node.data && Object.keys(node.data).length > 0) return;
      if (typeof node.url !== 'string' || !node.url) return;
      try {
        const rewritten = resolveDocLink(source, node.url, docsRoot);
        if (rewritten) node.url = rewritten;
      } catch {
        // 单条链接解析失败不影响整篇文档。
      }
    });
  };
}
