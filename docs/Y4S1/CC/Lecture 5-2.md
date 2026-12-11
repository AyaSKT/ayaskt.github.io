---
lastUpdated: 2026-11-06T17:27:10+08:00
---

# 5-2 Nonlinear Codes with Low Redundancy

**线性码 Linear Code** 的**冗余 Redundancy** 为整数 $n-k$，一般码的冗余可以取非整数值。通过整数字母表上的**同余约束 Congruence Constraints**，可以在部分参数范围内构造码字数超过最优线性码的**非线性码 Nonlinear Code**。

## 章节目录

- [5-13 冗余、缺陷与比较对象 Redundancy, Defect and Comparison](#_5-13-冗余、缺陷与比较对象-redundancy-defect-and-comparison)
  - [5-13-1 冗余与码率 Redundancy and Code Rate](#_5-13-1-冗余与码率-redundancy-and-code-rate)
  - [5-13-2 辛格尔顿缺陷 Singleton Defect](#_5-13-2-辛格尔顿缺陷-singleton-defect)
  - [5-13-3 最小冗余 Minimum Redundancy](#_5-13-3-最小冗余-minimum-redundancy)
- [5-14 VT 码与整数校验 VT Codes and Integer Checksums](#_5-14-vt-码与整数校验-vt-codes-and-integer-checksums)
- [5-15 幂和约束构造 Power-Sum Construction](#_5-15-幂和约束构造-power-sum-construction)
  - [5-15-1 幂和与模数 Power Sums and Moduli](#_5-15-1-幂和与模数-power-sums-and-moduli)
  - [5-15-2 同余码类 Congruence Classes of Codewords](#_5-15-2-同余码类-congruence-classes-of-codewords)
- [5-16 擦除恢复与最小距离证明 Erasure Recovery and Minimum Distance](#_5-16-擦除恢复与最小距离证明-erasure-recovery-and-minimum-distance)
  - [5-16-1 恢复未知符号的整数和 Recovering the Integer Sum of Erased Symbols](#_5-16-1-恢复未知符号的整数和-recovering-the-integer-sum-of-erased-symbols)
  - [5-16-2 范德蒙德方程 Vandermonde System](#_5-16-2-范德蒙德方程-vandermonde-system)
  - [5-16-3 唯一性与距离下界 Uniqueness and Minimum-Distance Bound](#_5-16-3-唯一性与距离下界-uniqueness-and-minimum-distance-bound)
- [5-17 码字数与冗余上界 Code Size and Redundancy Bound](#_5-17-码字数与冗余上界-code-size-and-redundancy-bound)
  - [5-17-1 码类划分与计数 Partition and Counting of Code Classes](#_5-17-1-码类划分与计数-partition-and-counting-of-code-classes)
  - [5-17-2 冗余上界 Upper Bound on Redundancy](#_5-17-2-冗余上界-upper-bound-on-redundancy)
- [5-18 距离为三时的线性码比较 Comparison with Linear Codes at Distance Three](#_5-18-距离为三时的线性码比较-comparison-with-linear-codes-at-distance-three)
  - [5-18-1 最小线性冗余 Minimum Linear Redundancy](#_5-18-1-最小线性冗余-minimum-linear-redundancy)
  - [5-18-2 冗余数值比较 Numerical Comparison of Redundancy](#_5-18-2-冗余数值比较-numerical-comparison-of-redundancy)
  - [5-18-3 严格改进的码长区间 Length Intervals with Strict Improvement](#_5-18-3-严格改进的码长区间-length-intervals-with-strict-improvement)
- [5-19 更大距离的条件性比较 Conditional Comparison at Larger Distances](#_5-19-更大距离的条件性比较-conditional-comparison-at-larger-distances)
  - [5-19-1 线性 MDS 码的不存在性 Nonexistence of Linear MDS Codes](#_5-19-1-线性-mds-码的不存在性-nonexistence-of-linear-mds-codes)
- [5-20 单符号错误译码 Single-Symbol Error Decoding](#_5-20-单符号错误译码-single-symbol-error-decoding)
  - [5-20-1 增量校验 Incremental Check Updates](#_5-20-1-增量校验-incremental-check-updates)
  - [5-20-2 候选唯一性 Uniqueness of the Candidate](#_5-20-2-候选唯一性-uniqueness-of-the-candidate)
- [5-21 广义 RS 码与多错译码 Generalized RS Codes and Multiple-Error Decoding](#_5-21-广义-rs-码与多错译码-generalized-rs-codes-and-multiple-error-decoding)
  - [5-21-1 广义 RS 码 Generalized RS Codes](#_5-21-1-广义-rs-码-generalized-rs-codes)
  - [5-21-2 对偶码的校验矩阵 Parity-Check Matrix of the Dual Code](#_5-21-2-对偶码的校验矩阵-parity-check-matrix-of-the-dual-code)
  - [5-21-3 伴随式分量与整数提升 Syndrome Components and Integer Lifting](#_5-21-3-伴随式分量与整数提升-syndrome-components-and-integer-lifting)
  - [5-21-4 恢复与结果检验 Recovery and Validation](#_5-21-4-恢复与结果检验-recovery-and-validation)
- [5-22 译码计算量 Decoding Cost](#_5-22-译码计算量-decoding-cost)
  - [5-22-1 直接实现 Direct Implementation](#_5-22-1-直接实现-direct-implementation)
  - [5-22-2 快速译码 Fast Decoding](#_5-22-2-快速译码-fast-decoding)

## 5-13 冗余、缺陷与比较对象 Redundancy, Defect and Comparison

### 5-13-1 冗余与码率 Redundancy and Code Rate

:::: definition 冗余与码率 Redundancy and Code Rate
设 $C$ 为 $q$ 元 $(n,M,d)$ 码，冗余及**码率 Code Rate** 定义为

$$
r(C)=n-\log_q M,\qquad
R(C)=\frac{\log_q M}{n}=1-\frac{r(C)}{n}.
$$
::::

其中：

- $n$：码长；
- $M$：码字数；
- $d$：**最小距离 Minimum Distance**；
- $q$：字母表大小。

冗余按 $q$ 元符号计量，不要求是整数；在线性码中，$M=q^k$，因此 $r(C)=n-k$。**辛格尔顿界 Singleton Bound** 给出

$$
r(C)\ge d-1.
$$

---

### 5-13-2 辛格尔顿缺陷 Singleton Defect

:::: definition 辛格尔顿缺陷 Singleton Defect
冗余与辛格尔顿下界 $d-1$ 的差称为**辛格尔顿缺陷 Singleton Defect**：

$$
s(C)=r(C)-d+1.
$$
::::

由辛格尔顿界可知 $s(C)\ge0$。线性码满足 $s(C)=0$ 时为**最大距离可分码 Maximum Distance Separable Code**，简称 MDS 码。

:::: definition 几乎 MDS 码 Almost MDS Code
缺陷满足 $s(C)=1$ 的线性码称为**几乎 MDS 码 Almost MDS Code**，即

$$
d=n-k.
$$
::::

---

### 5-13-3 最小冗余 Minimum Redundancy

:::: definition 最小冗余 Minimum Redundancy
记 $A_q(n,d)$ 为最小距离至少为 $d$ 的一般码的最大码字数，$K_q(n,d)$ 为同样条件下线性码的最大码字数。对素数幂 $q$，两类码的**最小冗余 Minimum Redundancy** 分别为

$$
r_q(n,d)=n-\log_q A_q(n,d),\qquad
r_q^{\mathrm L}(n,d)=n-\log_q K_q(n,d).
$$
::::

恒有 $r_q(n,d)\le r_q^{\mathrm L}(n,d)$；若严格不等式成立，则存在码字数大于同参数任意线性码的非线性码。

## 5-14 VT 码与整数校验 VT Codes and Integer Checksums

:::: definition 瓦尔沙莫夫–特年戈尔茨码 Varshamov-Tenengolts Code
对 $a\in\{0,\ldots,n\}$，**瓦尔沙莫夫–特年戈尔茨码 Varshamov-Tenengolts Code**，简称 VT 码，定义为

$$
\operatorname{VT}_a(n)=
\left\{(c_1,\ldots,c_n)\in\{0,1\}^n:
\sum_{i=1}^{n}i c_i\equiv a\pmod{n+1}\right\}.
$$
::::

该码可以纠正一次**删除 Deletion** 或一次**插入 Insertion**。删除与插入会改变序列长度和后续坐标的对应关系，与固定码长下的符号替换错误使用不同的距离模型。

> [!NOTE]
> 后续构造使用整数加权和取模，纠错目标是**汉明距离 Hamming Distance** 下的符号错误。校验等式不以 $\mathbb F_q$ 中的加法为前提，因此也适用于非素数幂的字母表大小 $q$。

## 5-15 幂和约束构造 Power-Sum Construction

### 5-15-1 幂和与模数 Power Sums and Moduli

取整数 $q>1$、$n>2$、$3\le d\le n$，字母表为 $\{0,1,\ldots,q-1\}$。令 $\ell$ 为不小于 $\max\{n,q\}$ 的最小素数，并记

$$
m_0=(d-1)(q-1)+1.
$$

:::: definition 幂和校验量 Power-Sum Check
对整数向量 $\boldsymbol x\in\{0,\ldots,q-1\}^n$，定义**幂和校验量 Power-Sum Check**：

$$
t_j(\boldsymbol x)=\sum_{i=1}^{n}i^j x_i,\qquad j\ge0.
$$
::::

所有加乘先在整数中进行（其中零次校验量为 $t_0(\boldsymbol x)=\sum_{i=1}^n x_i$），随后分别对模数 $m_0$ 与 $\ell$ 取余。

---

### 5-15-2 同余码类 Congruence Classes of Codewords

选择校验参数

$$
\boldsymbol b=(b_0,\ldots,b_{d-2}),\qquad
0\le b_0<m_0,\quad
0\le b_j<\ell\quad(1\le j\le d-2),
$$

:::: definition 幂和约束码 Power-Sum Constraint Code
具有同一组校验余数 $\boldsymbol b$ 的字组成**幂和约束码 Power-Sum Constraint Code**：

$$
C_d(\boldsymbol b)=
\left\{
\boldsymbol x\in\{0,\ldots,q-1\}^n:
\begin{aligned}
t_0(\boldsymbol x)&\equiv b_0\pmod{m_0},\\
t_j(\boldsymbol x)&\equiv b_j\pmod{\ell},
&&1\le j\le d-2
\end{aligned}
\right\}.
$$
::::

零次幂和单独使用模数 $m_0$，高次幂和使用素数模数 $\ell$。前者用于恢复少量未知符号的真实整数和，后者允许在**有限域 Finite Field** $\mathbb F_\ell$ 上求解线性方程。

## 5-16 擦除恢复与最小距离证明 Erasure Recovery and Minimum Distance

### 5-16-1 恢复未知符号的整数和 Recovering the Integer Sum of Erased Symbols

> [!NOTE]
> 为区分整数值与不同模数下的余数，以下引入最小非负剩余记号。

:::: definition 最小非负剩余 Least Nonnegative Residue
整数 $u$ 模正整数 $m$ 的**最小非负剩余 Least Nonnegative Residue** 记为 $[u]_m$：

$$
[u]_m=r
\quad\Longleftrightarrow\quad
u\equiv r\pmod m,\qquad 0\le r<m.
$$
::::

设有 $1\le s\le d-1$ 个位置被擦除，位置集合为 $S=\{k_1,\ldots,k_s\}$，其余符号已知且正确。未知符号之和满足

$$
0\le\sum_{i\in S}x_i
\le s(q-1)\le(d-1)(q-1)=m_0-1.
$$

因此

$$
c_0=
\left[b_0-\sum_{i\notin S}x_i\right]_{m_0}
=\sum_{i\in S}x_i,
$$

由于未知符号的整数和落在 $[0,m_0-1]$ 内，模 $m_0$ 同余关系即可唯一确定其精确整数值，不发生回绕。

---

### 5-16-2 范德蒙德方程 Vandermonde System

对 $j=1,\ldots,s-1$，计算

$$
c_j=
\left[b_j-\sum_{i\notin S}i^j x_i\right]_\ell.
$$

未知符号在 $\mathbb F_\ell$ 中满足**范德蒙德方程 Vandermonde System**：

$$
\begin{bmatrix}
1&1&\cdots&1\\
k_1&k_2&\cdots&k_s\\
\vdots&\vdots&&\vdots\\
k_1^{s-1}&k_2^{s-1}&\cdots&k_s^{s-1}
\end{bmatrix}
\begin{bmatrix}x_{k_1}\\x_{k_2}\\\vdots\\x_{k_s}\end{bmatrix}
=
\begin{bmatrix}c_0\\c_1\\\vdots\\c_{s-1}\end{bmatrix}
\pmod{\ell}.
$$

---

### 5-16-3 唯一性与距离下界 Uniqueness and Minimum-Distance Bound

因 $n\le\ell$，位置索引 $1,\ldots,n$ 在 $\mathbb F_\ell$ 中两两互异（即使 $n=\ell$，索引 $n$ 对应的零元素也与 $1,\ldots,\ell-1$ 不同）。该范德蒙德矩阵的行列式在 $\mathbb F_\ell$ 中满足

$$
\prod_{1\le a<b\le s}(k_b-k_a)\ne0,
$$

故未知符号在 $\mathbb F_\ell$ 中唯一确定；又因 $0\le x_i<q\le\ell$，域元素与字母表符号一一对应。由于任意 $d-1$ 个擦除均可唯一恢复，同一非空码类中任意两个不同码字至少在 $d$ 个位置上不同，即

$$
d_{\min}\bigl(C_d(\boldsymbol b)\bigr)\ge d.
$$

![alt text](<Lecture 5-2.attachments/vandermonde-erasure-system.png>)

## 5-17 码字数与冗余上界 Code Size and Redundancy Bound

### 5-17-1 码类划分与计数 Partition and Counting of Code Classes

每个长度为 $n$ 的字均唯一对应一组校验余数，因此全体 $C_d(\boldsymbol b)$ 构成 $\{0,\ldots,q-1\}^n$ 的一个划分。参数组合至多有

$$
m_0\ell^{d-2}
=\bigl((d-1)(q-1)+1\bigr)\ell^{d-2}
$$

种，因此至少有一个码类满足

$$
\#C_d(\boldsymbol b)\ge
\left\lceil
\frac{q^n}{\bigl((d-1)(q-1)+1\bigr)\ell^{d-2}}
\right\rceil.
$$

---

### 5-17-2 冗余上界 Upper Bound on Redundancy

由鸽巢原理（至少一个码类不小于平均大小），可得

$$
A_q(n,d)\ge
\frac{q^n}{\bigl((d-1)(q-1)+1\bigr)\ell^{d-2}},
$$

$$
r_q(n,d)\le
\log_q\!\left(\bigl((d-1)(q-1)+1\bigr)\ell^{d-2}\right).
$$

:::: tip
鸽巢原理仅保证至少存在一个校验类达到该下界，不保证对所有 $\boldsymbol b$ 均成立。
::::

> [!NOTE]
> 构造给出了码字集合及距离保证。消息到码字的映射仍需选定码类并安排编码，不能由距离证明直接得到高效编码算法。

## 5-18 距离为三时的线性码比较 Comparison with Linear Codes at Distance Three

### 5-18-1 最小线性冗余 Minimum Linear Redundancy

> [!NOTE]
> 利用汉明码校验列的计数条件，可直接导出最小距离至少为 $3$ 时的最小线性冗余。

设 $q$ 为素数幂，线性码的**校验矩阵 Parity-Check Matrix** 有 $r$ 行。要使最小距离至少为 $3$，每列必须非零，且任意两列不能成比例，因此

$$
n\le\frac{q^r-1}{q-1}.
$$

反过来，从不同一维子空间选择代表列，并保证这些列张成 $\mathbb F_q^r$，即可构造所需校验矩阵。对 $n\ge3$，最小线性冗余为

$$
r_q^{\mathrm L}(n,3)=
\left\lceil\log_q\bigl(1+(q-1)n\bigr)\right\rceil.
$$

---

### 5-18-2 冗余数值比较 Numerical Comparison of Redundancy

非线性构造在 $d=3$ 时给出

$$
r_q(n,3)\le\log_q\bigl((2q-1)\ell\bigr).
$$

下表直接比较两者取值（一般码冗余上界保留三位小数并向上取整）：

| 字母数 $q$ | 码长 $n$ | 素数 $\ell$ | 一般码冗余上界 | 最小线性冗余 |
| --- | --- | --- | --- | --- |
| 4 | 22 | 23 | 3.666 | 4 |
| 4 | 24 | 29 | 3.833 | 4 |
| 3 | 122 | 127 | 5.875 | 6 |

:::: stem L5-2-E1
取 $q=4,n=22,d=3$，比较幂和构造与最优线性码的冗余。
::::

:::: solution
三行校验矩阵至多容纳 $(4^3-1)/(4-1)=21$ 个不同方向的列，故线性码至少需要四个校验符号。幂和构造取 $\ell=23,m_0=7$，校验类数满足

$$
m_0\ell=7\times23=161<4^4.
$$

至少一个码类的码字数超过 $4^{18}$，所以一般码的最小冗余严格小于 $4$。
::::

---

### 5-18-3 严格改进的码长区间 Length Intervals with Strict Improvement

由 $n>1$ 时区间 $[n,2n)$ 内必存在素数，当 $n\ge q$ 时可取 $\ell<2n$，据此可得到一整段码长区间上的严格不等式。

若

$$
q+2\le n\le\frac{q^3}{4q-2},
$$

则线性码冗余至少为 $3$，而 $(2q-1)\ell<(4q-2)n\le q^3$，所以 $r_q(n,3)<3\le r_q^{\mathrm L}(n,3)$。同理，若

$$
q^2+q+1<n\le\frac{q^4}{4q-2},
$$

则线性码冗余至少为 $4$，一般码冗余严格小于 $4$。下图给出 $q=7,8,9$ 的对应整数区间；图中的两列分别对应越过线性冗余 $2$ 和 $3$ 的最大可用码长。

![alt text](<Lecture 5-2.attachments/nonlinear-redundancy-length-ranges.png>)

## 5-19 更大距离的条件性比较 Conditional Comparison at Larger Distances

### 5-19-1 线性 MDS 码的不存在性 Nonexistence of Linear MDS Codes

对给定 $q,n,d$，若已经排除 $[n,n-d+1,d]_q$ 线性 MDS 码，则辛格尔顿界加上线性冗余的整数性给出

$$
r_q^{\mathrm L}(n,d)\ge d.
$$

若进一步有

$$
\bigl((d-1)(q-1)+1\bigr)\ell^{d-2}<q^d,
$$

则构造保证 $r_q(n,d)<d\le r_q^{\mathrm L}(n,d)$。当 $n$ 为素数且 $n\ge q$ 时，可取 $\ell=n$，得到条件

$$
n<
\left(\frac{q^d}{(d-1)(q-1)+1}\right)^{1/(d-2)}.
$$

:::: tip
该结论以指定线性 MDS 码不存在为前提；若该前提依赖 **MDS 猜想 MDS Conjecture**，则比较结果同样为条件性结论。此外，幂和构造仅给出 $r_q(n,d)$ 的上界，其精确值仍取决于最优码大小。
::::

:::: stem L5-2-E2
取 $q=13,d=5,n=19$，计算幂和构造给出的冗余上界，并说明与线性码作严格比较所需的条件。
::::

:::: solution
因 $n=19$ 为素数且大于 $q$，取 $\ell=19$。代入 $m_0=(d-1)(q-1)+1=49$，得

$$
r_{13}(19,5)\le\log_{13}(49\cdot19^3)
\approx4.961165<5.
$$

在该参数下，若不存在相应的线性 MDS 码，则 $r_{13}^{\mathrm L}(19,5)\ge5$，上述上界即可保证存在冗余更小的非线性码。
::::

## 5-20 单符号错误译码 Single-Symbol Error Decoding

### 5-20-1 增量校验 Incremental Check Updates

设接收向量 $\boldsymbol y\in\{0,\ldots,q-1\}^n$，最多有一个符号发生替换。先计算所有校验量；若全部满足，输出 $\boldsymbol y$，否则逐位置尝试替换符号。

把位置 $k$ 的 $y_k$ 改为 $a\ne y_k$，记 $\Delta=a-y_k$，新向量为 $\boldsymbol z$。校验量可增量更新：

$$
t_0(\boldsymbol z)\equiv t_0(\boldsymbol y)+\Delta\pmod{m_0},
$$

$$
t_j(\boldsymbol z)\equiv
t_j(\boldsymbol y)+k^j\Delta\pmod{\ell},
\qquad1\le j\le d-2.
$$

找到满足全部约束的候选字即输出；若遍历所有位置与符号后仍无匹配，则报告译码失败。更新时先计算整数差 $\Delta$，再分别对两模数取余。

---

### 5-20-2 候选唯一性 Uniqueness of the Candidate

当 $d\ge3$ 且至多发生一个符号错误时，合法候选唯一：若存在两个不同合法候选与接收字的距离均不超过 $1$，则两者间距至多为 $2$，与 $d_{\min}\ge3$ 矛盾。

## 5-21 广义 RS 码与多错译码 Generalized RS Codes and Multiple-Error Decoding

### 5-21-1 广义 RS 码 Generalized RS Codes

:::: definition 广义里德–所罗门码 Generalized Reed-Solomon Code
在域 $\mathbb F$ 中取 $n$ 个互异求值点 $\alpha_i$ 和非零乘子 $v_i$，设 $1\le k\le n$。**广义里德–所罗门码 Generalized Reed-Solomon Code**，简称 GRS 码，定义为

$$
\operatorname{GRS}_{n,k}(\boldsymbol\alpha,\boldsymbol v)
=\left\{
(v_1f(\alpha_1),\ldots,v_nf(\alpha_n)):
f\in\mathbb F[x],\ \deg f<k
\right\}.
$$
::::

非零乘子不改变零坐标的位置，因此该码仍为 $[n,k,n-k+1]$ MDS 码。当 $1\le k<n$ 时，其对偶仍为 GRS 码，可用它的**伴随式 Syndrome** 译码处理幂和约束。

---

### 5-21-2 对偶码的校验矩阵 Parity-Check Matrix of the Dual Code

取 $\mathbb F=\mathbb F_\ell$，令

$$
V=
\begin{bmatrix}
1&1&\cdots&1\\
1&2&\cdots&n\\
\vdots&\vdots&&\vdots\\
1^{d-2}&2^{d-2}&\cdots&n^{d-2}
\end{bmatrix},\qquad
\mathcal A=\{\boldsymbol z:\boldsymbol zV^{\mathsf T}=\boldsymbol0\}.
$$

$V$ 生成一个 $[n,d-1,n-d+2]_\ell$ RS 码，故其核 $\mathcal A$ 是参数为 $[n,n-d+1,d]_\ell$ 的 GRS 码。矩阵 $V$ 可作为 $\mathcal A$ 的校验矩阵。

---

### 5-21-3 伴随式分量与整数提升 Syndrome Components and Integer Lifting

设 $\boldsymbol x$ 为发送字、$\boldsymbol y$ 为接收字，整数错误向量为 $\boldsymbol e=\boldsymbol y-\boldsymbol x$。假设

$$
\operatorname{wt}_H(\boldsymbol e)\le
\tau=\left\lfloor\frac{d-1}{2}\right\rfloor.
$$

高次幂和差可直接化为模 $\ell$ 的伴随式分量：

$$
s_j=[t_j(\boldsymbol y)-b_j]_\ell
=\left[\sum_i i^j e_i\right]_\ell,
\qquad1\le j\le d-2.
$$

零次分量使用不同模数，需要先恢复整数错误和。由每个符号属于 $\{0,\ldots,q-1\}$，

$$
-\tau(q-1)\le\sum_i e_i\le\tau(q-1),\qquad
2\tau(q-1)<m_0.
$$

计算 $u=[t_0(\boldsymbol y)-b_0]_{m_0}$，在该区间内寻找与 $u$ 同余的唯一整数 $\Delta_0$，然后令 $s_0=[\Delta_0]_\ell$。若区间中不存在这样的整数，接收字不满足所假设的错误数界，应报告失败。

完成这一提升后，在 $\mathbb F_\ell$ 中有

$$
\boldsymbol s=(s_0,\ldots,s_{d-2})
=\boldsymbol eV^{\mathsf T}.
$$

---

### 5-21-4 恢复与结果检验 Recovery and Validation

对 $\mathcal A$ 进行伴随式译码，寻找重量至多为 $\tau$ 的错误向量 $\widehat{\boldsymbol e}$；若不存在，则报告译码失败。找到后计算

$$
\widehat x_i=[y_i-\widehat e_i]_\ell.
$$

输出前检查每个 $\widehat x_i<q$、全部原始同余约束成立，且 $d_H(\widehat{\boldsymbol x},\boldsymbol y)\le\tau$。

:::: tip
零次校验差必须先提升为区间 $[-\tau(q-1),\tau(q-1)]$ 内的整数，再对 $\ell$ 取余；若直接将模 $m_0$ 的非负剩余视为模 $\ell$ 的值，会丢失负错误和的符号信息。
::::

> [!NOTE]
> 以下为补充算例，分别演示擦除恢复与负错误的整数提升过程。

:::: stem L5-2-E3
取 $q=3,n=5,d=3$，码类为 $C_3(4,1)$，已知发送字

$$
\boldsymbol x=(1,0,2,1,0).
$$

分别求解以下情形：

1. 位置 $2,4$ 被擦除；
2. 第三个符号由 $2$ 错成 $0$。
::::

:::: solution
由参数得 $\ell=5,m_0=5$。两种情形分别求解如下。

#### 1. 擦除恢复

发送字的校验量为

$$
t_0(\boldsymbol x)=4,\quad
t_1(\boldsymbol x)=11.
$$

位置 $2,4$ 被擦除后，已知符号和为 $3$，加权和为 $7$，未知符号满足

$$
\begin{cases}
x_2+x_4=1,\\
2x_2+4x_4\equiv1-7\equiv4\pmod5.
\end{cases}
$$

第二式减去第一式的两倍，得到 $2x_4\equiv2\pmod5$，故 $x_4=1,x_2=0$，恢复原字。

#### 2. 单错纠正

第三个符号由 $2$ 错成 $0$ 时，接收 $\boldsymbol y=(1,0,0,1,0)$，整数错误为 $e_3=-2$。此时

$$
[t_0(\boldsymbol y)-b_0]_5=[2-4]_5=3.
$$

在单错允许区间 $[-2,2]$ 内，剩余 $3$ 唯一对应整数 $-2$。伴随式为

$$
s_0=[-2]_5=3,\qquad
s_1=[5-1]_5=4.
$$

单错位置满足 $s_1=k s_0$；在 $\mathbb F_5$ 中有 $3^{-1}=2$，故

$$
k=4\cdot2=3\pmod5,\qquad
\widehat x_3=[0-3]_5=2.
$$
::::

:::: stem L5-2-E4
取 $q=3,n=7,d=3$，位置 $3$ 发生整数差为 $-2$ 的单符号错误。求零次校验差对应的整数提升及模 $\ell$ 伴随式，并恢复错误位置。
::::

:::: solution
此时 $m_0=5,\ell=7$，零次校验差模 $5$ 为 $3$。在允许区间 $[-2,2]$ 中，先提升为整数 $-2$，再计算

$$
(s_0,s_1)=([-2]_7,[-6]_7)=(5,1),\qquad
k=1\cdot5^{-1}=3\pmod7.
$$
::::

## 5-22 译码计算量 Decoding Cost

### 5-22-1 直接实现 Direct Implementation

> [!NOTE]
> 以下补充直接实现的运算次数，便于与后续快速译码的比特复杂度对比。

擦除位置已知时，先扫描已知符号形成幂和，再解至多 $(d-1)$ 阶的线性方程组。直接计算需要 $O(nd)$ 次加乘，普通**高斯消元 Gaussian Elimination** 需要 $O(d^3)$ 次域运算。

单错枚举需测试至多 $n(q-1)$ 个候选，每个候选检查 $d-1$ 个校验量，故直接实现的运算量为 $O(nqd)$。固定 $q,d$ 时，该算法随码长线性增长。

---

### 5-22-2 快速译码 Fast Decoding

多错方案可以调用快速 GRS 伴随式译码；计入模数长度和快速多项式运算，在固定字母表、$\ell=O(n)$ 的条件下可获得**准线性时间 Quasi-Linear Time** 实现。普通消元的次数与快速算法的比特复杂度属于不同计算模型。

在快速有限域与多项式运算模型下，多错译码的比特复杂度为

$$
O\!\left(n\log^4 n\right).
$$

当 $q,d$ 均固定时，相应估计为

$$
O\!\left(n\log^2 n\right).
$$
