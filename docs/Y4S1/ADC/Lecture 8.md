---
lastUpdated: 2026-11-04T21:15:44+08:00
---

# 8 Line Coding

<LyricCover
  image="Lecture 8.attachments/1793871862948.jpg"
  title="人を気取る"
  artist="花譜"
  lang="ja"
  qq-url="https://y.qq.com/n/ryqq/songDetail/002TgsZq1d2LSE"
  netease-url="https://music.163.com/song?id=2026790780"
>
  <LyricLine
    original="人(ひと)を気取(きど)って気取って気取って気取って気取った"
    translation="自命不凡 自命不凡 自命不凡 自命不凡 装了个够"
  />
  <LyricLine
    original="人生(じんせい)を歌(うた)って歌って歌って歌って歌った"
    translation="歌唱人生 歌唱人生 歌唱人生 歌唱人生 唱了个够"
  />
</LyricCover>

## 章节目录

- [8-1 数字基带传输基础 Fundamentals of Digital Baseband Transmission](#_8-1-数字基带传输基础-fundamentals-of-digital-baseband-transmission)
  - [8-1-1 数据电平、信号电平与速率关系 Data Levels, Signal Levels and Rates](#_8-1-1-数据电平、信号电平与速率关系-data-levels-signal-levels-and-rates)
- [8-2 线路编码模型与设计要求 Line Coding Model and Requirements](#_8-2-线路编码模型与设计要求-line-coding-model-and-requirements)
  - [8-2-1 线路编码的数学模型 Mathematical Model of Line Coding](#_8-2-1-线路编码的数学模型-mathematical-model-of-line-coding)
  - [8-2-2 线路编码的三项核心要求 Three Core Requirements](#_8-2-2-线路编码的三项核心要求-three-core-requirements)
- [8-3 常见线路编码方案 Common Line Coding Schemes](#_8-3-常见线路编码方案-common-line-coding-schemes)
  - [8-3-1 基本脉冲波形与单极性码 Basic Pulses and Unipolar Code](#_8-3-1-基本脉冲波形与单极性码-basic-pulses-and-unipolar-code)
  - [8-3-2 极性码 Polar Codes](#_8-3-2-极性码-polar-codes)
  - [8-3-3 双极性码 Bipolar Code](#_8-3-3-双极性码-bipolar-code)
- [8-4 线路编码的功率谱密度 Power Spectral Density of Line Codes](#_8-4-线路编码的功率谱密度-power-spectral-density-of-line-codes)
  - [8-4-1 维纳-辛钦关系与通用求解步骤 Wiener-Khintchine Relation and Procedure](#_8-4-1-维纳-辛钦关系与通用求解步骤-wiener-khintchine-relation-and-procedure)
  - [8-4-2 单极性 NRZ 码的 PSD PSD of Unipolar NRZ](#_8-4-2-单极性-nrz-码的-psd-psd-of-unipolar-nrz)
  - [8-4-3 极性 NRZ 码的 PSD PSD of Polar NRZ](#_8-4-3-极性-nrz-码的-psd-psd-of-polar-nrz)
  - [8-4-4 曼彻斯特码的 PSD PSD of Manchester Code](#_8-4-4-曼彻斯特码的-psd-psd-of-manchester-code)
  - [8-4-5 双极性 NRZ 码的 PSD PSD of Bipolar NRZ](#_8-4-5-双极性-nrz-码的-psd-psd-of-bipolar-nrz)
- [8-5 频谱带宽对比与码型权衡 Spectrum Comparison and Trade-offs](#_8-5-频谱带宽对比与码型权衡-spectrum-comparison-and-trade-offs)
  - [8-5-1 第一零点带宽对比 First-Null Bandwidth Comparison](#_8-5-1-第一零点带宽对比-first-null-bandwidth-comparison)
  - [8-5-2 各类码型的优缺点权衡 Comparison and Trade-offs](#_8-5-2-各类码型的优缺点权衡-comparison-and-trade-offs)
- [8-6 本章小结 Summary](#_8-6-本章小结-summary)

## 8-1 数字基带传输基础 Fundamentals of Digital Baseband Transmission

### 8-1-1 数据电平、信号电平与速率关系 Data Levels, Signal Levels and Rates

在数字基带通信链路中，逻辑二进制比特无法直接沿铜缆或背板传输，必须由编码器映射为电压或电流脉冲波形送入链路，再由接收端解码器恢复出原始比特流。

传输过程中需区分两个电平概念。**数据电平 Data Level** 指表示原始信息所采用的离散取值数（二进制数据为 $2$ 个电平），**信号电平 Signal Level** 指实际物理波形采用的电压取值数 $L$。两者不必相等，多电平信号（$L = 2^k$）允许单个脉冲同时承载 $k$ 个信息比特。

:::: definition 脉冲与脉冲速率 Pulse and Pulse Rate
**脉冲 Pulse** 对应发送一个符号所需的最短时间间隔；**脉冲速率 Pulse Rate**（符号速率 $R_s$）定义为每秒发送的脉冲个数。
::::

比特率 $R_b$ 与脉冲速率 $R_s$ 满足

$$
R_b = R_s \log_2 L = k R_s,
$$

其中 $L = 2^k$ 为信号电平数，$k = \log_2 L$ 为每个符号携带的比特数。

:::: stem L8-E1
某数字基带系统每秒发送 $2400$ 个脉冲，采用 $4$ 电平信号。求该系统的比特率。
::::

:::: solution
信号电平数 $L = 4$，每个脉冲携带的比特数为

$$
k = \log_2 4 = 2\,\mathrm{bit/symbol}.
$$

代入速率关系得

$$
R_b = 2400 \times 2 = 4800\,\mathrm{bit/s}.
$$
::::

## 8-2 线路编码模型与设计要求 Line Coding Model and Requirements

### 8-2-1 线路编码的数学模型 Mathematical Model of Line Coding

与以整块比特为单位添加纠错冗余的信道分组编码不同，基带物理接口需要一种逐比特将逻辑信息转化为适配链路电气特性的物理波形的机制，即线路编码。

:::: definition 线路编码 Line Coding
**线路编码 Line Coding** 是将二进制信息序列逐比特映射为进入信道的基带数字信号波形的过程。
::::

设输入编码器的随机幅度序列为 $\{a_k\}$（每个 $a_k$ 由对应数据比特决定），单个符号的基准脉冲形状为 $f(t)$，符号间隔为 $T_s$，则线路编码器输出的连续时间基带波形表示为

$$
\boxed{
s(t) = \sum_{k = 0}^{\infty} a_k f(t - k T_s).
}
$$

其中：

- $a_k$：第 $k$ 个符号的电压幅度；
- $f(t)$：符号脉冲成形波形；
- $T_s$：符号持续时间（二进制传输时 $T_s = T_b$，$L$ 电平传输时 $T_s = (\log_2 L) T_b$）。

---

### 8-2-2 线路编码的三项核心要求 Three Core Requirements

实际物理传输线并非理想导线，直接用简单的高低电平表示 `1` 和 `0` 会引发时钟失步与直流漂移问题。选择线路编码方案须兼顾三项核心要求：

- **自同步 Self-synchronisation**：接收端能够直接从接收波形的电平跳变中恢复发送时钟。仅当收发两端时钟频率一致且比特边界严格对齐时，接收端采样判决才能正确；若数据中出现长串连续 `1` 或 `0` 导致波形长期不变，时钟提取电路会失步并引发连续误码；
- **低误比特率 Low Probability of Bit Error**：在叠加噪声和信道失真后，波形电平仍易于被判决电路准确区分；
- **合适的频谱特性 Suitable Spectrum for the Channel**：一方面尽量压缩信号占用带宽以适配有限信道带宽；另一方面应避免直流（DC）分量。

> [!IMPORTANT]
> 波形中若正负电压在统计意义上不能相互抵消（或在长连 `1`/连 `0` 期间均值漂移），就会产生非零直流分量。同轴电缆、双绞线、光纤接口及脉冲变压器均会阻断或严重衰减直流成分，导致含直流的信号通过后发生基线漂移与波形失真，从而引发接收误码。

## 8-3 常见线路编码方案 Common Line Coding Schemes

### 8-3-1 基本脉冲波形与单极性码 Basic Pulses and Unipolar Code

线路编码常基于三种基本矩形脉冲形状构建：

![alt text](<Lecture 8.attachments/l8-pulses.png>)

- **不归零脉冲 NRZ（Non-Return to Zero）**：脉冲电平在整个比特周期 $T_b$ 内保持恒定，不回到零电平；
- **归零脉冲 RZ（Return to Zero）**：脉冲在比特周期中点 $T_b/2$ 处强制返回零电平；
- **曼彻斯特脉冲 Manchester Pulse**：在比特周期中点 $T_b/2$ 处发生一次由高到低或由低到高的电平跳变。

**单极性码 Unipolar Code** 是最简单的编码形式，仅用一个非零电平（例如 $+A$ 表示 `1`）和零电平（$0$ 表示 `0`）表示二进制数据。其电路实现最简单、平均发射功率较低，但存在明显非零直流分量，且遇到长串连续 `1` 或 `0` 时完全失去同步跳变。

---

### 8-3-2 极性码 Polar Codes

为消除单极性码固有的直流分量并增大信号电平间距以降低误码率，**极性码 Polar Code** 采用正、负两个对称非零电平（$+A$ 与 $-A$）表示数据。按脉冲形态与跳变规则分为四类：

- **极性不归零电平码 Polar NRZ-L（NRZ-Level）**：电平极性直接代表比特值（$+A$ 表示 `1`，$-A$ 表示 `0`）。虽然消除了等概序列的长期直流分量，但遇到长串 `1` 或长串 `0` 时仍缺少同步跳变；
- **极性不归零反转码 Polar NRZ-I（NRZ-Inverted）**：利用比特起始处电平是否翻转传递信息（电平翻转表示 `1`，保持不变表示 `0`）。该机制解决了长串 `1` 的同步问题，但遇到长串 `0` 时仍无跳变；
- **极性归零码 Polar RZ**：正电平表示 `1`、负电平表示 `0`，且每个比特在 $T_b/2$ 处必归零。每比特均包含强制跳变，自同步性能极佳；但每比特发生两次电平变化，脉冲速率与占用带宽均加倍；
- **曼彻斯特码 Manchester Code**：将同步时钟与数据表示统一于比特中点 $T_b/2$ 的跳变——由正到负（下降沿）表示 `1`，由负到正（上升沿）表示 `0`。在交替序列 `101010` 下跳变较缓，而在长连 `1` 或长连 `0` 时达到最大跳变频率（每 $T_b/2$ 跳变一次），广泛应用于以太网（IEEE 802.3）；
- **差分曼彻斯特码 Differential Manchester Code**：比特中点始终保留跳变专供时钟同步，数据比特由比特区间起始边界是否出现额外跳变决定（起点有跳变表示 `0`，起点无跳变表示 `1`）。对长串 `1` 仅在比特中点跳变，而在长串 `0` 时达到最大跳变频率。

![alt text](<Lecture 8.attachments/l8-schemes.png>)

上图展示了同一二进制序列 `101011100` 在上述各类线路编码下的完整波形对照。

---

### 8-3-3 双极性码 Bipolar Code

曼彻斯特码与 RZ 码虽无直流且同步良好，但付出了带宽加倍的代价。若希望在维持 NRZ 窄带宽的同时彻底消除直流分量并兼顾检错能力，可引入三电平的双极性码。

:::: definition 双极性码 Bipolar Code
**双极性码 Bipolar Code**（又称**传号交替反转码 Alternate Mark Inversion, AMI**）使用 $+A$、$0$、$-A$ 三个电平表示二进制数据，其中 `0` 映射为零电平，`1` 交替映射为 $+A$ 与 $-A$。
::::

由于每个连续的 `1` 严格交替翻转极性，波形正负面积天然抵消、不含直流分量，且其带宽仅为曼彻斯特码的一半。同时，一旦单比特噪声破坏了“相邻两个 `1` 极性相反”的规则，接收端即可直接检出极性违规错误。其主要不足是需要硬件记忆上一个 `1` 的极性，且面对长串连续 `0` 时仍会失去定时同步。

## 8-4 线路编码的功率谱密度 Power Spectral Density of Line Codes

### 8-4-1 维纳-辛钦关系与通用求解步骤 Wiener-Khintchine Relation and Procedure

为定量评估不同线路编码是否含有直流分量以及实际占用多大频谱带宽，需计算随机脉冲序列的**功率谱密度 Power Spectral Density, PSD**。依据**维纳-辛钦关系 Wiener-Khintchine Relation**，基带脉冲序列的功率谱密度由单个脉冲的频谱与幅度序列的自相关函数共同决定：

$$
\boxed{
S(f) = \frac{1}{T_b} \left| X(f) \right|^2 \sum_{n = -\infty}^{\infty} R_A(n) e^{-j 2\pi f n T_b}.
}
$$

其中：

- $X(f)$：单个单位幅度脉冲 $x(t)$ 的傅里叶变换；
- $R_A(n)$：幅度序列的离散自相关函数，定义为

$$
R_A(n) = E\left[ a_k a_{k - n} \right] = \sum_i \left( a_k a_{k - n} \right)_i P_i,
$$

其中 $P_i$ 为乘积 $a_k a_{k - n}$ 取第 $i$ 个可能值的概率。

求解任意线路编码 PSD 均遵循统一的三步流程：

1. 求单个单位脉冲的傅里叶变换 $X(f)$；
2. 结合比特等概假设求幅度序列自相关函数 $R_A(n)$（分别计算 $n = 0$ 与 $n \neq 0$）；
3. 将 $\lvert X(f) \rvert^2$ 与 $R_A(n)$ 代入维纳-辛钦公式化简。

对于居中于 $[-T_b/2, T_b/2]$ 的单位矩形 NRZ 脉冲 $x(t) = 1$（$\lvert t \rvert \le T_b/2$），其傅里叶变换为

$$
\begin{aligned}
X(f) &= \int_{-T_b/2}^{T_b/2} 1 \cdot e^{-j 2\pi f t}\,dt
= \left. \frac{e^{-j 2\pi f t}}{-j 2\pi f} \right|_{-T_b/2}^{T_b/2} \\
&= \frac{e^{j \pi f T_b} - e^{-j \pi f T_b}}{2j \pi f}
= T_b \frac{\sin{(\pi f T_b)}}{\pi f T_b}
= T_b\,\mathrm{sinc}{(f T_b)},
\end{aligned}
$$

其中定义归一化采样函数 $\mathrm{sinc}{(\theta)} = \dfrac{\sin{(\pi\theta)}}{\pi\theta}$。

---

### 8-4-2 单极性 NRZ 码的 PSD PSD of Unipolar NRZ

设信息比特 `0`、`1` 相互独立且等概出现，单极性 NRZ 的幅度取值为 $a_k \in \{A, 0\}$，概率 $P(a_k = A) = P(a_k = 0) = 1/2$。

1. 当 $n = 0$ 时，$R_A(0) = E[a_k^2] = A^2 \cdot \frac{1}{2} + 0^2 \cdot \frac{1}{2} = \dfrac{A^2}{2}$；
2. 当 $n \neq 0$ 时，$(a_k, a_{k-n})$ 四种组合 $(0,0),(0,A),(A,0),(A,A)$ 等概出现（各占 $1/4$），仅 $(A,A)$ 乘积非零，故 $R_A(n) = A^2 \cdot \frac{1}{4} = \dfrac{A^2}{4}$。

综合得自相关函数：

$$
R_A(n) =
\begin{cases}
\dfrac{A^2}{2}, & n = 0, \\[6pt]
\dfrac{A^2}{4}, & n \neq 0.
\end{cases}
$$

将 $R_A(n)$ 拆分为 $\frac{A^2}{4}\delta[n] + \frac{A^2}{4}$ 并代入维纳-辛钦公式：

$$
S(f) = \frac{1}{T_b} \left[ T_b^2\,\mathrm{sinc}^2{(f T_b)} \right] \left( \frac{A^2}{4} + \frac{A^2}{4} \sum_{n = -\infty}^{\infty} e^{-j 2\pi f n T_b} \right).
$$

应用**泊松求和公式 Poisson Summation Formula**：

$$
\sum_{n = -\infty}^{\infty} e^{-j 2\pi f n T_b} = \frac{1}{T_b} \sum_{m = -\infty}^{\infty} \delta\left( f - \frac{m}{T_b} \right),
$$

代入化简得

$$
S(f) = \frac{A^2 T_b}{4}\,\mathrm{sinc}^2{(f T_b)} + \frac{A^2}{4}\,\mathrm{sinc}^2{(f T_b)} \sum_{m = -\infty}^{\infty} \delta\left( f - \frac{m}{T_b} \right).
$$

由于冲激函数仅在 $f = m/T_b$ 处非零，而对一切非零整数 $m$ 均有 $\mathrm{sinc}{(m)} = 0$，仅 $m = 0$ 时 $\mathrm{sinc}{(0)} = 1$ 得以保留，于是单极性 NRZ 码的最终 PSD 为

$$
\boxed{
S(f) = \frac{A^2 T_b}{4}\,\mathrm{sinc}^2{(f T_b)} + \frac{A^2}{4}\,\delta(f).
}
$$

式中第二项 $\frac{A^2}{4}\delta(f)$ 即为直流处的离散功率冲激，直观印证了单极性码含有显著直流分量；连续谱由 $\mathrm{sinc}^2{(f T_b)}$ 主导，第一个正频率零点出现在 $f T_b = 1$，故第一零点带宽为 $B = 1/T_b = R_b$。

---

### 8-4-3 极性 NRZ 码的 PSD PSD of Polar NRZ

极性 NRZ 同样采用矩形脉冲 $X(f) = T_b\,\mathrm{sinc}{(f T_b)}$，幅度等概独立取 $a_k \in \{+A, -A\}$。

1. 当 $n = 0$ 时，$R_A(0) = E[a_k^2] = (-A)^2 \cdot \frac{1}{2} + A^2 \cdot \frac{1}{2} = A^2$；
2. 当 $n \neq 0$ 时，四种等概组合 $(-A,-A),(-A,A),(A,-A),(A,A)$ 的乘积分别为 $+A^2, -A^2, -A^2, +A^2$，期望恰好为零，故 $R_A(n) = 0$。

即

$$
R_A(n) =
\begin{cases}
A^2, & n = 0, \\
0, & n \neq 0.
\end{cases}
$$

代入维纳-辛钦公式，级数仅存 $n = 0$ 一项：

$$
\boxed{
S(f) = A^2 T_b\,\mathrm{sinc}^2{(f T_b)}.
}
$$

极性 NRZ 码不含直流冲激分量，连续谱第一零点同样位于 $f T_b = 1$，第一零点带宽为 $R_b$。

---

### 8-4-4 曼彻斯特码的 PSD PSD of Manchester Code

将曼彻斯特脉冲居中定义在 $[-T_b/2, T_b/2]$ 上，令前半周期 $[-T_b/2, 0)$ 取 $+1$、后半周期 $[0, T_b/2]$ 取 $-1$，其傅里叶变换为

$$
\begin{aligned}
X(f) &= \int_{-T_b/2}^{0} (1) e^{-j 2\pi f t}\,dt + \int_{0}^{T_b/2} (-1) e^{-j 2\pi f t}\,dt \\
&= \left. \frac{e^{-j 2\pi f t}}{-j 2\pi f} \right|_{-T_b/2}^{0} + \left. \frac{-e^{-j 2\pi f t}}{-j 2\pi f} \right|_{0}^{T_b/2} \\
&= -\frac{1}{j 2\pi f} \left[ 2 - \left( e^{j\pi f T_b} + e^{-j\pi f T_b} \right) \right]
= -\frac{1}{j \pi f} \left[ 1 - \cos{(\pi f T_b)} \right].
\end{aligned}
$$

利用倍角恒等式 $1 - \cos{(2\theta)} = 2\sin^2{(\theta)}$ 及 $-\frac{1}{j} = j$ 整理：

$$
X(f) = \frac{j}{\pi f} \cdot 2\sin^2{\left(\frac{\pi f T_b}{2}\right)}
= j T_b \frac{\sin{(\pi f T_b / 2)}}{\pi f T_b / 2} \sin{\left(\frac{\pi f T_b}{2}\right)}
= j T_b\,\mathrm{sinc}{\left(\frac{f T_b}{2}\right)} \sin{\left(\frac{\pi f T_b}{2}\right)}.
$$

曼彻斯特码的幅度序列与极性码相同，仍满足 $R_A(0) = A^2$ 且 $R_A(n) = 0$（$n \neq 0$），代入维纳-辛钦公式得

$$
\boxed{
S(f) = A^2 T_b\,\mathrm{sinc}^2{\left(\frac{f T_b}{2}\right)} \sin^2{\left(\frac{\pi f T_b}{2}\right)}.
}
$$

由于因子 $\sin^2{(\pi f T_b / 2)}$ 在 $f = 0$ 处为零，曼彻斯特码在直流处功率谱密度严格为零（完全无直流且低频分量极小）；第一个非零频率零点出现在 $f T_b / 2 = 1$，故第一零点带宽扩展至 $B = 2 / T_b = 2 R_b$。

---

### 8-4-5 双极性 NRZ 码的 PSD PSD of Bipolar NRZ

双极性 NRZ（AMI）仍使用矩形脉冲 $X(f) = T_b\,\mathrm{sinc}{(f T_b)}$。因为 `0` 占 $1/2$、`1` 占 $1/2$ 且相邻 `1` 极性交替，其幅度序列的自相关函数为

$$
R_A(n) =
\begin{cases}
\dfrac{A^2}{2}, & n = 0, \\[6pt]
-\dfrac{A^2}{4}, & n = \pm 1, \\[6pt]
0, & \lvert n \rvert \ge 2.
\end{cases}
$$

> [!NOTE]
> 当 $n = 0$ 时，序列有 $1/2$ 概率取 $\pm A$，故 $R_A(0) = A^2/2$。当 $n = \pm 1$ 时，仅相邻两位皆为 `1`（概率 $1/4$）时乘积非零，且交替反转迫使两符号异号（乘积为 $-A^2$），故 $R_A(\pm 1) = -A^2/4$。当 $\lvert n \rvert \ge 2$ 时，中间所隔比特中 `1` 的个数为奇或偶概率相等，正负乘积相互抵消，故 $R_A(n) = 0$。

将 $R_A(n)$ 代入维纳-辛钦公式并化简：

$$
\begin{aligned}
S(f) &= \frac{1}{T_b} \left[ T_b^2\,\mathrm{sinc}^2{(f T_b)} \right] \left( \frac{A^2}{2} - \frac{A^2}{4} e^{-j 2\pi f T_b} - \frac{A^2}{4} e^{j 2\pi f T_b} \right) \\
&= \frac{A^2 T_b}{2}\,\mathrm{sinc}^2{(f T_b)} \left[ 1 - \cos{(2\pi f T_b)} \right].
\end{aligned}
$$

再由 $1 - \cos{(2\pi f T_b)} = 2\sin^2{(\pi f T_b)}$ 得

$$
\boxed{
S(f) = A^2 T_b\,\mathrm{sinc}^2{(f T_b)} \sin^2{(\pi f T_b)}.
}
$$

$\sin^2{(\pi f T_b)}$ 因子迫使直流处 $S(0) = 0$，彻底消除了直流分量，同时第一个非零频率零点保持在 $f T_b = 1$（带宽仍为 $R_b$）。

## 8-5 频谱带宽对比与码型权衡 Spectrum Comparison and Trade-offs

### 8-5-1 第一零点带宽对比 First-Null Bandwidth Comparison

![alt text](<Lecture 8.attachments/l8-psd.png>)

上图对比了单极性 NRZ（蓝线）、极性 NRZ（红线）与曼彻斯特码（黑线）的归一化功率谱密度（横轴为 $f T_b$）：

- **单极性 NRZ**：零频处存在向上的直流冲激 $\frac{A^2}{4}\delta(f)$，连续谱主瓣在 $f T_b = 1$ 处过零；
- **极性 NRZ**：无直流冲激，但能量仍高度集中于零频附近，主瓣在 $f T_b = 1$ 处过零；
- **曼彻斯特码**：零频处谱密度严格为零，主瓣峰值移至 $f T_b \approx 0.74$ 附近，第一零点延后至 $f T_b = 2$。

四种主要码型的第一零点带宽汇总如下：

| 码型 | 第一非零零点条件 | 第一零点带宽 |
| --- | :---: | :---: |
| 单极性 NRZ | $f T_b = 1$ | $R_b$ |
| 极性 NRZ | $f T_b = 1$ | $R_b$ |
| 曼彻斯特码 | $f T_b / 2 = 1$ | $2 R_b$ |
| 双极性 NRZ（AMI） | $f T_b = 1$ | $R_b$ |

:::: stem L8-E2
某基带链路的数据速率为 $R_b = 1\,\mathrm{Mbit/s}$，分别采用极性 NRZ 与曼彻斯特码传输。求两种方案的第一零点带宽。
::::

:::: solution
对于极性 NRZ 码：

$$
B_{\mathrm{Polar\ NRZ}} = R_b = 1\,\mathrm{MHz}.
$$

对于曼彻斯特码：

$$
B_{\mathrm{Manchester}} = 2 R_b = 2\,\mathrm{MHz}.
$$

相同比特率下，曼彻斯特码占用两倍带宽，用以换取每比特自带时钟跳变的自同步能力与零直流特性。
::::

---

### 8-5-2 各类码型的优缺点权衡 Comparison and Trade-offs

| 码型 | 直流分量 | 自同步能力 | 第一零点带宽 | 核心优势 | 主要局限 |
| --- | :---: | :---: | :---: | --- | --- |
| 单极性 NRZ | 有（含冲激） | 差 | $R_b$ | 实现简单、平均功耗小 | 含直流分量、误码率高 |
| 极性 NRZ | 无冲激（低频大） | 长连串时差 | $R_b$ | 误码率低于单极性 | 平均发射功率高于单极性 |
| 极性 RZ | 无 | 优 | $2 R_b$ | 每比特强制归零，易于同步 | 带宽加倍 |
| 曼彻斯特码 | 无（$S(0) = 0$） | 优 | $2 R_b$ | 自同步强、无直流，用于以太网 | 带宽加倍 |
| 双极性（AMI） | 无（$S(0) = 0$） | 长连 `0` 时差 | $R_b$ | 无直流、窄带宽、具备极性检错能力 | 需记忆极性，电路成本较高 |

工程选型取决于信道对带宽、时钟恢复及直流隔离的约束。带宽受限场合优先选用 NRZ 或双极性码，局域网等对自同步与隔直要求严格的链路常选用曼彻斯特码，需要窄带宽兼顾隔直与基础检错时则选用双极性码。

## 8-6 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 线路编码波形模型 | $s(t) = \sum_{k=0}^{\infty} a_k f(t - k T_s)$，$R_b = R_s \log_2 L$ | 逐比特映射为基带物理脉冲 |
| 维纳-辛钦 PSD 公式 | $S(f) = \dfrac{1}{T_b}\lvert X(f)\rvert^2 \sum_{n=-\infty}^{\infty} R_A(n) e^{-j 2\pi f n T_b}$ | 求解分三步：$X(f)$、$R_A(n)$、代入化简 |
| 单极性 NRZ PSD | $S(f) = \dfrac{A^2 T_b}{4}\mathrm{sinc}^2{(f T_b)} + \dfrac{A^2}{4}\delta(f)$ | 含直流冲激，带宽 $R_b$ |
| 极性 NRZ PSD | $S(f) = A^2 T_b\,\mathrm{sinc}^2{(f T_b)}$ | 无直流冲激，带宽 $R_b$ |
| 曼彻斯特码 PSD | $S(f) = A^2 T_b\,\mathrm{sinc}^2{\left(\dfrac{f T_b}{2}\right)}\sin^2{\left(\dfrac{\pi f T_b}{2}\right)}$ | $S(0) = 0$，自同步强，带宽 $2 R_b$ |
| 双极性 AMI PSD | $S(f) = A^2 T_b\,\mathrm{sinc}^2{(f T_b)}\sin^2{(\pi f T_b)}$ | $S(0) = 0$，带宽 $R_b$，可检极性违规 |
