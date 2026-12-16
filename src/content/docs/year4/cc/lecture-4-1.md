---
title: '4-1 Linear Code Fundamentals'
description: '4-1 有限域上的向量空间 Vector Spaces over Finite Fields / 4-1-1 有限域向量空间 Fnq 与子空间判据 Vector Space Fnq and Subspace Criterion / 有了第 3 章的有限域 \mathbb{F} q…'
section: 'year4'
category: '纠错编码 CC'
order: 5
courseId: 'cc'
updatedAt: '2026-11-06T17:22:03+08:00'
math: true
---
## 章节目录

- [4-1 有限域上的向量空间 Vector Spaces over Finite Fields](#4-1-有限域上的向量空间-vector-spaces-over-finite-fields)
  - [4-1-1 有限域向量空间 Fnq 与子空间判据 Vector Space Fnq and Subspace Criterion](#4-1-1-有限域向量空间-fnq-与子空间判据-vector-space-fnq-and-subspace-criterion)
  - [4-1-2 基、维数、大小与线性张成 Basis, Dimension, Size and Linear Span](#4-1-2-基维数大小与线性张成-basis-dimension-size-and-linear-span)
  - [4-1-3 内积、正交性与正交补 Inner Product, Orthogonality and Orthogonal Complement](#4-1-3-内积正交性与正交补-inner-product-orthogonality-and-orthogonal-complement)
  - [4-1-4 正交补维数定理 Dimension Theorem for Orthogonal Complements](#4-1-4-正交补维数定理-dimension-theorem-for-orthogonal-complements)
- [4-2 线性码与对偶码 Linear Codes and Dual Codes](#4-2-线性码与对偶码-linear-codes-and-dual-codes)
  - [4-2-1 线性码的定义与参数记号 Definition and [n, k, d] Notation](#4-2-1-线性码的定义与参数记号-definition-and-n-k-d-notation)
  - [4-2-2 对偶码、自正交码与自对偶码 Dual, Self-Orthogonal and Self-Dual Codes](#4-2-2-对偶码自正交码与自对偶码-dual-self-orthogonal-and-self-dual-codes)
  - [4-2-3 线性码集合运算判别 Set Operations on Linear Codes](#4-2-3-线性码集合运算判别-set-operations-on-linear-codes)
- [4-3 汉明重量与最小距离 Hamming Weight and Minimum Distance](#4-3-汉明重量与最小距离-hamming-weight-and-minimum-distance)
  - [4-3-1 汉明重量及其基本不等式 Hamming Weight and Basic Identities](#4-3-1-汉明重量及其基本不等式-hamming-weight-and-basic-identities)
  - [4-3-2 线性码的最小距离等于最小非零重量 Minimum Distance Equals Minimum Weight](#4-3-2-线性码的最小距离等于最小非零重量-minimum-distance-equals-minimum-weight)
  - [4-3-3 线性码的三大工程优势 Advantages of Linear Codes](#4-3-3-线性码的三大工程优势-advantages-of-linear-codes)
- [4-4 线性码的基与初等行变换 Bases for Linear Codes and Row Reduction](#4-4-线性码的基与初等行变换-bases-for-linear-codes-and-row-reduction)
  - [4-4-1 初等行变换、REF 与 RREF Elementary Row Operations, REF and RREF](#4-4-1-初等行变换ref-与-rref-elementary-row-operations-ref-and-rref)
  - [4-4-2 求线性码基的算法与三元域实例 Basis-Finding Algorithm and Ternary Example](#4-4-2-求线性码基的算法与三元域实例-basis-finding-algorithm-and-ternary-example)
  - [4-4-3 线性码之和的对偶恒等式 Dual of the Sum of Linear Codes](#4-4-3-线性码之和的对偶恒等式-dual-of-the-sum-of-linear-codes)
- [4-5 本讲小结 Summary](#4-5-本讲小结-summary)

## 4-1 有限域上的向量空间 Vector Spaces over Finite Fields

### 4-1-1 有限域向量空间 Fnq 与子空间判据 Vector Space Fnq and Subspace Criterion

有了第 3 章的有限域 $\mathbb{F}_q$（含 $q$ 个元素），我们便可以构造其上的 $n$ 维标准向量空间：

$$
\mathbb{F}_q^n \triangleq \{(a_1, a_2, \dots, a_n) : a_i \in \mathbb{F}_q\}.
$$

$\mathbb{F}_q^n$ 是一个包含 $q^n$ 个向量的有限集合，具有标准基 $\mathbf{e}_1 = (1, 0, \dots, 0), \dots, \mathbf{e}_n = (0, \dots, 0, 1)$。其上的**向量加法**与**标量乘法**均按坐标逐位在 $\mathbb{F}_q$ 中执行：对任意 $\mathbf{v} = (v_1, \dots, v_n)$、$\mathbf{w} = (w_1, \dots, w_n) \in \mathbb{F}_q^n$ 与 $\lambda \in \mathbb{F}_q$，

$$
\mathbf{v} + \mathbf{w} = (v_1 + w_1, \dots, v_n + w_n) \in \mathbb{F}_q^n,
\qquad
\lambda \mathbf{v} = (\lambda v_1, \dots, \lambda v_n) \in \mathbb{F}_q^n.
$$

:::: definition 子空间与闭性判据 Subspace and Closure Criterion
向量空间 $V$ 的非空子集 $C \subseteq V$ 若在相同的向量加法与标量乘法下自身构成向量空间，则称 $C$ 为 $V$ 的**子空间 Subspace**。

非空子集 $V \subseteq \mathbb{F}_q^n$ 是 $\mathbb{F}_q^n$ 的子空间，**当且仅当**它对线性组合封闭：

$$
\boxed{
a\mathbf{u} + b\mathbf{v} \in V, \qquad \forall\, a, b \in \mathbb{F}_q,\; \forall\, \mathbf{u}, \mathbf{v} \in V.
}
$$

特别地，在二元域 $q = 2$ 时，由于标量只能取 $0$ 或 $1$，数乘自动封闭，非空子集 $V \subseteq \mathbb{F}_2^n$ 为子空间**当且仅当**对加法封闭：

$$
\mathbf{u} + \mathbf{v} \in V, \qquad \forall\, \mathbf{u}, \mathbf{v} \in V.
$$
::::

> [!NOTE]
> 任意子空间都必然包含**零向量 $\mathbf{0}$**（取 $a = b = 0$）。因此在判断一个集合是否为线性码时，**先检查零码字是否在集合中**往往可以瞬间排除非子空间。

:::: stem L4-1-E1
判断三元集合 $C_5 = \{(0, 0, 0),\; (0, 1, 2),\; (0, 2, 1)\}$ 是否为 $\mathbb{F}_3^3$ 的子空间（即三元线性码）。
::::

:::: solution
令 $\mathbf{v} = (0, 1, 2) \in \mathbb{F}_3^3$。在 $\mathbb{F}_3$ 中计算 $\mathbf{v}$ 的全部标量倍：
- $0 \cdot \mathbf{v} = (0, 0, 0)$；
- $1 \cdot \mathbf{v} = (0, 1, 2)$；
- $2 \cdot \mathbf{v} = (0, 2, 1)$。

可见 $C_5 = \{\lambda \mathbf{v} : \lambda \in \mathbb{F}_3\}$。对任意 $a, b, \lambda, \mu \in \mathbb{F}_3$，有 $a(\lambda\mathbf{v}) + b(\mu\mathbf{v}) = (a\lambda + b\mu)\mathbf{v} \in C_5$，满足子空间闭性判据，因此 **$C_5$ 是 $\mathbb{F}_3^3$ 的一维子空间**。
::::

---

### 4-1-2 基、维数、大小与线性张成 Basis, Dimension, Size and Linear Span

设 $V$ 是 $\mathbb{F}_q^n$ 的 $k$ 维子空间，其一组**基 Basis** 为 $\{\mathbf{v}_1, \dots, \mathbf{v}_k\}$（线性无关且张成 $V$）。虽然同一子空间通常可以选取多组不同的基，但**所有基包含的向量个数严格相等**，这个不变量称为 $V$ 的**维数 Dimension**，记作 $\dim V = k$。

由于 $V$ 中每个向量 $\mathbf{v}$ 都可以**唯一**表示为基向量的线性组合：

$$
\mathbf{v} = a_1 \mathbf{v}_1 + a_2 \mathbf{v}_2 + \cdots + a_k \mathbf{v}_k, \qquad a_1, \dots, a_k \in \mathbb{F}_q,
$$

而每个系数 $a_i$ 在 $\mathbb{F}_q$ 中恰好有 $q$ 种独立取值，因此有限域子空间的**元素个数（大小）**与**维数**满足精确的指数–对数关系：

$$
\boxed{
\lvert V \rvert = q^{\dim V}, \qquad \dim V = \log_q \lvert V \rvert.
}
$$

:::: definition 线性张成 Linear Span
设 $S = \{\mathbf{v}_1, \dots, \mathbf{v}_k\} \subseteq V$ 为非空子集，$S$ 的**线性张成 Linear Span** 定义为其所有线性组合构成的集合：

$$
\langle S \rangle \triangleq \{\lambda_1 \mathbf{v}_1 + \cdots + \lambda_k \mathbf{v}_k : \lambda_i \in \mathbb{F}_q\}.
$$

若 $S = \varnothing$，约定 $\langle \varnothing \rangle = \{\mathbf{0}\}$。$\langle S \rangle$ 必为 $V$ 的包含 $S$ 的最小子空间；若 $S$ 本身已是子空间，则 $\langle S \rangle = S$。
::::

:::: stem L4-1-E2
1. 已知二元线性码 $C_1 = \{000, 110, 011, 101\}$ 与三元线性码 $C_2 = \{000, 120, 210\}$，分别求 $\dim C_1$ 与 $\dim C_2$；
2. 设 $q = 2$，$S = \{0001, 1000, 1001\} \subseteq \mathbb{F}_2^4$，求 $\langle S \rangle$ 及其维数。
::::

:::: solution
1. 直接套用 $\dim C = \log_q \lvert C \rvert$：
   - $\lvert C_1 \rvert = 4,\; q = 2 \implies \dim C_1 = \log_2 4 = 2$；
   - $\lvert C_2 \rvert = 3,\; q = 3 \implies \dim C_2 = \log_3 3 = 1$。
2. 在 $\mathbb{F}_2^4$ 中注意到 $1001 = 1000 + 0001$，故 $S$ 的极大线性无关子集为 $\{1000, 0001\}$，全部线性组合构成

$$
\langle S \rangle = \{0000,\; 0001,\; 1000,\; 1001\}, \qquad \dim \langle S \rangle = \log_2 4 = 2.
$$
::::

---

### 4-1-3 内积、正交性与正交补 Inner Product, Orthogonality and Orthogonal Complement

为了把线性码的校验方程用矩阵统一表示，我们在 $\mathbb{F}_q^n$ 上引入与实欧氏空间形式相同的标准内积。

:::: definition 欧氏内积、正交与正交补 Inner Product and Orthogonal Complement
1. 对任意 $\mathbf{v} = (v_1, \dots, v_n)$、$\mathbf{w} = (w_1, \dots, w_n) \in \mathbb{F}_q^n$，定义**标准内积（点积）Euclidean Inner Product** 为

$$
\mathbf{v} \cdot \mathbf{w} \triangleq v_1 w_1 + v_2 w_2 + \cdots + v_n w_n \in \mathbb{F}_q.
$$

2. 若 $\mathbf{v} \cdot \mathbf{w} = 0$（在 $\mathbb{F}_q$ 中为零），则称 $\mathbf{v}$ 与 $\mathbf{w}$ **正交 Orthogonal**。
3. 设 $V$ 是 $\mathbb{F}_q^n$ 的子空间（或子集），定义其**正交补 Orthogonal Complement** 为

$$
\boxed{
V^\perp \triangleq \{\mathbf{v} \in \mathbb{F}_q^n : \mathbf{v} \cdot \mathbf{s} = 0,\; \forall\, \mathbf{s} \in V\}.
}
$$

特别地，若 $V = \varnothing$，则 $V^\perp = \mathbb{F}_q^n$。
::::

例如在 $\mathbb{F}_2^4$ 中，取 $\mathbf{u} = 1111$、$\mathbf{v} = 1110$、$\mathbf{w} = 1001$，算得 $\mathbf{u} \cdot \mathbf{v} = 3 \equiv 1$、$\mathbf{u} \cdot \mathbf{w} = 2 \equiv 0$、$\mathbf{v} \cdot \mathbf{w} = 1$，故 $\mathbf{u}$ 与 $\mathbf{w}$ 正交。

:::: tip
**有限域内积与实空间 $\mathbb{R}^n$ 的两项本质区别**：
1. **非零向量可以与自身正交**：在 $\mathbb{R}^n$ 中 $\mathbf{v} \cdot \mathbf{v} = 0 \implies \mathbf{v} = \mathbf{0}$，但在有限域 $\mathbb{F}_q^n$ 中不再成立。例如在 $\mathbb{F}_2^5$ 中，非零向量 $\mathbf{v} = (1, 1, 1, 1, 0)$ 满足 $\mathbf{v} \cdot \mathbf{v} = 1 + 1 + 1 + 1 + 0 = 4 \equiv 0 \pmod{2}$；
2. **$V$ 与 $V^\perp$ 的交集不一定仅含零向量**：在 $\mathbb{R}^n$ 中恒有 $V \cap V^\perp = \{\mathbf{0}\}$，但在 $\mathbb{F}_q^n$ 中可能出现 $V \cap V^\perp \neq \{\mathbf{0}\}$ 乃至 $V = V^\perp$。例如 $\mathbb{F}_2^4$ 中的子空间 $V = \{0000, 1100, 0011, 1111\}$ 即满足 $V = V^\perp$。
::::

---

### 4-1-4 正交补维数定理 Dimension Theorem for Orthogonal Complements

尽管 $V \cap V^\perp$ 可能非零（因而 $\mathbb{F}_q^n$ 不一定是 $V$ 与 $V^\perp$ 的直和），但两者维数之和依然严格等于空间总维数 $n$。

:::: definition 定理 4.1.2（正交补维数定理） Dimension Formula for Orthogonal Complements
设 $V$ 是 $\mathbb{F}_q^n$ 的任意子空间，则 $V^\perp$ 也是 $\mathbb{F}_q^n$ 的子空间，且满足

$$
\boxed{
\dim(V) + \dim(V^\perp) = n.
}
$$
::::

**证明**：若 $V = \{\mathbf{0}\}$，则 $V^\perp = \mathbb{F}_q^n$，$\dim V + \dim V^\perp = 0 + n = n$ 显然成立。若 $\dim V = k \ge 1$，取 $V$ 的一组基 $\{\mathbf{v}_1, \dots, \mathbf{v}_k\}$ 并按行排成 $k \times n$ 矩阵 $\mathbf{A}$。因每个 $\mathbf{s} \in V$ 都是基向量的线性组合，由内积双线性可知：

$$
\mathbf{x} \in V^\perp \iff \mathbf{v}_1 \cdot \mathbf{x} = \cdots = \mathbf{v}_k \cdot \mathbf{x} = 0 \iff \mathbf{A}\mathbf{x}^T = \mathbf{0}.
$$

$\mathbf{A}$ 的 $k$ 个行向量线性无关（$\mathrm{rank}(\mathbf{A}) = k$），因此齐次线性方程组 $\mathbf{A}\mathbf{x}^T = \mathbf{0}$ 的解空间 $V^\perp$ 是 $\mathbb{F}_q^n$ 的子空间，由线性代数秩–零度定理其维数恰为 $n - k$，故 $\dim(V) + \dim(V^\perp) = k + (n - k) = n$。

:::: stem L4-1-E3
在 $\mathbb{F}_2^4$ 中，设子空间 $V = \{0000,\; 0100,\; 0001,\; 0101\}$，求其正交补 $V^\perp$ 并验证维数定理。
::::

:::: solution
求 $V^\perp$ 无需与 $V$ 中全部元素作内积，只需取 $V$ 的一组基 $\{0100,\; 0101\}$（或 $\{0100, 0001\}$）列方程即可。设 $\mathbf{v} = (v_1, v_2, v_3, v_4) \in V^\perp$：

$$
\begin{cases}
\mathbf{v} \cdot (0, 1, 0, 0) = v_2 = 0, \\
\mathbf{v} \cdot (0, 1, 0, 1) = v_2 + v_4 = 0,
\end{cases}
\implies v_2 = 0,\; v_4 = 0,
$$

而 $v_1, v_3 \in \mathbb{F}_2$ 可自由取值，因此

$$
V^\perp = \{0000,\; 0010,\; 1000,\; 1010\}.
$$

验证维数：$\dim V = \log_2 4 = 2$，$\dim V^\perp = \log_2 4 = 2$，满足 $\dim V + \dim V^\perp = 2 + 2 = 4 = n$。
::::

:::: stem L4-1-E4
设 $n > 1$，判断以下两个码是否为线性码；若是，求出其大小与维数：
1. 二元码 $C_a = \left\{(a_1, \dots, a_n) \in \mathbb{F}_2^n : \sum_{i=1}^n a_i^i = 0\right\}$；
2. 三元码 $C_b = \left\{(a_1, \dots, a_n) \in \mathbb{F}_3^n : \sum_{i=1}^n a_i^i = 0\right\}$。
::::

:::: solution
1. **$C_a$ 是二元线性码**。在 $\mathbb{F}_2 = \{0, 1\}$ 中，对任意正整数 $i \ge 1$ 恒有 $0^i = 0$、$1^i = 1$，即 $a_i^i = a_i$。因此定义方程退化为齐次线性方程

$$
\sum_{i=1}^{n} a_i = 0,
$$

其解空间 $C_a$ 恰为全一向量 $(1, 1, \dots, 1)$ 的正交补（即长度为 $n$ 的偶校验码），是 $\mathbb{F}_2^n$ 的线性子空间，维数为 $\dim C_a = n - 1$，大小为 $\lvert C_a \rvert = 2^{n - 1}$。

2. **$C_b$ 不是三元线性码**。当 $n \ge 2$ 时，检验向量 $\mathbf{u} = (2, 1, 0, \dots, 0) \in \mathbb{F}_3^n$：

$$
2^1 + 1^2 + 0 = 3 \equiv 0 \pmod{3} \implies \mathbf{u} \in C_b.
$$

将其乘以标量 $2 \in \mathbb{F}_3$ 得 $2\mathbf{u} = (1, 2, 0, \dots, 0)$，代入约束方程：

$$
1^1 + 2^2 + 0 = 1 + 4 = 5 \equiv 2 \not\equiv 0 \pmod{3} \implies 2\mathbf{u} \notin C_b.
$$

不满足标量乘法封闭性，故 $C_b$ 不是线性码。
::::

## 4-2 线性码与对偶码 Linear Codes and Dual Codes

### 4-2-1 线性码的定义与参数记号 Definition and [n, k, d] Notation

:::: definition 线性码 Linear Code
有限域 $\mathbb{F}_q$ 上长度为 $n$ 的**线性码 Linear Code** $C$ 就是向量空间 $\mathbb{F}_q^n$ 的一个**线性子空间**。
::::

为区分一般（可能非线性）分组码与线性码，编码理论采用严格区分的括号记号：
- 一般分组码：圆括号 **$(n, M)$-码** 或 **$(n, M, d)$-码**（中间参数是码字总数 $M$）；
- 线性分组码：方括号 **$[n, k]$-码** 或 **$[n, k, d]$-码**（中间参数是维数 $k = \dim C$，等价于 $(n, q^k, d)$-线性码，其码率为 $R(C) = k/n$）。

常见线性码示例：
1. **$q$ 元重复码 Repetition Code**：$C = \{(\lambda, \lambda, \dots, \lambda) : \lambda \in \mathbb{F}_q\}$，参数 $[n, 1, n]$；
2. 二元 $[3, 2, 1]$-码 $C = \{000, 001, 010, 011\}$；
3. 三元 $[4, 2, 1]$-码 $C = \{0000, 1100, 2200, 0001, 0002, 1101, 1102, 2201, 2202\} = \langle 1100, 0001 \rangle$；
4. 全空间码 $C = \mathbb{F}_2^3$，参数 $[3, 3, 1]$。

---

### 4-2-2 对偶码、自正交码与自对偶码 Dual, Self-Orthogonal and Self-Dual Codes

:::: definition 对偶码、自正交码与自对偶码 Dual, Self-Orthogonal and Self-Dual Codes
设 $C \subseteq \mathbb{F}_q^n$ 为线性码：
1. $C$ 的正交补 $C^\perp$ 称为 $C$ 的**对偶码 Dual Code**；
2. 若 $C \subseteq C^\perp$（即 $C$ 中任意两码字彼此正交），则称 $C$ 为**自正交码 Self-Orthogonal Code**；
3. 若 $C = C^\perp$，则称 $C$ 为**自对偶码 Self-Dual Code**。
::::

综合定理 4.1.2 与子空间计数公式，得到线性码对偶性的三条基本定理（**定理 4.2.4**）：
1. $\lvert C \rvert = q^{\dim(C)}$，即 $\dim(C) = \log_q \lvert C \rvert$；
2. $C^\perp$ 仍是 $\mathbb{F}_q^n$ 上的线性码，且 $\dim(C) + \dim(C^\perp) = n$；
3. **二次对偶还原律**：

$$
\boxed{
(C^\perp)^\perp = C.
}
$$

*证明 (3)*：对任意 $\mathbf{c} \in C$ 和任意 $\mathbf{x} \in C^\perp$，由对偶定义必有 $\mathbf{c} \cdot \mathbf{x} = 0$，因此 $C \subseteq (C^\perp)^\perp$。又由 (2) 对 $C$ 与 $C^\perp$ 两次应用得 $\dim((C^\perp)^\perp) = n - \dim(C^\perp) = \dim(C)$。有限维子空间包含关系加上等维数即得 $(C^\perp)^\perp = C$。

由此立即推出自正交与自对偶码的维数约束（**命题 4.2.8**）：
- 若 $C$ 是自正交码（$C \subseteq C^\perp$），则 $\dim C \le \dim C^\perp = n - \dim C \implies \dim C \le n/2$；
- 若 $C$ 是自对偶码（$C = C^\perp$），则 $\dim C = n/2$，特别地，**自对偶码的码长 $n$ 必为偶数**。

:::: stem L4-1-E5
分别求以下两个线性码的维数、对偶码 $C^\perp$ 与 $\dim(C^\perp)$，并判断是否为自对偶码：
1. 二元码 $C = \{0000,\; 1010,\; 0101,\; 1111\} \subseteq \mathbb{F}_2^4$；
2. 三元码 $C = \{000,\; 001,\; 002,\; 010,\; 020,\; 011,\; 012,\; 021,\; 022\} \subseteq \mathbb{F}_3^3$。
::::

:::: solution
1. $\dim(C) = \log_2 4 = 2$。取基 $\{1010, 0101\}$，设 $\mathbf{v} = (v_1, v_2, v_3, v_4) \in C^\perp$，得 $v_1 + v_3 = 0$ 且 $v_2 + v_4 = 0$，即 $v_1 = v_3,\; v_2 = v_4$。故

$$
C^\perp = \{0000,\; 1010,\; 0101,\; 1111\} = C, \qquad \dim(C^\perp) = 2.
$$

该码满足 $C = C^\perp$，是典型的 $[4, 2, 2]$ **自对偶码**。

2. $\dim(C) = \log_3 9 = 2$，基为 $\{010, 001\}$。设 $\mathbf{v} = (v_1, v_2, v_3) \in C^\perp$，由 $\mathbf{v} \cdot 010 = v_2 = 0$ 与 $\mathbf{v} \cdot 001 = v_3 = 0$，得

$$
C^\perp = \{000,\; 100,\; 200\}, \qquad \dim(C^\perp) = 1.
$$

满足 $\dim(C) + \dim(C^\perp) = 2 + 1 = 3$，且不是自对偶码。
::::

---

### 4-2-3 线性码集合运算判别 Set Operations on Linear Codes

:::: stem L4-1-E6
判断下列三个命题的正误，并给出严格证明或反例：
1. 存在一个元素个数为 $36$ 的 $\mathbb{F}_2$ 上向量空间；
2. 若 $C$ 与 $D$ 是 $\mathbb{F}_q$ 上同码长的线性码，则交集 $C \cap D$ 也是线性码；
3. 若 $C$ 与 $D$ 是 $\mathbb{F}_q$ 上同码长的线性码，则并集 $C \cup D$ 也是线性码。
::::

:::: solution
1. **错误**。$\mathbb{F}_2$ 上任意有限维向量空间的元素个数必为 $2^k$（$k \in \mathbb{Z}_{\ge 0}$），而 $36$ 不是 $2$ 的幂次。
2. **正确**。首先 $\mathbf{0} \in C$ 且 $\mathbf{0} \in D$，故 $C \cap D$ 非空。任取 $\mathbf{u}, \mathbf{v} \in C \cap D$ 与 $a, b \in \mathbb{F}_q$，因 $C, D$ 均为子空间，有 $a\mathbf{u} + b\mathbf{v} \in C$ 且 $a\mathbf{u} + b\mathbf{v} \in D$，从而 $a\mathbf{u} + b\mathbf{v} \in C \cap D$。故 $C \cap D$ 必为线性码。
3. **一般错误**。取 $\mathbb{F}_2^3$ 中的两个线性码 $C = \{000, 100\}$ 与 $D = \{000, 010\}$，其并集为 $C \cup D = \{000, 100, 010\}$。其中 $100, 010 \in C \cup D$，但 $100 + 010 = 110 \notin C \cup D$（且元素个数为 $3$ 不是 $2$ 的幂），故并集一般不是线性码（仅当 $C \subseteq D$ 或 $D \subseteq C$ 时才成立）。
::::

## 4-3 汉明重量与最小距离 Hamming Weight and Minimum Distance

### 4-3-1 汉明重量及其基本不等式 Hamming Weight and Basic Identities

在线性码中，求最小距离不必再枚举全部 $\binom{M}{2}$ 对码字，这一巨大简化归功于**汉明重量**与**汉明距离**之间的平移不变关系。

:::: definition 汉明重量 Hamming Weight
设 $\mathbf{x} = (x_1, \dots, x_n) \in \mathbb{F}_q^n$。$\mathbf{x}$ 的**汉明重量 Hamming Weight** $\mathrm{wt}(\mathbf{x})$ 定义为 $\mathbf{x}$ 中非零坐标的个数，即 $\mathbf{x}$ 到零向量 $\mathbf{0}$ 的汉明距离：

$$
\mathrm{wt}(\mathbf{x}) \triangleq d(\mathbf{x}, \mathbf{0}) = \sum_{i=1}^{n} \mathrm{wt}(x_i),
\qquad
\mathrm{wt}(x_i) =
\begin{cases}
1, & x_i \neq 0, \\
0, & x_i = 0.
\end{cases}
$$
::::

注意**汉明距离**是定义在**两个字**之间的二元函数，而**汉明重量**是定义在**单个字**上的一元函数。借助有限域的减法，两者建立如下关键联系：

1. **引理 4.3.3（距离–重量转化）**：对任意 $\mathbf{x}, \mathbf{y} \in \mathbb{F}_q^n$，

$$
\boxed{
d(\mathbf{x}, \mathbf{y}) = \mathrm{wt}(\mathbf{x} - \mathbf{y}).
}
$$

*证明*：第 $i$ 个坐标满足 $x_i \neq y_i \iff x_i - y_i \neq 0$，因此两字相异的坐标数恰好等于差向量 $\mathbf{x} - \mathbf{y}$ 的非零坐标数。

2. **推论 4.3.4（二元特例）**：在 $\mathbb{F}_2^n$ 中，由于 $-1 = 1$（加法即减法），对任意 $\mathbf{x}, \mathbf{y} \in \mathbb{F}_2^n$ 有

$$
d(\mathbf{x}, \mathbf{y}) = \mathrm{wt}(\mathbf{x} + \mathbf{y}).
$$

3. **引理 4.3.5（二元和的精确重量公式）**：对任意 $\mathbf{x}, \mathbf{y} \in \mathbb{F}_2^n$，定义逐位乘积（逻辑与）$\mathbf{x} \star \mathbf{y} \triangleq (x_1 y_1, \dots, x_n y_n)$，则恒有

$$
\boxed{
\mathrm{wt}(\mathbf{x} + \mathbf{y}) = \mathrm{wt}(\mathbf{x}) + \mathrm{wt}(\mathbf{y}) - 2\,\mathrm{wt}(\mathbf{x} \star \mathbf{y}).
}
$$

*证明*：按单个坐标 $(x_i, y_i) \in \mathbb{F}_2^2$ 枚举全部四种组合：
- $(0, 0)$：$0 = 0 + 0 - 0$；
- $(1, 0)$ 或 $(0, 1)$：$1 = 1 + 0 - 0$；
- $(1, 1)$：$x_i + y_i = 0$，左边为 $0$，右边为 $1 + 1 - 2\times 1 = 0$。

逐位恒等式对所有坐标求和即得结论；由 $\mathrm{wt}(\mathbf{x} \star \mathbf{y}) \ge 0$ 立得 $\mathrm{wt}(\mathbf{x} + \mathbf{y}) \le \mathrm{wt}(\mathbf{x}) + \mathrm{wt}(\mathbf{y})$。

4. **引理 4.3.6（一般有限域重量三角不等式）**：对任意素数（或素数幂）$q$ 及 $\mathbf{x}, \mathbf{y} \in \mathbb{F}_q^n$，

$$
\mathrm{wt}(\mathbf{x}) + \mathrm{wt}(\mathbf{y}) \ge \mathrm{wt}(\mathbf{x} + \mathbf{y}) \ge \mathrm{wt}(\mathbf{x}) - \mathrm{wt}(\mathbf{y}).
$$

（直接由距离三角不等式 $d(\mathbf{x}, -\mathbf{y}) \le d(\mathbf{x}, \mathbf{0}) + d(\mathbf{0}, -\mathbf{y})$ 与 $\mathrm{wt}(\mathbf{x}) = \mathrm{wt}((\mathbf{x}+\mathbf{y}) - \mathbf{y}) \le \mathrm{wt}(\mathbf{x}+\mathbf{y}) + \mathrm{wt}(\mathbf{y})$ 得出。）

---

### 4-3-2 线性码的最小距离等于最小非零重量 Minimum Distance Equals Minimum Weight

对任意（不一定线性的）码 $C$，定义其**最小汉明重量 Minimum Weight** $\mathrm{wt}(C)$ 为所有**非零**码字重量的最小值。对于线性码，该指标与最小距离完全一致。

:::: definition 定理 4.3.8（线性码最小距离定理） Minimum Distance of a Linear Code
设 $C$ 是 $\mathbb{F}_q$ 上的线性码（含非零码字），则 $C$ 的最小距离等于其最小非零汉明重量：

$$
\boxed{
d(C) = \mathrm{wt}(C) = \min\{\mathrm{wt}(\mathbf{c}) : \mathbf{c} \in C,\; \mathbf{c} \neq \mathbf{0}\}.
}
$$
::::

**证明**（双向不等式夹逼）：
- **证明 $d(C) \le \mathrm{wt}(C)$**：设 $\mathbf{c}^* \in C \setminus \{\mathbf{0}\}$ 达到最小非零重量，即 $\mathrm{wt}(\mathbf{c}^*) = \mathrm{wt}(C)$。因 $C$ 为线性码，必有 $\mathbf{0} \in C$ 且 $\mathbf{c}^* \neq \mathbf{0}$，故

$$
d(C) \le d(\mathbf{c}^*, \mathbf{0}) = \mathrm{wt}(\mathbf{c}^*) = \mathrm{wt}(C).
$$

- **证明 $d(C) \ge \mathrm{wt}(C)$**：取达到最小距离的一对不同码字 $\mathbf{x}, \mathbf{y} \in C$（$\mathbf{x} \neq \mathbf{y}$），使得 $d(\mathbf{x}, \mathbf{y}) = d(C)$。由 $C$ 对线性运算封闭，差向量 $\mathbf{z} = \mathbf{x} - \mathbf{y}$ 仍是 $C$ 中的**非零**码字，故

$$
d(C) = d(\mathbf{x}, \mathbf{y}) = \mathrm{wt}(\mathbf{x} - \mathbf{y}) = \mathrm{wt}(\mathbf{z}) \ge \mathrm{wt}(C).
$$

合并两式即得 $d(C) = \mathrm{wt}(C)$。

例如对二元线性码 $C = \{0000, 1000, 0100, 1100\}$，非零码字重量分别为 $1, 1, 2$，无需两两比较即可直接得出 $d(C) = \min\{1, 1, 2\} = 1$。

---

### 4-3-3 线性码的三大工程优势 Advantages of Linear Codes

综合前述性质，**线性码相较于一般非线性码拥有三项核心优势**（Remark 4.3.10）：
1. **紧凑表示**：无需列出全部 $q^k$ 个码字，只需存储 $k$ 个基向量（即生成矩阵）即可完整刻画整个码；
2. **距离计算简化**：求最小距离的复杂度从检查 $\binom{q^k}{2}$ 对码字降至检查 $q^k - 1$ 个非零码字的重量（后续还可通过校验矩阵列的线性相关性进一步判定）；
3. **高效编译码**：编码退化为矩阵乘法，译码可借助陪集与伴随式查表大幅提速（详见 4-3 讲）。

:::: stem L4-1-E7
判断下列三个命题的正误，并给出理由或反例：
1. 若 $C = \langle S \rangle$ 且 $S = \{\mathbf{v}_1, \mathbf{v}_2, \mathbf{v}_3\} \subseteq \mathbb{F}_q^n$，则 $\dim(C) = 3$；
2. 若 $C = \langle S \rangle$ 且 $S = \{\mathbf{v}_1, \mathbf{v}_2, \mathbf{v}_3\} \subseteq \mathbb{F}_q^n$，则 $d(C) = \min\{\mathrm{wt}(\mathbf{v}_1), \mathrm{wt}(\mathbf{v}_2), \mathrm{wt}(\mathbf{v}_3)\}$；
3. 若 $C, D$ 是 $\mathbb{F}_q^n$ 上的线性码且 $C \subseteq D$，则 $D^\perp \subseteq C^\perp$。
::::

:::: solution
1. **错误**。生成集 $S$ 中的向量未必线性无关（例如可能含零向量或彼此线性相关）。反例：$q = 2$，$S = \{000, 111, 010\}$，其张成空间维数为 $\dim \langle S \rangle = 2 \neq 3$。
2. **错误**。一方面 $S$ 中可能包含零向量（如上述反例 $S = \{000, 111, 010\}$，最小生成元重量为 $0$，而 $d(C) = 1 > 0$）；另一方面，即便生成元均非零且线性无关，**生成元的线性组合仍可能产生重量更小的非零码字**（例如 $q = 2$，$S = \{1110, 1101\}$，两生成元重量均为 $3$，但其和 $0011 \in \langle S \rangle$ 的重量为 $2 < 3$）。
3. **正确**。任取 $\mathbf{v} \in D^\perp$，则 $\mathbf{v}$ 与 $D$ 中一切向量正交；因为 $C \subseteq D$，故 $\mathbf{v}$ 必然与 $C$ 中一切向量正交，从而 $\mathbf{v} \in C^\perp$。因此 $D^\perp \subseteq C^\perp$（对偶运算具有反序性）。
::::

## 4-4 线性码的基与初等行变换 Bases for Linear Codes and Row Reduction

### 4-4-1 初等行变换、REF 与 RREF Elementary Row Operations, REF and RREF

给定一个有限生成集 $S \subseteq \mathbb{F}_q^n$，如何系统地去除冗余生成元、找出线性码 $C = \langle S \rangle$ 的一组基？标准工具是有限域上的矩阵初等行变换。

:::: definition 初等行变换与行等价 Elementary Row Operations and Row Equivalence
对 $\mathbb{F}_q$ 上的矩阵 $\mathbf{A}$，**初等行变换 Elementary Row Operations** 包含以下三种操作：
1. 交换矩阵的两行（$R_i \leftrightarrow R_j$）；
2. 用 $\mathbb{F}_q$ 中的**非零**标量 $\lambda$ 乘以某一行（$R_i \leftarrow \lambda R_i$）；
3. 将某一行的标量倍加到另一行上（$R_i \leftarrow R_i + \lambda R_j,\; i \neq j$）。

若矩阵 $\mathbf{B}$ 可由 $\mathbf{A}$ 经有限次初等行变换得到，则称 $\mathbf{A}$ 与 $\mathbf{B}$ **行等价 Row Equivalent**。行等价矩阵具有完全相同的行空间。
::::

由线性代数基本事实，有限域 $\mathbb{F}_q$ 上任意矩阵 $\mathbf{M}$ 都可以通过有限次初等行变换化为：
- **行阶梯形 Row Echelon Form, REF**：全零行在底部，每一非零行的首个非零元（主元）严格位于上一行主元的右侧（同一矩阵的 REF **不唯一**）；
- **行最简形（简化行阶梯形）Reduced Row Echelon Form, RREF**：在 REF 基础上，要求每个主元均为 $1$，且**主元所在列的其余所有元素均为 $0$**（给定矩阵的 RREF **唯一**）。

---

### 4-4-2 求线性码基的算法与三元域实例 Basis-Finding Algorithm and Ternary Example

**求线性码 $C = \langle S \rangle$ 一组基的标准算法**：
1. 将非空生成集 $S \subseteq \mathbb{F}_q^n$ 中的字按行排列，构成矩阵 $\mathbf{A}$；
2. 对 $\mathbf{A}$ 在有限域 $\mathbb{F}_q$ 上施行初等行变换，化为行阶梯形（REF 或 RREF）；
3. 取出化简后矩阵的**所有非零行**，它们即构成线性码 $C = \langle S \rangle$ 的一组基（非零行数即为 $\dim C$）。

:::: stem L4-1-E8
设 $q = 3$，求由集合 $S = \{12101,\; 20110,\; 01122,\; 11010\} \subseteq \mathbb{F}_3^5$ 生成的三元线性码 $C = \langle S \rangle$ 的一组基及维数。
::::

:::: solution
在 $\mathbb{F}_3$（模 $3$ 算术，注意 $-1 = 2,\; -2 = 1$）中把 $S$ 写成矩阵 $\mathbf{A}$ 并进行高斯消元：

1. **消去第 $1$ 列下方元素**（$R_2 \leftarrow R_2 - 2R_1 = R_2 + R_1$，$R_4 \leftarrow R_4 - R_1 = R_4 + 2R_1$）：

$$
\mathbf{A} =
\begin{bmatrix}
1 & 2 & 1 & 0 & 1 \\
2 & 0 & 1 & 1 & 0 \\
0 & 1 & 1 & 2 & 2 \\
1 & 1 & 0 & 1 & 0
\end{bmatrix}
\xrightarrow[\;R_4 \leftarrow R_4 + 2R_1\;]{R_2 \leftarrow R_2 + R_1}
\begin{bmatrix}
1 & 2 & 1 & 0 & 1 \\
0 & 2 & 2 & 1 & 1 \\
0 & 1 & 1 & 2 & 2 \\
0 & 2 & 2 & 1 & 2
\end{bmatrix}.
$$

2. **交换第 $2, 3$ 行使主元为 $1$，再消去第 $2$ 列下方元素**：
   先交换 $R_2 \leftrightarrow R_3$，随后作 $R_3 \leftarrow R_3 + R_2$（因为 $2 + 1 \equiv 0 \pmod{3}$）与 $R_4 \leftarrow R_4 + R_2$：

$$
\xrightarrow{R_2 \leftrightarrow R_3}
\begin{bmatrix}
1 & 2 & 1 & 0 & 1 \\
0 & 1 & 1 & 2 & 2 \\
0 & 2 & 2 & 1 & 1 \\
0 & 2 & 2 & 1 & 2
\end{bmatrix}
\xrightarrow[\;R_4 \leftarrow R_4 + R_2\;]{R_3 \leftarrow R_3 + R_2}
\begin{bmatrix}
1 & 2 & 1 & 0 & 1 \\
0 & 1 & 1 & 2 & 2 \\
0 & 0 & 0 & 0 & 0 \\
0 & 0 & 0 & 0 & 1
\end{bmatrix}
\xrightarrow{R_3 \leftrightarrow R_4}
\begin{bmatrix}
1 & 2 & 1 & 0 & 1 \\
0 & 1 & 1 & 2 & 2 \\
0 & 0 & 0 & 0 & 1 \\
0 & 0 & 0 & 0 & 0
\end{bmatrix}.
$$

所得矩阵已为行阶梯形（REF），共有 $3$ 个非零行。因此 $C$ 的一组基为

$$
\{12101,\; 01122,\; 00001\},
$$

维数为 $\dim(C) = 3$，码字总数为 $3^3 = 27$。
::::

---

### 4-4-3 线性码之和的对偶恒等式 Dual of the Sum of Linear Codes

:::: stem L4-1-E9
设 $C$ 与 $D$ 是 $\mathbb{F}_q$ 上同码长的两个线性码，定义它们的和码为

$$
C + D \triangleq \{\mathbf{c} + \mathbf{d} : \mathbf{c} \in C,\; \mathbf{d} \in D\}.
$$

证明：$C + D$ 是 $\mathbb{F}_q$ 上的线性码，且满足对偶恒等式

$$
\boxed{
(C + D)^\perp = C^\perp \cap D^\perp.
}
$$
::::

:::: solution
**第一步：证明 $C + D$ 是线性码**。
因 $\mathbf{0} \in C$ 且 $\mathbf{0} \in D$，有 $\mathbf{0} = \mathbf{0} + \mathbf{0} \in C + D$，故 $C + D$ 非空。任取 $\mathbf{u} = \mathbf{c}_1 + \mathbf{d}_1,\; \mathbf{v} = \mathbf{c}_2 + \mathbf{d}_2 \in C + D$ 及 $a, b \in \mathbb{F}_q$，则

$$
a\mathbf{u} + b\mathbf{v} = (a\mathbf{c}_1 + b\mathbf{c}_2) + (a\mathbf{d}_1 + b\mathbf{d}_2) \in C + D,
$$

故 $C + D$ 是 $\mathbb{F}_q^n$ 的线性子空间，即线性码。

**第二步：证明 $(C + D)^\perp = C^\perp \cap D^\perp$**（双向包含）：
1. **证明 $(C + D)^\perp \subseteq C^\perp \cap D^\perp$**：由于 $\mathbf{0} \in D$，每个 $\mathbf{c} = \mathbf{c} + \mathbf{0} \in C + D$，即 $C \subseteq C + D$；同理 $D \subseteq C + D$。由对偶反序性（例 L4-1-E7(3)）立得

$$
(C + D)^\perp \subseteq C^\perp \quad \text{且} \quad (C + D)^\perp \subseteq D^\perp
\implies (C + D)^\perp \subseteq C^\perp \cap D^\perp.
$$

2. **证明 $C^\perp \cap D^\perp \subseteq (C + D)^\perp$**：任取 $\mathbf{v} \in C^\perp \cap D^\perp$，则对任意 $\mathbf{c} \in C$ 与 $\mathbf{d} \in D$ 均有 $\mathbf{v} \cdot \mathbf{c} = 0$ 且 $\mathbf{v} \cdot \mathbf{d} = 0$。于是

$$
\mathbf{v} \cdot (\mathbf{c} + \mathbf{d}) = \mathbf{v} \cdot \mathbf{c} + \mathbf{v} \cdot \mathbf{d} = 0 + 0 = 0,
$$

即 $\mathbf{v} \in (C + D)^\perp$。

合并双向包含即证 $(C + D)^\perp = C^\perp \cap D^\perp$。
::::

## 4-5 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 线性码与参数 | $C$ 是 $\mathbb{F}_q^n$ 的 $k$ 维子空间，记为 $[n, k, d]$-码 | $\lvert C \rvert = q^k$，$R(C) = k/n$；必含零码字 $\mathbf{0}$ |
| 子空间判据 | $\forall a, b \in \mathbb{F}_q,\; a\mathbf{u} + b\mathbf{v} \in C$ | $q = 2$ 时仅需验证加法封闭 $\mathbf{u} + \mathbf{v} \in C$ |
| 对偶码与维数定理 | $C^\perp = \{\mathbf{v} : \mathbf{v} \cdot \mathbf{c} = 0\}$，$\dim C + \dim C^\perp = n$ | $(C^\perp)^\perp = C$；有限域下 $C \cap C^\perp$ 可非零 |
| 自正交与自对偶码 | 自正交：$C \subseteq C^\perp \implies k \le n/2$；自对偶：$C = C^\perp \implies k = n/2$ | 自对偶码的码长 $n$ 必为偶数 |
| 汉明重量与最小距离 | $d(\mathbf{x}, \mathbf{y}) = \mathrm{wt}(\mathbf{x} - \mathbf{y})$；线性码满足 $d(C) = \mathrm{wt}(C)$ | 二元域：$\mathrm{wt}(\mathbf{x}+\mathbf{y}) = \mathrm{wt}(\mathbf{x}) + \mathrm{wt}(\mathbf{y}) - 2\mathrm{wt}(\mathbf{x}\star\mathbf{y})$ |
| 求基算法与集合运算 | 生成集排成矩阵化为 REF/RREF，非零行即为基 | $C \cap D$、$C + D$ 为线性码，$(C+D)^\perp = C^\perp \cap D^\perp$；$C \cup D$ 一般非齐次封闭 |
