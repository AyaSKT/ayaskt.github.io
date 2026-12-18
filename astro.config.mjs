// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { rehypeHeadingIds, unified } from '@astrojs/markdown-remark';
import rehypeKatex from 'rehype-katex';
import remarkDirective from 'remark-directive';
import remarkMath from 'remark-math';
import { katexOptions } from './src/config/math.ts';
import rehypeHeadingAnchors from './src/plugins/rehype-heading-anchors.ts';
import rehypeMd3Code from './src/plugins/rehype-md3-code.ts';
import rehypeProse from './src/plugins/rehype-prose.ts';
import remarkAlerts from './src/plugins/remark-alerts.ts';
import remarkCodeMeta from './src/plugins/remark-code-meta.ts';
import remarkDocTitle from './src/plugins/remark-doc-title.ts';
import remarkHeadingIds from './src/plugins/remark-heading-ids.ts';
import remarkMd3Directives from './src/plugins/remark-md3-directives.ts';
import remarkLocalImages from './src/plugins/remark-local-images.ts';
import remarkMermaid from './src/plugins/remark-mermaid.ts';
import remarkMindmap from './src/plugins/remark-mindmap.ts';
import remarkVitepressLinks from './src/plugins/remark-vitepress-links.ts';
import remarkVitepressSyntax from './src/plugins/remark-vitepress-syntax.ts';
import shikiVitepress from './src/plugins/shiki-vitepress.ts';
import { tsImport } from 'tsx/esm/api';

// Material 依赖包含无扩展名的 ESM 路径，配置加载早于 Vite 的 ssr.noExternal。
const { buildPalettes } = await tsImport('./src/plugins/build-palettes.ts', import.meta.url);

export default defineConfig({
  output: 'static',
  // 开发时悬停预取会触发 MDX 编译，挤占真正的切页请求。静态站仍使用默认预取。
  prefetch: process.env.NODE_ENV === 'development' ? false : undefined,
  // 启用 MDX 静态子树折叠（optimize: true）：把 KaTeX 公式等纯静态 HTML 折为 Fragment set:html，
  // 避免 70+ 篇含海量公式的 .mdx 展开成百万级 JSX AST 节点导致 Rollup 构建期 OOM。
  integrations: [mdx({ optimize: true }), react(), {
    name: 'lab-controls',
    hooks: {
      'astro:config:setup'({ addClientDirective }) {
        addClientDirective({ name: 'lab', entrypoint: new URL('./src/scripts/lab/hydrate.ts', import.meta.url) });
      },
    },
  }],
  // 图片服务显式锁定为 Sharp：service 只接受 `entrypoint` 与自由表单 `config`（见 astro 的
  // core/config/schemas/base.js），这里只写 entrypoint，编码参数全部沿用 Sharp 默认值。
  image: {
    service: { entrypoint: 'astro/assets/services/sharp' },
  },
  vite: {
    plugins: [tailwindcss()],
    // 构建时生成所有预设配色。常规切换无需加载 Material 色彩计算库。
    define: { __MD3_PRESETS__: JSON.stringify(buildPalettes()) },
    // 这些依赖来自 Astro 页面脚本，首次访问才发现会让 Vite 重载并使已请求的模块过期。
    optimizeDeps: {
      include: [
        '@material/material-color-utilities',
        '@paper-design/shaders',
        'mermaid',
        'astro/virtual-modules/transitions-router.js',
        'astro/virtual-modules/transitions-types.js',
        'astro/virtual-modules/transitions-events.js',
        'astro/virtual-modules/transitions-swap-functions.js',
      ],
    },
    ssr: {
      noExternal: ['@material/material-color-utilities'],
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  },
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: {
      themes: { light: 'material-theme-lighter', dark: 'material-theme-darker' },
      defaultColor: false,
      wrap: false,
      transformers: [shikiVitepress()],
    },
    processor: unified({
      // Directive containers expand first so mermaid fences stay inside their tab panel.
      // VitePress syntax runs after remark-directive on purpose: the standard `:::name[label]`
      // form is still taken by remark-directive, while `::: name 标题` falls through to it.
      remarkPlugins: [
        remarkMath,
        remarkDirective,
        remarkVitepressSyntax,
        remarkHeadingIds,
        remarkDocTitle,
        remarkVitepressLinks,
        remarkAlerts,
        remarkCodeMeta,
        remarkMd3Directives,
        remarkMermaid,
        // Mindmap fences compile to <md3-mindmap> before Shiki sees them, so `mindmap`
        // never reaches the unknown-language fallback.
        remarkMindmap,
        // 图片地址归一放在用户插件末尾：前面的语法插件先展开完，再把站内图片改成相对路径。
        // Astro 内置的 remarkCollectImages 固定排在全部用户插件之后（.md 见
        // @astrojs/markdown-remark 的 createMarkdownProcessor，.mdx 见 @astrojs/mdx 的
        // getRemarkPlugins：`...remarkPlugins, remarkCollectImages`），所以 .md 与 .mdx
        // 两条链路都会收集到改写后的路径，并由 Sharp 在编译期转成 webp。
        remarkLocalImages,
      ],
      // Heading ids are collected from the raw heading text before KaTeX renders inline math;
      // rehypeProse reads KaTeX struts and annotations to produce intrinsic sizes and copy buttons.
      rehypePlugins: [
        rehypeHeadingIds,
        rehypeMd3Code,
        [rehypeKatex, katexOptions],
        rehypeProse,
        rehypeHeadingAnchors,
      ],
    }),
  },
});
