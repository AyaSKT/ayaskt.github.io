/**
 * 编译期图片归一：把「看起来像站内地址」的栅格图改成 Astro 能导入的相对路径。
 *
 * 三类来源统一收敛成标准 mdast `image`：
 * - `image` 节点：根相对地址（`/images/...`、`/syntax/...`）改写成相对当前文档目录的 POSIX 路径；
 * - `imageReference` 节点：定义里的地址可解析时就地展开成 `image`，definition 本身不动；
 * - `.md` 的 `html` 节点与 `.mdx` 的 `mdxJsxFlowElement` / `mdxJsxTextElement`：只处理「单张图 + 纯静态属性」，
 *   其余复杂标记原样保留。
 *
 * 本插件注册在用户 remark 插件列表里，而 Astro 的内置 `remarkCollectImages` 固定排在全部用户插件之后
 * （`@astrojs/markdown-remark` 的 createMarkdownProcessor 与 `@astrojs/mdx` 的 getRemarkPlugins 都是
 * `...remarkPlugins, remarkCollectImages`），因此这里的改写会被收集、交给 Sharp 在编译期转 webp。
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Properties } from 'hast';
import type { Definition, Image, Root, RootContent } from 'mdast';
import { visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

/** 可参与编译期优化的栅格扩展名；svg 与 gif 明确不在其中。 */
const OPTIMIZABLE_EXTENSION = /\.(?:png|jpe?g|jfif|bmp|tiff?|avif|webp)$/i;

/** 非本地文件地址：任意协议（http:、https:、data:、mailto:）、协议相对与纯锚点。 */
const NON_LOCAL = /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i;

/** 只接受单个 `<img>`、`<p><img></p>` 与仅含一张图的 `<figure><img></figure>`。 */
const HTML_IMAGE_SHAPES: readonly RegExp[] = [
  /^<img\b([^>]*)>$/i,
  /^<p\b[^>]*>\s*<img\b([^>]*)>\s*<\/p>$/i,
  /^<figure\b[^>]*>\s*<img\b([^>]*)>\s*<\/figure>$/i,
];

/** 标签内属性：双引号、单引号与裸值三种写法，属性名只认第一次出现。 */
const ATTRIBUTE_PATTERN = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/g;

/** 由 src/alt/title 之外的静态属性构成；`class` 归一成 `className`。 */
type StaticAttributes = Map<string, string | true>;

/** 结构化的 MDX JSX 节点（mdast 类型里没有，按字段做结构化判断）。 */
interface JsxLike {
  type: string;
  name?: string | null;
  attributes?: { type?: string; name?: string; value?: unknown }[];
  children?: unknown[];
  data?: Record<string, unknown> | undefined;
}

/** 只用到 type / children 两个字段的父节点视图。 */
interface ParentLike {
  type: string;
  children: RootContent[];
}

export interface RemarkLocalImagesOptions {
  /** 仓库根目录，默认取进程工作目录；根相对地址始终被限制在它内部。 */
  projectRoot?: string;
}

/** 百分号解码：非法转义保留原串，避免一条坏地址作废整篇文档。 */
function decodeSafely(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** 目标路径是否仍在根目录内（含根目录自身）。 */
function isInside(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return relative === ''
    || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

/** 真实存在的普通文件才算命中，目录与断链一律当作没找到。 */
function isFile(target: string): boolean {
  try {
    return fs.statSync(target).isFile();
  } catch {
    return false;
  }
}

/** 统一成 POSIX 分隔符，写进 Markdown 的地址不出现反斜杠。 */
function toPosix(value: string): string {
  return value.replace(/\\/g, '/');
}

/** 补上显式 `./`，让 Vite 把相对地址当文件而不是包名解析。 */
function withDotPrefix(value: string): string {
  return value.startsWith('.') ? value : `./${value}`;
}

/** `src/assets` 里图片的站内根前缀：`/images/...` 只认 `src/assets/images` 这一处。 */
const IMAGE_ROOT_PREFIX = 'images/';

/** 一个根相对地址的候选落点：`base` 是允许它的根目录，候选必须留在 `base` 内部。 */
interface RootCandidate {
  base: string;
  target: string;
}

/**
 * 根相对地址的候选落点，按约定顺序查找：
 * `/images/<name>` → `src/assets/images/<name>`；
 * 其余 → `src/assets/<stripped>` → `src/assets/images/<stripped>` → `src/content/docs/<stripped>`。
 *
 * 每个候选按自己的根目录单独校验越界，`/images/../syntax/...` 这类写法因此不会借道
 * 另一个候选根目录命中文件。
 */
function rootCandidates(stripped: string, projectRoot: string): RootCandidate[] {
  const assets = path.resolve(projectRoot, 'src/assets');
  const images = path.resolve(projectRoot, 'src/assets/images');
  const docs = path.resolve(projectRoot, 'src/content/docs');
  const pairs: [string, string][] = stripped.startsWith(IMAGE_ROOT_PREFIX)
    ? [[images, stripped.slice(IMAGE_ROOT_PREFIX.length)]]
    : [[assets, stripped], [images, stripped], [docs, stripped]];
  return pairs
    .map(([base, rest]) => ({ base, target: path.resolve(base, rest) }))
    .filter(({ base, target }) => isInside(base, target));
}

/**
 * 解析单个图片地址：命中真实存在的本地栅格图时返回改写后的地址，否则返回 null。
 *
 * - 相对地址（`./`、`../` 或无前导斜杠）相对 `filePath` 所在目录校验，存在则补 `./` 后原样返回；
 * - 根相对地址（`/` 开头且非 `//`）按 `rootCandidates` 依次查找，命中后改写成相对 `filePath` 目录的 POSIX 路径。
 */
export function resolveLocalImageUrl(
  url: string,
  filePath: string,
  projectRoot: string = process.cwd(),
): string | null {
  const raw = String(url ?? '').trim();
  if (!raw || NON_LOCAL.test(raw)) return null;
  // 带查询串或 `#` 片段的地址由运行时处理，编译期无法把参数交给文件导入。
  if (raw.includes('?') || raw.includes('#')) return null;

  const decoded = decodeSafely(raw);
  if (!OPTIMIZABLE_EXTENSION.test(decoded)) return null;

  const root = path.resolve(projectRoot);
  const directory = path.dirname(path.resolve(filePath));

  if (!decoded.startsWith('/')) {
    const candidate = path.resolve(directory, decoded);
    if (!isInside(root, candidate) || !isFile(candidate)) return null;
    return withDotPrefix(toPosix(decoded));
  }

  const stripped = decoded.replace(/^\/+/, '');
  const target = rootCandidates(stripped, root).find(({ target: candidate }) => isFile(candidate));
  if (!target) return null;
  return withDotPrefix(toPosix(path.relative(directory, target.target)));
}

/** 解析 HTML 里的 `class="a b"` 一类静态属性。 */
function parseHtmlAttributes(source: string): StaticAttributes {
  const attributes: StaticAttributes = new Map();
  for (const match of source.matchAll(ATTRIBUTE_PATTERN)) {
    const name = (match[1] ?? '').toLowerCase();
    if (!name || attributes.has(name)) continue;
    const value = match[2] ?? match[3] ?? match[4];
    attributes.set(name, value === undefined ? true : value);
  }
  return attributes;
}

/**
 * 解析 MDX JSX 属性：出现 spread 或任何表达式属性时返回 null，交给调用方跳过。
 * `className` 与 `class` 都归一成 `class`，后续按同一套规则落成 hast properties。
 */
function parseJsxAttributes(attributes: JsxLike['attributes']): StaticAttributes | null {
  const parsed: StaticAttributes = new Map();
  for (const attribute of attributes ?? []) {
    if (attribute?.type !== 'mdxJsxAttribute') return null;
    const name = String(attribute.name ?? '').trim();
    if (!name) return null;
    if (typeof attribute.value === 'string') {
      parsed.set(name === 'className' ? 'class' : name, attribute.value);
    } else if (attribute.value === null || attribute.value === undefined) {
      parsed.set(name, true);
    } else {
      return null;
    }
  }
  return parsed;
}

/** src/alt/title 之外的全部静态属性转成 hast properties。 */
function staticProperties(attributes: StaticAttributes): Properties {
  const properties: Properties = {};
  for (const [name, value] of attributes) {
    if (name === 'src' || name === 'alt' || name === 'title') continue;
    if (value === true) {
      properties[name] = true;
      continue;
    }
    if (name === 'class') {
      const tokens = value.split(/\s+/).filter(Boolean);
      if (tokens.length > 0) properties.className = tokens;
      continue;
    }
    properties[name] = value;
  }
  return properties;
}

/** 统一构造 mdast image：静态属性放 `data.hProperties`，交给 remark-rehype 落成标签属性。 */
function createImage(
  url: string,
  alt: string,
  title: string | undefined,
  properties: Properties,
): Image {
  const image: Image = { type: 'image', url, alt };
  if (title) image.title = title;
  if (Object.keys(properties).length > 0) image.data = { hProperties: properties };
  return image;
}

/** 块级父容器：只有它们需要补一层段落，其余（段落、标题、链接、强调、表格单元格……）原地替换。 */
const BLOCK_CONTAINERS = new Set([
  'root',
  'blockquote',
  'listItem',
  'containerDirective',
  'mdxJsxFlowElement',
]);

/** 块级位置补一层段落，行内位置原地替换。 */
function replaceChildren(siblings: RootContent[], index: number, image: Image, block: boolean): void {
  siblings[index] = block ? { type: 'paragraph', children: [image] } : image;
}

/** 从单个 HTML 片段里取出一张图；不是「单纯单图」时返回 null。 */
function parseHtmlImage(value: string): {
  src: string;
  alt: string;
  title: string | undefined;
  properties: Properties;
} | null {
  const source = value.trim();
  for (const shape of HTML_IMAGE_SHAPES) {
    const match = shape.exec(source);
    if (!match) continue;
    // 自闭合的尾斜杠先剥掉：`<img src=./a.png/>` 的裸值写法会把斜杠一起吞进 src。
    const attributes = parseHtmlAttributes((match[1] ?? '').replace(/\/\s*$/, ''));
    const src = attributes.get('src');
    if (typeof src !== 'string' || !src.trim()) return null;
    const alt = attributes.get('alt');
    const title = attributes.get('title');
    return {
      src: src.trim(),
      alt: typeof alt === 'string' ? alt : '',
      title: typeof title === 'string' ? title : undefined,
      properties: staticProperties(attributes),
    };
  }
  return null;
}

/**
 * 图片地址归一插件。
 *
 * 依次处理 `image`、`imageReference`、`.md` 的 `html` 与 `.mdx` 的 JSX `img`：
 * 能落到真实文件上的才改写，其余一律保持作者原文。
 */
export default function remarkLocalImages(options: RemarkLocalImagesOptions = {}) {
  return (tree: Root, file: VFile) => {
    const filePath = typeof file?.path === 'string' ? file.path : '';
    if (!filePath) return;
    const projectRoot = path.resolve(options.projectRoot ?? process.cwd());

    // 先收集定义表：imageReference 展开只读取它，definition 节点本身保持原样。
    const definitions = new Map<string, { url: string; title: string | undefined }>();
    visit(tree, 'definition', (node: Definition) => {
      if (!definitions.has(node.identifier)) {
        definitions.set(node.identifier, { url: node.url, title: node.title ?? undefined });
      }
    });

    visit(tree, (node, index, parent) => {
      if (!parent || index === undefined) return;
      const container = parent as unknown as ParentLike;
      const siblings = container.children;
      // 段落与标题里是行内位置；其余容器按块级补一层段落，避免出现非法的 mdast 结构。
      // 块级容器里补一层段落才合法；段落、标题、链接、强调等行内容器原地替换。
      const block = BLOCK_CONTAINERS.has(container.type);
      const nodeType: string = node.type;

      if (node.type === 'image') {
        const next = resolveLocalImageUrl(node.url, filePath, projectRoot);
        if (next) node.url = next;
        return;
      }

      if (node.type === 'imageReference') {
        const definition = definitions.get(node.identifier);
        if (!definition) return;
        const next = resolveLocalImageUrl(definition.url, filePath, projectRoot);
        if (!next) return;
        replaceChildren(
          siblings,
          index,
          createImage(next, node.alt ?? '', definition.title, {}),
          block,
        );
        return;
      }

      if (node.type === 'html') {
        const parsed = parseHtmlImage(node.value);
        if (!parsed) return;
        const next = resolveLocalImageUrl(parsed.src, filePath, projectRoot);
        if (!next) return;
        replaceChildren(
          siblings,
          index,
          createImage(next, parsed.alt, parsed.title, parsed.properties),
          block,
        );
        return;
      }

      if (nodeType !== 'mdxJsxFlowElement' && nodeType !== 'mdxJsxTextElement') return;
      const jsx = node as unknown as JsxLike;
      if (jsx.name !== 'img') return;
      // 带自定义 data 的节点多半是别的插件生成的，不碰。
      if (jsx.data && Object.keys(jsx.data).length > 0) return;
      if (jsx.children && jsx.children.length > 0) return;
      const attributes = parseJsxAttributes(jsx.attributes);
      if (!attributes) return;
      const src = attributes.get('src');
      if (typeof src !== 'string' || !src.trim()) return;
      const next = resolveLocalImageUrl(src.trim(), filePath, projectRoot);
      if (!next) return;
      const alt = attributes.get('alt');
      const title = attributes.get('title');
      replaceChildren(
        siblings,
        index,
        createImage(
          next,
          typeof alt === 'string' ? alt : '',
          typeof title === 'string' ? title : undefined,
          staticProperties(attributes),
        ),
        block,
      );
    });
  };
}
