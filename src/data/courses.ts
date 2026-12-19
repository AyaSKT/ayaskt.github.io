/**
 * 课程的分区、外链、分组与中文短标题预设。新增讲义或课程无需编辑。
 * src/lib/course-catalog.ts 会按目录补全条目，过滤已删除或转为草稿的文件。
 */
import type { DocSemester } from '../config/site';
import { wsnGroups } from './wsn.ts';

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
    id: 'wsn',
    section: 'year4',
    title: '无线传感器网络 WSN',
    shortName: 'WSN',
    category: '无线传感器网络 WSN',
    landingId: 'year4/wsn/index.mdx',
    order: 1,
    children: wsnGroups.map(({ part, title, items }) => ({
      kind: 'group',
      id: `part-${part}`,
      label: `Part ${part} ${title}`,
      children: items.map(({ id }) => ({ kind: 'doc', id })),
    })),
  },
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
          { kind: 'doc', id: 'year4/mc/lecture-1.mdx', label: '1 无线通信系统导论' },
          { kind: 'doc', id: 'year4/mc/lecture-2-i.md', label: '2 I 无线信道与大尺度路径损耗' },
          { kind: 'doc', id: 'year4/mc/lecture-2-ii.md', label: '2 II 小尺度衰落与多径传播' },
          { kind: 'doc', id: 'year4/mc/lecture-3-i.md', label: '3 I 数字调制技术' },
          { kind: 'doc', id: 'year4/mc/lecture-3-ii.md', label: '3 II 正交频分复用' },
          { kind: 'doc', id: 'year4/mc/lecture-4-i.md', label: '4 I 分集与 MIMO 技术' },
          { kind: 'doc', id: 'year4/mc/lecture-4-ii.md', label: '4 II 信道编码、扩频与均衡' },
          { kind: 'doc', id: 'year4/mc/lecture-5-i.md', label: '5 I 蜂窝系统设计与多址接入' },
          { kind: 'doc', id: 'year4/mc/lecture-5-ii.md', label: '5 II 蜂窝网络过程与 4G/5G 演进' },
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
          { kind: 'doc', id: 'year4/adc/lecture-1.mdx', label: '1 数字通信系统' },
          { kind: 'doc', id: 'year4/adc/lecture-2.mdx', label: '2 传输介质' },
          { kind: 'doc', id: 'year4/adc/lecture-3.mdx', label: '3 链路预算' },
          { kind: 'doc', id: 'year4/adc/lecture-4-5.mdx', label: '4-5 信道编码与错误控制' },
          { kind: 'doc', id: 'year4/adc/lecture-6-7.mdx', label: '6-7 双工、复用与多址' },
          { kind: 'doc', id: 'year4/adc/lecture-8.mdx', label: '8 线路编码' },
          { kind: 'doc', id: 'year4/adc/lecture-9.mdx', label: '9 无线接入网' },
          { kind: 'doc', id: 'year4/adc/lecture-11.mdx', label: '11 解调与检测' },
          { kind: 'doc', id: 'year4/adc/lecture-12.mdx', label: '12 误码性能' },
          { kind: 'doc', id: 'year4/adc/lecture-13.mdx', label: '13 眼图与脉冲成形' },
          { kind: 'doc', id: 'year4/adc/lecture-14.mdx', label: '14 信道均衡' },
          { kind: 'doc', id: 'year4/adc/lecture-15.mdx', label: '15 正交频分复用' },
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
          { kind: 'doc', id: 'year4/cc/lecture-1.md', label: '1 编码理论导论' },
          { kind: 'doc', id: 'year4/cc/lecture-2.md', label: '2 检错、纠错与译码' },
          { kind: 'doc', id: 'year4/cc/lecture-3.md', label: '3 有限域' },
          { kind: 'doc', id: 'year4/cc/lecture-4-1.md', label: '4-1 线性码基础' },
          { kind: 'doc', id: 'year4/cc/lecture-4-2.md', label: '4-2 生成矩阵、校验矩阵与等价码' },
          { kind: 'doc', id: 'year4/cc/lecture-4-3.md', label: '4-3 线性码的编码与译码' },
          { kind: 'doc', id: 'year4/cc/lecture-5-1.md', label: '5-1 码的界与典型码' },
          { kind: 'doc', id: 'year4/cc/lecture-5-2.md', label: '5-2 低冗余非线性码' },
          { kind: 'doc', id: 'year4/cc/lecture-6.md', label: '6 码的构造' },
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
            label: '第 1 部分 信号，系统与傅里叶',
            children: [
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-1-introduction.md', label: '1 课程简介' },
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-2-review-of-signals-and-systems.md', label: '2 信号与系统回顾' },
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-3-lti-systems-and-fourier-transform.md', label: '3 LTI 系统与傅里叶变换' },
              { kind: 'doc', id: 'year3/cps/part-1/cps-lecture-4-baseband-and-passband-signals.md', label: '4 基带与通带信号' },
            ],
          },
          {
            kind: 'group',
            id: 'part-2-模拟幅度调制',
            label: '第 2 部分 模拟幅度调制',
            children: [
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-6-dsb-sc-amplitude-modulation.md', label: '6 DSB-SC 调幅' },
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-7-conventional-am.md', label: '7 常规调幅' },
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-8-single-sideband-modulation.md', label: '8 单边带调制' },
              { kind: 'doc', id: 'year3/cps/part-2/cps-lecture-9-vestigial-sideband-modulation.md', label: '9 残留边带调制' },
            ],
          },
          {
            kind: 'group',
            id: 'part-3-模拟频率调制',
            label: '第 3 部分 模拟频率调制',
            children: [
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-11-fm-and-pm.md', label: '11 FM 与 PM' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-12-fm-bandwidth-analysis.md', label: '12 FM 带宽分析' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-13-fm-demodulation.md', label: '13 FM 解调' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-14-fm-generation.md', label: '14 FM 生成' },
              { kind: 'doc', id: 'year3/cps/part-3/cps-lecture-15-practice-problems.md', label: '15 练习题' },
            ],
          },
          {
            kind: 'group',
            id: 'part-4-数字调制',
            label: '第 4 部分 数字调制',
            children: [
              { kind: 'doc', id: 'year3/cps/part-4/cps-lecture-16-17-analogue-to-digital-conversion.md', label: '16-17 模数转换' },
              { kind: 'doc', id: 'year3/cps/part-4/cps-lecture-18-digital-modulation.md', label: '18 数字调制' },
              { kind: 'doc', id: 'year3/cps/part-4/cps-lecture-19-noise-in-digital-modulation.md', label: '19 数字调制中的噪声' },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: 'legacy',
        label: '旧版归档',
        children: [
          { kind: 'doc', id: 'year3/cps/legacy/mindmap.md', label: '调制技术思维导图' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-6-amplitude-modulation-dsb-sc.md', label: '6 抑制载波双边带调幅' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-7-amplitude-modulation-dsb-wc.md', label: '7 常规调幅' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-8-amplitude-modulation-ssb.md', label: '8 单边带调制' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-9-amplitude-modulation-vsb.md', label: '9 残留边带调制' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-11-fm-and-pm.md', label: '11 调频与调相' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-12-fm-bandwidth-analysis.md', label: '12 调频带宽分析' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-13-fm-demodulation.md', label: '13 调频解调' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-14-fm-generation.md', label: '14 调频信号的产生' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-16-&-17-analog-to-digital-conversion.md', label: '16-17 模数转换' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-18-digital-modulation-in-awgn-channel.md', label: '18 高斯白噪声信道中的数字调制' },
          { kind: 'doc', id: 'year3/cps/legacy/cps-lecture-19-noise-in-digital-modulation.md', label: '19 数字调制中的噪声' },
          { kind: 'doc', id: 'year3/cps/legacy/index.mdx', label: '旧版讲义索引' },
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
        label: '信息论基础 IT',
        children: [
          { kind: 'doc', id: 'year3/it/it-lecture-2.mdx', label: '2 离散信息源与自信息' },
          { kind: 'doc', id: 'year3/it/it-lecture-3.mdx', label: '3 离散信息源的熵' },
          { kind: 'doc', id: 'year3/it/it-lecture-4.mdx', label: '4 多符号平稳信源' },
          { kind: 'doc', id: 'year3/it/it-lecture-5.mdx', label: '5 Markov 信源与冗余' },
          { kind: 'doc', id: 'year3/it/it-lecture-6.mdx', label: '6 无损信源编码' },
          { kind: 'doc', id: 'year3/it/it-lecture-7.mdx', label: '7 互自信息与互信息' },
          { kind: 'doc', id: 'year3/it/it-lecture-8.mdx', label: '8 离散信道容量' },
          { kind: 'doc', id: 'year3/it/it-lecture-9.mdx', label: '9 信道编码' },
          { kind: 'doc', id: 'year3/it/it-lecture-10.mdx', label: '10 连续信息源与信道容量' },
          { kind: 'doc', id: 'year3/it/it-lecture-11.mdx', label: '11 数据率失真理论' },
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
        label: '人工智能与机器学习 AIML',
        children: [
          {
            kind: 'group',
            id: '进化计算-evolutionary-computation',
            label: '进化计算',
            children: [
              { kind: 'doc', id: 'year3/aiml/ec-lecture-1.md', label: '1 优化' },
              { kind: 'doc', id: 'year3/aiml/ec-lecture-2.md', label: '2 遗传算法 GA' },
              { kind: 'doc', id: 'year3/aiml/ec-lecture-3.md', label: '3 受约束优化' },
              { kind: 'doc', id: 'year3/aiml/ec-lecture-4.md', label: '4 组合优化 CO' },
            ],
          },
          {
            kind: 'group',
            id: '机器学习-machine-learning',
            label: '机器学习',
            children: [
              { kind: 'doc', id: 'year3/aiml/ml-lecture-2.md', label: '2 机器学习基础' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-3-part-i.md', label: '3 I 模型训练基础' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-3-part-ii.md', label: '3 II 数据准备' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-4-part-i.md', label: '4 I 特征选择' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-4-part-ii.md', label: '4 II 降维' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-5.md', label: '5 支持向量机 SVM' },
              { kind: 'doc', id: 'year3/aiml/ml-lecture-6.md', label: '6 神经网络 ANN' },
            ],
          },
        ],
      },
      {
        kind: 'group',
        id: 'extra',
        label: '附加资料',
        children: [
          { kind: 'doc', id: 'year3/aiml/特征选择方法对比表.md' },
          { kind: 'doc', id: 'year3/aiml/特征选择vs降维区别.md', label: '特征选择与降维的区别' },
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
            label: '第 1 单元 离散时间信号与系统',
            children: [
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-2.md', label: '2 时域离散时间信号' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-3-i.md', label: '3 I 频域离散时间信号 上' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-3-ii.md', label: '3 II 频域离散时间信号 下' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-4.md', label: '4 离散时间系统' },
            ],
          },
          {
            kind: 'group',
            id: 'block-2-离散变换',
            label: '第 2 单元 离散变换',
            children: [
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-5.md', label: '5 离散傅里叶变换 DFT' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-6.md', label: '6 Z 变换' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-7.md', label: '7 变换域中的离散 LTI 系统' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-11.md', label: '11 快速傅里叶变换 FFT' },
            ],
          },
          {
            kind: 'group',
            id: 'block-3-数字滤波器设计',
            label: '第 3 单元 数字滤波器设计',
            children: [
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-8.md', label: '8 数字滤波器架构' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-9.md', label: '9 IIR 数字滤波器设计' },
              { kind: 'doc', id: 'year3/dsp/dsp-chapter-10.md', label: '10 FIR 数字滤波器设计' },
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
            label: '第 1 部分 电场',
            children: [
              { kind: 'doc', id: 'year3/emft/emft-chapter-2.md', label: '2 矢量分析' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-3-p-i.mdx', label: '3 I 静电场 (上)' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-3-p-ii.mdx', label: '3 II 静电场 (下)' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-4.mdx', label: '4 静电场问题求解' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-5.mdx', label: '5 恒定电流' },
            ],
          },
          {
            kind: 'group',
            id: 'part-ii-磁场与电磁波',
            label: '第 2 部分 磁场与电磁波',
            children: [
              { kind: 'doc', id: 'year3/emft/emft-chapter-6.mdx', label: '6 静磁场' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-7.mdx', label: '7 时变场与 Maxwell 方程组' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-8-p-i.mdx', label: '8 I 平面电磁波 (上)' },
              { kind: 'doc', id: 'year3/emft/emft-chapter-8-p-ii.mdx', label: '8 II 平面电磁波 (下)' },
            ],
          },
          {
            kind: 'group',
            id: 'extra-复习',
            label: '复习',
            children: [
              { kind: 'doc', id: 'year3/emft/efmt-extra-1.mdx', label: '1 公式复习' },
              { kind: 'doc', id: 'year3/emft/efmt-extra-2.mdx', label: '2 概念复习' },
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
            label: '第 1 部分 半导体器件',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-1-introduction.mdx', label: '1 导论' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-2-electronic-communications.mdx', label: '2 电子通信' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-2b-semiconductors-basics.mdx', label: '2b 半导体基础' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-3-4-transistors.mdx', label: '3-4 晶体管' },
              { kind: 'doc', id: 'year3/ccd/part-1/ccd-lecture-5-6-amplifiers.mdx', label: '5-6 放大器' },
            ],
          },
          {
            kind: 'group',
            id: 'part-2-—-通信电路基础',
            label: '第 2 部分 通信电路基础',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-7-mixers.mdx', label: '7 混频器' },
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-8-lc-circuits-and-matching-networks.mdx', label: '8 LC 电路与匹配网络' },
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-9-oscillators.mdx', label: '9 振荡器' },
              { kind: 'doc', id: 'year3/ccd/part-2/ccd-lecture-10-revision.mdx', label: '10 复习回顾' },
            ],
          },
          {
            kind: 'group',
            id: 'part-3-—-调制与天线',
            label: '第 3 部分 调制与天线',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-11-12-amplitude-modulation.mdx', label: '11-12 幅度调制' },
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-13-single-sideband-communication-ssb.mdx', label: '13 单边带通信' },
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-14-frequency-modulation-and-phase-modulation.mdx', label: '14 FM与PM' },
              { kind: 'doc', id: 'year3/ccd/part-3/ccd-lecture-15-antennas-in-a-circuit.mdx', label: '15 天线' },
            ],
          },
          {
            kind: 'group',
            id: 'part-4-—-pll、rf-接收机与数模转换',
            label: '第 4 部分 PLL、RF 接收机与数模转换',
            children: [
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-16-phase-locked-loop-pll.mdx', label: '16 锁相环' },
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-17-rf-receivers.mdx', label: '17 射频接收机' },
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-18-digital-to-analog-conversion.mdx', label: '18 数模转换' },
              { kind: 'doc', id: 'year3/ccd/part-4/ccd-lecture-19-20-adc-and-converter-errors.mdx', label: '19-20 模数转换与转换误差' },
            ],
          },
          {
            kind: 'group',
            id: '复习-review',
            label: '复习',
            children: [
              { kind: 'doc', id: 'year3/ccd/review/review-1.mdx', label: '1 考试分析与复习重点' },
              { kind: 'doc', id: 'year3/ccd/review/review-2.mdx', label: '2 电路图与框图总整理' },
              { kind: 'doc', id: 'year3/ccd/review/review-3.mdx', label: '3 公式总整理' },
              { kind: 'doc', id: 'year3/ccd/review/review-4.md', label: '4 概念总整理' },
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
            label: '第 1 单元 项目管理',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-1.md', label: '1 项目简介与项目经理角色' },
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-2.md', label: '2 项目范围与进度管理' },
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-3.md', label: '3 项目成本与资源管理' },
              { kind: 'doc', id: 'year3/epmf/block-1/lecture-4.md', label: '4 项目沟通与风险管理' },
              { kind: 'doc', id: 'year3/epmf/block-1/block-1-examples.md', label: '第 1 单元例题' },
              { kind: 'doc', id: 'year3/epmf/block-1/mindmap.mdx', label: '思维导图' },
            ],
          },
          {
            kind: 'group',
            id: 'block-2-面向制造的设计',
            label: '第 2 单元 面向制造的设计',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-5.md', label: '5 DFM 导论与可持续设计' },
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-6.md', label: '6 质量控制与质量成本' },
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-7.md', label: '7 稳健制造设计' },
              { kind: 'doc', id: 'year3/epmf/block-2/lecture-8.md', label: '8 六西格玛与过程能力' },
              { kind: 'doc', id: 'year3/epmf/block-2/block-2-examples.md', label: '第 2 单元例题' },
              { kind: 'doc', id: 'year3/epmf/block-2/mindmap.mdx', label: '思维导图' },
            ],
          },
          {
            kind: 'group',
            id: 'block-3-工程经济学',
            label: '第 3 单元 工程经济学',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-9.md', label: '9 工程经济学导论' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-10.md', label: '10 自制或外购决策' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-11.md', label: '11 盈亏平衡分析' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-12.md', label: '12 外包决策' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-13-part-1.md', label: '13 I 贴现现金流' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-13-part-2.md', label: '13 II 资本支出、运营支出与总拥有成本' },
              { kind: 'doc', id: 'year3/epmf/block-3/lecture-13-2-extended-version.md', label: '13 II 财务报表与支出分类（拓展）' },
              { kind: 'doc', id: 'year3/epmf/block-3/mindmap.mdx', label: '思维导图' },
            ],
          },
          {
            kind: 'group',
            id: 'block-4-公司管理',
            label: '第 4 单元 公司管理',
            children: [
              { kind: 'doc', id: 'year3/epmf/block-4/lecture-14.md', label: '14 公司是什么' },
              { kind: 'doc', id: 'year3/epmf/block-4/lecture-15.md', label: '15 公司结构' },
              { kind: 'doc', id: 'year3/epmf/block-4/lecture-16.md', label: '16 公司战略与工程职业' },
              { kind: 'doc', id: 'year3/epmf/block-4/mindmap.mdx', label: '思维导图' },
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
        label: '微电子系统 MS',
        children: [
          {
            kind: 'group',
            id: 'ms-review-notes',
            label: '复习笔记',
            children: [
              { kind: 'doc', id: 'early/ms/b4p3.md', label: '9 串行通信与 UART' },
              { kind: 'doc', id: 'early/ms/b4p1.md', label: '10 SPI 接口' },
              { kind: 'doc', id: 'early/ms/b4p2.md', label: '11 I2C 通信协议' },
              { kind: 'doc', id: 'early/ms/b4p4.md', label: '12 中断、计时器与任务' },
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
            label: '第 4 周',
            children: [
              { kind: 'doc', id: 'early/cad/lecture2.md', label: '2 电源与基本信号' },
            ],
          },
          {
            kind: 'group',
            id: 'week-8',
            label: '第 8 周',
            children: [
              { kind: 'doc', id: 'early/cad/lecture5.md', label: '5 节点分析法与超节点' },
              { kind: 'doc', id: 'early/cad/lecture6.md', label: '6 网孔分析法与超网孔' },
            ],
          },
          {
            kind: 'group',
            id: 'week-10',
            label: '第 10 周',
            children: [
              { kind: 'doc', id: 'early/cad/lecture7.md', label: '7 叠加原理与电源变换' },
              { kind: 'doc', id: 'early/cad/lecture8.md', label: '8 戴维南定理' },
              { kind: 'doc', id: 'early/cad/lecture9.md', label: '9 诺顿定理与最大功率传输' },
            ],
          },
          {
            kind: 'group',
            id: 'week-12',
            label: '第 12 周',
            children: [
              { kind: 'doc', id: 'early/cad/lecture10.md', label: '10 电容器' },
              { kind: 'doc', id: 'early/cad/lecture11.md', label: '11 电感器' },
              { kind: 'doc', id: 'early/cad/lecture12.md', label: '12 RC 电路' },
            ],
          },
          {
            kind: 'group',
            id: 'week-14',
            label: '第 14 周',
            children: [
              { kind: 'doc', id: 'early/cad/lecture13.md', label: '13 RL 电路' },
              { kind: 'doc', id: 'early/cad/lecture14.md', label: '14 RLC 电路' },
              { kind: 'doc', id: 'early/cad/lecture15.md', label: '15 交流电路' },
            ],
          },
          {
            kind: 'group',
            id: 'week-16',
            label: '第 16 周',
            children: [
              { kind: 'doc', id: 'early/cad/lecture16.md', label: '16 一阶滤波器' },
              { kind: 'doc', id: 'early/cad/lecture17.md', label: '17 二阶滤波器' },
              { kind: 'doc', id: 'early/cad/lecture18.md', label: '18 运算放大器' },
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
          { kind: 'doc', id: 'early/ep/lecture1.md', label: '1 介绍' },
          { kind: 'doc', id: 'early/ep/lecture2.md', label: '2 ARM 处理器与接口' },
          { kind: 'doc', id: 'early/ep/lecture3.md', label: '3 汇编语言与机器语言' },
          { kind: 'doc', id: 'early/ep/lecture4.md', label: '4 嵌入式系统开发周期' },
          { kind: 'doc', id: 'early/ep/lecture5.md', label: '5 测试与调试 I' },
          { kind: 'doc', id: 'early/ep/lecture6.md', label: '6 测试与调试 II' },
          { kind: 'doc', id: 'early/ep/lecture7.md', label: '7 模数转换器与中断' },
          { kind: 'doc', id: 'early/ep/lecture7_fix.md', label: '7 模数转换器工作原理（修订）' },
          { kind: 'doc', id: 'early/ep/lecture8.md', label: '8 数模转换器' },
          { kind: 'doc', id: 'early/ep/lecture9.md', label: '9 I2C 总线' },
          { kind: 'doc', id: 'early/ep/lecture10.md', label: '10 SPI 接口' },
          { kind: 'doc', id: 'early/ep/lecture11.md', label: '11 模块化编程' },
          { kind: 'doc', id: 'early/ep/lecture12.md', label: '12 低功耗嵌入式系统' },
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
