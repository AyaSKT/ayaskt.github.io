---
title: '4-2 Generator Matrices, Parity-Check Matrices and Equivalent Codes'
description: '4-6 生成矩阵与校验矩阵 Generator and Parity-Check Matrices / 4-6-1 生成矩阵、校验矩阵与标准形式 Definitions and Standard Forms / 掌握了线性码的一组基后，将基向量按行排成矩阵，即可用线性代数工具统一…'
section: 'year4'
category: '纠错编码 CC'
order: 6
courseId: 'cc'
updatedAt: '2026-11-06T17:23:31+08:00'
math: true
---
## 章节目录

- [4-6 生成矩阵与校验矩阵 Generator and Parity-Check Matrices](#4-6-生成矩阵与校验矩阵-generator-and-parity-check-matrices)
  - [4-6-1 生成矩阵、校验矩阵与标准形式 Definitions and Standard Forms](#4-6-1-生成矩阵校验矩阵与标准形式-definitions-and-standard-forms)
  - [4-6-2 正交判定引理 Orthogonality Criteria for G and H](#4-6-2-正交判定引理-orthogonality-criteria-for-g-and-h)
  - [4-6-3 由校验矩阵与生成矩阵判定最小距离 Minimum Distance via H and G](#4-6-3-由校验矩阵与生成矩阵判定最小距离-minimum-distance-via-h-and-g)
  - [4-6-4 标准形下的 G 与 H 互求及非标准情形 Standard-Form Duality and Limitations](#4-6-4-标准形下的-g-与-h-互求及非标准情形-standard-form-duality-and-limitations)
- [4-7 线性码的等价性 Equivalence of Linear Codes](#4-7-线性码的等价性-equivalence-of-linear-codes)
  - [4-7-1 码等价的定义与不变量 Code Equivalence and Invariants](#4-7-1-码等价的定义与不变量-code-equivalence-and-invariants)
  - [4-7-2 任意线性码均可等价化为标准形 Equivalence to Standard Form](#4-7-2-任意线性码均可等价化为标准形-equivalence-to-standard-form)
- [4-8 线性码结构性质专题 Selected Structural Properties](#4-8-线性码结构性质专题-selected-structural-properties)
  - [4-8-1 二元线性码的奇偶重量二分定理 Even/Odd Weight Dichotomy](#4-8-1-二元线性码的奇偶重量二分定理-evenodd-weight-dichotomy)
  - [4-8-2 参数 [n, n-1, 2] 线性码计数 Counting [n, n-1, 2] Linear Codes](#4-8-2-参数-n-n-1-2-线性码计数-counting-n-n-1-2-linear-codes)
- [4-9 本讲小结 Summary](#4-9-本讲小结-summary)

## 4-6 生成矩阵与校验矩阵 Generator and Parity-Check Matrices

### 4-6-1 生成矩阵、校验矩阵与标准形式 Definitions and Standard Forms

掌握了线性码的一组基后，将基向量按行排成矩阵，即可用线性代数工具统一刻画码字生成、成员检验以及最小距离判定。

:::: definition 生成矩阵与校验矩阵 Generator Matrix and Parity-Check Matrix
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k]$-线性码：
1. **生成矩阵 Generator Matrix** $\mathbf{G}$ 是一个 $k \times n$ 矩阵，其 $k$ 个行向量构成 $C$ 的一组基；
2. **校验矩阵（监督矩阵）Parity-Check Matrix** $\mathbf{H}$ 是对偶码 $C^\perp$ 的生成矩阵，因此必为 $(n - k) \times n$ 矩阵，其 $n - k$ 个行向量构成 $C^\perp$ 的一组基。
::::

使用生成矩阵与校验矩阵时需牢记三条基本特征（Remark 4.5.2）：
- **矩阵尺寸**：对 $[n, k]$-码，$\mathbf{G}$ 为 $k \times n$ 满行秩矩阵，$\mathbf{H}$ 为 $(n - k) \times n$ 满行秩矩阵；
- **非唯一性**：向量空间通常拥有多组不同基，且即使固定同一组基，任意置换行的顺序也会得到不同的生成矩阵，因此 **$\mathbf{G}$ 与 $\mathbf{H}$ 均不唯一**；
- **验证准则**：要证明给定的 $k \times n$ 矩阵 $\mathbf{G}$ 是 $[n, k]$-码 $C$ 的生成矩阵，只需证明两件事——**$\mathbf{G}$ 的所有行均属于 $C$，且这 $k$ 行线性无关**。

为了使编码输出直接显式保留原始信息位并方便求取校验矩阵，定义两类最为简洁的**标准形式（系统形式）**：

:::: definition 标准形式 Standard Form
1. 形如 $\mathbf{G} = (\mathbf{I}_k \mid \mathbf{X})$（其中 $\mathbf{I}_k$ 为 $k$ 阶单位矩阵，$\mathbf{X}$ 为 $k \times (n - k)$ 矩阵）的生成矩阵称为处于**标准形式 Standard Form**；
2. 形如 $\mathbf{H} = (\mathbf{Y} \mid \mathbf{I}_{n - k})$（其中 $\mathbf{Y}$ 为 $(n - k) \times k$ 矩阵，$\mathbf{I}_{n - k}$ 为 $n - k$ 阶单位矩阵）的校验矩阵称为处于**标准形式 Standard Form**。
::::

> [!NOTE]
> 请注意本课程与部分通信工程教材（如 ADC 第 4-5 讲中使用 $\mathbf{G} = [\mathbf{P} \mid \mathbf{I}_k]$、$\mathbf{H} = [\mathbf{I}_{n-k} \mid \mathbf{P}^T]$）在单位阵左右位置约定上的细微差别：本课程采用编码理论标准约定 **$\mathbf{G} = (\mathbf{I}_k \mid \mathbf{X})$、$\mathbf{H} = (-\mathbf{X}^T \mid \mathbf{I}_{n - k})$**，本质上两者仅相差坐标列置换，完全等价。

---

### 4-6-2 正交判定引理 Orthogonality Criteria for G and H

判断一个向量是否属于 $C$ 或 $C^\perp$，以及判断两个矩阵是否互为同一码的生成矩阵与校验矩阵，只需检验矩阵乘积是否为零。

:::: definition 引理 4.5.4 与注 4.5.5（正交判定准则） Orthogonality Criteria
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k]$-线性码，$\mathbf{G}$ 为其生成矩阵，$\mathbf{H}$ 为其校验矩阵，则：
1. **对偶码成员判据**：$\mathbf{v} \in C^\perp \iff \mathbf{v}\mathbf{G}^T = \mathbf{0}$；
2. **码字成员判据**：$\mathbf{v} \in C \iff \mathbf{v}\mathbf{H}^T = \mathbf{0}$；
3. **校验矩阵判据**：$(n - k) \times n$ 矩阵 $\mathbf{H}$ 是 $C$ 的校验矩阵 $\iff$ $\mathbf{H}$ 行线性无关且

$$
\boxed{
\mathbf{H}\mathbf{G}^T = \mathbf{O} \quad (\text{等价地 } \mathbf{G}\mathbf{H}^T = \mathbf{O}).
}
$$

4. **生成矩阵判据**：$k \times n$ 矩阵 $\mathbf{G}$ 是 $C$ 的生成矩阵 $\iff$ $\mathbf{G}$ 行线性无关且 $\mathbf{G}\mathbf{H}^T = \mathbf{O}$。
::::

**证明要点**：
- 记 $\mathbf{G}$ 的行向量为 $\mathbf{r}_1, \dots, \mathbf{r}_k$，则任一码字 $\mathbf{c} = \sum_{i=1}^k \lambda_i \mathbf{r}_i$。故 $\mathbf{v} \cdot \mathbf{c} = 0\; (\forall \mathbf{c} \in C) \iff \mathbf{v} \cdot \mathbf{r}_i = 0\; (1 \le i \le k) \iff \mathbf{v}\mathbf{G}^T = \mathbf{0}$；
- 若 $(n - k) \times n$ 矩阵 $\mathbf{H}$ 满足 $\mathbf{H}\mathbf{G}^T = \mathbf{O}$，则 $\mathbf{H}$ 的每一行均属于 $C^\perp$，即其行空间包含于 $C^\perp$；若 $\mathbf{H}$ 的 $n - k$ 行又线性无关，则其行空间维数等于 $n - k = \dim(C^\perp)$，故行空间恰好等于 $C^\perp$，即 $\mathbf{H}$ 是 $C$ 的校验矩阵。将 $C$ 换作 $C^\perp$（利用 $(C^\perp)^\perp = C$）即得对偶表述 (2) 与 (4)。

:::: stem L4-2-E1
设三元线性码 $C \subseteq \mathbb{F}_3^5$ 的生成矩阵为

$$
\mathbf{G} =
\begin{bmatrix}
1 & 2 & 1 & 0 & 1 \\
0 & 1 & 1 & 2 & 2 \\
0 & 0 & 0 & 0 & 1
\end{bmatrix}.
$$

判断向量 $\mathbf{v}_1 = (1, 1, 0, 1, 0)$ 与 $\mathbf{v}_2 = (1, 1, 0, 0, 2)$ 是否属于对偶码 $C^\perp$。
::::

:::: solution
在 $\mathbb{F}_3$（模 $3$ 运算）下分别计算 $\mathbf{v}_1 \mathbf{G}^T$ 与 $\mathbf{v}_2 \mathbf{G}^T$：

- 对 $\mathbf{v}_1 = (1, 1, 0, 1, 0)$：

$$
\mathbf{v}_1 \mathbf{G}^T
= \begin{bmatrix} 1 & 1 & 0 & 1 & 0 \end{bmatrix}
\begin{bmatrix}
1 & 0 & 0 \\
2 & 1 & 0 \\
1 & 1 & 0 \\
0 & 2 & 0 \\
1 & 2 & 1
\end{bmatrix}
= (1 + 2,\; 1 + 2,\; 0) = (3, 3, 0) \equiv (0, 0, 0) \pmod{3},
$$

故 **$\mathbf{v}_1 \in C^\perp$**。

- 对 $\mathbf{v}_2 = (1, 1, 0, 0, 2)$：其与第 $3$ 行内积为 $2 \times 1 = 2 \neq 0$（事实上 $\mathbf{v}_2 \mathbf{G}^T = (2, 2, 2) \neq \mathbf{0}$），故 **$\mathbf{v}_2 \notin C^\perp$**。
::::

---

### 4-6-3 由校验矩阵与生成矩阵判定最小距离 Minimum Distance via H and G

既然生成矩阵 $\mathbf{G}$ 与校验矩阵 $\mathbf{H}$ 唯一决定了线性码 $C$，那么 $C$ 的所有参数（码长 $n$、维数 $k$ 与最小距离 $d$）都应当可以直接从 $\mathbf{H}$ 或 $\mathbf{G}$ 中读出。下面这一定理是整门课程最核心的矩阵判据之一：

:::: definition 定理 4.5.6 与推论 4.5.7（校验矩阵列相关性距离判据） Minimum Distance via H
设 $C$ 是 $\mathbb{F}_q$ 上的线性码，$\mathbf{H}$ 为其校验矩阵，则：
1. $d(C) \ge d \iff \mathbf{H}$ 中**任意 $d - 1$ 列均线性无关**；
2. $d(C) \le d \iff \mathbf{H}$ 中**存在 $d$ 列线性相关**。

合而得之，**$C$ 的最小距离等于 $d$，当且仅当 $\mathbf{H}$ 中任意 $d - 1$ 列线性无关，且存在 $d$ 列线性相关**：

$$
\boxed{
d(C) = \min\left\{e \ge 1 : \mathbf{H} \text{ 中存在 } e \text{ 列线性相关}\right\}.
}
$$
::::

**证明**：记 $\mathbf{H}$ 的第 $i$ 列为 $\mathbf{c}_i$（$1 \le i \le n$）。考察 $C$ 中是否存在重量为 $e > 0$ 的非零码字 $\mathbf{v} = (v_1, \dots, v_n)$。设 $\mathbf{v}$ 的非零坐标位于下标 $i_1, \dots, i_e$（即 $v_{i_1}, \dots, v_{i_e} \neq 0$，其余坐标为 $0$）。由注 4.5.5(1)，$\mathbf{v} \in C$ 当且仅当 $\mathbf{H}\mathbf{v}^T = \mathbf{0}$（等价于 $\mathbf{v}\mathbf{H}^T = \mathbf{0}$），展开即得

$$
v_{i_1}\mathbf{c}_{i_1} + v_{i_2}\mathbf{c}_{i_2} + \cdots + v_{i_e}\mathbf{c}_{i_e} = \mathbf{0}.
$$

这说明：**$C$ 包含重量为 $e$ 的非零码字，当且仅当 $\mathbf{H}$ 中存在 $e$ 个列向量之间存在非零线性相关关系（全非零系数）**。因此：
- $d(C) = \mathrm{wt}(C) \ge d \iff C$ 不含任何重量 $\le d - 1$ 的非零码字 $\iff \mathbf{H}$ 中不存在 $\le d - 1$ 个线性相关的列 $\iff \mathbf{H}$ 中任意 $d - 1$ 列均线性无关；
- $d(C) \le d \iff C$ 至少含一个重量 $\le d$ 的非零码字 $\iff \mathbf{H}$ 中存在至多 $d$ 列线性相关（添补任意列后必有 $d$ 列线性相关）。

对偶地，我们也可以直接通过**生成矩阵 $\mathbf{G}$ 的子矩阵秩**来刻画最小距离：

:::: definition 推论（生成矩阵子矩阵秩判据） Minimum Distance via G
设 $\mathbf{G}$ 是 $[n, k]$-线性码 $C$ 的生成矩阵，则：
1. $d(C) \ge d \iff \mathbf{G}$ 的**任意 $k \times (n - d + 1)$ 列子矩阵的秩均等于 $k$**；
2. $d(C) \le d \iff \mathbf{G}$ 存在一个 **$k \times (n - d)$ 列子矩阵的秩严格小于 $k$**。
::::

*证明思路*：码字 $\mathbf{c} = \mathbf{u}\mathbf{G}$（$\mathbf{u} \neq \mathbf{0}$）的重量至多为 $d - 1$，等价于 $\mathbf{c}$ 至少有 $n - d + 1$ 个坐标为 $0$；这等价于存在由这 $n - d + 1$ 列组成的 $k \times (n - d + 1)$ 子矩阵 $\mathbf{G}_S$ 满足 $\mathbf{u}\mathbf{G}_S = \mathbf{0}$，即 $\mathrm{rank}(\mathbf{G}_S) < k$。取逆否命题即得结论。

:::: tip
**二元域校验矩阵 $\mathbf{H}$ 的快速肉眼判距口诀**：
在 $\mathbb{F}_2$ 上，线性相关就是“若干列异或和为零”：
- $d(C) \ge 2 \iff \mathbf{H}$ **无全零列**；
- $d(C) \ge 3 \iff \mathbf{H}$ **无全零列，且任意两列互不相同**（因为 $\mathbf{c}_i + \mathbf{c}_j = \mathbf{0} \iff \mathbf{c}_i = \mathbf{c}_j$）；
- $d(C) \ge 4 \iff$ 上述条件成立，且**不存在三列之和为零**（例如所有列互异且列重全为奇数）。
::::

:::: stem L4-2-E2
已知二元线性码 $C$ 的校验矩阵为

$$
\mathbf{H} =
\begin{bmatrix}
1 & 0 & 1 & 0 & 0 \\
1 & 1 & 0 & 1 & 0 \\
0 & 1 & 0 & 0 & 1
\end{bmatrix}.
$$

求该码的参数 $[n, k, d]$。
::::

:::: solution
$\mathbf{H}$ 为 $3 \times 5$ 矩阵且后三列为单位阵 $\mathbf{I}_3$（行满秩），因此码长 $n = 5$，校验位数 $n - k = 3 \implies$ 维数 $k = 5 - 3 = 2$。

用推论 4.5.7 判定最小距离 $d$：
- $\mathbf{H}$ 的 $5$ 列分别为 $(1,1,0)^T, (0,1,1)^T, (1,0,0)^T, (0,1,0)^T, (0,0,1)^T$，无全零列且两两互不相同，故在 $\mathbb{F}_2$ 上**任意 $2$ 列线性无关** $\implies d(C) \ge 3$；
- 考察第 $1, 3, 4$ 列之和：

$$
\begin{bmatrix} 1 \\ 1 \\ 0 \end{bmatrix}
+ \begin{bmatrix} 1 \\ 0 \\ 0 \end{bmatrix}
+ \begin{bmatrix} 0 \\ 1 \\ 0 \end{bmatrix}
= \begin{bmatrix} 0 \\ 0 \\ 0 \end{bmatrix} \pmod{2},
$$

故存在 $3$ 列线性相关 $\implies d(C) \le 3$。

综上，$d(C) = 3$，该码为二元 **$[5, 2, 3]$-线性码**。
::::

---

### 4-6-4 标准形下的 G 与 H 互求及非标准情形 Standard-Form Duality and Limitations

当生成矩阵处于标准形式时，校验矩阵无需解线性方程组即可一步写出。

:::: definition 定理 4.5.9（标准形式生成矩阵与校验矩阵的对应） Standard-Form Conversion
若 $[n, k]$-线性码 $C$ 的生成矩阵处于标准形式 $\mathbf{G} = (\mathbf{I}_k \mid \mathbf{X})$，则它的一个标准形式校验矩阵直接为

$$
\boxed{
\mathbf{H} = \left(-\mathbf{X}^T \mid \mathbf{I}_{n - k}\right).
}
$$

特别地，在二元域 $\mathbb{F}_2$ 上，$-\mathbf{X}^T = \mathbf{X}^T$，故 $\mathbf{H} = (\mathbf{X}^T \mid \mathbf{I}_{n - k})$。
::::

**证明**：直接验证矩阵正交性：

$$
\mathbf{H}\mathbf{G}^T
= \begin{bmatrix} -\mathbf{X}^T & \mathbf{I}_{n - k} \end{bmatrix}
\begin{bmatrix} \mathbf{I}_k \\ \mathbf{X}^T \end{bmatrix}
= -\mathbf{X}^T \mathbf{I}_k + \mathbf{I}_{n - k} \mathbf{X}^T
= -\mathbf{X}^T + \mathbf{X}^T = \mathbf{O}.
$$

同时，因 $\mathbf{H}$ 的后 $n - k$ 列构成单位阵 $\mathbf{I}_{n - k}$，其 $n - k$ 个行向量显然线性无关。由引理 4.5.4(2)，$\mathbf{H}$ 确为 $C$ 的校验矩阵。

:::: stem L4-2-E3
求由二元集合 $S = \{11101,\; 10110,\; 01011,\; 11010\} \subseteq \mathbb{F}_2^5$ 生成的线性码 $C = \langle S \rangle$ 的标准形式生成矩阵 $\mathbf{G}$ 与校验矩阵 $\mathbf{H}$。
::::

:::: solution
在 $\mathbb{F}_2$ 上将 $S$ 按行排成矩阵 $\mathbf{A}$，通过初等行变换化为行最简形（RREF）：

$$
\mathbf{A} =
\begin{bmatrix}
1 & 1 & 1 & 0 & 1 \\
1 & 0 & 1 & 1 & 0 \\
0 & 1 & 0 & 1 & 1 \\
1 & 1 & 0 & 1 & 0
\end{bmatrix}
\xrightarrow[\;R_4 \leftarrow R_4 + R_1\;]{R_2 \leftarrow R_2 + R_1}
\begin{bmatrix}
1 & 1 & 1 & 0 & 1 \\
0 & 1 & 0 & 1 & 1 \\
0 & 1 & 0 & 1 & 1 \\
0 & 0 & 1 & 1 & 1
\end{bmatrix}
\xrightarrow[\;\text{整理行序}\;]{R_3 \leftarrow R_3 + R_2}
\begin{bmatrix}
1 & 1 & 1 & 0 & 1 \\
0 & 1 & 0 & 1 & 1 \\
0 & 0 & 1 & 1 & 1 \\
0 & 0 & 0 & 0 & 0
\end{bmatrix}.
$$

继续向上消元（$R_1 \leftarrow R_1 + R_2 + R_3$）得到 RREF：

$$
\longrightarrow
\begin{bmatrix}
1 & 0 & 0 & 0 & 1 \\
0 & 1 & 0 & 1 & 1 \\
0 & 0 & 1 & 1 & 1 \\
0 & 0 & 0 & 0 & 0
\end{bmatrix}.
$$

去掉零行即得标准形式生成矩阵 $\mathbf{G} = (\mathbf{I}_3 \mid \mathbf{X})$，并由定理 4.5.9（$\mathbb{F}_2$ 上 $-\mathbf{X}^T = \mathbf{X}^T$）直接写出校验矩阵 $\mathbf{H} = (\mathbf{X}^T \mid \mathbf{I}_2)$：

$$
\mathbf{G} =
\left[\begin{array}{ccc|cc}
1 & 0 & 0 & 0 & 1 \\
0 & 1 & 0 & 1 & 1 \\
0 & 0 & 1 & 1 & 1
\end{array}\right],
\qquad
\mathbf{H} =
\left[\begin{array}{ccc|cc}
0 & 1 & 1 & 1 & 0 \\
1 & 1 & 1 & 0 & 1
\end{array}\right].
$$

验证 $\mathbf{G}\mathbf{H}^T = \mathbf{O}$，确认无误。
::::

> [!NOTE]
> **并非所有线性码都拥有标准形式的生成矩阵**（Remark 4.5.11）。
> 例如二元线性码 $C = \{000,\; 001,\; 100,\; 101\}$（所有码字的第 $2$ 位恒为 $0$），它的全部 $3$ 组基为 $\{001, 100\}$、$\{001, 101\}$、$\{100, 101\}$，对应的全部 $6$ 个生成矩阵中第 $2$ 列全为零列，**没有任何一个**具有 $(\mathbf{I}_2 \mid \mathbf{X})$ 的形式。这一现象正是引入“等价码”的直接动机。

## 4-7 线性码的等价性 Equivalence of Linear Codes

### 4-7-1 码等价的定义与不变量 Code Equivalence and Invariants

当线性码 $C$ 的主元列没有恰好集中在前 $k$ 列时，我们希望通过“不改变码的核心性能”的简单坐标变换，将其转化为等价且具有标准形式生成矩阵的线性码 $C'$。

:::: definition 码等价 Equivalence of Codes
设 $C, C'$ 是 $\mathbb{F}_q$ 上的两个 $(n, M)$-码。若 $C'$ 可由 $C$ 经过以下两类操作的有限次组合得到，则称 $C$ 与 $C'$ **等价 Equivalent**：
1. **坐标置换**：将所有码字的 $n$ 个坐标位置按同一置换重排；
2. **坐标非零缩放**：将所有码字的某个固定坐标位置上的符号统一乘以同一个非零标量 $\lambda \in \mathbb{F}_q^\times$（在二元域 $\mathbb{F}_2$ 中仅能乘以 $1$，故二元码等价仅涉及坐标置换）。
::::

上述两种操作均是 $\mathbb{F}_q^n$ 上**保持汉明重量与汉明距离的线性同构**（单项变换 Monomial Transformation）。因此，两个等价线性码必然共享以下全部核心不变量：
- 相同的码长 $n$、维数 $k$（大小 $M = q^k$）与码率 $R$；
- 相同的最小距离 $d$（乃至完全相同的重量分布）与完全相同的纠错/检错能力。

例如：
- 在 $\mathbb{F}_2^4$ 中，将 $C = \{0000, 0101, 0010, 0111\}$ 的坐标按 $(2, 4, 1, 3)$ 顺序重排，得等价码 $C' = \{0000, 1100, 0001, 1101\}$；
- 在 $\mathbb{F}_3^3$ 中，将 $C = \{000, 011, 022\}$ 先交换第 $1, 2$ 列，再将第 $3$ 列乘以 $2 \in \mathbb{F}_3^\times$，得等价码 $C' = \{000, 102, 201\}$。

---

### 4-7-2 任意线性码均可等价化为标准形 Equivalence to Standard Form

:::: definition 定理 4.6.3（标准形等价定理） Equivalence to Standard Form
有限域 $\mathbb{F}_q$ 上的**任意** $[n, k]$-线性码 $C$ 都等价于某个拥有标准形式生成矩阵 $\mathbf{G}' = (\mathbf{I}_k \mid \mathbf{X})$ 的线性码 $C'$。
::::

**构造步骤**：
1. 取 $C$ 的任意生成矩阵 $\mathbf{G}$（$k \times n$，行满秩 $k$），先通过**初等行变换**化为 RREF（行变换不改变码 $C$ 本身）；
2. RREF 中必然恰好有 $k$ 个主元列，它们构成单位阵 $\mathbf{I}_k$ 的各列；通过**列置换**将这 $k$ 个主元列依次移至最左侧的前 $k$ 列，即得到标准形式生成矩阵 $\mathbf{G}' = (\mathbf{I}_k \mid \mathbf{X})$，其生成的线性码 $C'$ 与原码 $C$ 等价。

:::: stem L4-2-E4
1. 将二元线性码 $C$ 的生成矩阵

$$
\mathbf{G} =
\begin{bmatrix}
1 & 1 & 0 & 0 & 0 & 0 & 1 \\
0 & 0 & 1 & 0 & 0 & 1 & 1 \\
0 & 0 & 0 & 1 & 0 & 0 & 1
\end{bmatrix}
$$

通过列置换化为等价码 $C'$ 的标准形式生成矩阵 $\mathbf{G}'$；
2. 对前述无标准形的 $C = \{000, 001, 100, 101\}$，给出其等价的标准形式线性码 $C'$。
::::

:::: solution
1. 观察 $\mathbf{G}$ 已处于 RREF，其三个主元列为第 $1, 3, 4$ 列。将全部列按 $(1, 3, 4, 2, 5, 6, 7)$ 顺序重排，得

$$
\mathbf{G}' =
\left[\begin{array}{ccc|cccc}
1 & 0 & 0 & 1 & 0 & 0 & 1 \\
0 & 1 & 0 & 0 & 0 & 1 & 1 \\
0 & 0 & 1 & 0 & 0 & 0 & 1
\end{array}\right],
$$

$\mathbf{G}'$ 处于标准形式，其生成的码 $C'$ 与 $C$ 等价。

2. 对 $C = \{000, 001, 100, 101\}$，交换第 $2$ 与第 $3$ 坐标，得到等价码 $C' = \{000, 010, 100, 110\}$，其标准形式生成矩阵为

$$
\mathbf{G}' =
\left[\begin{array}{cc|c}
1 & 0 & 0 \\
0 & 1 & 0
\end{array}\right].
$$
::::

## 4-8 线性码结构性质专题 Selected Structural Properties

### 4-8-1 二元线性码的奇偶重量二分定理 Even/Odd Weight Dichotomy

利用第 4-1 讲的二元重量公式（引理 4.3.5），可以证明二元线性码码字重量奇偶分布的一条极为优美的结构定理。

:::: stem L4-2-E5
设 $\mathbf{x}, \mathbf{y} \in \mathbb{F}_2^n$：
1. 若 $\mathbf{x}, \mathbf{y}$ 同为偶重或同为奇重，证明 $\mathbf{x} + \mathbf{y}$ 必为偶重；
2. 若 $\mathbf{x}, \mathbf{y}$ 一偶一奇，证明 $\mathbf{x} + \mathbf{y}$ 必为奇重；
3. 利用 (1) 和 (2) 证明：对任意二元线性码 $C$，**要么全部码字均为偶重，要么恰有一半码字为偶重、一半码字为奇重**。
::::

:::: solution
由引理 4.3.5，对任意 $\mathbf{x}, \mathbf{y} \in \mathbb{F}_2^n$ 有

$$
\mathrm{wt}(\mathbf{x} + \mathbf{y}) = \mathrm{wt}(\mathbf{x}) + \mathrm{wt}(\mathbf{y}) - 2\,\mathrm{wt}(\mathbf{x} \star \mathbf{y})
\equiv \mathrm{wt}(\mathbf{x}) + \mathrm{wt}(\mathbf{y}) \pmod{2}.
$$

1. 当 $\mathrm{wt}(\mathbf{x})$ 与 $\mathrm{wt}(\mathbf{y})$ 同奇或同偶时，两者之和模 $2$ 为 $0$，故 $\mathrm{wt}(\mathbf{x} + \mathbf{y})$ 为偶数。
2. 当两者一奇一偶时，之和模 $2$ 为 $1$，故 $\mathrm{wt}(\mathbf{x} + \mathbf{y})$ 为奇数。
3. 记 $E = \{\mathbf{c} \in C : \mathrm{wt}(\mathbf{c}) \text{ 为偶数}\}$，$O = \{\mathbf{c} \in C : \mathrm{wt}(\mathbf{c}) \text{ 为奇数}\}$。若 $O = \varnothing$，则全部码字均为偶重，结论成立。
   若 $O \neq \varnothing$，任取一个奇重码字 $\mathbf{w} \in O$，考察平移映射 $\mathbf{c} \mapsto \mathbf{c} + \mathbf{w}$（该映射在 $C$ 上为双射，因为它是自身的逆）：
   - 由 (2)，对任意 $\mathbf{c} \in E$ 有 $\mathbf{c} + \mathbf{w} \in O$，即 $E + \mathbf{w} \subseteq O \implies \lvert E \rvert \le \lvert O \rvert$；
   - 由 (1)，对任意 $\mathbf{c} \in O$ 有 $\mathbf{c} + \mathbf{w} \in E$，即 $O + \mathbf{w} \subseteq E \implies \lvert O \rvert \le \lvert E \rvert$。

   结合 $\lvert E \rvert + \lvert O \rvert = \lvert C \rvert$，立得 $\lvert E \rvert = \lvert O \rvert = \dfrac{\lvert C \rvert}{2}$。
::::

---

### 4-8-2 参数 [n, n-1, 2] 线性码计数 Counting [n, n-1, 2] Linear Codes

借助校验矩阵的列判据，还能轻松完成一类单校验位线性码的精确计数。

:::: stem L4-2-E6
设 $q$ 为素数（或素数幂），$n \ge 2$。求 $\mathbb{F}_q$ 上参数为 $[n, n - 1, 2]$ 的线性码共有多少个。
::::

:::: solution
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, n - 1, 2]$-线性码，其校验矩阵 $\mathbf{H}$ 的尺寸为 $(n - (n - 1)) \times n = 1 \times n$，即单个非零行向量 $\mathbf{h} = (h_1, h_2, \dots, h_n) \in \mathbb{F}_q^n$。

1. 由定理 4.5.6，$d(C) = 2 \iff \mathbf{H}$ 中任意 $1$ 列线性无关（且存在 $2$ 列线性相关，对 $1 \times n$ 矩阵 $n \ge 2$ 时自动满足）。“无全零列”等价于**向量 $\mathbf{h}$ 的全部 $n$ 个分量均非零**：$h_i \in \mathbb{F}_q^\times$（$i = 1, \dots, n$），这样的行向量共有 $(q - 1)^n$ 个；
2. 两个非零校验行向量 $\mathbf{h}$ 与 $\mathbf{h}'$ 定义同一个线性码 $C = \langle \mathbf{h} \rangle^\perp$，当且仅当它们张成同一一维对偶码 $C^\perp$，即存在非零标量 $\lambda \in \mathbb{F}_q^\times$ 使 $\mathbf{h}' = \lambda \mathbf{h}$。每个线性码对应恰好 $q - 1$ 个成比例的校验向量（或等价地，把首坐标归一化为 $h_1 = 1$，其余 $n - 1$ 位各有 $q - 1$ 种非零选择）。

因此，不同的 $q$ 元 $[n, n - 1, 2]$-线性码总数为

$$
\frac{(q - 1)^n}{q - 1} = (q - 1)^{n - 1}.
$$

（检验：$q = 2$ 时 $(2 - 1)^{n-1} = 1$，对应唯一的长度为 $n$ 的二元偶校验码 $\sum c_i = 0$。）
::::

## 4-9 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 生成矩阵与校验矩阵 | $\mathbf{G}_{k\times n}$ 的行为 $C$ 的基；$\mathbf{H}_{(n-k)\times n}$ 的行为 $C^\perp$ 的基 | 两者均满行秩且不唯一；满足 $\mathbf{G}\mathbf{H}^T = \mathbf{O}$ |
| 成员正交判据 | $\mathbf{v} \in C \iff \mathbf{v}\mathbf{H}^T = \mathbf{0}$；$\mathbf{v} \in C^\perp \iff \mathbf{v}\mathbf{G}^T = \mathbf{0}$ | 校验方程构成线性码译码检错的基础 |
| 校验矩阵判距定理 | $d(C) = d \iff \mathbf{H}$ 任意 $d-1$ 列无关且存在 $d$ 列相关 | 二元域下：$d \ge 2$ 无零列，$d \ge 3$ 列互异且非零 |
| 生成矩阵判距定理 | $d(C) \ge d \iff \mathbf{G}$ 任意 $k \times (n-d+1)$ 列子矩阵秩为 $k$ | 等价于 $C$ 无重量 $\le d-1$ 的非零码字 |
| 标准形式互求定理 | $\mathbf{G} = (\mathbf{I}_k \mid \mathbf{X}) \iff \mathbf{H} = (-\mathbf{X}^T \mid \mathbf{I}_{n-k})$ | $\mathbb{F}_2$ 上 $-\mathbf{X}^T = \mathbf{X}^T$ |
| 码等价与标准形定理 | 坐标置换 + 固定坐标非零数乘；任意线性码均等价于标准形码 | 保持 $n, k, d$ 与纠检错性能不变 |
| 重要结构结论 | 二元线性码要么全偶重，要么奇偶各半；$[n,n-1,2]$ 码共 $(q-1)^{n-1}$ 个 | 分别由引理 4.3.5 与 $1 \times n$ 无零元校验矩阵推出 |
