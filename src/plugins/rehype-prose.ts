import type { Element, Root } from 'hast';
import { SKIP, visit } from 'unist-util-visit';
import type { VFile } from 'vfile';
import { addClasses, classList, element } from './markup';

const EXTERNAL_URL = /^https?:\/\//i;
const REL_TOKENS = ['noopener', 'noreferrer'] as const;

/** 正文图片标记：样式表据此把圆角压成直角。 */
const NOTE_IMAGE_CLASS = 'md3-note-image';

/** 组件自绘的封面与头像：自带裁切与圆角，不能被正文样式改写。 */
const COMPONENT_IMAGE_CLASSES = [
  'md3-song-card__cover',
  'md3-lyric-card__cover',
  'md3-course-index__cover',
  'timeline-card__cover',
  'md3-lyric-cover__image',
  'md3-lyric-cover__backdrop-image',
];

/** 兜底识别同族命名：`__cover`、`-cover`、`<name>-cover-frame` 等。 */
const COMPONENT_IMAGE_PATTERN = /(?:^|__)(?:cover|avatar)(?:$|[_-])/;

/** 图片是否属于组件封面/头像。 */
function isComponentImage(classes: string[]): boolean {
  return classes.some(
    (name) => COMPONENT_IMAGE_CLASSES.includes(name) || COMPONENT_IMAGE_PATTERN.test(name),
  );
}

/** 合并 rel：保留作者已有的 token，补上 `noopener noreferrer`。 */
function mergeRel(value: unknown): string[] {
  const tokens = Array.isArray(value)
    ? value.map(String)
    : typeof value === 'string' ? value.split(/\s+/) : [];
  return [...new Set([...tokens.filter(Boolean), ...REL_TOKENS])];
}

/** 表格是否已经处在 `md3-table-wrap` 里（避免重复包裹）。 */
function isWrapped(parent: Root['children'][number] | Root): boolean {
  return parent.type === 'element' && classList(parent as Element).includes('md3-table-wrap');
}

/**
 * 正文增强：
 * 1. 每个 `<table>` 外面套 `<div class="md3-table-wrap">`，横向滚动交给 CSS；
 * 2. 正文 `<img>` 补 `md3-note-image`，样式表据此把圆角压成直角；组件自带的封面/头像类名跳过；
 * 3. `http(s)` 外链补 `target="_blank"`、合并 `rel`、写 `data-external="true"`；
 * 4. 站内链接（`/docs/...`、`#hash`、相对路径）保持原样。
 */
export default function rehypeProse() {
  return (tree: Root, file?: VFile) => {
    // `.mdx` 的 <img> 会被 @astrojs/mdx 换成 <astro-image> 组件的 props，
    // 属性名必须是 JSX 的 class；`.md` 走 hast 字符串化，惯例属性名是 className。
    const isMdx = /\.mdx$/i.test(String(file?.path ?? ''));

    visit(tree, 'element', (node, index, parent) => {
      if (!parent || index === undefined) return;

      if (node.tagName === 'table') {
        if (isWrapped(parent)) return;
        parent.children[index] = element('div', { className: ['md3-table-wrap'] }, [node]);
        // 包裹后子节点数量不变，跳过已处理的表格并在原位置之后继续遍历。
        return [SKIP, index + 1];
      }

      if (node.tagName === 'img') {
        const classes = classList(node);
        if (classes.includes(NOTE_IMAGE_CLASS) || isComponentImage(classes)) return;
        if (isMdx) {
          node.properties.class = [...classes, NOTE_IMAGE_CLASS].join(' ');
          delete node.properties.className;
          return;
        }
        addClasses(node, [NOTE_IMAGE_CLASS]);
        return;
      }

      if (node.tagName !== 'a') return;
      const href = node.properties.href;
      if (typeof href !== 'string' || !EXTERNAL_URL.test(href)) return;
      node.properties.target = '_blank';
      node.properties.rel = mergeRel(node.properties.rel);
      node.properties.dataExternal = 'true';
    });
  };
}
