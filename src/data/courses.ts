/**
 * 课程目录：迁移脚本生成的 13 门课程在这里落地，导航轨的课程入口、课程级侧边栏、
 * 面包屑与课程内上一篇 / 下一篇全部从这份数据推导。
 *
 * 迁移前的站点保持空数组：`buildNavRailMenu` 此时走原有分区逻辑，
 * `buildCourseNavigation` 也把所有文档交给分区树兜底，视觉与行为完全不变。
 */
import type { DocSemester } from '../config/site';

/** 课程的分区归属：与导航轨的四个分组一一对应。 */
export type CourseSection = 'year4' | 'year3' | 'early' | 'misc';

/** 课程级外链（DT5EDU 镜像等）：不参与站内路由，点击直接在新标签打开。 */
export interface CourseExternalLink {
  id: string;
  title: string;
  href: string;
  category: string;
}

/** 课程里的一个节点：一篇讲义，或一个可以嵌套的分组标题。 */
export type CourseNode =
  | { kind: 'doc'; id: string; label?: string }
  | { kind: 'group'; id: string; label: string; children: CourseNode[] };

export interface CourseSpec {
  id: string;
  section: CourseSection;
  semester?: DocSemester;
  title: string;
  shortName: string;
  category: string;
  /** 课程首页的文档 id，例如 `year4/mc/index.md`。 */
  landingId: string;
  /** 课程排序：同分区内升序。 */
  order: number;
  externalLinks?: readonly CourseExternalLink[];
  children: readonly CourseNode[];
}

export const courses: readonly CourseSpec[] = [
  {
    id: 'mc',
    section: 'year4',
    title: '移动通信 MC',
    shortName: 'MC',
    category: '移动通信 MC',
    landingId: 'year4/mc/index.mdx',
    order: 1,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '移动通信-mc-课程总览',
        label: '移动通信 MC 课程总览',
        children: [
          { kind: 'doc', id: 'year4/mc/lecture-1.md' },
          { kind: 'doc', id: 'year4/mc/lecture-2-i.md' },
          { kind: 'doc', id: 'year4/mc/lecture-2-ii.md' },
          { kind: 'doc', id: 'year4/mc/lecture-3-i.md' },
          { kind: 'doc', id: 'year4/mc/lecture-3-ii.md' },
          { kind: 'doc', id: 'year4/mc/lecture-4-i.md' },
          { kind: 'doc', id: 'year4/mc/lecture-4-ii.md' },
          { kind: 'doc', id: 'year4/mc/lecture-5-i.md' },
          { kind: 'doc', id: 'year4/mc/lecture-5-ii.md' },
        ],
      },
    ],
  },
  {
    id: 'adc',
    section: 'year4',
    title: '高阶数字通信 ADC',
    shortName: 'ADC',
    category: '高阶数字通信 ADC',
    landingId: 'year4/adc/index.mdx',
    order: 2,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '高阶数字通信-adc-课程总览',
        label: '高阶数字通信 ADC 课程总览',
        children: [
          { kind: 'doc', id: 'year4/adc/lecture-1.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-2.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-3.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-4-5.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-6-7.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-8.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-9.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-11.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-12.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-13.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-14.mdx' },
          { kind: 'doc', id: 'year4/adc/lecture-15.mdx' },
        ],
      },
    ],
  },
  {
    id: 'cc',
    section: 'year4',
    title: '纠错编码 CC',
    shortName: 'CC',
    category: '纠错编码 CC',
    landingId: 'year4/cc/index.mdx',
    order: 3,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '纠错编码-cc-课程总览',
        label: '纠错编码 CC 课程总览',
        children: [
          { kind: 'doc', id: 'year4/cc/lecture-1.md' },
          { kind: 'doc', id: 'year4/cc/lecture-2.md' },
          { kind: 'doc', id: 'year4/cc/lecture-3.md' },
          { kind: 'doc', id: 'year4/cc/lecture-4-1.md' },
          { kind: 'doc', id: 'year4/cc/lecture-4-2.md' },
          { kind: 'doc', id: 'year4/cc/lecture-4-3.md' },
          { kind: 'doc', id: 'year4/cc/lecture-5-1.md' },
          { kind: 'doc', id: 'year4/cc/lecture-5-2.md' },
          { kind: 'doc', id: 'year4/cc/lecture-6.md' },
        ],
      },
    ],
  },
  {
    id: 'cps',
    section: 'year3',
    semester: 'year3-fall',
    title: '通信原理与系统 CPS',
    shortName: 'CPS',
    category: '通信原理与系统 CPS',
    landingId: 'year3/cps/index.md',
    order: 1,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '通信原理与系统（新）',
        label: '通信原理与系统（新）',
        children: [
          {
            kind: 'group',
            id: 'part-1-信号，系统与傅里叶',
            label: 'Part 1 信号，系统与傅里叶',
            children: [
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-1-introduction.md' },
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-2-review-of-signals-and-systems.md' },
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-3-lti-systems-and-fourier-transform.md' },
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-4-baseband-and-passband-signals.md' },
            ],
          },
          {
            kind: 'group',
            id: 'part-2-模拟幅度调制',
            label: 'Part 2 模拟幅度调制',
            children: [
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-6-dsb-sc-amplitude-modulation.md' },
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-7-conventional-am.md' },
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-8-single-sideband-modulation.md' },
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-9-vestigial-sideband-modulation.md' },
            ],
          },
          {
            kind: 'group',
            id: 'part-3-模拟频率调制',
            label: 'Part 3 模拟频率调制',
            children: [
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-11-fm-and-pm.md' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-12-fm-bandwidth-analysis.md' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-13-fm-demodulation.md' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-14-fm-generation.md' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-15-practice-problems.md' },
            ],
          },
          {
            kind: 'group',
            id: 'part-4-数字调制',
            label: 'Part 4 数字调制',
            children: [
              { kind: 'doc', id: 'year3/cps/part-4/cps-lecture-16-17-analogue-to-digital-conversion.md' },
              { kind: 'doc', id: 'year3/cps/part-4/cps-lecture-18-digital-modulation.md' },
              { kind: 'doc', id: 'year3/cps/part-4/cps-lecture-19-noise-in-digital-modulation.md' },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: 'legacy',
        label: '旧版归档 Legacy CPS',
        children: [
          { kind: 'doc', id: 'year3/cps/legacy/mindmap.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-6-amplitude-modulation-dsb-sc.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-7-amplitude-modulation-dsb-wc.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-8-amplitude-modulation-ssb.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-9-amplitude-modulation-vsb.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-11-fm-and-pm.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-12-fm-bandwidth-analysis.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-13-fm-demodulation.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-14-fm-generation.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-16-&-17-analog-to-digital-conversion.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-18-digital-modulation-in-awgn-channel.md' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-19-noise-in-digital-modulation.md' },
          { kind: 'doc', id: 'year3/cps/legacy/index.mdx' },
        ],
      },
    ],
  },
  {
    id: 'it',
    section: 'year3',
    semester: 'year3-fall',
    title: '信息论基础 IT',
    shortName: 'IT',
    category: '信息论基础 IT',
    landingId: 'year3/it/index.mdx',
    order: 2,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '信息论基础',
        label: '信息论基础',
        children: [
          { kind: 'doc', id: 'year3/it/it-lecture-2.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-3.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-4.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-5.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-6.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-7.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-8.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-9.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-10.mdx' },
          { kind: 'doc', id: 'year3/it/it-lecture-11.mdx' },
        ],
      },
    ],
  },
  {
    id: 'aiml',
    section: 'year3',
    semester: 'year3-fall',
    title: '人工智能与机器学习 AIML',
    shortName: 'AIML',
    category: '人工智能与机器学习 AIML',
    landingId: 'year3/aiml/index.mdx',
    order: 3,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '人工智能与机器学习',
        label: '人工智能与机器学习',
        children: [
          {
            kind: 'group',
            id: '进化计算-evolutionary-computation',
            label: '进化计算 Evolutionary Computation',
            children: [
              { kind: 'doc', id: 'year3/aiml/ec-lecture-1.md' },
              { kind: 'doc', id: 'year3/aiml/ec-lecture-2.md' },
              { kind: 'doc', id: 'year3/aiml/ec-lecture-3.md' },
              { kind: 'doc', id: 'year3/aiml/ec-lecture-4.md' },
            ],
          },
          {
            kind: 'group',
            id: '机器学习-machine-learning',
            label: '机器学习 Machine Learning',
            children: [
              { kind: 'doc', id: 'year3/aiml/ml-lecture-2.md' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-3-part-i.md' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-3-part-ii.md' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-4-part-i.md' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-4-part-ii.md' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-5.md' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-6.md' },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: 'extra',
        label: '附加资料 Additional Resources',
        children: [
          { kind: 'doc', id: 'year3/aiml/特征选择方法对比表.md' },
          { kind: 'doc', id: 'year3/aiml/特征选择vs降维区别.md' },
        ],
      },
    ],
  },
  {
    id: 'dsp',
    section: 'year3',
    semester: 'year3-spring',
    title: '数字信号处理 DSP',
    shortName: 'DSP',
    category: '数字信号处理 DSP',
    landingId: 'year3/dsp/index.mdx',
    order: 4,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '数字信号处理-dsp-课程总览',
        label: '数字信号处理 DSP 课程总览',
        children: [
          {
            kind: 'group',
            id: 'block-1-离散时间信号与系统',
            label: 'Block 1 离散时间信号与系统',
            children: [
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-2.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-3-i.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-3-ii.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-4.md' },
            ],
          },
          {
            kind: 'group',
            id: 'block-2-离散变换',
            label: 'Block 2 离散变换',
            children: [
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-5.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-6.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-7.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-11.md' },
            ],
          },
          {
            kind: 'group',
            id: 'block-3-数字滤波器设计',
            label: 'Block 3 数字滤波器设计',
            children: [
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-8.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-9.md' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-10.md' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'emft',
    section: 'year3',
    semester: 'year3-spring',
    title: '电磁场与波 EMFT',
    shortName: 'EMFT',
    category: '电磁场与波 EMFT',
    landingId: 'year3/emft/index.mdx',
    order: 5,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '电磁场与波-emft-课程总览',
        label: '电磁场与波 EMFT 课程总览',
        children: [
          {
            kind: 'group',
            id: 'part-i-电场',
            label: 'Part I 电场',
            children: [
              { kind: 'doc', id: 'year3/emft/emft-chapter-2.md' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-3-p-i.mdx' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-3-p-ii.mdx' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-4.mdx' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-5.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'part-ii-磁场与电磁波',
            label: 'Part II 磁场与电磁波',
            children: [
              { kind: 'doc', id: 'year3/emft/emft-chapter-6.mdx' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-7.mdx' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-8-p-i.mdx' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-8-p-ii.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'extra-复习',
            label: 'Extra 复习',
            children: [
              { kind: 'doc', id: 'year3/emft/efmt-extra-1.mdx' },
              { kind: 'doc', id: 'year3/emft/efmt-extra-2.mdx' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ccd',
    section: 'year3',
    semester: 'year3-spring',
    title: '通信电路设计 CCD',
    shortName: 'CCD',
    category: '通信电路设计 CCD',
    landingId: 'year3/ccd/index.mdx',
    order: 6,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '通信电路设计-ccd-课程总览',
        label: '通信电路设计 CCD 课程总览',
        children: [
          {
            kind: 'group',
            id: 'part-1-—-半导体器件',
            label: 'Part 1 — 半导体器件',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-1-introduction.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-2-electronic-communications.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-2b-semiconductors-basics.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-3-4-transistors.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-5-6-amplifiers.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'part-2-—-通信电路基础',
            label: 'Part 2 — 通信电路基础',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-7-mixers.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-8-lc-circuits-and-matching-networks.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-9-oscillators.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-10-revision.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'part-3-—-调制与天线',
            label: 'Part 3 — 调制与天线',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-11-12-amplitude-modulation.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-13-single-sideband-communication-ssb.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-14-frequency-modulation-and-phase-modulation.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-15-antennas-in-a-circuit.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'part-4-—-pll、rf-接收机与数模转换',
            label: 'Part 4 — PLL、RF 接收机与数模转换',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-16-phase-locked-loop-pll.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-17-rf-receivers.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-18-digital-to-analog-conversion.mdx' },
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-19-20-adc-and-converter-errors.mdx' },
            ],
          },
          {
            kind: 'group',
            id: '复习-review',
            label: '复习 Review',
            children: [
              { kind: 'doc', id: 'year3/ccd/review/review-1.mdx' },
              { kind: 'doc', id: 'year3/ccd/review/review-2.mdx' },
              { kind: 'doc', id: 'year3/ccd/review/review-3.mdx' },
              { kind: 'doc', id: 'year3/ccd/review/review-4.md' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'epmf',
    section: 'year3',
    semester: 'year3-spring',
    title: '工程项目管理与财务 EPM&F',
    shortName: 'EPM&F',
    category: '工程项目管理与财务 EPM&F',
    landingId: 'year3/epmf/index.mdx',
    order: 7,
    externalLinks: [],
    children: [
      {
        kind: 'group',
        id: '工程项目管理与财务-epmf-课程总览',
        label: '工程项目管理与财务 EPMF 课程总览',
        children: [
          {
            kind: 'group',
            id: 'block-1-项目管理',
            label: 'Block 1 项目管理',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-1.md' },
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-2.md' },
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-3.md' },
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-4.md' },
              { kind: 'doc', id: 'year3/epmf/block-1/block-1-examples.md' },
              { kind: 'doc', id: 'year3/epmf/block-1/mindmap.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'block-2-面向制造的设计',
            label: 'Block 2 面向制造的设计',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-5.md' },
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-6.md' },
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-7.md' },
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-8.md' },
              { kind: 'doc', id: 'year3/epmf/block-2/block-2-examples.md' },
              { kind: 'doc', id: 'year3/epmf/block-2/mindmap.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'block-3-工程经济学',
            label: 'Block 3 工程经济学',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-9.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-10.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-11.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-12.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-13-part-1.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-13-part-2.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-13-2-extended-version.md' },
              { kind: 'doc', id: 'year3/epmf/block-3/mindmap.mdx' },
            ],
          },
          {
            kind: 'group',
            id: 'block-4-公司管理',
            label: 'Block 4 公司管理',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-4/lecture-14.md' },
              { kind: 'doc', id: 'year3/epmf/block-4/lecture-15.md' },
              { kind: 'doc', id: 'year3/epmf/block-4/lecture-16.md' },
              { kind: 'doc', id: 'year3/epmf/block-4/mindmap.mdx' },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: '其他',
        label: '其他',
        children: [
          { kind: 'doc', id: 'year3/epmf/block-3/block-3-additional-reading.md' },
          { kind: 'doc', id: 'year3/epmf/block-3/course-revisit.md' },
        ],
      },
    ],
  },
  {
    id: 'ms',
    section: 'early',
    semester: 'year1-spring',
    title: '微电子系统 MS',
    shortName: 'MS',
    category: '微电子系统 MS',
    landingId: 'early/ms/index.mdx',
    order: 1,
    externalLinks: [
      { id: 'dt5edu', title: 'DT5EDU 微电子系统 MS', href: 'https://mp.weixin.qq.com/s/-9nZpf5RWmMm46bBMuBrLg', category: 'DT5EDU' },
    ],
    children: [
      {
        kind: 'group',
        id: '嵌入式处理器-ep',
        label: '嵌入式处理器 EP',
        children: [
          {
            kind: 'group',
            id: 'ms-review-notes',
            label: 'MS Review Notes',
            children: [
              { kind: 'doc', id: 'early/ms/b4p3.md' },
              { kind: 'doc', id: 'early/ms/b4p1.md' },
              { kind: 'doc', id: 'early/ms/b4p2.md' },
              { kind: 'doc', id: 'early/ms/b4p4.md' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'cad',
    section: 'early',
    semester: 'year2-fall',
    title: '电路分析与设计 CAD',
    shortName: 'CAD',
    category: '电路分析与设计 CAD',
    landingId: 'early/cad/index.md',
    order: 2,
    externalLinks: [
      { id: 'dt5edu', title: 'DT5EDU 电路分析与设计 CAD', href: 'https://mp.weixin.qq.com/s/-_oFpk5asMRE_D6sqlMCsw', category: 'DT5EDU' },
    ],
    children: [
      {
        kind: 'group',
        id: '电路分析与设计-cad',
        label: '电路分析与设计 CAD',
        children: [
          {
            kind: 'group',
            id: 'week-4',
            label: 'Week 4',
            children: [
              { kind: 'doc', id: 'early/cad/lecture2.md' },
            ],
          },
          {
            kind: 'group',
            id: 'week-8',
            label: 'Week 8',
            children: [
              { kind: 'doc', id: 'early/cad/lecture5.md' },
              { kind: 'doc', id: 'early/cad/lecture6.md' },
            ],
          },
          {
            kind: 'group',
            id: 'week-10',
            label: 'Week 10',
            children: [
              { kind: 'doc', id: 'early/cad/lecture7.md' },
              { kind: 'doc', id: 'early/cad/lecture8.md' },
              { kind: 'doc', id: 'early/cad/lecture9.md' },
            ],
          },
          {
            kind: 'group',
            id: 'week-12',
            label: 'Week 12',
            children: [
              { kind: 'doc', id: 'early/cad/lecture10.md' },
              { kind: 'doc', id: 'early/cad/lecture11.md' },
              { kind: 'doc', id: 'early/cad/lecture12.md' },
            ],
          },
          {
            kind: 'group',
            id: 'week-14',
            label: 'Week 14',
            children: [
              { kind: 'doc', id: 'early/cad/lecture13.md' },
              { kind: 'doc', id: 'early/cad/lecture14.md' },
              { kind: 'doc', id: 'early/cad/lecture15.md' },
            ],
          },
          {
            kind: 'group',
            id: 'week-16',
            label: 'Week 16',
            children: [
              { kind: 'doc', id: 'early/cad/lecture16.md' },
              { kind: 'doc', id: 'early/cad/lecture17.md' },
              { kind: 'doc', id: 'early/cad/lecture18.md' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ep',
    section: 'early',
    semester: 'year2-spring',
    title: '嵌入式处理器 EP',
    shortName: 'EP',
    category: '嵌入式处理器 EP',
    landingId: 'early/ep/index.md',
    order: 3,
    externalLinks: [
      { id: 'dt5edu', title: 'DT5EDU 嵌入式处理器 EP', href: 'https://mp.weixin.qq.com/s/Xqwg9KBZHkuYoXQAH-DfGw', category: 'DT5EDU' },
    ],
    children: [
      {
        kind: 'group',
        id: '嵌入式处理器-ep',
        label: '嵌入式处理器 EP',
        children: [
          { kind: 'doc', id: 'early/ep/lecture1.md' },
          { kind: 'doc', id: 'early/ep/lecture2.md' },
          { kind: 'doc', id: 'early/ep/lecture3.md' },
          { kind: 'doc', id: 'early/ep/lecture4.md' },
          { kind: 'doc', id: 'early/ep/lecture5.md' },
          { kind: 'doc', id: 'early/ep/lecture6.md' },
          { kind: 'doc', id: 'early/ep/lecture7.md' },
          { kind: 'doc', id: 'early/ep/lecture7_fix.md' },
          { kind: 'doc', id: 'early/ep/lecture8.md' },
          { kind: 'doc', id: 'early/ep/lecture9.md' },
          { kind: 'doc', id: 'early/ep/lecture10.md' },
          { kind: 'doc', id: 'early/ep/lecture11.md' },
          { kind: 'doc', id: 'early/ep/lecture12.md' },
        ],
      },
    ],
  },
  {
    id: 'golden-songs',
    section: 'misc',
    title: '金曲',
    shortName: '金曲',
    category: '杂项',
    landingId: 'misc/golden-songs/index.md',
    order: 1,
    externalLinks: [],
    children: [],
  },
  {
    id: 'changelog',
    section: 'misc',
    title: '更新日志',
    shortName: '日志',
    category: '杂项',
    landingId: 'misc/changelog.md',
    order: 2,
    externalLinks: [],
    children: [],
  },
];
