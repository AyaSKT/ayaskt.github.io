# Ayaskt Workspace · Agent 维护指南

适用于整个仓库。本文给维护代码和内容的 Agent 使用，保留在项目根目录。不要将它移入 `src/content/docs/`、`public/`，也不要给它添加站内导航或搜索入口。

## 1. 接手任务

- 先看 `git status --short --branch` 和目标文件的现有改动。保留用户和其他 Agent 的未提交工作。为本次任务创建的临时笔记、图片、脚本和服务，验证后自行清理。
- 站点以中文工程课程笔记为主，含独立笔记、学习时间线、音乐与设计实验。日常写作的目标是**在对应目录放入一个 Markdown 文件即可收录**。排查遗漏时先找数据链中的断点，避免另建一份手写清单。
- 写作与技术实现分开维护。正文遵循 [WRITING-STYLE.md](WRITING-STYLE.md)，视觉调整查 [DESIGN.md](DESIGN.md) 末尾的作者偏好，动效与性能查 [MOTION.md](MOTION.md)。任务只触及一个领域时，按需阅读相关章节。
- `README.md` 仍是 Astro 起始模板。当前行为以 [package.json](package.json)、[astro.config.mjs](astro.config.mjs)、[内容配置](src/content.config.ts)、实际调用方和测试为准。旧站 `gp-blogs` 使用 VitePress，旧站的 Vue 插件、命令、路径和提交约定不自动适用于这里。
- 交付前说明改了哪些入口、验证了什么、还有哪些限制。不要把本地构建说成已发布。用户要求提交或推送时，检查暂存范围和目标分支，推送 `main` 会触发部署。

### 按任务定位

改课纲、元信息、插件、搜索或时间线时读[内容与课程维护](docs/maintenance/content.md)。改布局、组件、主题、玻璃或客户端生命周期时读[前端与交互维护](docs/maintenance/frontend.md)。这两份资料位于仓库的 `docs/maintenance/`，与发布内容所在的 `src/content/docs/` 分开。

| 任务 | 首先打开 | 需要联动检查 |
| --- | --- | --- |
| 写讲义、导入旧笔记、处理图片 | `WRITING-STYLE.md`、同课相邻文章、`src/content/docs/syntax/` | 标题、链接、附件、课纲、搜索、归档年月 |
| 修改字段、默认值、草稿策略 | `src/content.config.ts`、`src/lib/docs.ts` | `doc-text.ts`、`course-catalog.ts`、`note-dates.ts`、搜索与静态产物 |
| 课程分组、排序、上下篇 | `src/lib/course-catalog.ts`、`src/lib/course-navigation.ts` | `course-index.ts`、`doc-tree.ts`、`nav-rail.ts`、首页书架 |
| 首页、时间线、友链 | `src/pages/index.astro`、`src/pages/timeline.astro` | `src/lib/home-library.ts`、`src/lib/timeline.ts`、`src/data/` |
| Markdown、数学、图表、MDX | `astro.config.mjs`、`src/plugins/`、`src/components/mdx/index.ts` | 检索文本、复制与打印、强制重编译 |
| 全局导航、文档布局、换页 | `src/layouts/`、`src/config/site.ts`、`src/lib/navigation-motion.ts` | 持久化岛、抽屉、面包屑、焦点、窄屏与后退 |
| 配色、玻璃、实验室 | `src/lib/theme-presets.ts`、`src/styles/tokens.css`、`src/pages/lab.astro` | 主题恢复、预计算色表、SSR 初态与控件适配 |
| 构建、迁移、上线 | `.github/workflows/deploy.yml`、`tests/dist/` | 文末的检查矩阵、Git 历史、迁移写入范围 |

## 2. 运行环境与命令

从仓库根目录运行命令。项目使用 npm、`package-lock.json`、ESM、严格 TypeScript、Astro 7、React 19、Tailwind CSS 4 和 Vite。`package.json` 声明 Node `>=22.23.4`，本地优先与 CI 的 Node 24 对齐。`@/` 指向 `src/`，配置同时在 `tsconfig.json` 和 Vite。独立 Node 测试中的运行时导入优先沿用相邻文件的相对路径。

升级依赖时核对 `package.json` 的 `overrides`，尤其是 `rehype-katex` 与直接依赖的 KaTeX 版本。保留配置阶段的 `tsImport`、Material 的 `ssr.noExternal` 和 Vite 的 `optimizeDeps.include` 各自的加载边界。开发模式关闭预取以减少悬停触发的 MDX 编译。改动这些选项时，分别验证冷启动、首次切页与生产构建。

| 场景 | 命令 | 说明 |
| --- | --- | --- |
| 首次安装或复现锁文件 | `npm ci` | 会重建依赖目录。已有可用环境时无需每次重装 |
| 本地开发 | `npm run dev` | 通常为 `http://localhost:4321`，以实际输出为准。端口冲突可用 `npm run dev -- --port 4397` |
| 生成类型、强制同步内容 | `npm run astro -- sync --force` | 修改解析、提取、统计等缓存逻辑时使用 |
| 类型和 Astro 诊断 | `npm run check` | 与单测和生产构建分开执行 |
| 纯逻辑、组件、迁移等测试 | `npm run test:content` | `tsx --test tests/*.test.ts`，单文件例 `npx tsx --test tests/course-catalog.test.ts` |
| 静态构建与产物检查 | `npm run build && npm run test:dist` | 后者直接读 `dist/` 并与当前源文件比对。不要拿旧构建验证新代码 |
| 重新编译所有文章 | `npm run build -- --force` | 修改 Markdown 插件或公式编译后优先使用，随后运行 `npm run test:dist` |
| 浏览生成的网站 | `npm run preview` | 依赖先前构建。开发服务另有 Vite 模块和热更新行为 |
| 验证开发服务 | `npm run test:dev` | 先启动 dev。自定义端口例 `ASTRO_DEV_URL=http://localhost:4397 npm run test:dev` |
| 动效与浏览器回归 | `npm run test:motion` | 先构建。脚本自行启动并关闭随机端口的生产预览，使用 Chromium、WebKit、Firefox |

Playwright 缺少浏览器时用 `npx playwright install chromium webkit firefox`。运行 `test:dev` 需要真实开发服务，`preview` 无法验证 Vite 的模块加载。保留 `tests/home-components.test.ts` 对 Vite 缓存的隔离，避免正在运行的开发服务出现过期预打包模块或 504。

## 3. 架构与页面入口

站点以 `output: 'static'` 构建，`dist/` 可直接交给 GitHub Pages。Astro 生成 HTML、搜索 JSON、图片和字体。React 岛负责交互控件，浏览器脚本处理站内跳转、图表、搜索和主题。新增功能应考虑静态托管、构建期执行与浏览器端执行各自能访问的资源。

```text
src/content/docs/**/*.{md,mdx}
  → src/content.config.ts    发现文件、校验字段、缓存检索文本与阅读统计
  → src/lib/docs.ts          getLibrary() 过滤草稿、解析路由、补时间、检查冲突
  → src/lib/course-catalog.ts  buildLibrary() 合并实际文件、历史编排和自动首页
      ├─ docs/[...id].astro     课纲、页面、正文目录、上下篇
      ├─ BaseLayout.astro       导航轨与搜索分区
      ├─ index.astro            首页书架与近期更新
      ├─ timeline.astro         按年月与课程或主题归档
      └─ search-index.json.ts   静态检索数据
```

| 路由 | 源码与职责 |
| --- | --- |
| `/` | [首页](src/pages/index.astro)。首屏、近期更新、友链、课程书架、莫奈配色和页脚。友链数据在 `src/data/friends.ts` |
| `/docs/...` | `src/pages/docs/[...id].astro` 的 `getStaticPaths()` 生成每篇文档。真实文件走 `render(doc)`，虚拟课程首页跳过它 |
| `/timeline` | [时间线](src/pages/timeline.astro) 按年、月展示阶段，卡片见 `src/components/timeline/TimelineCard.astro` |
| `/search-index.json` | [索引生成器](src/pages/search-index.json.ts) 生成静态资源，客户端按需获取 |
| `/lab` | [实验室](src/pages/lab.astro) 组合配色、字体、形状、弹簧与组件演示。对应 `src/components/lab/`、`src/scripts/lab/` 和 `src/styles/lab/` |
| `/fluted-glass` | `src/pages/fluted-glass.astro` 是独立工具，自带文档外壳、主题恢复、参数和导出逻辑，设置了 `noindex` |
| `/fluted-glass/home-frost.webp` | `src/pages/fluted-glass/home-frost.webp.ts` 用 Sharp 在构建期生成首页磨砂层 |
| 404 | `src/pages/404.astro` 使用通用布局，提供返回首页和打开搜索的入口 |

`src/lib/` 中可测试的计算逻辑尽量保持纯函数。`astro:content`、`astro:assets`、Node 文件系统、Git 和 Sharp 留在服务器或构建边界。共享类型用 `import type`，避免浏览器包拉入 Node 模块。React 岛接收精简、可序列化的数据，SSR 时不要直接读取 `window`、`document`、`Audio` 或 WebGL 上下文。

## 4. 设计扩展时的判断顺序

### 先确定改动层级

| 想做什么 | 最小改动 | 兼容性检查 |
| --- | --- | --- |
| 追加讲义、章节或同学年新课 | 将 `.md` 放进 `src/content/docs/<学年>/<课程>/`，导语用可选的 `index.md` | 无需手动登记。即使省略 YAML 和首页，课程入口和每篇讲义也应各出现一次 |
| 修改旧课程的显示文案或历史编排 | 查 `src/data/courses.ts`、原首页的双语卡片预设及 `src/data/timeline.ts` | 保留已有网址、手写分组、日期和封面。自动收录不能依赖旧清单包含新文件 |
| 给无封面课程添加时间线封面 | 在课程 `index.mdx` 使用[独立配图和歌词卡](WRITING-STYLE.md#153-无封面课程的时间线配图) | 保留讲义目录的 `hideCover`，核对时间线和首页近期更新 |
| 新增学年、学期或内容分区 | 先定义归属、显示顺序和是否进入时间线，按[内容维护](docs/maintenance/content.md)逐层核对 | 测试空目录、同名课程、未分配学期、独立笔记和多级路径。不要沿用旧学年的隐式默认值 |
| 新增文章字段或扩展搜索 | 从 `src/content.config.ts` 的可选字段、默认值和校验开始，再改真正消费该值的模块 | 旧文章不补字段也要可读。单独检查虚拟首页、搜索 JSON、无效输入和页面缺省状态 |
| 新增语法、MDX 组件或页面 | 纯内容优先 Markdown，语法转换进 `src/plugins/`，组件进 `src/components/`，独立路由进 `src/pages/` | 复用既有布局和主题。检查搜索、打印、移动端、跨页清理及无脚本内容 |
| 新增客户端交互或外部数据 | 先确定状态由页面、岛还是共享模块持有，网络访问集中在适配模块 | 给超时、取消、重复初始化和旧数据提供明确行为。避免让所有文章下载专用依赖 |

### 保持数据来源清晰

- **单篇信息由文件提供**。文件夹决定分区和课程。标题取显式 `title`、开头 `#` 或文件名。日期依次取 `updatedAt`、可用的 Git 提交时间或本地文件修改时间。`draft` 隐藏页面，`legacy` 与 `stub` 有独立的历史访问和统计规则。
- **跨篇关系由内容库计算**。页面读 `getLibrary()` 或 `getAllDocs()`。课程发现与历史预设合并在 `course-catalog.ts`，左侧课纲与前后篇在 `course-navigation.ts`，课程卡片在 `course-index.ts`。页内大纲单独由 `doc-toc.ts` 处理。时间线和首页近期更新共享 `buildTimeline` 的结果。
- **身份与展示分离**。文档 `id` 保留扩展名，`route` 不含 `/docs`，`href` 是最终站内地址。用 `src/lib/doc-routes.ts` 处理链接。不要用标题、数组位置或当前篇数作持久标识。调整路由、锚点、索引格式或本地存储键时，明确旧值的读取、迁移和回退策略。
- **先在现有边界解决问题**。同一规则由多个页面使用时提取纯函数或共享配置。页面特有的排版留在使用方。仅当具体需求暴露重复或冲突时再引入新的抽象。新增依赖应说明现有工具缺少的能力及构建、浏览器体积和维护代价。
- **让变更容易撤回**。字段重命名可先兼容读旧值，内部统一成一种结构，等消费者和历史文件迁移完成再移除兼容层。避免把全库格式化、依赖升级和功能修改混在一次变更里。批量改写先预览差异，保留可复查的输入和回退路径。
- **随内容增长验证成本**。复用同步时的正文、标题和阅读统计。新增聚合优先按需建立一次索引，避免每页反复解析全库、逐篇启动 Git 或把整篇正文序列化进岛。开发环境要能看到文件增删。新增缓存时明确键、失效条件和强制重建方法。

### 如何维护这份指南

根文件记录架构边界、常用入口、命令和交付检查。具体解析细节写在[内容维护](docs/maintenance/content.md)，浏览器和渲染细节写在[前端维护](docs/maintenance/frontend.md)，面向作者的规则更新 [WRITING-STYLE.md](WRITING-STYLE.md)。同一条规则只在一个地方详述，其他位置链接过去。只在稳定约定发生变化时更新指南，避免追加会话记录、临时故障和易变的数量快照。

## 5. 验证策略和故障定位

根据改动选择验证范围。测试文件中的固定示范页用来覆盖真实组件和历史内容，课程数、篇数和日期等会自然变化的值应从源文件或产物独立推导。不要只改一个计数来掩盖漏页、重复链接或草稿泄漏。

| 改动 | 建议验证 |
| --- | --- |
| 仅仓库内说明文档 | 用 `npx tsx --test tests/maintenance-docs.test.ts` 检查指南链接与 npm 脚本，另核实源码路径、`git status` 与 `git diff --check` |
| 讲义与附件 | 预览目标页、同课首页、上下篇、搜索和时间线。发布前构建并运行 `test:dist` |
| 课纲和归档规则 | `tests/course-catalog.test.ts`、`course-navigation.test.ts`、`course-index.test.ts`、`nav-rail.test.ts`、`timeline.test.ts`、`home-library.test.ts`。再核对静态页面和手机导航 |
| 解析插件或文本提取 | `tests/` 下的 `doc-text`、`heading-ids`、`academic-directives`、`math-copy`、`mindmap`、`local-images`、`reading-meta` 测试，强制构建后检查 `tests/dist/` |
| 主题、组件、动效 | `npm run check`、`npm run test:content`、构建、`test:dist` 与 `test:motion`。变更 Vite 或着色器导入时加 `test:dev` |
| 歌词与播放器 | `tests/lyrics.test.ts`、`lrc.test.ts`、`netease.test.ts`、`player-store.test.ts`。使用模拟请求与 Audio，另查触屏、失败回退和切页停止 |
| 迁移器 | `npx tsx --test tests/migration.test.ts` 使用临时目录夹具。仅在需要核对真实旧站时运行预演 |

### 核心回归场景

- **自动收录**。至少检查一篇无 YAML 的新讲义、已有章节下的新文件、无首页的新课程、独立笔记和草稿。在开发服务中新增、改名、撤回，检查桌面和抽屉各只有一个相应链接。清理样例后重新构建，确保 `dist/search-index.json` 和页面都没有测试数据。
- **导航与布局**。覆盖直接打开、站内跳转、同课与跨课、前进后退、锚点、搜索结果、快速连点。窄屏检查 320 和 390 像素，跨过 959/960 像素的桌面课纲断点，另查 1280 像素以上的右侧大纲。检查深浅主题、减弱动效、键盘焦点、Esc、抽屉滚动和底栏遮挡。
- **动态数据与固定行为分开验证**。用真实源文件或独立页面推导会增长的内容集合。`tests/browser/motion.test.mjs` 按分区核对首页书架、独立笔记和课程外链，比较完整链接列表以发现错放、重复与缺失。保留固定样例验证教学顺序、键盘焦点、交互和历史链接。测试失败时先区分数据变化、产品回归与测试假设失效。

### 常见问题

| 现象 | 排查顺序 |
| --- | --- |
| 构建成功但笔记找不到 | 检查所在目录、后缀、`draft`、`attachments`、规范化后的网址，再查 `dist/search-index.json` 和对应页面。排除客户端缓存 |
| 搜索有文章，课程卡片没有 | 核对课程根目录、`courseId` 推断、`index`、`stub`、`legacy`，再查课程树和内嵌 `CourseIndex`。独立笔记通过 `/docs/notes` 查看 |
| 时间线月份或首页顺序异常 | 先核对 `updatedAt`、Git 历史与工作区，再查上海时区、`dateOverrides`、`excludedDocIds`、阶段覆盖和首页取前四组的规则 |
| 公式、标题或摘要仍是旧结果 | 检查实际插件顺序及 `doc-text.ts`，强制同步或构建，再刷新页面和索引。不要直接修补生成的 HTML |
| 开发服务正常，生产切页丢样式或重复绑定 | 对比直达和 ClientRouter，检查样式层序、`keepLayoutStyles`、持久化节点、岛水合时机与换页清理 |
| 本机成功、CI 失败 | 比较 Node 版本、锁文件源、Linux 大小写、附件是否被 Git 跟踪、检出深度、内存上限及实际失败的工作流步骤 |

## 6. 旧站迁移与部署边界

### 旧站导入

[scripts/migrate-gp-blogs.ts](scripts/migrate-gp-blogs.ts) 是旧站全量迁移工具。日常构建、写作和增加课程都不需要运行。`scripts/migration/` 内按发现、清洗、组件转换、图片、课纲、链接、时间线和验证拆分。处理旧站导入任务时，先核实源目录和目标目录。

```bash
npx tsx scripts/migrate-gp-blogs.ts --source ../gp-blogs --target . --dry-run
npx tsx scripts/migrate-gp-blogs.ts --source ../gp-blogs --target . --check
```

默认模式为预演。`--check` 只读比对迁移预期与当前文件。新站独立维护后存在差异是可能的，逐项判断。`--write` 会写入文档、图片、许可、课程与时间线配置、`migration/` 下的清单和报告，也可能删除计划中的旧文件。`--force` 可绕过校验阻止。真实重导前检查写入与删除范围，优先在隔离目标验证，保护迁移后的人工编辑和自动收录逻辑。

`migration/manifest.json`、`migration/redirects.json`、`migration/report.json` 用于追溯导入。当前页面生成逻辑没有直接消费重定向清单，移动已发布文章时另行验证旧网址能否访问。

### GitHub Pages

- [部署工作流](.github/workflows/deploy.yml) 在推送 `main` 或手动触发时运行。构建任务使用 Ubuntu、Node 24、`NODE_OPTIONS=--max-old-space-size=6144`，以 `fetch-depth: 0` 获取完整提交历史。
- 需要复现 CI 装包时执行 `npm ci --registry=https://registry.npmjs.org --replace-registry-host=always`。工作流依次构建、执行 `npm run test:dist`、上传 `dist/`，再由独立部署任务发布到 GitHub Pages。类型检查、内容单测、开发服务和动效测试需按改动另行运行。
- `dist/`、`.astro/`、`node_modules/` 是生成目录。提交源文件、相应附件和有意修改的锁文件，避免提交凭据、测试样例残留及本地构建产物。若只修改根目录的 Agent 指南，站点内容无需增添任何页面。
- 变更路由、收录规则、脚本命令或部署流程后，同步更新本文与直接受影响的配套文档。保留稳定的入口、约束与验证方法，避免把当前页面总数、机器路径或一次性能测试结果当成长期约定。
