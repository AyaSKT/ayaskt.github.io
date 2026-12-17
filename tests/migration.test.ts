/**
 * 迁移脚本的单元测试：转换器逐条覆盖，最后用一棵合成夹具树跑
 * `dry-run` → `write` → `check` 的端到端幂等链路。
 *
 * 所有夹具都写在系统临时目录，绝不写仓库的 `src/`。
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { runMigration } from '../scripts/migrate-gp-blogs.ts';
import type { MigrationDoc, RenderedDoc, DiscoveryFs } from '../scripts/migration/types.ts';
import {
  COURSE_DEFINITIONS,
  EXTRA_GROUPS,
  STUB_DOCS,
} from '../scripts/migration/overrides.ts';
import { discoverDocs, readFrontmatter } from '../scripts/migration/discover.ts';
import {
  buildCourseCatalog,
  parseSidebarConfig,
  renderCoursesFile,
  renderMsLanding,
  resolveExtraGroupDocs,
  sidebarOrderHints,
} from '../scripts/migration/catalog.ts';
import {
  migrateDocImages,
  planAsset,
  sha256Hex,
  sniffImageExtension,
  writeAssets,
} from '../scripts/migration/assets.ts';
import type { AssetFs } from '../scripts/migration/assets.ts';
import {
  hasVueComponents,
  transformComponents,
} from '../scripts/migration/components.ts';
import {
  cleanMarkdown,
  convertInlineMathCurrency,
  deriveDescription,
  expandChangelogInclude,
  extractTocMarkers,
  fixTableMathPipes,
  mergeBrokenInlineMath,
  normalizeDirectiveContainers,
  promoteSingleDollarBlocks,
  removeFirstH1,
  removeHtmlComments,
  repairMathFences,
  rewriteHtmlImages,
  serializeFrontmatter,
  splitCourseHeading,
} from '../scripts/migration/markdown.ts';
import {
  buildRedirects,
  collectHeadingIds,
  collectHeadingIdsSafe,
  relativeDocLink,
  resolveAnchor,
  rewriteDocLinks,
} from '../scripts/migration/routes.ts';
import {
  buildTimelineConfig,
  parseTimelineEntries,
  parseTimelineMeta,
  planTimelineCovers,
} from '../scripts/migration/timeline.ts';
import { serializeReport, validateMigration } from '../scripts/migration/validate.ts';

/* -------------------------------------------------------------------------------------------------
 * 夹具
 * ---------------------------------------------------------------------------------------------- */

/** JPEG 头：`sniffImageExtension` 只认魔数，后面补足字节即可。 */
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
/** 1×1 PNG。 */
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** 造一篇迁移文档。 */
function makeDoc(
  sourcePath: string,
  targetDir: string,
  slug: string,
  overrides: Partial<MigrationDoc> = {},
): MigrationDoc {
  return {
    sourcePath,
    courseId: overrides.courseId ?? 'mc',
    targetBase: overrides.targetBase ?? `${targetDir}/${slug}`,
    targetDir,
    slug,
    isLanding: overrides.isLanding ?? false,
    legacy: overrides.legacy ?? false,
    stub: overrides.stub ?? false,
    order: overrides.order ?? 1,
    frontmatter: overrides.frontmatter ?? {},
  };
}

/** 内存里的发现文件系统。 */
function memoryFs(root: string, files: Readonly<Record<string, string>>): DiscoveryFs {
  const absolute = new Map(Object.entries(files).map(([relative, content]) => [`${root}/${relative}`, content]));
  return {
    walk(directory) {
      const prefix = `${directory.replace(/\/+$/, '')}/`;
      return [...absolute.keys()].filter((file) => file.startsWith(prefix)).sort();
    },
    readFile(file) {
      const content = absolute.get(file);
      if (content === undefined) throw new Error(`missing fixture file ${file}`);
      return content;
    },
    exists(file) {
      if (absolute.has(file)) return true;
      const prefix = `${file.replace(/\/+$/, '')}/`;
      return [...absolute.keys()].some((candidate) => candidate.startsWith(prefix));
    },
  };
}

/** 内存里的资产文件系统（可写，用于幂等测试）。 */
function memoryAssets(): AssetFs & { files: Map<string, Uint8Array> } {
  const files = new Map<string, Uint8Array>();
  return {
    files,
    readFile(file) {
      const content = files.get(file);
      if (content === undefined) throw new Error(`missing asset ${file}`);
      return content;
    },
    writeFile(file, bytes) {
      files.set(file, bytes);
    },
    mkdirp() {
      // 内存实现不需要建目录。
    },
    exists(file) {
      return files.has(file);
    },
  };
}

/** 把一棵文件树写到临时目录；值是字符串或字节。 */
function writeTree(root: string, files: Readonly<Record<string, string | Uint8Array>>): void {
  for (const [relative, content] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  }
}

/* -------------------------------------------------------------------------------------------------
 * 课程声明
 * ---------------------------------------------------------------------------------------------- */

test('课程声明覆盖 13 门课程 + 两条杂项，外链只挂在早期三门课上', () => {
  assert.equal(COURSE_DEFINITIONS.length, 15);
  assert.deepEqual(
    COURSE_DEFINITIONS.filter((course) => course.section === 'year4').map((course) => course.id),
    ['mc', 'adc', 'cc'],
  );
  assert.deepEqual(
    COURSE_DEFINITIONS.filter((course) => course.section === 'year3').map((course) => course.id),
    ['cps', 'it', 'aiml', 'dsp', 'emft', 'ccd', 'epmf'],
  );
  const early = COURSE_DEFINITIONS.filter((course) => course.section === 'early');
  assert.deepEqual(early.map((course) => course.id), ['ms', 'cad', 'ep']);
  assert.deepEqual(early.map((course) => course.semester), ['year1-spring', 'year2-fall', 'year2-spring']);
  assert.deepEqual(
    early.flatMap((course) => course.externalLinks.map((link) => link.href)).sort(),
    [
      'https://mp.weixin.qq.com/s/-9nZpf5RWmMm46bBMuBrLg',
      'https://mp.weixin.qq.com/s/-_oFpk5asMRE_D6sqlMCsw',
      'https://mp.weixin.qq.com/s/Xqwg9KBZHkuYoXQAH-DfGw',
    ],
  );
  assert.equal(STUB_DOCS.length, 2);
  assert.ok(STUB_DOCS.every((file) => file.startsWith('Y3S2/EPMF/Block 3/')));
});

/* -------------------------------------------------------------------------------------------------
 * 发现
 * ---------------------------------------------------------------------------------------------- */

const DISCOVERY_FILES: Record<string, string> = {
  'Y3S1/CPS_N/Lecture 1.md': '# 第一讲\n\n正文。\n',
  'Y3S1/CPS_N/README.md': '# 通信原理与系统 CPS<br><span class="h2-in-h1">Communication Principles</span>\n',
  'Y3S1/CPS/未命名思维导图.md': '# 未命名思维导图\n',
  'Y3S1/CPS/Assests/Pasted.md': '   \n',
  'Y3S1/IT/Lecture 1.md': '# 第一讲\n',
  'early/EP/MS_Review_Notes/B4P1.md': '# B4P1\n',
  'early/EP/Lecture3.md': '# 第三讲\n',
  'Y3S2/EPMF/Block 3/Course Revisit.md': '# 回顾\n',
  'early/CAD/LICENSE': 'MIT\n',
};

test('发现阶段：最长前缀归属、落地页、legacy 与空文件跳过', () => {
  const root = '/repo';
  const result = discoverDocs({ sourceRoot: root, fs: memoryFs(root, DISCOVERY_FILES) });
  const byPath = new Map(result.docs.map((doc) => [doc.sourcePath, doc]));

  assert.equal(byPath.get('Y3S1/CPS_N/README.md')?.targetBase, 'year3/cps/index');
  assert.equal(byPath.get('Y3S1/CPS/未命名思维导图.md')?.targetBase, 'year3/cps/legacy/mindmap');
  assert.equal(byPath.get('Y3S1/CPS/未命名思维导图.md')?.legacy, true);
  assert.equal(byPath.get('early/EP/MS_Review_Notes/B4P1.md')?.courseId, 'ms');
  assert.equal(byPath.get('early/EP/Lecture3.md')?.courseId, 'ep');
  assert.equal(byPath.get('Y3S2/EPMF/Block 3/Course Revisit.md')?.stub, true);
  assert.equal(byPath.get('Y3S1/CPS_N/Lecture 1.md')?.slug, 'lecture-1');
  assert.ok(result.skipped.some((entry) => entry.path === 'Y3S1/CPS/Assests/Pasted.md'));
  assert.ok(!byPath.has('Y3S1/CPS/Assests/Pasted.md'));
  assert.ok(result.sources.every((source) => source.absolutePath.startsWith(`${root}/`)));
});

test('发现阶段：子目录保留但不多套一层，歌曲与 MS 复习笔记都落在课程根', () => {
  const root = '/repo';
  const files = {
    'Y3S2/EPMF/Block 1/Part 1/Lecture 2.md': '# 第二讲\n',
    'Y3S1/CPS/Part 1/旧讲义.md': '# 旧讲义\n',
    'others/songs/hitchcock.md': '# Hitchcock\n',
    'others/songs/README.md': '# 金曲\n',
    'early/EP/MS_Review_Notes/B4P1.md': '# B4P1\n',
  };
  const result = discoverDocs({ sourceRoot: root, fs: memoryFs(root, files) });
  const byPath = new Map(result.docs.map((doc) => [doc.sourcePath, doc]));

  // 课程内子目录逐段 slug 化后保留。
  assert.equal(
    byPath.get('Y3S2/EPMF/Block 1/Part 1/Lecture 2.md')?.targetBase,
    'year3/epmf/block-1/part-1/lecture-2',
  );
  // 旧材料整棵进 legacy/，子目录段留在它下面。
  assert.equal(byPath.get('Y3S1/CPS/Part 1/旧讲义.md')?.targetBase, 'year3/cps/legacy/part-1/旧讲义');
  assert.equal(byPath.get('Y3S1/CPS/Part 1/旧讲义.md')?.legacy, true);
  // 金曲与 MS 复习笔记都不额外多一层目录。
  assert.equal(byPath.get('others/songs/hitchcock.md')?.targetBase, 'misc/golden-songs/hitchcock');
  assert.equal(byPath.get('others/songs/README.md')?.targetBase, 'misc/golden-songs/index');
  assert.equal(byPath.get('others/songs/README.md')?.isLanding, true);
  assert.equal(byPath.get('early/EP/MS_Review_Notes/B4P1.md')?.targetBase, 'early/ms/b4p1');
  assert.equal(byPath.get('early/EP/MS_Review_Notes/B4P1.md')?.isLanding, false);
});

test('frontmatter 解析兼容 CRLF，并拒绝缺失结束标记', () => {
  const parsed = readFrontmatter('---\r\ntitle: 甲\r\n---\r\n正文\r\n', 'a.md');
  assert.equal(parsed.data.title, '甲');
  assert.equal(parsed.body.trim(), '正文');
  assert.throws(() => readFrontmatter('---\ntitle: 甲\n正文', 'b.md'), /结束标记/);
});

/* -------------------------------------------------------------------------------------------------
 * 侧栏与课程目录
 * ---------------------------------------------------------------------------------------------- */

const SIDEBAR_CONFIG = [
  'export default defineConfig({',
  '  themeConfig: {',
  '    sidebar: [',
  "      { text: '第四学年', items: [",
  "        { text: 'MC', items: [{ text: '第一讲', link: '/Y4S1/MC/Lecture 1' }] },",
  "        { text: 'ADC', items: [{ text: '第一讲', link: '/Y4S1/ADC/Lecture 1' }] },",
  '      ] },',
  '    ],',
  '  },',
  '});',
].join('\n');

test('侧栏用 acorn 静态解析，不求值配置文件', () => {
  const model = parseSidebarConfig(SIDEBAR_CONFIG);
  assert.equal(model.groups[0]?.label, '第四学年');
  assert.deepEqual(model.links, ['/Y4S1/MC/Lecture 1', '/Y4S1/ADC/Lecture 1']);
  const hints = sidebarOrderHints(model);
  assert.equal(hints['Y4S1/MC/Lecture 1.md'], 1);
  assert.equal(hints['Y4S1/ADC/Lecture 1.md'], 2);
  assert.throws(() => parseSidebarConfig('const x = ;'), /sidebar|解析/u);
});

test('课程目录按侧栏建树，并生成可编译的 courses.ts', () => {
  const root = '/repo';
  const files = {
    'Y4S1/MC/Lecture 1.md': '# 第一讲\n',
    'Y4S1/MC/README.md': '# 移动通信 MC\n',
    'Y4S1/ADC/Lecture 1.md': '# 第一讲\n',
  };
  const discovery = discoverDocs({ sourceRoot: root, fs: memoryFs(root, files) });
  const model = parseSidebarConfig(SIDEBAR_CONFIG);
  const sidebars = {
    mc: { groups: model.groups, links: model.links },
    adc: { groups: model.groups, links: model.links },
  };
  const catalog = buildCourseCatalog({ courses: COURSE_DEFINITIONS, docs: discovery.docs, sidebars });
  const mc = catalog.find((entry) => entry.spec.id === 'mc');
  assert.ok(mc);
  assert.equal(mc.spec.landingId, 'year4/mc/index.md');
  // CourseSpec.category 与文档 frontmatter 同口径：课程全名，而不是分区名。
  assert.equal(mc.spec.category, '移动通信 MC');
  const rendered = JSON.stringify(mc.children);
  assert.match(rendered, /year4\/mc\/lecture-1\.md/u);
  assert.match(rendered, /group/u);

  const source = renderCoursesFile(catalog);
  assert.match(source, /export const courses: readonly CourseSpec\[\]/u);
  assert.match(source, /id: 'mc'/u);
  assert.match(source, /landingId: 'year4\/mc\/index\.md'/u);
  assert.match(source, /id: 'year4\/mc\/lecture-1\.md', label: '第一讲'/u);
  assert.match(source, /category: '移动通信 MC'/u);
  assert.ok(!/any/u.test(source));
});

test('MS 首页由生成的 CourseIndex 组成，四个 Block 覆盖全部讲义', () => {
  const course = COURSE_DEFINITIONS.find((entry) => entry.id === 'ms');
  assert.ok(course);
  const docs = ['B4P3', 'B4P1', 'B4P2', 'B4P4'].map((name, index) => makeDoc(
    `early/EP/MS_Review_Notes/${name}.md`,
    'early/ms',
    name.toLowerCase(),
    { courseId: 'ms', order: index + 1, frontmatter: { title: `${name} 讲义` } },
  ));
  const landing = renderMsLanding(course, docs);
  assert.equal(landing.format, 'mdx');
  assert.match(landing.body, /<CourseIndex/u);
  assert.match(landing.body, /groups=\{\[/u);
  for (const doc of docs) assert.ok(landing.body.includes(doc.targetBase), doc.targetBase);
  assert.match(landing.frontmatter.description, /MS/u);
});

/* -------------------------------------------------------------------------------------------------
 * 资产
 * ---------------------------------------------------------------------------------------------- */

test('图片扩展名按魔数校正，伪 PNG 的 JPEG 落成 .jpg', () => {
  assert.equal(sniffImageExtension(JPEG_BYTES), '.jpg');
  assert.equal(sniffImageExtension(PNG_BYTES), '.png');
  assert.equal(sniffImageExtension(Buffer.from('RIFF0000WEBPVP8 ')), '.webp');
  assert.equal(sniffImageExtension(Buffer.from('<?xml version="1.0"?><svg/>')), '.svg');
  assert.equal(sniffImageExtension(Buffer.from('not an image')), null);
});

test('图片规划：落 attachments/<slug>/、跳过缩略图、按内容幂等写盘', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'migration-assets-'));
  try {
    const sourceRoot = path.join(root, 'source');
    const docsRoot = path.join(root, 'target');
    writeTree(sourceRoot, {
      'Y4S1/MC/img/photo.PNG': JPEG_BYTES,
      'Y4S1/MC/img/thumb.thumb.webp': PNG_BYTES,
    });
    const fs = memoryAssets();
    for (const relative of ['Y4S1/MC/img/photo.PNG', 'Y4S1/MC/img/thumb.thumb.webp']) {
      fs.files.set(path.join(sourceRoot, relative), new Uint8Array(readFileSync(path.join(sourceRoot, relative))));
    }
    const doc = makeDoc('Y4S1/MC/Lecture 1.md', 'year4/mc', 'lecture-1');

    const plan = planAsset({ reference: './img/photo.PNG', doc, sourceRoot, docsRoot, fs });
    assert.ok(plan);
    assert.equal(plan.extension, '.jpg');
    assert.equal(plan.targetRelative, 'year4/mc/attachments/lecture-1/photo.jpg');
    assert.equal(plan.referenceRelative, './attachments/lecture-1/photo.jpg');
    assert.equal(plan.hash, sha256Hex(new Uint8Array(JPEG_BYTES)));

    assert.equal(planAsset({ reference: './img/thumb.thumb.webp', doc, sourceRoot, docsRoot, fs }), null);

    const migrated = migrateDocImages({
      body: '![图](./img/photo.PNG)\n\n<img src="./img/photo.PNG" alt="图">\n',
      doc,
      sourceRoot,
      docsRoot,
      fs,
    });
    assert.equal(migrated.plans.length, 1);
    assert.ok(migrated.body.includes('./attachments/lecture-1/photo.jpg'));
    assert.ok(!migrated.body.includes('.PNG'));

    assert.deepEqual(writeAssets(migrated.plans, fs), { written: 1, skipped: 0 });
    assert.deepEqual(writeAssets(migrated.plans, fs), { written: 0, skipped: 1 });
    assert.ok(fs.exists(plan.targetPath));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/* -------------------------------------------------------------------------------------------------
 * 组件
 * ---------------------------------------------------------------------------------------------- */

test('Vue 组件转 MDX：属性 camel、本地封面静态 import、confetti 归一', () => {
  const doc = makeDoc('Y4S1/MC/Lecture 1.md', 'year4/mc', 'lecture-1');
  const body = [
    '<LyricCard song-id="7" album-cover="./cover.PNG" album-cover-alt="封面" lang="ja"V title-style="compact" lyric-preview="副歌">',
    '第一句',
    '</LyricCard>',
    '',
    '<SongCard song-id="9" song="歌名" qq-url="https://y.qq.com/a" netease-url="https://music.163.com/b" hide-cover />',
    '',
    '<confetti />',
    '',
    '```html',
    '<LyricCard song-id="8" album-cover="./ignored.png" />',
    '```',
  ].join('\n');
  const result = transformComponents({
    body,
    doc,
    resolveImage: (reference) => (reference.includes('cover') ? './attachments/lecture-1/cover.png' : null),
    resolveDoc: () => null,
    lookupCover: () => null,
  });

  // 本地封面一条 + 小写 confetti 归一后补的 Confetti import。
  assert.equal(result.imports.length, 2);
  const cover = result.imports.find((item) => item.binding === '__img1');
  assert.equal(cover?.source, './attachments/lecture-1/cover.png');
  const confetti = result.imports.find((item) => item.binding === 'Confetti');
  assert.equal(confetti?.source, '../../../../components/mdx/Confetti.astro');
  assert.match(result.body, /albumCover=\{__img1\}/u);
  assert.match(result.body, /albumCoverAlt="封面"/u);
  assert.match(result.body, /lang="ja"/u);
  assert.ok(!result.body.includes('"ja"V'));
  assert.match(result.body, /songId="7"/u);
  assert.match(result.body, /style="compact"/u);
  assert.match(result.body, /lyricPreview="副歌"/u);
  // 缺 title 时先取同页 `SongCard` 的 song，其次正文 H1，再退到插槽首行歌词，绝不能留空串。
  assert.match(result.body, /title="歌名"/u);
  assert.match(result.body, /qqUrl="https:\/\/y\.qq\.com\/a"/u);
  assert.match(result.body, /neteaseUrl="https:\/\/music\.163\.com\/b"/u);
  assert.match(result.body, /hideCover/u);
  assert.match(result.body, /<Confetti \/>/u);
  assert.match(result.body, /<LyricCard song-id="8" album-cover="\.\/ignored\.png" \/>/u);
  assert.equal(result.usesComponents, true);
});

test('LyricCover 的 image 与 albumCover 各自独立生成静态 import', () => {
  const doc = makeDoc(
    'Y3S2/CCD/CCD Lecture 8 LC Circuits and Matching Networks.md',
    'year3/ccd/part-2',
    'ccd-lecture-8-lc-circuits-and-matching-networks',
    { courseId: 'ccd' },
  );
  const body = [
    '<LyricCover image="Lecture 11.attachments/1796898670226.jpg" title="What Comes Next" artist="Neuro-sama" lang="en" album-cover="../assets/alt.png" netease-url="https://music.163.com/song?id=1">',
    '第一句',
    '</LyricCover>',
    '',
    '<LyricCover image="https://example.com/remote.jpg" title="外链封面" artist="x" />',
  ].join('\n');
  const result = transformComponents({
    body,
    doc,
    resolveImage: (reference) => {
      if (reference.endsWith('1796898670226.jpg')) {
        return './attachments/ccd-lecture-8-lc-circuits-and-matching-networks/1796898670226.jpg';
      }
      if (reference.endsWith('alt.png')) return './attachments/ccd-lecture-8-lc-circuits-and-matching-networks/alt.png';
      return null;
    },
    resolveDoc: () => null,
    lookupCover: () => null,
  });

  // 必填的 image 与可选的 albumCover 各占一个 `__imgN`，编号按书写顺序走。
  assert.equal(result.imports.length, 2);
  assert.deepEqual(result.imports.map((item) => item.binding), ['__img1', '__img2']);
  assert.equal(
    result.imports[0]?.source,
    './attachments/ccd-lecture-8-lc-circuits-and-matching-networks/1796898670226.jpg',
  );
  assert.equal(
    result.imports[1]?.source,
    './attachments/ccd-lecture-8-lc-circuits-and-matching-networks/alt.png',
  );
  assert.match(result.body, /image=\{__img1\}/u);
  assert.match(result.body, /albumCover=\{__img2\}/u);
  // 相对路径字符串一旦落进 MDX，浏览器就会按页面地址请求源附件目录，必定 404。
  assert.ok(!result.body.includes('Lecture 11.attachments/'));
  // 站外封面保持字符串写法，不产生第三份 import。
  assert.match(result.body, /image="https:\/\/example\.com\/remote\.jpg"/u);
});

test('CourseIndex 的 :groups 用 acorn 静态求值，course-covers.json 覆盖 item.cover', () => {
  const doc = makeDoc('Y4S1/MC/README.md', 'year4/mc', 'index', { isLanding: true });
  const body = [
    '<CourseIndex :groups="[{ course: \'year4/mc\', basePath: \'/Y4S1/MC\', title: \'移动通信\', hideCover: true, items: [',
    '{ id: \'/Y4S1/MC/Lecture 1\', title: \'第一讲\', code: \'01\', cover: \'Y4S1/MC/own-cover.png\' }] }]" />',
  ].join('\n');
  const result = transformComponents({
    body,
    doc,
    resolveImage: () => null,
    resolveDoc: (reference) => (reference === '/Y4S1/MC/Lecture 1' ? 'year4/mc/lecture-1.md' : null),
    lookupCover: (docId) => (docId.startsWith('year4/mc/lecture-1') ? '/source/assets/cover.png' : null),
  });

  assert.match(result.body, /groups=\{\[/u);
  assert.ok(result.body.includes('year4/mc/lecture-1.md'));
  assert.match(result.body, /code: '01'/u);
  assert.ok(!result.body.includes('basePath'));
  assert.ok(!result.body.includes('course:'));
  assert.match(result.body, /hideCover/u);
  // 查表登记优先于 item 自己写的 cover。
  assert.equal(result.coverAssignments.length, 1);
  assert.equal(result.coverAssignments[0]?.sourcePath, '/source/assets/cover.png');
});

test('围栏代码块与注释里的组件不算组件正文', () => {
  const body = [
    '```vue',
    '<LyricCard song="x" />',
    '```',
    '<!-- <SongCard song="y" /> -->',
  ].join('\n');
  assert.equal(hasVueComponents(body), false);
  assert.equal(hasVueComponents('<SongCard song="z" />'), true);
});

test('单引号属性里的双引号保持完整，标签不会被截断', () => {
  const doc = makeDoc('others/songs/string-theocracy.md', 'misc/golden-songs', 'string-theocracy', {
    courseId: 'golden-songs',
  });
  const body = `<LyricCard song="String Theocracy" original='Which "you" are you going to be?' lang="ja">词</LyricCard>\n`;
  const result = transformComponents({
    body,
    doc,
    resolveImage: () => null,
    resolveDoc: () => null,
    lookupCover: () => null,
  });
  assert.equal(result.usesComponents, true);
  assert.match(result.body, /original='Which "you" are you going to be\?'/u);
  assert.match(result.body, /lang="ja"/u);
});

/* -------------------------------------------------------------------------------------------------
 * 正文清洗
 * ---------------------------------------------------------------------------------------------- */

test('容器指令补空格，货币与行内数学分开处理', () => {
  const directive = normalizeDirectiveContainers(':::definition 定义\n内容\n:::\n');
  assert.equal(directive.count, 1);
  assert.match(directive.body, /^::: definition 定义/mu);

  const currency = convertInlineMathCurrency('价格 $5 元，公式 $x$ 与 $\\$9$。\n');
  assert.ok(currency.currencyEscapes >= 1);
  assert.ok(currency.body.includes('\\$5'));
  assert.ok(currency.body.includes('$x$'));
  assert.ok(currency.body.includes('\\usd{}'));
});

test('行内公式不再被货币转义规则误伤，正文美元金额仍然逐处转义', () => {
  // 真实语料里被误转义的公式：不以数字开头的 `$…$` 一律不许当货币。
  const formulas = [
    '$[0, T]$',
    '$S/N$',
    '$(15,11)$',
    '$(n,k)$',
    '$n/k$',
    '$100, 010, 001$',
    '$k E$',
    '$(1, 0, 1, 1)$',
    '$h[n]$',
    // 下标 / 上标是单个运算符的公式不能被当成「金额之间的破折号」。
    '$R_-$',
    '$Z_0^*$',
  ];
  const inline = `积分区间 ${formulas.join('、')} 全部保留。\n`;
  const kept = convertInlineMathCurrency(inline);
  assert.equal(kept.currencyEscapes, 0, `把公式当成了美元金额：${kept.body}`);
  assert.equal(kept.body, inline);

  // 纯数字与向量公式同样原样保留。
  const numerics = '计数 $100, 010, 001$，取值 $1$、$0$、$100$，$10 \\times 9 / 2 = 45$ 与 $10.1\\ \\Omega$。\n';
  assert.equal(convertInlineMathCurrency(numerics).body, numerics);

  // 正文金额：开头的 `$` 紧跟数字，且都不构成合法的闭合公式。
  const money = [
    '> - 粗略量级估算的容差范围：$187,500 至 $437,500',
    '项目总预算 BAC = $1,000。计划完成 50%，实际花费 = $550。',
    '预算区间 $1M-$5M，性价比区间 $501K-$1M。',
    '| 方案 | 一年 | 三年 | 五年 |',
    '| --- | --- | --- | --- |',
    '| 自建 | $200M | $120M | $80M |',
    '> $2B 净收入增加',
    '>$5M',
    '<$100K',
    'EMV（$46M）高于新建工厂（$36M），且风险更低（避免了可能出现的 $30M 损失）',
  ].join('\n');
  const escaped = convertInlineMathCurrency(money);
  assert.ok(escaped.body.includes('\\$187,500 至 \\$437,500'), `两个金额被配成公式：${escaped.body}`);
  assert.ok(escaped.body.includes('BAC = \\$1,000。'), escaped.body);
  assert.ok(escaped.body.includes('实际花费 = \\$550。'), escaped.body);
  assert.ok(escaped.body.includes('\\$1M-\\$5M'), escaped.body);
  assert.ok(escaped.body.includes('\\$501K-\\$1M'), escaped.body);
  assert.ok(escaped.body.includes('| 自建 | \\$200M | \\$120M | \\$80M |'), escaped.body);
  assert.ok(escaped.body.includes('> \\$2B 净收入增加'), escaped.body);
  assert.ok(escaped.body.includes('>\\$5M'), escaped.body);
  assert.ok(escaped.body.includes('<\\$100K'), escaped.body);
  assert.ok(escaped.body.includes('（\\$46M）高于新建工厂（\\$36M）'), escaped.body);
  assert.ok(escaped.body.includes('可能出现的 \\$30M 损失'), escaped.body);

  // 同一行既有公式又有正文金额：公式里的 `\$` 变 `\usd{}`，括号里的金额变 `\$`。
  const mixed = [
    '- $PV = 50\\% \\times \\$1,000 = \\$500$（按计划到此时应完成 $500 的工作）',
    '- $AC = \\$550$（花了 $550 完成 $400 的工作）',
  ].join('\n');
  const rewritten = convertInlineMathCurrency(mixed);
  assert.ok(
    rewritten.body.includes('$PV = 50\\% \\times \\usd{}1,000 = \\usd{}500$（按计划到此时应完成 \\$500 的工作）'),
    rewritten.body,
  );
  assert.ok(rewritten.body.includes('$AC = \\usd{}550$（花了 \\$550 完成 \\$400 的工作）'), rewritten.body);
  assert.equal(rewritten.mathRewrites, 3);
});

test('表格行内数学的裸竖线改成 \\lvert/\\rvert', () => {
  const fixed = fixTableMathPipes('| 公式 | 说明 |\n| --- | --- |\n| $a|b$ | 竖线 |\n');
  assert.match(fixed.body, /\\(?:lvert|rvert|vert)/u);
  assert.equal(fixed.count, 1);
});

test('U+00A0 的 $$ 围栏成对修复，落单报错', () => {
  const repaired = repairMathFences('前置\n\n$$\u00A0\na+b\n\u00A0$$\n\n后置\n');
  assert.equal(repaired.count, 1);
  assert.ok(!repaired.body.includes('\u00A0$$'));
  assert.ok(!repaired.body.includes('$$\u00A0'));
  assert.match(repaired.body, /^$$\n/mu);
  assert.throws(() => repairMathFences('$$\u00A0\na+b\n'), /\$\$/u);
});

test('HTML <img> 改写成 markdown 图片并替换 src', () => {
  const rewritten = rewriteHtmlImages('<img src="./a.PNG" alt="示意图" width="320">', () => './attachments/x/a.jpg');
  assert.equal(rewritten.count, 1);
  assert.match(rewritten.body, /!\[示意图\]\(\.\/attachments\/x\/a\.jpg\)/u);
  assert.ok(rewritten.warnings.length >= 1);
});

test('首个主 H1 被移除，mindmap 围栏里的 # 行不受影响', () => {
  const body = '# 主标题\n\n正文。\n\n```mindmap\n# 根节点\n## 子节点\n```\n';
  const removed = removeFirstH1(body);
  assert.equal(removed.heading, '主标题');
  assert.ok(!removed.body.includes('# 主标题'));
  assert.ok(removed.body.includes('# 根节点'));
});

test('课程 README 的 H1 拆成 title / subtitle / courseCode', () => {
  const split = splitCourseHeading(
    '# 通信原理与系统 CPS<br><span class="h2-in-h1">Communication Principles and Systems</span>\n\n正文。\n',
  );
  assert.equal(split.title, '通信原理与系统');
  assert.equal(split.titleEn, undefined);
  assert.equal(split.subtitle, 'Communication Principles and Systems');
  assert.equal(split.courseCode, 'CPS');
  assert.ok(!split.body.includes('<span'));
});

test('课程 README 的三行 H1 同时保留中英文课名和课程编号', () => {
  const split = splitCourseHeading(
    '# 高阶数字通信<br>Advanced Digital Communication<br /><span class="h2-in-h1">UESTC4028 / UESTCHN4001</span>\n\n正文。\n',
  );
  assert.equal(split.title, '高阶数字通信');
  assert.equal(split.titleEn, 'Advanced Digital Communication');
  assert.equal(split.subtitle, 'UESTC4028 / UESTCHN4001');
  assert.equal(split.body, '正文。\n');
  assert.equal(splitCourseHeading('# 信息论基础<br/>Information Theory').titleEn, 'Information Theory');
});

test('目录注释被提取成 tocExclude 并从正文删除', () => {
  const extracted = extractTocMarkers('## 第一节\n<!-- omit from toc -->\n\n正文。\n');
  assert.deepEqual(extracted.tocExclude, ['第一节']);
  assert.ok(!extracted.body.includes('omit from toc'));
});

test('行内 omit 标记：删注释、清尾随空格，heading id 按出现顺序去重', () => {
  const extracted = extractTocMarkers([
    '### Ex 2-2-1 梯度 Gradient <!-- omit from toc -->',
    '',
    '### 梯度 Gradient',
    '',
    '```md',
    '### 代码里的假标题 <!-- omit from toc -->',
    '```',
    '',
    '## `inline-code` 与 **强调** <!-- omit from toc -->',
    '',
    '## 同名标题 <!-- omit from toc -->',
    '',
    '## 同名标题',
    '',
    '## 同名标题 <!-- omit from toc -->',
  ].join('\n'));

  assert.deepEqual(extracted.tocExclude, [
    'ex-2-2-1-梯度-gradient',
    'inline-code-与-强调',
    '同名标题',
    '同名标题-2',
  ]);
  // 围栏里的标记永不改动，围栏之外一个都不剩。
  assert.deepEqual(
    extracted.body.split('\n').filter((line) => line.includes('omit from toc')),
    ['### 代码里的假标题 <!-- omit from toc -->'],
  );
  assert.ok(!/[ \t]+\n/u.test(extracted.body), '标题行尾不能留空格');
});

test('HTML 注释在代码之外被移除，跨行与独占行都清理干净', () => {
  const removed = removeHtmlComments([
    '# 标题',
    '',
    '<!-- 尝试在Markdown里直接插个哔哩哔哩链接（） -->',
    '',
    '正文 <!-- <iframe src="x"></iframe> --> 之后。',
    '',
    '<!--',
    '多行注释',
    '-->',
    '',
    '```html',
    '<!-- <SongCard song="x" /> -->',
    '```',
    '',
    '行内代码 `<!-- keep -->` 保留。',
    '',
    '收尾。',
  ].join('\n'));

  assert.equal(removed.count, 3);
  assert.ok(!removed.body.includes('哔哩哔哩'));
  assert.ok(!removed.body.includes('<iframe'));
  assert.ok(!removed.body.includes('多行注释'));
  assert.ok(removed.body.includes('<!-- <SongCard song="x" /> -->'));
  assert.ok(removed.body.includes('`<!-- keep -->`'));
  assert.ok(!/\n{3,}/u.test(removed.body));
});

test('清洗编排先展开 changelog include 再删注释', () => {
  const cleaned = cleanMarkdown({
    body: '# 更新日志\n\n<!--@include: ../CHANGELOG.md-->\n\n尾注 <!-- 站点注释 -->\n',
    isChangelog: true,
    rootChangelog: '## 2025-01\n\n- 初始版本。\n',
    topRecord: '## 2026 年 12 月\n\n- 迁站记录。\n',
  });
  assert.equal(cleaned.counts.includes, 1);
  assert.equal(cleaned.counts.htmlComments, 1);
  assert.ok(cleaned.body.includes('## 2026 年 12 月'));
  assert.ok(cleaned.body.includes('## 2025-01'));
  assert.ok(!cleaned.body.includes('@include'));
  assert.ok(!cleaned.body.includes('站点注释'));
});

test('行内 omit 的 tocExclude 与 collectHeadingIds 的 id 同源', () => {
  const plain = ['## 甲 乙', '## `code` 与 **强调**', '## 甲 乙'].join('\n\n');
  const marked = ['## 甲 乙 <!-- omit from toc -->', '## `code` 与 **强调** <!-- omit from toc -->', '## 甲 乙 <!-- omit from toc -->'].join('\n\n');
  assert.deepEqual(
    extractTocMarkers(marked).tocExclude,
    collectHeadingIds(plain).map((heading) => heading.id),
  );
});

test('changelog 展开 include 时保留顶部 2026-12 记录', () => {
  const expanded = expandChangelogInclude(
    '# 更新日志\n\n<!--@include: ../CHANGELOG.md-->\n',
    '# 变更\n\n## 2025-01\n\n- 初始。\n',
    { topRecord: '## 2026-12\n\n- 新站记录。' },
  );
  assert.equal(expanded.count, 1);
  assert.ok(expanded.body.includes('初始'));
  assert.ok(expanded.body.indexOf('2026-12') < expanded.body.indexOf('2025-01'));
});

test('frontmatter 序列化固定键序、单引号转义', () => {
  const text = serializeFrontmatter({
    title: "金曲 'One'",
    description: '合集',
    section: 'misc',
    category: '杂项',
    order: 1,
    courseId: 'golden-songs',
    math: true,
    tocExclude: ['甲', '乙'],
  });
  assert.match(text, /^---\n/u);
  assert.match(text, /^title: '金曲 ''One'''$/mu);
  assert.match(text, /^math: true$/mu);
  assert.match(text, /^tocExclude: \['甲', '乙'\]$/mu);
  assert.match(text, /\n---\n$/u);
});

test('清洗编排汇总各项计数并给出摘要', () => {
  const cleaned = cleanMarkdown({
    body: ':::definition 定义\n公式 $a+b$。\n:::\n',
  });
  assert.equal(cleaned.counts.directives, 1);
  assert.equal(cleaned.math, true);
  assert.ok(deriveDescription('## 标题\n\n第一段 **正文**。\n', '兜底').startsWith('第一段'));
});

/* -------------------------------------------------------------------------------------------------
 * 标题、锚点与重定向
 * ---------------------------------------------------------------------------------------------- */

test('标题 ID 与 Astro 同源：重复标题带 -1 后缀', () => {
  const headings = collectHeadingIds('## 甲\n\n## 甲\n\n## 乙\n');
  assert.deepEqual(headings.map((heading) => heading.id), ['甲', '甲-1', '乙']);
});

test('MDX 解析失败不抛错：safe 版带出原因与行列号，严格版仍抛错', () => {
  const broken = '## 甲\n\n<!-- 残留注释 -->\n';
  const safe = collectHeadingIdsSafe(broken, { mdx: true });
  assert.deepEqual(safe.headings, []);
  assert.ok(safe.failure);
  assert.match(safe.failure?.reason ?? '', /Unexpected character|character/iu);
  assert.equal(safe.failure?.line, 3);
  assert.throws(() => collectHeadingIds(broken, { mdx: true }), /解析标题失败/u);
  assert.deepEqual(collectHeadingIdsSafe('## 甲\n', { mdx: true }).headings.map((h) => h.id), ['甲']);
});

test('无扩展名相对链接补成目标扩展名，资源引用保持原样', () => {
  const current = makeDoc('others/songs/README.md', 'misc/golden-songs', 'index', {
    courseId: 'golden-songs',
    isLanding: true,
  });
  const target = makeDoc('others/songs/hitchcock.md', 'misc/golden-songs', 'hitchcock', {
    courseId: 'golden-songs',
  });
  const result = rewriteDocLinks({
    body: '- [Hitchcock](./hitchcock)\n- [锚点](./hitchcock#开头)\n- [图片](./cover.PNG)\n',
    currentDoc: current,
    currentTargetPath: 'misc/golden-songs/index.md',
    docsBySourcePath: new Map([[target.sourcePath, target]]),
    targetPathOf: (doc) => `${doc.targetBase}.md`,
    headingsByTarget: new Map(),
  });
  assert.deepEqual(result.problems, []);
  assert.equal(result.links, 2);
  assert.ok(result.body.includes('(./hitchcock.md)'));
  assert.ok(result.body.includes('(./hitchcock.md#开头)'));
  assert.ok(result.body.includes('(./cover.PNG)'));
});

test('锚点解析：原 ID、数字前导下划线、链接文字、显式映射', () => {
  const headings = [
    { depth: 2, text: '第一节 概述', id: '_2024' },
    { depth: 2, text: '分支链接 分支交换', id: 'bl--bx-分支链接分支交换' },
  ];
  assert.equal(resolveAnchor(headings, '_2024'), '_2024');
  assert.equal(resolveAnchor(headings, '2024'), '_2024');
  assert.equal(resolveAnchor(headings, 'missing', '第一节 概述'), '_2024');
  assert.equal(resolveAnchor(headings, 'bl-bx-分支链接-分支交换'), 'bl--bx-分支链接分支交换');
  assert.equal(resolveAnchor(headings, 'missing'), null);
});

test('相对链接与旧路由重定向表', () => {
  assert.equal(relativeDocLink('year3/cps/lecture-1.md', 'year3/it/lecture-1.md'), '../it/lecture-1.md');
  const docs = [
    makeDoc('Y3S1/CPS_N/Lecture 1.md', 'year3/cps', 'lecture-1', { courseId: 'cps' }),
    makeDoc('Y3S1/CPS_N/README.md', 'year3/cps', 'index', { courseId: 'cps', isLanding: true }),
  ];
  const redirects = buildRedirects(docs, (doc) => `${doc.targetBase}.md`);
  assert.deepEqual(redirects, [
    { from: '/Y3S1/CPS_N', to: '/docs/year3/cps' },
    { from: '/Y3S1/CPS_N/Lecture 1', to: '/docs/year3/cps/lecture-1' },
  ]);
});

test('跨文档链接与页内锚点被改写，未命中写问题', () => {
  const current = makeDoc('Y3S1/IT/Lecture 1.md', 'year3/it', 'lecture-1', { courseId: 'it' });
  const target = makeDoc('Y3S2/DSP/Lecture 1.md', 'year3/dsp', 'lecture-1', { courseId: 'dsp' });
  const body = '[去 DSP](../../Y3S2/DSP/Lecture%201.md#第一节)\n\n[页内](#第一节)\n';
  const result = rewriteDocLinks({
    body,
    currentDoc: current,
    currentTargetPath: 'year3/it/lecture-1.md',
    docsBySourcePath: new Map([[target.sourcePath, target]]),
    targetPathOf: (doc) => `${doc.targetBase}.md`,
    headingsByTarget: new Map([
      ['year3/it/lecture-1.md', [{ depth: 2, text: '第一节 概述', id: '第一节' }]],
      ['year3/dsp/lecture-1.md', [{ depth: 2, text: '第一节 概述', id: '第一节' }]],
    ]),
  });
  assert.deepEqual(result.problems, []);
  assert.equal(result.links, 1);
  assert.equal(result.anchors, 1);
  assert.ok(result.body.includes('../dsp/lecture-1.md#第一节'));
  assert.ok(result.body.includes('(#第一节)'));
});

/* -------------------------------------------------------------------------------------------------
 * 时间线
 * ---------------------------------------------------------------------------------------------- */

/** 取生成代码里一个 `groupOverrides` 条目的文本，便于逐字段断言。 */
function timelineBlock(code: string, key: string): string {
  const start = code.indexOf(`'${key}': {`);
  assert.notEqual(start, -1, `生成的时间线里没有 ${key}`);
  const end = code.indexOf('\n    },', start);
  return code.slice(start, end === -1 ? code.length : end);
}

/** 真实 `docs/timeline.md`：只有 YAML frontmatter。 */
const TIMELINE_PAGE = [
  '---',
  'layout: TimelinePage',
  'title: 时间线',
  'timeline:',
  "  kicker: 'AYASKT WORKSPACE · TIMELINE'",
  "  ariaLabel: '学习笔记时间线'",
  '  dateAccents:',
  "    '2026.12': green",
  "    '2026.11': amber",
  '  entries:',
  "    - key: 'ADC::2026.12'",
  "      course: '高阶数字通信 ADC'",
  "      title: 'Lecture 11 - 15'",
  "      description: '呼唤春日的暴风雨 我大哭不止'",
  "      cover: 'Y4S1/ADC/Lecture 14.attachments/spring-storm-cover.jpg'",
  "      imageAlt: '高阶数字通信 ADC 2026年12月笔记封面'",
  '      imagePosition: center',
  '      accent: green',
  "    - key: 'IT::2026.11'",
  "      course: '信息论基础 IT'",
  "      description: ''",
  "      cover: ''",
  "      imageAlt: ''",
  '      imagePosition: center',
  '      accent: cyan',
  '---',
].join('\n');

/** 真实 `timeline-entries.json` 的两条记录（第三条 MC 只在后面的用例里加）。 */
const TIMELINE_JSON = [
  {
    id: 'adc-2026-12-c7e20e1c',
    period: '2026.12',
    course: '高阶数字通信 ADC',
    title: 'Lecture 11 - 15',
    description: '...',
    image: '/timeline-covers/spring-storm-cover-3001ecb8d3-faded.webp',
    hasCover: true,
    imageAlt: '高阶数字通信 ADC 2026年12月笔记封面',
    imagePosition: 'center',
    accent: 'green',
    dateAccent: 'green',
    updatedAt: '2026-12-11T06:23:53.000Z',
    notes: [
      {
        title: '11 Demodulation and Detection',
        href: '/Y4S1/ADC/Lecture%2011.html',
        updatedAt: '2026-12-10T10:34:31.000Z',
        locked: true,
      },
    ],
  },
  {
    id: 'it-2026-11-2f0b',
    period: '2026.11',
    course: '信息论基础 IT',
    title: 'Lecture 1 - 6',
    description: '',
    image: '',
    hasCover: false,
    imageAlt: '',
    imagePosition: 'center',
    accent: 'cyan',
    dateAccent: 'cyan',
    updatedAt: '2026-11-11T06:23:53.000Z',
    notes: [
      { href: '/Y3S1/IT/Lecture%201.html', updatedAt: '2026-10-02T08:00:00.000Z', locked: false },
    ],
  },
];

/** 第 23 条：`timeline.md` 里没有手写条目，封面与课程名走固定后备。 */
const TIMELINE_MC_ENTRY = {
  id: 'mc-2026-12-83a9ceb0',
  period: '2026.12',
  course: 'MC',
  title: 'Lecture 1',
  description: '',
  image: '/timeline-covers/wireless-transceiver.webp',
  hasCover: true,
  imageAlt: '',
  imagePosition: 'center',
  accent: 'green',
  dateAccent: 'green',
  updatedAt: '2026-12-09T03:00:00.000Z',
  notes: [{ href: '/Y4S1/MC/Lecture%201.html', updatedAt: '2026-12-08T03:00:00.000Z' }],
};

test('时间线页解析：YAML frontmatter 的 kicker、dateAccents 与手写条目', () => {
  const meta = parseTimelineMeta(TIMELINE_PAGE);
  assert.equal(meta.kicker, 'AYASKT WORKSPACE · TIMELINE');
  assert.deepEqual(meta.dateAccents, { '2026-12': 'green', '2026-11': 'amber' });
  assert.equal(meta.entries.length, 2);
  // 条目 key 的周期部分在解析时就规范成 `YYYY-MM`，与 groupOverrides 的口径一致。
  assert.equal(meta.entries[0]?.key, 'ADC::2026-12');
  assert.equal(meta.entries[0]?.title, 'Lecture 11 - 15');
  assert.equal(meta.entries[0]?.imagePosition, 'center');
  assert.equal(meta.entries[1]?.cover, undefined);
  assert.deepEqual(parseTimelineMeta(''), { dateAccents: {}, entries: [] });
});

test('时间线 JSON 解析：真实 period 写法、notes 对象、封面开关', () => {
  const entries = parseTimelineEntries(TIMELINE_JSON);
  assert.deepEqual(entries.map((entry) => entry.period), ['2026-12', '2026-11']);
  assert.equal(entries[0]?.id, 'adc-2026-12-c7e20e1c');
  assert.equal(entries[0]?.hasCover, true);
  assert.equal(entries[0]?.notes[0]?.href, '/Y4S1/ADC/Lecture%2011.html');
  assert.equal(entries[0]?.notes[0]?.locked, true);
  assert.equal(entries[1]?.hasCover, false);
  assert.throws(() => parseTimelineEntries([{ course: 'mc', period: 'nope' }]), /period|日期/u);
});

test('时间线封面：手写 cover 优先，MC 用固定后备封面', () => {
  const meta = parseTimelineMeta(TIMELINE_PAGE);
  const entries = parseTimelineEntries([...TIMELINE_JSON, TIMELINE_MC_ENTRY]);
  const planned = planTimelineCovers(entries, meta);
  assert.deepEqual(planned.warnings, []);

  const adc = planned.requests.find((request) => request.courseId === 'adc');
  assert.equal(adc?.cover, 'Y4S1/ADC/Lecture 14.attachments/spring-storm-cover.jpg');
  assert.equal(adc?.imageAlt, '高阶数字通信 ADC 2026年12月笔记封面');

  const mc = planned.requests.find((request) => request.courseId === 'mc');
  assert.equal(mc?.cover, 'Y4S1/MC/Lecture 1.attachments/wireless-transceiver.png');
  assert.equal(mc?.course, '移动通信 MC');
  assert.equal(mc?.imageAlt, '移动通信 MC 2026年12月笔记封面');

  // hasCover 为 false 的条目不会产出封面请求。
  assert.ok(!planned.requests.some((request) => request.courseId === 'it'));
});

test('时间线代码生成：静态封面 import、cover: null、order、noteIds 与 dateOverrides', () => {
  const meta = parseTimelineMeta(TIMELINE_PAGE);
  const entries = parseTimelineEntries([...TIMELINE_JSON, TIMELINE_MC_ENTRY]);
  const docs = [
    makeDoc('Y4S1/ADC/Lecture 11.md', 'year4/adc', 'lecture-11', { courseId: 'adc' }),
    makeDoc('Y3S1/IT/Lecture 1.md', 'year3/it', 'lecture-1', { courseId: 'it' }),
    makeDoc('Y4S1/MC/Lecture 1.md', 'year4/mc', 'lecture-1', { courseId: 'mc' }),
  ];
  const built = buildTimelineConfig({
    meta,
    entries,
    docs,
    docIds: new Map([
      ['Y4S1/ADC/Lecture 11.md', 'year4/adc/lecture-11.mdx'],
      ['Y3S1/IT/Lecture 1.md', 'year3/it/lecture-1.md'],
      ['Y4S1/MC/Lecture 1.md', 'year4/mc/lecture-1.md'],
    ]),
    updatedAtBySource: new Map([
      ['Y4S1/ADC/Lecture 11.md', '2026-12-10T10:34:31.000Z'],
      ['Y3S1/IT/Lecture 1.md', '2026-10-02T08:00:00.000Z'],
      ['Y4S1/MC/Lecture 1.md', '2026-12-08T03:00:00.000Z'],
    ]),
    coverImports: [
      {
        binding: 'timelineCover1',
        importPath: '../content/docs/year4/adc/attachments/index/spring-storm-cover.jpg',
        raw: 'Y4S1/ADC/Lecture 14.attachments/spring-storm-cover.jpg',
      },
    ],
  });

  assert.equal(built.stats.groups, 3);
  assert.equal(built.stats.notes, 3);
  assert.equal(built.stats.covers, 1);
  assert.equal(built.stats.dateOverrides, 1);

  assert.match(
    built.code,
    /^import timelineCover1 from '\.\.\/content\/docs\/year4\/adc\/attachments\/index\/spring-storm-cover\.jpg';$/mu,
  );
  assert.match(built.code, /title: '学习时间线'/u);
  assert.match(built.code, /kicker: 'AYASKT WORKSPACE · TIMELINE'/u);
  assert.match(built.code, /sections: \['year4', 'year3', 'early'\]/u);
  assert.match(built.code, /excludedCourseIds: \['ms'\]/u);
  assert.match(built.code, /noteOrder: 'course-order'/u);
  assert.match(built.code, /'2026-12': 'green'/u);

  const adc = timelineBlock(built.code, 'adc::2026-12');
  assert.match(adc, /course: '高阶数字通信 ADC'/u);
  assert.match(adc, /title: 'Lecture 11 - 15'/u);
  assert.match(adc, /description: '呼唤春日的暴风雨 我大哭不止'/u);
  assert.match(adc, /cover: timelineCover1/u);
  assert.match(adc, /imageAlt: '高阶数字通信 ADC 2026年12月笔记封面'/u);
  assert.match(adc, /order: 1/u);
  assert.match(adc, /'year4\/adc\/lecture-11\.mdx'/u);

  // 同月第二张卡片保持旧站顺序；MC 的封面没有静态 import 时显式取消，绝不回退。
  const mc = timelineBlock(built.code, 'mc::2026-12');
  assert.match(mc, /order: 2/u);
  assert.match(mc, /course: '移动通信 MC'/u);
  assert.match(mc, /cover: null/u);

  const it = timelineBlock(built.code, 'it::2026-11');
  assert.match(it, /cover: null/u);
  assert.match(it, /'year3\/it\/lecture-1\.md'/u);

  // 文档自身更新时间落在 2026-10，却被归到 2026-11：补一条 dateOverride 保住节点归属。
  assert.match(built.code, /'year3\/it\/lecture-1\.md': '2026-10-02T08:00:00\.000Z'/u);
});

/* -------------------------------------------------------------------------------------------------
 * 校验器
 * ---------------------------------------------------------------------------------------------- */

/** 一篇可发布的渲染结果。 */
function renderedFixture(overrides: Partial<RenderedDoc> = {}): RenderedDoc {
  return {
    doc: makeDoc('Y4S1/MC/Lecture 1.md', 'year4/mc', 'lecture-1'),
    format: 'md',
    frontmatter: {
      title: '第一讲',
      description: '信号',
      section: 'year4',
      category: '移动通信 MC',
      order: 1,
      courseId: 'mc',
    },
    body: '## 第一节\n\n正文 $a+b$。\n',
    imports: [],
    assets: [],
    ...overrides,
  };
}

test('校验器：合法文档通过，公式错误与残留标记报错', async () => {
  const good = await validateMigration({ docs: [renderedFixture()] });
  assert.equal(good.ok, true, good.issues.map((issue) => issue.message).join('\n'));

  const broken = renderedFixture({
    body: '## 第一节\n\n$x^$ 与 :::definition\n\n<!--@include: ../CHANGELOG.md-->\n',
  });
  const bad = await validateMigration({ docs: [broken] });
  assert.equal(bad.ok, false);
  assert.ok(bad.issues.some((issue) => issue.level === 'error'));
  assert.match(serializeReport(bad), /"ok": false/u);
});

test('校验器：.md 里出现 JSX 与缺失图片都报错', async () => {
  const report = await validateMigration({
    docs: [renderedFixture({ body: '## 甲\n\n<SongCard song="x" />\n\n![图](./attachments/lecture-1/missing.png)\n' })],
    knownAssets: [],
  });
  assert.equal(report.ok, false);
  assert.ok(report.issues.filter((issue) => issue.level === 'error').length >= 2);
});

test('校验器：parseErrors 与解析失败的正文都进报告，其余文档继续校验', async () => {
  const broken = renderedFixture({
    doc: makeDoc('Y4S1/CC/Lecture 1.md', 'year4/cc', 'lecture-1', { courseId: 'cc' }),
    format: 'mdx',
    body: '## 甲\n\n<!-- 残留注释 -->\n',
  });
  const report = await validateMigration({
    docs: [renderedFixture(), broken],
    parseErrors: [{
      docId: 'year4/cc/lecture-1.mdx',
      sourcePath: 'Y4S1/CC/Lecture 1.md',
      line: 3,
      column: 1,
      reason: "Unexpected character '!'",
    }],
  });
  assert.equal(report.ok, false);
  assert.equal(report.stats.docs, 2);
  assert.ok(report.parseErrors.some((failure) => failure.docId === 'year4/cc/lecture-1.mdx'));
  const serialized = serializeReport(report);
  assert.match(serialized, /"parseErrors"/u);
  assert.match(serialized, /Unexpected character/u);
  assert.equal(serializeReport(report), serialized);
});

/* -------------------------------------------------------------------------------------------------
 * 端到端
 * ---------------------------------------------------------------------------------------------- */

const CONFIG_SOURCE = [
  'export default defineConfig({',
  '  themeConfig: {',
  '    sidebar: [',
  "      { text: '第四学年', items: [",
  "        { text: 'MC', items: [{ text: '课程首页', link: '/Y4S1/MC/' }, { text: 'Lecture 1', link: '/Y4S1/MC/Lecture 1' }] },",
  "        { text: 'ADC', items: [{ text: '第一讲', link: '/Y4S1/ADC/Lecture 1' }] },",
  '      ] },',
  "      { text: '第三学年秋', items: [",
  "        { text: 'CPS', items: [{ text: '第一讲', link: '/Y3S1/CPS_N/Lecture 1' }] },",
  "        { text: 'IT', items: [{ text: '第一讲', link: '/Y3S1/IT/Lecture 1' }] },",
  "        { text: 'AIML', items: [{ text: '第一讲', link: '/Y3S1/AIML/Lecture 1' }] },",
  '      ] },',
  "      { text: '早期', items: [",
  "        { text: 'MS Review Notes', items: [{ text: 'B4P1', link: '/early/EP/MS_Review_Notes/B4P1' }] },",
  "        { text: 'EP', items: [{ text: '第三讲', link: '/early/EP/Lecture3' }] },",
  '      ] },',
  '    ],',
  '  },',
  '});',
].join('\n');

/** 端到端夹具的源树。 */
function fixtureSource(): Record<string, string | Uint8Array> {
  const files: Record<string, string | Uint8Array> = {
    'docs/.vitepress/config.mts': CONFIG_SOURCE,
    // 封面路径相对 `docs/`：脚本以 `<repo>/docs` 作为源根。
    'course-covers.json': JSON.stringify({ mc: 'assets/mc.jpg', 'Y4S1/MC/Lecture 1': 'assets/lecture.jpg' }),
    'docs/assets/mc.jpg': JPEG_BYTES,
    'docs/assets/lecture.jpg': JPEG_BYTES,
    'CHANGELOG.md': '# 更新日志\n\n## 2025-01\n\n- 初始版本。\n',
    'docs/changelog.md': '# 更新日志\n\n<!--@include: ../CHANGELOG.md-->\n',
    'Y4S1/MC/README.md': [
      '---',
      'title: 移动通信 MC',
      'description: 移动通信课程首页',
      '---',
      '# 移动通信 MC<br><span class="h2-in-h1">Mobile Communications</span>',
      '',
      '课程说明。',
      '',
      '<CourseIndex :groups="[{ title: \'讲义\', items: [{ id: \'/Y4S1/MC/Lecture 1\', title: \'无线通信系统导论\' }] }]" />',
    ].join('\n'),
    'Y4S1/MC/Lecture 1.md': [
      '---',
      'title: 第一讲 信号',
      'description: 信号与系统',
      '---',
      '# 第一讲 信号',
      '',
      '## 第一节 概述',
      '',
      '### Ex 2-2-1 梯度 Gradient <!-- omit from toc -->',
      '',
      '<!-- 旧站留下的站点注记 -->',
      '',
      '正文与行内公式 $a+b$。',
      '',
      '| 公式 | 说明 |',
      '| --- | --- |',
      '| $a|b$ | 竖线 |',
      '',
      ':::definition 定义',
      '设 $x$ 为信号。',
      ':::',
      '',
      '![示意图](./images/diagram.PNG)',
      '',
      '<img src="./images/photo.PNG" alt="照片">',
      '',
      '<LyricCard song-id="42" album-cover="./images/cover.PNG" title-style="compact">',
      '副歌',
      '</LyricCard>',
      '',
      '[去 IT](../../Y3S1/IT/Lecture%201.md#第一节)',
    ].join('\n'),
    'Y4S1/MC/images/diagram.PNG': JPEG_BYTES,
    'Y4S1/MC/images/photo.PNG': JPEG_BYTES,
    'Y4S1/MC/images/cover.PNG': PNG_BYTES,
    'Y4S1/ADC/Lecture 1.md': '---\ntitle: 第一讲\nlastUpdated: 2024-03-04\n---\n\n# 第一讲\n\n正文 $x^2$。\n',
    'Y3S1/CPS_N/Lecture 1.md': [
      '# 第一讲',
      '',
      '## 第一节',
      '',
      '见 [旧版](../CPS/未命名思维导图.md)。',
    ].join('\n'),
    'Y3S1/CPS/未命名思维导图.md': '# 未命名思维导图\n\n```mindmap\n# 根节点\n## 子节点\n```\n',
    'Y3S1/CPS/Assests/Pasted.md': '   \n',
    'Y3S1/IT/Lecture 1.md': '# 第一讲\n\n## 第一节\n\n正文。\n',
    'Y3S1/AIML/Lecture 1.md': '# 第一讲\n\n正文。\n',
    'Y3S1/AIML/补充资料一.md': '---\ntitle: 补充资料一\n---\n\n# 补充资料一\n',
    'Y3S1/AIML/补充资料二.md': '---\ntitle: 补充资料二\n---\n\n# 补充资料二\n',
    'Y3S2/DSP/Lecture 1.md': '# 第一讲\n\n正文。\n',
    'Y3S2/CCD/Lecture 17.md': [
      '# 第十七讲',
      '',
      '<LyricCard lang="ja"V album-cover="./c.PNG" song-id="17" song="歌名">',
      '歌词',
      '</LyricCard>',
    ].join('\n'),
    'Y3S2/CCD/c.PNG': PNG_BYTES,
    'Y3S2/EPMF/Block 1/Lecture 1.md': '# 第一讲\n\n正文。\n',
    'Y3S2/EPMF/Block 3/Course Revisit.md': '# 回顾\n\n占位。\n',
    'Y3S2/EPMF/Block 3/Block 3 Additional Reading.md': '# 补充阅读\n\n占位。\n',
    'early/EP/MS_Review_Notes/B4P1.md': '---\ntitle: B4P1 概述\n---\n\n# B4P1 概述\n\n正文。\n',
    'early/EP/MS_Review_Notes/B4P2.md': '---\ntitle: B4P2 概述\n---\n\n# B4P2 概述\n\n正文。\n',
    'early/EP/MS_Review_Notes/B4P3.md': '---\ntitle: B4P3 概述\n---\n\n# B4P3 概述\n\n正文。\n',
    'early/EP/MS_Review_Notes/B4P4.md': '---\ntitle: B4P4 概述\n---\n\n# B4P4 概述\n\n正文。\n',
    'early/CAD/LICENSE': 'MIT License\n',
    'early/CAD/Lecture 1.md': [
      '# 第一讲',
      '',
      '<img src="./pic.PNG" alt="电路">',
    ].join('\n'),
    'early/CAD/pic.PNG': PNG_BYTES,
    'early/EP/Lecture3.md': [
      '# 第三讲',
      '',
      '## 分支链接',
      '',
      '[分支](#分支链接)',
    ].join('\n'),
    'others/songs/README.md': [
      '# 金曲<br><span class="h2-in-h1">Golden Songs</span>',
      '',
      '- [Hitchcock](./hitchcock)',
      '- [过火](./%E8%BF%87%E7%81%AB)',
    ].join('\n'),
    'others/songs/hitchcock.md': '# Hitchcock\n\n<SongCard song-id="1" song="Hitchcock" />\n',
    'others/songs/过火.md': '# 过火\n\n<SongCard song-id="2" song="过火" />\n',
    'others/songs/金曲1.md': [
      '---',
      'title: 金曲一',
      '---',
      '# 金曲一',
      '',
      '<SongCard song-id="7" song="金曲一" qq-url="https://y.qq.com/x" />',
    ].join('\n'),
    'docs/timeline.md': [
      '---',
      'layout: TimelinePage',
      'title: 时间线',
      'timeline:',
      "  kicker: 'AYASKT WORKSPACE · TIMELINE'",
      "  ariaLabel: '学习笔记时间线'",
      '  dateAccents:',
      "    '2024.05': green",
      "    '2024.04': cyan",
      '  entries:',
      "    - key: 'MC::2024.05'",
      "      course: '移动通信 MC'",
      "      title: 'Lecture 1 - 5'",
      "      description: '从信号开始。'",
      "      cover: 'Y4S1/MC/images/cover.PNG'",
      "      imageAlt: '移动通信 MC 2024年5月笔记封面'",
      '      imagePosition: center',
      '      accent: green',
      "    - key: 'IT::2024.04'",
      "      course: '信息论基础 IT'",
      "      title: 'Lecture 1'",
      "      description: ''",
      "      cover: ''",
      "      imageAlt: ''",
      '      imagePosition: center',
      '      accent: cyan',
      '---',
    ].join('\n'),
    'docs/.vitepress/theme/generated/timeline-entries.json': JSON.stringify([
      {
        id: 'mc-2024-05-aaaa',
        period: '2024.05',
        course: '移动通信 MC',
        title: 'Lecture 1 - 5',
        description: '从信号开始。',
        image: '/timeline-covers/mc.webp',
        hasCover: true,
        imageAlt: '移动通信 MC 2024年5月笔记封面',
        imagePosition: 'center',
        accent: 'green',
        dateAccent: 'green',
        updatedAt: '2024-05-11T06:23:53.000Z',
        notes: [
          {
            title: '第一讲 信号',
            href: '/Y4S1/MC/Lecture%201.html',
            updatedAt: '2024-05-10T10:34:31.000Z',
            locked: true,
          },
        ],
      },
      {
        id: 'it-2024-04-bbbb',
        period: '2024.04',
        course: '信息论基础 IT',
        title: 'Lecture 1',
        description: '',
        image: '',
        hasCover: false,
        imageAlt: '',
        imagePosition: 'center',
        accent: 'cyan',
        dateAccent: 'cyan',
        updatedAt: '2024-04-11T06:23:53.000Z',
        notes: [
          { href: '/Y3S1/IT/Lecture%201.html', updatedAt: '2024-03-10T10:34:31.000Z' },
        ],
      },
    ]),
    'docs/.vitepress/theme/generated/course-previews.json': JSON.stringify({
      'Y3S1/IT/Lecture 1.md': { preview: '信息论的预览摘要：熵、信道与编码。' },
    }),
  };
  // 真实源仓库的讲义都在 `docs/` 下（源根是 `<repo>/docs`），夹具同样把课程目录搬进 docs。
  const scoped: Record<string, string | Uint8Array> = {};
  for (const [relative, content] of Object.entries(files)) {
    const livesAtRepoRoot = relative === 'CHANGELOG.md'
      || relative === 'course-covers.json'
      || relative.startsWith('docs/');
    scoped[livesAtRepoRoot ? relative : `docs/${relative}`] = content;
  }
  return scoped;
}

test('端到端：dry-run → write → check 全链路幂等，示范页不被改写', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'migration-e2e-'));
  const sourceRoot = path.join(root, 'gp-blogs');
  const targetRoot = path.join(root, 'astro-blog');
  const docsRoot = path.join(targetRoot, 'src/content/docs');
  const demoBody = '---\ntitle: 示范页\ndescription: 不可改动\n---\n# 示范页\n\n迁移脚本绝不能改写这一篇。\n';
  try {
    writeTree(sourceRoot, fixtureSource());
    writeTree(targetRoot, {
      'src/content/docs/notes/demo.md': demoBody,
      'src/content/docs/misc/golden-songs.md': [
        '---',
        'title: 金曲',
        'description: 金曲合集',
        '---',
        '# 金曲',
        '',
        '旧站遗留的音乐合集占位。',
        '',
        '<SongCard song-id="1" song="旧歌" />',
      ].join('\n'),
      // 首轮之前已存在的新站顶部迁站记录，迁移时必须保留在最前面。
      'src/content/docs/misc/changelog.md': [
        '---',
        'title: 更新日志',
        'description: 历史版本',
        'section: misc',
        'category: 杂项',
        'order: 2',
        'courseId: changelog',
        '---',
        '',
        '## V8.0 Alpha 2 - 2026-12-17',
        '',
        '全站重构。',
        '',
        '## 2026 年 12 月',
        '',
        '- 迁站记录。',
      ].join('\n'),
      // 早期版本误产出的 `.mdx`：迁移要把它清掉，只留 `.md`。
      'src/content/docs/misc/changelog.mdx': '---\ntitle: 更新日志\n---\n\n旧产物。\n',
    });

    const dry = await runMigration({
      sourceRoot,
      targetRoot,
      mode: 'dry-run',
      now: new Date('2026-01-01T00:00:00Z'),
    });
    assert.equal(dry.ok, true, dry.issues.join('\n'));
    assert.ok(dry.stats.docs >= 20, `docs=${dry.stats.docs}`);
    assert.ok(dry.stats.mdx >= 2);
    assert.ok(dry.stats.assets >= 3);
    assert.equal(dry.stats.timelineGroups, 2);
    assert.equal(dry.stats.timelineNotes, 2);
    assert.ok(!existsSync(path.join(docsRoot, 'year4/mc/lecture-1.mdx')));

    const write = await runMigration({
      sourceRoot,
      targetRoot,
      mode: 'write',
      now: new Date('2026-01-01T00:00:00Z'),
    });
    assert.equal(write.ok, true, write.issues.join('\n'));

    const lecture = path.join(docsRoot, 'year4/mc/lecture-1.mdx');
    assert.ok(existsSync(lecture));
    const lectureText = readFileSync(lecture, 'utf8');
    assert.match(lectureText, /import __img1 from '\.\/attachments\/lecture-1\/cover\.png';/u);
    assert.match(lectureText, /albumCover=\{__img1\}/u);
    assert.match(lectureText, /\$a\\vert b\$/u);
    assert.ok(!lectureText.includes(':definition'));
    assert.ok(!lectureText.includes('# 第一讲 信号'));
    assert.ok(lectureText.includes('../../year3/it/lecture-1.md#第一节'));
    assert.match(lectureText, /cover: '\.\/attachments\/lecture-1\/lecture\.jpg'/u);
    // 没有 lastUpdated 时用 timeline-entries.json 的笔记时间兜底。
    assert.match(lectureText, /^updatedAt: '2024-05-10T10:34:31\.000Z'$/mu);
    // 行内 omit 标记与普通 HTML 注释都必须在 `.mdx` 产物里消失。
    assert.match(lectureText, /^tocExclude: \['ex-2-2-1-梯度-gradient'\]$/mu);
    assert.ok(!lectureText.includes('omit from toc'));
    assert.ok(!lectureText.includes('站点注记'));

    assert.ok(existsSync(path.join(docsRoot, 'year4/mc/attachments/lecture-1/photo.jpg')));
    assert.ok(existsSync(path.join(docsRoot, 'year4/mc/attachments/lecture-1/diagram.jpg')));
    const landing = readFileSync(path.join(docsRoot, 'year4/mc/index.mdx'), 'utf8');
    assert.match(landing, /cover: '\.\/attachments\/index\/mc\.jpg'/u);
    assert.match(landing, /subtitle: 'Mobile Communications'/u);
    assert.match(landing, /<CourseIndex groups=\{/u);
    assert.match(landing, /^docMeta: false$/mu);
    assert.match(landing, /^pdf: false$/mu);

    assert.ok(existsSync(path.join(docsRoot, 'year3/cps/legacy/mindmap.md')));
    assert.match(readFileSync(path.join(docsRoot, 'year3/cps/legacy/mindmap.md'), 'utf8'), /```mindmap/u);

    assert.ok(existsSync(path.join(docsRoot, 'early/ms/index.mdx')));
    const msLanding = readFileSync(path.join(docsRoot, 'early/ms/index.mdx'), 'utf8');
    assert.match(msLanding, /<CourseIndex/u);
    assert.match(msLanding, /^docMeta: false$/mu);
    assert.match(msLanding, /^pdf: false$/mu);
    assert.ok(existsSync(path.join(docsRoot, 'early/cad/LICENSE')));

    const adc = readFileSync(path.join(docsRoot, 'year4/adc/lecture-1.md'), 'utf8');
    assert.match(adc, /updatedAt: '2024-03-04'/u);
    assert.match(adc, /^math: true$/mu);
    const stub = readFileSync(path.join(docsRoot, 'year3/epmf/block-3/course-revisit.md'), 'utf8');
    assert.match(stub, /^stub: true$/mu);

    // 缺 frontmatter description 时用 course-previews.json 的摘要兜底。
    const it = readFileSync(path.join(docsRoot, 'year3/it/lecture-1.md'), 'utf8');
    assert.match(it, /^description: '信息论的预览摘要：熵、信道与编码。'$/mu);
    assert.match(it, /^updatedAt: '2024-03-10T10:34:31\.000Z'$/mu);

    assert.ok(existsSync(path.join(docsRoot, 'misc/golden-songs/index.md')));
    assert.ok(!existsSync(path.join(docsRoot, 'misc/golden-songs.md')));
    const goldenSongs = readFileSync(path.join(docsRoot, 'misc/golden-songs/index.md'), 'utf8');
    assert.match(goldenSongs, /^docMeta: false$/mu);
    assert.match(goldenSongs, /^subtitle: 'Golden Songs'$/mu);
    // 无扩展名相对链接补成目标扩展名，百分号编码的链接同样生效。
    assert.match(goldenSongs, /\(\.\/hitchcock\.mdx\)/u);
    assert.match(goldenSongs, /\(\.\/过火\.mdx\)/u);

    // 更新日志必须是 `.md`，并保留顶部迁站记录 + 根 CHANGELOG 的历史版本（单 H1）。
    const changelogText = readFileSync(path.join(docsRoot, 'misc/changelog.md'), 'utf8');
    assert.ok(!existsSync(path.join(docsRoot, 'misc/changelog.mdx')), '旧的 .mdx 产物必须被清理');
    assert.match(changelogText, /^tocMaxDepth: 2$/mu);
    assert.match(changelogText, /^math: false$/mu);
    assert.match(changelogText, /^order: 2$/mu);
    assert.match(changelogText, /^section: 'misc'$/mu);
    assert.match(changelogText, /^category: '杂项'$/mu);
    assert.match(changelogText, /## V8\.0 Alpha 2[\s\S]*全站重构。[\s\S]*## 2026 年 12 月[\s\S]*## 2025-01/);
    assert.ok(changelogText.includes('- 初始版本。'));
    const changelogBody = changelogText.replace(/^---\n[\s\S]*?\n---\n/u, '');
    assert.ok(!/^# /mu.test(changelogBody), '正文不应再有 H1');

    assert.equal(readFileSync(path.join(docsRoot, 'notes/demo.md'), 'utf8'), demoBody);
    const coursesText = readFileSync(path.join(targetRoot, 'src/data/courses.ts'), 'utf8');
    assert.match(coursesText, /id: 'mc'/u);
    assert.match(coursesText, /landingId: 'year4\/mc\/index\.mdx'/u);
    assert.match(coursesText, /id: 'year4\/mc\/lecture-1\.mdx', label: '1 无线通信系统导论'/u);
    assert.match(coursesText, /category: '移动通信 MC'/u);
    assert.match(coursesText, /landingId: 'early\/ms\/index\.mdx'/u);
    assert.match(coursesText, /landingId: 'misc\/changelog\.md'/u);
    assert.match(coursesText, /landingId: 'misc\/golden-songs\/index\.md'/u);

    const timelineText = readFileSync(path.join(targetRoot, 'src/data/timeline.ts'), 'utf8');
    assert.match(
      timelineText,
      /^import timelineCover1 from '\.\.\/content\/docs\/year4\/mc\/attachments\/index\/cover\.png';$/mu,
    );
    assert.match(timelineText, /'mc::2024-05'/u);
    assert.match(timelineText, /'it::2024-04'/u);
    assert.match(timelineText, /cover: null/u);
    assert.match(timelineText, /'year3\/it\/lecture-1\.md': '2024-03-10T10:34:31\.000Z'/u);
    assert.match(timelineText, /kicker: 'AYASKT WORKSPACE · TIMELINE'/u);
    // 封面资产真的落盘，import 才有意义。
    assert.ok(existsSync(path.join(docsRoot, 'year4/mc/attachments/index/cover.png')));

    const reportText = readFileSync(path.join(targetRoot, 'migration/report.json'), 'utf8');
    assert.match(reportText, /"parseErrors": \[\]/u);
    assert.match(reportText, /"covers": 1/u);
    assert.match(reportText, /"dateOverrides": 1/u);
    assert.ok(existsSync(path.join(targetRoot, 'migration/manifest.json')));
    assert.ok(existsSync(path.join(targetRoot, 'migration/redirects.json')));

    const second = await runMigration({
      sourceRoot,
      targetRoot,
      mode: 'write',
      now: new Date('2026-02-02T00:00:00Z'),
    });
    assert.equal(second.ok, true, second.issues.join('\n'));
    assert.deepEqual(
      second.plan.filter((entry) => entry.status !== 'unchanged'),
      [],
      '第二次写盘不应产生任何变更',
    );

    const check = await runMigration({ sourceRoot, targetRoot, mode: 'check' });
    assert.equal(check.ok, true, check.issues.join('\n'));
    assert.deepEqual(check.plan.filter((entry) => entry.status !== 'unchanged'), []);

    // check 能发现内容漂移，且不会顺手把文件改回去。
    const drifted = readFileSync(lecture, 'utf8');
    writeFileSync(lecture, `${drifted}\n<!-- drift -->\n`);
    const driftCheck = await runMigration({ sourceRoot, targetRoot, mode: 'check' });
    assert.equal(driftCheck.ok, false);
    assert.ok(driftCheck.issues.some((issue) => issue.includes('year4/mc/lecture-1.mdx')));
    writeFileSync(lecture, drifted);

    // LICENSE 这类二进制副本同样受 --check 保护。
    const license = path.join(docsRoot, 'early/cad/LICENSE');
    const licenseText = readFileSync(license, 'utf8');
    writeFileSync(license, 'drifted\n');
    const licenseCheck = await runMigration({ sourceRoot, targetRoot, mode: 'check' });
    assert.equal(licenseCheck.ok, false);
    assert.ok(licenseCheck.issues.some((issue) => issue.includes('early/cad/LICENSE')));
    writeFileSync(license, licenseText);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('git 提交时间：在仓库根用仓库相对路径查，取不到时用时间线值兜底', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'migration-git-'));
  const sourceRoot = path.join(root, 'gp-blogs');
  const targetRoot = path.join(root, 'astro-blog');
  const docsRoot = path.join(targetRoot, 'src/content/docs');
  const committerDate = '2023-07-01T00:00:00+08:00';
  const git = (args: readonly string[], env: NodeJS.ProcessEnv = {}): boolean => spawnSync(
    'git',
    [...args],
    { cwd: sourceRoot, encoding: 'utf8', env: { ...process.env, ...env } },
  ).status === 0;
  try {
    writeTree(sourceRoot, fixtureSource());
    if (!git(['init'])) return;
    // 只提交 IT 这一篇：其余文档没有 git 记录，正好验证 timeline 兜底。
    if (!git(['add', 'docs/Y3S1/IT/Lecture 1.md'])) return;
    if (!git([
      '-c', 'user.name=migration',
      '-c', 'user.email=migration@example.com',
      '-c', 'commit.gpgsign=false',
      'commit', '-m', 'fixture',
    ], { GIT_COMMITTER_DATE: committerDate, GIT_AUTHOR_DATE: committerDate })) return;

    const write = await runMigration({
      sourceRoot,
      targetRoot,
      mode: 'write',
      now: new Date('2026-01-01T00:00:00Z'),
    });
    assert.equal(write.ok, true, write.issues.join('\n'));
    const it = readFileSync(path.join(docsRoot, 'year3/it/lecture-1.md'), 'utf8');
    assert.match(it, /^updatedAt: '2023-07-01T00:00:00\+08:00'$/mu);
    const mc = readFileSync(path.join(docsRoot, 'year4/mc/lecture-1.mdx'), 'utf8');
    assert.match(mc, /^updatedAt: '2024-05-10T10:34:31\.000Z'$/mu);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('端到端：单篇 MDX 语法错误不中断整批，错误清单带文件路径与行列号', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'migration-parse-'));
  const sourceRoot = path.join(root, 'gp-blogs');
  const targetRoot = path.join(root, 'astro-blog');
  try {
    writeTree(sourceRoot, {
      ...fixtureSource(),
      // 组件让它成为 `.mdx`，再塞一个未闭合的 JSX 表达式：解析阶段必然失败。
      'docs/Y4S1/ADC/Lecture 2.md': '# 第二讲\n\n<LyricCard song="x" song-id="2" />\n\n{unclosed\n',
    });

    const result = await runMigration({ sourceRoot, targetRoot, mode: 'dry-run' });
    assert.equal(result.ok, false);
    assert.ok(
      result.issues.some((issue) => issue.startsWith('[parse] year4/adc/lecture-2.mdx')),
      result.issues.join('\n'),
    );
    assert.ok(
      result.issues.some((issue) => issue.includes('Y4S1/ADC/Lecture 2.md')),
      result.issues.join('\n'),
    );
    assert.match(result.issues.join('\n'), /第 \d+ 行/u);
    // 其余文档照常处理，统计里能看到完整篇数。
    assert.ok(result.stats.docs >= 21, `docs=${result.stats.docs}`);
    assert.ok(result.plan.some((entry) => entry.path.endsWith('year4/mc/lecture-1.mdx')));
    assert.ok(result.report.parseErrors.length >= 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

/* -------------------------------------------------------------------------------------------------
 * 首轮全量 dry-run 暴露的问题：每项一条回归测试
 * ---------------------------------------------------------------------------------------------- */

test('问题 1：CourseIndex 用 basePath + link 解析目标 id，封面按查表与 item.cover 回退', () => {
  const doc = makeDoc('Y4S1/MC/README.md', 'year4/mc', 'index', { isLanding: true });
  const body = [
    '<CourseIndex',
    '  course="MC"',
    '  basePath="Y4S1/MC"',
    '  :groups="[{',
    "    title: 'Lectures',",
    '    items: [',
    "      { code: 'Lecture 01', title: '无线通信系统导论', subtitle: 'Introduction to Wireless Communication Systems', link: 'Lecture 1.md' },",
    "      { code: 'Lecture 02', title: '第二部分', link: 'Part 1/CCD Lecture 1 Introduction.md', cover: 'Part 1/CCD Lecture 1 Introduction.attachments/1779783811122.PNG' },",
    "      { title: '查表封面', link: 'Lecture 3.md' },",
    '    ]',
    '  }]"',
    '/>',
  ].join('\n');
  const targets: Record<string, string> = {
    'Y4S1/MC/Lecture 1.md': 'year4/mc/lecture-1.mdx',
    'Y4S1/MC/Part 1/CCD Lecture 1 Introduction.md': 'year4/mc/part-1/ccd-lecture-1.mdx',
    'Y4S1/MC/Lecture 3.md': 'year4/mc/lecture-3.md',
  };
  const join = (reference: string, basePath?: string): string => (basePath === undefined
    ? reference
    : `${basePath}/${reference}`);
  const result = transformComponents({
    body,
    doc,
    resolveImage: () => null,
    resolveDoc: (reference, options) => targets[join(reference, options?.basePath)] ?? null,
    lookupCover: (reference, options) => (join(reference, options?.basePath).startsWith('Y4S1/MC/Lecture 3.md')
      ? '/source/Y4S1/MC/lecture-3.png'
      : null),
    resolveCover: (reference, options) => {
      const key = join(reference, options?.basePath);
      return key.startsWith('Y4S1/MC/Part 1/') ? `/source/${key}` : null;
    },
  });

  // 每一项都必须落到真实 docId 上，不能再因为「缺少文档 id」被跳过。
  assert.equal(result.warnings.filter((warning) => warning.includes('缺少文档 id')).length, 0);
  assert.match(result.body, /id: 'year4\/mc\/lecture-1\.mdx'/u);
  assert.match(result.body, /id: 'year4\/mc\/part-1\/ccd-lecture-1\.mdx'/u);
  assert.match(result.body, /code: 'Lecture 01'/u);
  assert.match(result.body, /title: '无线通信系统导论'/u);
  assert.match(result.body, /subtitle: 'Introduction to Wireless Communication Systems'/u);
  // 只用于解析的组件级属性不能漏进 JSX。
  assert.ok(!result.body.includes('basePath'));
  assert.ok(!result.body.includes("course: 'MC'"));
  assert.deepEqual(
    result.coverAssignments.map((assignment) => assignment.docId).sort(),
    ['year4/mc/lecture-3.md', 'year4/mc/part-1/ccd-lecture-1.mdx'],
  );
  assert.equal(
    result.coverAssignments.find((assignment) => assignment.docId === 'year4/mc/lecture-3.md')?.sourcePath,
    '/source/Y4S1/MC/lecture-3.png',
  );

  // 组件级 hide-cover：整组不挂封面，但布尔属性要保留给目标组件。
  const hidden = transformComponents({
    body: `<CourseIndex basePath="Y3S1/CC" hide-cover :groups="[{ title: '讲义', items: [{ code: '01', title: '第一讲', link: 'Lecture 1.md' }] }]" />\n`,
    doc,
    resolveImage: () => null,
    resolveDoc: () => 'year3/cc/lecture-1.md',
    lookupCover: () => '/source/Y3S1/CC/cover.png',
    resolveCover: () => '/source/Y3S1/CC/cover.png',
  });
  assert.match(hidden.body, /hideCover/u);
  assert.equal(hidden.coverAssignments.length, 0);
});

test('问题 2：页内纯 #anchor 按标题索引改写，未命中写问题', () => {
  const current = makeDoc('Y3S1/IT/Lecture 1.md', 'year3/it', 'lecture-1', { courseId: 'it' });
  const body = [
    '- [11-1 接收机结构与误差来源](#_11-1-接收机结构与误差来源-相位噪声)',
    '- [分支](#bl-bx-分支链接-分支交换)',
    '- [加法](#adds-加法-设置符号位)',
    '- [编码锚点](#%E7%AC%AC%E4%B8%80%E8%8A%82)',
    '- [缺失](#missing)',
  ].join('\n');
  const result = rewriteDocLinks({
    body,
    currentDoc: current,
    currentTargetPath: 'year3/it/lecture-1.md',
    docsBySourcePath: new Map(),
    targetPathOf: (target) => `${target.targetBase}.md`,
    headingsByTarget: new Map([
      ['year3/it/lecture-1.md', [
        { depth: 2, text: '11-1 接收机结构与误差来源 相位噪声', id: '11-1-接收机结构与误差来源-相位噪声' },
        { depth: 2, text: 'BL BX 分支链接 分支交换', id: 'bl--bx-分支链接分支交换' },
        { depth: 2, text: 'ADDS 加法 设置符号位', id: 'adds-加法设置符号位' },
        { depth: 2, text: '第一节', id: '第一节' },
      ]],
    ]),
  });

  assert.ok(result.body.includes('(#11-1-接收机结构与误差来源-相位噪声)'));
  assert.ok(!result.body.includes('(#_11-1-'));
  assert.ok(result.body.includes('(#bl--bx-分支链接分支交换)'));
  assert.ok(result.body.includes('(#adds-加法设置符号位)'));
  // 百分号编码的中文锚点解码后命中；已经合法的锚点不改写、不计数，所以原文保留未解码写法。
  assert.ok(result.body.includes('(#%E7%AC%AC%E4%B8%80%E8%8A%82)'));
  assert.equal(result.anchors, 3);
  assert.equal(result.links, 3);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0] ?? '', /#missing/u);
});

test('问题 3：单 $ 围栏升级成 $$、跨两行行内公式合并，.md 普通花括号不报错', async () => {
  const blockquote = promoteSingleDollarBlocks('> $\n> \\Omega_s=\\frac{2\\pi}{T}\n> $\n');
  assert.equal(blockquote.count, 1);
  assert.match(blockquote.body, /^> \$\$$/mu);
  assert.ok(blockquote.body.includes('> \\Omega_s=\\frac{2\\pi}{T}'));

  const list = promoteSingleDollarBlocks('  $\n  C=\\frac{Q}{U}\n  $\n');
  assert.equal(list.count, 1);
  assert.match(list.body, /^ {2}\$\$$/mu);

  const display = promoteSingleDollarBlocks('$\n\\mathbf{X} =\n\\begin{bmatrix}\nX_1 & X_2\n\\end{bmatrix}\n$\n');
  assert.equal(display.count, 1);
  assert.match(display.body, /^\$\$$/mu);
  // 代码围栏里的 `$` 行不是公式围栏。
  assert.equal(promoteSingleDollarBlocks('```\n$\nx\n$\n```\n').count, 0);

  const sample = '对于一个正弦信号 $v(t)=V_m\\cos(\\omega t +\n\\theta_v)$ ，它的峰值(peak amplitude)是 $V_p=V_m$ ，峰峰值(peak-to-peak amplitude)是 $V_{p-p}=2V_m$。\n';
  const merged = mergeBrokenInlineMath(sample);
  assert.equal(merged.count, 1);
  assert.ok(merged.body.includes('$v(t)=V_m\\cos(\\omega t + \\theta_v)$'));
  assert.ok(merged.body.includes('$V_{p-p}=2V_m$'));
  assert.equal(merged.body.trim().split('\n').length, 1);
  assert.equal(mergeBrokenInlineMath('公式 $x$ 与 $y$。\n').body, '公式 $x$ 与 $y$。\n');

  // 整条清洗链路上两步都要跑到。
  const cleaned = cleanMarkdown({ body: `> $\n> a+b\n> $\n\n${sample}` });
  assert.equal(cleaned.counts.singleDollarFences, 1);
  assert.equal(cleaned.counts.mergedInlineMath, 1);

  const colorSet = await validateMigration({
    docs: [renderedFixture({ body: '## 甲\n\n例：对颜色集合 {red, green, blue} 进行编码：\n' })],
  });
  assert.equal(colorSet.ok, true, colorSet.issues.map((issue) => issue.message).join('\n'));

  const leakedLatex = await validateMigration({
    docs: [renderedFixture({ body: '## 甲\n\n公式外残留 \\frac{1}{2}。\n' })],
  });
  assert.equal(leakedLatex.ok, false);
  assert.ok(leakedLatex.issues.some((issue) => issue.message.includes('LaTeX')));
});

test('问题 4：dateOverrides 用文档最终 updatedAt 校正月份，不被 timeline-entries.json 覆盖', () => {
  const meta = parseTimelineMeta(TIMELINE_PAGE);
  const entries = parseTimelineEntries([
    {
      id: 'emft-2026-03-aaaa',
      period: '2026.03',
      course: '电磁场与波 EMFT',
      title: 'Chapter 2',
      description: '',
      image: '',
      hasCover: false,
      imageAlt: '',
      imagePosition: 'center',
      accent: 'green',
      dateAccent: 'green',
      updatedAt: '2026-03-06T02:00:00.000Z',
      notes: [{ href: '/Y3S2/EMFT/EMFT%20Chapter%202.html', updatedAt: '2026-03-06T02:00:00.000Z' }],
    },
    {
      id: 'aiml-2026-01-bbbb',
      period: '2026.01',
      course: '人工智能与机器学习 AIML',
      title: 'ML Lecture 2',
      description: '',
      image: '',
      hasCover: false,
      imageAlt: '',
      imagePosition: 'center',
      accent: 'cyan',
      dateAccent: 'cyan',
      updatedAt: '2026-01-09T02:00:00.000Z',
      notes: [{ href: '/Y3S1/AIML/ML%20Lecture%202.html', updatedAt: '2026-01-09T02:00:00.000Z' }],
    },
  ]);
  const docs = [
    makeDoc('Y3S2/EMFT/EMFT Chapter 2.md', 'year3/emft', 'emft-chapter-2', { courseId: 'emft' }),
    makeDoc('Y3S1/AIML/ML Lecture 2.md', 'year3/aiml', 'ml-lecture-2', { courseId: 'aiml' }),
  ];
  const docIds = new Map([
    ['Y3S2/EMFT/EMFT Chapter 2.md', 'year3/emft/emft-chapter-2.md'],
    ['Y3S1/AIML/ML Lecture 2.md', 'year3/aiml/ml-lecture-2.md'],
  ]);
  const fallback = new Map([
    ['Y3S2/EMFT/EMFT Chapter 2.md', '2026-03-06T02:00:00.000Z'],
    ['Y3S1/AIML/ML Lecture 2.md', '2026-01-09T02:00:00.000Z'],
  ]);

  // 只吃 timeline-entries.json 的月份时与阶段一致，覆盖恒为 0（这正是首轮的现状）。
  const stale = buildTimelineConfig({ meta, entries, docs, docIds, updatedAtBySource: fallback });
  assert.equal(stale.stats.dateOverrides, 0);

  const fixed = buildTimelineConfig({
    meta,
    entries,
    docs,
    docIds,
    updatedAtBySource: fallback,
    docUpdatedAt: new Map([
      ['Y3S2/EMFT/EMFT Chapter 2.md', '2026-06-10T18:09:22+08:00'],
      ['Y3S1/AIML/ML Lecture 2.md', '2026-03-12T09:00:00+08:00'],
    ]),
  });
  assert.equal(fixed.stats.dateOverrides, 2);
  assert.match(fixed.code, /'year3\/emft\/emft-chapter-2\.md': '2026-03-06T02:00:00\.000Z'/u);
  assert.match(fixed.code, /'year3\/aiml\/ml-lecture-2\.md': '2026-01-09T02:00:00\.000Z'/u);
});

test('问题 5：LyricCard 缺 title 时按 SongCard song → 正文 H1 → LyricLine original 兜底', () => {
  const song = transformComponents({
    body: [
      '<SongCard song="自己肯定感爆上げ↑↑しゅきしゅきソング" song-id="1" />',
      '',
      '<LyricCard lang="ja">',
      '<LyricLine original="ピンポンパンポーン、" />',
      '</LyricCard>',
    ].join('\n'),
    doc: makeDoc('others/songs/shuki.md', 'misc/golden-songs', 'shuki', { courseId: 'golden-songs' }),
    resolveImage: () => null,
    resolveDoc: () => null,
    lookupCover: () => null,
  });
  assert.match(song.body, /<LyricCard [^>]*title="自己肯定感爆上げ↑↑しゅきしゅきソング"/u);
  assert.ok(!/<LyricCard[^>]*original=/u.test(song.body));

  // 主流程在清洗阶段就摘掉了 H1，兜底材料通过 docHeading 传入。
  const heading = transformComponents({
    body: '<LyricCard title="" lang="en">词</LyricCard>\n',
    doc: makeDoc('others/songs/string-theocracy.md', 'misc/golden-songs', 'string-theocracy', {
      courseId: 'golden-songs',
    }),
    docHeading: 'String Theocracy——Mili',
    resolveImage: () => null,
    resolveDoc: () => null,
    lookupCover: () => null,
  });
  assert.match(heading.body, /title="String Theocracy——Mili"/u);
  assert.ok(!heading.body.includes('string-theocracy'));

  const original = transformComponents({
    body: '<LyricCard lang="ja">\n<LyricLine original="最初の一句" />\n</LyricCard>\n',
    doc: makeDoc('others/songs/other.md', 'misc/golden-songs', 'other', { courseId: 'golden-songs' }),
    resolveImage: () => null,
    resolveDoc: () => null,
    lookupCover: () => null,
  });
  assert.match(original.body, /<LyricCard [^>]*title="最初の一句"/u);
  assert.ok(!/<LyricCard[^>]*original=/u.test(original.body));
});

test('问题 6：AIML 附加资料识别「补充」「特征选择」与非讲义笔记，不再退回末尾讲义', () => {
  const definition = EXTRA_GROUPS.find((extra) => extra.courseId === 'aiml');
  assert.ok(definition, '缺少 aiml 的附加资料分组声明');
  const docs = [
    makeDoc('Y3S1/AIML/AIML-README.md', 'year3/aiml', 'index', { courseId: 'aiml', isLanding: true }),
    makeDoc('Y3S1/AIML/EC Lecture 1.md', 'year3/aiml', 'ec-lecture-1', { courseId: 'aiml' }),
    makeDoc('Y3S1/AIML/ML Lecture 1.md', 'year3/aiml', 'ml-lecture-1', { courseId: 'aiml' }),
    makeDoc('Y3S1/AIML/特征选择vs降维区别.md', 'year3/aiml', 'feature-selection-vs-reduction', { courseId: 'aiml' }),
    makeDoc('Y3S1/AIML/特征选择方法对比表.md', 'year3/aiml', 'feature-selection-methods', { courseId: 'aiml' }),
  ].filter((doc) => !doc.isLanding);

  const selection = resolveExtraGroupDocs(definition, docs);
  assert.equal(selection.warning, undefined);
  assert.deepEqual(
    selection.docs.map((doc) => doc.slug).sort(),
    ['feature-selection-methods', 'feature-selection-vs-reduction'],
  );

  // 含「补充」的老写法仍然命中，不会再走末尾退回。
  const legacy = resolveExtraGroupDocs(definition, [
    makeDoc('Y3S1/AIML/EC Lecture 1.md', 'year3/aiml', 'ec-lecture-1', { courseId: 'aiml' }),
    makeDoc('Y3S1/AIML/补充资料.md', 'year3/aiml', 'supplement', { courseId: 'aiml' }),
  ]);
  assert.equal(legacy.warning, undefined);
  assert.deepEqual(legacy.docs.map((doc) => doc.slug), ['supplement']);
});

test('端到端：CourseIndex 的 link/封面、页内锚点与 frontmatter 日期都在流水线上生效', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'migration-wiring-'));
  const sourceRoot = path.join(root, 'gp-blogs');
  const targetRoot = path.join(root, 'astro-blog');
  const docsRoot = path.join(targetRoot, 'src/content/docs');
  try {
    writeTree(sourceRoot, {
      ...fixtureSource(),
      'docs/Y4S1/MC/README.md': [
        '# 移动通信 MC<br><span class="h2-in-h1">Mobile Communications</span>',
        '',
        '课程说明。',
        '',
        '<CourseIndex course="MC" basePath="Y4S1/MC" :groups="[{ title: \'讲义\', items: [{ code: \'01\', title: \'第一讲\', link: \'Lecture 1.md\' }] }]" />',
      ].join('\n'),
      'docs/Y4S1/MC/Lecture 1.md': [
        '---',
        'title: 第一讲 信号',
        'description: 信号与系统',
        'lastUpdated: 2024-01-05T09:00:00+08:00',
        '---',
        '# 第一讲 信号',
        '',
        '## 11-1 接收机结构与误差来源 相位噪声',
        '',
        '见 [上方](#_11-1-接收机结构与误差来源-相位噪声)。',
      ].join('\n'),
    });

    const result = await runMigration({
      sourceRoot,
      targetRoot,
      mode: 'write',
      now: new Date('2026-01-01T00:00:00Z'),
    });
    assert.equal(result.ok, true, result.issues.join('\n'));
    assert.ok(
      !result.warnings.some((warning) => warning.includes('缺少文档 id')),
      result.warnings.join('\n'),
    );

    const landing = readFileSync(path.join(docsRoot, 'year4/mc/index.mdx'), 'utf8');
    assert.match(landing, /id: 'year4\/mc\/lecture-1\.md'/u);
    assert.ok(!landing.includes('basePath'));

    const lecture = readFileSync(path.join(docsRoot, 'year4/mc/lecture-1.md'), 'utf8');
    // 源 frontmatter 的 lastUpdated 优先于时间线导出的日期。
    assert.match(lecture, /^updatedAt: '2024-01-05T09:00:00\+08:00'$/mu);
    // 封面按 course-covers.json 的源路径键命中，落到该讲义的附件目录。
    assert.match(lecture, /^cover: '\.\/attachments\/lecture-1\/lecture\.jpg'$/mu);
    // 页内锚点按标题索引改写。
    assert.match(lecture, /\(#11-1-接收机结构与误差来源-相位噪声\)/u);

    const timelineText = readFileSync(path.join(targetRoot, 'src/data/timeline.ts'), 'utf8');
    assert.match(timelineText, /'year4\/mc\/lecture-1\.md': '2024-05-10T10:34:31\.000Z'/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
