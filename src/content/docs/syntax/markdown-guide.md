---
title: Markdown 语法手册
description: 一份可直接照抄的写作手册：frontmatter、七种提示块、行标记、混合代码组与公式宏。
section: syntax
category: 写作语法
order: 1
badge: Guide
updatedAt: 2026-12-15
math: true
---

## 文档骨架与 frontmatter

在 `src/content/docs/` 下选择课程或独立笔记目录。直接保存普通 Markdown 即可，例如在纠错编码目录中新增一讲。

```markdown title="src/content/docs/year4/cc/lecture-7.md"
# 7 卷积码

## 7-1 码率 Code Rate

每个时刻输入 $k$ 位、输出 $n$ 位时，码率为 $R=k/n$。
```

分区和课程按目录识别。新讲义会进入课程目录、首页卡片、时间线和搜索。独立笔记放在 `notes/` 下，从“杂项 → 独立笔记”进入。目录页使用 `index.md`，配图放在同级 `attachments/` 下。

需要自定义摘要、分类和顺序时，可在文章开头加 YAML 文件头。下面的字段都可省略。

```yaml title="src/content/docs/notes/example.md"
---
title: 示例笔记
description: 一句话说明这篇文档解决什么问题。
category: 数学基础
order: 1
badge: KaTeX
updatedAt: 2026-12-15
---
```

填写 `title` 后正文从 `##` 开始。未填时优先采用开头的 `#` 标题，其次用文件名。日期默认取最近一次 Git 提交时间，未提交的修改取文件修改时间。`draft: true` 可在本地站点、正式页面和搜索中隐藏文章。

## 七种提示块

容器指令以 `:::` 开始、以 `:::` 结束，标题写在方括号里。七种类型分别对应补充、建议、信息、警告、注意、定理与证明。

:::note[注记]
注记用于补充前提，语气中性。例如：行标记只在带 `//` 注释的语言里生效。
:::

:::tip[提示]
把长文档拆成 3 到 6 个二级标题，读者更容易建立结构感；每节聚焦一个问题。
:::

:::info[信息]
本页每个代码块的右上角都有复制按钮，复制的是源码原文，不包含行标记。
:::

:::warning[警告]
块级公式的 `$$` 必须各自独占一行，否则解析器会把它当成行内符号处理。
:::

:::caution[注意]
`:::code-group` 内部只放代码块；把普通段落塞进标签页会破坏标签与面板的对应关系。
:::

:::theorem[抽屉原理]
把 $n+1$ 个物品放进 $n$ 个抽屉，至少有一个抽屉包含两个或更多物品。
:::

:::proof
若每个抽屉至多放一个物品，物品总数不超过 $n$，与 $n+1$ 矛盾，故结论成立。
:::

## VitePress 空格容器与 GitHub Alert

`:::` 后面留一个空格、名字与标题之间也用空格分隔，是从 VitePress 迁过来时最常见的写法：它渲染成同样的提示卡片，标题取 `tip` 后面的整段文字。两种写法可以在同一篇文档里混用。

::: tip 提示标题
空格容器不需要方括号，标题直接从第二个空格后开始逐字取用；卡片结构、图标与配色都由主题统一决定，写作时只需要选对类型。
:::

`details` 容器折叠成可展开区块，适合收纳次要说明：默认收起，点击标题才展开，展开状态由原生 `details` 元素维护。

::: details 点击展开
折叠内容同样支持 Markdown、公式与代码，键盘用户按 Tab 聚焦标题后按 Enter 即可展开。
:::

引用块行首写 GitHub Alert 标记，会渲染成对应语义的提示块，标记本身不会出现在正文里：

> [!IMPORTANT]
> 发布前请确认正文里的相对互链都指向真实存在的文档，写错的路径不会在构建期被自动纠正。

## 代码块、行标记与代码组

围栏代码块后写 `title="..."`，卡片顶部就会显示文件说明。行尾的三类标记分别表示高亮、新增与删除：

```ts title="src/lib/docs.ts · 行标记"
const CHINESE = /\p{Script=Han}/gu;

export function countUnits(text: string): number {
  const han = text.match(CHINESE)?.length ?? 0; // [!code highlight]
  const latin = text.replace(CHINESE, ' ').match(/[A-Za-z]+/g)?.length ?? 0;
  return han + latin; // [!code ++]
}
```

```ts title="主题预设 · 增删色板"
export const MONET_PRESETS = [
  { id: 'water-lilies', label: '吉维尼睡莲' }, // [!code --]
  { id: 'sunset-rose', label: '暮光蔷薇' }, // [!code ++]
];
```

`// [!code highlight]` 只加底色，强调某一行是讨论焦点；`// [!code ++]` 与 `// [!code --]` 渲染成增删行，适合展示 API 迁移前后。三者都写在行尾，标记本身不会出现在渲染结果里。

### 起始行号与范围高亮

行号用 `:line-numbers` 打开，`:line-numbers=10` 表示这一块从第 10 行开始编号；`{2,4-5}` 单独高亮第 2 行与第 4 到第 5 行。行号由 CSS 的 `::before` 生成，复制按钮取到的仍是纯代码，不会带上行号。

```ts:line-numbers=10 [src/lib/rating.ts] {2,4-5}
const RATING_STEPS = [0, 25, 50, 75, 100] as const;
export function rating(score: number): number {
  const clamped = Math.min(100, Math.max(0, score));
  return RATING_STEPS.findLastIndex((step) => clamped >= step);
}

const base = rating(38); // [!code focus]
const tuned = rating(38) + 1; // [!code ++]
```

`// [!code focus]` 把该行设为焦点、其余行淡化，适合只讲一条语句；`// [!code ++]` 是增行标记，和上文的 `highlight` 一样写在行尾。围栏信息里的语言、起始行号、文件名与范围可以按任意顺序书写，构建时会被归一化成同一种形式。

:::code-group
```ts title="客户端渲染"
const viewport = document.querySelector<HTMLElement>('[data-mermaid-source]');
const bytes = Uint8Array.from(atob(viewport?.dataset.mermaidSource ?? ''), (c) => c.charCodeAt(0));
const source = new TextDecoder().decode(bytes);
```
```mermaid title="渲染数据流"
flowchart LR
  A["base64 源码"] --> B["mermaid.render"]
  B --> C["SVG 注入视口"]
```
:::

同一个代码组里可以同时放代码与 Mermaid，用来展示“这段脚本如何产出那张图”。前提是容器指令与 Mermaid 的解析顺序固定：顺序颠倒时，图表会被拆到标签页之外，只能作为独立卡片显示。每个标签页仍要带 `title`，否则标签文字只能退回语言名。

## 数学公式与常用宏

行内公式用单个美元符号包裹，例如投影矩阵满足 $P^2 = P$ 且 $P^\top = P$。块级公式则用独占行的 `$$`，多行对齐写在 `aligned` 环境里：

$$
\begin{aligned}
\Var(X) &= \E\left[(X-\mu)^2\right] \\
        &= \E[X^2] - 2\mu\E[X] + \mu^2 \\
        &= \E[X^2] - \mu^2 .
\end{aligned}
$$

常用宏在构建配置中预定义，写作时直接使用，不必重复写 `\mathbb` 前缀：

| 宏 | 含义 | 示例渲染 |
| --- | --- | --- |
| `\R` `\N` `\Z` `\Q` `\C` | 常见数集 | $\R^d$、$\N$、$\Q$ |
| `\E` | 期望 | $\E[X]$ |
| `\Var` `\Cov` | 方差与协方差 | $\Var(X)$、$\Cov(X,Y)$ |
| `\dd` | 正体微分号 | $\int_0^1 x\dd x$ |
| `\argmin` `\argmax` | 带下标的极值 | $\argmin_x \lVert Ax-b\rVert_2$ |

宏只作用于数学环境；写在不支持数学的代码块里不会被替换。需要编号时手写 `\tag{1}`，需要换行而不编号时用 `aligned`。

## 谱定理 {#spectral-theorem}

本节标题写作 `## 谱定理 {#spectral-theorem}`：花括号里是固定锚点，标题文字以后改写，[回到谱定理](#spectral-theorem) 这样的正文引用也不会失效。不写 id 时锚点由标题文字自动生成，改动标题就会连带改掉所有旧链接，所以跨文档引用时显式写 id 更稳妥。

## 相对互链

站内互链直接写相对路径加 `.md` 后缀，构建时统一改写成 `/docs/...`，query 与 hash 原样保留：

- 接着 [微积分笔记](../notes/calculus.md) 看同一套推导在积分上的用法。
- [系统架构](../guide/architecture.md#渲染管线) 说明这些插件在构建管线里的先后顺序。

相对互链按当前文件所在目录解析，所以 `syntax/` 下的文档引用 `notes/` 要写 `../notes/`；写错的路径不会被自动纠正。

## 表格、任务列表与折叠块

表格适合参数对比，任务列表适合发布清单，`<details>` 适合收纳可选的源码。

| 写法 | 渲染结果 | 适用场景 |
| --- | --- | --- |
| `**粗体**` | **粗体** | 术语首次出现 |
| `` `代码` `` | `代码` | 变量名与命令 |
| `> 引用` | 引用块 | 原始定义与出处 |

- [x] 核对标题、分类和日期
- [x] 检查公式是否为块级写法
- [ ] 在 360px 视口下复核表格
- [ ] 请同事校对推导

<details>
<summary>展开查看提示块的原始写法</summary>

```text
:::tip[提示]
提示块内部可以混排 Markdown、公式与列表。
:::
```

</details>

折叠块默认收起，键盘用户按 Tab 聚焦 `summary` 后按 Enter 展开。它只用来收纳细节，不该承载读者必须看到的主线结论。

## 图片与 WebP 优化

正文图片有三种写法：常规 Markdown 的 `![]()`、引用式图片 `![说明][ref]`，以及独立成块的本地 `<img>` 标签（补上 `width`、`height`、`class`、`loading`、`style` 这类静态属性）。三者都会在编译期进入同一套 WebP 管线：本地栅格图被收集、交给 Sharp 转成 WebP，尺寸与静态属性原样保留。`.svg` 与 `.gif` 不参与转换，外链、`data:`、`mailto:`、纯锚点以及带 `#` 片段或查询串的地址也原样输出。`src/assets` 里的图片除了相对路径，还可以写 `/images/...` 这样的站内根路径，构建时会改写成相对当前文档的地址。

![示意图](./attachments/demo-cover.png)

<img src="./attachments/demo-cover-warm.png" alt="暖色调示例图" />

正文图片一律直角贴合版心，不再跟随卡片圆角；歌曲卡、歌词卡与课程索引的封面自带裁切与圆角，不受这条规则影响。
