import type { Element, ElementContent, Properties } from 'hast';
import type { Blockquote, RootContent } from 'mdast';

export function element(tagName: string, properties: Properties = {}, children: (ElementContent | string)[] = []): Element {
  return {
    type: 'element',
    tagName,
    properties,
    children: children.map((child) => typeof child === 'string' ? { type: 'text', value: child } : child),
  };
}

export function block(tagName: string, hProperties: Properties, children: Blockquote['children'] = [], hChildren?: ElementContent[]): Blockquote {
  return { type: 'blockquote', children, data: { hName: tagName, hProperties, hChildren } };
}

export function nodeText(node: ElementContent | RootContent): string {
  if ('value' in node && typeof node.value === 'string') return node.value;
  return 'children' in node ? node.children.map(nodeText).join('') : '';
}

/** hast 节点的 class 归一化成字符串数组，同时兼容 `className` 与 `class` 两种写法。 */
export function classList(node: Element): string[] {
  const value = node.properties?.className ?? node.properties?.class;
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : [];
}

/** 追加 class 并写回 `className`，避免字符串拼接产生重复 token 或多余空白。 */
export function addClasses(node: Element, names: readonly string[]): void {
  const merged = new Set([...classList(node), ...names.filter(Boolean)]);
  if (!merged.size) return;
  node.properties.className = Array.from(merged);
  delete node.properties.class;
}

/**
 * 从代码块 meta 中取卡片标题，兼容两种写法：
 * `[app.ts]`（VitePress）与 `title="app.ts"`（Shiki 惯例）。
 */
export function codeTitle(meta = ''): string | undefined {
  const title = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')|(?:^|\s)\[([^\]]+)\]/.exec(meta);
  return (title?.[1] ?? title?.[2] ?? title?.[3])?.trim() || undefined;
}
