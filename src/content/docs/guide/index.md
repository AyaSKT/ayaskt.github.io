---
title: 指南
description: 从本地开发到渲染管线，两篇文档建立对本站的最小认知。
section: guide
category: 分区导览
order: 0
badge: 导览
updatedAt: 2026-12-15
math: false
---

## 这个分区讲什么

指南回答两个问题：站点怎样在本地跑起来，以及一篇 Markdown 究竟怎样变成页面。前者给你命令与写作约定，后者把 glob loader、remark / rehype 插件链和客户端脚本的分工说清楚。

| 入口 | 你会读到 | 适合何时阅读 |
| --- | --- | --- |
| [快速开始](../getting-started.md) | 三条命令跑通开发环境、frontmatter 字段、莫奈配色体系 | 第一次打开仓库 |
| [系统架构](./architecture.md) | 渲染管线、主题切换时序、搜索状态机与视图过渡 | 需要改动构建或样式 |

## 读完之后的预期

- 能独立新建一篇通过 schema 校验的文档，并知道它会被挂到哪个分区；
- 理解路由由文件路径推导，`index.md` 会成为所在分区的落地页；
- 遇到渲染问题时，先判断问题出在 remark 阶段还是 rehype 阶段，再动插件。

## 接下来

按上面的顺序读即可；如果你只想改样式，可以直接跳到[系统架构](./architecture.md)的外壳层一节，再回到[快速开始](../getting-started.md)确认 token 的来源。
