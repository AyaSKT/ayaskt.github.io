---
version: alpha
name: Ayaskt Workspace
description: 首页设计交接稿。玻璃与 Material 3 Expressive 结合。色面分层，无装饰描边。图文卡上图下文，图片满宽四角圆，整卡和图片均禁止交互缩放。
---

# Ayaskt Workspace · 首页设计说明

## Overview

这两页手绘稿按**同一首页从上到下滚动**来读。第一眼认出站名和长虹玻璃，往下能找到新笔记，再往下能拜访朋友的站点。布局针对首页 `/`。图文卡和层级规则可供其他页面复用。实际改动范围以当前任务为准。

交接时优先读本文件。可选的 [tokens.json](./tokens.json) 只包含默认浅色的基础设计值，布局、组件关系、交互禁项和验收条件以本文为准。

| 优先级 | 含义 | 应用范围 |
| --- | --- | --- |
| 作者明确偏好 | 玻璃 + Material 3 Expressive。常态无描边，用颜色区分区域。图文卡上图下文，整卡和图都不缩放。 | 优先于组件库、参考网站的默认效果和旧代码。 |
| 手稿中的关系 | 左侧 Nav Rail，左文右玻璃，两行英文站名。下方依次是交错的近期更新、横排的小型友情链接。 | 保留顺序、相对大小、疏密和视觉重心。 |
| 建议值 | 下文的比例、尺寸、色彩分配、响应式和动效。 | 适配现有项目时可调。手绘笔触、点阵纸、红绿批注和框线都不进入成品。 |

**可复制给实现 Agent 的任务**

> 先读根目录 DESIGN.md，再检查现有组件。按手稿调整首页，保留左侧导航、两行英文站名、右侧长虹玻璃、交错的近期更新和更轻的友链。按 M3 Elevation 用色面分层，无装饰描边。图文卡上图下文，图片满宽贴顶，四角独立圆角，标题和摘要在下方同一底板。整卡、图片、外层容器在任何交互中都不缩放。复用主题、玻璃、真实数据和已有入口，空数据不造内容。验证宽窄屏、明暗主题与按压反馈，交付截图和改动范围。

## Colors

先选表面，再选与之配对的文字色。相邻区域分不清时，依次尝试拉开表面明度、增加间距、改变色相。不要补线。

| 用途 | 背景角色 | 文字角色 |
| --- | --- | --- |
| 页面、站名底色 | `surface` | `on-surface`，站名第一行可用 `primary` |
| 主操作 | `primary` | `on-primary` |
| 导航当前项、选中筛选项 | `secondary-container` | `on-secondary-container` |
| 无图时的最新一篇 | `primary-container` | `on-primary-container` |
| 无图时的宽卡 | `tertiary-container` | `on-tertiary-container` |
| 图文卡底板、其余更新、友链 | `surface-container` | `on-surface` |
| 中性图文卡悬停 | `surface-container-high` | `on-surface` |
| 中性底上的日期、阅读时长 | 同所在表面 | `on-surface-variant` |
| 图文卡摘要 | 跟随底板状态 | 用 92% `on-surface-variant` 与 8% `on-surface` 混合，确保按下时仍清楚 |

实现用 `var(--md-sys-color-角色名)`，颜色来源见 `@src/styles/tokens.css` 与 `@src/lib/theme-presets.ts`。下面是默认主题「花间雾蓝」（种子色 `#6F8E9D`）的浅色参考值，便于 Agent 独立预览和导出。深色、换色、高对比时使用运行时角色，禁止把这组十六进制值写死到页面。现有封面局部固定了深色角色，调整左侧文字时要检查这一层覆盖。

```yaml
colors:
  # media-summary 由两个文字角色混合，余下颜色与项目默认角色同名。
  media-summary: "#4f5861"
  surface: "#f8f9fb"
  on-surface: "#1b2731"
  on-surface-variant: "#535c65"
  surface-container: "#eff1f3"
  surface-container-high: "#e8ebed"
  surface-container-highest: "#e1e4e7"
  primary: "#446371"
  on-primary: "#ffffff"
  secondary: "#675a6a"
  secondary-container: "#ebdfe9"
  on-secondary-container: "#433846"
  tertiary: "#805253"
  primary-container: "#d3e5f0"
  on-primary-container: "#203f4c"
  tertiary-container: "#f5dfdf"
  on-tertiary-container: "#583031"
```

## Typography

首屏只有一个 `h1`。取 `site.name`，在空格处断成 **Ayaskt** 和 **Workspace**。左边缘对齐，第一行更大，第二行可稍轻、略宽。让两个词各自完整，给 y 和 p 的下伸笔画留足空间。个性来自字重、字距、两行长度和玻璃的呼应。禁止空心字、文字描边和重影。

沿用 `@src/styles/fonts.css`。站名和章节标题用 editorial，信息用 plain。下列字号是宽屏起点，按文字列的实际宽度缩放。章节标题依次是「近期更新」「友情链接」。卡内笔记标题优先于日期、课程和阅读时长。

```yaml
typography:
  wordmark:
    fontFamily: Noto Serif SC Variable
    fontSize: 6rem
    fontWeight: 710
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  workspace:
    fontFamily: Noto Serif SC Variable
    fontSize: 4.5rem
    fontWeight: 630
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  section:
    fontFamily: Noto Serif SC Variable
    fontSize: 2rem
    fontWeight: 660
    lineHeight: 1.25
  title:
    fontFamily: Noto Sans SC Variable
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 2rem
  description:
    fontFamily: Noto Sans SC Variable
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: Noto Sans SC Variable
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
```

## Layout

### 第 1 页 · 站名与长虹玻璃

```text
  Nav Rail       主内容区

   标记                                  ▒▓   ▓▒
                 Ayaskt              ░▒  ▒▓   ▓▒  ▓▒  ░▒
   导航          Workspace           ░▒  ▒▓   ▓▒  ▓▒  ░▒  ▒
                                         ▒▓   ▓▒  ▓▒
   工具                                  ░▒

                 留白，向下自然滚动
```

- 导航轨贯穿两页。沿用现有 `88px` 桌面轨宽，左边草图的竖线只标示占位。正文区不要再扣一次轨宽。
- 站名与玻璃在同一片底色上。建议正文分 12 列，左侧约 5 列放站名，右侧约 7 列放玻璃。站名偏左居中，玻璃上下超出字组，底部留白。可让边缘光色靠近文字，折射最强处始终避开字形。
- 保持画面开阔。首屏约一屏高，内容撑高时允许滚动。已有阅读、实验室、搜索入口可收在站名下方，视觉权重低于站名。避免重复站名、长介绍或大块信息面板抢占空白。

### 第 2 页 · 更新与友链

```text
  Nav Rail       近期更新                               查看时间线 ↗

                 A A A A A A
                 A A A A A A   B B B B B B
                               B B B B B B

                   C C C C C C C C
                   C C C C C C C C   D D D D
                                     D D D D

                 友情链接

                 F F F   F F F   F F F   F F F
```

字母代表色面，不渲染字母。A → D 按更新时间从新到旧，F 各代表一个独立站点。

| 宽度建议 | 导航和首屏 | 近期更新 | 友情链接 |
| --- | --- | --- | --- |
| ≥ 960px | 左轨，左文右玻璃 | 首行 6 + 6 列，次行 8 + 4 列。右卡起点低约 20px，次行左缘可稍内收 | 4 列，等宽，明显低于更新卡 |
| 601–959px | 复用底栏。两词放不下时把玻璃移到下方 | 两列各半，缩小高低差 | 2–4 列，按站名长度换行 |
| ≤ 600px | 先站名再玻璃，保留纵向棱纹和底栏安全区 | 一列，取消错位，按时间顺序阅读 | 两列，长名称或大字号时一列 |

更新卡用网格跨列和块首外边距做错位，允许正文撑高行。避免负边距叠压、随机旋转、瀑布流重排或把四张做成等宽等高矩阵。卡间距优先复用 `--home-gap`，友链与更新之间的留白要明显大于卡间距。

## Elevation & Depth

参考 [M3 Elevation 概览](https://m3.material.io/styles/elevation/overview)、[应用指南](https://m3.material.io/styles/elevation/applying-elevation) 和 [高度令牌](https://m3.material.io/styles/elevation/tokens)。**高度表示前后关系，色面表示区域归属。** 同一高度可以使用不同颜色，`surface-container-high` 不强制对应某档阴影。下表把官方参考高度和本站的表现方式分开，dp 不直接换算为 CSS 阴影或 `z-index`。

| M3 档位 | 参考高度 | 本站应用建议 |
| --- | --- | --- |
| 0 | 0dp | 页面、固定在布局内的左轨、填充式更新卡和友链。靠色面与间距分区，静态无投影。 |
| 1 | 1dp | 浮起式卡片、模态侧栏等需要轻微分离的元素。普通图文卡不必常驻这一档。 |
| 2 | 3dp | 底部导航、菜单、滚动后盖住内容的工具栏。半透明底色先保证可读，必要时加淡影。 |
| 3 | 6dp | 搜索浮层、模态对话框。用更实的表面和背后遮罩集中注意力。 |
| 4 / 5 | 8dp / 12dp | 仅供相应组件临时交互使用。首页普通卡片不占用。 |

优先保留组件的默认静态层级。背景复杂时，先提高玻璃底色的不透明度，再按需要用一档柔影。投影复用 `--md-sys-elevation-level-*`，不要把投影、玻璃高光、蒙层叠满每一层。

- **长虹玻璃**负责首屏的光。复用 `@src/components/FlutedGlass.astro`，让底图在一组宽窄可辨、高低不同的竖向玻璃棱中发生折射，边缘融入底色。保留已有底图和静态降级。红色竖线表示光学节奏，不要画成等高竖线、柱状图或条码。
- **浮动控件**可用少量磨砂、透色、柔和投影。只在有真实背景可透出的区域使用玻璃。检查 `--aw-glass-stroke`、`--aw-hairline`、伪元素和零模糊阴影，避免拼出一圈亮边。
- **内容卡**靠不透明或接近不透明的色块承载长文字。把手稿的「线、面」理解为玻璃纵向光带、文字与卡片的对齐线，以及不同面积的色块。不要把每个区块包进玻璃框。

## Shapes

图文卡与图片共用 24px 圆角。纯文字更新卡可用 28px，紧凑友链用 20px。选中导航可以用饱满的胶囊底。避免每个日期、标签或标题都有独立底板。

```yaml
rounded:
  media: 24px
  update: 28px
  friend: 20px
spacing:
  update-inset: 24px
  summary-gap: 8px
  friend-inset: 16px
```

## Motion

**图文卡的几何形状始终稳定。** 入场、滚动出现、悬停、聚焦、触摸按下、松开和离开期间，卡片、外层链接、图片容器和图像均不放大、不缩小。禁止 `scale`、`transform: scale(...)`、`zoom`、动态调整背景尺寸和改变裁切焦点。响应式排版与静态适配图片仍然正常工作。

| 状态 | 图文卡反馈 |
| --- | --- |
| 默认 | 图片和底板贴合，零装饰描边，静态无阴影。 |
| 悬停 | 仅将中性底板从 `surface-container` 改为 `surface-container-high`，图片不变。 |
| 键盘聚焦 | 保留清晰的 `:focus-visible` 提示，不改变布局，避免被外层裁切。 |
| 按下与松开 | 仅底板切到 `surface-container-highest`，松开恢复。不得触发通用按压缩小效果。 |

动效集中在有意义的位置。指针经过长虹玻璃时只让附近几条棱的折射变化，导航选中可改变形状或字重。沿用 `@src/styles/motion.css` 的状态色。减少动态效果时保留静态构图与即时反馈。触屏无需悬停也能读到全部信息。

## Components

### 图文卡 · 有封面时优先使用

参照作者截图与 [Material Web 2.0 示例卡](https://m3.material.io/develop/web)。保留上图下文和连续底板，配色跟随本站主题。图中的橙粉插画是内容示例。禁止把参考页的缩放效果一起带入。

1. **一整张可点击的底板。** 外层为一个链接，底色从顶部铺到底部，外层内边距为 0。不要在卡片外再套卡片。
2. **封面占满上部。** 上、左、右三边贴齐卡片，四个角都和外卡同半径。图片下方的两个圆角露出卡片底色，图文之间没有缝隙或分割线。只把外卡裁圆会丢失这两个内侧弧角。
3. **字排在图下。** 标题在前，一到两行摘要在后，左对齐。参考尺寸为四周 24px 内距、标题 24/32px、摘要 16/24px、间隔 8px。窄卡可减到 16px 内距。允许长标题换行，不用压图文字或悬浮按钮。
4. **图片按内容适配。** 截图里图幅约 2:1，作为首选。窄卡可改比例。照片可静态裁切，带坐标、公式或标注的讲义图应完整显示。无封面时直接使用纯文字卡，头像不算封面。

可直接采用的结构示意，类名可随项目调整。

```html
<a class="media-card" href="…">
  <img class="media-card__cover" src="…" alt="…" />
  <div class="media-card__body">
    <h3>笔记标题</h3>
    <p>摘要或课程信息</p>
  </div>
</a>
```

```css
.media-card {
  display: block;
  padding: 0;
  border: 0;
  border-radius: 24px;
  color: var(--md-sys-color-on-surface);
  background-color: var(--md-sys-color-surface-container);
  transition: background-color 150ms var(--md-sys-motion-easing-standard);
}
.media-card__cover {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 2 / 1;
  object-fit: cover;
  border-radius: inherit;
}
.media-card__cover[data-diagram] { object-fit: contain; }
.media-card__body { display: grid; gap: 8px; padding: 24px; }
.media-card__body > * { margin: 0; }
.media-card__body h3 { font: 600 1.5rem/2rem var(--md-sys-typescale-font-plain); }
.media-card__body p {
  font: var(--md-sys-typescale-body-large);
  color: var(--md-sys-color-on-surface);
  color: color-mix(in srgb, var(--md-sys-color-on-surface-variant) 92%, var(--md-sys-color-on-surface));
}
@media (hover: hover) {
  .media-card:hover { background-color: var(--md-sys-color-surface-container-high); }
}
.media-card:active { background-color: var(--md-sys-color-surface-container-highest); }
@media (prefers-reduced-motion: reduce) {
  .media-card { transition: none; }
}
```

### 与现有 Astro 项目对接

| 区域 | 接入现有项目时的处理 |
| --- | --- |
| 首页框架 | 从 `@src/pages/index.astro` 和 `@src/styles/home.css` 入手。现有玻璃铺满封面、标题为「Ayaskt 工作站。」。目标为两行英文和右侧局部玻璃。站点配置见 `@src/config/site.ts`，无需全站改名。 |
| 导航 | 沿用 `@src/components/NavRail.astro` 和 `@src/styles/shell.css` 的选中、展开与底栏行为。不添加第二套导航。 |
| 近期更新 | 将原「最近更新」列表改成一组可点击卡片。复用 `@src/lib/home-library.ts` 的 `recentNotes(docs, 4)`，保留 `data-home-recent` 和 `/timeline`。每张整卡为一个链接，显示标题、课程、日期，可附时长。0 条隐藏，1–3 条按原顺序铺满可用宽度，余项去时间线。 |
| 封面数据 | `RecentNote` 没有图片字段。可用现有 `docById.get(note.id)?.data` 取 `cover`、`coverAlt`、`description`，见 `@src/content.config.ts`。图片重复标题时可用空替代文本，传达独立信息的图要有简明描述。 |
| 复用风险 | `@src/styles/timeline.css` 中的 `.timeline-card__media` 有外距，封面 hover 放大到 1.045 倍。`motion.css` 中部分按钮及卡片按压缩至 0.98 倍。新图文卡避开这些规则，同时检查独立的 `scale` 和 `transform`。只做首页时无需改写其他页面。 |
| 友情链接 | 手稿画了四个位置，数量随真实数据变化。建议每项为 `{ name, href, avatar?, description? }`。站名优先，头像可用首字代替。没有确认的名单时隐藏整段，不编造站点或链接。 |
| 图外功能 | 手稿没交代统计、课程书架、功能介绍、换色和页脚的去留。默认保留功能，将附加内容放在手稿主序列之后。保持 `#library`、搜索、主题切换和原有路由可达，不因手稿省略就删除。 |

以下为宽屏、默认浅色下的组件示例。有封面时统一使用 `media-card`。无封面时 A 用暖色，B 和 D 用中性色，C 用冷色。颜色不承担排序含义。

```yaml
components:
  hero-author:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    typography: "{typography.wordmark}"
  hero-workspace:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.workspace}"
  section-heading:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.section}"
  media-card:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title}"
    rounded: "{rounded.media}"
    padding: 0px
  media-card-cover:
    rounded: "{rounded.media}"
  media-card-body:
    padding: "{spacing.update-inset}"
  media-card-summary:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.media-summary}"
    typography: "{typography.description}"
  media-card-summary-pressed:
    backgroundColor: "{colors.surface-container-highest}"
    textColor: "{colors.media-summary}"
    typography: "{typography.description}"
  media-card-copy-gap:
    height: "{spacing.summary-gap}"
  media-card-hover:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface}"
  media-card-pressed:
    backgroundColor: "{colors.surface-container-highest}"
    textColor: "{colors.on-surface}"
  update-latest:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "{typography.title}"
    rounded: "{rounded.update}"
    padding: "{spacing.update-inset}"
  update-standard:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title}"
    rounded: "{rounded.update}"
    padding: "{spacing.update-inset}"
  update-wide:
    backgroundColor: "{colors.tertiary-container}"
    textColor: "{colors.on-tertiary-container}"
    typography: "{typography.title}"
    rounded: "{rounded.update}"
    padding: "{spacing.update-inset}"
  update-standard-meta:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.meta}"
  friend:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.friend}"
    padding: "{spacing.friend-inset}"
```

## Do's and Don'ts

### 交付前逐项核对

- [ ] 1440px 宽时，左轨、两行英文、右侧玻璃可同时识别。没有通栏照片压在文字下面。跳过动画仍然成立。
- [ ] 下滚先见两行错落的更新，再见一排更轻的友链。四篇按 A → B → C → D 阅读，键盘焦点顺序相同。验证空数据、只有一篇及长标题。
- [ ] 图文卡的图片与外卡等宽，顶边对齐，下方两角能看到底板。固定视口测试悬停、按住、松开和键盘聚焦，逐帧比较卡片与图片的 `getBoundingClientRect()`，宽高、位置和图片裁切范围都应保持不变。
- [ ] 768px、390px、320px 下不横向溢出，站名完整，底部导航不遮挡内容，手指可直接点击整卡。
- [ ] 常态没有装饰性 border、outline、ring、内描边、分隔线或文字描边。图标笔画、玻璃内部光带、键盘 `:focus-visible` 和系统强制色的可访问性提示保留。
- [ ] 在明暗主题、换色及玻璃降级后检查实际合成背景。普通文字对比度目标 ≥ 4.5:1，大字 ≥ 3:1。玻璃影响可读性时移动文字或增加底色实度。
- [ ] 若实际改代码，检查 `@tests/dist/content.test.mjs` 对标题可访问名称、前三个日期位置和玻璃参数的断言，以及 `@tests/dist/migrated-content.test.mjs` 对课程卡和更新区的要求。按区块核对真实日期，保留覆盖。运行 `npm run check`、`npm run test:content`、`npm run build` 和 `npm run test:dist`。

## 作者偏好

- **全站同一区域只允许一层底色面（surface）。** 内容直接排在这层面上，用间距、字重、字号和 `on-surface`、`on-surface-variant`、`primary` 区分层级。内部区块不再加第二层底色、圆角底板、边框或装饰性竖线、横线。卡片网格等需要子项各自成面的区段，父级保持透明。
  - 笔记正文用细横线分隔章节。每个二级标题上方自动显示一条，标题前已有 Markdown 分割线（`---`）时只显示手写的那条。
  - 按钮、chip、徽标胶囊、开关、当前项的选中胶囊等小型控件与状态指示可以有独立底色。悬停、按下或聚焦时可显示状态层（state layer），静态时不可见。图片、公式和图表本身不算容器。
  - 父级已有底色时，表格不加外框或圆角底板，可保留极淡的斑马纹行。代码块与父级同色，用等宽字体和缩进区分。只有可读性明显下降时，才用 `color-mix()` 加深 3–4% 形成整行色带，不加圆角或额外内距，避免形成盒子。
  - 引用块使用 `on-surface-variant`、衬线字体和 1.25em 左缩进，不加竖线和底色。
