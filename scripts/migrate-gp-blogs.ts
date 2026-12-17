/**
 * `gp-blogs` → `astro-blog` 的全量迁移入口。
 *
 * 用法：
 *   npx tsx scripts/migrate-gp-blogs.ts --source ../gp-blogs [--target .] [--dry-run]
 *   npx tsx scripts/migrate-gp-blogs.ts --source ../gp-blogs --write
 *   npx tsx scripts/migrate-gp-blogs.ts --source ../gp-blogs --check
 *
 * 设计约束：
 * - 发现、清洗、改写、校验全部是纯函数，文件系统只在读源与写目标时出现；
 * - 目标目录里已存在的示范页一律不写（manifest 里记下 `preserved`）；
 * - 同一份源树重复执行，产出逐字节一致：清单里的 `generatedAt` 只在第一次生成；
 * - `--check` 不回写任何文件，只比对预期内容与磁盘现状。
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import type { Dirent } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { DOCS_CONTENT_DIR } from './migration/types.ts';
import type {
  ComponentImport,
  CourseDefinition,
  DocFormat,
  DocFrontmatter,
  MigrationDoc,
  MigrationManifest,
  MigrationStats,
  RenderedDoc,
  SectionId,
} from './migration/types.ts';
import { COURSE_DEFINITIONS, CHANGELOG_SOURCE, LICENSE_COPIES } from './migration/overrides.ts';
import { discoverDocs, readFrontmatter } from './migration/discover.ts';
import {
  buildCourseCatalog,
  parseSidebarConfig,
  renderCoursesFile,
  renderMsLanding,
  sidebarOrderHints,
} from './migration/catalog.ts';
import type { CourseCatalogEntry, SidebarGroup, SidebarModel } from './migration/catalog.ts';
import { migrateDocImages, planAsset, writeAssets } from './migration/assets.ts';
import type { AssetFs, AssetPlan } from './migration/assets.ts';
import { hasVueComponents, transformComponents } from './migration/components.ts';
import type { ReferenceOptions } from './migration/components.ts';
import { cleanMarkdown, deriveDescription, serializeFrontmatter, splitCourseHeading, removeFirstH1 } from './migration/markdown.ts';
import { buildRedirects, collectHeadingIdsSafe, rewriteDocLinks } from './migration/routes.ts';
import type { HeadingIndexEntry } from './migration/routes.ts';
import { buildTimelineConfig, parseTimelineEntries, parseTimelineMeta, planTimelineCovers } from './migration/timeline.ts';
import type { TimelineCoverImport, TimelineEntryRecord, TimelineMeta } from './migration/timeline.ts';
import { validateMigration, serializeReport } from './migration/validate.ts';
import type { ValidationParseError, ValidationReport } from './migration/validate.ts';

/** 运行模式：`dry-run` 只算不写，`write` 落盘，`check` 只做比对。 */
export type MigrationMode = 'dry-run' | 'write' | 'check';

/** `runMigration` 的入参。 */
export interface MigrationOptions {
  /** 旧站根目录（绝对路径）。 */
  readonly sourceRoot: string;
  /** 新站根目录（绝对路径），默认仓库根。 */
  readonly targetRoot: string;
  readonly mode: MigrationMode;
  /** 覆盖目标目录里没有清单记录的文件。 */
  readonly force?: boolean;
  /** 生成清单时用的时间；测试注入固定值以保证幂等。 */
  readonly now?: Date;
}

/** 一条写盘计划。 */
export interface PlannedFile {
  /** 相对目标根的 POSIX 路径。 */
  readonly path: string;
  readonly status: 'create' | 'update' | 'unchanged' | 'delete';
}

/** `runMigration` 的结果。 */
export interface MigrationResult {
  readonly ok: boolean;
  readonly stats: MigrationStats;
  readonly plan: readonly PlannedFile[];
  readonly report: ValidationReport;
  /** 需要人工处理的问题（校验错误 + 链接 / 图片解析失败）。 */
  readonly issues: readonly string[];
  readonly warnings: readonly string[];
}

/** 迁移脚本抛出的错误：CLI 里转成一行红字 + 退出码 1。 */
class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationError';
  }
}

/* -------------------------------------------------------------------------------------------------
 * 文件系统适配
 * ---------------------------------------------------------------------------------------------- */

/** 递归列出目录下全部普通文件，跳过符号链接与目录。 */
function walkFiles(root: string): string[] {
  const output: string[] = [];
  const stack: string[] = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined) break;
    let entries: Dirent[];
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(absolute);
      else if (entry.isFile()) output.push(absolute);
    }
  }
  return output.sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
}

/** 发现阶段用的文件系统实现。 */
function discoveryFs(): { walk(root: string): string[]; readFile(file: string): string; exists(file: string): boolean } {
  return {
    walk: walkFiles,
    readFile: (file) => readFileSync(file, 'utf8'),
    exists: (file) => existsSync(file),
  };
}

/** 资产阶段用的文件系统实现。 */
function assetFs(): AssetFs {
  return {
    readFile: (file) => new Uint8Array(readFileSync(file)),
    writeFile: (file, bytes) => {
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, bytes);
    },
    mkdirp: (dir) => mkdirSync(dir, { recursive: true }),
    exists: (file) => existsSync(file),
  };
}

/** 文本的 SHA-256，清单与比对都用它。 */
function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

/** 读文本，不存在返回空串。 */
function readTextIfExists(file: string): string {
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
}

/** 读 JSON，不存在或解析失败返回 undefined。 */
function readJsonIfExists(file: string): unknown {
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as unknown;
  } catch {
    return undefined;
  }
}

/** 取 frontmatter 里的字符串字段。 */
function frontmatterString(doc: MigrationDoc, key: string): string | undefined {
  const value = doc.frontmatter[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/** 更新日志在杂项里的固定顺序：金曲第一，日志第二。 */
const CHANGELOG_ORDER = 2;

/* -------------------------------------------------------------------------------------------------
 * 旧站配置：侧栏切分
 * ---------------------------------------------------------------------------------------------- */

/** 侧栏链接 → 源根相对路径（与 catalog 的口径一致，用于判断归属）。 */
function sidebarSourcePath(link: string): string | undefined {
  const trimmed = link.trim();
  if (!trimmed || /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed) || trimmed.startsWith('//')) return undefined;
  const withoutTail = trimmed.split('#')[0]?.split('?')[0] ?? '';
  if (!withoutTail.trim()) return undefined;
  const isDirectory = withoutTail.endsWith('/');
  let sourcePath = withoutTail
    .replace(/\\/g, '/')
    .split('/')
    .filter((segment) => segment && segment !== '.')
    .join('/')
    .replace(/^\/+/, '');
  if (!sourcePath) return undefined;
  if (isDirectory) return `${sourcePath}/index.md`;
  sourcePath = sourcePath.replace(/\.html?$/i, '');
  return /\.mdx?$/i.test(sourcePath) ? sourcePath : `${sourcePath}.md`;
}

/** 收集一个侧栏分组的全部叶子链接。 */
function collectSidebarLinks(group: SidebarGroup): string[] {
  const links: string[] = [];
  const walk = (items: readonly { link?: string; items?: readonly { link?: string; items?: readonly unknown[] }[] }[]): void => {
    for (const item of items) {
      if (item.link) links.push(item.link);
      if (item.items) walk(item.items as Parameters<typeof walk>[0]);
    }
  };
  walk(group.items);
  return links;
}

/** 源路径是否落在课程目录里。 */
function underCourse(sourcePath: string, course: CourseDefinition): boolean {
  return [...course.sourceDirs, ...course.sourceFiles].some(
    (dir) => sourcePath === dir || sourcePath.startsWith(`${dir}/`),
  );
}

/**
 * 把旧站侧栏切成「每门课自己的分组」。
 *
 * 优先取「叶子链接全部属于该课程」的最深分组：`early/EP` 里的 `MS Review Notes`
 * 因此会整体摘给 `ms`，而不是被 `EP` 的大分组吞掉；找不到时退回「至少命中一篇」。
 */
function sidebarsByCourse(model: SidebarModel | undefined): Record<string, SidebarModel> {
  const result: Record<string, SidebarModel> = {};
  if (!model) return result;
  const candidates: { group: SidebarGroup; links: string[] }[] = [];
  for (const group of model.groups) {
    const links = collectSidebarLinks(group);
    if (links.length > 0) candidates.push({ group, links });
  }

  for (const course of COURSE_DEFINITIONS) {
    const owned = candidates.filter((candidate) => {
      const sources = candidate.links
        .map(sidebarSourcePath)
        .filter((value): value is string => value !== undefined);
      return sources.length > 0 && sources.every((sourcePath) => underCourse(sourcePath, course));
    });
    const fallback = owned.length > 0
      ? owned
      : candidates.filter((candidate) => candidate.links.some((link) => {
        const sourcePath = sidebarSourcePath(link);
        return sourcePath !== undefined && underCourse(sourcePath, course);
      }));
    if (fallback.length === 0) continue;
    result[course.id] = {
      groups: fallback.map((candidate) => ({ label: candidate.group.label, items: candidate.group.items })),
      links: fallback.flatMap((candidate) => collectSidebarLinks(candidate.group)),
    };
  }
  return result;
}

/** 在旧站里找 VitePress 配置。 */
function findConfigFile(sourceRoot: string): string | undefined {
  const candidates = [
    path.join(sourceRoot, 'docs', '.vitepress', 'config.mts'),
    path.join(sourceRoot, '.vitepress', 'config.mts'),
    path.join(sourceRoot, 'config.mts'),
  ];
  return candidates.find((candidate) => existsSync(candidate));
}

/* -------------------------------------------------------------------------------------------------
 * 封面
 * ---------------------------------------------------------------------------------------------- */

/** `course-covers.json` 的查询表：课程 id、源路径、目标 id 都能命中。 */
interface CoverLookup {
  /** 任一键 → 源根相对的封面路径。 */
  readonly entries: ReadonlyMap<string, string>;
}

/** 读 `course-covers.json`，键支持课程 id、源路径、目标 id 与去扩展名的文件名。 */
function readCourseCovers(repoRoot: string, sourceDocsRoot: string): CoverLookup {
  const coverFile = [
    path.join(sourceDocsRoot, '.vitepress', 'theme', 'generated', 'course-covers.json'),
    path.join(repoRoot, 'docs', '.vitepress', 'theme', 'generated', 'course-covers.json'),
    path.join(sourceDocsRoot, 'course-covers.json'),
    path.join(repoRoot, 'course-covers.json'),
  ].find((candidate) => existsSync(candidate));
  const raw = coverFile ? readJsonIfExists(coverFile) : undefined;
  const entries = new Map<string, string>();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { entries };
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value !== 'string' || !value.trim()) continue;
    entries.set(key.trim(), value.trim());
    entries.set(key.trim().replace(/\.mdx?$/i, ''), value.trim());
    entries.set(path.basename(key.trim()).replace(/\.mdx?$/i, ''), value.trim());
  }
  return { entries };
}

/** 在查询表里找一门课 / 一篇文档的封面。 */
function findCover(
  lookup: CoverLookup,
  candidates: readonly string[],
): string | undefined {
  for (const candidate of candidates) {
    const value = lookup.entries.get(candidate);
    if (value !== undefined) return value;
  }
  return undefined;
}

/* -------------------------------------------------------------------------------------------------
 * 课程预览摘要
 * ---------------------------------------------------------------------------------------------- */

/** 判决摘要的长度上限：旧站导出的预览往往是一整段，页头只放一行。 */
const PREVIEW_MAX_LENGTH = 140;

/** `course-previews.json` 的查询表：源路径、目标 id、文件名都能命中。 */
interface PreviewLookup {
  readonly entries: ReadonlyMap<string, string>;
}

/** 摘要值 → 单行纯文本：去掉 HTML、Markdown 标记与多余空白。 */
function singleLineText(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~>#|]+/g, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** 摘要值 → 单行纯文本并按码点截断；空值返回 `undefined`。 */
function previewText(value: string, limit = PREVIEW_MAX_LENGTH): string | undefined {
  const text = singleLineText(value);
  if (!text) return undefined;
  const points = Array.from(text);
  return points.length <= limit ? text : `${points.slice(0, limit).join('').trimEnd()}…`;
}

/** 一个引用键的全部别名：原样、去扩展名、basename 与去扩展名的 basename。 */
function previewAliases(key: string): string[] {
  const posix = key.trim().replace(/\\/g, '/').replace(/^\.?\//, '');
  if (!posix) return [];
  const withoutExt = posix.replace(/\.mdx?$/i, '');
  const base = path.posix.basename(posix);
  const stem = base.replace(/\.mdx?$/i, '');
  return [...new Set([posix, withoutExt, base, stem])];
}

/** 从一条 JSON 记录里取第一个非空字符串字段。 */
function firstText(record: Readonly<Record<string, unknown>>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

/**
 * 读 `.vitepress/theme/generated/course-previews.json`（兼容 `sourceRoot/course-previews.json`）。
 *
 * 两种形态都接受：`{ 路径: 摘要 }` 的键值表，与 `[{ id/path/href, preview/description }]`
 * 的数组；摘要统一压成单行并按码点截断，键同时登记源路径、去扩展名路径与文件名。
 */
function readCoursePreviews(repoRoot: string, sourceDocsRoot: string): PreviewLookup {
  const file = [
    path.join(sourceDocsRoot, '.vitepress', 'theme', 'generated', 'course-previews.json'),
    path.join(sourceDocsRoot, 'course-previews.json'),
    path.join(repoRoot, 'docs', '.vitepress', 'theme', 'generated', 'course-previews.json'),
    path.join(repoRoot, 'course-previews.json'),
  ].find((candidate) => existsSync(candidate));
  const entries = new Map<string, string>();
  const raw = file ? readJsonIfExists(file) : undefined;
  if (raw === undefined) return { entries };

  const remember = (key: string, value: string): void => {
    const text = previewText(value);
    if (!text) return;
    for (const alias of previewAliases(key)) {
      if (!entries.has(alias)) entries.set(alias, text);
    }
  };
  const previewKeys = ['preview', 'description', 'excerpt', 'summary', 'text', 'digest'];

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== 'object' || item === null) continue;
      const fields = item as Readonly<Record<string, unknown>>;
      const key = firstText(fields, ['id', 'path', 'href', 'source', 'file', 'sourcePath']);
      const text = firstText(fields, previewKeys);
      if (key && text) remember(key, text);
    }
    return { entries };
  }
  if (typeof raw !== 'object' || raw === null) return { entries };
  for (const [key, value] of Object.entries(raw as Readonly<Record<string, unknown>>)) {
    if (typeof value === 'string') {
      remember(key, value);
      continue;
    }
    if (typeof value !== 'object' || value === null) continue;
    const text = firstText(value as Readonly<Record<string, unknown>>, previewKeys);
    if (text) remember(key, text);
  }
  return { entries };
}

/** 在查询表里找一篇文档的预览摘要。 */
function findPreview(lookup: PreviewLookup, candidates: readonly string[]): string | undefined {
  for (const candidate of candidates) {
    for (const alias of previewAliases(candidate)) {
      const value = lookup.entries.get(alias);
      if (value !== undefined) return value;
    }
  }
  return undefined;
}

/** 源根相对路径 → 绝对路径；已经是绝对路径时原样返回。 */
function resolveSourceReference(sourceRoot: string, reference: string): string {
  if (path.isAbsolute(reference)) return reference;
  const clean = reference.replace(/\\/g, '/').replace(/^\.?\//, '');
  return path.join(sourceRoot, clean);
}

/**
 * 以某篇文档为宿主规划封面资产。
 *
 * `planAsset` 的引用必须相对源文档，所以这里先把绝对封面路径折回相对引用。
 * 封面不在源根下（或不存在）时返回 null。
 */
function planCoverForDoc(input: {
  doc: MigrationDoc;
  coverReference: string;
  sourceRoot: string;
  docsRoot: string;
  fs: AssetFs;
}): AssetPlan | null {
  const absolute = path.resolve(resolveSourceReference(input.sourceRoot, input.coverReference));
  const root = path.resolve(input.sourceRoot);
  const relative = path.relative(root, absolute).replace(/\\/g, '/');
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  const base = path.posix.dirname(input.doc.sourcePath);
  const reference = path.posix.relative(base, relative);
  return planAsset({
    reference: reference.startsWith('.') ? reference : `./${reference}`,
    doc: input.doc,
    sourceRoot: input.sourceRoot,
    docsRoot: input.docsRoot,
    fs: input.fs,
  });
}

/* -------------------------------------------------------------------------------------------------
 * 单篇文档处理
 * ---------------------------------------------------------------------------------------------- */

/** 处理一篇文档需要的共享上下文。 */
interface DocPipelineContext {
  /** 旧站仓库根（`git log` 与根 `CHANGELOG.md` 都相对它）。 */
  readonly repoRoot: string;
  readonly sourceRoot: string;
  readonly docsRoot: string;
  readonly fs: AssetFs;
  readonly topRecord: string;
  readonly rootChangelog: string;
  readonly covers: CoverLookup;
  /** 旧站导出的课程预览摘要：缺 frontmatter description 时的回退来源。 */
  readonly previews: PreviewLookup;
  /** 时间线导出的笔记更新时间：`git log` 取不到时的日期后备。 */
  readonly updatedAtBySource: ReadonlyMap<string, string>;
  readonly formats: Map<string, DocFormat>;
  readonly docsBySourcePath: ReadonlyMap<string, MigrationDoc>;
  readonly byTargetBase: ReadonlyMap<string, MigrationDoc>;
  readonly warnings: string[];
  readonly issues: string[];
  /** git 提交时间的缓存：同一文件只查一次。 */
  readonly gitTimes: Map<string, string | undefined>;
  /** `CourseIndex` 交出的封面挂载任务：目标文档 → 源图绝对路径。 */
  readonly coverRequests: Map<string, string>;
  /** 课程首页提供的中文短标题，按目标文档路径匹配。 */
  readonly indexTitles: Map<string, string>;
}

/** 文档的处理结果：渲染结果 + 资产计划。 */
interface ProcessedDoc {
  readonly rendered: RenderedDoc;
  readonly plans: readonly AssetPlan[];
}

/** 预扫格式：正文里有 Vue 组件就是 `.mdx`。 */
function precomputeFormats(docs: readonly MigrationDoc[], read: (doc: MigrationDoc) => string): Map<string, DocFormat> {
  const formats = new Map<string, DocFormat>();
  for (const doc of docs) {
    const body = read(doc);
    const mdx = doc.courseId === 'ms' && doc.isLanding ? true : hasVueComponents(body);
    formats.set(doc.targetBase, mdx ? 'mdx' : 'md');
  }
  return formats;
}

/** 目标路径（相对 docs 根，含扩展名）。 */
function targetPathOf(doc: MigrationDoc, formats: ReadonlyMap<string, DocFormat>): string {
  const format = formats.get(doc.targetBase) ?? 'md';
  return `${doc.targetBase}.${format}`;
}

/** 处理一篇文档：标题拆分 → 清洗 → 组件 → 图片 → frontmatter。 */
function processDoc(doc: MigrationDoc, context: DocPipelineContext): ProcessedDoc {
  const absolute = path.join(context.sourceRoot, doc.sourcePath);
  const source = readFileSync(absolute, 'utf8');
  const parsed = readFrontmatter(source, doc.sourcePath);
  const isChangelog = doc.courseId === 'changelog';
  let body = parsed.body.replace(/^\n+/, '');

  const landingHeading = doc.isLanding ? splitCourseHeading(body) : undefined;
  const removedHeading = landingHeading === undefined ? removeFirstH1(body) : undefined;
  body = (landingHeading ?? removedHeading)?.body.replace(/^\n+/, '') ?? body;

  const cleaned = cleanMarkdown({
    body,
    isChangelog,
    rootChangelog: isChangelog ? context.rootChangelog : undefined,
    topRecord: isChangelog && context.topRecord ? context.topRecord : undefined,
  });
  body = cleaned.body;
  for (const warning of cleaned.warnings) context.warnings.push(`[markdown] ${doc.sourcePath}：${warning}`);

  const componentPlans = new Map<string, AssetPlan>();

  /**
   * 组件里的文档引用 → 源仓库候选路径。
   *
   * `CourseIndex` 的 `item.link` 相对组件的 `basePath`，旧写法里的 `item.id` 则是站点根路径
   * （`/Y4S1/MC/Lecture 1`）；给了 `basePath` 时先按它拼，解析不到时由组件回调再调一次
   * 不带 `basePath` 的版本，回落到 README 所在目录。百分号编码与大小写差异在候选比对里兼容。
   */
  const sourceCandidates = (reference: string, options?: ReferenceOptions): string[] => {
    const decoded = (() => {
      try {
        return decodeURIComponent(reference);
      } catch {
        return reference;
      }
    })();
    const clean = (decoded.split('#')[0] ?? '').split('?')[0]?.replace(/\\/g, '/').trim() ?? '';
    if (!clean) return [];
    if (clean.startsWith('/')) return [clean.replace(/^\/+/, '')];
    const bases = options?.basePath === undefined
      ? [path.posix.dirname(doc.sourcePath)]
      : [options.basePath.replace(/^\/+/, ''), path.posix.dirname(doc.sourcePath)];
    return bases.map((base) => path.posix.normalize(path.posix.join(base, clean)));
  };

  /** 组件里的文档引用 → 源文档：先补扩展名按源路径找，再退回目标 id。 */
  const resolveSourceDoc = (reference: string, options?: ReferenceOptions): MigrationDoc | undefined => {
    const byTarget = context.byTargetBase.get(reference.replace(/\.mdx?$/i, '').replace(/^\/+/, ''));
    if (byTarget) return byTarget;
    for (const resolved of sourceCandidates(reference, options)) {
      const candidates = [resolved, `${resolved}.md`, `${resolved}.mdx`, `${resolved}/index.md`];
      const target = candidates
        .map((candidate) => context.docsBySourcePath.get(candidate)
          ?? [...context.docsBySourcePath.entries()]
            .find(([key]) => key.toLowerCase() === candidate.toLowerCase())?.[1])
        .find((candidate) => candidate !== undefined);
      if (target) return target;
    }
    return undefined;
  };

  /** `course-covers.json` 的候选键：先源路径与去扩展名的源路径，再目标 id，最后才是文件名。 */
  const coverKeys = (reference: string, options?: ReferenceOptions): string[] => {
    const keys = new Set<string>();
    for (const resolved of sourceCandidates(reference, options)) {
      keys.add(resolved);
      keys.add(resolved.replace(/\.mdx?$/i, ''));
      keys.add(`${resolved}.md`);
    }
    const target = resolveSourceDoc(reference, options);
    if (target) {
      keys.add(target.sourcePath);
      keys.add(target.sourcePath.replace(/\.mdx?$/i, ''));
      keys.add(target.targetBase);
      keys.add(`${target.targetBase}.md`);
    }
    // 文件名键最容易撞车（同名讲义跨课程），放最后。
    for (const resolved of sourceCandidates(reference, options)) {
      keys.add(path.posix.basename(resolved));
      keys.add(path.posix.basename(resolved).replace(/\.mdx?$/i, ''));
    }
    if (target) keys.add(path.posix.basename(target.sourcePath).replace(/\.mdx?$/i, ''));
    keys.add(reference.trim());
    return [...keys];
  };

  const components = transformComponents({
    body,
    doc,
    onIndexTitle: (id, title) => {
      if (doc.isLanding && /\p{Script=Han}/u.test(title)) {
        context.indexTitles.set(id.replace(/\.mdx?$/i, ''), title);
      }
    },
    docHeading: landingHeading?.title ?? removedHeading?.heading,
    resolveImage: (reference) => {
      const plan = planAsset({
        reference,
        doc,
        sourceRoot: context.sourceRoot,
        docsRoot: context.docsRoot,
        fs: context.fs,
      });
      if (!plan) return null;
      componentPlans.set(plan.targetPath, plan);
      return plan.referenceRelative;
    },
    resolveDoc: (reference, options) => {
      const target = resolveSourceDoc(reference, options);
      if (!target) return null;
      return targetPathOf(target, context.formats);
    },
    lookupCover: (reference, options) => {
      const found = findCover(context.covers, coverKeys(reference, options));
      return found === undefined ? null : resolveSourceReference(context.sourceRoot, found);
    },
    resolveCover: (reference, options) => {
      for (const relative of sourceCandidates(reference, options)) {
        const absolute = path.resolve(context.sourceRoot, relative);
        if (existsSync(absolute)) return absolute;
      }
      return null;
    },
  });
  body = components.body;
  for (const warning of components.warnings) context.warnings.push(`[components] ${doc.sourcePath}：${warning}`);

  for (const assignment of components.coverAssignments) {
    const coverDoc = context.docsBySourcePath.get(assignment.docId)
      ?? context.byTargetBase.get(assignment.docId.replace(/\.mdx?$/i, ''));
    const key = assignment.docId.replace(/\.mdx?$/i, '');
    if (coverDoc === undefined) {
      context.warnings.push(`[components] ${doc.sourcePath}：封面挂载目标不存在 ${assignment.docId}`);
      continue;
    }
    context.coverRequests.set(key, assignment.sourcePath);
  }

  const images = migrateDocImages({
    body,
    doc,
    sourceRoot: context.sourceRoot,
    docsRoot: context.docsRoot,
    fs: context.fs,
  });
  body = images.body;
  for (const warning of images.warnings) context.warnings.push(warning);

  const plans = new Map<string, AssetPlan>();
  for (const plan of [...componentPlans.values(), ...images.plans]) plans.set(plan.targetPath, plan);

  const format: DocFormat = isChangelog || !components.usesComponents ? 'md' : 'mdx';
  context.formats.set(doc.targetBase, format);

  const title = doc.isLanding
    ? landingHeading?.title ?? frontmatterString(doc, 'title')
      ?? COURSE_DEFINITIONS.find((candidate) => candidate.id === doc.courseId)?.title ?? doc.slug
    : frontmatterString(doc, 'title') ?? removedHeading?.heading ?? doc.slug;
  const course = COURSE_DEFINITIONS.find((candidate) => candidate.id === doc.courseId);
  const description = frontmatterString(doc, 'description')
    ?? findPreview(context.previews, [doc.sourcePath, doc.targetBase, doc.slug])
    ?? deriveDescription(body, `${title} 的课程笔记`);
  // 源 frontmatter 的日期最权威：`lastUpdated` 与 `updatedAt` 同义，其次才是 git 提交时间，
  // 最后才用旧站时间线导出的时间兜底，避免 timeline-entries.json 把作者改过的月份盖掉。
  const updatedAt = frontmatterString(doc, 'lastUpdated')
    ?? frontmatterString(doc, 'updatedAt')
    ?? gitUpdatedAtForDoc(context, doc)
    ?? timelineUpdatedAt(context, doc);

  const frontmatter: DocFrontmatter = {
    title,
    ...(landingHeading?.titleEn === undefined ? {} : { titleEn: landingHeading.titleEn }),
    description,
    section: (course?.section ?? 'misc') as SectionId,
    category: course?.section === 'misc' ? course.category : course?.title ?? title,
    order: isChangelog ? CHANGELOG_ORDER : doc.order,
    courseId: doc.courseId,
    ...(course?.semester === undefined ? {} : { semester: course.semester }),
    ...(updatedAt === undefined ? {} : { updatedAt }),
    ...(landingHeading?.subtitle === undefined ? {} : { subtitle: landingHeading.subtitle }),
    ...(landingHeading?.courseCode === undefined ? {} : { courseCode: landingHeading.courseCode }),
    ...(isChangelog
      ? { math: false, tocMaxDepth: 2 }
      : cleaned.math ? { math: true } : {}),
    ...(doc.legacy ? { legacy: true } : {}),
    ...(doc.stub ? { stub: true } : {}),
    ...(cleaned.tocExclude.length > 0 ? { tocExclude: cleaned.tocExclude } : {}),
  };

  // 课程首页只当入口用：不显示元信息块与 PDF 入口。
  if (doc.isLanding) {
    frontmatter.docMeta = false;
    frontmatter.pdf = false;
  }

  // 课程首页封面：`course-covers.json` 里按课程 id 登记的图优先。
  if (doc.isLanding) {
    const landingCover = findCover(context.covers, [
      doc.courseId,
      doc.sourcePath,
      doc.targetBase,
      `${doc.targetBase}.md`,
    ]);
    if (landingCover !== undefined) {
      const plan = planCoverForDoc({
        doc,
        coverReference: landingCover,
        sourceRoot: context.sourceRoot,
        docsRoot: context.docsRoot,
        fs: context.fs,
      });
      if (plan) {
        plans.set(plan.targetPath, plan);
        frontmatter.cover = plan.referenceRelative;
        frontmatter.coverAlt = title;
      }
    }
  }

  const rendered: RenderedDoc = {
    doc,
    format,
    frontmatter,
    body,
    imports: components.imports,
    assets: [...plans.values()].map((plan) => plan.targetRelative),
  };
  return { rendered, plans: [...plans.values()] };
}

/* -------------------------------------------------------------------------------------------------
 * 文档渲染与计划
 * ---------------------------------------------------------------------------------------------- */

/** 把 `.mdx` 顶部的静态 import 渲染成源码。 */
function renderImports(imports: readonly ComponentImport[]): string {
  if (imports.length === 0) return '';
  return `${imports.map((item) => `import ${item.binding} from '${item.source}';`).join('\n')}\n\n`;
}

/** 一篇文档的完整文本（frontmatter + import + body）。 */
function renderDocText(doc: RenderedDoc): string {
  return `${serializeFrontmatter(doc.frontmatter)}${renderImports(doc.imports)}${doc.body.replace(/\s+$/u, '')}\n`;
}

/** 保留新站版本记录和下方的迁站记录，展开旧站 include 时不覆盖新版本。 */
function extractTopRecord(targetRoot: string, rootChangelog = ''): string {
  const changelog = readTextIfExists(path.join(targetRoot, DOCS_CONTENT_DIR, 'misc', 'changelog.md'));
  if (!changelog) return '';
  const rootFirstLine = rootChangelog
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  const lines = changelog.split('\n');
  const migration = lines.findIndex((line) => /^##\s*(?:2026-12|2026\s*年\s*12\s*月)/u.test(line));
  if (migration === -1) return '';
  const start = lines.findIndex((line) => /^##\s+/.test(line));
  const collected: string[] = [];
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (index > migration && /^##\s+/.test(line)) break;
    // 已经合并过根 CHANGELOG.md 时，到旧日志首行前截断，避免二次 --write 重复拼接导语。
    if (index > start && rootFirstLine && line.trim() === rootFirstLine) break;
    collected.push(line);
  }
  return collected.join('\n').trim();
}

/** 根 `CHANGELOG.md` 的正文：去掉首个 H1，避免与新站页头形成双 H1。 */
function readRootChangelog(repoRoot: string, sourceRoot: string): string {
  const raw = readTextIfExists(path.join(repoRoot, CHANGELOG_SOURCE))
    || readTextIfExists(path.join(sourceRoot, CHANGELOG_SOURCE));
  if (!raw) return '';
  const parsed = readFrontmatter(raw, CHANGELOG_SOURCE);
  return removeFirstH1(parsed.body.replace(/^\n+/, '')).body.replace(/^\n+/, '').trim();
}

/**
 * 用 git 取仓库内某个文件的最后提交时间。
 *
 * 命令在仓库根执行，`relativePath` 也必须是相对仓库根的路径（`docs/Y4S1/ADC/Lecture 1.md`
 * 或 `CHANGELOG.md`），否则 git 会按 `-C` 的工作目录再拼一次，永远查不到。
 */
function gitUpdatedAt(repoRoot: string, relativePath: string, cache: Map<string, string | undefined>): string | undefined {
  const posix = relativePath.replace(/\\/g, '/').replace(/^\.\//, '');
  if (!posix || posix.startsWith('../')) return undefined;
  if (cache.has(posix)) return cache.get(posix);
  const result = spawnSync(
    'git',
    ['-C', repoRoot, 'log', '-1', '--format=%cI', '--', posix],
    { encoding: 'utf8' },
  );
  const value = result.status === 0 ? result.stdout.trim() || undefined : undefined;
  cache.set(posix, value);
  return value;
}

/** 一篇文档相对仓库根的路径；changelog 的特殊处理指向根 `CHANGELOG.md`。 */
function gitUpdatedAtForDoc(context: DocPipelineContext, doc: MigrationDoc): string | undefined {
  const relative = doc.courseId === 'changelog'
    ? CHANGELOG_SOURCE
    : path.relative(context.repoRoot, path.resolve(context.sourceRoot, doc.sourcePath));
  return gitUpdatedAt(context.repoRoot, relative, context.gitTimes);
}

/** 时间线导出里的笔记更新时间：`git log` 为空时的后备，避免丢日期。 */
function timelineUpdatedAt(context: DocPipelineContext, doc: MigrationDoc): string | undefined {
  const direct = context.updatedAtBySource.get(doc.sourcePath);
  if (direct) return direct;
  const lower = doc.sourcePath.toLowerCase();
  for (const [sourcePath, value] of context.updatedAtBySource) {
    if (sourcePath.toLowerCase() === lower) return value;
  }
  return undefined;
}

/** 迁移清单的路径。 */
function manifestPath(targetRoot: string): string {
  return path.join(targetRoot, 'migration', 'manifest.json');
}

/** 生成时间：已有清单沿用旧值，保证重复执行不产生 diff。 */
function resolveGeneratedAt(targetRoot: string, now: Date): string {
  const raw = readJsonIfExists(manifestPath(targetRoot));
  if (typeof raw === 'object' && raw !== null && typeof (raw as { generatedAt?: unknown }).generatedAt === 'string') {
    return (raw as { generatedAt: string }).generatedAt;
  }
  return now.toISOString();
}

/** 列出目标 docs 目录下现有的全部文档（相对 docs 根）。 */
function listExistingDocs(docsRoot: string): string[] {
  if (!existsSync(docsRoot)) return [];
  return walkFiles(docsRoot)
    .filter((file) => /\.mdx?$/i.test(file))
    .map((file) => path.relative(docsRoot, file).replace(/\\/g, '/'))
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
}

/** 去掉旧站组件标签：落地页必须是 `.md`，不能留 JSX。 */
function stripVueComponents(body: string): string {
  const names = 'LyricCover|LyricCard|LyricLine|SongCard|CourseIndex|MindMap|Confetti|confetti';
  return body
    .replace(new RegExp(`<(${names})\\b[^>]*\\/>`, 'g'), '')
    .replace(new RegExp(`</?(?:${names})\\b[^>]*>`, 'g'), '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 从 `misc/golden-songs.md` 造出 `misc/golden-songs/index.md` 的落地页。 */
function goldenSongsLanding(
  targetRoot: string,
  genus: CourseDefinition,
  base: MigrationDoc,
  context: DocPipelineContext,
): ProcessedDoc | null {
  const legacy = path.join(targetRoot, DOCS_CONTENT_DIR, 'misc', 'golden-songs.md');
  const existing = path.join(targetRoot, DOCS_CONTENT_DIR, genus.targetDir, 'index.md');
  const document: MigrationDoc = {
    ...base,
    sourcePath: 'misc/golden-songs.md',
    targetBase: `${genus.targetDir}/index`,
    targetDir: genus.targetDir,
    slug: 'index',
    isLanding: true,
    order: 1,
  };

  // 第二轮起旧单文件已经被清理：直接沿用上一轮生成的首页，保证 `--check` 幂等。
  if (!existsSync(legacy) && existsSync(existing)) {
    const parsed = readFrontmatter(readFileSync(existing, 'utf8'), `${genus.targetDir}/index.md`);
    const data = parsed.data;
    const frontmatter: DocFrontmatter = {
      title: typeof data.title === 'string' ? data.title : genus.title,
      description: typeof data.description === 'string' ? data.description : `${genus.title} 合集`,
      section: genus.section,
      category: genus.category,
      order: 1,
      courseId: genus.id,
      ...(typeof data.math === 'boolean' ? { math: data.math } : {}),
    };
    return {
      rendered: { doc: document, format: 'md', frontmatter, body: parsed.body, imports: [], assets: [] },
      plans: [],
    };
  }
  if (!existsSync(legacy)) return null;

  const parsed = readFrontmatter(readFileSync(legacy, 'utf8'), 'misc/golden-songs.md');
  const heading = removeFirstH1(parsed.body.replace(/^\n+/, ''));
  const body = stripVueComponents(heading.body);
  const rendered: RenderedDoc = {
    doc: document,
    format: 'md',
    frontmatter: {
      title: heading.heading ?? frontmatterString(document, 'title') ?? genus.title,
      description: frontmatterString(document, 'description') ?? deriveDescription(body, `${genus.title} 合集`),
      section: genus.section,
      category: genus.category,
      order: 1,
      courseId: genus.id,
      math: false,
    },
    body,
    imports: [],
    assets: [],
  };
  context.warnings.push('[golden-songs] 用现有 misc/golden-songs.md 生成 misc/golden-songs/index.md，并移除旧单文件');
  return { rendered, plans: [] };
}

/* -------------------------------------------------------------------------------------------------
 * 时间线
 * ---------------------------------------------------------------------------------------------- */

/** 生成时间线需要的素材与统计。 */
interface TimelineResult {
  readonly code: string;
  readonly stats: { groups: number; notes: number; covers: number; dateOverrides: number };
  readonly warnings: readonly string[];
  /** 时间线封面用到的资产，由主流程统一落盘。 */
  readonly plans: readonly AssetPlan[];
}

/** 旧站时间线的两份素材：手写 frontmatter 与导出的条目数组。 */
interface TimelineMaterials {
  readonly meta: TimelineMeta;
  readonly entries: TimelineEntryRecord[];
  /** 源相对路径 → 笔记更新时间（ISO）；`git log` 取不到日期时的后备。 */
  readonly updatedAtBySource: Map<string, string>;
}

/** `entry.notes[].href` → 源相对路径：`/Y4S1/ADC/Lecture%2011.html` → `Y4S1/ADC/Lecture 11.md`。 */
function noteSourcePath(href: string): string | undefined {
  let decoded = href.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // 非法百分号转义按原文继续，交给后续匹配。
  }
  const clean = decoded.replace(/^\/+/, '').replace(/\.html?$/i, '.md');
  return clean && /\.mdx?$/i.test(clean) ? clean : undefined;
}

/**
 * 读旧站时间线的两份材料。
 *
 * `docs/timeline.md` 只有 YAML frontmatter（kicker / dateAccents / entries），
 * `timeline-entries.json` 是导出数组；两者缺一不报错，由下游统计为 0 时再暴露。
 */
function loadTimelineMaterials(sourceRoot: string, warnings: string[]): TimelineMaterials {
  const pagePath = [path.join(sourceRoot, 'docs', 'timeline.md'), path.join(sourceRoot, 'timeline.md')]
    .find((candidate) => existsSync(candidate));
  const jsonPath = [
    path.join(sourceRoot, 'docs', '.vitepress', 'theme', 'generated', 'timeline-entries.json'),
    path.join(sourceRoot, '.vitepress', 'theme', 'generated', 'timeline-entries.json'),
    path.join(sourceRoot, 'timeline-entries.json'),
  ].find((candidate) => existsSync(candidate));

  const meta = pagePath
    ? parseTimelineMeta(readFileSync(pagePath, 'utf8'))
    : parseTimelineMeta('');
  const rawEntries = jsonPath ? readJsonIfExists(jsonPath) : undefined;
  let entries: TimelineEntryRecord[] = [];
  if (rawEntries !== undefined) {
    try {
      entries = parseTimelineEntries(rawEntries);
    } catch (error) {
      warnings.push(`[timeline] 解析 timeline-entries.json 失败：${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (!jsonPath) warnings.push('[timeline] 找不到 timeline-entries.json，时间线将没有任何阶段');

  const updatedAtBySource = new Map<string, string>();
  for (const entry of entries) {
    for (const note of entry.notes) {
      const sourcePath = noteSourcePath(note.href);
      if (sourcePath && note.updatedAt && !updatedAtBySource.has(sourcePath)) {
        updatedAtBySource.set(sourcePath, note.updatedAt);
      }
    }
  }
  return { meta, entries, updatedAtBySource };
}

/** 按条目的 raw cover 注册资产，再生成 `src/data/timeline.ts`。 */
function buildTimelineSource(input: {
  sourceRoot: string;
  docsRoot: string;
  materials: TimelineMaterials;
  docs: readonly MigrationDoc[];
  /** 源路径 → 生成后的目标文档 id（含扩展名）。 */
  docIds: ReadonlyMap<string, string>;
  /** 源路径 → 文档最终的 `frontmatter.updatedAt`：校正归档月份用。 */
  docUpdatedAt?: ReadonlyMap<string, string>;
  fs: AssetFs;
  warnings: string[];
  /** 调用方已有的资产计划去重表：封面与文档图片落到同一路径时不重复写。 */
  plansByTarget?: Map<string, AssetPlan>;
}): TimelineResult {
  const planned = planTimelineCovers(input.materials.entries, input.materials.meta);
  for (const warning of planned.warnings) input.warnings.push(warning);

  const covers: TimelineCoverImport[] = [];
  const plans: AssetPlan[] = [];
  const registered = new Set<string>();
  let coverIndex = 0;
  for (const request of planned.requests) {
    if (registered.has(request.cover)) continue;
    const absolute = path.resolve(resolveSourceReference(input.sourceRoot, request.cover));
    if (!existsSync(absolute)) {
      input.warnings.push(`[timeline] 封面不存在：${request.cover}`);
      continue;
    }
    const owner = input.docs.find((doc) => doc.courseId === request.courseId && doc.isLanding)
      ?? input.docs.find((doc) => doc.courseId === request.courseId);
    if (!owner) {
      input.warnings.push(`[timeline] 找不到课程 ${request.courseId} 的宿主文档，跳过封面 ${request.cover}`);
      continue;
    }
    const plan = planCoverForDoc({
      doc: owner,
      coverReference: absolute,
      sourceRoot: input.sourceRoot,
      docsRoot: input.docsRoot,
      fs: input.fs,
    });
    if (!plan) {
      input.warnings.push(`[timeline] 封面无法落地：${request.cover}`);
      continue;
    }
    coverIndex += 1;
    registered.add(request.cover);
    covers.push({
      binding: `timelineCover${coverIndex}`,
      importPath: `../content/docs/${plan.targetRelative}`,
      raw: request.cover,
    });
    plans.push(plan);
    input.plansByTarget?.set(plan.targetPath, plan);
  }

  const built = buildTimelineConfig({
    meta: input.materials.meta,
    entries: input.materials.entries,
    docs: input.docs,
    docIds: input.docIds,
    updatedAtBySource: input.materials.updatedAtBySource,
    ...(input.docUpdatedAt === undefined ? {} : { docUpdatedAt: input.docUpdatedAt }),
    coverImports: covers,
  });
  for (const warning of built.warnings) input.warnings.push(warning);
  return { code: built.code, stats: built.stats, warnings: built.warnings, plans };
}

/* -------------------------------------------------------------------------------------------------
 * 主流程
 * ---------------------------------------------------------------------------------------------- */

/** 执行一次完整迁移。 */
export async function runMigration(options: MigrationOptions): Promise<MigrationResult> {
  const repoRoot = path.resolve(options.sourceRoot);
  const docsSubdir = path.join(repoRoot, 'docs');
  const sourceRoot = existsSync(path.join(docsSubdir, '.vitepress')) || existsSync(path.join(docsSubdir, 'Y4S1'))
    ? docsSubdir
    : repoRoot;
  const targetRoot = path.resolve(options.targetRoot);
  const docsRoot = path.join(targetRoot, DOCS_CONTENT_DIR);
  const fs = assetFs();
  const warnings: string[] = [];
  const issues: string[] = [];
  const now = options.now ?? new Date();

  if (!existsSync(repoRoot)) {
    throw new MigrationError(`源目录不存在：${repoRoot}`);
  }

  const configPath = findConfigFile(repoRoot) ?? findConfigFile(sourceRoot);
  const sidebarModel = configPath ? parseSidebarConfig(readFileSync(configPath, 'utf8')) : undefined;
  const sidebars = sidebarsByCourse(sidebarModel);
  const hints = sidebarModel ? sidebarOrderHints(sidebarModel) : {};

  const discovery = discoverDocs({ sourceRoot, fs: discoveryFs(), orderHints: hints });
  for (const skipped of discovery.skipped) {
    // 课程目录里的图片、PDF 是正常的附件来源，不算告警。
    if (skipped.reason === 'excluded-file' || skipped.reason === 'excluded-dir') continue;
    if (skipped.reason === 'unsupported-extension') continue;
    warnings.push(`[discover] 跳过 ${skipped.path}（${skipped.reason}）`);
  }

  const covers = readCourseCovers(repoRoot, sourceRoot);
  const previews = readCoursePreviews(repoRoot, sourceRoot);
  const timelineMaterials = loadTimelineMaterials(sourceRoot, warnings);
  const formats = precomputeFormats(discovery.docs, (doc) => readFileSync(path.join(sourceRoot, doc.sourcePath), 'utf8'));
  const docsBySourcePath = new Map(discovery.docs.map((doc) => [doc.sourcePath, doc] as const));
  const byTargetBase = new Map(discovery.docs.map((doc) => [doc.targetBase, doc] as const));
  const rootChangelog = readRootChangelog(repoRoot, sourceRoot);
  const topRecord = extractTopRecord(targetRoot, rootChangelog);

  const context: DocPipelineContext = {
    repoRoot,
    sourceRoot,
    docsRoot,
    fs,
    topRecord,
    rootChangelog,
    covers,
    previews,
    updatedAtBySource: timelineMaterials.updatedAtBySource,
    formats,
    docsBySourcePath,
    byTargetBase,
    warnings,
    issues,
    gitTimes: new Map(),
    coverRequests: new Map(),
    indexTitles: new Map(),
  };

  const processed: ProcessedDoc[] = [];
  const plansByTarget = new Map<string, AssetPlan>();
  for (const doc of discovery.docs) {
    const result = processDoc(doc, context);
    processed.push(result);
    for (const plan of result.plans) plansByTarget.set(plan.targetPath, plan);
  }

  // 第二遍才挂 `CourseIndex` 的封面：首页一般排在讲义之后，必须等全部文档都处理完。
  for (const entry of processed) {
    const request = context.coverRequests.get(entry.rendered.doc.targetBase);
    if (request === undefined) continue;
    const plan = planCoverForDoc({
      doc: entry.rendered.doc,
      coverReference: request,
      sourceRoot,
      docsRoot,
      fs,
    });
    if (!plan) {
      warnings.push(`[covers] ${entry.rendered.doc.sourcePath} 的封面无法落地：${request}`);
      continue;
    }
    plansByTarget.set(plan.targetPath, plan);
    entry.rendered.frontmatter.cover = plan.referenceRelative;
    entry.rendered.frontmatter.coverAlt = entry.rendered.frontmatter.title;
  }

  // 早期 MS 课程首页：生成 `early/ms/index.mdx`，它不是源文件，单独补进来。
  const msCourse = COURSE_DEFINITIONS.find((course) => course.id === 'ms');
  if (msCourse && !discovery.docs.some((doc) => doc.courseId === 'ms' && doc.isLanding && !doc.legacy)) {
    const landing = renderMsLanding(msCourse, discovery.docs, Object.fromEntries(formats));
    const document: MigrationDoc = {
      sourcePath: 'early/EP/MS_Review_Notes/index.md',
      courseId: msCourse.id,
      targetBase: landing.targetBase,
      targetDir: msCourse.targetDir,
      slug: 'index',
      isLanding: true,
      legacy: false,
      stub: false,
      order: 1,
      frontmatter: {},
    };
    formats.set(landing.targetBase, landing.format);
    processed.push({
      rendered: {
        doc: document,
        format: landing.format,
        frontmatter: landing.frontmatter,
        body: landing.body,
        imports: [],
        assets: [],
      },
      plans: [],
    });
    warnings.push('[catalog] 生成 early/ms/index.mdx');
  }

  // 金曲落地页：旧站没有首页时，用目标目录里的单文件占位升级成目录首页。
  const goldenCourse = COURSE_DEFINITIONS.find((course) => course.id === 'golden-songs');
  if (goldenCourse && !processed.some((entry) => entry.rendered.doc.targetBase === `${goldenCourse.targetDir}/index`)) {
    const base = discovery.docs.find((doc) => doc.courseId === goldenCourse.id)
      ?? {
        sourcePath: 'others/songs/index.md',
        courseId: goldenCourse.id,
        targetBase: `${goldenCourse.targetDir}/index`,
        targetDir: goldenCourse.targetDir,
        slug: 'index',
        isLanding: true,
        legacy: false,
        stub: false,
        order: 1,
        frontmatter: {},
      };
    const landing = goldenSongsLanding(targetRoot, goldenCourse, base, context);
    if (landing) processed.push(landing);
  }

  // 课程首页统一关闭元信息块与 PDF 入口（含自动生成的 MS / 金曲首页）。
  for (const entry of processed) {
    if (!entry.rendered.doc.isLanding) continue;
    entry.rendered.frontmatter.docMeta = false;
    entry.rendered.frontmatter.pdf = false;
  }

  // 课程目录：先把格式表补齐，再按侧栏生成 courses.ts。
  for (const entry of processed) formats.set(entry.rendered.doc.targetBase, entry.rendered.format);
  const catalog: CourseCatalogEntry[] = buildCourseCatalog({
    courses: COURSE_DEFINITIONS,
    docs: discovery.docs,
    sidebars,
    indexTitles: context.indexTitles,
    formats: Object.fromEntries(formats),
    onWarning: (message) => warnings.push(message),
  });
  const coursesFile = renderCoursesFile(catalog);

  const docIds = new Map(discovery.docs.map((doc) => [doc.sourcePath, targetPathOf(doc, formats)] as const));
  // 时间线归档月份的校正依据：每篇文档最终的 `updatedAt`（frontmatter → git → 时间线导出）。
  const docUpdatedAt = new Map<string, string>();
  for (const entry of processed) {
    const updatedAt = entry.rendered.frontmatter.updatedAt;
    if (updatedAt !== undefined) docUpdatedAt.set(entry.rendered.doc.sourcePath, updatedAt);
  }
  const timeline = buildTimelineSource({
    sourceRoot,
    docsRoot,
    materials: timelineMaterials,
    docs: discovery.docs,
    docIds,
    docUpdatedAt,
    fs,
    warnings,
    plansByTarget,
  });
  for (const plan of timeline.plans) plansByTarget.set(plan.targetPath, plan);

  // 二次链接改写：先算每篇的真实标题 ID，再改跨文档链接与页内锚点。
  const renderedByTarget = new Map<string, RenderedDoc>();
  for (const entry of processed) renderedByTarget.set(targetPathOf(entry.rendered.doc, formats), entry.rendered);

  // 单篇语法错误只记进 parseErrors，绝不中断整批：一次跑完所有文档才能看全错误清单。
  const parseErrors: ValidationParseError[] = [];
  const headingsFor = (
    targetPath: string,
    rendered: RenderedDoc,
  ): readonly HeadingIndexEntry[] | undefined => {
    const result = collectHeadingIdsSafe(rendered.body, { mdx: rendered.format === 'mdx' });
    if (result.failure !== undefined) {
      parseErrors.push({
        docId: targetPath,
        sourcePath: rendered.doc.sourcePath,
        ...result.failure,
      });
      return undefined;
    }
    return result.headings;
  };

  const headingsByTarget = new Map<string, readonly HeadingIndexEntry[]>();
  for (const [targetPath, rendered] of renderedByTarget) {
    const headings = headingsFor(targetPath, rendered);
    if (headings) headingsByTarget.set(targetPath, headings);
  }

  let linkCount = 0;
  let anchorCount = 0;
  const rewritten: RenderedDoc[] = [];
  for (const entry of processed) {
    const rendered = entry.rendered;
    const currentTargetPath = targetPathOf(rendered.doc, formats);
    const links = rewriteDocLinks({
      body: rendered.body,
      currentDoc: rendered.doc,
      currentTargetPath,
      docsBySourcePath,
      targetPathOf: (doc) => targetPathOf(doc, formats),
      headingsByTarget,
      mdx: rendered.format === 'mdx',
    });
    linkCount += links.links;
    anchorCount += links.anchors;
    for (const problem of links.problems) issues.push(`[links] ${problem}`);
    const body = links.body;
    rewritten.push({ ...rendered, body });
    renderedByTarget.set(currentTargetPath, { ...rendered, body });
    const updatedHeadings = headingsFor(currentTargetPath, { ...rendered, body });
    if (updatedHeadings) headingsByTarget.set(currentTargetPath, updatedHeadings);
  }

  // 校验：全量渲染结果 + 资产清单 + 时间线统计 + 解析错误。
  const knownAssets = [...plansByTarget.values()].map((plan) => plan.targetRelative).sort();
  const report = await validateMigration({
    docs: rewritten,
    knownAssets,
    timeline: {
      groups: timeline.stats.groups,
      notes: timeline.stats.notes,
      covers: timeline.stats.covers,
      dateOverrides: timeline.stats.dateOverrides,
    },
    parseErrors,
  });
  for (const issue of report.issues) {
    if (issue.level === 'error') issues.push(`[validate] ${issue.docId ?? '<global>'}：${issue.message}`);
  }
  for (const failure of report.parseErrors) {
    const position = [
      failure.line === undefined ? '' : `第 ${failure.line} 行`,
      failure.column === undefined ? '' : `第 ${failure.column} 列`,
    ].filter(Boolean).join(' ');
    const origin = failure.sourcePath === undefined ? '' : `（源 ${failure.sourcePath}）`;
    issues.push(`[parse] ${failure.docId}${origin}${position ? ` ${position}` : ''}：${failure.reason}`);
  }

  // 计划：文档、生成文件、资产、LICENSE、删除项。
  const existingDocs = listExistingDocs(docsRoot);
  const expectedDocs = new Set(rewritten.map((entry) => targetPathOf(entry.doc, formats)));
  const legacyGoldenSongs = 'misc/golden-songs.md';
  const deletions = new Set<string>();
  if (existingDocs.includes(legacyGoldenSongs)) deletions.add(legacyGoldenSongs);
  // 更新日志只认 `.md`：早期版本误产出过 `.mdx`，这里清掉，避免同一篇出现两份。
  const legacyChangelog = 'misc/changelog.mdx';
  if (existingDocs.includes(legacyChangelog)) deletions.add(legacyChangelog);
  const preserved = existingDocs.filter((file) => !expectedDocs.has(file) && !deletions.has(file));

  const planEntries: PlannedFile[] = [];
  const textWrites = new Map<string, string>();
  const addText = (absolute: string, content: string): void => {
    const relative = path.relative(targetRoot, absolute).replace(/\\/g, '/');
    textWrites.set(relative, content);
  };
  for (const entry of rewritten) {
    const relative = targetPathOf(entry.doc, formats);
    addText(path.join(docsRoot, relative), renderDocText(entry));
  }
  addText(path.join(targetRoot, 'src', 'data', 'courses.ts'), coursesFile);
  addText(path.join(targetRoot, 'src', 'data', 'timeline.ts'), timeline.code);
  addText(path.join(targetRoot, 'migration', 'redirects.json'), `${JSON.stringify(buildRedirects(discovery.docs, (doc) => targetPathOf(doc, formats)), null, 2)}\n`);
  addText(path.join(targetRoot, 'migration', 'report.json'), serializeReport(report));

  const files: { path: string; hash: string }[] = [];
  for (const [relative, content] of [...textWrites.entries()].sort(([left], [right]) => (left < right ? -1 : 1))) {
    const absolute = path.join(targetRoot, relative);
    const current = readTextIfExists(absolute);
    const status = !existsSync(absolute) ? 'create' : current === content ? 'unchanged' : 'update';
    planEntries.push({ path: relative, status });
    files.push({ path: relative, hash: sha256(content) });
  }
  for (const plan of [...plansByTarget.values()].sort((left, right) => (left.targetRelative < right.targetRelative ? -1 : 1))) {
    const absolute = path.join(docsRoot, plan.targetRelative);
    const status = !existsSync(absolute) ? 'create' : 'unchanged';
    planEntries.push({ path: `${DOCS_CONTENT_DIR}/${plan.targetRelative}`, status });
  }
  // 许可证这类二进制副本也进计划表：`--check` 才能发现缺失或被改动。
  for (const copy of LICENSE_COPIES) {
    const from = path.join(sourceRoot, copy.source);
    const to = path.join(docsRoot, copy.target);
    if (!existsSync(from)) continue;
    const status = !existsSync(to)
      ? 'create'
      : readFileSync(to).equals(readFileSync(from)) ? 'unchanged' : 'update';
    planEntries.push({ path: `${DOCS_CONTENT_DIR}/${copy.target}`, status });
  }
  for (const relative of deletions) {
    planEntries.push({ path: `${DOCS_CONTENT_DIR}/${relative}`, status: 'delete' });
  }

  const stats: MigrationStats = {
    docs: rewritten.length,
    assets: plansByTarget.size,
    mdx: rewritten.filter((entry) => entry.format === 'mdx').length,
    links: linkCount,
    anchors: anchorCount,
    timelineGroups: timeline.stats.groups,
    timelineNotes: timeline.stats.notes,
  };

  if (options.mode === 'write') {
    if (issues.length > 0 && !options.force) {
      return { ok: false, stats, plan: planEntries, report, issues, warnings };
    }
    for (const [relative, content] of textWrites) {
      const absolute = path.join(targetRoot, relative);
      if (existsSync(absolute) && readTextIfExists(absolute) === content) continue;
      mkdirSync(path.dirname(absolute), { recursive: true });
      writeFileSync(absolute, content, 'utf8');
    }
    writeAssets([...plansByTarget.values()], fs);
    for (const copy of LICENSE_COPIES) {
      const from = path.join(sourceRoot, copy.source);
      const to = path.join(docsRoot, copy.target);
      if (!existsSync(from)) {
        warnings.push(`[license] 源文件缺失：${copy.source}`);
        continue;
      }
      if (existsSync(to) && readFileSync(to).equals(readFileSync(from))) continue;
      mkdirSync(path.dirname(to), { recursive: true });
      writeFileSync(to, readFileSync(from));
    }
    for (const relative of deletions) {
      const absolute = path.join(docsRoot, relative);
      if (existsSync(absolute)) unlinkSync(absolute);
    }

    const manifest: MigrationManifest = {
      version: 1,
      generatedAt: resolveGeneratedAt(targetRoot, now),
      preserved,
      docs: files
        .filter((file) => file.path.startsWith(`${DOCS_CONTENT_DIR}/`))
        .map((file) => ({ path: file.path, sha256: file.hash })),
      assets: [...plansByTarget.values()]
        .map((plan) => ({ path: `${DOCS_CONTENT_DIR}/${plan.targetRelative}`, sha256: plan.hash }))
        .sort((left, right) => (left.path < right.path ? -1 : 1)),
      generated: files
        .filter((file) => !file.path.startsWith(`${DOCS_CONTENT_DIR}/`))
        .map((file) => ({ path: file.path, sha256: file.hash })),
    };
    const manifestFile = manifestPath(targetRoot);
    mkdirSync(path.dirname(manifestFile), { recursive: true });
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  }

  if (options.mode === 'check') {
    for (const entry of planEntries) {
      if (entry.status === 'create' || entry.status === 'update') {
        issues.push(`[check] ${entry.status === 'create' ? '缺失' : '内容不一致'}：${entry.path}`);
      }
    }
    const reportFile = path.join(targetRoot, 'migration', 'report.json');
    if (existsSync(reportFile) && readTextIfExists(reportFile) !== serializeReport(report)) {
      issues.push('[check] migration/report.json 需要重新生成');
    }
  }

  return {
    ok: issues.length === 0,
    stats,
    plan: planEntries,
    report,
    issues,
    warnings,
  };
}

/* -------------------------------------------------------------------------------------------------
 * CLI
 * ---------------------------------------------------------------------------------------------- */

/** 解析命令行。 */
export function parseArgs(argv: readonly string[]): { source: string; target: string; mode: MigrationMode; force: boolean } {
  let source = '../gp-blogs';
  let target = '.';
  let mode: MigrationMode = 'dry-run';
  let force = false;

  const readValue = (index: number, argument: string): string => {
    const inline = argument.split('=')[1];
    if (inline !== undefined) return inline;
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) {
      throw new MigrationError(`参数 ${argument} 缺少取值`);
    }
    return next;
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (argument === '--dry-run') mode = 'dry-run';
    else if (argument === '--write') mode = 'write';
    else if (argument === '--check') mode = 'check';
    else if (argument === '--force') force = true;
    else if (argument === '--source' || argument.startsWith('--source=')) {
      source = readValue(index, argument);
      if (argument === '--source') index += 1;
    } else if (argument === '--target' || argument.startsWith('--target=')) {
      target = readValue(index, argument);
      if (argument === '--target') index += 1;
    }
    else if (argument === '--help' || argument === '-h') {
      process.stdout.write('用法：npx tsx scripts/migrate-gp-blogs.ts --source <旧站> [--target <新站>] [--dry-run|--write|--check] [--force]\n');
      process.exit(0);
    } else if (argument !== '') {
      throw new MigrationError(`未知参数：${argument}`);
    }
  }

  return { source, target, mode, force };
}

/** CLI 入口。 */
async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  process.stdout.write(`[migrate] 模式 ${args.mode}：${path.resolve(args.source)} → ${path.resolve(args.target)}\n`);
  const result = await runMigration({
    sourceRoot: path.resolve(args.source),
    targetRoot: path.resolve(args.target),
    mode: args.mode,
    force: args.force,
  });
  const changed = result.plan.filter((entry) => entry.status !== 'unchanged');
  process.stdout.write(
    `[migrate] 文档 ${result.stats.docs}（mdx ${result.stats.mdx}）· 图片 ${result.stats.assets} · `
    + `链接 ${result.stats.links} · 锚点 ${result.stats.anchors} · 时间线 ${result.stats.timelineGroups} 组 ${result.stats.timelineNotes} 篇\n`,
  );
  process.stdout.write(`[migrate] 待变更 ${changed.length} 项，校验问题 ${result.issues.length} 条\n`);
  for (const entry of changed.slice(0, 20)) process.stdout.write(`  - ${entry.status} ${entry.path}\n`);
  for (const warning of result.warnings) process.stdout.write(`  ! ${warning}\n`);
  for (const issue of result.issues) process.stdout.write(`  x ${issue}\n`);
  if (!result.ok) process.exitCode = 1;
}

/** 直接执行时走 CLI，被测试 import 时只导出函数。 */
const invokedDirectly = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invokedDirectly) {
  await main();
}
