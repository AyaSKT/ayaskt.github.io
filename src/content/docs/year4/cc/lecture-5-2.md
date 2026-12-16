---
title: '5-2 Nonlinear Codes with Low Redundancy'
description: '5-7 冗余、Singleton 缺陷与研究问题 Redundancy, Singleton Defect and Problem Formulation / 5-7-1 冗余度、缺陷与最小冗余 Redundancy, Defect and Minimum Redundancy…'
section: 'year4'
category: '纠错编码 CC'
order: 9
courseId: 'cc'
updatedAt: '2026-11-06T17:27:10+08:00'
math: true
---
## 章节目录

- [5-7 冗余、Singleton 缺陷与研究问题 Redundancy, Singleton Defect and Problem Formulation](#5-7-冗余singleton-缺陷与研究问题-redundancy-singleton-defect-and-problem-formulation)
  - [5-7-1 冗余度、缺陷与最小冗余 Redundancy, Defect and Minimum Redundancy](#5-7-1-冗余度缺陷与最小冗余-redundancy-defect-and-minimum-redundancy)
  - [5-7-2 线性码缺陷长度与主 MDS 猜想 Maximum Length Nq(d, s) and Main MDS Conjecture](#5-7-2-线性码缺陷长度与主-mds-猜想-maximum-length-nqd-s-and-main-mds-conjecture)
- [5-8 基于整数幂和同余的非线性码构造 Power-Sum Congruence Construction](#5-8-基于整数幂和同余的非线性码构造-power-sum-congruence-construction)
  - [5-8-1 VT 码的启发与幂和约束码 Cd(b) VT Codes and Power-Sum Codes Cd(b)](#5-8-1-vt-码的启发与幂和约束码-cdb-vt-codes-and-power-sum-codes-cdb)
  - [5-8-2 最小距离证明：擦除恢复与范德蒙德方程 Distance Proof via Erasure Recovery](#5-8-2-最小距离证明擦除恢复与范德蒙德方程-distance-proof-via-erasure-recovery)
  - [5-8-3 码字数下界与冗余上界 Code Size Lower Bound and Redundancy Upper Bound](#5-8-3-码字数下界与冗余上界-code-size-lower-bound-and-redundancy-upper-bound)
- [5-9 非线性码与最优线性码的冗余对比 Comparison with Optimal Linear Codes](#5-9-非线性码与最优线性码的冗余对比-comparison-with-optimal-linear-codes)
  - [5-9-1 d = 3 情形下的严格超越与码长区间 Strict Improvement for d = 3](#5-9-1-d--3-情形下的严格超越与码长区间-strict-improvement-for-d--3)
  - [5-9-2 更大最小距离下的条件超越结果 Conditional Improvement for Larger d](#5-9-2-更大最小距离下的条件超越结果-conditional-improvement-for-larger-d)
- [5-10 高效译码算法 Decoding Algorithms](#5-10-高效译码算法-decoding-algorithms)
  - [5-10-1 擦除译码与单符号对抗性错误译码 Erasure and Single-Error Decoding](#5-10-1-擦除译码与单符号对抗性错误译码-erasure-and-single-error-decoding)
  - [5-10-2 广义 RS 码与多符号对抗性错误译码 Generalized RS Codes and Multi-Error Decoding](#5-10-2-广义-rs-码与多符号对抗性错误译码-generalized-rs-codes-and-multi-error-decoding)
- [5-11 本讲小结 Summary](#5-11-本讲小结-summary)

## 5-7 冗余、Singleton 缺陷与研究问题 Redundancy, Singleton Defect and Problem Formulation

### 5-7-1 冗余度、缺陷与最小冗余 Redundancy, Defect and Minimum Redundancy

前几讲反复强调线性码凭借向量空间结构具备极佳的编译码便利性，且 $B_q(n, d) \le A_q(n, d)$。一个极具吸引力的前沿理论问题是：**在相同的码长 $n$、字母表大小 $q$ 与最小距离 $d$ 下，非线性码究竟能否严格打破最优线性码的容量天花板，实现更低的冗余（更多的码字）？** 本讲基于课题组关于**低冗余非线性码 Nonlinear Codes with Low Redundancy** 的专题研究，系统回答这一问题并给出显式构造与拟线性时间译码算法。

对任意 $q$ 元 $(n, M, d)$-码 $C$，从冗余视角改写传输率：

:::: definition 冗余与 Singleton 缺陷 Redundancy and Singleton Defect
设 $C$ 为 $q$ 元 $(n, M, d)$-码：
1. **冗余 Redundancy** 定义为

$$
\boxed{
r(C) \triangleq n - \log_q M,
\qquad
R(C) = \frac{\log_q M}{n} = 1 - \frac{r(C)}{n}.
}
$$

线性码的 $M = q^k$，因此其冗余必为**整数** $r(C) = n - k$；而一般非线性码的冗余可以取**非整数**。
2. 由 Singleton 界，恒有 $r(C) \ge d - 1$。两者之差定义为 **Singleton 缺陷（Singleton 亏格）Singleton Defect**：

$$
\boxed{
s(C) \triangleq r(C) - d(C) + 1 \ge 0.
}
$$

对线性码而言：
- $s(C) = 0 \iff d = n - k + 1$，称为 **MDS 码**；
- $s(C) = 1 \iff d = n - k$，称为**几乎 MDS 码 Almost MDS (AMDS) Code**。
::::

由于最小距离 $d$ 同时决定了擦除纠错能力（$d - 1$ 个擦除）和对抗替换纠错能力（$\lfloor (d - 1)/2 \rfloor$ 个错误），编码理论的核心博弈可以简洁地表述为在 $r(C)$ 尽可能小与 $d(C)$ 尽可能大之间取得最优权衡。

记 $A_q(n, d)$ 为一般码的最大码字数，$K_q(n, d)$（即第 5-1 讲的 $B_q(n, d)$）为线性码的最大码字数，对应定义两类码的**最小冗余 Minimum Redundancy**：

$$
r_q(n, d) \triangleq n - \log_q A_q(n, d),
\qquad
r_q^{\mathrm{L}}(n, d) \triangleq n - \log_q K_q(n, d).
$$

显然恒有 $r_q(n, d) \le r_q^{\mathrm{L}}(n, d)$。本讲的核心目标是寻找满足**严格不等式**

$$
\boxed{
r_q(n, d) < r_q^{\mathrm{L}}(n, d)
\iff
A_q(n, d) > K_q(n, d)
}
$$

的显式非线性码构造及其参数区间。

---

### 5-7-2 线性码缺陷长度与主 MDS 猜想 Maximum Length Nq(d, s) and Main MDS Conjecture

由于线性码的冗余 $r_q^{\mathrm{L}}(n, d)$ 只能取整数，一旦码长 $n$ 超过某个阈值，线性码的冗余便发生整数阶跃（例如从 $2$ 增至 $3$，或从 $3$ 增至 $4$）；而非线性码的冗余可连续增长，从而在阶跃点之后的码长区间内取得严格更低的冗余。

定义 **$N_q(d, s)$** 为给定字母表大小 $q$（素数幂）、最小距离 $d$ 与缺陷 $s$ 时，**$q$ 元线性码所能达到的最大码长 $n$**：
- **缺陷 $s = 0$（MDS 码最大码长）**：已知 $N_q(d, 0) \ge q + 1$。著名的**主 MDS 猜想 Main MDS Conjecture** 断言（对非平凡 MDS 码 $2 \le k \le n - 2$）：

$$
N_q(d, 0) =
\begin{cases}
q + 2, & \text{若 } 2 \mid q \text{ 且冗余 } n - k = 3 \text{ 或 } k = 3, \\
q + 1, & \text{其他情形.}
\end{cases}
$$

特别地，当 $d = 3$ 时（MDS 码冗余为 $n - k = 2$），精确已知 **$N_q(3, 0) = q + 1$**（可由汉明界或两行校验矩阵任意两列线性无关直接证得：$\mathbb{F}_q^2$ 恰有 $(q^2 - 1)/(q - 1) = q + 1$ 个一维子空间）；
- **缺陷 $s = 1$（Almost MDS 码，$d = 3$）**：冗余 $n - k = 3$，校验矩阵为 $3 \times n$ 且任意两列线性无关，最大列数由 $q$ 元汉明码 $\mathrm{Ham}(3, q)$ 达到，精确值为

$$
N_q(3, 1) = \frac{q^3 - 1}{q - 1} = q^2 + q + 1.
$$

:::: tip
虽然汉明码在 $n = (q^r - 1)/(q - 1)$ 处达到完备最优（$A_q(n, 3) = q^{n-r}$），但一旦 $n$ 不是该特殊形式，或者 $q$ 不是素数幂，确定 $A_q(n, 3)$ 乃至检验线性冗余是否最优仍然是开放问题——正是在 $n$ 刚越过 $q + 1$ 或 $q^2 + q + 1$ 的窗口内，非线性码展现出了显著优势。
::::

## 5-8 基于整数幂和同余的非线性码构造 Power-Sum Congruence Construction

### 5-8-1 VT 码的启发与幂和约束码 Cd(b) VT Codes and Power-Sum Codes Cd(b)

整数字母表上的加权同余校验最早由 Varshamov 与 Tenengolts 提出用于纠正插入/删除错误：

:::: definition VT 码 Varshamov-Tenengolts (VT) Code
对 $a \in \{0, 1, \dots, n\}$，二元 **VT 码（Varshamov-Tenengolts 码）** 定义为

$$
\mathrm{VT}_a(n) \triangleq \left\{\mathbf{c} = (c_1, \dots, c_n) \in \{0, 1\}^n : \sum_{i=1}^{n} i\, c_i \equiv a \pmod{n + 1}\right\}.
$$
::::

Levenshtein 证明了 $\mathrm{VT}_a(n)$ 可以纠正单个删除（Deletion）或单个插入（Insertion）错误。受这种整数加权同余思想的启发，将其推广为**多阶幂和同余约束**，即可针对**汉明距离**构造出适用于任意整数 $q > 1$（不要求 $q$ 为素数幂）的低冗余非线性纠错码。

:::: definition 幂和校验函数与幂和约束码 Cd(b) Power-Sum Code Cd(b)
设整数 $q > 1$、$n > 2$、$3 \le d \le n$，取字母表 $[0, q - 1] = \{0, 1, \dots, q - 1\}$。令 **$\ell$ 为满足 $\ell \ge \max\{n, q\}$ 的最小素数**，记零阶模数为

$$
m_0 \triangleq (d - 1)(q - 1) + 1.
$$

对任意整数向量 $\mathbf{x} = (x_1, \dots, x_n) \in [0, q - 1]^n$，定义各阶**整数幂和函数 Power-Sum Functions**：

$$
t_j(\mathbf{x}) \triangleq \sum_{i=1}^{n} i^j x_i, \qquad j = 0, 1, \dots, d - 2.
$$

给定校验余数向量 $\mathbf{b} = (b_0, b_1, \dots, b_{d - 2})$（其中 $b_0 \in [0, m_0 - 1]$，$b_j \in [0, \ell - 1]$ 对 $1 \le j \le d - 2$），定义**幂和约束码** $C_d(\mathbf{b})$ 为

$$
\boxed{
C_d(\mathbf{b}) \triangleq \left\{\boldsymbol{\alpha} \in [0, q - 1]^n :
\begin{aligned}
t_0(\boldsymbol{\alpha}) &\equiv b_0 \pmod{(d - 1)(q - 1) + 1}, \\
t_j(\boldsymbol{\alpha}) &\equiv b_j \pmod{\ell}, \quad 1 \le j \le d - 2
\end{aligned}
\right\}.
}
$$
::::

> [!NOTE]
> $t_0(\boldsymbol{\alpha})$ 的模数为 $m_0 = (d - 1)(q - 1) + 1$（通常远小于素数 $\ell$），而高阶幂和 $t_1, \dots, t_{d - 2}$ 的模数为素数 $\ell$。以较小的模数 $m_0$ 替代一个大模数 $\ell$，降低了校验约束的总状态数，从而直接减小了码的冗余。

---

### 5-8-2 最小距离证明：擦除恢复与范德蒙德方程 Distance Proof via Erasure Recovery

:::: definition 引理（幂和约束码的距离下界） Minimum Distance of Cd(b)
对任意 $d \ge 3$ 与任意余数向量 $\mathbf{b}$，码 $C_d(\mathbf{b})$ 的汉明最小距离满足

$$
\boxed{
d\left(C_d(\mathbf{b})\right) \ge d.
}
$$
::::

**证明（擦除唯一恢复法）**：
一个分组码的最小距离至少为 $d$，**当且仅当**它能够唯一纠正任意 $d - 1$ 个擦除错误（因为若存在两不同码字距离 $\le d - 1$，把它们不同的位置全部擦除就无法区分）。

设码字 $\boldsymbol{\alpha} = (\alpha_1, \dots, \alpha_n) \in C_d(\mathbf{b})$ 在下标集合 $S = \{k_1, k_2, \dots, k_{d - 1}\} \subseteq \{1, \dots, n\}$（$1 \le k_1 < k_2 < \dots < k_{d - 1} \le n$）处的 $d - 1$ 个符号被擦除，其余位置已知。
1. **由 $t_0$ 精确恢复被擦除符号的整数和**：计算所有未擦除符号之和 $c = \sum_{i \in [n] \setminus S} \alpha_i$，则被擦除的 $d - 1$ 个符号之和满足

$$
\sum_{i \in S} \alpha_i = \sum_{i=1}^{n} \alpha_i - \sum_{i \in [n] \setminus S} \alpha_i \equiv b_0 - c \pmod{(d - 1)(q - 1) + 1}.
$$

由于每个 $\alpha_i \in [0, q - 1]$，这 $d - 1$ 个未知整数之和必然落在区间 $[0,\; (d - 1)(q - 1)]$ 内，其可能取值总数恰为 $(d - 1)(q - 1) + 1 = m_0$。因此，该同余式**唯一且精确地确定了整数和 $c_0 \triangleq \sum_{i \in S} \alpha_i$ 的准确整数值**（无模回绕歧义），进而可将其无损约化至 $\mathbb{Z}_\ell$ 中。

2. **联立范德蒙德方程组求解各个擦除符号**：对每个 $1 \le j \le d - 2$，由 $t_j(\boldsymbol{\alpha}) \equiv b_j \pmod{\ell}$ 减去已知项，算得

$$
c_j \triangleq \left(b_j - \sum_{i \in [n] \setminus S} i^j \alpha_i\right) \bmod \ell \equiv \sum_{m=1}^{d - 1} k_m^j \alpha_{k_m} \pmod{\ell}.
$$

把 $c_0 \bmod \ell$ 与 $c_1, \dots, c_{d-2}$ 合并为列向量 $\mathbf{c}^T = (c_0, c_1, \dots, c_{d - 2})^T \in \mathbb{Z}_\ell^{d - 1}$，未知擦除向量 $\mathbf{x} = (\alpha_{k_1}, \dots, \alpha_{k_{d - 1}})$ 满足 $\mathbb{F}_\ell$ 上的线性方程组：

$$
\begin{bmatrix}
1 & 1 & \cdots & 1 \\
k_1 & k_2 & \cdots & k_{d - 1} \\
\vdots & \vdots & \ddots & \vdots \\
k_1^{d - 2} & k_2^{d - 2} & \cdots & k_{d - 1}^{d - 2}
\end{bmatrix}
\begin{bmatrix}
\alpha_{k_1} \\
\alpha_{k_2} \\
\vdots \\
\alpha_{k_{d - 1}}
\end{bmatrix}
\equiv
\begin{bmatrix}
c_0 \\
c_1 \\
\vdots \\
c_{d - 2}
\end{bmatrix}
\pmod{\ell}.
$$

由于 $1 \le k_1 < k_2 < \dots < k_{d - 1} \le n \le \ell$，各坐标编号 $k_1, \dots, k_{d - 1}$ 在素域 $\mathbb{F}_\ell$ 中两两互异，系数矩阵为可逆的 $(d - 1) \times (d - 1)$ **范德蒙德矩阵**，因此 $\mathbf{x}$ 在 $\mathbb{F}_\ell$ 中有唯一解；又因 $\alpha_{k_m} \in [0, q - 1]$ 且 $q \le \ell$，每个符号由其在 $\mathbb{F}_\ell$ 中的值唯一还原。故 $C_d(\mathbf{b})$ 可纠正任意 $d - 1$ 个擦除错误，必有 $d(C_d(\mathbf{b})) \ge d$。

---

### 5-8-3 码字数下界与冗余上界 Code Size Lower Bound and Redundancy Upper Bound

:::: definition 定理（幂和构造的码字数下界） Lower Bound on Aq(n, d)
对任意整数 $q > 1$、$n > 2$、$3 \le d \le n$，令 $\ell$ 为满足 $\ell \ge \max\{q, n\}$ 的最小素数，则恒有

$$
\boxed{
A_q(n, d) \ge \frac{q^n}{\left((d - 1)(q - 1) + 1\right)\ell^{d - 2}},
}
$$

等价地，最小冗余满足上界

$$
r_q(n, d) \le \log_q\!\left((d - 1)(q - 1) + 1\right) + (d - 2)\log_q \ell.
$$
::::

**证明（抽屉原理 / 空间划分）**：
全空间 $[0, q - 1]^n$ 中的每一个向量 $\boldsymbol{\alpha}$ 都唯一对应一个校验余数向量 $\mathbf{b} \in [0, (d - 1)(q - 1)] \times [0, \ell - 1]^{d - 2}$，因此全部 $C_d(\mathbf{b})$ 构成了 $[0, q - 1]^n$ 的一个互不相交划分：

$$
\bigsqcup_{\mathbf{b}} C_d(\mathbf{b}) = [0, q - 1]^n.
$$

余数向量 $\mathbf{b}$ 的总个数为 $N_{\text{cls}} = \left((d - 1)(q - 1) + 1\right)\ell^{d - 2}$。由平均原理（抽屉原理），必然至少存在某个 $\mathbf{b}^*$，使得其码字数不小于平均值：

$$
\lvert C_d(\mathbf{b}^*) \rvert \ge \frac{q^n}{\left((d - 1)(q - 1) + 1\right)\ell^{d - 2}}.
$$

结合前引理 $d(C_d(\mathbf{b}^*)) \ge d$，即得 $A_q(n, d)$ 的下界。

## 5-9 非线性码与最优线性码的冗余对比 Comparison with Optimal Linear Codes

### 5-9-1 d = 3 情形下的严格超越与码长区间 Strict Improvement for d = 3

当最小距离 $d = 3$ 时，幂和构造仅需两个约束（$m_0 = 2q - 1$ 与一个素数模 $\ell$），下界简化为

$$
A_q(n, 3) \ge \frac{q^n}{(2q - 1)\ell},
\qquad
r_q(n, 3) \le \log_q(2q - 1) + \log_q \ell.
$$

结合数论中的**伯特兰–切比雪夫定理（伯特兰公设）Bertrand's Postulate**（对任意正整数 $n$，区间 $[n, 2n)$ 内必存在至少一个素数 $\ell$），可证明在若干连续码长区间内，该非线性码的冗余严格低于最优线性码。

:::: definition 推论（d = 3 严格超越最优线性码的码长区间） Strict Improvement Intervals for d = 3
设 $q$ 为素数幂：
1. **越过 MDS 长度（$s = 0$ 阶跃区间）**：对任意满足

$$
\boxed{
q + 2 \le n \le \frac{q^3}{4q - 2}
}
$$

的码长 $n$，恒有 $r_q(n, 3) < r_q^{\mathrm{L}}(n, 3)$（此时最优线性码冗余至少为 $3$）；

2. **越过 Almost MDS 长度（$s = 1$ 阶跃区间）**：对任意满足

$$
\boxed{
q^2 + q + 1 < n \le \frac{q^4}{4q - 2}
}
$$

的码长 $n$，恒有 $r_q(n, 3) < r_q^{\mathrm{L}}(n, 3)$（此时最优线性码冗余至少为 $4$）。
::::

**证明**：
- **情况 1（$s = 0$）**：因 $N_q(3, 0) = q + 1$，当 $n \ge q + 2$ 时不存在冗余为 $2$ 的线性 MDS 码，故最优线性码冗余至少为 $3$，即 $K_q(n, 3) \le q^{n - 3}$。另一方面，由伯特兰公设，最小素数 $\ell \ge n$ 满足 $\ell < 2n$（因 $n > q$，故 $\max\{n, q\} = n$）。当 $n \le \dfrac{q^3}{4q - 2}$ 时，$(2q - 1)\cdot 2n \le q^3$，于是

$$
A_q(n, 3) \ge \frac{q^n}{(2q - 1)\ell} > \frac{q^n}{(2q - 1) \cdot 2n} \ge q^{n - 3} \ge K_q(n, 3),
$$

从而 $r_q(n, 3) < 3 \le r_q^{\mathrm{L}}(n, 3)$。

- **情况 2（$s = 1$）**：因 $N_q(3, 1) = q^2 + q + 1$，当 $n > q^2 + q + 1$ 时不存在冗余为 $3$ 的线性码，故 $K_q(n, 3) \le q^{n - 4}$。同样取素数 $\ell \in [n, 2n)$，当 $n \le \dfrac{q^4}{4q - 2}$ 时 $(2q - 1)\cdot 2n \le q^4$，得

$$
A_q(n, 3) \ge \frac{q^n}{(2q - 1)\ell} > \frac{q^n}{(2q - 1) \cdot 2n} \ge q^{n - 4} \ge K_q(n, 3),
$$

从而 $r_q(n, 3) < 4 \le r_q^{\mathrm{L}}(n, 3)$。

下表汇总课件给出的三组具体数值对比（Table I – Table III），直观展示非线性码如何实现非整数低冗余：

**Table I & II：$q = 4$ 与 $q = 3$，$d = 3$ 时的冗余对比**

| $q$ | 码长 $n$ | $d$ | 非线性冗余上界 $r_q(n, 3)$ | 最优线性冗余 $r_q^{\mathrm{L}}(n, 3)$ |
| :---: | :---: | :---: | :---: | :---: |
| $4$ | $22 \sim 23$（$\ell = 23$） | $3$ | $3.67$ | $4$ |
| $4$ | $24 \sim 27$（$\ell = 29$） | $3$ | $3.83$ | $4$ |
| $4$ | $90 \sim 97$（$\ell = 97$） | $3$ | $4.70$ | $5$ |
| $3$ | $122 \sim 127$（$\ell = 127$） | $3$ | $5.87$ | $6$ |

**Table III：$q = 7, 8, 9$，$d = 3$ 时满足 $r_q(n, 3) < r_q^{\mathrm{L}}(n, 3)$ 的保证码长区间**

| $q$ | 缺陷 $r = 0$ 区间（$q+2 \le n \le \lfloor \frac{q^3}{4q-2} \rfloor$） | 缺陷 $r = 1$ 区间（$q^2+q+1 < n \le \lfloor \frac{q^4}{4q-2} \rfloor$） | 冗余关系 |
| :---: | :---: | :---: | :---: |
| $7$ | $9 \le n \le 13$ | $58 \le n \le 92$ | $r_7(n, 3) < r_7^{\mathrm{L}}(n, 3)$ |
| $8$ | $10 \le n \le 17$ | $74 \le n \le 136$ | $r_8(n, 3) < r_8^{\mathrm{L}}(n, 3)$ |
| $9$ | $11 \le n \le 21$ | $92 \le n \le 197$ | $r_9(n, 3) < r_9^{\mathrm{L}}(n, 3)$ |

---

### 5-9-2 更大最小距离下的条件超越结果 Conditional Improvement for Larger d

若主 MDS 猜想对 $q$ 元 MDS 码成立，且码长 $n$ 本身取素数（从而最小素数 $\ell = n$，省去伯特兰公设的 $2$ 倍松弛），则当 $n > q + 2$ 时线性码的冗余至少为 $d$（$K_q(n, d) \le q^{n - d}$）。比较 $((d-1)(q-1) + 1)n^{d-2} < q^d$ 即得如下定理：

:::: definition 定理（更大距离 $d \ge 3$ 的条件超越结论） Conditional Improvement for Larger d
设 $q$ 为素数幂、$n$ 为素数，且主 MDS 猜想对 $q$ 元 MDS 码成立。若 $3 \le d \le n - 2$ 且 $n$ 满足

$$
\boxed{
q + 2 < n \le \left(\frac{q^d}{(d - 1)(q - 1) + 1}\right)^{\frac{1}{d - 2}},
}
$$

则必有 $r_q(n, d) < r_q^{\mathrm{L}}(n, d)$。
::::

:::: stem L5-2-E1
验证课件中的三组更大距离算例（主 MDS 猜想成立下，验证非线性码冗余上界严格小于最优线性冗余 $d$）：
1. $q = 13,\; d = 5,\; n \in \{17, 19\}$；
2. $q = 17,\; d = 5,\; n \in \{19, 23\}$；
3. $q = 32,\; d = 7,\; n \in \{37, 41, 43\}$。
::::

:::: solution
因 $n > q + 2$ 且 $n$ 为素数，有 $\ell = n$，线性码冗余满足 $r_q^{\mathrm{L}}(n, d) = d$，而非线性码冗余上界为 $r_q(n, d) \le \log_q\!\left(((d-1)(q-1)+1)n^{d-2}\right)$：

1. $q = 13, d = 5$：$m_0 = 4 \times 12 + 1 = 49$。取最大素数 $n = 19$，有 $49 \times 19^3 = 336{,}091$，而 $13^5 = 371{,}293$，故
   $$
   r_{13}(19, 5) \le \log_{13}(336{,}091) \approx 4.96 < 5 = r_{13}^{\mathrm{L}}(19, 5)
   $$
   （$n = 17$ 时冗余更小）。
2. $q = 17, d = 5$：$m_0 = 4 \times 16 + 1 = 65$。取 $n = 23$，有 $65 \times 23^3 = 790{,}855 < 17^5 = 1{,}419{,}857$，故
   $$
   r_{17}(23, 5) \le \log_{17}(790{,}855) \approx 4.79 < 5 = r_{17}^{\mathrm{L}}(23, 5).
   $$
3. $q = 32, d = 7$：$m_0 = 6 \times 31 + 1 = 187$。取 $n = 43$，有 $187 \times 43^5 = 2.749 \times 10^{10} < 32^7 = 3.436 \times 10^{10}$，故
   $$
   r_{32}(43, 7) \le \log_{32}(187 \times 43^5) \approx 6.72 < 7 = r_{32}^{\mathrm{L}}(43, 7).
   $$
::::

## 5-10 高效译码算法 Decoding Algorithms

### 5-10-1 擦除译码与单符号对抗性错误译码 Erasure and Single-Error Decoding

幂和约束码 $C_d(\mathbf{b})$ 不仅具备低冗余优势，而且两类信道错误都存在高效的低复杂度译码算法：

1. **擦除错误译码（纠正至多 $d - 1$ 个擦除）**：
   直接按 5-8-2 节证明过程执行：先由 $t_0$ 模 $m_0$ 恢复擦除符号的精确整数和 $c_0$，再在 $\mathbb{Z}_\ell$ 上求解 $(d - 1) \times (d - 1)$ 范德蒙德线性方程组。因 $\ell = O(n)$、单次域运算为 $O(\log^2 n)$ 比特操作，总复杂度为

$$
O\left(d^3 \log^2 n\right).
$$

2. **对抗性错误译码——情形 1（单错误 $\tau = \lfloor (d - 1)/2 \rfloor = 1$）**：
   设收到字 $\mathbf{y} = (y_1, \dots, y_n) \in [0, q - 1]^n$，至多发生 $1$ 处替换错误：
   - **Step 1（无错校验）**：计算 $t_0(\mathbf{y}) \bmod m_0$ 与 $t_j(\mathbf{y}) \bmod \ell$（$1 \le j \le d - 2$）。若全部与 $b_0, b_1, \dots, b_{d - 2}$ 吻合，则 $\mathbf{y}$ 本身即合法码字，直接输出 $\mathbf{y}$；否则进入 Step 2；
   - **Step 2（单坐标增量搜索）**：实际上，由 $t_0(\mathbf{z}) \equiv b_0 \pmod{m_0}$ 可唯一确定差值 $\Delta = \alpha - y_k \in [-(q-1), q-1]$（因为 $m_0 = (d-1)(q-1)+1 \ge 2q - 1$ 覆盖了全部 $2q - 1$ 种可能差值），再由 $t_1(\mathbf{z}) - t_1(\mathbf{y}) \equiv k \cdot \Delta \pmod{\ell}$ 即可直接确定错误位置 $k$；或如课件所述，逐一尝试将第 $k$ 位 $y_k$ 替换为 $\alpha \in [0, q - 1] \setminus \{y_k\}$，利用增量公式快速更新校验和：

$$
\begin{aligned}
t_0(\mathbf{z}) &\equiv t_0(\mathbf{y}) + (\alpha - y_k) \pmod{(d - 1)(q - 1) + 1}, \\
t_j(\mathbf{z}) &\equiv t_j(\mathbf{y}) + k^j(\alpha - y_k) \pmod{\ell}, \qquad 1 \le j \le d - 2,
\end{aligned}
$$

   找到唯一满足全部校验方程的 $(k, \alpha)$ 后输出修正字 $\mathbf{z}$。该算法总比特运算复杂度为 **$O(n \log^2 n)$**。

---

### 5-10-2 广义 RS 码与多符号对抗性错误译码 Generalized RS Codes and Multi-Error Decoding

当纠错能力 $\tau = \lfloor (d - 1)/2 \rfloor > 1$ 时，穷举多位置错误组合将带来指数级复杂度。为保持拟线性时间复杂度，可将幂和约束码嵌入素域 $\mathbb{F}_\ell$ 上的**广义里德–所罗门码**中，复用 GRS 码的快速伴随式译码器。

:::: definition 广义里德–所罗门码 Generalized Reed-Solomon (GRS) Code
设 $\mathbb{F}$ 为域，任选 $n$ 个非零缩放因子 $\mathbf{v} = (v_1, \dots, v_n) \in (\mathbb{F}^\times)^n$（不必互异）与 $n$ 个**两两互异**的求值点 $\boldsymbol{\alpha} = (\alpha_1, \dots, \alpha_n) \in \mathbb{F}^n$（$n \le \lvert \mathbb{F} \rvert$）。对 $0 \le k \le n$，定义**广义 Reed-Solomon 码**为

$$
\boxed{
\mathrm{GRS}_{n, k}(\boldsymbol{\alpha}, \mathbf{v}) \triangleq \left\{\left(v_1 f(\alpha_1), \dots, v_n f(\alpha_n)\right) : f \in \mathbb{F}[x]_{< k}\right\}.
}
$$
::::

GRS 码具有三条极佳的代数与算法性质：
1. **MDS 性**：对 $0 < k < n$，$\mathrm{GRS}_{n, k}(\boldsymbol{\alpha}, \mathbf{v})$ 是 $[n, k, n - k + 1]$ MDS 码；
2. **对偶封闭性**：GRS 码的对偶码 $\mathrm{GRS}_{n, k}(\boldsymbol{\alpha}, \mathbf{v})^\perp$ **仍然是 GRS 码**（且为 $[n, n - k, k + 1]$ MDS 码）；
3. **拟线性伴随式译码**：对任意 $[n, k]$-GRS 码，基于快速多项式算术的伴随式译码复杂度仅为 $O\left(n \log n + (n - k)\log^2(n - k)\right)$（或写为 $O(n \log(d - 1) + (d - 1)\log^2(d - 1))$ 次域运算）。

**对抗性错误译码——情形 2（多错误 $\tau > 1$）**：
考察素域 $\mathbb{Z}_\ell = \mathbb{F}_\ell$ 上求值点为 $(1, 2, \dots, n)$、缩放因子全为 $1$、维数为 $d - 1$ 的 RS 码的对偶码 $\mathcal{A}$：
- $\mathcal{A}$ 是一个 $[n, n - d + 1, d]$ **广义 Reed-Solomon 码**；
- $\mathcal{A}$ 的 $(d - 1) \times n$ 校验矩阵 $\mathbf{H}_{\mathcal{A}}$ 恰是以 $i^j$（$0 \le j \le d - 2,\; 1 \le i \le n$）为元素的范德蒙德矩阵。

设发送码字为 $\boldsymbol{\alpha} \in C_d(\mathbf{b})$，接收字为 $\mathbf{y}$，错误向量为 $\mathbf{e} = \mathbf{y} - \boldsymbol{\alpha}$（非零分量至多 $\tau \le \lfloor (d - 1)/2 \rfloor$ 个）。注意每个错误分量的绝对值 $\lvert e_i \rvert \le q - 1$，因此错误向量各分量之和满足

$$
\left\lvert \sum_{i=1}^{n} e_i \right\rvert \le \tau(q - 1) \le \frac{(d - 1)(q - 1)}{2} < \frac{m_0}{2}.
$$

这一不等式保证了**$\sum_{i=1}^n e_i$ 的精确带符号整数值可由 $(t_0(\mathbf{y}) - b_0) \bmod m_0$ 唯一无歧义地进行整数提升（Lifting）并嵌入 $\mathbb{Z}_\ell$**。

由此得到**两步 GRS 归约译码算法**：
1. **Step 1（构造 GRS 伴随式）**：计算接收字的幂和余数 $t_0(\mathbf{y}) \bmod m_0$ 与 $t_j(\mathbf{y}) \bmod \ell$（$1 \le j \le d - 2$）；将 $t_0$ 差值唯一还原为 $\mathbb{Z}_\ell$ 中元素，拼出伴随式向量

$$
\mathbf{s} = \left(s_0,\; (t_1(\mathbf{y}) - b_1) \bmod \ell,\; \dots,\; (t_{d - 2}(\mathbf{y}) - b_{d - 2}) \bmod \ell\right) \in \mathbb{Z}_\ell^{d - 1}
$$

（或按符号约定取 $\mathbf{b} - \mathbf{t}(\mathbf{y})$，即对应 $-\mathbf{e}$ 的伴随式），它恰等于错误向量 $\mathbf{e} = \mathbf{y} - \boldsymbol{\alpha}$ 在广义 RS 码 $\mathcal{A}$ 下的伴随式 $\mathbf{e}\mathbf{H}_{\mathcal{A}}^T$。
2. **Step 2（调用 GRS 伴随式译码）**：将 $\mathbf{s}$ 送入 GRS 码 $\mathcal{A}$ 的快速伴随式译码器，直接求出重量 $\le \tau$ 的唯一错误向量 $\mathbf{e} = \mathbf{y} - \boldsymbol{\alpha}$，输出恢复码字 $\boldsymbol{\alpha} = \mathbf{y} - \mathbf{e}$（并在整数域检验坐标是否均落在 $[0, q - 1]$）。

**复杂度总结**：
- 一般情形（$d$ 随 $n$ 增长）：总比特运算复杂度为 **$O(n \log^4 n)$**；
- 常数最小距离 $d$：总比特运算复杂度进一步降至 **$O(n \log^2 n)$**。

## 5-11 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 冗余与 Singleton 缺陷 | $r(C) = n - \log_q M$，$s(C) = r(C) - d + 1 \ge 0$ | 线性码冗余必为整数；$s=0$ 为 MDS，$s=1$ 为 Almost MDS |
| 线性码缺陷长度界 | $N_q(3, 0) = q + 1$，$N_q(3, 1) = q^2 + q + 1$ | 主 MDS 猜想：$N_q(d, 0) = q+1$（偶 $q$ 且 $r$ 或 $k=3$ 时 $q+2$） |
| 幂和约束非线性码 | $t_0(\boldsymbol{\alpha}) \equiv b_0 \pmod{m_0}$，$t_j(\boldsymbol{\alpha}) \equiv b_j \pmod{\ell}$（$1 \le j \le d-2$） | $m_0 = (d-1)(q-1)+1$，$\ell \ge \max\{n, q\}$ 最小素数；$d \ge d$ |
| 码字数下界 | $A_q(n, d) \ge \dfrac{q^n}{((d-1)(q-1)+1)\ell^{d-2}}$ | 由 $[0, q-1]^n$ 划分与抽屉原理证得；适用于非素数幂 $q$ |
| 严格超越线性码区间 | $d = 3$：$q+2 \le n \le \frac{q^3}{4q-2}$ 或 $q^2+q+1 < n \le \frac{q^4}{4q-2}$ | 借伯特兰公设 $\ell < 2n$ 证得 $r_q(n, 3) < r_q^{\mathrm{L}}(n, 3)$ |
| 高效译码算法 | 擦除：$O(d^3 \log^2 n)$；单错：$O(n \log^2 n)$；多错：归约至 GRS 伴随式译码 $O(n \log^4 n)$ | $d$ 为常数时多错译码亦达 $O(n \log^2 n)$ 拟线性时间 |
