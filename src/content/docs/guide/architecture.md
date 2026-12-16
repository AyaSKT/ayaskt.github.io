---
title: 站点架构
description: 拆解 Astro 6 静态文档站的渲染管线、主题切换时序、搜索状态机与视图过渡。
section: guide
category: 系统架构
order: 2
badge: Mermaid
updatedAt: 2026-12-15
math: false
---

## 渲染管线

站点分为三层：内容层（`src/content/docs` 下的 Markdown 与 MDX，由 glob loader 收集并按 zod schema 校验）、渲染层（remark / rehype 插件链，把源码编译成 HTML）、外壳层（侧边栏、目录、搜索、主题控制等客户端脚本）。三层之间只通过 frontmatter、标题树和 DOM 约定通信，任何一层都可以独立替换。

下图是单篇文档的编译路径，箭头方向即数据流方向。

```mermaid
flowchart TD
  A["src/content/docs 下的 md 与 mdx"] --> B["glob loader 读取文件"]
  B --> C["zod schema 校验 frontmatter"]
  C --> D["remark：Mermaid 卡片、数学、容器指令"]
  D --> E["rehype：KaTeX、代码卡片、标题锚点"]
  E --> F["生成静态 HTML 与标题树"]
  F --> G["写入 /search-index.json"]
  F --> H["ClientRouter 预取同源链接"]
```

解读这张图的三个要点。第一，frontmatter 校验发生在任何渲染之前，字段类型不合法时构建直接失败，而不是产出缺字段的页面。第二，remark 阶段的产物仍是抽象语法树，容器指令在这一层被替换成带 `data-callout` 的 `aside`、带 `data-code-group` 的标签页结构，所以样式层看不到 `:::` 语法，只看得到语义 HTML。第三，搜索索引与页面共用同一次编译结果，标题与摘要不会出现“页面已改、索引未改”的错位。

插件顺序不是风格问题。数学必须先转成 `math` 节点才能被 rehype-katex 编译；代码卡片依赖 Shiki 已经生成 `pre.astro-code`；标题锚点必须等标题 id 生成之后再追加链接。任意两步互换都会得到“公式被当作文本”或“锚点指向空串”的结果。

## 内容模型与路由

文档 id 来自文件相对路径，但不含扩展名：`notes/linear-algebra.md` 对应 id `notes/linear-algebra`，页面地址是 `/docs/notes/linear-algebra`。改名或移动文件都会改变 id，因此已发布的链接需要在移动时一并更新。路由层用一次 `getCollection` 拿到全部条目，先过滤 `draft: true`，再按 `section`、`category`、`order`、`title` 依次比较，得到侧边栏与上下篇的稳定顺序。

这套排序规则解释了三条写作约定：

- `section` 只能是 `guide`、`notes`、`syntax` 三者之一，它决定文档出现在哪个导航分区；
- 同一 `category` 下的 `order` 应当连续，否则侧边栏会出现空档或并列；
- `title` 是最后一级比较键，同一分类内两篇 `order` 相同时，标题的字典序决定先后。

## 动态主题切换的时序

主题切换是站内唯一会同时改动几十个颜色变量的操作。实现上先算出全套色值，再借 View Transitions 的一次快照把新旧样式接在一起，最后用一个圆形裁剪把新配色从点击位置扩散开。

```mermaid
sequenceDiagram
  actor U as 读者
  participant UI as 配色面板
  participant E as theme-engine
  participant C as 色彩算法库
  participant VT as View Transitions
  participant D as CSS 变量
  U->>UI: 选择色板、算法与对比度
  UI->>E: 传入偏好与指针坐标
  E->>C: 由种子色推导 48 个颜色角色
  C-->>E: 返回角色色值表
  E->>VT: startViewTransition 包裹更新函数
  VT->>D: 写入 --md-sys-color 系列变量
  E->>VT: 设置揭示圆心与半径
  VT-->>U: 420ms 圆形揭示动画
  E->>D: 移除过渡标记并广播主题变更
```

时序里有两条容易忽略的约束。其一是“先算整体、再写变量”：48 个角色在第 3 步一次性算好，写入阶段只做自定义属性赋值，避免读者看到半套旧色、半套新色的中间态。其二是降级路径：当浏览器不支持 `document.startViewTransition` 或读者开启了减少动效偏好时，更新函数被同步执行，颜色直接切换，没有任何裁剪动画。

`--md3-theme-x`、`--md3-theme-y` 与 `--md3-theme-radius` 三个变量决定圆形揭示的起点与最大半径；实现取“点击点到视口最远角的距离”作为半径，这样扩散不会在屏幕边缘停住。

## 搜索弹窗的状态机

搜索是一个原生 `dialog`，状态全部由 `data-*` 属性与 `aria-*` 属性表达，没有额外的状态库。索引在弹窗首次打开时才请求，之后的输入只做本地打分。

```mermaid
stateDiagram-v2
  state "关闭" as Closed
  state "空闲" as Idle
  state "加载索引" as Loading
  state "结果列表" as Results
  state "空结果" as Empty
  state "索引失败" as Failed
  [*] --> Closed
  Closed --> Idle: 点击搜索或按 Ctrl K
  Idle --> Loading: 输入关键词或切换分类
  Loading --> Results: 命中至少一条
  Loading --> Empty: 没有任何匹配
  Loading --> Failed: 索引请求失败
  Results --> Loading: 追加关键词
  Results --> Closed: 选中条目
  Results --> Idle: 清空输入
  Empty --> Loading: 修改关键词
  Failed --> Loading: 重新打开搜索
  Idle --> Closed: 按 Esc 或点击遮罩
```

状态迁移图同时是验收清单。`Results` 与 `Closed` 之间只有一条边，意味着选中条目后必须关闭弹窗，否则焦点会留在已被隐藏的列表上；`Failed` 只能经由重新打开回到 `Loading`，避免读者在错误提示上反复输入却始终拿到旧结果。

每个状态都对应一句状态栏文案（“正在加载文档索引…”“找到 12 篇文档”“没有找到匹配的文档”），这些文案放在带 `role="status"` 的段落里，屏幕阅读器会随状态变化播报。

## 客户端岛屿与视图过渡

站点的交互被切成五个小岛：`motion`、`ripple`、`theme-studio` 与 `search` 随基础布局加载，`docs-content` 只在文档页加载。目录高亮、代码复制与 Mermaid 渲染都在 `docs-content` 里，其中 Mermaid 按需动态导入，图表进入视口后才加载；配色计算放在 `theme-engine` 模块，由 `theme-studio` 调用。它们都不依赖框架运行时，脚本以模块方式加载，页面首次可交互的代价接近解析大小。

`BaseLayout` 里挂载的是 `ClientRouter`，站内跳转因此不会重建整棵 DOM：页面骨架保留，只有文档区域被替换，滚动位置由路由器恢复。导航与主题切换分别占用一组 View Transition 动画——主题切换用 `::view-transition-new(root)` 上的 `clip-path` 圆形揭示，导航过渡则在 `motion.css` 里定义共享轴关键帧；读者开启减少动效偏好时，`motion.css` 把动画时长压到接近零。

## 失败模式与写作约束

静态站点的健壮性来自“内容先于脚本”。禁用 JavaScript 时，正文、公式、表格、提示块全部可读，只有三类增强会失效：Mermaid 区域停留在占位文本、代码复制按钮无响应、主题切换与搜索不可用。

由此得到两条写作约束：其一，任何 Mermaid 图的结论都要在正文里用一句话复述，图是加速理解的工具，不是唯一信息载体；其二，代码组里每个代码块都要带 `title`，否则标签页只能退回语言名，读者无法判断哪个标签是自己需要的实现。
