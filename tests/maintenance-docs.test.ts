import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';

const root = new URL('../', import.meta.url);
const folder = new URL('docs/maintenance/', root);
const { scripts } = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const files = [
  new URL('AGENTS.md', root),
  ...(await readdir(folder)).filter(name => name.endsWith('.md')).map(name => new URL(name, folder)),
];

// 仅检查真正的文档链接和 npm 脚本，允许示例提及尚不存在的课程或文件。
for (const file of files) {
  test(`维护指南的本地链接和 npm 命令有效 · ${file.href.slice(root.href.length)}`, async () => {
    const tree = unified().use(remarkParse).use(remarkGfm).parse(await readFile(file, 'utf8'));
    const links = new Set<string>();
    visit(tree, node => {
      if (node.type === 'link' || node.type === 'image' || node.type === 'definition') {
        const target = new URL(node.url, file);
        if (target.protocol === 'file:') links.add(target.href);
      }
      if (node.type === 'inlineCode' || node.type === 'code') {
        for (const [, name] of node.value.matchAll(/\bnpm run ([\w:-]+)/g)) {
          assert.ok(Object.hasOwn(scripts, name), `package.json 缺少脚本 ${name}`);
        }
      }
    });
    for (const href of links) await access(new URL(href));
  });
}
