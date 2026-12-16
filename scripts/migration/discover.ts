/**
 * 发现阶段：把旧站的课程目录扫成一份确定的 `MigrationDoc` 清单。
 *
 * 归属只用一套规则：先看 `sourceFiles` 的精确声明，再按 `sourceDirs` 做最长前缀
 * 匹配（`early/EP/MS_Review_Notes` 因此稳定归 `ms`）。所有输出都排序后返回，
 * 同一份源树重复跑必然得到同一份结果。
 */
import { parse as parseYaml } from 'yaml';

import {
  COURSE_DEFINITIONS,
  DOC_RENAMES,
  LEGACY_SOURCE_DIRS,
  LEGACY_TARGET_SEGMENT,
  MARKDOWN_EXTENSION,
  ORDER_OVERRIDES,
  SECTION_ORDER,
  STUB_DOCS,
  isExcludedSourceDir,
  isExcludedSourceFile,
  isLandingName,
} from './overrides.ts';
import type {
  CourseDefinition,
  DiscoveryFs,
  MigrationDoc,
  SectionId,
  SourceFile,
} from './types.ts';

export { isLandingName };

/** 中文自然序：`第 2 讲` 排在 `第 10 讲` 前面，数字按数值比较。 */
const NATURAL_COLLATOR = new Intl.Collator('zh-CN', { numeric: true });

/** frontmatter 的起始分隔线：只认文件第一行的 `---`。 */
const FRONTMATTER_START = /^---[ \t]*$/;

/** frontmatter 的结束分隔线：`---` 与 YAML 文档结束符 `...` 都接受。 */
const FRONTMATTER_END = /^(?:---|\.\.\.)[ \t]*$/;

/** 解析结果：`data` 已解析成普通对象，`body` 是分隔线之后的正文。 */
export interface FrontmatterResult {
  readonly data: Record<string, unknown>;
  readonly body: string;
}

/** 被跳过的源文件与原因码（`excluded-dir` / `excluded-file` / …）。 */
export interface DiscoverySkip {
  readonly path: string;
  readonly reason: string;
}

/** 发现阶段的返回结构。 */
export interface DiscoveryResult {
  readonly docs: MigrationDoc[];
  readonly skipped: DiscoverySkip[];
  readonly sources: SourceFile[];
}

/** 发现阶段的入参；`courses` 只在测试里收窄范围，正常迁移用完整声明。 */
export interface DiscoverDocsInput {
  readonly sourceRoot: string;
  readonly fs: DiscoveryFs;
  readonly orderHints?: Readonly<Record<string, number>>;
  readonly courses?: readonly CourseDefinition[];
}

/** 发现阶段的中间态：还没编号、也没排序的一篇文档。 */
interface DraftDoc {
  readonly sourcePath: string;
  readonly absolutePath: string;
  readonly course: CourseDefinition;
  readonly targetDir: string;
  readonly slug: string;
  readonly targetBase: string;
  readonly isLanding: boolean;
  readonly legacy: boolean;
  readonly stub: boolean;
  readonly frontmatter: Record<string, unknown>;
}

/** 把反斜杠换成 `/`，去掉空段与 `.`、`..`，返回相对路径（无首尾斜杠）。 */
export function normalizeSourcePath(path: string): string {
  const segments: string[] = [];
  for (const segment of path.replace(/\\/g, '/').split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }
  return segments.join('/');
}

/** 路径的 basename（POSIX 语义）。 */
function basenameOf(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const index = normalized.lastIndexOf('/');
  return index === -1 ? normalized : normalized.slice(index + 1);
}

/** 去掉扩展名的文件名主干。 */
function stemOf(path: string): string {
  return basenameOf(path).replace(MARKDOWN_EXTENSION, '');
}

/**
 * 文件名 → 目标 slug。
 *
 * 小写 ASCII、空白转 `-`、去掉文件名非法字符与控制字符，CJK 原样保留；
 * 连续连字符合并、首尾连字符去掉；全部被吃掉时回退 `doc`。
 */
export function slugifyStem(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[\s\u3000]+/g, '-')
    // 文件系统与 URL 都不接受的字符：路径分隔符、Windows 保留字符、控制字符。
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'doc';
}

/**
 * 解析源文件的 frontmatter。
 *
 * 只有首行是 `---` 的文件才带 frontmatter；CRLF 会先归一到 LF。
 * 分隔线缺失、YAML 语法错误或结果不是键值对象时抛错，错误信息里带源路径。
 */
export function readFrontmatter(source: string, sourcePath = '<inline>'): FrontmatterResult {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const first: string | undefined = lines[0];
  if (first === undefined || !FRONTMATTER_START.test(first)) {
    return { data: {}, body: text };
  }

  let end = -1;
  for (let index = 1; index < lines.length; index += 1) {
    const line: string | undefined = lines[index];
    if (line !== undefined && FRONTMATTER_END.test(line)) {
      end = index;
      break;
    }
  }
  if (end === -1) {
    throw new Error(`[frontmatter] ${sourcePath} 的 frontmatter 缺少结束标记 ---`);
  }

  const block = lines.slice(1, end).join('\n');
  const body = lines.slice(end + 1).join('\n');
  let parsed: unknown;
  try {
    parsed = parseYaml(block);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`[frontmatter] 解析 ${sourcePath} 失败：${message}`);
  }
  if (parsed === null || parsed === undefined) return { data: {}, body };
  if (typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`[frontmatter] ${sourcePath} 的 frontmatter 必须是键值对象`);
  }
  // YAML 顶层必须是映射：这里用一次显式转换换成普通对象，避免把 Document 类型漏出去。
  const data = { ...(parsed as Record<string, unknown>) };
  return { data, body };
}

/** 分区在导航轨里的序号，未知分区排到最后。 */
function sectionIndex(section: SectionId): number {
  const index = SECTION_ORDER.indexOf(section);
  return index === -1 ? SECTION_ORDER.length : index;
}

/** 去掉尾部斜杠（保留根 `/`），用于拼绝对路径。 */
function normalizeAbsoluteRoot(path: string): string {
  const posix = path.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  if (posix.length <= 1) return posix;
  return posix.replace(/\/+$/, '');
}

/** 绝对路径 → 相对源根的 POSIX 路径；不在源根下返回 `undefined`。 */
function toSourcePath(root: string, absolutePath: string): string | undefined {
  const normalized = normalizeAbsoluteRoot(absolutePath);
  if (normalized === root) return '';
  if (!normalized.startsWith(`${root}/`)) return undefined;
  return normalizeSourcePath(normalized.slice(root.length + 1));
}

/**
 * 列出一个目录下的全部文件。
 *
 * 目录不存在时安静地返回空列表：真实实现会抛 ENOENT，夹具可能只登记文件而不
 * 登记目录本身，因此先看 `exists`，不通过时再给 `walk` 一次机会。
 */
function walkDirectory(fs: DiscoveryFs, absoluteDir: string): string[] {
  if (fs.exists(absoluteDir)) return fs.walk(absoluteDir);
  try {
    return fs.walk(absoluteDir);
  } catch {
    return [];
  }
}

/** 旧版材料的源目录，模块加载时归一成小写 POSIX，比较时不受写法差异影响。 */
const LEGACY_SOURCE_DIRS_NORMALIZED: readonly string[] = LEGACY_SOURCE_DIRS
  .map((dir) => normalizeSourcePath(dir).toLowerCase())
  .filter((dir) => dir.length > 0);

/**
 * 判断是否落在旧版材料的源目录子树里。
 *
 * 比较前把源路径归一成小写 POSIX：Windows 反斜杠、声明里的尾斜杠与大小写差异
 * 都不会让 `Y3S1/CPS` 漏判成「新讲义」；`Y3S1/CPS_N` 因为下一段不同，
 * 仍然只按前缀边界判断，不会被误当成旧版。
 */
function isLegacySource(sourcePath: string): boolean {
  const normalized = normalizeSourcePath(sourcePath).toLowerCase();
  if (!normalized) return false;
  return LEGACY_SOURCE_DIRS_NORMALIZED.some(
    (dir) => normalized === dir || normalized.startsWith(`${dir}/`),
  );
}

/** 按 `ORDER_OVERRIDES` 的前缀给文档排位，未命中排在前缀组之后。 */
function prefixRank(sourcePath: string, prefixes: readonly string[]): number {
  if (prefixes.length === 0) return 0;
  const name = basenameOf(sourcePath).toUpperCase();
  const index = prefixes.findIndex((prefix) => name.startsWith(prefix.toUpperCase()));
  return index === -1 ? prefixes.length : index;
}

/** 课程内排序：侧栏提示 → 顺序前缀 → 源路径中文自然序。 */
function compareDraftOrder(
  a: DraftDoc,
  b: DraftDoc,
  hints: Readonly<Record<string, number>>,
  prefixes: readonly string[],
): number {
  const aHint: number | undefined = hints[a.sourcePath] ?? hints[a.absolutePath];
  const bHint: number | undefined = hints[b.sourcePath] ?? hints[b.absolutePath];
  if (aHint !== undefined || bHint !== undefined) {
    if (aHint === undefined) return 1;
    if (bHint === undefined) return -1;
    if (aHint !== bHint) return aHint - bHint;
  }
  const aRank = prefixRank(a.sourcePath, prefixes);
  const bRank = prefixRank(b.sourcePath, prefixes);
  if (aRank !== bRank) return aRank - bRank;
  return NATURAL_COLLATOR.compare(a.sourcePath, b.sourcePath);
}

/**
 * 扫描源根，产出待迁移文档清单。
 *
 * 顺序：遍历课程声明里的目录与单文件 → 排除目录 / 文件 / 非 Markdown / 空文件
 * → 最长前缀归属 → 落地页、改名、legacy、stub → 课程内连续编号。
 * 目标路径有三条硬约束：命中的 `sourceDir` 本身不进目标路径（`others/songs` 不会
 * 再套一层）；子目录逐段 slug 化后保留（`Part 1`、`Block 1`、`Review` 各自成段）；
 * 旧版材料整体落到 `legacy/` 之下；落地页只对课程根目录生效。
 * 目标 id 撞车时直接抛错并列出两条源路径，不静默覆盖。
 */
export function discoverDocs(input: DiscoverDocsInput): DiscoveryResult {
  const courses = input.courses ?? COURSE_DEFINITIONS;
  const root = normalizeAbsoluteRoot(input.sourceRoot);
  const skipped: DiscoverySkip[] = [];
  const collected = new Map<string, string>();

  for (const course of courses) {
    for (const dir of course.sourceDirs) {
      const relativeDir = normalizeSourcePath(dir);
      if (!relativeDir) continue;
      const absoluteDir = `${root}/${relativeDir}`;
      for (const absolutePath of walkDirectory(input.fs, absoluteDir)) {
        const sourcePath = toSourcePath(root, absolutePath);
        if (sourcePath === undefined) {
          skipped.push({ path: normalizeSourcePath(absolutePath), reason: 'outside-source-root' });
          continue;
        }
        if (!sourcePath) continue;
        if (!collected.has(sourcePath)) collected.set(sourcePath, absolutePath);
      }
    }
    for (const file of course.sourceFiles) {
      const sourcePath = normalizeSourcePath(file);
      if (!sourcePath) continue;
      const absolutePath = `${root}/${sourcePath}`;
      if (!input.fs.exists(absolutePath)) continue;
      if (!collected.has(sourcePath)) collected.set(sourcePath, absolutePath);
    }
  }

  // 归属表：单文件精确命中优先，目录按最长前缀命中。
  // 这一层按声明的大小写精确比较：源树里的目录名必须与 `sourceDirs` 一致，
  // 名字对不上时文件会以 `no-course` 跳过并在告警里点名，不会被悄悄并到别的课。
  const exactOwners = new Map<string, CourseDefinition>();
  const directoryOwners: { course: CourseDefinition; dir: string }[] = [];
  for (const course of courses) {
    for (const file of course.sourceFiles) {
      const sourcePath = normalizeSourcePath(file);
      if (sourcePath) exactOwners.set(sourcePath, course);
    }
    for (const dir of course.sourceDirs) {
      const relativeDir = normalizeSourcePath(dir);
      if (relativeDir) directoryOwners.push({ course, dir: relativeDir });
    }
  }

  const ownerOf = (sourcePath: string): { course: CourseDefinition; matchedDir?: string } | undefined => {
    const exact = exactOwners.get(sourcePath);
    if (exact) return { course: exact };
    let best: { course: CourseDefinition; dir: string; length: number } | undefined;
    for (const entry of directoryOwners) {
      if (sourcePath !== entry.dir && !sourcePath.startsWith(`${entry.dir}/`)) continue;
      if (!best || entry.dir.length > best.length) {
        best = { course: entry.course, dir: entry.dir, length: entry.dir.length };
      }
    }
    return best ? { course: best.course, matchedDir: best.dir } : undefined;
  };

  const draftsByCourse = new Map<string, DraftDoc[]>();
  for (const sourcePath of [...collected.keys()].sort((a, b) => NATURAL_COLLATOR.compare(a, b))) {
    const absolutePath = collected.get(sourcePath);
    if (absolutePath === undefined) continue;
    if (isExcludedSourceDir(sourcePath)) {
      skipped.push({ path: sourcePath, reason: 'excluded-dir' });
      continue;
    }
    if (isExcludedSourceFile(sourcePath)) {
      skipped.push({ path: sourcePath, reason: 'excluded-file' });
      continue;
    }
    if (!MARKDOWN_EXTENSION.test(sourcePath)) {
      skipped.push({ path: sourcePath, reason: 'unsupported-extension' });
      continue;
    }
    const owned = ownerOf(sourcePath);
    if (!owned) {
      skipped.push({ path: sourcePath, reason: 'no-course' });
      continue;
    }
    const { course, matchedDir } = owned;
    const content = input.fs.readFile(absolutePath);
    if (!content.trim()) {
      skipped.push({ path: sourcePath, reason: 'empty-file' });
      continue;
    }

    const { data } = readFrontmatter(content, sourcePath);
    const legacy = isLegacySource(sourcePath);
    const baseDir = legacy ? `${course.targetDir}/${LEGACY_TARGET_SEGMENT}` : course.targetDir;
    // 子目录按「相对命中的 sourceDir」计算，因此 `others/songs/*` 不会再套一层
    // `others/songs/`，`early/EP/MS_Review_Notes/B4P1.md` 也不会多出 `ms-review-notes/`。
    const relWithinCourse = matchedDir && sourcePath.startsWith(`${matchedDir}/`)
      ? sourcePath.slice(matchedDir.length + 1)
      : basenameOf(sourcePath);
    // 保留课程内部子目录（Part 1 / Block 1 / Review），逐段 slug 化避免不同子目录的
    // 同名文件（四个 Mindmap.md）撞车；legacy 文档的子目录段一并落在 `legacy/` 之下。
    // 全被 slug 吃空的目录段由 `slugifyStem` 兜底成 `doc`，不会把上级目录削掉。
    const subSegments = relWithinCourse.split('/').slice(0, -1).map(slugifyStem).filter(Boolean);
    const targetDir = subSegments.length > 0 ? `${baseDir}/${subSegments.join('/')}` : baseDir;
    // 落地页只认课程根目录：子目录里的 README/index 保持自己的文件名，不当课程首页。
    const isLanding = subSegments.length === 0 && isLandingName(basenameOf(sourcePath));
    const slug = isLanding ? 'index' : DOC_RENAMES[sourcePath] ?? slugifyStem(stemOf(sourcePath));
    const draft: DraftDoc = {
      sourcePath,
      absolutePath,
      course,
      targetDir,
      slug,
      targetBase: `${targetDir}/${slug}`,
      isLanding,
      legacy,
      stub: STUB_DOCS.includes(sourcePath),
      frontmatter: data,
    };

    const existing = draftsByCourse.get(course.id);
    if (existing) existing.push(draft);
    else draftsByCourse.set(course.id, [draft]);
  }

  // 目标 id 必须唯一：撞车说明两篇源文件会写到同一个文件。
  const targetOwners = new Map<string, string>();
  for (const drafts of draftsByCourse.values()) {
    for (const draft of drafts) {
      const existing = targetOwners.get(draft.targetBase);
      if (existing !== undefined) {
        throw new Error(
          `[discover] 目标 id 冲突：${draft.targetBase} 同时来自 ${existing} 与 ${draft.sourcePath}`,
        );
      }
      targetOwners.set(draft.targetBase, draft.sourcePath);
    }
  }

  const orderedCourses = [...courses].sort(
    (a, b) => sectionIndex(a.section) - sectionIndex(b.section)
      || a.order - b.order
      || NATURAL_COLLATOR.compare(a.id, b.id),
  );
  const courseRank = new Map(orderedCourses.map((course, index) => [course.id, index]));
  const hints: Readonly<Record<string, number>> = input.orderHints ?? {};
  const docs: MigrationDoc[] = [];

  for (const course of orderedCourses) {
    const drafts = draftsByCourse.get(course.id) ?? [];
    const prefixes = ORDER_OVERRIDES[course.id] ?? [];
    const ordered = [...drafts].sort((a, b) => compareDraftOrder(a, b, hints, prefixes));
    ordered.forEach((draft, index) => {
      docs.push({
        sourcePath: draft.sourcePath,
        courseId: course.id,
        targetBase: draft.targetBase,
        targetDir: draft.targetDir,
        slug: draft.slug,
        isLanding: draft.isLanding,
        legacy: draft.legacy,
        stub: draft.stub,
        order: index + 1,
        frontmatter: draft.frontmatter,
      });
    });
  }

  docs.sort(
    (a, b) => (courseRank.get(a.courseId) ?? 0) - (courseRank.get(b.courseId) ?? 0)
      || a.order - b.order
      || NATURAL_COLLATOR.compare(a.sourcePath, b.sourcePath),
  );

  const sources: SourceFile[] = docs
    .map((doc) => {
      const absolutePath = collected.get(doc.sourcePath);
      return absolutePath === undefined
        ? undefined
        : { absolutePath, sourcePath: doc.sourcePath };
    })
    .filter((source): source is SourceFile => source !== undefined)
    .sort((a, b) => NATURAL_COLLATOR.compare(a.sourcePath, b.sourcePath));

  skipped.sort(
    (a, b) => NATURAL_COLLATOR.compare(a.path, b.path) || a.reason.localeCompare(b.reason),
  );

  return { docs, skipped, sources };
}
