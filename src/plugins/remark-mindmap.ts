/**
 * mindmap 围栏 → `<md3-mindmap>` 卡片。
 *
 * - 与 src/components/mdx/MindMap.astro 保持同步：类名、data 属性、按钮顺序、菜单结构、
 *   图标 path 必须逐项一致，改动请两边一起改；
 * - 只输出纯 HAST：全部经 markup.ts 的 block() / element() 拼装，没有任何 raw 节点，
 *   MDX 管线不会因为内联 HTML 报错；
 * - 导图数据以 JSON 文本塞进 hidden span（绝不做 Base64），浏览器端直接 JSON.parse；
 * - 卡片里不再保留源码原文：渲染失败只在视口内给一行提示，源码不外露。
 */
import type { Properties } from 'hast';
import type { IPureNode } from 'markmap-common';
import type { Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { compileMindMap } from '../lib/mindmap.server';
import { block, element } from './markup';
import { getMindMapTitle } from './remark-code-meta';

/** 单条 path：极少数图标（环形、边框）需要 evenodd 才能挖空。 */
interface IconShape {
  d: string;
  fillRule?: 'evenodd';
}

type IconKey = 'zoomIn' | 'zoomOut' | 'fit' | 'expand' | 'export';

/** 内联图标路径（24×24、fill currentColor），与 MindMap.astro 的 iconShapes 完全一致。 */
const iconShapes: Record<IconKey, IconShape[]> = {
  // 放大镜环 + 手柄 + 加号
  zoomIn: [
    { d: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12Zm0 1.8a4.2 4.2 0 1 0 0 8.4a4.2 4.2 0 1 0 0-8.4Z', fillRule: 'evenodd' },
    { d: 'M15.04 13.76 20.44 19.16 19.16 20.44 13.76 15.04Z M9.1 7h1.8v6h-1.8Z M7 9.1h6v1.8H7Z' },
  ],
  // 放大镜环 + 手柄 + 减号
  zoomOut: [
    { d: 'M10 4a6 6 0 1 0 0 12a6 6 0 1 0 0-12Zm0 1.8a4.2 4.2 0 1 0 0 8.4a4.2 4.2 0 1 0 0-8.4Z', fillRule: 'evenodd' },
    { d: 'M15.04 13.76 20.44 19.16 19.16 20.44 13.76 15.04Z M7 9.1h6v1.8H7Z' },
  ],
  // 四角框 + 四枚指向中心的箭头
  fit: [
    { d: 'M4 4h16v16H4Zm1.7 1.7h12.6v12.6H5.7Z', fillRule: 'evenodd' },
    { d: 'M10.2 6.4h3.6l-1.8 2.4Z M10.2 17.6h3.6l-1.8-2.4Z M6.4 10.2v3.6l2.4-1.8Z M17.6 10.2v3.6l-2.4-1.8Z' },
  ],
  // 全屏四角
  expand: [
    { d: 'M4 9V4h5v1.8H5.8V9Z M14.2 4H20v5h-1.8V5.8H14.2Z M4 15h1.8v3.2H9V20H4Z M18.2 15H20v5h-5v-1.8h3.2Z' },
  ],
  // 下载箭头 + 托盘
  export: [
    { d: 'M12 15.4 5.4 8.8 6.67 7.53 12 12.86 17.33 7.53 18.6 8.8Z M11.1 3.6h1.8v9.3h-1.8Z M4 16.8h1.8v3.4h12.4v-3.4H20v5.2H4Z' },
  ],
};

const exportFormats = [
  { format: 'svg', label: '导出 SVG' },
  { format: 'png', label: '导出 PNG' },
  { format: 'pdf', label: '导出 PDF' },
] as const;

function icon(key: IconKey) {
  return element('svg', { viewBox: '0 0 24 24', fill: 'currentColor', ariaHidden: 'true', focusable: 'false' }, iconShapes[key].map((shape) => (
    element('path', shape.fillRule ? { d: shape.d, fillRule: shape.fillRule } : { d: shape.d })
  )));
}

/** 工具栏按钮：type / class / aria-label 统一，data 属性与 aria 扩展由调用方给出。 */
function toolbarButton(properties: Properties, label: string, iconKey: IconKey) {
  return element('button', {
    type: 'button',
    className: ['md3-mindmap__btn', 'md3-state-layer'],
    ariaLabel: label,
    ...properties,
  }, [icon(iconKey)]);
}

function menuItem(format: string, label: string) {
  return element('button', {
    type: 'button',
    role: 'menuitem',
    className: ['md3-mindmap__menu-item'],
    dataExportFormat: format,
  }, [label]);
}

/** 卡片骨架：每个围栏都重新构建节点，避免不同文档之间共享同一批 hast 对象。 */
function mindmapCard(root: IPureNode, title?: string) {
  const heading = title || '思维导图';
  const actions = element('div', { className: ['md3-mindmap__actions'], role: 'group', ariaLabel: '思维导图操作' }, [
    toolbarButton({ dataMindmapZoomIn: '' }, '放大', 'zoomIn'),
    toolbarButton({ dataMindmapZoomOut: '' }, '缩小', 'zoomOut'),
    toolbarButton({ dataMindmapFit: '' }, '适应视口', 'fit'),
    toolbarButton({ dataMindmapExpand: '' }, '全屏', 'expand'),
    toolbarButton({ dataMindmapExport: '', ariaHaspopup: 'menu', ariaExpanded: 'false' }, '导出', 'export'),
    element('div', { className: ['md3-mindmap__menu'], role: 'menu', dataMindmapMenu: '', hidden: true }, [
      ...exportFormats.map(({ format, label }) => menuItem(format, label)),
    ]),
  ]);

  return block('md3-mindmap', { className: ['md3-mindmap'], dataState: 'idle' }, [], [
    element('header', { className: ['md3-mindmap__header'] }, [
      element('span', { className: ['md3-mindmap__badge'] }, ['MINDMAP']),
      element('span', { className: ['md3-mindmap__title'], dataMindmapTitle: '' }, [heading]),
      actions,
    ]),
    element('div', { className: ['md3-mindmap__viewport'], dataMindmapViewport: '' }, [
      element('svg', { className: ['md3-mindmap__svg'], role: 'img', ariaLabel: heading }, []),
    ]),
    element('span', { hidden: true, dataMindmapTree: '' }, [JSON.stringify(root)]),
  ]);
}

export default function remarkMindmap() {
  return (tree: Root) => {
    // visit 会遍历到 code-group / details 内部，围栏被容器包住时 parent 就是那层容器。
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang?.trim().toLowerCase() !== 'mindmap') return;
      if (index === undefined || !parent) return;

      const title = getMindMapTitle(node.meta);
      // compileMindMap 抛错时直接向上抛：构建期失败优于静默输出空导图。
      const { root } = compileMindMap({ source: node.value, title });
      parent.children[index] = mindmapCard(root, title);
    });
  };
}
