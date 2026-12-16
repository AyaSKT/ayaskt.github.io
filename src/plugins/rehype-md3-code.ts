import type { Element, Properties, Root } from 'hast';
import { SKIP, visit } from 'unist-util-visit';
import { iconPaths, iconTransform } from '../lib/icons';
import { addClasses, classList, element } from './markup';

/** `<pre>` 上的状态标记：transformer 同时写 class 与同名属性，两处任一命中即视为开启。 */
function hasFlag(node: Element, name: string): boolean {
  return node.properties[name] !== undefined || classList(node).includes(name);
}

/**
 * 把 Shiki 输出的 `<pre class="astro-code">` 包成 MD3 代码卡片。
 *
 * 标题、行号与行级标记全部由 Shiki transformer（`shiki-vitepress`）写在 `<pre>` 上，
 * 这里只负责搬运：`dataMd3CodeTitle`、`has-line-numbers`、`has-focused-lines`，
 * 外加工具栏、语言角标与复制按钮。复制按钮依赖 `figure > pre > code` 的层级取文本，
 * 因此行号必须由 CSS `::before` 生成，不能进入代码文本。
 */
export default function rehypeMd3Code() {
  return (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'pre' || !classList(node).includes('astro-code') || index === undefined || !parent) return;

      const lang = String(node.properties.dataLanguage ?? 'text');
      const rawTitle = node.properties.dataMd3CodeTitle;
      delete node.properties.dataMd3CodeTitle;
      const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : undefined;
      const lineNumbers = hasFlag(node, 'has-line-numbers');
      const focused = hasFlag(node, 'has-focused-lines');

      const labels = [element('span', { className: ['md3-code-block__lang'] }, [lang.toUpperCase()])];
      if (title) labels.unshift(element('span', { className: ['md3-code-block__title'] }, [title]));

      const properties: Properties = { className: ['md3-code-block'], dataLang: lang };
      if (title) properties.dataMd3CodeTitle = title;

      const figure: Element = element('figure', properties, [
        element('figcaption', { className: ['md3-code-block__toolbar'] }, [
          element('div', { className: ['md3-code-block__labels'] }, labels),
          element('button', { type: 'button', className: ['md3-code-copy', 'md3-state-layer'], dataCodeCopy: '', dataMd3Ripple: '' }, [
            element('span', { className: ['md3-copy-icons'], ariaHidden: 'true' },
              (['content_copy', 'check'] as const).map((icon) =>
                element('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'currentColor', focusable: 'false' }, [
                  element('path', { d: iconPaths[icon], transform: iconTransform(icon) }),
                ]),
              ),
            ),
            '复制',
          ]),
        ]),
        node,
      ]);

      parent.children[index] = figure;
      addClasses(figure, [
        ...(lineNumbers ? ['has-line-numbers'] : []),
        ...(focused ? ['has-focused-lines'] : []),
      ]);
      return SKIP;
    });
  };
}
