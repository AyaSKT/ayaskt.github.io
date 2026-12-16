---
title: '6 Constructions of Codes'
description: '6-1 码的传播规则 Propagation Rules / 6-1-1 基础单码变换（定理 6.1） Elementary Transformations of a Linear Code / 在实际通信与理论研究中，我们常常需要从已知的少量“种子好码”出发，系统性地派生出任意…'
section: 'year4'
category: '纠错编码 CC'
order: 10
courseId: 'cc'
updatedAt: '2026-11-06T17:23:31+08:00'
math: true
---
## 章节目录

- [6-1 码的传播规则 Propagation Rules](#6-1-码的传播规则-propagation-rules)
  - [6-1-1 基础单码变换（定理 6.1） Elementary Transformations of a Linear Code](#6-1-1-基础单码变换定理-61-elementary-transformations-of-a-linear-code)
  - [6-1-2 直和构造 Direct Sum Construction](#6-1-2-直和构造-direct-sum-construction)
  - [6-1-3 Plotkin (u, u+v) 构造与推论 Plotkin (u, u+v) Construction](#6-1-3-plotkin-u-uv-构造与推论-plotkin-u-uv-construction)
- [6-2 一阶里德–穆勒码 First-Order Reed-Muller Codes](#6-2-一阶里德穆勒码-first-order-reed-muller-codes)
  - [6-2-1 递归定义与码字重量分布 Recursive Definition and Weight Structure](#6-2-1-递归定义与码字重量分布-recursive-definition-and-weight-structure)
  - [6-2-2 递归生成矩阵与对偶码性质 Recursive Generator Matrix and Dual Code](#6-2-2-递归生成矩阵与对偶码性质-recursive-generator-matrix-and-dual-code)
- [6-3 残余码与 Griesmer 界 Residual Codes and the Griesmer Bound](#6-3-残余码与-griesmer-界-residual-codes-and-the-griesmer-bound)
  - [6-3-1 支撑集与残余码参数引理 Support and Residual Code Lemma](#6-3-1-支撑集与残余码参数引理-support-and-residual-code-lemma)
  - [6-3-2 Griesmer 码长下界与归纳证明 Griesmer Bound and Inductive Proof](#6-3-2-griesmer-码长下界与归纳证明-griesmer-bound-and-inductive-proof)
- [6-4 补充练习：字母表嵌入 Alphabet Extension Exercise](#6-4-补充练习字母表嵌入-alphabet-extension-exercise)
- [6-5 本章小结 Summary](#6-5-本章小结-summary)

## 6-1 码的传播规则 Propagation Rules

### 6-1-1 基础单码变换（定理 6.1） Elementary Transformations of a Linear Code

在实际通信与理论研究中，我们常常需要从已知的少量“种子好码”出发，系统性地派生出任意目标码长、维数或最小距离的新码——这类由旧码构造新码的通用法则称为**传播规则 Propagation Rules**。

:::: definition 定理 6.1（单码六项基础传播规则） Six Basic Propagation Rules
设 $\mathbb{F}_q$ 上存在一个 $[n, k, d]$-线性码 $C$，则必然存在如下 $\mathbb{F}_q$ 上的线性码：
1. **加长 Lengthening**：对任意 $r \ge 1$，存在 $[n + r,\; k,\; d]$-线性码（在每个码字末尾补 $r$ 个 $0$）；
2. **子码 Subcodes**：对任意 $1 \le r \le k - 1$，存在 $[n,\; k - r,\; d]$-线性码（取 $C$ 的 $k - r$ 维子空间，注意可保留一个重量为 $d$ 的码字使最小距离恰为 $d$）；
3. **删余 Puncturing**：对任意 $1 \le r \le d - 1$，存在 $[n - r,\; k,\; d - r]$-线性码（删去某个最小重量码字支撑集中的 $r$ 个坐标）；
4. **降距**：对任意 $1 \le r \le d - 1$，存在 $[n,\; k,\; d - r]$-线性码（先删余 $r$ 位再加长补 $r$ 个 $0$）；
5. **缩短 Shortening**：对任意 $1 \le r \le k - 1$，存在 $[n - r,\; k - r,\; d]$-线性码（逐次固定某坐标为 $0$ 取子码并删去该零坐标；或先取维数不减的受限子码，若距离大于 $d$ 再适当降距）；
6. **扩展 Extension**：定义扩展码

$$
\overline{C} \triangleq \left\{\left(c_1, \dots, c_n,\; -\sum_{i=1}^{n} c_i\right) : (c_1, \dots, c_n) \in C\right\},
$$

则 $\overline{C}$ 是 $[n + 1,\; k,\; d']$-线性码，其中 $d' \in \{d, d + 1\}$；且当 $q = 2$ 且 $d$ 为奇数时，必有 $d' = d + 1$。
::::

> [!NOTE]
> 除 (6) 扩展构造在二元奇距离情形下能真正提升最小距离外，(1)–(5) 所生成的新码在参数效率上通常弱于原码，工程上较少直接用来构造新码，但在**理论存在性证明与参数表推演**中不可或缺（Remark 6.2）。合并 (1)、(2)、(4) 立得**推论 6.3**：若存在 $[n, k, d]$-线性码，则对任意 $r \ge 0$、$0 \le s \le k - 1$、$0 \le t \le d - 1$，必然存在 $[n + r,\; k - s,\; d - t]$-线性码。

例如，已知二元 $[7, 4, 3]$ 汉明码存在，由推论 6.3 立即推出：对任意 $n \ge 7$ 存在二元 $[n, 4, 3]$-线性码，对任意 $1 \le k \le 4$ 存在二元 $[7, k, 3]$-线性码（Example 6.4）。

---

### 6-1-2 直和构造 Direct Sum Construction

将两个线性码直接首尾拼接，可以得到长度和维数同步相加的新线性码。

:::: definition 定理 6.4（直和构造） Direct Sum Construction
设 $C_1, C_2$ 分别是 $\mathbb{F}_q$ 上的 $[n_1, k_1, d_1]$-码与 $[n_2, k_2, d_2]$-线性码。定义它们的**直和 Direct Sum** 为

$$
\boxed{
C_1 \oplus C_2 \triangleq \left\{(\mathbf{c}_1, \mathbf{c}_2) : \mathbf{c}_1 \in C_1,\; \mathbf{c}_2 \in C_2\right\}.
}
$$

则 $C_1 \oplus C_2$ 是 $\mathbb{F}_q$ 上的 **$[n_1 + n_2,\; k_1 + k_2,\; \min\{d_1, d_2\}]$-线性码**。
::::

**生成矩阵与参数验证**：若 $\mathbf{G}_1, \mathbf{G}_2$ 分别是 $C_1, C_2$ 的生成矩阵，则 $C_1 \oplus C_2$ 的生成矩阵为分块对角矩阵（注意两个零块尺寸不同，分别为 $k_1 \times n_2$ 与 $k_2 \times n_1$）：

$$
\mathbf{G}_{C_1 \oplus C_2} =
\begin{bmatrix}
\mathbf{G}_1 & \mathbf{O} \\
\mathbf{O} & \mathbf{G}_2
\end{bmatrix}.
$$

其行线性无关故维数为 $k_1 + k_2$；对任意非零码字 $(\mathbf{c}_1, \mathbf{c}_2)$，重量为 $\mathrm{wt}(\mathbf{c}_1) + \mathrm{wt}(\mathbf{c}_2)$，当其中一个分量为零、另一分量取最小重量码字时达到最小重量 $\min\{d_1, d_2\}$。

:::: stem L6-E1
已知二元 $[3, 2, 2]$-线性码 $C_1 = \{000, 110, 101, 011\}$ 与二元 $[4, 1, 4]$-线性码 $C_2 = \{0000, 1111\}$，写出直和码 $C_1 \oplus C_2$ 的全部码字及参数。
::::

:::: solution
将 $C_1$ 的 $4$ 个码字与 $C_2$ 的 $2$ 个码字两两拼接，得到 $4 \times 2 = 8$ 个码字：

$$
\begin{aligned}
C_1 \oplus C_2 = \{&0000000,\; 1100000,\; 1010000,\; 0110000, \\
&0001111,\; 1101111,\; 1011111,\; 0111111\}.
\end{aligned}
$$

其参数为 $[3 + 4,\; 2 + 1,\; \min\{2, 4\}] = [7, 3, 2]$。
::::

---

### 6-1-3 Plotkin (u, u+v) 构造与推论 Plotkin (u, u+v) Construction

直和构造的不足在于最小距离受限于两个分量码中较小者（$\min\{d_1, d_2\}$）。若将两个**等长**线性码 $C_1, C_2$ 以“前段置 $\mathbf{u}$、后段置 $\mathbf{u} + \mathbf{v}$”的方式耦合，则可在码长翻倍的同时将 $C_1$ 的最小距离扩大为原来的两倍。

:::: definition 定理 6.7（Plotkin $(\mathbf{u}, \mathbf{u}+\mathbf{v})$ 构造） Plotkin (u, u+v) Construction
设 $C_1, C_2$ 分别是 $\mathbb{F}_q$ 上**相同码长**的 $[n, k_1, d_1]$-码与 $[n, k_2, d_2]$-线性码。定义

$$
\boxed{
C \triangleq \left\{(\mathbf{u},\; \mathbf{u} + \mathbf{v}) : \mathbf{u} \in C_1,\; \mathbf{v} \in C_2\right\}.
}
$$

则 $C$ 是 $\mathbb{F}_q$ 上的 **$[2n,\; k_1 + k_2,\; \min\{2d_1, d_2\}]$-线性码**。其生成矩阵由 $\mathbf{G}_1, \mathbf{G}_2$ 给出：

$$
\mathbf{G} =
\begin{bmatrix}
\mathbf{G}_1 & \mathbf{G}_1 \\
\mathbf{O} & \mathbf{G}_2
\end{bmatrix}.
$$
::::

**参数证明**：
- **线性性与维数**：映射 $(\mathbf{u}, \mathbf{v}) \mapsto (\mathbf{u}, \mathbf{u} + \mathbf{v})$ 显然是线性单射（若 $\mathbf{u} = \mathbf{0}$ 且 $\mathbf{u} + \mathbf{v} = \mathbf{0}$，必有 $\mathbf{u} = \mathbf{v} = \mathbf{0}$），故 $\dim(C) = k_1 + k_2$；
- **最小距离**：任取非零码字 $(\mathbf{u}, \mathbf{u} + \mathbf{v}) \in C$，分两种情形讨论：
  1. 若 $\mathbf{v} = \mathbf{0}$，则必有 $\mathbf{u} \neq \mathbf{0}$，此时 $\mathrm{wt}(\mathbf{u}, \mathbf{u}) = 2\,\mathrm{wt}(\mathbf{u}) \ge 2d_1$（且当 $\mathrm{wt}(\mathbf{u}) = d_1$ 时取等号）；
  2. 若 $\mathbf{v} \neq \mathbf{0}$，由重量三角不等式 $\mathrm{wt}(\mathbf{u}) + \mathrm{wt}(\mathbf{u} + \mathbf{v}) \ge \mathrm{wt}((\mathbf{u} + \mathbf{v}) - \mathbf{u}) = \mathrm{wt}(\mathbf{v}) \ge d_2$（且当 $\mathbf{u} = \mathbf{0},\; \mathrm{wt}(\mathbf{v}) = d_2$ 时取等号）。

综合两种情形，必有 $d(C) = \min\{2d_1, d_2\}$。

:::: stem L6-E2
取二元 $[3, 2, 2]$-线性码 $C_1 = \{000, 110, 101, 011\}$ 与二元 $[3, 1, 3]$-重复码 $C_2 = \{000, 111\}$，用 $(\mathbf{u}, \mathbf{u} + \mathbf{v})$ 构造写出新码 $C$ 的全部码字与参数。
::::

:::: solution
当 $\mathbf{v} = 000$ 时得 $(\mathbf{u}, \mathbf{u})$；当 $\mathbf{v} = 111$ 时得 $(\mathbf{u}, \mathbf{u} + 111)$，列出全部 $4 \times 2 = 8$ 个码字：

| $\mathbf{u} \in C_1$ | $\mathbf{v} = 000 \implies (\mathbf{u}, \mathbf{u})$ | $\mathbf{v} = 111 \implies (\mathbf{u}, \mathbf{u} + 111)$ |
| :---: | :---: | :---: |
| $000$ | $000000$ | $000111$ |
| $110$ | $110110$ | $110001$ |
| $101$ | $101101$ | $101010$ |
| $011$ | $011011$ | $011100$ |

新码 $C$ 的参数为 $[2 \times 3,\; 2 + 1,\; \min\{2\times 2, 3\}] = [6, 3, 3]$，具备单错纠正能力。
::::

将上述例题中取 $C_2 = \{\mathbf{0}, \mathbf{1}\}$（长度为 $n$ 的二元 $[n, 1, n]$-重复码）的构造推广到任意二元 $[n, k, d]$-线性码 $A$，即得**推论 6.10**（该递推步用于构造一阶里德–穆勒码）：

$$
\boxed{
C = \{(\mathbf{c}, \mathbf{c}) : \mathbf{c} \in A\} \cup \{(\mathbf{c}, \mathbf{1} + \mathbf{c}) : \mathbf{c} \in A\}
\quad\text{是二元 } [2n,\; k + 1,\; \min\{n, 2d\}]\text{-线性码}.
}
$$

例如，取 $A = \mathbb{F}_2^2 = \{00, 01, 10, 11\}$（参数 $[2, 2, 1]$），由推论 6.10 立得二元 $[4, 3, 2]$-线性码：

$$
C = \{0000,\; 0101,\; 1010,\; 1111,\; 0011,\; 0110,\; 1001,\; 1100\}.
$$

## 6-2 一阶里德–穆勒码 First-Order Reed-Muller Codes

### 6-2-1 递归定义与码字重量分布 Recursive Definition and Weight Structure

**里德–穆勒码 Reed-Muller Codes** 是历史上最早投入深空工程应用的经典码族之一——1972 年 NASA 的**水手 9 号（Mariner 9）**火星探测器正是采用一阶里德–穆勒码（$R(1, 5)$，$[32, 6, 16]$，可纠 $7$ 位错误）将高清晰度火星黑白照片可靠传回地球。借助推论 6.10，一阶二元 Reed-Muller 码可以极其简洁地递归定义：

:::: definition 一阶二元 Reed-Muller 码 R(1, m)
对所有正整数 $m \ge 1$，**一阶二元 Reed-Muller 码** $R(1, m)$ 递归定义如下：
1. **初始基**：$R(1, 1) = \mathbb{F}_2^2 = \{00, 01, 10, 11\}$；
2. **递推关系**：对 $m \ge 1$，

$$
\boxed{
R(1, m + 1) \triangleq \{(\mathbf{u}, \mathbf{u}) : \mathbf{u} \in R(1, m)\} \cup \{(\mathbf{u}, \mathbf{u} + \mathbf{1}) : \mathbf{u} \in R(1, m)\}.
}
$$
::::

:::: definition 命题 6.14（R(1, m) 的参数与等重性质） Parameters and Weights of R(1, m)
对任意 $m \ge 1$，$R(1, m)$ 是二元 **$[2^m,\; m + 1,\; 2^{m - 1}]$-线性码**，并且**除全零码字 $\mathbf{0}$ 和全一码字 $\mathbf{1}$ 外，其余全部 $2^{m + 1} - 2$ 个码字的汉明重量均严格等于 $2^{m - 1}$**。
::::

**数学归纳法证明**：
- **基础步（$m = 1$）**：$R(1, 1) = \{00, 01, 10, 11\}$，参数为 $[2^1, 2, 2^0] = [2, 2, 1]$，除 $00, 11$ 外仅有 $01, 10$，重量均为 $1 = 2^0$，成立；
- **归纳步**：假设对 $m$ 成立（$R(1, m)$ 参数 $[2^m, m + 1, 2^{m - 1}]$，除 $\mathbf{0}, \mathbf{1}$ 外码字重量均为 $2^{m - 1}$）。应用推论 6.10，立即知 $R(1, m + 1)$ 的码长为 $2 \cdot 2^m = 2^{m + 1}$，维数为 $(m + 1) + 1 = m + 2$，最小距离为 $\min\{2^m, 2 \cdot 2^{m - 1}\} = 2^m$。再逐一核验 $R(1, m + 1)$ 中码字的重量：
  - 若取 $(\mathbf{u}, \mathbf{u})$：当 $\mathbf{u} = \mathbf{0}$ 得 $\mathbf{0}$，当 $\mathbf{u} = \mathbf{1}$ 得 $\mathbf{1}$；当 $\mathrm{wt}(\mathbf{u}) = 2^{m - 1}$ 时，重量为 $2 \cdot 2^{m - 1} = 2^m$；
  - 若取 $(\mathbf{u}, \mathbf{u} + \mathbf{1})$：当 $\mathbf{u} = \mathbf{0}$ 得 $(\mathbf{0}, \mathbf{1})$（重 $2^m$），当 $\mathbf{u} = \mathbf{1}$ 得 $(\mathbf{1}, \mathbf{0})$（重 $2^m$）；当 $\mathrm{wt}(\mathbf{u}) = 2^{m - 1}$ 时，$\mathrm{wt}(\mathbf{u} + \mathbf{1}) = 2^m - 2^{m - 1} = 2^{m - 1}$，总重量为 $2^{m - 1} + 2^{m - 1} = 2^m$。

故结论对 $m + 1$ 亦成立。

---

### 6-2-2 递归生成矩阵与对偶码性质 Recursive Generator Matrix and Dual Code

对应递推定义，一阶 Reed-Muller 码的生成矩阵同样具有优美的分块递推公式（**命题 6.15**）：
1. $R(1, 1)$ 的生成矩阵取为

$$
\mathbf{G}_1 =
\begin{bmatrix}
1 & 1 \\
0 & 1
\end{bmatrix};
$$

2. 若 $\mathbf{G}_m$ 是 $R(1, m)$ 的生成矩阵，则 $R(1, m + 1)$ 的生成矩阵为

$$
\boxed{
\mathbf{G}_{m + 1} =
\begin{bmatrix}
\mathbf{G}_m & \mathbf{G}_m \\
\mathbf{0} & \mathbf{1}
\end{bmatrix}
=
\begin{bmatrix}
\mathbf{G}_m & \mathbf{G}_m \\
0 \cdots 0 & 1 \cdots 1
\end{bmatrix}.
}
$$

例如，由 $\mathbf{G}_1$ 逐级递推即得 $R(1, 2)$（$[4, 3, 2]$）与 $R(1, 3)$（$[8, 4, 4]$）的生成矩阵（Example 6.13 & 6.16）：

$$
\mathbf{G}_2 =
\begin{bmatrix}
1 & 1 & 1 & 1 \\
0 & 1 & 0 & 1 \\
0 & 0 & 1 & 1
\end{bmatrix},
\qquad
\mathbf{G}_3 =
\begin{bmatrix}
1 & 1 & 1 & 1 & 1 & 1 & 1 & 1 \\
0 & 1 & 0 & 1 & 0 & 1 & 0 & 1 \\
0 & 0 & 1 & 1 & 0 & 0 & 1 & 1 \\
0 & 0 & 0 & 0 & 1 & 1 & 1 & 1
\end{bmatrix}.
$$

观察 $\mathbf{G}_m$ 的列结构可见：第 $1$ 行全为 `1`，而下方 $m$ 行从左至右的 $2^m$ 列恰好按顺序列出了 $\mathbb{F}_2^m$ 中的**全部 $2^m$ 个向量**（$0\dots0$ 至 $1\dots1$）。这直接建立了 $R(1, m)$ 与汉明码之间的对偶关系：

:::: definition 定理 6.17（R(1, m) 与扩展汉明码的对偶性） Duality with Extended Hamming Codes
对任意 $m \ge 2$，一阶二元 Reed-Muller 码的对偶码 $R(1, m)^\perp$ 等价于**扩展二元汉明码 $\overline{\mathrm{Ham}(m, 2)}$**（参数 $[2^m,\; 2^m - m - 1,\; 4]$）。
::::

**证明思路**：$R(1, m)$ 的生成矩阵 $\mathbf{G}_m$ 正是对偶码 $R(1, m)^\perp$ 的校验矩阵 $\mathbf{H}$。在 $\mathbf{G}_m$ 中：
- 去掉第 $1$ 列 $(1, 0, \dots, 0)^T$ 与第 $1$ 行全一行后，剩下的 $m \times (2^m - 1)$ 子矩阵包含 $\mathbb{F}_2^m$ 的全部非零列，正是 $\mathrm{Ham}(m, 2)$ 的校验矩阵；
- 加上第 $1$ 行全一行与第 $1$ 列 $(1, 0, \dots, 0)^T$，等价于在每个 $\mathrm{Ham}(m, 2)$ 码字中添入整体偶校验位（使所有码字满足 $\sum c_i = 0$），即得扩展汉明码 $\overline{\mathrm{Ham}(m, 2)}$。

## 6-3 残余码与 Griesmer 界 Residual Codes and the Griesmer Bound

### 6-3-1 支撑集与残余码参数引理 Support and Residual Code Lemma

除 Singleton 界与汉明界外，针对**线性码**还有一条更紧的码长下界——**Griesmer 界（格里斯默界）**。其证明通过删去某个最小重量码字的全部非零坐标来构造**剩余码（残余码）Residual Code**，再对维数施以归纳。

:::: definition 支撑集与剩余码（残余码） Support and Residual Code
1. 向量 $\mathbf{c} = (c_1, \dots, c_n) \in \mathbb{F}_q^n$ 的**支撑集（支集）Support** 定义为其所有非零坐标位置的下标集合：

$$
\mathrm{Supp}(\mathbf{c}) \triangleq \{i \in \{1, \dots, n\} : c_i \neq 0\}, \qquad \lvert \mathrm{Supp}(\mathbf{c}) \rvert = \mathrm{wt}(\mathbf{c}).
$$

2. 设 $C$ 是 $\mathbb{F}_q$ 上的线性码，$\mathbf{c} \in C$ 是重量为 $w$ 的码字。将 $C$ 中每个码字在 $\mathrm{Supp}(\mathbf{c})$ 内的全部 $w$ 个坐标统一删余，所得长度为 $n - w$ 的线性码称为 $C$ 关于 $\mathbf{c}$ 的**剩余码（残余码）Residual Code**，记作 **$\mathrm{Res}(C, \mathbf{c})$**。
::::

:::: definition 引理 6.19（残余码参数引理） Parameters of the Residual Code
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k, d]$-线性码（$k \ge 2$），$\mathbf{c} \in C$ 是一个重量恰为 $d$ 的最小重量码字。则残余码 $\mathrm{Res}(C, \mathbf{c})$ 是一个 **$[n - d,\; k - 1,\; d']$-线性码**，且其最小距离满足下界

$$
\boxed{
d' \ge \left\lceil \frac{d}{q} \right\rceil.
}
$$
::::

**证明**（包含维数与最小距离两步）：
记删余映射（线性投影）为 $\pi : C \to \mathrm{Res}(C, \mathbf{c})$，删除 $\mathrm{Supp}(\mathbf{c})$ 上的全部 $d$ 个坐标。

1. **证明 $\dim(\mathrm{Res}(C, \mathbf{c})) = k - 1$**：
   显然 $\mathbf{c} \in \ker \pi$，故 $\mathrm{span}\{\mathbf{c}\} \subseteq \ker \pi$。若存在 $\mathbf{u} \in \ker \pi$ 但 $\mathbf{u} \notin \mathrm{span}\{\mathbf{c}\}$，则 $\mathbf{u}$ 的全部非零坐标都落在 $\mathrm{Supp}(\mathbf{c})$ 内（$\mathrm{Supp}(\mathbf{u}) \subseteq \mathrm{Supp}(\mathbf{c})$）。任取一个 $i_0 \in \mathrm{Supp}(\mathbf{u})$，因 $c_{i_0} \neq 0$，可取标量 $\lambda = u_{i_0} c_{i_0}^{-1} \in \mathbb{F}_q$，构造码字 $\mathbf{u} - \lambda \mathbf{c} \in C$：
   - 因 $\mathbf{u} \notin \mathrm{span}\{\mathbf{c}\}$，有 $\mathbf{u} - \lambda \mathbf{c} \neq \mathbf{0}$；
   - 其非零坐标必在 $\mathrm{Supp}(\mathbf{c}) \setminus \{i_0\}$ 中，故 $0 < \mathrm{wt}(\mathbf{u} - \lambda \mathbf{c}) \le d - 1 < d$，与 $d(C) = d$ 矛盾。

   因此 $\ker \pi = \mathrm{span}\{\mathbf{c}\}$（维数为 $1$），由线性映射的**秩–零度定理**得 $\dim(\mathrm{Res}(C, \mathbf{c})) = k - 1$。

2. **证明 $d' \ge \lceil d / q \rceil$**：
   任取残余码中的非零码字 $\pi(\mathbf{u}) \neq \mathbf{0}$（其中 $\mathbf{u} \in C \setminus \mathrm{span}\{\mathbf{c}\}$），记 $w = \mathrm{wt}(\pi(\mathbf{u}))$（即 $\mathbf{u}$ 在 $\mathrm{Supp}(\mathbf{c})$ **外部**的非零坐标数）。考察全部 $q$ 个非零码字 $\{\mathbf{u} + \alpha\mathbf{c} : \alpha \in \mathbb{F}_q\}$ 的重量总和：
   - **在 $\mathrm{Supp}(\mathbf{c})$ 外部**：由于 $\mathbf{c}$ 在这些坐标上全为 $0$，每个 $\mathbf{u} + \alpha\mathbf{c}$ 在外部恰有 $w$ 个非零坐标，对全部 $q$ 个 $\alpha$ 累计贡献 **$qw$**；
   - **在 $\mathrm{Supp}(\mathbf{c})$ 内部**：对每个 $i \in \mathrm{Supp}(\mathbf{c})$，因 $c_i \neq 0$，当 $\alpha$ 遍历 $\mathbb{F}_q$ 的全部 $q$ 个元素时，$u_i + \alpha c_i$ 恰好遍历 $\mathbb{F}_q$ 一次，即**恰有 $1$ 次为 $0$，恰有 $q - 1$ 次非零**。对全部 $d$ 个坐标累加，内部累计贡献 **$(q - 1)d$**。

   另一方面，因为 $\mathbf{u} \notin \mathrm{span}\{\mathbf{c}\}$，每一个 $\mathbf{u} + \alpha\mathbf{c}$ 都是 $C$ 中的非零码字，其重量至少为 $d$，于是

$$
qd \le \sum_{\alpha \in \mathbb{F}_q} \mathrm{wt}(\mathbf{u} + \alpha\mathbf{c}) = qw + (q - 1)d
\implies qw \ge d \implies w \ge \frac{d}{q}.
$$

因重量 $w$ 为整数，必有 $w \ge \lceil d / q \rceil$，从而 $d' \ge \lceil d / q \rceil$。

---

### 6-3-2 Griesmer 码长下界与归纳证明 Griesmer Bound and Inductive Proof

反复对最小重量码字取残余码，直到维数降为 $1$，即可推出线性码的 **Griesmer 界**。

:::: definition 定理 6.20（Griesmer 界） Griesmer Bound
设 $C$ 是 $\mathbb{F}_q$ 上参数为 $[n, k, d]$ 的**线性码**（$k \ge 1$），则码长 $n$ 必满足下界

$$
\boxed{
n \ge \sum_{i=0}^{k - 1} \left\lceil \frac{d}{q^i} \right\rceil
= d + \left\lceil \frac{d}{q} \right\rceil + \left\lceil \frac{d}{q^2} \right\rceil + \cdots + \left\lceil \frac{d}{q^{k - 1}} \right\rceil.
}
$$
::::

**数学归纳法证明（对维数 $k$ 归纳）**：
- **基础步（$k = 1$）**：非零码字重量为 $d$，码长显然满足 $n \ge d = \sum_{i=0}^0 \lceil d/q^i \rceil$；
- **归纳步**：假设对维数 $k - 1$ 成立。给定 $[n, k, d]$-线性码 $C$（$k \ge 2$），取一重量为 $d$ 的码字 $\mathbf{c} \in C$ 并作残余码 $\mathrm{Res}(C, \mathbf{c})$。由引理 6.19，它是 $[n - d, k - 1, d']$-线性码且 $d' \ge \lceil d/q \rceil$。对残余码应用归纳假设：

$$
n - d \ge \sum_{i=0}^{k - 2} \left\lceil \frac{d'}{q^i} \right\rceil
\ge \sum_{i=0}^{k - 2} \left\lceil \frac{\lceil d/q \rceil}{q^i} \right\rceil
= \sum_{i=0}^{k - 2} \left\lceil \frac{d}{q^{i + 1}} \right\rceil
= \sum_{j=1}^{k - 1} \left\lceil \frac{d}{q^j} \right\rceil,
$$

其中倒数第二步利用了向上取整恒等式 $\lceil \lceil x / a \rceil / b \rceil = \lceil x / (ab) \rceil$（$a, b \in \mathbb{Z}_{>0}$）。两边同加 $d$ 即得 $n \ge \sum_{i=0}^{k - 1} \lceil d / q^i \rceil$。

:::: tip
Griesmer 界的证明依赖于线性子空间与剩余码（残余码）结构，因此**仅适用于线性码**（对一般非线性码不一定成立）。此外，对所有 $i \ge 1$ 均有 $\lceil d / q^i \rceil \ge 1$，故 $n \ge d + (k - 1)$，可见 **Griesmer 界不弱于线性 Singleton 界**。
::::

:::: stem L6-E3
对维数 $k = 4$ 的二元线性码，分别利用 Griesmer 界求最小距离 $d = 3$ 与 $d = 4$ 时的最短可能码长 $n$，并判断是否存在已知线性码达到该界。
::::

:::: solution
1. 当 $q = 2,\; k = 4,\; d = 3$ 时，代入 Griesmer 界：

$$
n \ge 3 + \left\lceil \frac{3}{2} \right\rceil + \left\lceil \frac{3}{4} \right\rceil + \left\lceil \frac{3}{8} \right\rceil = 3 + 2 + 1 + 1 = 7.
$$

二元 $[7, 4, 3]$ 汉明码 $\mathrm{Ham}(3, 2)$ 恰好达到下界 $n = 7$（Griesmer 最优）。

2. 当 $q = 2,\; k = 4,\; d = 4$ 时，代入 Griesmer 界：

$$
n \ge 4 + \left\lceil \frac{4}{2} \right\rceil + \left\lceil \frac{4}{4} \right\rceil + \left\lceil \frac{4}{8} \right\rceil = 4 + 2 + 1 + 1 = 8.
$$

由此立即证明**二元线性 $[7, 4, 4]$-码不存在**；而一阶 Reed-Muller 码 $R(1, 3)$（参数 $[8, 4, 4]$，等价于扩展汉明码 $\overline{\mathrm{Ham}(3, 2)}$）恰好达到最短码长 $n = 8$。
::::

## 6-4 补充练习：字母表嵌入 Alphabet Extension Exercise

:::: stem L6-E4
（**字母表扩充 Alphabet Extension**，课件第 36 页练习）设整数 $s \ge r > 1$。将大小为 $r$ 的字母表 $A$ 嵌入大小为 $s$ 的更大字母表 $B$ 中（即存在单射 $A \hookrightarrow B$）。对 $A$ 上的任意 $(n, M, d)$-分组码 $C$，考虑嵌入链

$$
C \hookrightarrow A^n \hookrightarrow B^n.
$$

此时 $C$ 可视作 $B^n$ 的子集，从而成为 $B$ 上的一个 $s$ 元码。证明：视作 $B$ 上的码时，$C$ 的码参数仍保持为 $(n, M, d)$。
::::

:::: solution
记字母表嵌入单射为 $\iota : A \hookrightarrow B$，由此诱导的逐坐标映射 $\iota^n : A^n \hookrightarrow B^n$ 定义为 $\iota^n(u_1, \dots, u_n) = (\iota(u_1), \dots, \iota(u_n))$。逐项核验三个码参数：
1. **码长 $n$**：每个码字 $\iota^n(\mathbf{u}) \in B^n$ 仍是由 $n$ 个符号组成的元组，码长不变，仍为 $n$；
2. **码的大小 $M$**：因为 $\iota$ 是单射，诱导映射 $\iota^n$ 亦为单射（不同 $n$ 元组映射后必不同），因此嵌入后的码集 $\iota^n(C)$ 与原码 $C$ 等势，大小仍为 $\lvert \iota^n(C) \rvert = \lvert C \rvert = M$；
3. **最小距离 $d$**：对任意两个码字 $\mathbf{u}, \mathbf{v} \in C$ 和任意坐标 $1 \le i \le n$，因 $\iota$ 是单射，恒有

$$
u_i \neq v_i \iff \iota(u_i) \neq \iota(v_i).
$$

故任意一对码字在嵌入前后的汉明距离完全相等：$d_{B^n}(\iota^n(\mathbf{u}), \iota^n(\mathbf{v})) = d_{A^n}(\mathbf{u}, \mathbf{v})$。对所有不同码字对取最小值，得最小距离仍为 $d$。

综上，$C$ 视作字母表 $B$ 上的码时，参数严格保持为 $(n, M, d)$（不过其 $s$ 元码率 $R_B(C) = (\log_s M)/n$ 会因对数底增大而下降，从而体现出 $A_s(n, d) \ge A_r(n, d)$）。
::::

## 6-5 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 基础单码传播规则 | 由 $[n, k, d]$ 可得 $[n+r, k-s, d-t]$、缩短 $[n-r, k-r, d]$、删余 $[n-r, k, d-r]$ | 扩展码 $\overline{C}$ 在 $q=2$ 奇 $d$ 时将距离提升至 $d+1$ |
| 直和构造 $C_1 \oplus C_2$ | $[n_1 + n_2,\; k_1 + k_2,\; \min\{d_1, d_2\}]$，$\mathbf{G} = \mathrm{diag}(\mathbf{G}_1, \mathbf{G}_2)$ | 码长与维数相加，距离取两者较小值 |
| Plotkin $(\mathbf{u}, \mathbf{u}+\mathbf{v})$ 构造 | $[2n,\; k_1 + k_2,\; \min\{2d_1, d_2\}]$，$\mathbf{G} = \begin{bmatrix}\mathbf{G}_1 & \mathbf{G}_1 \\ \mathbf{O} & \mathbf{G}_2\end{bmatrix}$ | 推论 6.10：二元 $[n,k,d] \to [2n, k+1, \min\{n, 2d\}]$ |
| 一阶 Reed-Muller 码 $R(1, m)$ | 参数 $[2^m,\; m + 1,\; 2^{m - 1}]$；$\mathbf{G}_{m+1} = \begin{bmatrix}\mathbf{G}_m & \mathbf{G}_m \\ \mathbf{0} & \mathbf{1}\end{bmatrix}$ | 除 $\mathbf{0}, \mathbf{1}$ 外全等重 $2^{m-1}$；$R(1, m)^\perp \simeq \overline{\mathrm{Ham}(m, 2)}$ |
| 残余码引理 | 删去最小重码字 $\mathbf{c}$ 的 $\mathrm{Supp}(\mathbf{c})$，得 $[n - d, k - 1, d']$ 且 $d' \ge \lceil d/q \rceil$ | 维数由秩–零度定理证，距离由对 $\alpha \in \mathbb{F}_q$ 平均重量证 |
| Griesmer 界 | 线性 $[n, k, d]$-码必满足 $n \ge \sum_{i=0}^{k-1} \lceil d / q^i \rceil$ | 仅适用于线性码，严格强于 Singleton 界；$\mathrm{Ham}(r,2)$ 与 $R(1,m)$ 达界 |
