# 前端与交互维护

供修改页面、主题、浏览器增强和交互控件的 Agent 查阅。下文源码路径以仓库根目录为准。

[项目入口与验证命令](../../AGENTS.md) · [内容编译](content.md) · [视觉规范](../../DESIGN.md) · [动效规范](../../MOTION.md)

## 浏览器增强和外部服务

- `src/scripts/docs-content.ts` 处理代码组、复制、折叠、打印、粘性侧栏和按需图表。`docMeta: false` 隐藏整组元信息，`pdf: false` 只关打印入口。打印使用浏览器，打印前展开需要的内容，结束后恢复原状态。
- Mermaid 保持严格安全模式，切换主题和展开隐藏区域后检查渲染。导图的围栏插件 `src/plugins/remark-mindmap.ts` 与 `src/components/mdx/MindMap.astro` 应输出一致的元素、数据和控件。`src/lib/mindmap.server.ts` 在构建期处理树，`src/scripts/mindmap.ts` 按需加载 `markmap-view`，导出逻辑在 `src/scripts/mindmap-export.ts`。
- `src/lib/lyrics.ts` 统一作品名排版、假名拆分与外链校验。使用原生 `ruby/rt`，保留触摸、悬停、键盘的不同操作路径。内容组件与播放器分开，普通文章无需加载音频播放器。
- `SongCard.astro` 将优化后的封面和可序列化属性交给 `SongCardReact.tsx`。`src/components/music/` 下的 `netease.ts`、`lrc.ts`、`player-store.ts` 分别负责请求、歌词时间轴和共享音频。按卡片实例区分 owner，懒建唯一 Audio，切歌取消旧请求，卸载释放当前实例，切页停止播放。歌词或封面请求失败不应阻断可用音源。
- 音乐代理仅配置在 `site.music`，不要将凭据写进 Markdown、客户端脚本或公开配置。首页 `Hitokoto.astro` 在浏览器请求短句，断网或超时回退静态诗句。保持生产构建不依赖这些服务即时可用。

## 布局、交互与性能

### 外壳与生命周期

- [BaseLayout.astro](../../src/layouts/BaseLayout.astro) 负责全局 CSS、`ThemeInit`、`ClientRouter`、导航轨、顶栏、搜索、调色室、提示区域和基础脚本。集中加载布局样式有助于切页时保持稳定。`src/scripts/navigation-motion.ts` 的 `keepLayoutStyles` 处理部署期间样式旧缓存、加载失败和恢复。
- [DocsLayout.astro](../../src/layouts/DocsLayout.astro) 负责文档标题、面包屑、正文、页头信息、页尾、左右目录及移动抽屉。`src/config/site.ts` 的 `repository.url` 为空时不显示“编辑此页”。
- 桌面七项导航与移动四项导航共享菜单。移动“笔记”下切换学年和杂项。`GlassNavRail.tsx` 订阅换页状态，持久化后不能只靠初始 pathname。`GlassDocsSidebar.tsx` 同时服务桌面与抽屉。相同课纲的桌面侧栏用树哈希作 `transition:persist` 键，保留滚动与折叠。移动抽屉随页面重建。
- 首次加载与客户端导航都要初始化。全局委托只绑定一次，页面相关代码按现有模块处理 `astro:page-load` 或 `astro:after-swap`。在 `astro:before-swap` 清理观察器、事件、计时器、音频、绘制循环和过期请求。自定义元素注册去重，断开时释放实例。React 岛避免在 SSR 访问浏览器 API。
- 优先延续组件现有的 `client:load`、`client:visible` 策略。实验室控件和文档右侧大纲共用 `client:lab`，由 Astro 配置注册、`src/scripts/lab/hydrate.ts` 实现。站内跳转时先显示静态内容，交互可提前触发水合，快速离开时取消。
- 场景判断在 `src/lib/navigation-motion.ts`，路由事件在 `src/scripts/navigation-motion.ts`，样式在 `src/styles/navigation-motion.css` 与 `src/styles/motion.css`。保留 `main[data-rail-order]` 和文档根的 `data-doc-section`、`data-course-id`、`data-course-order`、`data-doc-order`。同课方向取课纲顺序，跨课取课程顺序。页内锚点、后退恢复和连续点击不能被动画阻塞。

### 视觉、配色与玻璃

- 遵循 `DESIGN.md` 的作者偏好。一个区域一层底色，卡片网格父层透明。使用间距、字体和语义色组织层级，避免装饰描边、套叠底板和引用竖线。保留键盘焦点、强制色与必要的状态反馈。首页图文卡上图下文，悬停和按压不缩放整卡或图片。
- 主题样式用 `--md-sys-color-*` 的表面与文字配对角色。根 `tokens.json` 是设计参考。运行时基础样式见 `src/styles/tokens.css`，字体见 `src/styles/fonts.css`。`src/styles/tailwind.css` 定义 `theme, base, md3, components, utilities` 层顺序，暗色由 `[data-theme="dark"]` 控制。注意样式分块的首次加载顺序。
- `src/lib/theme-presets.ts` 定义默认、可选及历史兼容方案，精选方案按 id 区分。同一颗种子色可能对应多个方案。`src/plugins/build-palettes.ts` 预计算色表，配置通过 `__MD3_PRESETS__` 注入。`theme-palette.ts` 解包顺序须与 `MD3_COLOR_ROLES` 一致。自定义种子色按需加载 `theme-material.ts`。
- `ThemeInit.astro` 在首帧及换页前恢复主题，`theme-prefs.ts` 读取偏好，`theme-engine.ts` 应用并发出 `md3:theme-change`。React 岛通过 `theme-bridge.ts` 使用 `src/scripts/theme-studio.ts` 注册的桥。换默认色时联查 `theme-curated-tokens.ts`、`tokens.css` 的明暗与系统模式、`useMonetTheme.ts` 的 SSR 兜底和 `tests/theme-tokens.test.ts`。
- `src/components/liquid-glass/` 是通用玻璃控件与绘制实现，`src/components/md3-glass/` 适配站点主题、导航与交互。具体页面的外观问题先查使用方和适配层。保持无 WebGL 时的可读回退。
- 首页长虹玻璃单独走 `FlutedGlass.astro` 和 `src/scripts/fluted-glass/`。换图时同步 `src/lib/home-glass.ts`、首页宽幅遮罩和 `home-frost.webp.ts` 中 Sharp 读取的源文件路径。保留静态图回退及减弱动效模式。改站名、花名或首屏文案时检查 `src/lib/hero-fonts.ts` 生成的内联字体子集是否包含所需字形。

## 维护组件时的检查顺序

1. 找一处同类型的使用方。先确认静态 HTML 能表达的内容，再决定需要哪部分交互、何时加载脚本。检查无数据、一条记录、超长标题和资源失败的情况。
2. 记录组件的输入、输出和状态归属。共享组件只接收实际需要的数据。保留现有属性的默认行为，避免让通用控件依赖特定课程、路由或页面文案。
3. 改 DOM 前搜索 `data-*`、`aria-*` 和自定义事件的读写双方。同步检查样式、打印、自动化选择器和键盘导航。跨岛共享状态用已有桥接或 store，监听和清理保持成对。
4. 引入大依赖前先比较已有工具和按需加载方案。若有性能目标，用同一篇长文、相同视口和相同构建方式记录改动前后的脚本请求、首屏布局与切页表现。
