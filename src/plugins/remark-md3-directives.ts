/**
 * 把 containerDirective 渲染成 MD3 组件结构。
 *
 * 四类容器：
 * - callout：info / tip / note / important / warning / danger / caution / theorem / proof
 *   → `<aside class="md3-callout md3-callout--{type}" data-callout="{type}">`
 * - details：原生折叠块 `<details class="md3-details">` + `<summary>` + 正文 `div`
 * - code-group：保留标签页的全部 ARIA 与面板 id，兼容内部嵌套的 Mermaid 卡片
 * - academic：definition / stem / solution（DEFINITION / 题目 / 解答），主体是 `div.md3-academic`，
 *   解答再包一层原生 `details`；头部只有 span 胶囊与标题，不生成 h2/h3，不污染 TOC
 *
 * 只用 mdast / hast 类型，不依赖 Astro 的任何运行时，普通 unified 管线也能复用。
 * 结构化 HTML 一律通过 `markup.ts` 的 `block()`（hName + hProperties + hChildren）表达，
 * 不往树里塞原始 HTML 字符串——MDX 管线会因为 raw 节点报错。
 */
import type {} from 'remark-directive';
import type { Code, Paragraph, Root, RootContent } from 'mdast';
import { SKIP, visit } from 'unist-util-visit';
import type { IconName } from '../lib/icons';
import { iconPaths, iconTransform } from '../lib/icons';
import { block, codeTitle, element, nodeText } from './markup';
import { getMindMapTitle } from './remark-code-meta';

type ContainerDirective = Extract<RootContent, { type: 'containerDirective' }>;

interface CalloutStyle {
  title: string;
  icon: IconName;
}

/** 图标名受 `IconName` 约束，写错会在类型检查阶段暴露。 */
const callouts = {
  note: { title: '注记', icon: 'description' },
  tip: { title: '提示', icon: 'lightbulb' },
  info: { title: '信息', icon: 'info' },
  important: { title: '重要', icon: 'auto_awesome' },
  warning: { title: '警告', icon: 'warning' },
  danger: { title: '危险', icon: 'error' },
  caution: { title: '注意', icon: 'error' },
  theorem: { title: '定理', icon: 'functions' },
  proof: { title: '证明', icon: 'check' },
} as const satisfies Record<string, CalloutStyle>;

type CalloutName = keyof typeof callouts;

const detailsTitle = '展开细节';
const mindMapTitle = 'MindMap';

export default function remarkMd3Directives() {
  return (tree: Root) => {
    let groupCount = 0;

    visit(tree, 'containerDirective', (node, index, parent) => {
      if (index === undefined || !parent) {
        return;
      }

      if (node.name === 'code-group') {
        const group = codeGroup(node, `md3-code-group-${++groupCount}`);
        if (group) {
          parent.children[index] = group;
          // 继续处理替换后的节点，让内部的容器也能展开。
          return [SKIP, index];
        }
        return;
      }

      if (node.name === 'details') {
        parent.children[index] = details(node);
        return [SKIP, index];
      }

      if (node.name === 'definition' || node.name === 'stem' || node.name === 'solution') {
        parent.children[index] = academicBlock(node, node.name as AcademicKind);
        return [SKIP, index];
      }

      if (!Object.hasOwn(callouts, node.name)) {
        return;
      }

      parent.children[index] = callout(node, node.name as CalloutName);
      return [SKIP, index];
    });
  };
}

/* -------------------------------------------------------------------------- */
/* callout                                                                     */
/* -------------------------------------------------------------------------- */

function callout(node: ContainerDirective, name: CalloutName) {
  const style: CalloutStyle = callouts[name];
  const [first, ...rest] = node.children;
  const label = first?.type === 'paragraph' && first.data?.directiveLabel === true ? first : undefined;
  const titleProperties = { className: ['md3-callout__title'] };
  const title = label ?? block('span', titleProperties, [], [{ type: 'text', value: style.title }]);
  if (label) {
    Object.assign(label.data ??= {}, { hName: 'span', hProperties: titleProperties });
  }

  return block('aside', { className: [`md3-callout md3-callout--${name}`], dataCallout: name }, [
    block('div', { className: ['md3-callout__header'] }, [calloutIcon(style.icon), title]),
    block('div', { className: ['md3-callout__body'] }, label ? rest : node.children),
  ]);
}

function calloutIcon(name: IconName) {
  // `IconName` 由 `iconPaths` 的键推导，这里取到的图标一定存在。
  return block('span', { className: ['md3-callout__icon'], ariaHidden: 'true' }, [], [
    element('svg', { viewBox: '0 0 24 24', fill: 'currentColor' }, [
      element('path', { d: iconPaths[name], transform: iconTransform(name) }),
    ]),
  ]);
}

/* -------------------------------------------------------------------------- */
/* details                                                                     */
/* -------------------------------------------------------------------------- */

function details(node: ContainerDirective) {
  const [first, ...rest] = node.children;
  const label = first?.type === 'paragraph' && first.data?.directiveLabel === true ? first : undefined;
  const title = (label ? nodeText(label).trim() : '') || detailsTitle;

  return block('details', { className: ['md3-details'] }, [
    // summary 只承载纯文本标题：hChildren 让行内结构不进入折叠标题。
    block('summary', { className: ['md3-details__summary'] }, [], [{ type: 'text', value: title }]),
    block('div', { className: ['md3-details__body'] }, label ? rest : node.children),
  ]);
}

/* -------------------------------------------------------------------------- */
/* academic：definition / stem / solution                                      */
/* -------------------------------------------------------------------------- */

type AcademicKind = 'definition' | 'stem' | 'solution';

/** 静态文案只是 span 文本，不生成标题元素，因此不会进入 TOC。 */
const academics = {
  definition: 'DEFINITION',
  stem: '题目',
  solution: '解答',
} as const satisfies Record<AcademicKind, string>;

/** 题头的英文微标只做版式节奏，语义已经由「题目」胶囊给出。 */
const stemKicker = 'PROBLEM';

function academicBlock(node: ContainerDirective, kind: AcademicKind) {
  const [first, ...rest] = node.children;
  const label = first?.type === 'paragraph' && first.data?.directiveLabel === true ? first : undefined;
  const kindSpan = block('span', { className: ['md3-academic__kind'] }, [], [
    { type: 'text', value: academics[kind] },
  ]);
  // label 已经作为标题渲染，正文必须丢掉它，否则标题会重复出现。
  const body = label ? rest : node.children;

  if (kind === 'solution') {
    return block('details', { className: ['md3-details', 'md3-academic'], dataAcademic: kind }, [
      block('summary', { className: ['md3-details__summary', 'md3-academic__summary'] }, [
        academicMorphBadge(),
        block('span', { className: ['md3-academic__summary-text'] }, [
          kindSpan,
          ...academicTitle(label, 'md3-academic__title'),
        ]),
        academicStatePill(),
      ]),
      block('div', { className: ['md3-details__body', 'md3-academic__body'] }, body),
    ]);
  }

  if (kind === 'stem') {
    // 题干头部固定两段：先中文胶囊加英文微标组成的微标组，再把题号胶囊推到行尾。
    return block('div', { className: ['md3-academic'], dataAcademic: kind }, [
      block('div', { className: ['md3-academic__header'] }, [
        block('span', { className: ['md3-academic__kicker-group'] }, [
          kindSpan,
          block('span', { className: ['md3-academic__kicker'], ariaHidden: 'true' }, [], [
            { type: 'text', value: stemKicker },
          ]),
        ]),
        ...academicTitle(label, 'md3-academic__label'),
      ]),
      block('div', { className: ['md3-academic__body'] }, body),
    ]);
  }

  // 定义头部只有英文类型胶囊与标题，标题紧随胶囊之后。
  return block('div', { className: ['md3-academic'], dataAcademic: kind }, [
    block('div', { className: ['md3-academic__header'] }, [
      kindSpan,
      ...academicTitle(label, 'md3-academic__title'),
    ]),
    block('div', { className: ['md3-academic__body'] }, body),
  ]);
}

/**
 * 覆写 directiveLabel paragraph 的标签名与 class，返回可直接展开的子节点列表。
 *
 * 只换 hName / hProperties，label 自身仍留在树里，标题中的行内 Markdown 与行内公式
 * 因此保持 AST 结构（不像旧的 `details()` 那样被 `nodeText()` 压平成纯文本）。
 * 空方括号（`:::definition[]`、`:::stem[]`）与不写标题等价：不渲染空标题元素。
 */
function academicTitle(label: Paragraph | undefined, className: string): Paragraph[] {
  if (!label || !nodeText(label).trim()) {
    return [];
  }

  Object.assign(label.data ??= {}, { hName: 'span', hProperties: { className: [className] } });
  return [label];
}

/**
 * 解答的折叠徽标：`expand_more` 的路径是 960 坐标系，需要 iconTransform 缩到 24 视图框里。
 * 闭态圆形、开态圆角方与箭头翻转都由 CSS 形变，summary 里仍然只有一个 span。
 */
function academicMorphBadge() {
  return block('span', { className: ['md3-academic__morph-badge'], ariaHidden: 'true' }, [], [
    element('svg', { viewBox: '0 0 24 24', fill: 'currentColor' }, [
      element('path', { d: iconPaths.expand_more, transform: iconTransform('expand_more') }),
    ]),
  ]);
}

/** 状态胶囊留空：文案由 CSS ::before 依 [open] 切换，闭态「展开解答」、开态「收起解答」。 */
function academicStatePill() {
  return block('span', { className: ['md3-academic__state-pill'], ariaHidden: 'true' });
}

/* -------------------------------------------------------------------------- */
/* code-group                                                                  */
/* -------------------------------------------------------------------------- */

/** 标签标题：mindmap 用思维导图自己的标题，其余沿用代码块标题或语言名。 */
function codeTabTitle(code: Code): string {
  if (code.lang === 'mindmap') {
    return getMindMapTitle(code.meta) ?? mindMapTitle;
  }

  return codeTitle(code.meta ?? '') ?? (code.lang || 'text').toUpperCase();
}

function codeGroup(node: ContainerDirective, id: string) {
  const codes = node.children.filter((child): child is Code => child.type === 'code');
  if (!codes.length) {
    return undefined;
  }

  const tabs = codes.map((code, index) => element('button', {
    type: 'button',
    className: ['md3-code-group__tab'],
    id: `${id}-tab-${index}`,
    role: 'tab',
    ariaControls: [`${id}-panel-${index}`],
    ariaSelected: index === 0 ? 'true' : 'false',
    tabIndex: index === 0 ? 0 : -1,
    dataActive: index === 0 ? 'true' : 'false',
    dataMd3Ripple: '',
  }, [codeTabTitle(code)]));

  let index = 0;
  const panels = node.children.map((child) => {
    if (child.type !== 'code') {
      return child;
    }

    const active = index === 0;
    const panel = block('div', {
      className: ['md3-code-group__panel'],
      id: `${id}-panel-${index}`,
      role: 'tabpanel',
      ariaLabelledBy: [`${id}-tab-${index}`],
      tabIndex: 0,
      dataActive: active ? 'true' : 'false',
      hidden: !active,
    }, [child]);
    index += 1;
    return panel;
  });

  return block('div', { className: ['md3-code-group'], dataCodeGroup: '' }, [
    block('div', { className: ['md3-code-group__tabs'], role: 'tablist', ariaLabel: '代码示例' }, [], [
      ...tabs,
      element('span', { className: ['md3-code-group__indicator'], ariaHidden: 'true' }),
    ]),
    block('div', { className: ['md3-code-group__panels'] }, panels),
  ]);
}
