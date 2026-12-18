# Ayaskt 笔记助手

在 VS Code 桌面版打开博客根目录或写作工作区。在 `src/content/docs/` 下打开或新建 `.mdx` 笔记时，左侧自动显示写作工具，右侧打开实时预览，光标留在源码编辑器。切换笔记会复用分栏。普通 `.md` 笔记可点击编辑器右上角的书本按钮手动预览。草稿和未保存改动也能看，无需启动开发服务器。

## 安装与环境

通用 VSIX 可用于 Windows、macOS 和 Linux 的桌面版 VS Code 1.97 及以上版本。按 `F1`，运行 **Extensions: Install from VSIX…**，选择 `ayaskt-notes-0.3.0.vsix`。也可使用命令行。

```sh
code --install-extension tools/ayaskt-notes/ayaskt-notes-0.3.0.vsix
```

插件在受信任的本地博客工作区内启用。实时渲染和笔记索引使用博客项目自己的 Node 和 npm 依赖。新电脑建议安装 Node 24，在博客根目录运行 `npm ci`。每个平台单独装依赖，避免跨系统复制 `node_modules`。若 VS Code 无法找到 Node，在设置中搜索 `ayasktNotes.nodePath`，填入可执行文件的完整路径。已有开发环境可直接使用。

## 独立写作配置

在 VS Code 中打开仓库根目录的 `Ayaskt-Notes.code-workspace`，使用「Ayaskt 笔记」配置。资源管理器会隐藏开发和构建目录，保留笔记、素材和写作指南。直接打开博客文件夹仍可使用原开发配置。

在其他电脑上可先从 VS Code 的「配置文件」界面导入 `.vscode/Ayaskt-Notes.code-profile`，再在新配置下安装本地笔记助手 VSIX。导入文件包含 Night Owl、Material Icon Theme、MDX 和简体中文语言包的市场清单。MDX 保留语法高亮，关闭额外的语言服务器，博客自定义语法交给笔记助手检查。中文语言包由 VS Code 共享，界面语言可在「配置显示语言」中选择。

首次关联工作区时，也可以在博客根目录执行以下命令。

```sh
code --profile "Ayaskt 笔记" Ayaskt-Notes.code-workspace
```

## 日常写作

| 操作 | Windows 和 Linux | macOS |
| --- | --- | --- |
| 打开实时预览 | `Ctrl+K` 后按 `Shift+P` | `⌘K` 后按 `Shift+P` |
| 打开模板选择器 | `Ctrl+K` 后按 `Shift+I` | `⌘K` 后按 `Shift+I` |
| 粘贴剪贴板图片 | `Ctrl+V` | `⌘V` 或 `Ctrl+V` |
| 触发片段补全 | `;` 或 `；` 加英文前缀 | 同左 |
| 跳至下一个填写位置 | `Tab` | `Tab` |

1. 点 **新建**，选择当前课程、独立笔记或自定义目录。输入 `year4/cc/lecture-7` 会创建 `year4/cc/lecture-7.mdx`，可直接使用站内组件。若要写普通 Markdown，在文件名末尾加 `.md`。新文件只写入一级标题，创建前会检查同名文件和规范化后冲突的网址。
2. 输入 `;definition`、`;exercise`、`;equation`、`;mermaid` 或 `;mindmap`。也能从 `:::` 补全容器，在 MDX 中从 `<` 补全组件。侧栏支持按中文、代码和前缀检索。点名称插入，点眼睛先看示例。支持选区的片段会保留选中的内容。
3. 选中完整的公式、容器或图表，点 **选区预览**。取消选择恢复全文。全文预览默认双向绑定滚动。双击预览正文跳回对应源行。预览中还可切换主题、展开解答、切换代码组、缩放导图、打开站内笔记。
4. 将截图复制到剪贴板后直接粘贴。比如在 `lecture-7.md` 中粘贴 PNG，图片会存到 `./attachments/lecture-7/image.png`，并插入带有可编辑说明的 Markdown 图片引用。重名时添加序号。**图片** 按钮也能从磁盘选择文件，**链接** 按钮按标题或路径搜索其他笔记并使用相对地址。
5. 编辑时会检查围栏、容器闭合和 MDX 专用标签。开启实时预览或点 **检查** 可进一步检查 YAML、MDX 解析、KaTeX、重复锚点、缺失的相对笔记链接及站内图片。打开 VS Code 的「问题」面板查看行号。Mermaid 错误直接显示在对应图表处。

如果扩展入口未出现，可用 `F1` 搜索「Ayaskt 笔记」。使用本插件的 **实时分栏预览** 查看自定义语法。原有 Markdown 预览仍可单独使用。

## 左右滚动

全文预览顶部的链条按钮显示当前状态。默认 **滚动已绑定**，在源码或预览中上下滚动，另一栏会跟到对应段落。点击切换到 **滚动已解绑** 后，可以在一边对照前文，另一边继续往下写。重新绑定时预览会先对齐左栏当前视口，光标和选区保持原位。

也可用 F1 搜索「绑定或解绑左右滚动」。每个工作区单独记住选择。选区预览和模板示例临时暂停联动，回到全文后恢复。长公式、折叠解答和图片的高度与源码行数不同，位置按相邻内容块估算。

## 设置和范围

- `ayasktNotes.autoOpenMdx` 默认开启。手动关闭预览后，回到同一篇正文不会立即重开。打开另一篇 MDX 时会再次自动展开。若希望始终手动打开，在设置中搜索此项并取消勾选。开关只控制 VS Code 工作区内的自动展开，不修改系统的文件关联。

- `ayasktNotes.pasteImages` 默认开启。图片粘贴使用 VS Code 的文档粘贴接口，需启用 `editor.pasteAs.enabled`。若其他扩展接管图片，可在「粘贴为」里选择「归档到当前笔记并插入图片」，或在 `editor.pasteAs.preferences` 中优先使用 `markdown.link.image.attachment.ayaskt`。只接收带图像文件数据的剪贴板内容，单独复制路径时请用 **图片** 按钮。
- `ayasktNotes.delay` 默认为 260 毫秒。后台进程按需启动，空闲五分钟退出。预览使用本地样式、系统字体和博客已有的 KaTeX、Mermaid、Markmap 等资源。修改博客插件、配置或依赖后可重新加载窗口。
- 实时预览复用 `astro.config.mjs` 的 Markdown 渲染配置。MDX 组件提供静态预览，支持歌词与封面、歌曲信息、课程索引、思维导图、点击播放彩带和示例开关。只读取静态属性、可解析的字面量和本地图片导入。不会执行笔记里的任意表达式、加载未知组件、请求外链图片或播放音乐。站点完整导航、图片优化、播放器和自定义 JavaScript 行为请在博客中核对。
- 仅处理 `src/content/docs/` 中的 `.md` 与 `.mdx`，跳过 `attachments`。使用多根工作区时按笔记所在项目操作，无当前笔记时新建默认采用第一个匹配的博客。

## 维护

在博客根目录运行以下命令。打包脚本通过 npx 调用指定版本的 VSCE，产物位于本目录。

```sh
npm --prefix tools/ayaskt-notes test
npm --prefix tools/ayaskt-notes run package
```

片段在 `src/catalog.cjs` 统一维护。`src/worker.cjs` 在工作区 Node 子进程内读取站点配置，`src/mdx.cjs` 负责静态组件转换。扩展不向站点注入路由，也不把未保存的内容写进笔记库。
