/**
 * 迁移脚本的共享契约。
 *
 * 所有模块只依赖这里的类型与常量，避免 `markdown` / `components` / `assets` 之间
 * 各自发明一套字段名。这里不 import 任何 Node 内置模块，因此可以直接被测试引用。
 */
import type { DocSemester } from '../../src/config/site.ts';
import type { CourseExternalLink } from '../../src/data/courses.ts';

/** 站点目录：迁移结果的落地根目录（相对仓库根）。 */
export const DOCS_CONTENT_DIR = 'src/content/docs';

/** 迁移产物目录：manifest 与校验报告都落在这里，不污染 `src/`。 */
export const MIGRATION_OUTPUT_DIR = 'migration';

/** 迁移清单：记录脚本写过哪些文件，`--check` 与幂等写盘都靠它。 */
export const MANIFEST_FILE = 'manifest.json';

/** 端到端校验报告。 */
export const REPORT_FILE = 'report.json';

/** 重定向表：旧站路由 → 新站路由。 */
export const REDIRECTS_FILE = 'redirects.json';

/** 导航轨的四个分区。 */
export type SectionId = 'year4' | 'year3' | 'early' | 'misc';

/** 目标文档的扩展名：正文没有 Vue 组件时保持 `.md`。 */
export type DocFormat = 'md' | 'mdx';

/** 一门课程（含杂项的两条伪课程）的静态声明。 */
export interface CourseDefinition {
  /** 课程 id，同时写进每篇文档的 `courseId`。 */
  readonly id: string;
  readonly section: SectionId;
  /** 只在 year3 / early 里出现；misc 的文档不带学段。 */
  readonly semester?: DocSemester;
  /** 课程全名，例如 `通信原理与系统 CPS`。 */
  readonly title: string;
  /** 导航轨提示里的短名，例如 `CPS`。 */
  readonly shortName: string;
  /** 课程缺省副标题：没有笔记时导航轨显示它。 */
  readonly category: string;
  readonly order: number;
  /** 旧材料：文档不参与时间线，也不计入笔记数。 */
  readonly legacy: boolean;
  /** 早期课程的 DT5EDU 外链。 */
  readonly externalLinks: readonly CourseExternalLink[];
  /** 源仓库里归入这门课的目录（POSIX，无尾斜杠，相对源根）。 */
  readonly sourceDirs: readonly string[];
  /** 直接归入这门课的单个源文件（相对源根），例如根目录的 `changelog.md`。 */
  readonly sourceFiles: readonly string[];
  /** 目标目录（相对 `src/content/docs`，POSIX，无尾斜杠）。 */
  readonly targetDir: string;
}

/** 扫描出来的一个源文件。 */
export interface SourceFile {
  /** 绝对路径。 */
  readonly absolutePath: string;
  /** 相对源根的 POSIX 路径，例如 `Y3S1/CPS_N/Lecture 1.md`。 */
  readonly sourcePath: string;
}

/** 目录遍历与读取的最小抽象：真实实现走 `node:fs`，测试用内存夹具。 */
export interface DiscoveryFs {
  /** 递归列出目录下的全部普通文件；不跟随符号链接，顺序不作保证。 */
  walk(absoluteRoot: string): string[];
  readFile(absolutePath: string): string;
  exists(absolutePath: string): boolean;
}

/** 一篇待迁移文档的静态信息：正文与组件处理之前的形态。 */
export interface MigrationDoc {
  /** 相对源根的 POSIX 路径。 */
  readonly sourcePath: string;
  /** 所属课程 id。 */
  readonly courseId: string;
  /** 目标 id 主干（相对 docs 根、不含扩展名），例如 `year3/cps/lecture-1`。 */
  readonly targetBase: string;
  /** 目标目录（相对 docs 根），例如 `year3/cps`；附件目录挂在它下面。 */
  readonly targetDir: string;
  /** 目标文件名主干，也是附件目录名，例如 `lecture-1`。 */
  readonly slug: string;
  /** 课程首页（`index.md` / `index.mdx`）。 */
  readonly isLanding: boolean;
  /** 旧材料：`Y3S1/CPS/**`。 */
  readonly legacy: boolean;
  /** 占位稿：`EPMF/Block 3` 的两篇补充阅读。 */
  readonly stub: boolean;
  /** 课程内顺序，从 1 开始；导航树按它排。 */
  readonly order: number;
  /** 源文件 frontmatter（已解析的 YAML 对象）。 */
  readonly frontmatter: Readonly<Record<string, unknown>>;
}

/** 目标文档的 frontmatter，字段与 `src/content.config.ts` 的 schema 对齐。 */
export interface DocFrontmatter {
  title: string;
  titleEn?: string;
  description: string;
  section: SectionId;
  semester?: DocSemester;
  category: string;
  order: number;
  courseId: string;
  updatedAt?: string;
  math?: boolean;
  cover?: string;
  coverAlt?: string;
  subtitle?: string;
  courseCode?: string;
  stub?: boolean;
  legacy?: boolean;
  tocMaxDepth?: number;
  tocExclude?: readonly string[];
  docMeta?: boolean;
  pdf?: boolean;
  author?: string;
  badge?: string;
}

/** 一篇处理完、尚未写盘的文档。 */
export interface RenderedDoc {
  readonly doc: MigrationDoc;
  readonly format: DocFormat;
  readonly frontmatter: DocFrontmatter;
  readonly body: string;
  readonly imports: readonly ComponentImport[];
  /** 正文里引用到的目标图片（相对 docs 根的 POSIX 路径）。 */
  readonly assets: readonly string[];
}

/** `.mdx` 顶部生成的一条静态 import。 */
export interface ComponentImport {
  /** 绑定名，例如 `__img1`。 */
  readonly binding: string;
  /** 相对当前 `.mdx` 的 import 路径，例如 `./attachments/lecture-1/cover.jpg`。 */
  readonly source: string;
}

/** `CourseIndex` 把封面挂到某一篇讲义上：主流程据此补 `frontmatter.cover`。 */
export interface CoverAssignment {
  /** 目标文档 id（含扩展名）或 `targetBase`，由解析器给出的规范形式。 */
  readonly docId: string;
  /** 源仓库里的封面图绝对路径。 */
  readonly sourcePath: string;
  readonly alt?: string;
}

/** 迁移清单里的一条记录。 */
export interface ManifestEntry {
  /** 相对仓库根的 POSIX 路径。 */
  readonly path: string;
  /** 内容 SHA-256，`--check` 用它判断是否需要重写。 */
  readonly sha256: string;
}

/** `migration/manifest.json` 的结构。 */
export interface MigrationManifest {
  readonly version: 1;
  /** 生成时间只写一次：已存在清单时沿用，保证幂等。 */
  readonly generatedAt: string;
  /** 15 篇示范页：脚本永不改写它们。 */
  readonly preserved: readonly string[];
  readonly docs: readonly ManifestEntry[];
  readonly assets: readonly ManifestEntry[];
  readonly generated: readonly ManifestEntry[];
}

/** 一次迁移的统计，写进控制台与报告。 */
export interface MigrationStats {
  docs: number;
  assets: number;
  mdx: number;
  links: number;
  anchors: number;
  timelineGroups: number;
  timelineNotes: number;
}
