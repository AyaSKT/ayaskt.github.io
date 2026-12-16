/**
 * GitHub 风格 Alerts：把引用块里的 `> [!NOTE]` 等标记转成 containerDirective。
 *
 * 只做结构改写，不碰视觉：转出来的节点交给 `remark-md3-directives` 渲染成
 * `md3-callout` 卡片。标记后同一行的文字成为 `data.directiveLabel` 的标题段，
 * 其余内联内容、后续段落、公式、代码块原样保留在正文里。
 */
import type {} from 'remark-directive';
import type { Paragraph, PhrasingContent, Root, RootContent } from 'mdast';
import { visit } from 'unist-util-visit';
import { nodeText } from './markup';

type ContainerDirective = Extract<RootContent, { type: 'containerDirective' }>;

/** `[!NOTE]` 之后必须是空白、换行或行尾；大小写不敏感。 */
const alertMarker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?=[ \t\n\r]|$)/i;

export default function remarkAlerts() {
  return (tree: Root) => {
    visit(tree, 'blockquote', (node, index, parent) => {
      if (index === undefined || !parent) {
        return;
      }

      const [first, ...rest] = node.children;
      if (!first || first.type !== 'paragraph') {
        return;
      }

      const head = first.children[0];
      if (!head || head.type !== 'text') {
        return;
      }

      const match = alertMarker.exec(head.value);
      if (!match || !match[1]) {
        return;
      }

      // 剥掉标记，再按第一个换行把「同一行剩余内容」与「后续内容」拆开。
      const afterMarker = head.value.slice(match[0].length);
      const inline: PhrasingContent[] = [];
      const stripped = afterMarker.replace(/^[ \t]+/u, '');
      if (stripped) {
        inline.push({ ...head, value: stripped });
      }
      inline.push(...first.children.slice(1));

      const { line, remaining } = splitAtLineEnd(inline);
      const label: Paragraph | undefined = textOf(line).trim()
        ? { type: 'paragraph', data: { directiveLabel: true }, children: line }
        : undefined;
      const body: Paragraph | undefined = remaining.length > 0
        ? { ...first, children: remaining }
        : undefined;

      const directive: ContainerDirective = {
        type: 'containerDirective',
        name: match[1].toLowerCase(),
        attributes: {},
        children: [...(label ? [label] : []), ...(body ? [body] : []), ...rest],
        position: node.position,
      };

      const siblings = parent.children as unknown as RootContent[];
      siblings[index] = directive;
      return;
    });
  };
}

interface Split {
  /** 标记同一行剩余的内联内容（作为 directiveLabel）。 */
  line: PhrasingContent[];
  /** 后续行的内联内容（留在正文段落里）。 */
  remaining: PhrasingContent[];
}

function splitAtLineEnd(children: PhrasingContent[]): Split {
  const line: PhrasingContent[] = [];

  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (!child) {
      break;
    }

    if (child.type !== 'text') {
      line.push(child);
      continue;
    }

    const at = child.value.indexOf('\n');
    if (at === -1) {
      line.push(child);
      continue;
    }

    const before = child.value.slice(0, at);
    const after = child.value.slice(at + 1);
    if (before) {
      line.push({ ...child, value: before });
    }

    const remaining: PhrasingContent[] = [];
    if (after) {
      remaining.push({ ...child, value: after });
    }
    remaining.push(...children.slice(index + 1));

    return { line, remaining };
  }

  return { line, remaining: [] };
}

/** 内联节点拼成纯文本，只用来判断标题段是否为空。 */
function textOf(children: PhrasingContent[]): string {
  return children.map((child) => nodeText(child)).join('');
}
