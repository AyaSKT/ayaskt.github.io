# 内容与课程维护

供处理内容模型、课纲、归档、搜索或 Markdown 编译的 Agent 查阅。下文源码路径以仓库根目录为准。

[项目入口与验证命令](../../AGENTS.md) · [日常写作](../../WRITING-STYLE.md) · [客户端实现](frontend.md)

## 内容、路由和课程自动收录

### 文件与元信息

- 内容集合 `docs` 匹配 `src/content/docs/` 下的 `.md`、`.mdx`，排除 `**/attachments/**`。新讲义优先普通 Markdown。组件语法用 MDX。正文示例、图片归档和双语术语详见 [写作指南](../../WRITING-STYLE.md)。
- 学年目录下第一层是课程，再往下是章节。例如 `year3/cps/part-1/` 表示通信原理与系统的第 1 部分。现有课程的分组和短标题见 [课程预设](../../src/data/courses.ts)，新课程由目录发现。不要在文档里另维护一份课程总表。
- `notes/` 收录独立笔记，入口在“杂项 → 独立笔记”。未指定分类时用第一层主题目录，直接放在根下时用“笔记”。`misc/golden-songs/`、`misc/changelog.md` 是有专门逻辑的杂项入口。`guide/`、`syntax/` 和 `getting-started.md` 用于说明与示例。
- 文件头可省略。标题依次取 `title`、开篇一级标题和文件名。`index` 的后备标题取目录名。摘要默认取清洗后正文的前 120 个字符。`takeDocTitle()` 由渲染和搜索共用，页头已显示的标题会从正文移除，遇到不同的首章标题则保留并降级。每个文档页只应有一个 H1。
- `section` 在校验学期前按已知目录确定。`year3` 可填 `year3-fall` 或 `year3-spring`，`early` 可填 `year1-spring`、`year2-fall`、`year2-spring`。其他分区省略 `semester`。跨学年搬运文件时清除过期的学期值，已有课程会继承课纲的学期。
- `draft: true` 在本地站点和生产站点都不展示。内容同步仍会解析源文件，语法错误仍可能导致构建失败。提交的源文件仍存在于仓库。`stub` 是占位页，`legacy` 和课程下的 `legacy/` 用于旧版归档，均与草稿有别。保留仍需访问的历史路由。

### ID、路由与链接

- 文档 `id` 保留扩展名，例如 `year4/cc/lecture-1.md`。`route` 为 `year4/cc/lecture-1`，`href` 为 `/docs/year4/cc/lecture-1`。使用 [doc-routes.ts](../../src/lib/doc-routes.ts) 的 `sourceToRoute`、`docHref`、`resolveDocLink`，路径逐段规范化，末尾 `index` 折叠。
- `foo.md` 与 `foo/index.md`、同名 MD/MDX、规范化后重名的路径会争用网址。`getLibrary()` 检查重复路由并报告冲突源文件。移动文档要搜索旧 id、旧网址、相对链接、锚点和图片引用，注意中文编码与 Linux 的路径大小写。
- 文章互链用实际文件后缀，可附查询串和锚点。保留已被引用的 `{#anchor}`。相对链接改写并不证明目标存在。脚本中的方括号路由文件名要引用，例如 `git diff -- 'src/pages/docs/[...id].astro'`。

### 谁决定显示位置

1. [docs.ts](../../src/lib/docs.ts) 的 `getLibrary()` 返回 `{ docs, courses }`。生产构建复用同一份快照，开发模式重读当前集合。`getAllDocs()` 只返回处理后的文档。新增消费者优先复用这里的结果，避免直接查集合导致草稿或虚拟首页处理不同。
2. [course-catalog.ts](../../src/lib/course-catalog.ts) 按实际文件夹归属课程。`src/data/courses.ts` 提供课程名、短标题、学期、外链、既有分组与顺序。WSN 的侧栏和首页共用 [wsn.ts](../../src/data/wsn.ts) 的主题和讲次顺序，双语卡片文案也在这里维护。新文件按 `order` 和文件名自然序插入相应层级，已删除条目跳过。保留手写的教学顺序，避免把全课简单按文件名重排。
3. 新课程没有 `index.md` 或 `index.mdx` 时，用文件夹名合成 `generated: true` 的虚拟首页。它有可链接的路由和搜索词条，磁盘上没有源文件。可添加真实首页指定课程名、编号、学期和说明。第三年或早期的无学期新课进入“其他课程”。
4. [course-navigation.ts](../../src/lib/course-navigation.ts) 生成每门课的树、面包屑和上一篇/下一篇。未归属课程的文章回退到 [doc-tree.ts](../../src/lib/doc-tree.ts)。[doc-toc.ts](../../src/lib/doc-toc.ts) 管页内标题层级，支持 `tocMaxDepth` 与 `tocExclude`。修改时区分全站导航、左侧课纲和右侧本页大纲。
5. [CourseIndex.astro](../../src/components/mdx/CourseIndex.astro) 和 [course-index.ts](../../src/lib/course-index.ts) 在课程首页用 `managedCourseGroups` 合并课纲及双语卡片预设。顶层内嵌 `CourseIndex` 由 MDX 语法树识别，已有时路由不会追加第二份。普通页面仍可按分区分类聚合或显式编组，显式编组缺失 id 会报错。
6. [nav-rail.ts](../../src/lib/nav-rail.ts) 与 [site.ts](../../src/config/site.ts) 决定全站入口。按完整路径段和最长作用域匹配，中文路径需兼顾浏览器编码。

常规新增讲义无需逐条修改 `courses.ts`、课程的 `index.mdx` 或 `src/data/timeline.ts`。确需变更历史短标题、分组、题记、封面时，检查其手写覆盖项是否优先于文档元信息。

## 时间线、书架与搜索

### 日期与聚合

- [note-dates.ts](../../src/lib/note-dates.ts) 只为缺日期的非索引文档补值。显式 `updatedAt` 优先，干净的已跟踪文件取最近一次相关 Git 提交时间。未提交的新文件、已修改的文件和无可用历史的副本回退到文件修改时间。日期查询使用仓库相对路径，CI 需要完整 Git 历史。
- [timeline.ts](../../src/lib/timeline.ts) 的 `buildTimeline` 按 `Asia/Shanghai` 切月。课程按 `courseId`、独立笔记按分类分桶，二者使用分开的键。`dateOverrides` 只改变归档月份，页面上的更新时间仍用文章本身的日期。排查跨月差异时核对时区和这份映射。
- [时间线配置](../../src/data/timeline.ts) 收录 `year4`、`year3`、`early`、`notes`。跳过草稿、索引、旧版、占位和缺少有效日期的文档。`excludedDocIds` 精确排除旧版 MS 复习资料，同目录新笔记正常进入时间线。勿据此屏蔽整门课或整个 `notes`。
- 历史阶段的 `groupOverrides` 可覆盖课程显示名、题注、封面、裁切位置和顺序。`noteIds` 指定已编排的顺序，未列出的笔记自动追加。成员变化时旧讲次范围会隐藏。含新笔记的月份按组内最新时间排序，历史月份保留编排。
- 阶段的 `cover: null` 禁用讲义封面，允许采用[课程首页的配图和歌词](../../WRITING-STYLE.md#153-无封面课程的时间线配图)。整课 `CourseIndex hideCover` 或当月找不到讲义封面时也可用这对素材。单独指定的阶段图片和题注优先。同步时从 MDX 语法树提取 `artwork`，在 `assetImports` 和 `imageImports` 登记图片及其字段路径。时间线按 `courseId` 读取课程根目录的首页，跨月复用，不计入讲义篇数。
- `src/lib/home-library.ts` 的 `courseSummary` 统计正式讲义和最近更新月份，金曲与更新日志有单独文案。时间线与书架的统计口径不同，独立笔记可进时间线但不作为一门课上架。
- `recentTimelineCards` 取时间线前四组。主卡显示组内最新三篇，课程标题优先指向课程首页，独立笔记组回退到最新文章。`HomeUpdate.astro` 中的课程入口与讲义入口要能分别点击，避免嵌套链接和覆盖层挡住讲义。

### 搜索与阅读统计

1. `src/lib/doc-text.ts` 从语法树提取纯文本与标题，`src/lib/reading-meta.ts` 计算阅读量。同步时把 `search`、`readingStats` 和 `inlineIndex` 缓存在条目中。扩展语法时同时检查页面渲染和文本提取，二者使用不同的处理链。
2. `src/pages/search-index.json.ts` 优先复用渲染标题及缓存，必要时才并发受限地回退渲染。更新日志有单独的正文裁剪逻辑，避免一篇超长历史记录淹没搜索结果。索引字段与 `src/scripts/search.ts` 的 `SearchEntry` 保持一致。
3. `src/components/SearchModal.astro` 提供对话框。`src/scripts/search.ts` 按 `BASE_URL` 读取索引并复用请求。保留中文输入法合成处理、NFKC 归一、分词和双字匹配、防抖、异步结果失效、键盘与焦点恢复。修改后分别搜索中文词组、英文术语、章节名和公式。
4. 新 MDX 组件如需被搜到，审查 `searchableProps`。仅提取可见的字符串字面量和正文，避免表达式、导入源码、URL 或私有数据混入索引。歌词检索保留基字，译文插槽避免重复计数。

## Markdown、MDX 和资源处理

### 编译顺序

以 `astro.config.mjs` 的实际插件数组为准。调整顺序前先为相关语法添加最小样例，并用现有 Markdown 与 MDX 各验证一次。

- 数学和标准指令解析在前，`remarkVitepressSyntax` 兼容旧容器写法。`remarkHeadingIds` 处理 `{#id}`，`remarkDocTitle` 处理首标题，`remarkVitepressLinks` 改写相对文档链接。
- Alert、代码元数据和学术容器在 Mermaid 与思维导图转换前处理。`remarkLocalImages` 放在用户 remark 插件末尾，交给 Astro 内置图片收集器。保持 Shiki 的 `shiki-vitepress.ts` 行标记、明暗主题和代码复制语义。
- rehype 顺序为 `rehypeHeadingIds → rehypeMd3Code → rehypeKatex → rehypeProse → rehypeHeadingAnchors`。标题先获得稳定锚点，`rehypeProse` 再从 KaTeX 结果提取原始 TeX、复制入口和高度信息。保留 MathML、选区、键盘复制和打印排版。
- 正文与导图共享 [KaTeX 配置](../../src/config/math.ts)。公式语法由插件处理，不依赖手填 `math: true`。保留 `trust: false`。`throwOnError: false` 意味着构建成功仍可能出现错误公式，检查实际页面和相关样例。
- `mdx({ optimize: true })` 会折叠静态子树，减少长篇公式生成的大量 JSX。改动这项或提高搜索渲染并发时观察构建峰值内存。

### 组件与图片

- [MDX 组件白名单](../../src/components/mdx/index.ts) 由文档路由传给 `Content`。新组件在此注册，补充实际用例与测试。`CourseIndex`、`LyricCard`、`LyricCover`、`LyricLine`、`SongCard`、`MindMap`、`Confetti` 都有现成实现。
- 讲义配图优先用相邻的 `attachments/<笔记文件名去后缀>/` 和相对路径。共享图片放 `src/assets/`，直接按路径发布的图标、许可等放 `public/`。`src/plugins/remark-local-images.ts` 处理正文，`src/lib/local-images.ts` 和 `src/components/content/ContentImage.astro` 处理组件侧资源。替换文件时检查源码大小写、封面描述、裁切与产物 URL。
- 本地可优化的栅格图交给 Astro 和 Sharp 处理。正文路径归一插件跳过 SVG、GIF 和外链。不要修改 `dist/_astro/` 中的指纹文件。导入素材时保留署名与许可，留意 `LICENSE-material-symbols`、`public/fluted-glass/credits.txt`。

## 修改数据模型时的检查顺序

以给文章增加可选的“先修文章”列表为例。以下是扩展步骤，不代表项目已有该字段。

1. 先确定值的含义。若引用的是站内文章，可用含扩展名的文档 id，最终地址从已发布集合取。明确空数组、失效 id、自引用、草稿和重复项的处理。
2. 在内容配置中添加可选字段或安全默认值。保留旧文档的渲染结果，检查虚拟首页是否也需要补默认值。跨文档关系在拿到完整集合后解析，避免每篇文章重新读取全库。
3. 在数据层建立一次 id 到文档的映射，展示层只消费解析好的标题和 href。若仅在文章页使用，无需把列表复制进导航岛、时间线或搜索 JSON。
4. 用无文件头的旧笔记、有效引用和撤回目标的样例测试。检查生成链接、搜索是否意外包含内部字段，确认写作指南说明了格式及无值时的行为。

## 扩展学年或学期

已有学年下开课只放文件。新增学年属于站点结构调整，建议按下面顺序核对。

| 决策 | 涉及的文件和行为 |
| --- | --- |
| 分区与学期定义 | `src/config/site.ts` 的类型、分区顺序、显示名和导航，`src/content.config.ts` 的学期校验，`src/data/courses.ts` 的课程类型 |
| 文件如何归属 | `src/lib/course-catalog.ts` 的学年识别与课程 id，`src/lib/nav-rail.ts` 的分组、学期标签、空组和无学期回退 |
| 页面如何消费 | `src/data/timeline.ts` 的收录范围，`src/lib/home-library.ts` 的学期短标签，首页筛选和 `DocsLayout.astro` 的标题布局 |
| 验收 | 同名课程跨学年、只有草稿的目录、首篇触发虚拟首页，再用真实首页替换。检查 `tests/dist/migrated-content.test.mjs` 的路径匹配与分区范围，并在手机端核对每个分组的链接 |

若这些规则随学年反复调整，先把分区与学期的对应关系集中到无运行时依赖的配置里，再由校验和导航读取。浏览器代码不要导入带图片、文件系统或 Astro 虚拟模块的服务端配置。
