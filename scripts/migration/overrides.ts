/**
 * 迁移脚本的静态声明：15 门课程、排除规则、改名与分组规则。
 *
 * 这里只放纯数据与小工具：不读写文件、不 import Node 内置模块，
 * 所以 `discover.ts`、`catalog.ts` 与测试都能直接引用同一份配置。
 * 所有集合都按书写顺序输出，遍历时不依赖 `Object.keys` 的隐式顺序。
 */
import type { CourseExternalLink } from '../../src/data/courses.ts';
import type { CourseDefinition, SectionId } from './types.ts';

/** 导航轨分区顺序：课程、文档与生成结果一律按它排序。 */
export const SECTION_ORDER: readonly SectionId[] = ['year4', 'year3', 'early', 'misc'];

/** 把路径归一成 POSIX 写法并去掉空段，只用于比较，不做磁盘解析。 */
function normalizeForMatch(path: string): string {
  return path
    .replace(/\\/g, '/')
    .split('/')
    .filter((segment) => segment.length > 0 && segment !== '.')
    .join('/');
}

/** 路径的 basename（POSIX 语义）。 */
function basenameOf(path: string): string {
  const normalized = normalizeForMatch(path);
  const index = normalized.lastIndexOf('/');
  return index === -1 ? normalized : normalized.slice(index + 1);
}

/** DT5EDU 镜像外链：早期三门课各一条，站内不生成路由。 */
function dt5edu(courseTitle: string, href: string): CourseExternalLink {
  return { id: 'dt5edu', title: `DT5EDU ${courseTitle}`, href, category: 'DT5EDU' };
}

/**
 * 15 门课程（含杂项的两条伪课程）的完整声明。
 *
 * `sourceDirs` / `sourceFiles` 是发现阶段的唯一入口：`discover.ts` 只遍历这里
 * 声明的路径，归属由「最长前缀匹配」决定，因此 `early/EP/MS_Review_Notes`
 * 会稳定归到 `ms`，而不会落到前缀更短的 `early/EP`。
 *
 * `category` 是导航轨的分区标签（`第四学年`、`早期笔记`…），只用于「还没有讲义」
 * 时的副标题；文档 frontmatter 与 `CourseSpec.category` 用的是课程全名
 * （杂项两门例外，取这里的 `杂项`）。两份口径不要混用。
 */
export const COURSE_DEFINITIONS: readonly CourseDefinition[] = [
  {
    id: 'mc',
    section: 'year4',
    title: '移动通信 MC',
    shortName: 'MC',
    category: '第四学年',
    order: 1,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y4S1/MC'],
    sourceFiles: [],
    targetDir: 'year4/mc',
  },
  {
    id: 'adc',
    section: 'year4',
    title: '高阶数字通信 ADC',
    shortName: 'ADC',
    category: '第四学年',
    order: 2,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y4S1/ADC'],
    sourceFiles: [],
    targetDir: 'year4/adc',
  },
  {
    id: 'cc',
    section: 'year4',
    title: '纠错编码 CC',
    shortName: 'CC',
    category: '第四学年',
    order: 3,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y4S1/CC'],
    sourceFiles: [],
    targetDir: 'year4/cc',
  },
  {
    id: 'cps',
    section: 'year3',
    semester: 'year3-fall',
    title: '通信原理与系统 CPS',
    shortName: 'CPS',
    category: '第三学年',
    order: 1,
    legacy: false,
    externalLinks: [],
    // `CPS_N` 是新讲义，`CPS` 整棵子树都算旧版归档。
    sourceDirs: ['Y3S1/CPS_N', 'Y3S1/CPS'],
    sourceFiles: [],
    targetDir: 'year3/cps',
  },
  {
    id: 'it',
    section: 'year3',
    semester: 'year3-fall',
    title: '信息论基础 IT',
    shortName: 'IT',
    category: '第三学年',
    order: 2,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y3S1/IT'],
    sourceFiles: [],
    targetDir: 'year3/it',
  },
  {
    id: 'aiml',
    section: 'year3',
    semester: 'year3-fall',
    title: '人工智能与机器学习 AIML',
    shortName: 'AIML',
    category: '第三学年',
    order: 3,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y3S1/AIML'],
    sourceFiles: [],
    targetDir: 'year3/aiml',
  },
  {
    id: 'dsp',
    section: 'year3',
    semester: 'year3-spring',
    title: '数字信号处理 DSP',
    shortName: 'DSP',
    category: '第三学年',
    order: 4,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y3S2/DSP'],
    sourceFiles: [],
    targetDir: 'year3/dsp',
  },
  {
    id: 'emft',
    section: 'year3',
    semester: 'year3-spring',
    title: '电磁场与波 EMFT',
    shortName: 'EMFT',
    category: '第三学年',
    order: 5,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y3S2/EMFT'],
    sourceFiles: [],
    targetDir: 'year3/emft',
  },
  {
    id: 'ccd',
    section: 'year3',
    semester: 'year3-spring',
    title: '通信电路设计 CCD',
    shortName: 'CCD',
    category: '第三学年',
    order: 6,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y3S2/CCD'],
    sourceFiles: [],
    targetDir: 'year3/ccd',
  },
  {
    id: 'epmf',
    section: 'year3',
    semester: 'year3-spring',
    title: '工程项目管理与财务 EPM&F',
    shortName: 'EPM&F',
    category: '第三学年',
    order: 7,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['Y3S2/EPMF'],
    sourceFiles: [],
    targetDir: 'year3/epmf',
  },
  {
    id: 'ms',
    section: 'early',
    semester: 'year1-spring',
    title: '微电子系统 MS',
    shortName: 'MS',
    category: '早期笔记',
    order: 1,
    legacy: false,
    externalLinks: [dt5edu('微电子系统 MS', 'https://mp.weixin.qq.com/s/-9nZpf5RWmMm46bBMuBrLg')],
    sourceDirs: ['early/EP/MS_Review_Notes'],
    sourceFiles: [],
    targetDir: 'early/ms',
  },
  {
    id: 'cad',
    section: 'early',
    semester: 'year2-fall',
    title: '电路分析与设计 CAD',
    shortName: 'CAD',
    category: '早期笔记',
    order: 2,
    legacy: false,
    externalLinks: [dt5edu('电路分析与设计 CAD', 'https://mp.weixin.qq.com/s/-_oFpk5asMRE_D6sqlMCsw')],
    sourceDirs: ['early/CAD'],
    sourceFiles: [],
    targetDir: 'early/cad',
  },
  {
    id: 'ep',
    section: 'early',
    semester: 'year2-spring',
    title: '嵌入式处理器 EP',
    shortName: 'EP',
    category: '早期笔记',
    order: 3,
    legacy: false,
    externalLinks: [dt5edu('嵌入式处理器 EP', 'https://mp.weixin.qq.com/s/Xqwg9KBZHkuYoXQAH-DfGw')],
    sourceDirs: ['early/EP'],
    sourceFiles: [],
    targetDir: 'early/ep',
  },
  {
    id: 'golden-songs',
    section: 'misc',
    title: '金曲',
    shortName: '金曲',
    category: '杂项',
    order: 1,
    legacy: false,
    externalLinks: [],
    sourceDirs: ['others/songs'],
    sourceFiles: [],
    targetDir: 'misc/golden-songs',
  },
  {
    id: 'changelog',
    section: 'misc',
    title: '更新日志',
    shortName: '日志',
    category: '杂项',
    order: 2,
    legacy: false,
    externalLinks: [],
    sourceDirs: [],
    // 根目录的更新日志没有自己的目录，靠单文件声明直接归入杂项。
    sourceFiles: ['changelog.md'],
    targetDir: 'misc',
  },
] as const satisfies readonly CourseDefinition[];

/** 按 id 取课程声明；找不到返回 `undefined`，由调用方决定报错方式。 */
export function findCourseDefinition(id: string): CourseDefinition | undefined {
  return COURSE_DEFINITIONS.find((course) => course.id === id);
}

/**
 * 遍历时整棵跳过的目录。
 *
 * 含 `/` 的条目按路径前缀匹配（`others/lab`），其余按任意层级的路径段匹配
 * （`.vitepress`、`node_modules`…），比较时统一转小写，避免大小写差异漏网。
 */
export const EXCLUDED_DIRS: readonly string[] = [
  '.vitepress',
  'node_modules',
  'public',
  'superpowers',
  'others/lab',
  'Index-assets',
];

/**
 * 跳过的单个文件。
 *
 * 不含 `/` 的条目按 basename 全站排除；含 `/` 的条目必须整路径相等才排除。
 */
export const EXCLUDED_FILES: readonly string[] = [
  // 空文件，正文只有空白。
  'Y3S1/CPS/Assests/Pasted.md',
  'api-examples.md',
  'markdown-examples.md',
  'Unknown.md',
  'CHANGELOG-V3.3.md',
];

/** 只在源根精确匹配的排除项：根 `index.md` 与根 `timeline.md` 是旧站外壳，不是讲义。 */
export const ROOT_EXCLUDED_FILES: readonly string[] = ['index.md', 'timeline.md'];

/** 判定目录排除：路径段命中或路径前缀命中都算。 */
export function isExcludedSourceDir(sourcePath: string): boolean {
  const normalized = normalizeForMatch(sourcePath).toLowerCase();
  if (!normalized) return false;
  const segments = normalized.split('/');
  return EXCLUDED_DIRS.some((entry) => {
    const rule = entry.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '').toLowerCase();
    if (!rule) return false;
    if (rule.includes('/')) return normalized === rule || normalized.startsWith(`${rule}/`);
    return segments.includes(rule);
  });
}

/** 判定文件排除：整路径命中、basename 命中，或源根同名文件命中。 */
export function isExcludedSourceFile(sourcePath: string): boolean {
  const normalized = normalizeForMatch(sourcePath).toLowerCase();
  if (!normalized) return false;
  if (ROOT_EXCLUDED_FILES.some((entry) => entry.toLowerCase() === normalized)) return true;
  const name = basenameOf(normalized);
  return EXCLUDED_FILES.some((entry) => {
    const rule = entry.replace(/\\/g, '/').toLowerCase();
    if (rule.includes('/')) return rule === normalized;
    return rule === name;
  });
}

/**
 * 目录与文件排除之后的第二道门槛：只有 `.md` / `.mdx` 会被迁移，
 * 图片、PDF、脚本一律交给附件处理或直接忽略。
 */
export const MARKDOWN_EXTENSION = /\.mdx?$/i;

/** 占位稿：正文还需要补写，迁移时标记 `stub` 并在页面上提示。 */
export const STUB_DOCS: readonly string[] = [
  'Y3S2/EPMF/Block 3/Block 3 Additional Reading.md',
  'Y3S2/EPMF/Block 3/Course Revisit.md',
];

/** 旧站文件名的定点改名：键是源路径，值是目标 slug。 */
export const DOC_RENAMES: Readonly<Record<string, string>> = {
  'Y3S1/CPS/未命名思维导图.md': 'mindmap',
};

/** 旧版 CPS 未列入原站侧栏，另有少数条目只写了缩写或沿用旧题名。 */
export const SIDEBAR_LABELS: Readonly<Record<string, string>> = {
  'Y3S1/AIML/EC Lecture 1.md': '1 优化',
  'Y3S1/AIML/特征选择vs降维区别.md': '特征选择与降维的区别',
  'Y3S1/CPS/CPS-README.md': '旧版讲义索引',
  'Y3S1/CPS/未命名思维导图.md': '调制技术思维导图',
  'Y3S1/CPS/CPS Lecture 6 Amplitude Modulation DSB-SC.md': '6 抑制载波双边带调幅',
  'Y3S1/CPS/CPS Lecture 7 Amplitude Modulation DSB-WC.md': '7 常规调幅',
  'Y3S1/CPS/CPS Lecture 8 Amplitude Modulation SSB.md': '8 单边带调制',
  'Y3S1/CPS/CPS Lecture 9 Amplitude Modulation VSB.md': '9 残留边带调制',
  'Y3S1/CPS/CPS Lecture 11 FM and PM.md': '11 调频与调相',
  'Y3S1/CPS/CPS Lecture 12 FM Bandwidth Analysis.md': '12 调频带宽分析',
  'Y3S1/CPS/CPS Lecture 13 FM Demodulation.md': '13 调频解调',
  'Y3S1/CPS/CPS Lecture 14 FM Generation.md': '14 调频信号的产生',
  'Y3S1/CPS/CPS Lecture 16 & 17 Analog to Digital Conversion.md': '16-17 模数转换',
  'Y3S1/CPS/CPS Lecture 18 Digital Modulation in AWGN Channel.md': '18 高斯白噪声信道中的数字调制',
  'Y3S1/CPS/CPS Lecture 19 Noise in Digital Modulation.md': '19 数字调制中的噪声',
  'Y3S2/CCD/Review/Review 1.md': '1 考试分析与复习重点',
  'Y3S2/EPMF/Block 3/Lecture 13-2 Extended Version.md': '13 II 财务报表与支出分类（拓展）',
  'early/EP/Lecture7_Fix.md': '7 模数转换器工作原理（修订）',
  'early/EP/Lecture9.md': '9 I2C 总线',
  'early/EP/Lecture10.md': '10 SPI 接口',
  'early/EP/MS_Review_Notes/B4P1.md': '10 SPI 接口',
  'early/EP/MS_Review_Notes/B4P2.md': '11 I2C 通信协议',
};

/** 课程首页的文件名：`README.md`、`index.md` 与 `*-README.md` 都算落地页。 */
export const LANDING_NAMES: readonly string[] = ['README.md', 'index.md'];

/** 落地页判定正则：大小写不敏感，允许 `.md` / `.mdx`。 */
export const LANDING_PATTERN = /^(?:readme|index)(?:\.mdx?)?$|^.+-(?:readme)(?:\.mdx?)?$/i;

/** 判定某个文件名是否是课程首页。 */
export function isLandingName(name: string): boolean {
  return LANDING_PATTERN.test(name.trim());
}

/**
 * 课程内顺序的定点覆盖：按源文件名前缀匹配，数组下标即优先级。
 *
 * `ms` 的四个部分按 B4P3 → B4P1 → B4P2 → B4P4 排，其余课程走自然序。
 */
export const ORDER_OVERRIDES: Readonly<Record<string, readonly string[]>> = {
  ms: ['B4P3', 'B4P1', 'B4P2', 'B4P4'],
};

/** 旧版材料的源目录：落在这些子树里的文档标记 `legacy`，目标目录追加 `legacy`。 */
export const LEGACY_SOURCE_DIRS: readonly string[] = ['Y3S1/CPS'];

/** 旧版材料在目标目录下的子目录名。 */
export const LEGACY_TARGET_SEGMENT = 'legacy';

/** 附加分组的可执行规则：只描述「选哪些文档」，不写死文件名。 */
export type ExtraGroupRule =
  | { readonly kind: 'legacy' }
  | {
      readonly kind: 'supplementary';
      /** 命中关键词：frontmatter 的 title 或 category 含它就视为补充笔记。 */
      readonly keyword: string;
      /** 最多取几篇。 */
      readonly limit: number;
      /** 一条都没命中时写进控制台的告警。 */
      readonly warning: string;
    };

/** 一门课末尾追加的分组声明。 */
export interface ExtraGroupDefinition {
  readonly courseId: string;
  /** 分组 id，最终变成 `group:<courseId>:<id>`。 */
  readonly id: string;
  readonly label: string;
  readonly rule: ExtraGroupRule;
}

/**
 * 侧栏之外还需要补在末尾的分组。
 *
 * - `aiml`：两篇中文补充笔记收进「附加资料」；
 * - `cps`：整棵 `Y3S1/CPS` 旧树收进「旧版归档」。
 */
export const EXTRA_GROUPS: readonly ExtraGroupDefinition[] = [
  {
    courseId: 'aiml',
    id: 'extra',
    label: '附加资料',
    rule: {
      kind: 'supplementary',
      keyword: '补充',
      limit: 2,
      warning:
        'aiml 里找不到标题或分类含「补充」的笔记，已退回该课末尾两篇讲义填进「附加资料」。',
    },
  },
  {
    courseId: 'cps',
    id: 'legacy',
    label: '旧版归档',
    rule: { kind: 'legacy' },
  },
];

/** 课程封面采集表：迁移脚本读它来补 `frontmatter.cover`。 */
export const COURSE_COVERS_FILE = 'course-covers.json';

/** 需要原样复制的许可证文件：源路径相对源根，目标路径相对 `src/content/docs`。 */
export const LICENSE_COPIES: readonly { source: string; target: string }[] = [
  { source: 'early/CAD/LICENSE', target: 'early/cad/LICENSE' },
];

/** 旧站根目录的更新日志：迁移时整篇搬进 `misc/changelog.md`。 */
export const CHANGELOG_SOURCE = 'CHANGELOG.md';

/** 分组标签：由顺序前缀推导出 id / code / title，避免把课程内容写死在代码里。 */
export interface OrderPrefixLabel {
  readonly id: string;
  readonly code: string;
  readonly title: string;
}

/**
 * 把 `B4P3` 这类顺序前缀翻译成导航用的三元组。
 *
 * 解析不出 `B<块>P<部分>` 形态时退化成前缀本身，保证输出永远可读。
 */
export function describeOrderPrefix(prefix: string): OrderPrefixLabel {
  const code = prefix.trim().toUpperCase();
  const slug = code.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const matched = /^B(\d+)P(\d+)$/.exec(code);
  if (!matched) return { id: slug || 'group', code, title: prefix.trim() };
  return { id: slug, code, title: `Block ${matched[1]} · Part ${matched[2]}` };
}
