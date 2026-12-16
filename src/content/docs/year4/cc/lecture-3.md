---
title: '3 Finite Fields'
description: '3-1 引入有限域的动机 Motivation for Finite Fields / 3-1-1 向量空间公理回顾 Review of Vector Spaces / 第 2 章末指出，要摆脱无结构码本带来的存储与穷举译码灾难，最核心的思路是将 q 元分组码 C \subset…'
section: 'year4'
category: '纠错编码 CC'
order: 4
courseId: 'cc'
updatedAt: '2026-11-06T17:22:03+08:00'
math: true
---
## 章节目录

- [3-1 引入有限域的动机 Motivation for Finite Fields](#3-1-引入有限域的动机-motivation-for-finite-fields)
  - [3-1-1 向量空间公理回顾 Review of Vector Spaces](#3-1-1-向量空间公理回顾-review-of-vector-spaces)
  - [3-1-2 为什么需要有限域 Why Finite Fields Are Needed](#3-1-2-为什么需要有限域-why-finite-fields-are-needed)
- [3-2 域与环的公理体系 Fields and Rings](#3-2-域与环的公理体系-fields-and-rings)
  - [3-2-1 域的定义与无零因子性质 Field Axioms and Zero-Product Property](#3-2-1-域的定义与无零因子性质-field-axioms-and-zero-product-property)
  - [3-2-2 无限域、最小有限域与环 Infinite Fields, F2 and Rings](#3-2-2-无限域最小有限域与环-infinite-fields-f2-and-rings)
- [3-3 整数同余与模 m 剩余类环 Congruences and the Ring Zm](#3-3-整数同余与模-m-剩余类环-congruences-and-the-ring-zm)
  - [3-3-1 同余关系与带余除法 Congruence and Division Algorithm](#3-3-1-同余关系与带余除法-congruence-and-division-algorithm)
  - [3-3-2 剩余类环 Zm 的加法与乘法 Operations on Zm](#3-3-2-剩余类环-zm-的加法与乘法-operations-on-zm)
  - [3-3-3 反例分析：为什么 Z4 不是域 Counterexample: Why Z4 Is Not a Field](#3-3-3-反例分析为什么-z4-不是域-counterexample-why-z4-is-not-a-field)
- [3-4 素数阶有限域 Prime Finite Fields](#3-4-素数阶有限域-prime-finite-fields)
  - [3-4-1 Zm 为域的充要条件 Primality Criterion for Zm](#3-4-1-zm-为域的充要条件-primality-criterion-for-zm)
  - [3-4-2 素域 Fp 的运算表与乘法逆元计算 Arithmetic Tables and Multiplicative Inverses](#3-4-2-素域-fp-的运算表与乘法逆元计算-arithmetic-tables-and-multiplicative-inverses)
- [3-5 补充练习：二元 (n, 2, n)-码计数 Counting Binary (n, 2, n)-Codes](#3-5-补充练习二元-n-2-n-码计数-counting-binary-n-2-n-codes)
- [3-6 本章小结 Summary](#3-6-本章小结-summary)

## 3-1 引入有限域的动机 Motivation for Finite Fields

### 3-1-1 向量空间公理回顾 Review of Vector Spaces

第 2 章末指出，要摆脱无结构码本带来的存储与穷举译码灾难，最核心的思路是将 $q$ 元分组码 $C \subseteq A^n$ 装备为一个**线性空间（向量空间）Vector Space**。要让子集 $C$ 成为线性子空间，首先必须让整个外围空间 $A^n$ 成为线性空间。

在线性代数中，向量空间需要定义在某个“标量数域” $K$ 之上：

:::: definition 向量空间 Vector Space
设 $K$ 为一个域。非空集合 $V$ 连同**向量加法** $+$ 与**标量乘法**（$K$ 中元素与 $V$ 中元素的乘积）构成 $K$ 上的**向量空间（线性空间）Vector Space**，若对任意 $\mathbf{u}, \mathbf{v}, \mathbf{w} \in V$ 与任意标量 $\lambda, \mu \in K$，满足以下九条公理：
1. **加法封闭性**：$\mathbf{u} + \mathbf{v} \in V$；
2. **加法结合律**：$(\mathbf{u} + \mathbf{v}) + \mathbf{w} = \mathbf{u} + (\mathbf{v} + \mathbf{w})$；
3. **零向量存在性**：存在 $\mathbf{0} \in V$，使 $\mathbf{0} + \mathbf{v} = \mathbf{v} = \mathbf{v} + \mathbf{0}$；
4. **加法逆元存在性**：对每个 $\mathbf{u} \in V$，存在 $-\mathbf{u} \in V$，使 $\mathbf{u} + (-\mathbf{u}) = \mathbf{0} = (-\mathbf{u}) + \mathbf{u}$；
5. **加法交换律**：$\mathbf{u} + \mathbf{v} = \mathbf{v} + \mathbf{u}$；
6. **数乘封闭性**：$\lambda \mathbf{v} \in V$；
7. **分配律**：$\lambda(\mathbf{u} + \mathbf{v}) = \lambda\mathbf{u} + \lambda\mathbf{v}$，且 $(\lambda + \mu)\mathbf{u} = \lambda\mathbf{u} + \mu\mathbf{u}$；
8. **数乘结合律**：$(\lambda\mu)\mathbf{u} = \lambda(\mu\mathbf{u})$；
9. **单位元律**：若 $1$ 为 $K$ 的乘法单位元，则 $1\mathbf{u} = \mathbf{u}$。
::::

---

### 3-1-2 为什么需要有限域 Why Finite Fields Are Needed

由线性代数的基本结论可知，当且仅当字母表 $A$ 本身构成一个**域 Field** 时，笛卡尔积 $A^n$ 在逐坐标加法与标量乘法下自然成为 $A$ 上的 $n$ 维向量空间。

然而，常规数学分析中最熟悉的有理数域 $\mathbb{Q}$、实数域 $\mathbb{R}$ 与复数域 $\mathbb{C}$ 都包含**无穷多个元素**，无法充当数字通信中的有限码字母表 $A = \{a_1, \dots, a_q\}$。因此，编码理论必须研究元素个数有限的域——**有限域 Finite Field**（又称**伽罗瓦域 Galois Field**，以纪念现代代数学奠基人 Évariste Galois, 1811–1832）。

## 3-2 域与环的公理体系 Fields and Rings

### 3-2-1 域的定义与无零因子性质 Field Axioms and Zero-Product Property

直观而言，一个**域**就是支持完整“加、减、乘、除（除数非零）”四则运算的代数集合。严格公理化定义如下：

:::: definition 域与有限域 Field and Finite Field
设集合 $F$ 上定义了**加法** $+$ 与**乘法** $\cdot$ 两种二元运算。若对任意 $a, b, c \in F$ 满足以下八条公理，则称 $(F, +, \cdot)$ 为一个**域 Field**：
1. **封闭性**：$a + b \in F$ 且 $a \cdot b \in F$；
2. **交换律**：$a + b = b + a$，$a \cdot b = b \cdot a$；
3. **结合律**：$(a + b) + c = a + (b + c)$，$a \cdot (b \cdot c) = (a \cdot b) \cdot c$；
4. **分配律**：$a \cdot (b + c) = a \cdot b + a \cdot c$；
5. **加法单位元**：存在 $0 \in F$，使对任意 $a \in F$ 有 $a + 0 = a$；
6. **乘法单位元**：存在 $1 \in F$（$1 \neq 0$），使对任意 $a \in F$ 有 $a \cdot 1 = a$；
7. **加法逆元**：对任意 $a \in F$，存在 $-a \in F$ 使 $a + (-a) = 0$（由此定义减法 $b - a \triangleq b + (-a)$）；
8. **乘法逆元**：对任意非零元素 $a \neq 0 \in F$，存在 $a^{-1} \in F$ 使 $a \cdot a^{-1} = 1$（由此定义除法 $b / a \triangleq b \cdot a^{-1}$）。

若域 $F$ 仅包含有限个元素，则称 $F$ 为**有限域 Finite Field**。
::::

今后在不引起混淆时，常将 $a \cdot b$ 简写为 $ab$。由域的公理可以直接推导出两条至关重要的基本性质：

1. **零元吸收律**：对任意 $a \in F$，有 $0 \cdot a = 0$。
   *证明*：因为 $0 + 0 = 0$，由分配律得 $0 \cdot a = (0 + 0) \cdot a = 0 \cdot a + 0 \cdot a$，两端同加 $-(0 \cdot a)$ 即得 $0 = 0 \cdot a$。
2. **无零因子性质 Zero-Product Property**：对任意 $a, b \in F$，

$$
\boxed{
ab = 0 \implies a = 0 \text{ 或 } b = 0.
}
$$

*证明*：若 $a = 0$ 则结论已成立；若 $a \neq 0$，由公理 (8) 存在乘法逆元 $a^{-1} \in F$。在 $ab = 0$ 两端左乘 $a^{-1}$，结合结合律、单位元律与零元吸收律得

$$
b = 1 \cdot b = (a^{-1} a) b = a^{-1} (ab) = a^{-1} \cdot 0 = 0.
$$

这条性质是判断一个有限代数结构“能否成为域”的试金石：只要出现两个非零元相乘得零（存在**零因子 Zero Divisor**），它就绝不可能是域。

---

### 3-2-2 无限域、最小有限域与环 Infinite Fields, F2 and Rings

常见的数域 $\mathbb{Q} = \{a/b : a, b \in \mathbb{Z},\; b \neq 0\}$、$\mathbb{R}$、$\mathbb{C}$ 均满足公理 (1)–(8)，但均为无限域。最简单的有限域是仅含两个元素的集合 $\mathbb{Z}_2 = \{0, 1\}$，其加法（模 $2$ 加 / 异或）与乘法（逻辑与）运算表如下：

| $+$ | $0$ | $1$ | $\quad$ | $\times$ | $0$ | $1$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$0$** | $0$ | $1$ | | **$0$** | $0$ | $0$ |
| **$1$** | $1$ | $0$ | | **$1$** | $0$ | $1$ |

容易验证 $\mathbb{Z}_2$ 满足全部八条域公理（$-0 = 0, -1 = 1, 1^{-1} = 1$）。由于任何域都必须包含互不相同的 $0$ 与 $1$，$\mathbb{Z}_2$（亦记为 $\mathbb{F}_2$）是**阶数最小的有限域**。

为了系统地构造更多有限域，我们先放宽第 (8) 条“非零元必有乘法逆元”的要求，引入更一般的代数结构——**环**：

:::: definition 环 Ring
若集合 $R$ 连同加法 $+$ 与乘法 $\cdot$ 满足域定义中的公理 **(1)–(7)**（即具备交换加法群结构、满足结合律与交换律的乘法、乘法单位元 $1$ 及分配律，但不要求每个非零元存在乘法逆元），则称 $R$ 为一个**（含幺交换）环 Ring**。
::::

最典型的无限环是**整数环 Integer Ring** $\mathbb{Z} = \{0, \pm 1, \pm 2, \dots\}$：在普通加乘法下，除 $\pm 1$ 外的整数（如 $2$）在 $\mathbb{Z}$ 中都没有乘法逆元，因此 $\mathbb{Z}$ 是环但不是域。我们的思路是：先由整数环 $\mathbb{Z}$ 通过模运算构造**有限环** $\mathbb{Z}_m$，再从中筛选出满足公理 (8) 的**有限域**。

## 3-3 整数同余与模 m 剩余类环 Congruences and the Ring Zm

### 3-3-1 同余关系与带余除法 Congruence and Division Algorithm

:::: definition 同余 Congruence Modulo m
设 $a, b$ 为整数，$m > 1$ 为正整数。若 $m$ 整除 $a - b$（记作 $m \mid (a - b)$），则称 $a$ 与 $b$ **模 $m$ 同余**，记为

$$
\boxed{
a \equiv b \pmod{m}.
}
$$
::::

例如：$90 \equiv 30 \pmod{12}$（因为 $12 \mid 60$）；$15 \equiv 3 \pmod{4}$；$a \equiv 0 \pmod{m} \iff m \mid a$；$a \equiv 0 \pmod{2}$ 表示 $a$ 为偶数，$a \equiv 1 \pmod{2}$ 表示 $a$ 为奇数。

根据**带余除法定理 Division Algorithm**，对任意整数 $a$ 与 $m > 1$，存在唯一的整数商 $q$ 与余数 $b$，满足

$$
a = mq + b, \qquad 0 \le b \le m - 1.
$$

该唯一余数 $b$ 称为 $a$ 除以 $m$ 的**最小非负剩余（主余数）Principal Remainder**，记作 $(a \bmod m)$。

同余关系与整数的加、减、乘运算完全相容：若 $a \equiv b \pmod{m}$ 且 $c \equiv d \pmod{m}$，则恒有

$$
\begin{aligned}
a + c &\equiv b + d \pmod{m}, \\
a - c &\equiv b - d \pmod{m}, \\
a \times c &\equiv b \times d \pmod{m}.
\end{aligned}
$$

:::: stem L3-E1
证明：若 $a \equiv b \pmod{m}$ 且 $c \equiv d \pmod{m}$，则 $a \pm c \equiv b \pm d \pmod{m}$ 且 $ac \equiv bd \pmod{m}$。
::::

:::: solution
由同余定义，存在整数 $k, \ell \in \mathbb{Z}$ 使得 $a - b = km$、$c - d = \ell m$。于是：

$$
(a \pm c) - (b \pm d) = (a - b) \pm (c - d) = (k \pm \ell)m,
$$

故 $m \mid [(a \pm c) - (b \pm d)]$，即 $a \pm c \equiv b \pm d \pmod{m}$。

对乘法，作恒等变形：

$$
ac - bd = ac - bc + bc - bd = (a - b)c + b(c - d) = (kc + b\ell)m,
$$

因 $kc + b\ell \in \mathbb{Z}$，故 $m \mid (ac - bd)$，即 $ac \equiv bd \pmod{m}$。
::::

---

### 3-3-2 剩余类环 Zm 的加法与乘法 Operations on Zm

对任意整数 $m > 1$，记集合 $\mathbb{Z}_m = \mathbb{Z}/(m) = \{0, 1, \dots, m - 1\}$。在其上定义**模 $m$ 加法** $\oplus$ 与**模 $m$ 乘法** $\odot$：

$$
\begin{aligned}
a \oplus b &\triangleq (a + b \bmod m), \\
a \odot b &\triangleq (ab \bmod m).
\end{aligned}
$$

利用同余运算相容性，易证 $\mathbb{Z}_m$ 满足环的全部七条公理：
- **封闭性**：主余数始终落在 $\{0, 1, \dots, m - 1\}$ 内；
- **交换律、结合律、分配律**：由 $\mathbb{Z}$ 中对应运算律结合同余相容性直接继承（如 $(a \oplus b) \oplus c \equiv (a + b) + c = a + (b + c) \equiv a \oplus (b \oplus c) \pmod{m}$，且两侧均在 $\{0, \dots, m-1\}$ 内，故严格相等）；
- **单位元**：$0$ 为加法单位元，$1$ 为乘法单位元；
- **加法逆元**：$0$ 的加法逆元是 $0$；对任意 $1 \le a \le m - 1$，取 $m - a \in \mathbb{Z}_m$，有 $a \oplus (m - a) = (m \bmod m) = 0$。

因此，对**任意**整数 $m > 1$，$(\mathbb{Z}_m, \oplus, \odot)$ 都是一个含 $m$ 个元素的**有限环**。在不引起混淆时，常把 $\oplus$、$\odot$ 直接简写为 $+$、$\cdot$。

---

### 3-3-3 反例分析：为什么 Z4 不是域 Counterexample: Why Z4 Is Not a Field

既然 $\mathbb{Z}_2$ 是有限域，那么取 $m = 4$ 得到的有限环 $\mathbb{Z}_4 = \{0, 1, 2, 3\}$ 是否也是域？写出 $\mathbb{Z}_4$ 的完整模 $4$ 加法与乘法表：

| $+$ | $0$ | $1$ | $2$ | $3$ | $\quad$ | $\cdot$ | $0$ | $1$ | $2$ | $3$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$0$** | $0$ | $1$ | $2$ | $3$ | | **$0$** | $0$ | $0$ | $0$ | $0$ |
| **$1$** | $1$ | $2$ | $3$ | $0$ | | **$1$** | $0$ | $1$ | $2$ | $3$ |
| **$2$** | $2$ | $3$ | $0$ | $1$ | | **$2$** | $0$ | $2$ | $\mathbf{0}$ | $2$ |
| **$3$** | $3$ | $0$ | $1$ | $2$ | | **$3$** | $0$ | $3$ | $2$ | $1$ |

观察乘法表中元素 $2$ 所在的行：$\{0, 2, 0, 2\}$ 中**没有出现 $1$**，说明 $2^{-1}$ 不存在（同时 $2 \cdot 2 = 0$，即 $2$ 是非零零因子，违反域的无零因子性质）。因此 **$\mathbb{Z}_4$ 是有限环，但不是域**。

## 3-4 素数阶有限域 Prime Finite Fields

### 3-4-1 Zm 为域的充要条件 Primality Criterion for Zm

上述 $\mathbb{Z}_2$ 与 $\mathbb{Z}_4$ 的鲜明对比自然引出一个核心问题：究竟对哪些模数 $m > 1$，环 $\mathbb{Z}_m$ 能成为域？

:::: definition 定理 3.1.9（剩余类环成域定理） Primality Criterion for Zm
有限环 $\mathbb{Z}_m$ 是一个域，**当且仅当 $m$ 是素数**。

$$
\boxed{
\mathbb{Z}_m \text{ 是有限域} \iff m \text{ 为素数 } p.
}
$$
::::

**证明**：
- **必要性（反证 / 逆否）**：假设 $m$ 是合数，则存在整数 $a, b$ 满足 $1 < a, b < m$ 且 $m = ab$。在 $\mathbb{Z}_m$ 中，$a \neq 0$ 且 $b \neq 0$，但它们的乘积为 $a \cdot b = (ab \bmod m) = (m \bmod m) = 0$，出现了非零零因子，与域的无零因子性质矛盾。故 $m$ 为合数时 $\mathbb{Z}_m$ 不是域。
- **充分性**：假设 $m$ 是素数。对 $\mathbb{Z}_m$ 中任意非零元素 $a$（即 $1 \le a \le m - 1$），因 $m$ 为素数必有 $\gcd(a, m) = 1$（$a$ 与 $m$ 互素）。由**裴蜀定理 Bézout's Identity**（可通过扩展欧几里得算法求解），存在整数 $u, v$（可将 $u$ 约化至 $0 \le u \le m - 1$）使得

$$
ua + vm = 1 \implies ua \equiv 1 \pmod{m}.
$$

因此 $u = a^{-1} \in \mathbb{Z}_m$，公理 (8) 成立。结合 $\mathbb{Z}_m$ 已是环，可知 $\mathbb{Z}_m$ 构成一个有限域。

由此我们立即获得了一族无穷多个素数阶有限域：$\mathbb{Z}_2, \mathbb{Z}_3, \mathbb{Z}_5, \mathbb{Z}_7, \mathbb{Z}_{11}, \dots$。在本课程后续章节中，对任意素数 $p$，统一将素域 $\mathbb{Z}_p$ 记为 **$\mathbb{F}_p$**。

:::: tip
定理 3.1.9 仅说明“模 $m$ 剩余类环 $\mathbb{Z}_m$ 为域 $\iff m$ 为素数”，并不意味着不存在 $4$ 元有限域。对任意素数幂 $q = p^r$（如 $4 = 2^2, 8 = 2^3, 9 = 3^2, 256 = 2^8$），$q$ 阶有限域 $\mathbb{F}_q$ 均存在且在同构意义下唯一；当 $r \ge 2$ 时，它不能由模 $p^r$ 整数环构造，而需通过不可约多项式商环 $\mathbb{F}_p[x]/(f(x))$ 构造（例如第 5 章的 Reed-Solomon 码常工作于 $\mathbb{F}_{2^m}$）。
::::

---

### 3-4-2 素域 Fp 的运算表与乘法逆元计算 Arithmetic Tables and Multiplicative Inverses

下面给出编码理论例题中最常用的两个奇素域 $\mathbb{F}_3 = \mathbb{Z}_3$ 与 $\mathbb{F}_5 = \mathbb{Z}_5$ 的完整运算表：

**1. 三元域 $\mathbb{F}_3 = \{0, 1, 2\}$**：

| $+$ | $0$ | $1$ | $2$ | $\quad$ | $\cdot$ | $0$ | $1$ | $2$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$0$** | $0$ | $1$ | $2$ | | **$0$** | $0$ | $0$ | $0$ |
| **$1$** | $1$ | $2$ | $0$ | | **$1$** | $0$ | $1$ | $2$ |
| **$2$** | $2$ | $0$ | $1$ | | **$2$** | $0$ | $2$ | $1$ |

（加法逆元：$-1 = 2, -2 = 1$；乘法逆元：$1^{-1} = 1, 2^{-1} = 2$。）

**2. 五元域 $\mathbb{F}_5 = \{0, 1, 2, 3, 4\}$**：

| $+$ | $0$ | $1$ | $2$ | $3$ | $4$ | $\quad$ | $\cdot$ | $0$ | $1$ | $2$ | $3$ | $4$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **$0$** | $0$ | $1$ | $2$ | $3$ | $4$ | | **$0$** | $0$ | $0$ | $0$ | $0$ | $0$ |
| **$1$** | $1$ | $2$ | $3$ | $4$ | $0$ | | **$1$** | $0$ | $1$ | $2$ | $3$ | $4$ |
| **$2$** | $2$ | $3$ | $4$ | $0$ | $1$ | | **$2$** | $0$ | $2$ | $4$ | $1$ | $3$ |
| **$3$** | $3$ | $4$ | $0$ | $1$ | $2$ | | **$3$** | $0$ | $3$ | $1$ | $4$ | $2$ |
| **$4$** | $4$ | $0$ | $1$ | $2$ | $3$ | | **$4$** | $0$ | $4$ | $3$ | $2$ | $1$ |

（乘法逆元：$1^{-1} = 1,\; 2^{-1} = 3,\; 3^{-1} = 2,\; 4^{-1} = 4$。注意在 $\mathbb{F}_p$ 的乘法表中，每个非零行与非零列都是 $\{1, \dots, p - 1\}$ 的一个置换，因此必恰出现一个 $1$。）

:::: stem L3-E2
在有限域 $\mathbb{F}_{17} = \mathbb{Z}_{17}$ 中，分别求元素 $4$、$7$ 和 $11$ 的乘法逆元。
::::

:::: solution
在 $\mathbb{Z}_{17}$ 中，需求 $a \cdot u \equiv 1 \pmod{17}$（$1 \le u \le 16$），可通过扩展欧几里得算法或直接凑 $17$ 的倍数求解：
- **求 $4^{-1}$**：注意到 $4 \times 4 = 16 \equiv -1 \pmod{17}$，两边同乘 $-1$ 得 $4 \times (-4) \equiv 1 \pmod{17}$，而 $-4 \equiv 13 \pmod{17}$。验证 $4 \times 13 = 52 = 3 \times 17 + 1 \equiv 1 \pmod{17}$，故 $4^{-1} = 13$；
- **求 $7^{-1}$**：$7 \times 5 = 35 = 2 \times 17 + 1 \equiv 1 \pmod{17}$，故 $7^{-1} = 5$；
- **求 $11^{-1}$**：用扩展欧几里得算法：$17 = 1 \times 11 + 6$，$11 = 1 \times 6 + 5$，$6 = 1 \times 5 + 1$。回代得

$$
1 = 6 - 5 = 6 - (11 - 6) = 2 \times 6 - 11 = 2(17 - 11) - 11 = 2 \times 17 - 3 \times 11,
$$

故 $11^{-1} \equiv -3 \equiv 14 \pmod{17}$。验证 $11 \times 14 = 154 = 9 \times 17 + 1 \equiv 1 \pmod{17}$。

综上，在 $\mathbb{F}_{17}$ 中有 $4^{-1} = 13$、$7^{-1} = 5$、$11^{-1} = 14$。
::::

## 3-5 补充练习：二元 (n, 2, n)-码计数 Counting Binary (n, 2, n)-Codes

利用 $\mathbb{F}_2^n$ 上的逐位加法，可以把码字按位取反简洁地表示为加全一向量，从而高效完成一类经典极值码的计数问题。

:::: stem L3-E3
求长度为 $n$ 的二元 $(n, 2, n)$-码共有多少个。
::::

:::: solution
设 $C \subseteq \mathbb{F}_2^n$ 是一个二元 $(n, 2, n)$-码，它恰好包含两个码字，且这两个码字之间的汉明距离为 $n$（即在全部 $n$ 个坐标上均取值不同）。

若 $\mathbf{c} = (c_1, c_2, \dots, c_n) \in \mathbb{F}_2^n$ 是 $C$ 中的一个码字，则另一个码字必须逐位与 $\mathbf{c}$ 相反，在 $\mathbb{F}_2$ 上即为

$$
\bar{\mathbf{c}} \triangleq (c_1 + 1,\; c_2 + 1,\; \dots,\; c_n + 1) \in \mathbb{F}_2^n.
$$

因此，每一个二元 $(n, 2, n)$-码都唯一形如互补无序对 $\{\mathbf{c}, \bar{\mathbf{c}}\}$。整个空间 $\mathbb{F}_2^n$ 共有 $2^n$ 个向量，它们两两配成互不相交的互补对，故不同的二元 $(n, 2, n)$-码总数为

$$
\frac{2^n}{2} = 2^{n - 1}.
$$
::::

## 3-6 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 引入有限域的动机 | $A$ 为有限域 $\implies A^n$ 成为有限向量空间 $\mathbb{F}_q^n$ | 无限域 $\mathbb{Q}, \mathbb{R}, \mathbb{C}$ 不可作码字母表 |
| 域与环的差异 | 域 = 含幺交换环 + 非零元均有乘法逆元（公理 8） | 域满足无零因子律：$ab = 0 \implies a = 0$ 或 $b = 0$ |
| 整数同余与剩余类环 | $\mathbb{Z}_m = \{0, \dots, m - 1\}$，运算为模 $m$ 加/乘 | 对任意整数 $m > 1$，$\mathbb{Z}_m$ 均为有限环 |
| $\mathbb{Z}_m$ 为域的充要条件 | $\mathbb{Z}_m$ 是域 $\iff m$ 是素数 $p$（记为 $\mathbb{F}_p$） | 合数模下存在零因子，如 $\mathbb{Z}_4$ 中 $2 \cdot 2 = 0$ |
| $\mathbb{F}_p$ 中求逆方法 | 由裴蜀定理 $ua + vm = 1$ 得 $a^{-1} = (u \bmod p)$ | 可用扩展欧几里得算法高效求解 |
| 二元 $(n, 2, n)$-码计数 | 每个码形如互补对 $\{\mathbf{c}, \bar{\mathbf{c}}\}$，共 $2^{n-1}$ 个 | 最小距离达最大码长 $n$ 的二元极值码 |
