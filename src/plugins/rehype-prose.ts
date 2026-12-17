import type { Element, Root } from 'hast';
import { EXIT, SKIP, visit } from 'unist-util-visit';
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

function childWithClass(parent: Element, name: string) {
  return parent.children.find((child): child is Element => child.type === 'element' && classList(child).includes(name));
}

/**
 * KaTeX 每个 base 用 strut 标注相对基线的高度和深度。独立公式不折行，
 * 同一行取各自最大值，并保留 KaTeX_Main 的最小行盒。只用作屏外占位，
 * 进入视口后浏览器会记住实测高度。多行和未知结构交还给浏览器排版。
 */
function reserveMathSpace(display: Element, math: Element) {
  const html = childWithClass(math, 'katex-html');
  if (!html?.children.length || display.properties.style) return;
  let ascent = .875;
  let descent = .375;
  for (const base of html.children) {
    if (base.type !== 'element' || !classList(base).includes('katex-base')) return;
    const style = childWithClass(base, 'katex-strut')?.properties.style;
    if (typeof style !== 'string') return;
    const height = /(?:^|;)\s*height:\s*([\d.]+)em/.exec(style);
    if (!height) return;
    const offset = Number(/vertical-align:\s*(-?[\d.]+)em/.exec(style)?.[1] ?? 0);
    ascent = Math.max(ascent, Number(height[1]) + offset);
    descent = Math.max(descent, -offset);
  }
  // .katex 的字号是父级 .katex-display 的 1.21 倍。
  display.properties.style = `contain-intrinsic-block-size:auto ${((ascent + descent) * 1.21).toFixed(3)}em`;
  addClasses(display, ['md3-math-sized']);
}

/** 只对有源码的独立公式输出按钮。图标由样式表共享，页面切换无需再次遍历公式树。 */
function prepareMath(tree: Root) {
  visit(tree, (node, _index, parent) => {
    if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
      if (node.name === 'md3-mindmap' || node.attributes.some((attr) => attr.type === 'mdxJsxAttribute' && (
        attr.name === 'data-no-math-copy' || (['class', 'className'].includes(attr.name)
          && typeof attr.value === 'string' && attr.value.split(/\s+/).includes('md3-mindmap'))
      ))) return SKIP;
      return;
    }
    if (node.type !== 'element') return;
    const classes = classList(node);
    if (classes.includes('katex') || classes.includes('md3-mindmap') || node.tagName === 'md3-mindmap'
      || 'dataNoMathCopy' in node.properties || 'data-no-math-copy' in node.properties) return SKIP;
    if (!classes.includes('katex-display')) return;
    const math = childWithClass(node, 'katex');
    if (!math) return SKIP;
    let hasSource = false;
    let skip = false;
    visit(node, 'element', (part) => {
      if (classList(part).includes('katex-error') || 'dataMathCopy' in part.properties || 'data-math-copy' in part.properties) {
        skip = true;
        return EXIT;
      }
      if (part.tagName === 'annotation' && part.properties.encoding === 'application/x-tex') hasSource = true;
    });
    if (skip || !hasSource) return SKIP;
    if (parent?.type === 'root') reserveMathSpace(node, math);
    node.children.push(element('button', {
      type: 'button',
      className: ['md3-math-copy-btn', 'md3-state-layer'],
      dataMathCopy: '',
      dataMd3Ripple: '',
      ariaLabel: '复制公式 LaTeX',
    }));
    return SKIP;
  });
}

/** 只处理讲义目录标题紧随的列表，普通列表保留 Markdown 原样。 */
function markChapterIndex(list: Element, heading: Root['children'][number] | undefined) {
  if (heading?.type !== 'element' || heading.tagName !== 'h2') return;
  const id = heading.properties.id;
  if (typeof id !== 'string' || (id !== '章节目录' && !id.endsWith('-contents'))) return;
  addClasses(list, ['docs-chapter-index']);

  // 部分导入的目录将目录本身也列为第一条。只移除单独指向自身的链接。
  const first = list.children.find((child) => child.type === 'element');
  if (first?.tagName !== 'li' || first.children.length !== 1) return;
  const link = first.children[0];
  if (link.type !== 'element' || link.tagName !== 'a') return;
  const href = link.properties.href;
  if (href === `#${id}` || href === `#${encodeURIComponent(id)}`) {
    list.children.splice(list.children.indexOf(first), 1);
  }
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
    prepareMath(tree);

    visit(tree, 'element', (node, index, parent) => {
      if (!parent || index === undefined) return;
      if (node.tagName === 'span' && classList(node).includes('katex')) return SKIP;

      if (node.tagName === 'ul' && parent.type === 'root') {
        let previous = index - 1;
        const sibling = parent.children[previous];
        if (sibling?.type === 'text' && !sibling.value.trim()) previous--;
        markChapterIndex(node, parent.children[previous]);
      }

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
