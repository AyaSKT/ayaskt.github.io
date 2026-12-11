---
lastUpdated: 2026-12-10T18:34:31+08:00
---

# 11 Demodulation and Detection

<LyricCover
  image="Lecture 11.attachments/1796898670226.jpg"
  title="What Comes Next"
  artist="Neuro-sama"
  lang="en"
  qq-url="https://y.qq.com/n/ryqq/songDetail/001kMxms1zUKHd"
  netease-url="https://music.163.com/song?id=3460352284"
>
  <LyricLine
    original="Trying to do a little something more"
    translation="尝试去多做那么一点"
  />
  <LyricLine
    original="Trying to make a little something better"
    translation="尝试去让一切变得更好一点"
  />
  <LyricLine
    original="I could be something so much more"
    translation="我可以成为远不止于此的存在"
  />
</LyricCover>

## 章节目录

- [11-1 接收机结构与误差来源 Receiver Structure and Error Sources](#_11-1-接收机结构与误差来源-receiver-structure-and-error-sources)
  - [11-1-1 误差来源与接收机两阶段 Error Sources and Two Receiver Stages](#_11-1-1-误差来源与接收机两阶段-error-sources-and-two-receiver-stages)
- [11-2 匹配滤波器 Matched Filter](#_11-2-匹配滤波器-matched-filter)
  - [11-2-1 最大输出信噪比推导 Derivation of Maximum Output SNR](#_11-2-1-最大输出信噪比推导-derivation-of-maximum-output-snr)
  - [11-2-2 冲激响应与相关器实现 Impulse Response and Correlator Realisation](#_11-2-2-冲激响应与相关器实现-impulse-response-and-correlator-realisation)
  - [11-2-3 匹配滤波器组 Matched Filter Bank](#_11-2-3-匹配滤波器组-matched-filter-bank)
- [11-3 二进制最优检测 Binary Optimal Detection](#_11-3-二进制最优检测-binary-optimal-detection)
  - [11-3-1 MAP 准则与似然比检验 MAP Criterion and Likelihood Ratio Test](#_11-3-1-map-准则与似然比检验-map-criterion-and-likelihood-ratio-test)
  - [11-3-2 最佳判决门限与误比特率 Optimal Threshold and Bit Error Probability](#_11-3-2-最佳判决门限与误比特率-optimal-threshold-and-bit-error-probability)
- [11-4 本章小结 Summary](#_11-4-本章小结-summary)

## 11-1 接收机结构与误差来源 Receiver Structure and Error Sources

### 11-1-1 误差来源与接收机两阶段 Error Sources and Two Receiver Stages

发送波形经过实际物理信道后同时受到噪声与滤波效应的破坏，接收端难以直接凭瞬时幅度还原比特。接收信号中的两类主要误差来源如下：

- **热噪声 Thermal Noise（AWGN）**：以加性方式叠加于信号之上，在工作频带内具有平坦的功率谱密度，且瞬时幅度服从高斯随机过程；
- **码间干扰 Inter-Symbol Interference, ISI**：发射机成形滤波、信道传输响应与接收机滤波的综合效应使脉冲在时域展宽并拖尾，导致相邻符号波形相互重叠。

为从受损波形中以最小错误概率恢复符号，数字接收机按先后顺序执行两项核心功能（即便对于基带数字信号，也需经由解调滤波消除带外噪声并恢复采样波形）：

- **解调与采样 Demodulation and Sampling（波形到样本转换）**：接收滤波器抑制带外噪声并在每个符号周期末 $t = T$ 输出单个标量采样值 $z(T)$，称为**检验统计量 Test Statistic**；
- **检测 Detection（符号判决）**：判决电路将检验统计量 $z(T)$ 与最佳门限 $\gamma_0$ 比较，在候选假设（如二进制假设 $H_1$ 与 $H_0$）之间作出判决。

完整的数字接收机链路依次包含频带下变换（带通信号必选）、接收滤波器、均衡滤波器（补偿信道 ISI，可选）、$t = T$ 采样器以及门限比较判决器。接收机优化围绕**最大化信噪比（对抗 AWGN）**与**最小化码间干扰（对抗信道失真）**两个目标展开。本讲首先在无失真理想信道下求解 AWGN 环境中最大化输出 SNR 的最优接收滤波器与最优检测门限，ISI 抑制将在后续章节专题讨论。

当输入噪声为高斯随机过程且接收滤波器为线性系统时，采样时刻 $t = T$ 的检验统计量可分解为有用信号分量与输出高斯噪声分量之和：

$$
z(T) = a_i(T) + n_0(T),
\qquad
i = 1, 2,
$$

其中 $a_i(T)$ 为第 $i$ 个发送符号经滤波后的有用信号幅值，$n_0(T)$ 为零均值、方差为 $\sigma_0^2$ 的高斯随机变量，概率密度函数为

$$
p(n_0) = \frac{1}{\sqrt{2\pi}\,\sigma_0} \exp{\left( -\frac{n_0^2}{2\sigma_0^2} \right)}.
$$

## 11-2 匹配滤波器 Matched Filter

### 11-2-1 最大输出信噪比推导 Derivation of Maximum Output SNR

在给定发送符号波形 $s(t)$ 与加性白高斯噪声的条件下，随意选用普通低通滤波器无法在抑制噪声与保留信号能量之间达到最优平衡。为此需在所有线性滤波器中寻找传输函数 $H_0(f)$，使采样时刻 $t = T$ 处的瞬时输出信噪比 $(S/N)_T$ 达到理论最大值。

设信道无失真（冲激响应为 $\delta(t)$），在符号区间 $0 \le t \le T$ 内接收信号为

$$
r(t) = s_i(t) + n(t),
\qquad
i = 1, 2,
\qquad
0 \le t \le T,
$$

其中 $n(t)$ 为零均值 AWGN，双边功率谱密度为 $N_0/2$。设发送波形 $s(t)$ 的傅里叶变换为 $S(f)$，线性接收滤波器的频率响应为 $H(f)$，则在 $t = T$ 时刻输出的有用信号分量为

$$
a_i(T) = \int_{-\infty}^{\infty} H(f) S(f) e^{j 2\pi f T}\,df.
$$

由于白噪声通过线性系统后的输出功率谱密度为 $\frac{N_0}{2}\lvert H(f) \rvert^2$，滤波器输出的平均噪声功率（方差）为

$$
\sigma_0^2 = \frac{N_0}{2} \int_{-\infty}^{\infty} \left| H(f) \right|^2 df.
$$

于是采样时刻 $t = T$ 的输出瞬时信号功率与平均噪声功率之比为

$$
\left(\frac{S}{N}\right)_T = \frac{\left| a_i(T) \right|^2}{\sigma_0^2}
= \frac{\left| \int_{-\infty}^{\infty} H(f) S(f) e^{j 2\pi f T}\,df \right|^2}{\frac{N_0}{2} \int_{-\infty}^{\infty} \left| H(f) \right|^2 df}.
$$

为求该比值的上界，引入**柯西–施瓦茨不等式 Cauchy–Schwarz Inequality**。对任意平方可积复函数 $f_1(x)$ 与 $f_2(x)$，有

$$
\left| \int_{-\infty}^{\infty} f_1(x) f_2(x)\,dx \right|^2
\le
\int_{-\infty}^{\infty} \left| f_1(x) \right|^2 dx \int_{-\infty}^{\infty} \left| f_2(x) \right|^2 dx,
$$

等号成立的充要条件为 $f_1(x) = k f_2^*(x)$，其中 $k$ 为任意非零常数，上标 $*$ 表示复共轭。

令 $f_1(f) = H(f)$、$f_2(f) = S(f) e^{j 2\pi f T}$，因 $\lvert e^{j 2\pi f T} \rvert = 1$，代入不等式得

$$
\left| \int_{-\infty}^{\infty} H(f) S(f) e^{j 2\pi f T}\,df \right|^2
\le
\int_{-\infty}^{\infty} \left| H(f) \right|^2 df \int_{-\infty}^{\infty} \left| S(f) \right|^2 df.
$$

将该上界代回信噪比表达式，分子与分母中的 $\int_{-\infty}^{\infty}\lvert H(f) \rvert^2 df$ 恰好约去：

$$
\left(\frac{S}{N}\right)_T
\le
\frac{2}{N_0} \int_{-\infty}^{\infty} \left| S(f) \right|^2 df.
$$

由帕塞瓦尔定理，积分 $\int_{-\infty}^{\infty}\lvert S(f) \rvert^2 df = \int_0^T \lvert s(t) \rvert^2 dt = E$ 恰为发送波形的能量，因此最大输出信噪比为

$$
\boxed{
\max \left(\frac{S}{N}\right)_T = \frac{2E}{N_0}.
}
$$

其中：

- $E$：发送符号波形的能量，单位 $\mathrm{J}$；
- $N_0$：AWGN 的单边功率谱密度，单位 $\mathrm{W/Hz}$。

由上式可知，最优线性接收机在采样时刻所能达到的最大输出信噪比仅取决于信号能量 $E$ 与噪声谱密度 $N_0$，与发送波形的具体几何形状无关。

---

### 11-2-2 冲激响应与相关器实现 Impulse Response and Correlator Realisation

由柯西–施瓦茨不等式的取等条件，使输出信噪比达到最大值的最优频率响应为

$$
H_0(f) = k S^*(f) e^{-j 2\pi f T}.
$$

:::: definition 匹配滤波器 Matched Filter
**匹配滤波器 Matched Filter** 是针对给定发送符号波形 $s(t)$ 设计的、使其在符号末采样时刻输出信噪比达到最大值的最优线性滤波器。
::::

对 $H_0(f)$ 作傅里叶逆变换，对于实值信号 $s(t)$（满足 $S^*(f) = S(-f)$），复共轭对应时域反转 $s(-t)$，相移因子 $e^{-j 2\pi f T}$ 对应右移延时 $T$，因此得到时域冲激响应：

$$
\boxed{
h(t) =
\begin{cases}
k\,s(T - t), & 0 \le t \le T, \\
0, & \text{其他}.
\end{cases}
}
$$

通常取比例常数 $k = 1$。可见，匹配滤波器的冲激响应是发送波形关于纵轴镜像反转后再向右平移一个符号周期 $T$ 的结果。该平移保证滤波器因果可实现，并使卷积输出恰好在 $t = T$ 时刻达到峰值 $k E$。

![alt text](<Lecture 11.attachments/matched-filter-rect-output.png>)

除时域卷积滤波器外，匹配滤波器还可采用**相关器 Correlator**（或针对矩形脉冲的**积分清零电路 Integrate-and-Dump Circuit**）实现，即将接收信号 $r(t)$ 与本地已知参考波形 $s(t)$ 相乘并在 $[0, T]$ 内积分。如上图（b）与（c）所示，尽管两者在整个区间内的连续波形不同（矩形脉冲的匹配滤波器输出为对称三角波，积分清零输出为斜坡），但在采样时刻 $t = T$ 处的输出值完全等价：

$$
z(T) = \left. r(t) * h(t) \right|_{t = T}
= \int_0^T r(\tau) s\bigl(T - (T - \tau)\bigr)\,d\tau
= \int_0^T r(\tau) s(\tau)\,d\tau.
$$

:::: stem L11-E1
已知某离散符号波形在采样点 $n = 0,1,2,3,4$ 上的幅度序列为 $x[n] = [0,\ 10,\ 0,\ 15,\ 5]$（周期 $N = 4$）。求其对应的匹配滤波器冲激响应 $h[n]$ 及无噪声输入时的匹配滤波器输出序列 $y[n]$。
::::

:::: solution
取 $k = 1$，将 $x[n]$ 时间反转并右移 $4$ 个采样点，得 $h[n] = x[4 - n]$：

$$
h[n] = [5,\ 15,\ 0,\ 10,\ 0],
\qquad
n = 0, 1, 2, 3, 4.
$$

按离散卷积 $y[n] = \sum_{k = -\infty}^{\infty} x[k] h[n - k]$ 逐点计算输出序列（$n = 0, \dots, 8$）：

$$
\begin{aligned}
y[0] &= 0, & y[1] &= 50, & y[2] &= 150, \\
y[3] &= 75, & y[4] &= 10 \times 10 + 15 \times 15 + 5 \times 5 = 350, \\
y[5] &= 75, & y[6] &= 150, & y[7] &= 50, & y[8] &= 0.
\end{aligned}
$$

输出在符号末采样时刻 $n = 4$ 处达到最大峰值 $350$，恰好等于输入信号的总能量 $\sum_n x^2[n]$，且波形关于峰值左右对称。
::::

---

### 11-2-3 匹配滤波器组 Matched Filter Bank

当数字调制包含 $M$ 种候选符号波形 $\{s_1(t), s_2(t), \dots, s_M(t)\}$ 时，接收端将 $r(t)$ 并行送入由 $M$ 个匹配滤波器组成的**匹配滤波器组 Matched Filter Bank**，第 $i$ 支路的冲激响应为 $s_i^*(T - t)$。

在 $t = T$ 时刻对所有支路同步采样，得到 $M$ 维**观测向量 Observation Vector**：

$$
\mathbf{z} = \bigl(z_1(T),\ z_2(T),\ \dots,\ z_M(T)\bigr) = (z_1,\ z_2,\ \dots,\ z_M),
$$

其中 $z_i(t) = r(t) * s_i^*(T - t)$。在等概且等能量的条件下，检测器比较各支路采样值并选择最大者对应的符号。

对于二进制反相信号 $s_2(t) = -s_1(t)$，两支路输出恒满足 $z_2(T) = -z_1(T)$，因此两个匹配滤波器可简化为单个匹配滤波器加零点门限比较器。

## 11-3 二进制最优检测 Binary Optimal Detection

### 11-3-1 MAP 准则与似然比检验 MAP Criterion and Likelihood Ratio Test

匹配滤波器将接收波形压缩为单个标量检验统计量 $z = z(T)$ 后，检测器须依据统计判决理论制定最优门限规则，使平均错误概率达到最小。

设发送二进制符号 $s_1(t)$（假设 $H_1$）与 $s_0(t)$（假设 $H_0$）的**先验概率 A Priori Probabilities** 分别为 $P(s_1)$ 与 $P(s_0)$；已知发送 $s_i$ 时观测值 $z$ 的条件概率密度函数为 $p(z \mid s_i)$；观测到 $z$ 后发送各符号的**后验概率 A Posteriori Probabilities** 为 $P(s_i \mid z)$。

为最小化误判概率，接收到样本 $z$ 后应选择后验概率更大的假设，即**最大后验概率准则 Maximum A Posteriori, MAP**：

$$
P(s_1 \mid z) \;\overset{H_1}{\underset{H_0}{\gtrless}}\; P(s_0 \mid z).
$$

由于后验概率无法直接获取，利用贝叶斯定理 $P(s_i \mid z) = \dfrac{p(z \mid s_i) P(s_i)}{p(z)}$ 代入并约去正公因子 $p(z)$，即得**似然比检验 Likelihood Ratio Test, LRT**：

$$
\boxed{
L(z) \triangleq \frac{p(z \mid s_1)}{p(z \mid s_0)} \;\overset{H_1}{\underset{H_0}{\gtrless}}\; \frac{P(s_0)}{P(s_1)}.
}
$$

当两种发送符号等概出现，即 $P(s_0) = P(s_1) = 0.5$ 时，右侧比值退化为 $1$，MAP 准则简化为**最大似然准则 Maximum Likelihood, ML**：

$$
L(z) = \frac{p(z \mid s_1)}{p(z \mid s_0)} \;\overset{H_1}{\underset{H_0}{\gtrless}}\; 1.
$$

从贝叶斯风险角度看，最大似然准则隐含了将两类错误（$s_1$ 误判为 $s_0$ 与 $s_0$ 误判为 $s_1$）视为同等代价的假设。

---

### 11-3-2 最佳判决门限与误比特率 Optimal Threshold and Bit Error Probability

在 AWGN 信道下，两种假设对应的检验统计量 $z$ 均服从等方差 $\sigma_0^2$ 的高斯分布，均值分别为有用信号分量 $a_1$ 与 $a_0$（不妨设 $a_1 > a_0$）：

$$
p(z \mid s_1) = \frac{1}{\sqrt{2\pi}\,\sigma_0} \exp{\left[ -\frac{(z - a_1)^2}{2\sigma_0^2} \right]},
\qquad
p(z \mid s_0) = \frac{1}{\sqrt{2\pi}\,\sigma_0} \exp{\left[ -\frac{(z - a_0)^2}{2\sigma_0^2} \right]}.
$$

等概情形下，将两式代入最大似然准则 $p(z \mid s_1) / p(z \mid s_0) \gtrless 1$：

$$
\exp{\left[ -\frac{(z - a_1)^2 - (z - a_0)^2}{2\sigma_0^2} \right]} \;\overset{H_1}{\underset{H_0}{\gtrless}}\; 1.
$$

两边取自然对数并展开平方项：

$$
\frac{z(a_1 - a_0)}{\sigma_0^2} - \frac{a_1^2 - a_0^2}{2\sigma_0^2} \;\overset{H_1}{\underset{H_0}{\gtrless}}\; 0.
$$

因 $a_1 - a_0 > 0$ 且 $\sigma_0^2 > 0$，整理即得最优线性门限判决规则：

$$
\boxed{
z \;\overset{H_1}{\underset{H_0}{\gtrless}}\; \gamma_0 = \frac{a_1 + a_0}{2}.
}
$$

特别地，对于双极性反相信号 $s_1(t) = -s_0(t)$，有 $a_1 = -a_0$，最优判决门限恰位于零点 $\gamma_0 = 0$（正判 $H_1$、负判 $H_0$）。

> [!NOTE]
> 若先验概率不等（$P(s_0) \neq P(s_1)$），对 MAP 似然比取对数后最优门限偏移为 $\gamma_0 = \dfrac{a_1 + a_0}{2} + \dfrac{\sigma_0^2}{a_1 - a_0}\ln{\dfrac{P(s_0)}{P(s_1)}}$，即向先验概率更小的一侧移动以降低总体误判率。

发送 $s_1$ 却落入 $z < \gamma_0$ 误判为 $H_0$，或发送 $s_0$ 却落入 $z > \gamma_0$ 误判为 $H_1$ 时均发生误码。这两种互斥事件的平均误比特率为

$$
P_B = P(s_1) P(H_0 \mid s_1) + P(s_0) P(H_1 \mid s_0)
= P(s_1) \int_{-\infty}^{\gamma_0} p(z \mid s_1)\,dz + P(s_0) \int_{\gamma_0}^{\infty} p(z \mid s_0)\,dz.
$$

在等概条件下（$P(s_1) = P(s_0) = 1/2$），因两个高斯密度关于中点 $\gamma_0 = (a_1 + a_0)/2$ 严格对称，两项尾部积分相等，故

$$
P_B = \int_{\gamma_0}^{\infty} p(z \mid s_0)\,dz
= \int_{\gamma_0}^{\infty} \frac{1}{\sqrt{2\pi}\,\sigma_0} \exp{\left[ -\frac{(z - a_0)^2}{2\sigma_0^2} \right]} dz.
$$

作标准正态换元 $u = \dfrac{z - a_0}{\sigma_0}$，则 $dz = \sigma_0\,du$，积分下限变为 $\dfrac{\gamma_0 - a_0}{\sigma_0} = \dfrac{a_1 - a_0}{2\sigma_0}$，于是

$$
P_B = \frac{1}{\sqrt{2\pi}} \int_{\frac{a_1 - a_0}{2\sigma_0}}^{\infty} \exp{\left( -\frac{u^2}{2} \right)} du
= Q\left( \frac{a_1 - a_0}{2\sigma_0} \right).
$$

:::: definition Q 函数 Complementary Error Function (Q-Function)
**$Q$ 函数 Q-Function**（又称高斯尾概率函数或补误差函数）定义为标准正态随机变量大于 $x$ 的尾部积分面积：

$$
Q(x) = \frac{1}{\sqrt{2\pi}} \int_x^{\infty} \exp{\left( -\frac{u^2}{2} \right)} du.
$$
::::

$Q(x)$ 无初等闭式解析解，实际计算常查 $Q$ 函数表；当 $x > 3$ 时可用如下渐近公式高精度近似：

$$
Q(x) \approx \frac{1}{x\sqrt{2\pi}} \exp{\left( -\frac{x^2}{2} \right)}.
$$

为最小化 $P_B = Q\left(\dfrac{a_1 - a_0}{2\sigma_0}\right)$，须最大化比值 $\dfrac{(a_1 - a_0)^2}{\sigma_0^2}$，即最大化差值信号 $s_d(t) = s_1(t) - s_0(t)$ 经接收滤波器后的输出信噪比。由 11-2-1 节匹配滤波器结论，当滤波器匹配于差值信号 $s_1(t) - s_0(t)$ 时，最大差值输出信噪比为

$$
\left(\frac{S}{N}\right)_{T,\max} = \frac{(a_1 - a_0)^2}{\sigma_0^2} = \frac{2 E_d}{N_0},
$$

其中 $E_d = \int_0^T [s_1(t) - s_0(t)]^2 dt$ 为两发送波形之差的能量。将 $\dfrac{a_1 - a_0}{2\sigma_0} = \frac{1}{2}\sqrt{\dfrac{2E_d}{N_0}} = \sqrt{\dfrac{E_d}{2N_0}}$ 代入，即得 AWGN 信道下等概二进制最优检测的通用误比特率公式：

$$
\boxed{
P_B = Q\left( \sqrt{\frac{E_d}{2 N_0}} \right).
}
$$

降低误码率的根本途径在于增大两候选波形的能量差 $E_d$（增大判决时刻信号间距 $a_1 - a_0$），或降低输出噪声方差 $\sigma_0^2$。

:::: stem L11-E2
某 BPSK 基带信号的两个发送波形在 $[0, T]$ 内为恒定幅度脉冲，匹配滤波采样后信号分量分别为 $a_1 = +0.3$ 与 $a_0 = -0.3$。若输出 AWGN 噪声功率为 $-20\,\mathrm{dBW}$，求该系统的误比特率 $P_B$。
::::

:::: solution
先将对数噪声功率换算为线性方差：

$$
\sigma_0^2 = 10^{-20/10} = 10^{-2} = 0.01\,\mathrm{W},
\qquad
\sigma_0 = \sqrt{0.01} = 0.1.
$$

代入二进制等概误比特率公式：

$$
P_B = Q\left( \frac{a_1 - a_0}{2\sigma_0} \right)
= Q\left( \frac{0.3 - (-0.3)}{2 \times 0.1} \right)
= Q(3).
$$

查 $Q$ 函数表（或用大宗量近似）得

$$
P_B = Q(3) \approx 1.35 \times 10^{-3}.
$$
::::

:::: stem L11-E3
某 BPSK 系统在 AWGN 信道下的比特信噪比为 $E_b/N_0 = 8\,\mathrm{dB}$。求其理论误比特率。
::::

:::: solution
BPSK 属于反相二进制信号，$s_1(t) = -s_0(t)$，故差值能量 $E_d = \int_0^T [2 s_1(t)]^2 dt = 4 E_b$，代入通用公式得

$$
P_B = Q\left( \sqrt{\frac{4 E_b}{2 N_0}} \right) = Q\left( \sqrt{\frac{2 E_b}{N_0}} \right).
$$

将 $E_b/N_0 = 8\,\mathrm{dB}$ 换算为线性值：

$$
\frac{E_b}{N_0} = 10^{8/10} \approx 6.31.
$$

计算 $Q$ 函数自变量并查表：

$$
\sqrt{\frac{2 E_b}{N_0}} = \sqrt{2 \times 6.31} = \sqrt{12.62} \approx 3.55,
\qquad
P_B = Q(3.55) \approx 1.9 \times 10^{-4}.
$$
::::

## 11-4 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 接收机两阶段分工 | 解调（滤波 + 采样输出 $z(T)$）$\to$ 检测（门限判决） | 优化目标：最大化 SNR 与最小化 ISI |
| 匹配滤波器冲激响应 | $h(t) = k\,s(T - t)$（$0 \le t \le T$） | 发送波形时间反转并右移延时 $T$ |
| 最大输出信噪比 | $\max(S/N)_T = \dfrac{2E}{N_0}$ | 仅由信号能量 $E$ 与 $N_0$ 决定，与波形形状无关 |
| 似然比检验（MAP / ML） | $L(z) = \dfrac{p(z \mid s_1)}{p(z \mid s_0)} \gtrless \dfrac{P(s_0)}{P(s_1)}$ | 等概时右侧门限为 $1$（ML 准则） |
| 高斯等概最佳门限 | $\gamma_0 = \dfrac{a_1 + a_0}{2}$ | 反相信号 $a_1 = -a_0$ 时 $\gamma_0 = 0$ |
| 通用二进制 AWGN 误比特率 | $P_B = Q\left(\dfrac{a_1 - a_0}{2\sigma_0}\right) = Q\left(\sqrt{\dfrac{E_d}{2 N_0}}\right)$ | $x > 3$ 时 $Q(x) \approx \dfrac{1}{x\sqrt{2\pi}} e^{-x^2/2}$ |
