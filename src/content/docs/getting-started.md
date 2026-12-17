---
title: 快速入门
description: 认识站点定位、莫奈动态配色与中文排版约定，并用三条命令跑通本地开发。
section: guide
category: 快速入门
order: 1
badge: Start
updatedAt: 2026-12-15
math: true
---

## 站点定位

Ayaskt Workspace 面向两类读者：写作者在 `src/content/docs` 下新建一个 Markdown 或 MDX 文件即可发布；读者在站内按分区浏览，检索术语、公式与图表。全站静态输出，没有服务端依赖，首屏只传输当前文档的 HTML 与按需水合的客户端脚本。

内容与呈现严格分离：

- frontmatter 描述元数据（标题、摘要、分区、分类、排序、徽标），由 `src/content.config.ts` 的 zod schema 校验；
- 正文只写 Markdown、指令块、公式与 Mermaid，不直接操作 CSS；
- 颜色、圆角、动效全部来自设计 token，正文中不出现手写色值。

这种分离带来一个直接好处：改版只需要替换 token 与组件样式，几百篇已发布文档的正文不必回改。

## 莫奈动态色体系

配色在 Ayaskt Workspace 中不是一套固定主题，而是一组可组合的意图。站点提供六个莫奈色板（吉维尼睡莲、睡莲池绿、晨雾海蓝、日出印象、暮光蔷薇、日本桥青）、四套配色算法（表现力、经典、雾感、鲜明），每套算法再按浅色/深色与三档对比度展开：

$$
N_{\text{scheme}} = 6 \times 4 \times 2 \times 3 = 144
$$

调色板在运行时由 Material Color Utilities 计算，写入 `:root` 的 `--md-sys-color-*` 自定义属性。组件永远只引用变量名，因此换色板时样式表一行不改：

| token | 语义 | 典型用途 |
| --- | --- | --- |
| `--md-sys-color-primary` | 主色 | 链接、选中标签、强调图标 |
| `--md-sys-color-primary-container` | 主色容器 | 徽标、结论底色 |
| `--md-sys-color-surface-container-lowest` … `-highest` | 五级层次 | 页面、卡片、代码块、提示块 |
| `--md-sys-color-outline-variant` | 弱分隔线 | 表格行、折叠块描边 |

对比度档位不是视觉效果，而是可访问性约束。按 WCAG 的判定方式，正文与背景的相对亮度需满足：

$$
\frac{L_1 + 0.05}{L_2 + 0.05} \ge 4.5
$$

其中 $L_1$ 是较亮颜色的相对亮度、$L_2$ 是较暗颜色的相对亮度。高对比档位进一步拉开前景与背景的亮度差，正文的可读性随之提高，代价是同色系层次被压缩得更紧。

## 排版与公式

三套字体随构建产物自托管，页面不会向外部字体服务发起请求：

- 正文使用 `--md-sys-typescale-font-plain`（Noto Sans SC），中文与拉丁字母共用同一套字重与行高；
- 标题、定理与引用使用 `--md-sys-typescale-font-editorial`（Noto Serif SC），形成编辑感；
- 代码与公式标注使用 `--md-sys-typescale-font-mono`（Noto Sans Mono）。

每篇文档的阅读时长由汉字数与西文词数估算，取整数分：

$$
T \approx \left\lceil \frac{N}{300} + \frac{M}{200} \right\rceil
$$

公式由 KaTeX 在构建期渲染，字体随构建产物自托管，运行时不向任何 CDN 请求资源。行内公式写作 `$a^2 + b^2 = c^2$`，得到 $a^2 + b^2 = c^2$；块级公式则要求两个 `$$` 各自独占一行，公式写在中间：

$$
\int_{-\infty}^{+\infty} e^{-x^2}\dd x = \sqrt{\pi}
$$

## 本地开发

三条命令覆盖日常流程：`dev` 启动带热更新的开发服务器，`build` 产出静态站点，`preview` 在本地预览构建结果。

:::code-group
```bash title="npm"
npm run dev
npm run build
npm run preview
```
```bash title="pnpm"
pnpm dev
pnpm build
pnpm preview
```
```bash title="yarn"
yarn dev
yarn build
yarn preview
```
:::

`build` 是最省时的校验时机：frontmatter 字段越界、MDX 标签未闭合、指令块缺少收尾，都会在这一步直接报错，而不是在线上表现为空白区域。

## 从草稿到发布

```mermaid
flowchart TD
  A["新建 md 或 mdx 文件"] --> B["frontmatter schema 校验"]
  B --> C["remark：指令、公式、Mermaid"]
  C --> D["rehype：KaTeX、代码卡片、标题锚点"]
  D --> E{"字段与链接是否合法"}
  E -- "合法" --> F["输出静态页面与搜索索引"]
  E -- "不合法" --> G["构建失败并指出字段"]
  F --> H["ClientRouter 接管站内跳转"]
```

图中的关键约束在于顺序：容器指令必须早于 KaTeX 处理，Mermaid 的围栏代码也必须在生成代码卡片之前替换成占位卡片；顺序颠倒时，公式会退化成一串反斜杠文本，图表则会留在代码块里。发布后的站内跳转由 View Transitions 接管，页面骨架不重建，只替换文档区域。

:::tip[标题与摘要决定检索质量]
搜索按字段加权排序：标题 88、标题树 44、摘要 16、正文 6、分类与徽标 3。用一句话写清“这篇解决什么问题”，比堆叠关键词更容易被正确检索；摘要里出现读者会搜的术语，效果尤其明显。
:::

发布前再确认三件事：导航与侧边栏是否已出现新条目、公式是否按块级语法书写、360px 视口下是否有横向滚动。
