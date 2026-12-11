---
lastUpdated: 2026-12-11T14:14:50+08:00
---

# 13 Eye Diagram and Pulse Shaping

<LyricCover
  image="Lecture 13.attachments/1796969607883.jpg"
  title="10:15 Saturday Night"
  artist="The Cure"
  lang="en"
  qq-url="https://y.qq.com/n/ryqq/songDetail/003VyThL2ZBXFJ"
  netease-url="https://music.163.com/song?id=21970512"
>
  <LyricLine
    original="Drip drip drip drip drip drip drip"
    translation="滴答 滴答 滴答 滴答"
  />
  <LyricLine
    original="Drip drip drip drip drip drip drip"
    translation="滴答 滴答 滴答 滴答"
  />
</LyricCover>

## 章节目录

- [13-1 眼图原理与形成机制 Eye Diagram Principle and Formation](#_13-1-眼图原理与形成机制-eye-diagram-principle-and-formation)
  - [13-1-1 眼图的引入与构造方法 Motivation and Construction](#_13-1-1-眼图的引入与构造方法-motivation-and-construction)
- [13-2 眼图参数与信号质量评估 Eye Diagram Measurements](#_13-2-眼图参数与信号质量评估-eye-diagram-measurements)
  - [13-2-1 核心眼图指标 Core Eye Metrics](#_13-2-1-核心眼图指标-core-eye-metrics)
  - [13-2-2 抖动、电压摆幅与转换时间 Jitter, Voltage Swing and Transition Time](#_13-2-2-抖动、电压摆幅与转换时间-jitter-voltage-swing-and-transition-time)
- [13-3 码间干扰与奈奎斯特带宽 ISI and Nyquist Bandwidth](#_13-3-码间干扰与奈奎斯特带宽-isi-and-nyquist-bandwidth)
  - [13-3-1 带宽与 ISI 矛盾及理想低通方案 Bandwidth-ISI Trade-off and Ideal LPF](#_13-3-1-带宽与-isi-矛盾及理想低通方案-bandwidth-isi-trade-off-and-ideal-lpf)
  - [13-3-2 理想 sinc 脉冲的工程缺陷 Practical Limitations of Sinc Pulses](#_13-3-2-理想-sinc-脉冲的工程缺陷-practical-limitations-of-sinc-pulses)
- [13-4 升余弦成形滤波器 Raised Cosine Filter](#_13-4-升余弦成形滤波器-raised-cosine-filter)
  - [13-4-1 频率响应、冲激响应与滚降系数 Responses and Roll-off Factor](#_13-4-1-频率响应、冲激响应与滚降系数-responses-and-roll-off-factor)
  - [13-4-2 时域截断与定时误差容限 Truncation and Timing Robustness](#_13-4-2-时域截断与定时误差容限-truncation-and-timing-robustness)
- [13-5 根升余弦滤波器与工程应用 Root Raised Cosine Filter and Applications](#_13-5-根升余弦滤波器与工程应用-root-raised-cosine-filter-and-applications)
  - [13-5-1 匹配滤波与零 ISI 的联合实现 Joint Matched Filtering and Zero ISI](#_13-5-1-匹配滤波与零-isi-的联合实现-joint-matched-filtering-and-zero-isi)
- [13-6 本章小结 Summary](#_13-6-本章小结-summary)

## 13-1 眼图原理与形成机制 Eye Diagram Principle and Formation

### 13-1-1 眼图的引入与构造方法 Motivation and Construction

实际接收波形同时叠加了随机噪声、定时抖动与码间干扰（ISI），逐个符号检查长时域波形难以快速把握链路整体健康状态。工程上需要一种直观的时域综合诊断工具，将海量符号波形的统计畸变特征浓缩在一幅图形之中，由此引入眼图。

:::: definition 眼图 Eye Diagram
**眼图 Eye Diagram**（又称眼状图 Eye Pattern）是将大量连续数字信号波形按单个符号周期反复叠加显示在示波器屏幕上形成的图形，用于定性与定量评估接收信号质量。
::::

构造眼图需使用**采样示波器 Sampling Oscilloscope**，以单个数据比特的**单位间隔 Unit Interval, UI** 为触发分辨率，将连续采集的波形片段不断重叠在同一时间窗口内，使所有可能的高低电平跳变组合同时显现。对于二进制信号，连续 $3$ 个比特的跳变共有 $2^3 = 8$ 种基本组合（`000`、`001`、`010`、`011`、`100`、`101`、`110`、`111`），将这 $8$ 条波形轨迹叠加后，图形中央即呈现酷似眼睛的张开空白区域。

在理想无噪声、无 ISI 情形下，所有同类轨迹完全重合，眼图边界清晰锐利；当信道引入噪声、抖动或 ISI 时，迹线变粗分散、中央张开区域收缩甚至闭合。据此可直观估计系统的信噪比与误比特率。

## 13-2 眼图参数与信号质量评估 Eye Diagram Measurements

### 13-2-1 核心眼图指标 Core Eye Metrics

从标准眼图中可直接读取四项决定检测性能的关键几何量：

![alt text](<Lecture 13.attachments/eye-diagram-measurements.png>)

| 参数符号 | 物理含义 | 图示读取特征 |
| :---: | --- | --- |
| $D_A$ | **由 ISI 引起的幅度失真 Distortion Caused by ISI** | 最佳采样时刻处最高迹线与最低迹线偏离理想电平的垂直压缩量 |
| $J_T$ | **定时抖动 Timing Jitter** | 波形跨越判决门限（过零点）处水平方向的时间离散宽度 |
| $M_N$ | **噪声余量 Noise Margin** | 最佳采样时刻处眼图内边缘距判决门限的垂直张开高度 |
| $S_T$ | **对定时误差的敏感度 Sensitivity to Timing Errors** | 眼图在最佳采样点附近随时间偏移而闭合的速率（斜率越陡越敏感） |

据此可确定接收机判决策略，将**最佳采样时刻 Optimum Sampling Time** 选在眼图垂直张开最大处（通常位于 UI 中央）以使噪声余量 $M_N$ 最大，并将**判决门限**置于高低电平中点。

---

### 13-2-2 抖动、电压摆幅与转换时间 Jitter, Voltage Swing and Transition Time

除上述四个经典参数外，高速电路与通信测试还从眼图中定量提取三类电气指标：

- **抖动 Jitter**：衡量电平跳变时刻相对理想周期位置的方差。理论零抖动时所有跳变边沿完美重合；存在抖动时跳变提前或滞后，眼图交叉点边缘变粗。总抖动由**随机抖动 Random Jitter, RJ** 与**确定性抖动 Deterministic Jitter, DJ** 组成，其中 DJ 主要源于 PCB 走线损耗以及不同高低电平数据图样组合引发的码型相关失真；
- **电压摆幅 Voltage Swing**：直观观测高电平 $V_{\mathrm{OH}}$、低电平 $V_{\mathrm{OL}}$（差分信号还包括差分输出电压 $V_{\mathrm{OD}}$），并区分两个高度量：
  - **眼高 Eye Height**：眼图中央垂直方向的实际空白张开高度；
  - **眼幅度 Eye Amplitude**：高电平 `1` 与低电平 `0` 均值之间的总垂直间距；
- **转换时间与眼宽 Transition Time and Eye Width**：上升沿与下降沿的斜率反映信号转换快慢。物理电路不存在瞬时 $90^\circ$ 零上升时间；上升/下降时间越短、边沿越陡峭，信号处于稳定有效电平的时间越长，对应的**眼宽 Eye Width**（允许无误采样的水平时间窗口）越大。

当信道中叠加的 AWGN 方差增大（例如由 $0$ 增至 $0.1$ 再增至 $0.5$）时，眼图迹线剧烈发散，眼高与眼宽同步急剧萎缩，误码率随之飙升。

## 13-3 码间干扰与奈奎斯特带宽 ISI and Nyquist Bandwidth

### 13-3-1 带宽与 ISI 矛盾及理想低通方案 Bandwidth-ISI Trade-off and Ideal LPF

脉冲成形旨在解决数字传输中一对根本的工程矛盾：

- 业务端追求**高数据速率**以传输更多信息；
- 信道端追求**窄占用带宽**以容纳更多用户、减少邻道干扰并抑制带内噪声。

然而，由傅里叶变换的时频反比关系可知，若信道或滤波器带宽过窄，时域脉冲必然展宽，前后符号的拖尾叠加至当前符号的采样点，直接形成**码间干扰 ISI**。若要彻底消除采样时刻的码间干扰，合成脉冲波形 $h(t)$ 在所有符号采样点 $t = nT$ 上必须满足**奈奎斯特零 ISI 条件 Nyquist Zero-ISI Criterion**：

$$
h(nT) =
\begin{cases}
1, & n = 0, \\
0, & n \neq 0.
\end{cases}
$$

满足上述条件且占用带宽最小的理论极限方案是频域呈矩形的**理想低通滤波器 Ideal Low-Pass Filter, ILPF**，其时频傅里叶变换对为

$$
\mathrm{sinc}{\left( \frac{t}{T} \right)} \;\longleftrightarrow\; T\,\mathrm{rect}{\left( \frac{f}{1/T} \right)}.
$$

由此得到无码间干扰地传输符号速率 $R_s = 1/T$ 所需的理论最小基带带宽，称为**奈奎斯特带宽 Nyquist Bandwidth**：

$$
\boxed{
B_{\min} = f_c = \frac{1}{2T} = \frac{R_s}{2}.
}
$$

脉冲成形中压缩频谱宽度虽能提升频谱效率，但会拉长时域拖尾并增加 ISI 风险与实现难度；反之亦然。

---

### 13-3-2 理想 sinc 脉冲的工程缺陷 Practical Limitations of Sinc Pulses

尽管理想低通对应的 $\mathrm{sinc}{(t/T)}$ 脉冲达到了理论最小带宽 $R_s/2$，但存在两项致命缺陷使其无法直接用于实际系统：

- **物理不可实现**：时域波形无限长（非因果），频域过渡带宽度为零（垂直陡峭截止），实际电路与有限长数字滤波器均无法构造；
- **对定时误差极度敏感**：$\mathrm{sinc}{(t/T)}$ 的旁瓣拖尾按 $1/t$ 缓慢衰减；一旦接收端采样时钟偏离理想时刻 $nT$，所有相邻符号的过零点同时错位，缓慢衰减的拖尾叠加会立刻产生严重的码间干扰。

## 13-4 升余弦成形滤波器 Raised Cosine Filter

### 13-4-1 频率响应、冲激响应与滚降系数 Responses and Roll-off Factor

为克服理想低通脉冲难以实现且对定时抖动极度敏感的缺陷，工程上适度放宽频域过渡带（允许占用略高于奈奎斯特带宽的额外带宽），构造频谱平滑滚降、时域拖尾快速衰减且依然严格满足零 ISI 过零条件的成形滤波器——升余弦滤波器。

:::: definition 升余弦滤波器 Raised Cosine Filter
**升余弦滤波器 Raised Cosine Filter, RC** 是一类属于奈奎斯特零 ISI 族的实用成形滤波器，其频率响应由通带平顶经余弦形过渡带平滑滚降至零：

$$
H(f) =
\begin{cases}
T, & 0 \le \lvert f \rvert \le \dfrac{1 - r}{2T}, \\[8pt]
\dfrac{T}{2} \left\{ 1 + \cos{\left[ \dfrac{\pi T}{r} \left( \lvert f \rvert - \dfrac{1 - r}{2T} \right) \right]} \right\}, & \dfrac{1 - r}{2T} \le \lvert f \rvert \le \dfrac{1 + r}{2T}, \\[10pt]
0, & \lvert f \rvert > \dfrac{1 + r}{2T}.
\end{cases}
$$
::::

其对应的时域冲激响应为

$$
h(t) = \frac{\sin{(\pi t / T)}}{\pi t / T} \cdot \frac{\cos{(\pi r t / T)}}{1 - (2 r t / T)^2}
= \mathrm{sinc}{\left( \frac{t}{T} \right)} \cdot \frac{\cos{(\pi r t / T)}}{1 - 4 r^2 t^2 / T^2}.
$$

式中参数 $r$（部分文献与课件图例亦记作 $\beta$）称为**滚降系数 Roll-off Factor**，定义为过渡带额外扩展带宽与奈奎斯特带宽 $W_0 = \dfrac{1}{2T} = \dfrac{R_s}{2}$ 之比：

$$
r = \frac{W - W_0}{W_0},
\qquad
0 \le r \le 1.
$$

由 $H(f) = 0$（$\lvert f \rvert > \dfrac{1 + r}{2T}$）直接得到升余弦滤波器的绝对基带占用带宽：

$$
\boxed{
B = W = (1 + r) f_c = \frac{1 + r}{2T} = \frac{R_s}{2}(1 + r).
}
$$

![alt text](<Lecture 13.attachments/raised-cosine-curves.png>)

如上图频域与时域曲线对比所示：

- 当 $r = 0$ 时，升余弦滤波器退化为理想矩形低通滤波器，带宽最小（$B = R_s/2$），但时域旁瓣振荡最大；
- 当 $r = 1$ 时，带宽扩展至奈奎斯特带宽的两倍（$B = R_s$），频谱过渡最平缓，时域旁瓣几乎完全消失；
- 对于任意 $0 \le r \le 1$，$h(t)$ 中的 $\mathrm{sinc}{(t/T)}$ 因子保证波形在所有非零整数倍采样点 $t = \pm T, \pm 2T, \dots$ 处严格过零，因而理想采样时刻无任何 ISI。

> [!NOTE]
> 当 $r > 0$ 时，$h(t)$ 冲激响应分母多出 $t^2$ 因子，使拖尾幅度衰减速率由理想 $\mathrm{sinc}$ 的 $1/t$ 加快至 $1/t^3$，这是升余弦滤波器可截断实现且大幅增强定时误差容限的数学根源。

:::: stem L13-E1
某基带通信系统的符号速率为 $R_s = 1\,\mathrm{Mbaud}$，采用升余弦脉冲成形。分别求滚降系数 $r = 0$ 与 $r = 0.35$ 时的基带占用带宽，并说明引入滚降的工程折中。
::::

:::: solution
当 $r = 0$（理想奈奎斯特低通）时，所需理论最小基带带宽为

$$
B_{r = 0} = \frac{R_s}{2} = \frac{1\,\mathrm{MHz}}{2} = 500\,\mathrm{kHz}.
$$

当 $r = 0.35$ 时，代入升余弦带宽公式：

$$
B_{r = 0.35} = \frac{R_s}{2}(1 + r) = 500\,\mathrm{kHz} \times (1 + 0.35) = 675\,\mathrm{kHz}.
$$

引入 $r = 0.35$ 的滚降使占用带宽增加了 $35\%$，借此换取滤波器物理可实现性、时域拖尾快速衰减以及更高的定时误差容限。
::::

---

### 13-4-2 时域截断与定时误差容限 Truncation and Timing Robustness

严格意义上，升余弦冲激响应 $h(t)$ 在时域仍向正负无穷延伸；但由于 $r > 0$ 时旁瓣能量衰减极快，实际数字实现只需将 $h(t)$ 截断在有限窗口 $[-3T, 3T]$ 内即可获得极高精度的近似响应。

滚降系数 $r$ 越大，时域旁瓣越小、眼图水平张开越宽，系统对采样定时误差的鲁棒性越强，代价是频谱效率按 $1/(1 + r)$ 比例下降。

## 13-5 根升余弦滤波器与工程应用 Root Raised Cosine Filter and Applications

### 13-5-1 匹配滤波与零 ISI 的联合实现 Joint Matched Filtering and Zero ISI

实际数字收发系统既希望接收端使用**匹配滤波器**以最大化 AWGN 输出信噪比，又希望发射滤波器与接收滤波器级联后的总响应满足**升余弦零 ISI 条件**。若把完整升余弦滤波器全部放在发射端或接收端，就无法同时实现匹配滤波，因此工程上将升余弦响应均分至发射与接收两侧。

设发射滤波器频率响应为 $H(f)$。根据第 11 讲匹配滤波原理，最优接收滤波器应取其复共轭 $H^*(f)$，两者级联后的等效总频率响应为

$$
H_e(f) = H(f) H^*(f) = \left| H(f) \right|^2.
$$

为使级联响应 $H_e(f)$ 恰好等于升余弦滤波器响应，只需令收发两端的滤波器幅频特性均取升余弦响应的平方根：

$$
\boxed{
H(f) = \sqrt{H_e(f)}.
}
$$

:::: definition 根升余弦滤波器 Root Raised Cosine Filter
**根升余弦滤波器 Root Raised Cosine Filter, RRC** 是幅频响应等于升余弦滤波器频率响应平方根的成形滤波器，成对部署于发射端与接收端，可同时实现最大输出信噪比（匹配滤波）与级联零码间干扰。
::::

经典无线通信标准中的脉冲成形工程选型如下：

- **美国数字蜂窝系统 IS-54 / IS-136**：采用滚降系数 $r = 0.35$ 的根升余弦成形滤波器；
- **IS-95（CDMA）**：采用与标准升余弦滚降波形略有差异的定制成形脉冲；
- **欧洲 GSM**：采用高斯成形脉冲（Gaussian-Shaped Pulse），频谱旁瓣衰减更紧凑，代价是引入少量受控 ISI。

## 13-6 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 眼图四大核心参数 | $D_A$（ISI 失真）、$J_T$（定时抖动）、$M_N$（噪声余量）、$S_T$（定时误差敏感度） | 最佳采样点选眼图垂直张开最大处 |
| 奈奎斯特零 ISI 条件与最小带宽 | $h(nT) = \delta[n]$；$B_{\min} = \dfrac{R_s}{2} = \dfrac{1}{2T}$ | 理想低通对应 $\mathrm{sinc}{(t/T)}$，不可实现且惧定时误差 |
| 升余弦滚降系数与带宽 | $r = \dfrac{W - W_0}{W_0}$（$0 \le r \le 1$）；$B = \dfrac{R_s}{2}(1 + r)$ | $r$ 越大拖尾衰减越快、抗抖动越强、带宽越宽 |
| 升余弦时域截断 | 实际工程可将冲激响应截断至 $[-3T, 3T]$ | 拖尾按 $1/t^3$ 快速衰减 |
| 根升余弦滤波器（RRC） | $H_e(f) = H(f) H^*(f) \implies H(f) = \sqrt{H_e(f)}$ | 联合实现匹配滤波（最大 SNR）与级联零 ISI |
