---
title: '5-1 Bounds and Classical Codes'
description: '5-1 编码理论的主要问题与扩展码 Main Coding Problem and Extended Codes / 5-1-1 最优码字数 Aq(n, d) 与 Bq(n, d) Optimal Code Sizes / 在固定码长 n 和字母表大小 q 的前提下，信息传输率…'
section: 'year4'
category: '纠错编码 CC'
order: 8
courseId: 'cc'
updatedAt: '2026-11-06T17:27:10+08:00'
math: true
---
## 章节目录

- [5-1 编码理论的主要问题与扩展码 Main Coding Problem and Extended Codes](#5-1-编码理论的主要问题与扩展码-main-coding-problem-and-extended-codes)
  - [5-1-1 最优码字数 Aq(n, d) 与 Bq(n, d) Optimal Code Sizes](#5-1-1-最优码字数-aqn-d-与-bqn-d-optimal-code-sizes)
  - [5-1-2 扩展码与二元奇偶距离恒等式 Extended Codes and Binary Parity Identity](#5-1-2-扩展码与二元奇偶距离恒等式-extended-codes-and-binary-parity-identity)
- [5-2 码字数下界：球覆盖界与 GV 界 Lower Bounds: Sphere-Covering and GV Bounds](#5-2-码字数下界球覆盖界与-gv-界-lower-bounds-sphere-covering-and-gv-bounds)
  - [5-2-1 汉明球与体积公式 Hamming Balls and Volume Formula](#5-2-1-汉明球与体积公式-hamming-balls-and-volume-formula)
  - [5-2-2 球覆盖下界 Sphere-Covering Lower Bound](#5-2-2-球覆盖下界-sphere-covering-lower-bound)
  - [5-2-3 Gilbert-Varshamov 存在性下界 Gilbert-Varshamov Bound](#5-2-3-gilbert-varshamov-存在性下界-gilbert-varshamov-bound)
- [5-3 Singleton 界与 MDS 码 Singleton Bound and MDS Codes](#5-3-singleton-界与-mds-码-singleton-bound-and-mds-codes)
  - [5-3-1 Singleton 上界与码率–距离权衡 Singleton Bound and Rate-Distance Trade-off](#5-3-1-singleton-上界与码率距离权衡-singleton-bound-and-rate-distance-trade-off)
  - [5-3-2 MDS 码的等价矩阵判据 Equivalent Criteria for MDS Codes](#5-3-2-mds-码的等价矩阵判据-equivalent-criteria-for-mds-codes)
- [5-4 汉明码、单纯形码与汉明界 Hamming Codes, Simplex Codes and Hamming Bound](#5-4-汉明码单纯形码与汉明界-hamming-codes-simplex-codes-and-hamming-bound)
  - [5-4-1 q 元汉明码 Ham(r, q) 的构造与参数 Construction and Parameters of Ham(r, q)](#5-4-1-q-元汉明码-hamr-q-的构造与参数-construction-and-parameters-of-hamr-q)
  - [5-4-2 二元汉明码的快速伴随式译码与单纯形码 Fast Decoding and Simplex Codes](#5-4-2-二元汉明码的快速伴随式译码与单纯形码-fast-decoding-and-simplex-codes)
  - [5-4-3 汉明上界（球填充界）与完备码 Hamming Bound and Perfect Codes](#5-4-3-汉明上界球填充界与完备码-hamming-bound-and-perfect-codes)
- [5-5 里德–所罗门码 Reed-Solomon Codes](#5-5-里德所罗门码-reed-solomon-codes)
  - [5-5-1 多项式求值编码与 MDS 性 Polynomial Evaluation Encoding and MDS Property](#5-5-1-多项式求值编码与-mds-性-polynomial-evaluation-encoding-and-mds-property)
  - [5-5-2 擦除译码：拉格朗日插值 Erasure Decoding via Lagrange Interpolation](#5-5-2-擦除译码拉格朗日插值-erasure-decoding-via-lagrange-interpolation)
  - [5-5-3 对抗性错误译码：Berlekamp-Welch 线性方程法 Adversary Error Decoding](#5-5-3-对抗性错误译码berlekamp-welch-线性方程法-adversary-error-decoding)
- [5-6 本讲小结 Summary](#5-6-本讲小结-summary)

## 5-1 编码理论的主要问题与扩展码 Main Coding Problem and Extended Codes

### 5-1-1 最优码字数 Aq(n, d) 与 Bq(n, d) Optimal Code Sizes

在固定码长 $n$ 和字母表大小 $q$ 的前提下，信息传输率 $R(C) = (\log_q M)/n$ 与抗差错指标——**相对最小距离 Relative Minimum Distance** $\delta(C) = (d - 1)/n$ 相互掣肘。本章的核心任务是建立刻画 $(q, n, M, d)$ 之间极限关系的**上界 Upper Bounds**（限制码字数的不可逾越天花板）与**下界 Lower Bounds**（保证好码必然存在），并介绍两类分别达到不同上界的经典最优码族：**汉明码**与 **Reed-Solomon 码**。

:::: definition 最优码字数 Aq(n, d) 与 Bq(n, d) Optimal Code Sizes
1. 给定大小为 $q > 1$ 的字母表 $A$ 以及整数 $1 \le d \le n$，定义**一般分组码的最大可能码字数**为

$$
A_q(n, d) \triangleq \max\left\{M : \text{存在 } A \text{ 上的 } (n, M, d)\text{-码}\right\}.
$$

达到 $M = A_q(n, d)$ 的码称为**最优码 Optimal Code**；确定 $A_q(n, d)$ 的精确值被称为**编码理论的主要问题 Main Coding Theory Problem**。

2. 当 $q$ 为素数幂时，限制在 $\mathbb{F}_q$ 上的线性码范围内，定义**线性码的最大可能码字数**为

$$
B_q(n, d) \triangleq \max\left\{q^k : \text{存在 } \mathbb{F}_q \text{ 上的 } [n, k, d]\text{-线性码}\right\}.
$$
::::

虽然精确求出任意 $(q, n, d)$ 的 $A_q(n, d)$ 与 $B_q(n, d)$ 极为困难，但三个基本边界性质可以直接得出：
1. **线性与一般的包含关系**：$B_q(n, d) \le A_q(n, d) \le q^n$（所有 $1 \le d \le n$）；
2. **最小距离 $d = 1$**：整个空间 $A^n$ 即为合法线性码，故 $B_q(n, 1) = A_q(n, 1) = q^n$；
3. **最小距离 $d = n$**：任意两不同码字必须在第 $1$ 位（及每一位）均不同，故码字数至多为 $q$，而重复码 $\{(\lambda, \dots, \lambda) : \lambda \in \mathbb{F}_q\}$ 达到该界，故 $B_q(n, n) = A_q(n, n) = q$。

---

### 5-1-2 扩展码与二元奇偶距离恒等式 Extended Codes and Binary Parity Identity

在研究二元码的最优码字数时，最常用的基本变换是在码字末尾附加一位整体校验符号。

:::: definition 扩展码 Extended Code
设 $C \subseteq \mathbb{F}_q^n$ 为任意 $q$ 元码，定义其**扩展码 Extended Code** $\overline{C} \subseteq \mathbb{F}_q^{n + 1}$ 为

$$
\boxed{
\overline{C} \triangleq \left\{\left(c_1, c_2, \dots, c_n,\; -\sum_{i=1}^{n} c_i\right) : (c_1, c_2, \dots, c_n) \in C\right\}.
}
$$

当 $q = 2$ 时，附加坐标 $-\sum_{i=1}^n c_i = \sum_{i=1}^n c_i \pmod{2}$ 就是经典的**整体偶校验位 Parity-Check Coordinate**。
::::

扩展构造具有以下两条重要性质：
1. 若 $C$ 是 $\mathbb{F}_q$ 上的 $(n, M, d)$-码，则 $\overline{C}$ 是 $(n + 1, M, d')$-码，且 $d \le d' \le d + 1$（新添一个坐标最多使两码字距离增加 $1$）；若 $C$ 是线性码，则 $\overline{C}$ 仍是线性码（附加坐标是线性函数）；
2. **二元奇距离等价定理**：当 $q = 2$ 且 $d$ 为**奇数**时，二元 $(n, M, d)$-码存在**当且仅当**二元 $(n + 1, M, d + 1)$-码存在，从而恒有

$$
\boxed{
A_2(n + 1, d + 1) = A_2(n, d) \qquad (d \text{ 为奇数}).
}
$$

*证明*：
- ($\Rightarrow$) 给定二元 $(n, M, d)$-码 $C$（$d$ 为奇数），取扩展码 $\overline{C}$。任意两扩展码字 $\overline{\mathbf{x}}, \overline{\mathbf{y}}$ 的坐标和均为 $0 \pmod{2}$，故其差 $\overline{\mathbf{x}} + \overline{\mathbf{y}}$ 的重量（即 $d(\overline{\mathbf{x}}, \overline{\mathbf{y}})$）必为**偶数**。由于 $d(\overline{\mathbf{x}}, \overline{\mathbf{y}}) \ge d$ 且 $d$ 为奇数，必然有 $d(\overline{\mathbf{x}}, \overline{\mathbf{y}}) \ge d + 1$，故 $d(\overline{C}) = d + 1$，得 $A_2(n + 1, d + 1) \ge A_2(n, d)$；
- ($\Leftarrow$) 给定二元 $(n + 1, M, d + 1)$-码 $D$，找出一对距离恰为 $d + 1$ 的码字，删去两者不同的某一位坐标（**删余 Puncturing**），所得码长为 $n$，码字数保持 $M$，最小距离恰降 $1$ 变为 $d$，故 $A_2(n, d) \ge A_2(n + 1, d + 1)$。

## 5-2 码字数下界：球覆盖界与 GV 界 Lower Bounds: Sphere-Covering and GV Bounds

### 5-2-1 汉明球与体积公式 Hamming Balls and Volume Formula

为了从几何上定量比较码字占据的空间体积与整个空间 $A^n$ 的总容量，引入离散度量空间中的**汉明球**概念。

:::: definition 汉明球与体积公式 Hamming Ball and Volume
设 $\lvert A \rvert = q > 1$。对任意中心 $\mathbf{u} \in A^n$ 与非负整数半径 $r \ge 0$，定义**汉明球 Hamming Ball** 为

$$
S_A(\mathbf{u}, r) \triangleq \{\mathbf{v} \in A^n : d(\mathbf{u}, \mathbf{v}) \le r\}.
$$

其包含的向量总数（与中心 $\mathbf{u}$ 无关）记作 $V_q^n(r)$，满足

$$
\boxed{
V_q^n(r) = \lvert S_A(\mathbf{u}, r) \rvert =
\begin{cases}
\displaystyle\sum_{i=0}^{r} \binom{n}{i}(q - 1)^i, & 0 \le r \le n, \\[10pt]
q^n, & r > n.
\end{cases}
}
$$
::::

**体积公式证明**：对每个 $0 \le i \le r$，与中心 $\mathbf{u}$ 汉明距离**恰好等于 $i$** 的向量个数可分两步计数：先从 $n$ 个坐标中选出 $i$ 个相异位置，有 $\binom{n}{i}$ 种选法；再为每个相异位置从 $A \setminus \{u_j\}$ 的 $q - 1$ 个符号中任选其一，有 $(q - 1)^i$ 种选法。因此距离恰为 $i$ 的球面含 $\binom{n}{i}(q - 1)^i$ 个向量，对 $i = 0, 1, \dots, r$ 累加即得 $V_q^n(r)$；当 $r \ge n$ 时覆盖全空间 $A^n$，大小为 $q^n$。

---

### 5-2-2 球覆盖下界 Sphere-Covering Lower Bound

若一个 $(n, M, d)$-码已达到最大可能码字数 $M = A_q(n, d)$，则空间中不存在任何新字到现有全部码字的距离均 $\ge d$。等价地，以每个码字为中心、半径为 $d - 1$ 的汉明球之并必然**完全覆盖**整个空间 $A^n$。

:::: definition 定理（球覆盖下界） Sphere-Covering Lower Bound
对任意整数 $q > 1$ 与 $1 \le d \le n$，一般分组码的最优大小满足

$$
\boxed{
A_q(n, d) \ge \frac{q^n}{V_q^n(d - 1)} = \frac{q^n}{\displaystyle\sum_{i=0}^{d-1} \binom{n}{i}(q - 1)^i}.
}
$$
::::

**证明**：取一个达到最大大小 $M = A_q(n, d)$ 的极大 $(n, M, d)$-码 $C$。对任意字 $\mathbf{x} \in A^n$，必存在某个码字 $\mathbf{c} \in C$ 满足 $d(\mathbf{x}, \mathbf{c}) \le d - 1$（否则把 $\mathbf{x}$ 加入 $C$ 将得到大小为 $M + 1$ 且最小距离仍 $\ge d$ 的码，与 $M = A_q(n, d)$ 矛盾）。因此

$$
A^n = \bigcup_{\mathbf{c} \in C} S_A(\mathbf{c}, d - 1).
$$

对两边取基数并应用并集上界：

$$
q^n = \lvert A^n \rvert \le \sum_{\mathbf{c} \in C} \lvert S_A(\mathbf{c}, d - 1) \rvert = M \cdot V_q^n(d - 1) = A_q(n, d) \cdot V_q^n(d - 1),
$$

移项即得球覆盖下界。

---

### 5-2-3 Gilbert-Varshamov 存在性下界 Gilbert-Varshamov Bound

球覆盖下界通过贪心选取码字给出，所构造的码一般不具备线性结构。针对**线性码**，Varshamov 将贪心策略转化为**校验矩阵的逐列选取**，得到了更紧的存在性下界。

:::: definition 定理（Gilbert-Varshamov 界） Gilbert-Varshamov (GV) Bound
设 $q$ 为素数幂，整数 $n, k, d$ 满足 $2 \le d \le n$ 且 $1 \le k \le n$。若满足

$$
\boxed{
V_q^{n-1}(d - 2) = \sum_{i=0}^{d-2} \binom{n - 1}{i}(q - 1)^i < q^{n - k},
}
$$

则**必然存在** $\mathbb{F}_q$ 上的 $[n, k]$-线性码，其最小距离至少为 $d$。

等价地，线性码的最优大小 $B_q(n, d)$ 满足推论：

$$
B_q(n, d) \ge q^{n - \left\lceil \log_q\left(V_q^{n-1}(d - 2) + 1\right) \right\rceil}
\ge \frac{q^{n - 1}}{V_q^{n - 1}(d - 2)}.
$$
::::

**证明（逐列构造校验矩阵 $\mathbf{H}$）**：
我们的目标是构造一个 $(n - k) \times n$ 矩阵 $\mathbf{H}$（行满秩或至少可增补为校验矩阵），使其任意 $d - 1$ 列在 $\mathbb{F}_q$ 上线性无关（由定理 4.5.6，这等价于其零空间码最小距离 $\ge d$）。按列逐一从 $\mathbb{F}_q^{n - k}$ 中挑选列向量 $\mathbf{h}_1, \mathbf{h}_2, \dots, \mathbf{h}_n$：
1. 第 $1$ 列 $\mathbf{h}_1$ 可取任意非零向量；
2. 假设已经选好前 $j - 1$ 列（$j \le n$），满足任意 $\le d - 1$ 列线性无关。为使加入 $\mathbf{h}_j$ 后任意 $\le d - 1$ 列仍线性无关，**只需 $\mathbf{h}_j$ 不等于已选 $j - 1$ 列中任意至多 $d - 2$ 列的线性组合**；
3. 从前 $j - 1$ 列中选取 $i$ 列（$0 \le i \le d - 2$）并赋予非零系数 $\lambda \in \mathbb{F}_q^\times$ 所能张出的向量总数至多为

$$
\sum_{i=0}^{d-2} \binom{j - 1}{i}(q - 1)^i \le \sum_{i=0}^{d-2} \binom{n - 1}{i}(q - 1)^i = V_q^{n-1}(d - 2).
$$

4. 只要 $V_q^{n-1}(d - 2) < q^{n - k} = \lvert \mathbb{F}_q^{n - k} \rvert$，空间 $\mathbb{F}_q^{n - k}$ 中就必然至少存在一个未被排除的向量可选作 $\mathbf{h}_j$。持续选取至第 $n$ 列即可完成构造。所定义码 $C = \{\mathbf{c} : \mathbf{H}\mathbf{c}^T = \mathbf{0}\}$ 的维数 $k' = n - \mathrm{rank}(\mathbf{H}) \ge k$、距离 $\ge d$，取其任意 $k$ 维子空间即得所求 $[n, k]$-线性码。

## 5-3 Singleton 界与 MDS 码 Singleton Bound and MDS Codes

### 5-3-1 Singleton 上界与码率–距离权衡 Singleton Bound and Rate-Distance Trade-off

与下界相对，上界告诉我们无论编码设计多么精妙，都不可能突破的绝对极限。最简洁也最基础的上界是 **Singleton 界**。

:::: definition 定理（Singleton 界） Singleton Bound
1. **一般码形式**：对任意整数 $q > 1$ 与 $1 \le d \le n$，

$$
\boxed{
A_q(n, d) \le q^{n - d + 1}.
}
$$

2. **线性码形式**：任意 $q$ 元 $[n, k, d]$-线性码必满足

$$
\boxed{
k + d \le n + 1 \iff d \le n - k + 1.
}
$$

3. **归一化形式**：对任意 $q$ 元码 $C$，码率 $R(C) = (\log_q M)/n$ 与相对距离 $\delta(C) = (d - 1)/n$ 满足

$$
R(C) + \delta(C) \le 1.
$$
::::

**证明（删余论证）**：设 $C$ 是任意 $q$ 元 $(n, M, d)$-码。从每个码字中统一删去最后 $d - 1$ 个坐标，得到长度为 $n - d + 1$ 的删余字集合 $C'$。由于原码 $C$ 中任意两个不同码字至少在 $d$ 个坐标上不同，删去 $d - 1$ 个坐标后，它们在剩下的 $n - d + 1$ 个坐标上**仍至少有 $1$ 处不同**，因此删余映射是单射，故

$$
M = \lvert C \rvert = \lvert C' \rvert \le \lvert A^{n - d + 1} \rvert = q^{n - d + 1}.
$$

对线性码代入 $M = q^k$ 两边取 $\log_q$ 即得 $k \le n - d + 1$，再同除以 $n$ 即得 $R(C) + \delta(C) \le 1$。

:::: definition 最大距离可分码 Maximum Distance Separable (MDS) Code
达到 Singleton 上界等号（即 $k + d = n + 1$，等价于 $R(C) + \delta(C) = 1$）的 $[n, k, d]$-线性码称为**最大距离可分码 Maximum Distance Separable (MDS) Code**。
::::

直觉上，对于给定码长 $n$ 和冗余度 $n - k$，MDS 码把最小距离推到了绝对天花板 $d = n - k + 1$——这意味着它仅靠 $n - k$ 个校验符号，就能恢复**任意 $n - k$ 个擦除错误**（或在对抗错误下纠正 $\lfloor (n - k)/2 \rfloor$ 个未知位置错误）。

---

### 5-3-2 MDS 码的等价矩阵判据 Equivalent Criteria for MDS Codes

:::: definition 定理（MDS 码的等价刻画） Equivalent Statements for MDS Codes
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k, d]$-线性码，$\mathbf{G}$ 与 $\mathbf{H}$ 分别为其生成矩阵与校验矩阵，则以下四个陈述彼此等价：
1. $C$ 是 MDS 码（即 $d = n - k + 1$）；
2. $\mathbf{H}$ 中**任意 $n - k$ 列**均线性无关；
3. $\mathbf{G}$ 中**任意 $k$ 列**均线性无关；
4. 对偶码 $C^\perp$ 也是 MDS 码（参数为 $[n, n - k, k + 1]$）。
::::

**证明**：
- **(1) $\iff$ (2)**：由 Singleton 界，$d \le n - k + 1$ 恒成立，故 $d = n - k + 1 \iff d \ge n - k + 1$。根据定理 4.5.6（校验矩阵判距定理），$d \ge (n - k) + 1$ 当且仅当 $\mathbf{H}$ 中任意 $n - k$ 列线性无关；
- **(1) $\iff$ (3)**：根据第 4-2 讲生成矩阵子矩阵秩判据，$d \ge n - k + 1$ 当且仅当 $\mathbf{G}$ 中任意 $n - (n - k + 1) + 1 = k$ 列构成的子矩阵秩为 $k$，即任意 $k$ 列线性无关；
- **(3) $\iff$ (4)**：$\mathbf{G}$ 恰是对偶码 $C^\perp$（参数 $[n, n - k, d^\perp]$）的校验矩阵。对 $C^\perp$ 应用 (1) $\iff$ (2)，可知 $C^\perp$ 是 MDS 码（$d^\perp = n - (n - k) + 1 = k + 1$）当且仅当 $\mathbf{G}$ 中任意 $k$ 列线性无关。

## 5-4 汉明码、单纯形码与汉明界 Hamming Codes, Simplex Codes and Hamming Bound

### 5-4-1 q 元汉明码 Ham(r, q) 的构造与参数 Construction and Parameters of Ham(r, q)

要设计一个最小距离为 $d = 3$（可纠正任意 $1$ 个错误）的线性码，由定理 4.5.6 只需让校验矩阵 $\mathbf{H}$ 的**任意 $2$ 列线性无关**——也就是说，$\mathbf{H}$ 无零列且任意两列互不成标量倍（分属不同的一维子空间）。若固定冗余位数（$\mathbf{H}$ 的行数）为 $r \ge 2$，我们最多能往 $\mathbf{H}$ 里塞进多少列呢？

在 $\mathbb{F}_q^r$ 中共有 $q^r - 1$ 个非零向量，每个一维子空间 $\langle \mathbf{u} \rangle = \{\lambda \mathbf{u} : \lambda \in \mathbb{F}_q\}$ 恰好包含 $q - 1$ 个非零向量，因此 $\mathbb{F}_q^r$ 中不同的一维子空间总数为

$$
n = \frac{q^r - 1}{q - 1}.
$$

从这 $n$ 个一维子空间 $\langle \mathbf{u}_1 \rangle, \langle \mathbf{u}_2 \rangle, \dots, \langle \mathbf{u}_n \rangle$ 中各取一个非零代表元作为列向量拼成 $r \times n$ 矩阵，即得到在 $d = 3$ 约束下码长达到上限的线性码——**汉明码**。

:::: definition q 元汉明码 q-ary Hamming Code Ham(r, q)
设 $r \ge 2$，$n = \dfrac{q^r - 1}{q - 1}$。从 $\mathbb{F}_q^r$ 的全部 $n$ 个不同一维子空间中各取一个非零向量 $\mathbf{u}_1, \dots, \mathbf{u}_n$，以校验矩阵

$$
\mathbf{H} = \left(\mathbf{u}_1^T,\; \mathbf{u}_2^T,\; \dots,\; \mathbf{u}_n^T\right) \in \mathbb{F}_q^{r \times n}
$$

定义的 $q$ 元线性码称为 **$q$ 元汉明码**，记作 $\mathrm{Ham}(r, q)$。
::::

**$\mathrm{Ham}(r, q)$ 的核心性质**：
1. **等价唯一性**：列序和代表元非零缩放的选择仅构成码等价操作，因此对固定 $(r, q)$，所有 $\mathrm{Ham}(r, q)$ 彼此等价；
2. **维数与参数**：$\mathbf{H}$ 必然包含 $r$ 个标准单位列向量，故行满秩（$\mathrm{rank}(\mathbf{H}) = r$），因此 $\mathrm{Ham}(r, q)$ 的参数为

$$
\boxed{
\left[\, n = \frac{q^r - 1}{q - 1},\;\; k = \frac{q^r - 1}{q - 1} - r,\;\; d = 3 \,\right].
}
$$

3. **最小距离证明（$d = 3$）**：由构造，$\mathbf{H}$ 无零列且任意两列分属不同一维子空间，故任意 $2$ 列线性无关 $\implies d \ge 3$；另一方面，任取两列 $\mathbf{u}_i^T, \mathbf{u}_j^T$，它们的和 $\mathbf{u}_i^T + \mathbf{u}_j^T$ 非零且必落在某个一维子空间 $\langle \mathbf{u}_l \rangle$ 中（$l \neq i, j$），于是 $\mathbf{u}_i^T, \mathbf{u}_j^T, \mathbf{u}_l^T$ 三列线性相关 $\implies d \le 3$。故 $d = 3$。

特别地，当 $q = 2$ 时，**二元汉明码 $\mathrm{Ham}(r, 2)$** 的参数为 $[2^r - 1,\; 2^r - 1 - r,\; 3]$，其校验矩阵 $\mathbf{H}$ 的列恰由 $\mathbb{F}_2^r$ 中的全部 $2^r - 1$ 个非零二元列向量组成。例如最著名的 **$[7, 4, 3]$ 汉明码 $\mathrm{Ham}(3, 2)$** 的校验矩阵为

$$
\mathbf{H} =
\begin{bmatrix}
0 & 0 & 0 & 1 & 1 & 1 & 1 \\
0 & 1 & 1 & 0 & 0 & 1 & 1 \\
1 & 0 & 1 & 0 & 1 & 0 & 1
\end{bmatrix},
$$

其中第 $j$ 列（$j = 1, 2, \dots, 7$）对应整数 $j$ 的 $3$ 位二进制表示。

---

### 5-4-2 二元汉明码的快速伴随式译码与单纯形码 Fast Decoding and Simplex Codes

将 $\mathrm{Ham}(r, 2)$ 校验矩阵 $\mathbf{H}$ 的第 $j$ 列按升序排列为整数 $j \in \{1, \dots, 2^r - 1\}$ 的 $r$ 位二进制表示后，译码无需显式存储伴随式查找表。

记第 $j$ 位为 $1$、其余位为 $0$ 的单比特错误向量为 $\mathbf{e}_j$。此时 $S(\mathbf{e}_j) = \mathbf{e}_j \mathbf{H}^T$ 恰为 $\mathbf{H}$ 的第 $j$ 列（即整数 $j$ 的二进制展开），而 $\{S(\mathbf{0}), S(\mathbf{e}_1), \dots, S(\mathbf{e}_n)\}$ 恰好穷尽 $\mathbb{F}_2^r$ 的全部 $2^r$ 个向量。由此可得简明的译码流程：
1. 收到 $\mathbf{w}$，计算伴随式 $S(\mathbf{w}) = \mathbf{w}\mathbf{H}^T$；
2. 若 $S(\mathbf{w}) = \mathbf{0}$，判定无错，输出 $\mathbf{w}$；
3. 若 $S(\mathbf{w}) \neq \mathbf{0}$，直接把 $S(\mathbf{w})$ 视作二进制整数 $j \in \{1, \dots, 2^r - 1\}$，翻转 $\mathbf{w}$ 的第 $j$ 位输出 $\mathbf{w} + \mathbf{e}_j$。

:::: stem L5-1-E1
采用上述 $[7, 4, 3]$ 二元汉明码 $\mathrm{Ham}(3, 2)$ 传输，接收字为 $\mathbf{w} = (1, 0, 0, 1, 0, 0, 1)$。利用快速伴随式译码恢复发送码字。
::::

:::: solution
$\mathbf{w}$ 在第 $1, 4, 7$ 位为 `1`，其伴随式为 $\mathbf{H}$ 第 $1, 4, 7$ 列转置的模 $2$ 和：

$$
S(\mathbf{w}) = \mathbf{w}\mathbf{H}^T = \mathbf{e}_1 \mathbf{H}^T + \mathbf{e}_4 \mathbf{H}^T + \mathbf{e}_7 \mathbf{H}^T = 001 + 100 + 111 = 010.
$$

`010` 恰好是十进制整数 **$2$** 的二进制表示，说明第 $2$ 位发生单比特错误。翻转第 $2$ 位即得译码码字：

$$
\hat{\mathbf{v}} = \mathbf{w} - \mathbf{e}_2 = 1001001 + 0100000 = 1101001.
$$
::::

:::: definition 单纯形码 Simplex Code S(r, 2)
二元汉明码 $\mathrm{Ham}(r, 2)$ 的对偶码 $\mathrm{Ham}(r, 2)^\perp$ 称为**二元单纯形码 Binary Simplex Code**，记作 $S(r, 2)$，其生成矩阵恰为 $\mathrm{Ham}(r, 2)$ 的校验矩阵 $\mathbf{H}$，参数为 $[2^r - 1,\; r,\; 2^{r - 1}]$（所有非零码字等重，重量均为 $2^{r-1}$）。
::::

---

### 5-4-3 汉明上界（球填充界）与完备码 Hamming Bound and Perfect Codes

由第 2 章的几何刻画可知，对于一个 $e = \lfloor (d - 1)/2 \rfloor$ 重纠错码，以其全部 $M$ 个码字为球心、半径为 $e$ 的汉明球必须两两互不相交，因此这 $M$ 个球的总体积不能超过空间总大小 $q^n$。

:::: definition 定理（汉明上界 / 球填充界） Hamming (Sphere-Packing) Bound
任意 $q$ 元 $(n, M, d)$-码（记纠错半径 $e = \lfloor (d - 1)/2 \rfloor$）必满足

$$
\boxed{
M \le \frac{q^n}{V_q^n(e)} = \frac{q^n}{\displaystyle\sum_{i=0}^{e} \binom{n}{i}(q - 1)^i}.
}
$$

达到汉明上界等号（即互不相交的半径 $e$ 汉明球**无缝且无重叠地铺满**整个空间 $A^n$）的码称为**完备码 Perfect Code**。
::::

检验**汉明码 $\mathrm{Ham}(r, q)$ 的完备性**：
$\mathrm{Ham}(r, q)$ 的码长 $n = \dfrac{q^r - 1}{q - 1}$，维数 $k = n - r$，最小距离 $d = 3 \implies e = 1$。计算半径 $1$ 汉明球的体积：

$$
V_q^n(1) = 1 + n(q - 1) = 1 + \frac{q^r - 1}{q - 1}(q - 1) = q^r.
$$

代入汉明界右侧：

$$
\frac{q^n}{V_q^n(1)} = \frac{q^n}{q^r} = q^{n - r} = q^k = \lvert \mathrm{Ham}(r, q) \rvert.
$$

因此，**所有 $q$ 元汉明码 $\mathrm{Ham}(r, q)$（特别是二元汉明码 $\mathrm{Ham}(r, 2)$）均为完备码**。这也解释了为何在 $\mathrm{Ham}(r, 2)$ 的伴随式译码中，重量 $\le 1$ 的错误图样恰好用尽全部 $2^r$ 个伴随式、不存在任何剩余陪集。

## 5-5 里德–所罗门码 Reed-Solomon Codes

### 5-5-1 多项式求值编码与 MDS 性 Polynomial Evaluation Encoding and MDS Property

汉明码达到了球填充上界（$d = 3$ 完备），但在需要同时纠正大量突发错误或擦除（如光盘、二维码、深空通信、分布式存储 RAID）时，我们需要对任意指定最小距离 $d$ 都能达到 **Singleton 上界（MDS 码）**的代数码族——**里德–所罗门码 Reed-Solomon (RS) Codes**。

:::: definition 里德–所罗门码 Reed-Solomon Code RS[n, k]
在有限域 $\mathbb{F}_q$ 中任选 $n$ 个**互不相同**的求值点 $\alpha_1, \alpha_2, \dots, \alpha_n \in \mathbb{F}_q$（因此要求 $n \le q$）。对任意 $1 \le k \le n$，定义编码映射 $E : \mathbb{F}_q^k \to \mathbb{F}_q^n$：将信息向量 $(a_0, a_1, \dots, a_{k-1})$ 视为次数 $< k$ 的消息多项式 $f(x) = \sum_{i=0}^{k-1} a_i x^i \in \mathbb{F}_q[x]$，输出它在各求值点上的取值：

$$
E(a_0, a_1, \dots, a_{k-1}) = \left(f(\alpha_1),\; f(\alpha_2),\; \dots,\; f(\alpha_n)\right).
$$

所有输出码字构成的像空间称为 **Reed-Solomon 码**，记为

$$
\boxed{
\mathrm{RS}[n, k] \triangleq \left\{\left(f(\alpha_1), \dots, f(\alpha_n)\right) : f(x) \in \mathbb{F}_q[x],\; \deg(f) \le k - 1\right\}.
}
$$
::::

其对应的 $k \times n$ 生成矩阵正是**范德蒙德矩阵 Vandermonde Matrix**：

$$
\mathbf{G}_{\mathrm{RS}} =
\begin{bmatrix}
1 & 1 & \cdots & 1 \\
\alpha_1 & \alpha_2 & \cdots & \alpha_n \\
\vdots & \vdots & \ddots & \vdots \\
\alpha_1^{k-1} & \alpha_2^{k-1} & \cdots & \alpha_n^{k-1}
\end{bmatrix}.
$$

**证明 $\mathrm{RS}[n, k]$ 是 MDS 码（$d = n - k + 1$）**：
1. 编码映射 $E$ 是线性映射；若 $f(x) \not\equiv 0$，由于 $\deg(f) \le k - 1$，由代数学基本定理（域上多项式根的个数不超过其次数），$f(x)$ 在 $\mathbb{F}_q$ 中**至多有 $k - 1$ 个零点**。因此非零码字 $(f(\alpha_1), \dots, f(\alpha_n))$ 至多有 $k - 1$ 个零坐标，从而汉明重量**至少为 $n - (k - 1) = n - k + 1$**。由此同时证得 $E$ 为单射（维数恰为 $k$）且 $d \ge n - k + 1$；
2. 另一方面，由 Singleton 界必有 $d \le n - k + 1$。综合两式得 $d = n - k + 1$，故 **$\mathrm{RS}[n, k]$ 是参数为 $[n, k, n - k + 1]$ 的 MDS 码**。

---

### 5-5-2 擦除译码：拉格朗日插值 Erasure Decoding via Lagrange Interpolation

在**擦除信道（删失信道）Erasure Channel**（如网络丢包、存储盘损坏）中，接收端已知哪些位置丢失了符号（记作 `?` 或 $\times$），但未知丢失的符号值。由于 $\mathrm{RS}[n, k]$ 的最小距离为 $d = n - k + 1$，它能够唯一纠正**至多 $d - 1 = n - k$ 个任意位置的擦除错误**。

恢复原理极其优美：发生至多 $n - k$ 个擦除后，接收端至少仍完整保留了 $k$ 个正确求值点对 $\{(\alpha_{i_1}, y_{i_1}), \dots, (\alpha_{i_k}, y_{i_k})\}$。由于次数 $\le k - 1$ 的多项式 $f(x)$ 由任意 $k$ 个不同点上的函数值**唯一确定**，接收端直接通过**拉格朗日插值公式 Lagrange Interpolation** 即可精确重构 $f(x)$ 及全部原始信息系数 $(a_0, \dots, a_{k-1})$：

$$
\boxed{
f(x) = \sum_{j=1}^{k} y_{i_j} \prod_{\substack{1 \le m \le k \\ m \neq j}} \frac{x - \alpha_{i_m}}{\alpha_{i_j} - \alpha_{i_m}}.
}
$$

---

### 5-5-3 对抗性错误译码：Berlekamp-Welch 线性方程法 Adversary Error Decoding

当信道引入的不是已知位置的擦除，而是**未知位置且任意取值的对抗性错误（替换错误）Adversary Errors** 时，RS 码最多可唯一纠正

$$
t = \left\lfloor \frac{d - 1}{2} \right\rfloor = \left\lfloor \frac{n - k}{2} \right\rfloor
$$

个错误。设接收字为 $\mathbf{y} = (y_1, \dots, y_n)$，其中至多有 $t$ 个下标 $i$ 满足 $y_i \neq f(\alpha_i)$。**Berlekamp-Welch 算法**将非线性错误位置求解问题转化为一个**齐次线性方程组**。

**核心思想**：设真实出错位置集合为 $E = \{i : y_i \neq f(\alpha_i)\}$（$\lvert E \rvert \le t$），引入在所有出错位置上取零的**错误位置多项式 Error-Locator Polynomial** $c(x) = \prod_{i \in E}(x - \alpha_i)$（次数 $\le t$，非零）以及辅助多项式 $b(x) = -c(x)f(x)$（次数 $\le t + k - 1$）。于是对**所有** $i = 1, 2, \dots, n$（无论第 $i$ 位是否出错），恒有线性关系

$$
\boxed{
b(\alpha_i) + c(\alpha_i) y_i = 0, \qquad i = 1, 2, \dots, n.
}
$$

（无错时 $y_i = f(\alpha_i) \implies b(\alpha_i) + c(\alpha_i)f(\alpha_i) = 0$；出错时 $c(\alpha_i) = 0$ 且 $b(\alpha_i) = -c(\alpha_i)f(\alpha_i) = 0$，方程同样成立。）

**两步译码算法**：
1. **步骤 1（解线性方程组）**：设未知多项式 $b(x) = \sum_{j=0}^{t + k - 1} b_j x^j$ 与 $c(x) = \sum_{j=0}^{t} c_j x^j$，在 $\mathbb{F}_q$ 上求解由 $n$ 个方程 $b(\alpha_i) + c(\alpha_i)y_i = 0$（$i = 1, \dots, n$）构成的齐次线性方程组，求出一组非零解 $(b(x), c(x))$。由于真实的 $( -c_{\text{true}}f,\; c_{\text{true}} )$ 必满足该方程组（且待求系数总数为 $(t + k) + (t + 1) = 2t + k + 1 \ge n$），**非零解必然存在**；
2. **步骤 2（多项式除法恢复 $f(x)$）**：直接输出

$$
\boxed{
f(x) = -\frac{b(x)}{c(x)}.
}
$$

**正确性证明（为何任意非零解都给出同一个 $f(x)$？）**：
考察多项式 $Q(x) \triangleq b(x) + c(x)f(x)$。一方面，$\deg(Q) \le \max(\deg b, \deg c + \deg f) \le t + k - 1$；另一方面，对所有**未出错**的至少 $n - t$ 个位置 $i \notin E$，均有 $y_i = f(\alpha_i)$，故 $Q(\alpha_i) = b(\alpha_i) + c(\alpha_i)y_i = 0$。由于 $t \le \frac{n - k}{2} \implies n - t \ge t + k > t + k - 1$，多项式 $Q(x)$ 的零点个数严格超过其次数，因此必有 $Q(x) \equiv 0$。又若 $c(x) \equiv 0$ 则 $b(x) \equiv 0$ 矛盾，故 $c(x) \not\equiv 0$ 且 $f(x) = -b(x)/c(x)$ 唯一成立。整个译码的计算复杂度与求解 $n$ 阶线性方程组同阶（$O(n^3)$ 次域运算，结合快速算法可进一步降至拟线性时间）。

> [!NOTE]
> 课件第 48 页中将次数记作 $s = t - 1$ 并写 $2s + k + 1 < n$（属笔误）；严格而言需取 $\deg c \le t$、$\deg b \le t + k - 1$（系数共 $2t + k + 1$ 个，当 $n - k = 2t$ 时未知数个数 $n + 1 > n$），才能覆盖全部 $\le t$ 个错误并保证 $n - t > t + k - 1$。

:::: stem L5-1-E2
在 $\mathbb{F}_5$ 上取求值点 $(\alpha_1, \alpha_2, \alpha_3, \alpha_4) = (0, 1, 2, 3)$，构造 $\mathrm{RS}[4, 2]$ 码（参数 $[4, 2, 3]$，可纠 $t = 1$ 个替换错或 $2$ 个擦除）。
1. 求消息 $(a_0, a_1) = (1, 2)$ 对应的码字；
2. 若该码字经擦除信道收到 $(1, \times, 0, \times)$，用拉格朗日插值恢复原消息。
::::

:::: solution
1. 消息多项式为 $f(x) = 1 + 2x \in \mathbb{F}_5[x]$，在 $(0, 1, 2, 3)$ 处求值（模 $5$）：
   - $f(0) = 1$；$f(1) = 3$；$f(2) = 5 \equiv 0$；$f(3) = 7 \equiv 2$。
   故发送码字为 $(1, 3, 0, 2)$。

2. 收到 $(1, \times, 0, \times)$，保留了两个正确点 $(0, 1)$ 与 $(2, 0)$。在 $\mathbb{F}_5$ 上（注意 $2^{-1} = 3,\; (-2)^{-1} = 3^{-1} = 2$）用拉格朗日插值：

$$
f(x) = 1 \cdot \frac{x - 2}{0 - 2} + 0 \cdot \frac{x - 0}{2 - 0}
= \frac{x - 2}{3} = 2(x - 2) = 2x - 4 \equiv 1 + 2x \pmod{5},
$$

恢复出原消息 $(a_0, a_1) = (1, 2)$，完整码字为 $(1, 3, 0, 2)$。
::::

## 5-6 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 最优码字数与扩展码 | $B_q(n, d) \le A_q(n, d) \le q^n$；$d$ 为奇数时 $A_2(n+1, d+1) = A_2(n, d)$ | 边界：$A_q(n, 1) = q^n$，$A_q(n, n) = q$ |
| 汉明球体积 | $V_q^n(r) = \sum_{i=0}^{r}\binom{n}{i}(q - 1)^i$（$0 \le r \le n$） | 与球心位置无关 |
| 球覆盖下界与 GV 界 | $A_q(n, d) \ge \dfrac{q^n}{V_q^n(d - 1)}$；$V_q^{n-1}(d - 2) < q^{n-k} \implies \exists\,[n,k,\ge d]$ 线性码 | GV 界通过逐列构造校验矩阵证明 |
| Singleton 界与 MDS 码 | $A_q(n, d) \le q^{n - d + 1}$；线性码 $k + d \le n + 1$（$R + \delta \le 1$） | MDS 码：$d = n - k + 1 \iff \mathbf{H}$ 任意 $n-k$ 列无关 $\iff C^\perp$ 为 MDS |
| 汉明码与汉明界 | $M \le \dfrac{q^n}{V_q^n(e)}$（$e = \lfloor (d-1)/2 \rfloor$）；$\mathrm{Ham}(r, q)$ 为 $[\frac{q^r-1}{q-1}, n-r, 3]$ 完备码 | $\mathrm{Ham}(r, 2)$ 伴随式即出错位二进制号；对偶为单纯形码 $S(r, 2)$ |
| Reed-Solomon 码 | $\mathrm{RS}[n, k] = \{(f(\alpha_1), \dots, f(\alpha_n)) : \deg f < k\}$，$n \le q$ | $[n, k, n-k+1]$ MDS 码；擦除用拉格朗日插值，对抗性错误用 Berlekamp-Welch |
