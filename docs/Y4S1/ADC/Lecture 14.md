---
lastUpdated: 2026-12-11T14:17:10+08:00
---

# 14 Channel Equalisation

<LyricCover
  image="Lecture 14.attachments/spring-storm-cover.jpg"
  title="春嵐"
  artist="john"
  lang="ja"
  qq-url="https://y.qq.com/n/ryqq/songDetail/0002pDt11qwKG2"
  netease-url="https://music.163.com/song?id=1456486939"
>
  <LyricLine
    original="春(はる)の嵐(あらし)呼(よ)んだ 僕(ぼく)は泣(な)いた"
    translation="呼唤春日的暴风雨 我大哭不止"
  />
</LyricCover>

## 章节目录

- [14-1 信道均衡的动机与基本模型 Motivation and Basic Model](#_14-1-信道均衡的动机与基本模型-motivation-and-basic-model)
  - [14-1-1 频率选择性衰落与均衡目标 Frequency Selectivity and Equalisation Objective](#_14-1-1-频率选择性衰落与均衡目标-frequency-selectivity-and-equalisation-objective)
- [14-2 线性均衡与迫零算法 Linear Equalisation and Zero-Forcing](#_14-2-线性均衡与迫零算法-linear-equalisation-and-zero-forcing)
  - [14-2-1 横向 FIR 均衡器与迫零准则 Transversal FIR Filter and Zero-Forcing Criterion](#_14-2-1-横向-fir-均衡器与迫零准则-transversal-fir-filter-and-zero-forcing-criterion)
- [14-3 最小均方误差均衡与 LMS 算法 MMSE Equalisation and LMS Algorithm](#_14-3-最小均方误差均衡与-lms-算法-mmse-equalisation-and-lms-algorithm)
  - [14-3-1 均方误差准则与 Wiener-Hopf 方程 MSE Criterion and Wiener-Hopf Equation](#_14-3-1-均方误差准则与-wiener-hopf-方程-mse-criterion-and-wiener-hopf-equation)
  - [14-3-2 最小均方自适应迭代 LMS Adaptive Iteration](#_14-3-2-最小均方自适应迭代-lms-adaptive-iteration)
- [14-4 判决反馈均衡 Decision Feedback Equalisation](#_14-4-判决反馈均衡-decision-feedback-equalisation)
  - [14-4-1 前馈与反馈结构 FFF and FBF Architecture](#_14-4-1-前馈与反馈结构-fff-and-fbf-architecture)
  - [14-4-2 反馈系数求解与错误传播 FBF Tap Computation and Error Propagation](#_14-4-2-反馈系数求解与错误传播-fbf-tap-computation-and-error-propagation)
- [14-5 最大似然序列估计 MLSE Maximum Likelihood Sequence Estimation](#_14-5-最大似然序列估计-mlse-maximum-likelihood-sequence-estimation)
  - [14-5-1 维特比算法与三类均衡方案对比 Viterbi Algorithm and Comparison](#_14-5-1-维特比算法与三类均衡方案对比-viterbi-algorithm-and-comparison)
- [14-6 本章小结 Summary](#_14-6-本章小结-summary)

## 14-1 信道均衡的动机与基本模型 Motivation and Basic Model

### 14-1-1 频率选择性衰落与均衡目标 Frequency Selectivity and Equalisation Objective

第 13 讲讨论的根升余弦脉冲成形在理想平坦信道中能够实现零码间干扰。然而实际有线与无线多径信道的频率响应并不平坦，发送波形经过信道卷积并叠加噪声后变为

$$
r(t) = s_i(t) * h_c(t) + n(t),
$$

其中 $h_c(t)$ 为信道冲激响应。非平坦的信道频率响应破坏了原有的奈奎斯特过零条件，造成脉冲时域展宽与严重码间干扰（ISI），因此必须在接收端引入均衡器逆向补偿信道失真。

:::: definition 均衡器 Equalizer
**均衡器 Equalizer** 是部署于接收机解调与检测环节之间的补偿滤波器，用于抵消信道的频率选择性失真、抑制码间干扰，使判决前的恢复波形逼近发送信号 $\hat{s}_i(t) \approx s_i(t)$。
::::

从频域角度看，设发送符号频谱为 $B(f)$，包含发端滤波、信道与收端前端的等效信道频率响应为 $H(f)$，均衡器频率响应为 $E(f)$，则均衡后的总输出频谱为

$$
Z(f) = B(f) H(f) E(f).
$$

理想均衡应使 $H(f) E(f)$ 恢复为平坦频谱或满足奈奎斯特零 ISI 条件的升余弦频谱。实际接收机通常将均衡器与解调、检测模块集成设计，主要分为三类基本方法，即**线性均衡（LE）**、**判决反馈均衡（DFE）**与**最大似然序列估计（MLSE）**。

## 14-2 线性均衡与迫零算法 Linear Equalisation and Zero-Forcing

### 14-2-1 横向 FIR 均衡器与迫零准则 Transversal FIR Filter and Zero-Forcing Criterion

实现信道逆补偿最直接的方式是采用线性**横向 FIR 滤波器 Transversal FIR Filter** 直接对接收采样序列 $r(k)$ 加权求和。设等效离散信道为含 $2N + 1$ 个系数的 FIR 滤波器 $h(k) = \sum_{n = -N}^{N} h_n \delta(k - n)$，线性均衡器含 $2M + 1$ 个抽头系数 $c(k) = \sum_{m = -M}^{M} c_m \delta(k - m)$，则信道与均衡器级联后的总冲激响应系数为

$$
f_k = \sum_{m = -M}^{M} c_m h_{k - m}.
$$

尽管级联 FIR 响应实际共有 $2M + 2N + 1$ 个非零项，但具有 $2M + 1$ 个自由抽头的均衡器最多只能约束中心 $2M + 1$ 个采样点（$-M \le k \le M$）。**迫零算法 Zero-Forcing, ZF** 强行令总响应在当前判决时刻 $k = 0$ 处等于 $1$、在其余 $2M$ 个相邻采样时刻严格等于 $0$，从而在这些位置上彻底消除码间干扰：

$$
\boxed{
f_k = \sum_{m = -M}^{M} c_m h_{k - m} =
\begin{cases}
1, & k = 0, \\
0, & k = \pm 1, \pm 2, \dots, \pm M.
\end{cases}
}
$$

将上述 $2M + 1$ 个线性方程整理为矩阵形式，即可直接求解抽头系数向量 $\mathbf{c}$：

$$
\mathbf{X}\mathbf{c} = \mathbf{y},
\qquad
\mathbf{c} = \mathbf{X}^{-1}\mathbf{y}.
$$

其中：

- $\mathbf{c} = [c_{-M}, \dots, c_0, \dots, c_M]^T$：待求的 $2M + 1$ 维均衡器抽头向量；
- $\mathbf{y} = [0, \dots, 0, 1, 0, \dots, 0]^T$：目标响应向量，仅中心分量（$k = 0$）为 $1$；
- $\mathbf{X}$：由信道冲激响应移位构成的 $(2M + 1) \times (2M + 1)$ 混合（Toeplitz）矩阵。

线性迫零均衡器结构简单，但在**频率选择性信道存在深衰落（Deep Fade）**时性能会急剧恶化。因为迫零要求 $E(f) \approx 1/H(f)$，在 $\lvert H(f) \rvert$ 极小的深衰落频点处均衡器增益极大，会将该频段的加性噪声同步大幅放大，导致输出信噪比严重下降。

:::: stem L14-E1
某无噪声通信系统的离散信道冲激响应为 $h = [1,\ 3,\ 2]$，发送符号序列为 $s = [1,\ 2,\ 3]$。

1. 计算接收信号 $y = h * s$；
2. 构造用于恢复 $s$ 中各符号的 $3 \times 3$ 混合矩阵 $\mathbf{X}$；
3. 分别计算对准三个符号位置的 $3$ 抽头迫零均衡器系数；
4. 验证均衡后恢复出的发送符号序列。
::::

:::: solution
1. 计算信道冲激响应与发送序列的线性卷积：

$$
y = h * s = [1,\ 5,\ 11,\ 13,\ 6].
$$

2. 取主抽头 $h_0 = 3$ 居于主对角线，$h_{-1} = 1$、$h_1 = 2$ 分居上下次对角线，构造 $3 \times 3$ 混合矩阵：

$$
\mathbf{X} = \begin{bmatrix}
3 & 1 & 0 \\
2 & 3 & 1 \\
0 & 2 & 3
\end{bmatrix}.
$$

3. 分别令目标向量取 $[1,0,0]^T$、$[0,1,0]^T$ 与 $[0,0,1]^T$，求解 $\mathbf{c}_i = \mathbf{X}^{-1}\mathbf{y}_i$：

$$
\begin{aligned}
\mathbf{c}_1 &= \mathbf{X}^{-1}[1,\ 0,\ 0]^T = [0.4667,\ -0.4000,\ 0.2667]^T, \\
\mathbf{c}_2 &= \mathbf{X}^{-1}[0,\ 1,\ 0]^T = [-0.2000,\ 0.6000,\ -0.4000]^T, \\
\mathbf{c}_3 &= \mathbf{X}^{-1}[0,\ 0,\ 1]^T = [0.0667,\ -0.2000,\ 0.4667]^T.
\end{aligned}
$$

4. 检验各均衡器与信道 $h$ 的级联响应，其中心三项分别精确化为 $[1,0,0]$、$[0,1,0]$ 与 $[0,0,1]$。对应对接收信号 $y$ 滤波并取对齐抽样点，依次恢复出 $\hat{s}_1 = 1$、$\hat{s}_2 = 2$、$\hat{s}_3 = 3$，即完整复原发送序列 $[1,\ 2,\ 3]$。
::::

## 14-3 最小均方误差均衡与 LMS 算法 MMSE Equalisation and LMS Algorithm

### 14-3-1 均方误差准则与 Wiener-Hopf 方程 MSE Criterion and Wiener-Hopf Equation

迫零准则一味追求消除 ISI 而完全忽略输出噪声功率，在深衰落频段易引发严重噪声放大。为在“抑制码间干扰”与“控制噪声放大”之间实现联合最优折中，引入**最小均方误差均衡器 Minimum Mean Square Error (MMSE) Equalizer**。

:::: definition 最小均方误差准则 MMSE Criterion
**最小均方误差准则 MMSE** 通过优化均衡器抽头系数，使判决前输出 $z_k$ 与目标符号估计 $\hat{b}_k$（训练阶段为已知训练符号）之间误差 $e_k = z_k - \hat{b}_k$ 的均方值达到最小：

$$
J = E\left[ \left| e_k \right|^2 \right].
$$
::::

目标函数 $J$ 是均衡器抽头系数的多维二次凸函数，形如向上开口的抛物碗，因此存在唯一的全局最小值。设均衡器包含 $M$ 个抽头、接收样本向量为 $\mathbf{r}_k = [r_k, r_{k-1}, \dots, r_{k-M+1}]^T$，令 $J$ 对抽头向量的梯度为零，即得矩阵形式的 **Wiener-Hopf 方程 Wiener-Hopf Equation**：

$$
\boxed{
\mathbf{R} \mathbf{c}_{\mathrm{opt}} = \mathbf{p},
\qquad
\mathbf{c}_{\mathrm{opt}} = \mathbf{R}^{-1} \mathbf{p}.
}
$$

其中：

- $\mathbf{R} = E\left[ \mathbf{r}_k \mathbf{r}_k^{*T} \right]$：接收信号样本的 $M \times M$ 自相关矩阵；
- $\mathbf{p} = E\left[ \mathbf{r}_k \hat{b}_k^* \right]$：接收样本与目标符号之间的 $M$ 维互相关向量；
- $\mathbf{c}_{\mathrm{opt}}$：使均方误差最小的最优抽头系数向量。

当统计量 $\mathbf{R}$ 与 $\mathbf{p}$ 已知时，可通过直接矩阵求逆、牛顿迭代法或最速下降法求得最优解。此外，**递推最小二乘算法 Recursive Least-Squares, RLS** 相比后文的 LMS 算法收敛更快，但每步涉及等价矩阵求逆运算，计算复杂度更高。

---

### 14-3-2 最小均方自适应迭代 LMS Adaptive Iteration

实际无线信道往往未知且随时间变化，接收机既无法预先获得精确的统计期望矩阵 $\mathbf{R}$ 与 $\mathbf{p}$，也难以实时承受高维矩阵求逆的计算开销。工程上由此采用直接基于接收采样序列逐次逼近最优解的自适应迭代算法——**最小均方算法 Least-Mean-Square, LMS**。

LMS 源于最速下降法，用当前瞬时平方误差 $\lvert e_k \rvert^2 = e_k e_k^*$ 替代统计期望 $E[\lvert e_k \rvert^2]$ 作为梯度估计，沿负梯度方向迭代更新每个复数抽头系数的实部、虚部及载波相位：

$$
\begin{aligned}
\operatorname{Re}\{c_n(i + 1)\} &= \operatorname{Re}\{c_n(i)\} - \Delta \frac{\partial \left| e_k \right|^2}{\partial \operatorname{Re}\{c_n\}}, \\
\operatorname{Im}\{c_n(i + 1)\} &= \operatorname{Im}\{c_n(i)\} - \Delta \frac{\partial \left| e_k \right|^2}{\partial \operatorname{Im}\{c_n\}}, \\
\phi(i + 1) &= \phi(i) - \Delta_\phi \frac{\partial \left| e_k \right|^2}{\partial \phi},
\end{aligned}
$$

其中 $i$ 为迭代序号，$\Delta$ 为迭代**步长 Step Size**。步长 $\Delta$ 的选取必须在收敛速度与稳态精度之间谨慎权衡：

- **$\Delta$ 过小**：初始收敛（捕获）缓慢，对时变信道的跟踪能力差；
- **$\Delta$ 过大**：算法稳定性变差，抽头系数在最优值附近剧烈振荡，稳态均方误差偏大。

> [!NOTE]
> 在纯实信号与无相位偏移的简化情形下，因 $e_k = \mathbf{c}^T \mathbf{r}_k - \hat{b}_k$，对 $\mathbf{c}$ 求偏导可得 $\partial e_k^2 / \partial \mathbf{c} = 2 e_k \mathbf{r}_k$，故 LMS 向量更新规则简化为 $\mathbf{c}(i + 1) = \mathbf{c}(i) - 2\Delta e_k \mathbf{r}_k$，每抽头每次迭代仅需极少乘加运算。

## 14-4 判决反馈均衡 Decision Feedback Equalisation

### 14-4-1 前馈与反馈结构 FFF and FBF Architecture

当多径信道出现极深频谱零点时，即使是 MMSE 线性均衡器也会受限于线性滤波结构，在抵消长拖尾 ISI 的同时付出明显的噪声放大代价。若利用已经正确判决的历史符号直接重构并减除它们对当前符号造成的后拖尾干扰，则该抵消支路完全不引入额外噪声，由此发展出非线性**判决反馈均衡（DFE）**。

:::: definition 判决反馈均衡器 Decision Feedback Equalizer
**判决反馈均衡器 Decision Feedback Equalizer, DFE** 由处理接收信号的**前馈滤波器（FFF）**与处理历史判决符号的**反馈滤波器（FBF）**组成，利用过去已判决符号直接抵消其对当前采样点产生的后向码间干扰。
::::

![alt text](<Lecture 14.attachments/dfe-structure.png>)

如上图结构所示，判决电路输入信号为前馈输出与反馈输出之差，误差信号及优化目标为

$$
J = E\left[ \left| e_k \right|^2 \right] \approx \left| e_k \right|^2,
\qquad
e_k = z_k - \hat{b}_k = \sum_{m = -M}^{M} c_m r_{k - m} - \sum_{n = 1}^{Q} q_n \hat{b}_{k - n} - \hat{b}_k.
$$

其中：

- $c_m$（$m = -M, \dots, M$）：前馈滤波器（FFF）抽头系数；
- $q_n$（$n = 1, \dots, Q$）：反馈滤波器（FBF）抽头系数；
- $\hat{b}_{k - n}$：过去第 $n$ 个时刻已输出的判决符号。

两侧滤波器的抽头间隔要求不同。前馈滤波器（FFF）允许采用小于符号周期 $T$ 的抽头间距，称为**分数间隔均衡器 Fractionally Spaced Equalizer**，工程上常取 $2$ 倍或 $4$ 倍过采样以降低对采样定时的敏感度；而反馈滤波器（FBF）的输入是离散判决符号，因此其抽头间距必须严格等于符号周期 $T$。

---

### 14-4-2 反馈系数求解与错误传播 FBF Tap Computation and Error Propagation

反馈滤波器（FBF）的系数 $q_n$ 有两种获取途径：

1. **自适应递推更新**：与 FFF 系数一样采用 LMS 算法联合迭代求解，实现最小均方误差意义上的干扰抑制；
2. **解析直接计算**：在已知信道估计 $h_n$ 与 FFF 系数 $c_m$ 的条件下，直接算出级联响应的后向拖尾系数，实现精确的零后向 ISI 抵消：

$$
q_n = -\sum_{m = -M}^{M} c_m h_{n - m},
\qquad
n = 1, 2, \dots, Q.
$$

> [!NOTE]
> 上式沿用 Proakis 教材中反馈支路为加法汇总时的符号约定（$z_k = \sum c_m r_{k-m} + \sum q_n \hat{b}_{k-n}$）；若按结构图中减法汇总书写（$z_k = \sum c_m r_{k-m} - \sum q_n \hat{b}_{k-n}$），精确抵消对应的反馈抽头取正号 $q_n = +\sum_{m = -M}^{M} c_m h_{n - m}$。

由于反馈支路对已判决的洁净符号作加权运算而不放大信道噪声，DFE 在存在严重频谱衰落的信道下性能显著优于线性均衡器。其固有风险是**错误传播 Error Propagation**——一旦某一时刻发生判决错误，错误的 $\hat{b}_{k - n}$ 会送入反馈滤波器产生反向干扰，进而增加后续连续若干个符号误判的概率。

## 14-5 最大似然序列估计 MLSE Maximum Likelihood Sequence Estimation

### 14-5-1 维特比算法与三类均衡方案对比 Viterbi Algorithm and Comparison

线性均衡与 DFE 均属于逐符号独立判决架构，未能充分利用多径信道在相邻多个符号间建立的确定性状态关联。若接收机将整个发送符号序列作为联合估计对象，在所有合法序列中搜寻与接收波形距离最近的最可能路径，即可在 AWGN 与已知 ISI 信道下达到理论最优检测性能。

:::: definition 最大似然序列估计 Maximum Likelihood Sequence Estimation
**最大似然序列估计 Maximum Likelihood Sequence Estimation, MLSE** 利用已知信道冲激响应与**维特比算法 Viterbi Algorithm**，在网格图（Trellis Diagram）中联合搜索最可能发送的整条符号序列。
::::

设调制符号字母表大小为 $m$，等效离散信道冲激响应长度为 $K$ 个采样点，则信道记忆由前 $K - 1$ 个历史符号决定，对应状态网格图包含

$$
\boxed{
N_{\mathrm{states}} = m^{K - 1}
}
$$

个状态，且每个状态在每个采样时刻具有 $m$ 条允许的状态转移分支。

MLSE 既不存在线性均衡的噪声放大，也避免了 DFE 的反馈错误传播，检测性能最优。但由于状态数随调制阶数 $m$ 与信道记忆长度 $K - 1$ 呈指数级增长，其计算复杂度在宽带长时延信道或高阶调制下迅速变得不可承受，仅适用于信道记忆较短且调制阶数较低的系统（如 GSM）。

三类基本均衡方案的综合性能与复杂度对比如下：

| 均衡方案 | 检测性能 | 实现复杂度 | 核心特点与局限 |
| --- | :---: | :---: | --- |
| **线性均衡（LE: ZF / MMSE / LMS）** | 一般 | 低 | 结构简单，但面对信道深衰落时会显著放大噪声 |
| **判决反馈均衡（DFE）** | 较好 | 中 | 反馈消除后向 ISI 且不放大噪声，存在错误传播风险 |
| **最大似然序列估计（MLSE-VA）** | 最优 | 高 | 联合序列最优检测，状态数 $m^{K - 1}$ 随信道长度指数增长 |

## 14-6 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 均衡频域目标 | $Z(f) = B(f) H(f) E(f)$ 逼近无 ISI 平坦谱或升余弦谱 | 补偿多径信道的频率选择性衰落 |
| 迫零均衡（ZF） | $f_k = \sum_{m=-M}^M c_m h_{k-m} = \delta[k]$，$\mathbf{c} = \mathbf{X}^{-1}\mathbf{y}$ | 消除中心 $2M+1$ 点 ISI，但深衰落处噪声放大严重 |
| MMSE 与 Wiener-Hopf 方程 | 最小化 $J = E[\lvert e_k \rvert^2]$，$\mathbf{R}\mathbf{c}_{\mathrm{opt}} = \mathbf{p}$ | 联合权衡 ISI 抑制与噪声放大 |
| LMS 自适应迭代 | 沿瞬时平方误差 $\lvert e_k \rvert^2$ 负梯度按步长 $\Delta$ 迭代 | 无需已知 $\mathbf{R},\mathbf{p}$；$\Delta$ 权衡收敛速度与稳定性 |
| 判决反馈均衡（DFE） | FFF（可分数间隔）$+$ FBF（必为符号间隔 $T$） | 消除后向 ISI 且不放大噪声，存在错误传播 |
| MLSE 维特比均衡 | 网格状态数 $m^{K - 1}$，每状态 $m$ 条转移 | 理论最优性能，复杂度随信道记忆长度指数增长 |
