---
lastUpdated: 2026-11-06T17:22:03+08:00
---

# 4-1 Linear Code Fundamentals

## 章节目录

- [4-1 向量空间与子空间 Vector Spaces and Subspaces](#_4-1-向量空间与子空间-vector-spaces-and-subspaces)
  - [4-1-1 坐标运算 Coordinate Operations](#_4-1-1-坐标运算-coordinate-operations)
  - [4-1-2 子空间的封闭性 Closure of Subspaces](#_4-1-2-子空间的封闭性-closure-of-subspaces)
- [4-2 张成空间、基与维数 Span, Bases and Dimension](#_4-2-张成空间、基与维数-span-bases-and-dimension)
  - [4-2-1 线性生成与唯一表示 Linear Generation and Unique Representation](#_4-2-1-线性生成与唯一表示-linear-generation-and-unique-representation)
  - [4-2-2 生成集合中的相关性 Dependence in a Generating Set](#_4-2-2-生成集合中的相关性-dependence-in-a-generating-set)
- [4-3 内积与正交补 Inner Product and Orthogonal Complement](#_4-3-内积与正交补-inner-product-and-orthogonal-complement)
  - [4-3-1 有限域上的正交关系 Orthogonality over Finite Fields](#_4-3-1-有限域上的正交关系-orthogonality-over-finite-fields)
  - [4-3-2 正交补与约束方程 Orthogonal Complements and Constraint Equations](#_4-3-2-正交补与约束方程-orthogonal-complements-and-constraint-equations)
  - [4-3-3 正交补的维数 Dimension of an Orthogonal Complement](#_4-3-3-正交补的维数-dimension-of-an-orthogonal-complement)
- [4-4 线性码参数与对偶码 Parameters and Dual Codes](#_4-4-线性码参数与对偶码-parameters-and-dual-codes)
  - [4-4-1 线性码的大小与码率 Size and Rate of a Linear Code](#_4-4-1-线性码的大小与码率-size-and-rate-of-a-linear-code)
  - [4-4-2 对偶码与二次对偶 Dual Codes and Double Duals](#_4-4-2-对偶码与二次对偶-dual-codes-and-double-duals)
- [4-5 自正交码与自对偶码 Self-Orthogonal and Self-Dual Codes](#_4-5-自正交码与自对偶码-self-orthogonal-and-self-dual-codes)
  - [4-5-1 包含关系与维数 Inclusion and Dimension](#_4-5-1-包含关系与维数-inclusion-and-dimension)
  - [4-5-2 自对偶判定 Self-Duality Test](#_4-5-2-自对偶判定-self-duality-test)
- [4-6 汉明重量与最小距离 Hamming Weight and Minimum Distance](#_4-6-汉明重量与最小距离-hamming-weight-and-minimum-distance)
  - [4-6-1 重量与距离的联系 Relation between Weight and Distance](#_4-6-1-重量与距离的联系-relation-between-weight-and-distance)
  - [4-6-2 重量恒等式与不等式 Weight Identities and Inequalities](#_4-6-2-重量恒等式与不等式-weight-identities-and-inequalities)
  - [4-6-3 线性码的最小非零重量 Minimum Nonzero Weight of a Linear Code](#_4-6-3-线性码的最小非零重量-minimum-nonzero-weight-of-a-linear-code)
- [4-7 有限域上的消元 Gaussian Elimination over Finite Fields](#_4-7-有限域上的消元-gaussian-elimination-over-finite-fields)
  - [4-7-1 行变换与阶梯形 Row Operations and Echelon Forms](#_4-7-1-行变换与阶梯形-row-operations-and-echelon-forms)
  - [4-7-2 用消元求码的基 Finding a Code Basis by Elimination](#_4-7-2-用消元求码的基-finding-a-code-basis-by-elimination)
- [4-8 线性判定与码空间运算 Linearity Tests and Code-Space Operations](#_4-8-线性判定与码空间运算-linearity-tests-and-code-space-operations)
  - [4-8-1 不同域上的线性判定 Linearity over Different Fields](#_4-8-1-不同域上的线性判定-linearity-over-different-fields)
  - [4-8-2 交集、并集与码的和 Intersections, Unions and Sums of Codes](#_4-8-2-交集、并集与码的和-intersections-unions-and-sums-of-codes)
  - [4-8-3 对偶运算与包含关系 Duality and Inclusion](#_4-8-3-对偶运算与包含关系-duality-and-inclusion)

## 4-1 向量空间与子空间 Vector Spaces and Subspaces

### 4-1-1 坐标运算 Coordinate Operations

**有限域 Finite Field** $\mathbb F_q$ 上的坐标空间为

$$
\mathbb F_q^n=\left\{(a_1,\ldots,a_n)\colon a_i\in\mathbb F_q\right\}.
$$

其中：

- $q$：有限域的元素个数；
- $n$：向量的坐标数；
- $a_i$：第 $i$ 个坐标对应的域元素。

:::: definition 向量空间 Vector Space
非空集合 $V$ 配有向量加法与来自 $\mathbb F_q$ 的数乘，运算封闭并满足以下公理时，称为该域上的**向量空间 Vector Space**：

$$
\begin{gathered}
\boldsymbol u+\boldsymbol v=\boldsymbol v+\boldsymbol u,\\
(\boldsymbol u+\boldsymbol v)+\boldsymbol w=\boldsymbol u+(\boldsymbol v+\boldsymbol w),\\
\boldsymbol u+\boldsymbol0=\boldsymbol u,\qquad \boldsymbol u+(-\boldsymbol u)=\boldsymbol0,\\
a(\boldsymbol u+\boldsymbol v)=a\boldsymbol u+a\boldsymbol v,\\
(a+b)\boldsymbol u=a\boldsymbol u+b\boldsymbol u,\\
(ab)\boldsymbol u=a(b\boldsymbol u),\qquad 1\boldsymbol u=\boldsymbol u.
\end{gathered}
$$
::::

其中：

- $\boldsymbol u,\boldsymbol v,\boldsymbol w$：$V$ 中的任意向量；
- $a,b$：$\mathbb F_q$ 中的任意标量；
- $\boldsymbol0$：向量加法的单位元。

$\mathbb F_q^n$ 采用逐坐标运算，所有坐标均在 $\mathbb F_q$ 中计算。每个坐标有 $q$ 种取值，故空间中共有 $q^n$ 个向量。

:::: definition 标准基 Standard Basis
$\mathbb F_q^n$ 的**标准基 Standard Basis** 为 $\boldsymbol e_1,\ldots,\boldsymbol e_n$，其中 $\boldsymbol e_i$ 的第 $i$ 个坐标为 $1$，其余坐标为 $0$。
::::

---

### 4-1-2 子空间的封闭性 Closure of Subspaces

:::: definition 子空间 Subspace
采用母空间中相同加法与数乘、并且自身构成向量空间的非空子集，称为**子空间 Subspace**。
::::

对非空集合 $V\subseteq\mathbb F_q^n$，子空间判据为

$$
a\boldsymbol u+b\boldsymbol v\in V,
\qquad
\boldsymbol u,\boldsymbol v\in V,\quad a,b\in\mathbb F_q.
$$

该条件保证加法与数乘封闭；取 $a=b=0$ 可知零向量属于 $V$。其余向量空间公理由 $\mathbb F_q^n$ 继承。

在二元域中，标量只有 $0$ 与 $1$，因此对非空集合只需检查加法封闭：

$$
\boldsymbol u,\boldsymbol v\in V
\quad\Longrightarrow\quad
\boldsymbol u+\boldsymbol v\in V.
$$

取 $\boldsymbol u=\boldsymbol v$ 可得 $\boldsymbol0\in V$，乘以 $0$ 或 $1$ 的结果也留在 $V$ 内；非空条件保证了 $V$ 中至少存在一个向量以推得 $\boldsymbol0\in V$。

:::: stem L4-1-E1
给定 $V=\{000,012,021\}\subseteq\mathbb F_3^3$。判断它是否为子空间，并写出全部元素与向量 $012$ 的关系。
::::

:::: solution
集合可写为

$$
V=\left\{a(0,1,2)\colon a\in\mathbb F_3\right\}.
$$

任意两元素的**线性组合 Linear Combination** 仍是 $(0,1,2)$ 的标量倍数，因此 $V$ 是子空间。取 $a=0,1,2$ 分别得到 $000,012,021$，其中 $2(0,1,2)=(0,2,1)$ 按模 $3$ 逐坐标计算。
::::

## 4-2 张成空间、基与维数 Span, Bases and Dimension

### 4-2-1 线性生成与唯一表示 Linear Generation and Unique Representation

:::: definition 张成空间 Linear Span
集合 $S=\{\boldsymbol v_1,\ldots,\boldsymbol v_t\}\subseteq\mathbb F_q^n$ 的**张成空间 Linear Span** 是其全部线性组合构成的集合：

$$
\operatorname{span}(S)=\left\{\sum_{i=1}^{t}a_i\boldsymbol v_i\colon a_i\in\mathbb F_q\right\}.
$$

约定 $\operatorname{span}(\varnothing)=\{\boldsymbol0\}$。
::::

张成空间是包含 $S$ 的最小子空间。若 $S$ 已是子空间，则 $\operatorname{span}(S)=S$。

:::: definition 基与维数 Basis and Dimension
空间的一组**基 Basis** 是**线性无关 Linearly Independent** 且张成整个空间的向量组。基中向量的数量称为**维数 Dimension**，记作 $\dim V$。
::::

若 $\{\boldsymbol v_1,\ldots,\boldsymbol v_k\}$ 是 $V$ 的一组基，则每个向量有唯一表示

$$
\boldsymbol v=a_1\boldsymbol v_1+\cdots+a_k\boldsymbol v_k.
$$

系数与向量一一对应，每个系数各有 $q$ 种取值，故

$$
\operatorname{card}(V)=q^k,\qquad
\dim V=\log_q\operatorname{card}(V).
$$

其中：

- $k$：空间的维数；
- $a_i$：第 $i$ 个基向量的系数；
- $\operatorname{card}(V)$：空间中向量的数量。

---

### 4-2-2 生成集合中的相关性 Dependence in a Generating Set

二元集合 $\{000,110,011,101\}$ 可由 $110,011$ 生成，维数为 $2$。三元集合 $\{000,120,210\}$ 由向量 $120$ 生成，维数为 $1$。

:::: stem L4-1-E2
在 $\mathbb F_2^4$ 中取 $S=\{0001,1000,1001\}$。求 $\operatorname{span}(S)$，并给出它的基与维数。
::::

:::: solution
由于

$$
1001=0001+1000,
$$

第三个向量可由前两个线性表出，不增加维数。前两个向量线性无关，其全部 $4$ 种系数组合给出

$$
\operatorname{span}(S)=\{0000,0001,1000,1001\}.
$$

所以 $\{0001,1000\}$ 是一组基，维数为 $2$。生成集可能含有冗余向量，不能直接以生成集的大小作为维数。
::::

## 4-3 内积与正交补 Inner Product and Orthogonal Complement

### 4-3-1 有限域上的正交关系 Orthogonality over Finite Fields

:::: definition 欧氏内积与正交 Euclidean Inner Product and Orthogonality
对 $\boldsymbol u,\boldsymbol v\in\mathbb F_q^n$，**欧氏内积 Euclidean Inner Product** 定义为

$$
\boldsymbol u\cdot\boldsymbol v=\sum_{i=1}^{n}u_iv_i\in\mathbb F_q.
$$

当结果为 $0$ 时，称两向量**正交 Orthogonal**。
::::

有限域内积不具备实数欧氏内积的正定性，非零向量也可与自身正交。例如，在 $\mathbb F_2^5$ 中有 $11110\cdot11110=0$。

:::: stem L4-1-E3
在 $\mathbb F_2^4$ 中取 $\boldsymbol u=1111$、$\boldsymbol v=1110$ 与 $\boldsymbol w=1001$。求三组两两内积，并判断哪些向量正交。
::::

:::: solution
逐坐标相乘、求和并取模 $2$，得到

$$
\begin{aligned}
\boldsymbol u\cdot\boldsymbol v&=1+1+1=1,\\
\boldsymbol u\cdot\boldsymbol w&=1+1=0,\\
\boldsymbol v\cdot\boldsymbol w&=1.
\end{aligned}
$$

因此 $\boldsymbol u$ 与 $\boldsymbol w$ 正交，另外两组不正交。所有等式均在 $\mathbb F_2$ 中成立。
::::

---

### 4-3-2 正交补与约束方程 Orthogonal Complements and Constraint Equations

:::: definition 正交补 Orthogonal Complement
子空间 $V\subseteq\mathbb F_q^n$ 的**正交补 Orthogonal Complement** 为

$$
V^\perp=\left\{\boldsymbol x\in\mathbb F_q^n\colon
\boldsymbol x\cdot\boldsymbol v=0\ \text{对所有}\ \boldsymbol v\in V\right\}.
$$
::::

正交补本身也是子空间。若 $V$ 的一组基为 $\boldsymbol v_1,\ldots,\boldsymbol v_k$，只需检查 $\boldsymbol x$ 与这 $k$ 个基向量正交。

:::: stem L4-1-E4
设 $V=\{0000,0100,0001,0101\}\subseteq\mathbb F_2^4$。求 $V^\perp$，并比较两个空间的维数。
::::

:::: solution
取基 $\{0100,0001\}$，对 $\boldsymbol x=(x_1,x_2,x_3,x_4)$，正交条件为

$$
\boldsymbol x\cdot0100=x_2=0,\qquad
\boldsymbol x\cdot0001=x_4=0.
$$

$x_1,x_3$ 可独立取 $0$ 或 $1$，所以

$$
V^\perp=\{0000,0010,1000,1010\}.
$$

两个空间均含 $4$ 个向量，维数均为 $2$，两者维数之和等于全空间 $\mathbb F_2^4$ 的维数 $4$。
::::

---

### 4-3-3 正交补的维数 Dimension of an Orthogonal Complement

将 $V$ 的 $k$ 个基向量按行组成矩阵 $A$，则 $V^\perp$ 是齐次方程组 $A\boldsymbol x^{\mathsf T}=\boldsymbol0$ 的解空间。$A$ 的行线性无关，因此方程组有 $n-k$ 个自由变量：

$$
\dim V^\perp=n-k,\qquad
\boxed{\dim V+\dim V^\perp=n}.
$$

该关系不要求 $V\cap V^\perp=\{\boldsymbol0\}$。例如，在 $\mathbb F_2^4$ 中，$V=\{0000,1100,0011,1111\}$ 满足 $V=V^\perp$，此时 $V\cap V^\perp=V$。

## 4-4 线性码参数与对偶码 Parameters and Dual Codes

### 4-4-1 线性码的大小与码率 Size and Rate of a Linear Code

:::: definition 线性码 Linear Code
$\mathbb F_q^n$ 的 $k$ 维子空间称为 $q$ 元 $[n,k]$ **线性码 Linear Code**。若**最小距离 Minimum Distance** 为 $d$，记为 $[n,k,d]_q$；下标 $q$ 明确时可省略。
::::

由子空间的大小公式，**码字 Codeword** 数量为 $M=q^k$。

:::: definition 码率 Code Rate
**码率 Code Rate** 表示每个发送符号携带的信息符号数：

$$
R=\frac{\log_q M}{n}.
$$
::::

在线性码中，代入 $M=q^k$ 得 $R=k/n$，其中 $M$ 为码字数，$k$ 为线性码的维数。

注意区分一般分组码记号 $(n,M,d)$ 与线性码记号 $[n,k,d]$：前者第二个参数为码字数 $M$，后者为维数 $k$。全空间 $\mathbb F_q^n$ 本身构成 $[n,n,1]_q$ 码。

:::: definition 重复码 Repetition Code
所有坐标均取同一符号的码称为**重复码 Repetition Code**：

$$
C=\{(a,a,\ldots,a)\colon a\in\mathbb F_q\}.
$$
::::

该码由全 $1$ 向量生成，维数为 $1$。任意两个不同码字在全部 $n$ 个坐标上均不同，因而参数为 $[n,1,n]_q$。

---

### 4-4-2 对偶码与二次对偶 Dual Codes and Double Duals

:::: definition 对偶码 Dual Code
线性码 $C$ 的**对偶码 Dual Code** 是其在 $\mathbb F_q^n$ 中的正交补，记为 $C^\perp$。
::::

若 $C$ 是 $[n,k]_q$ 码，则

$$
\dim C^\perp=n-k,\qquad
\operatorname{card}(C^\perp)=q^{n-k}.
$$

任意 $\boldsymbol c\in C$ 都与 $C^\perp$ 中所有向量正交，故 $C\subseteq(C^\perp)^\perp$。两侧维数同为 $k$，所以

$$
(C^\perp)^\perp=C.
$$

:::: stem L4-1-E5
设三元码 $C=\{(0,a,b)\colon a,b\in\mathbb F_3\}$。求其大小、维数与对偶码。
::::

:::: solution
$a,b$ 各有三种取值，因此码含九个码字，维数为 $2$，可取基 $010$ 与 $001$。向量 $\boldsymbol x$ 同时与两者正交，要求 $x_2=x_3=0$，所以

$$
C^\perp=\{000,100,200\},\qquad \dim C^\perp=1.
$$

两者维数满足 $2+1=3$，且 $\operatorname{card}(C^\perp)=3^1=3$，与直接枚举结果一致。
::::

## 4-5 自正交码与自对偶码 Self-Orthogonal and Self-Dual Codes

### 4-5-1 包含关系与维数 Inclusion and Dimension

:::: definition 自正交码与自对偶码 Self-Orthogonal and Self-Dual Codes
若 $C\subseteq C^\perp$，称 $C$ 为**自正交码 Self-Orthogonal Code**。若 $C=C^\perp$，称其为**自对偶码 Self-Dual Code**。
::::

由维数的单调性，

$$
C\subseteq C^\perp
\quad\Longrightarrow\quad k\le n-k
\quad\Longrightarrow\quad k\le\frac n2.
$$

自对偶码必满足 $k=n/2$，因此码长 $n$ 必为偶数；但仅满足码长与维数关系尚不足够，还须验证正交条件。

---

### 4-5-2 自对偶判定 Self-Duality Test

:::: stem L4-1-E6
给定二元码

$$
C=\operatorname{span}\{1010,0101\}
=\{0000,1010,0101,1111\}.
$$

判断它是否为自对偶码。
::::

:::: solution
两个基向量均含两个非零坐标，且非零位置互不重叠，故各自与自身及彼此的内积均为零：

$$
1010\cdot1010=0,\qquad
0101\cdot0101=0,\qquad
1010\cdot0101=0.
$$

由内积的双线性性，$C\subseteq C^\perp$。两侧维数均为 $2$，故 $C=C^\perp$。
::::

## 4-6 汉明重量与最小距离 Hamming Weight and Minimum Distance

### 4-6-1 重量与距离的联系 Relation between Weight and Distance

:::: definition 汉明重量 Hamming Weight
**汉明重量 Hamming Weight** 是向量中非零坐标的数量：

$$
\operatorname{wt}(\boldsymbol x)=\sum_{i=1}^{n}\operatorname{wt}(x_i),
\qquad
\operatorname{wt}(x_i)=
\begin{cases}
1,&x_i\ne0,\\
0,&x_i=0.
\end{cases}
$$
::::

**汉明距离 Hamming Distance** 计数两个向量中不同的坐标，而 $x_i-y_i\ne0$ 恰好等价于 $x_i\ne y_i$。因此

$$
d_{\mathrm H}(\boldsymbol x,\boldsymbol y)
=\operatorname{wt}(\boldsymbol x-\boldsymbol y).
$$

对二元向量，减法与加法相同，故 $d_{\mathrm H}(\boldsymbol x,\boldsymbol y)=\operatorname{wt}(\boldsymbol x+\boldsymbol y)$。非二元情形仍需使用差向量。

---

### 4-6-2 重量恒等式与不等式 Weight Identities and Inequalities

:::: definition 逐坐标乘积 Componentwise Product
两个等长向量的**逐坐标乘积 Componentwise Product** 定义为

$$
\boldsymbol x\star\boldsymbol y=(x_1y_1,\ldots,x_ny_n).
$$
::::

对二元向量，同时为 $1$ 的坐标在两个重量中各计数一次，但相加后变为 $0$。因此

$$
\operatorname{wt}(\boldsymbol x+\boldsymbol y)
=\operatorname{wt}(\boldsymbol x)+\operatorname{wt}(\boldsymbol y)
-2\operatorname{wt}(\boldsymbol x\star\boldsymbol y).
$$

其中重量与系数 $2$ 按普通整数计算，向量加法在 $\mathbb F_2$ 中进行。由非零坐标的包含关系，对任意有限域还有

$$
\operatorname{wt}(\boldsymbol x+\boldsymbol y)
\le\operatorname{wt}(\boldsymbol x)+\operatorname{wt}(\boldsymbol y).
$$

再对 $\boldsymbol x=(\boldsymbol x+\boldsymbol y)-\boldsymbol y$ 使用同一不等式，并交换 $\boldsymbol x,\boldsymbol y$，可得

$$
\lvert\operatorname{wt}(\boldsymbol x)-\operatorname{wt}(\boldsymbol y)\rvert
\le\operatorname{wt}(\boldsymbol x+\boldsymbol y).
$$

---

### 4-6-3 线性码的最小非零重量 Minimum Nonzero Weight of a Linear Code

:::: definition 最小非零重量 Minimum Nonzero Weight
对含有非零码字的码 $C$，**最小非零重量 Minimum Nonzero Weight** 为

$$
w_{\min}(C)=\min_{\boldsymbol c\in C\setminus\{\boldsymbol0\}}
\operatorname{wt}(\boldsymbol c).
$$
::::

线性码中任意两个不同码字的差仍是非零码字，故它们的距离不小于 $w_{\min}(C)$。将达到最小重量的码字与零码字比较，又可得到距离 $w_{\min}(C)$，所以

$$
\boxed{d_{\min}(C)=w_{\min}(C)}.
$$

例如，$C=\{0000,1000,0100,1100\}$ 的三个非零重量为 $1,1,2$，故 $d_{\min}(C)=1$。求最小值时必须排除零码字，否则结果恒为零。

:::: stem L4-1-E7
在 $\mathbb F_2^3$ 中取 $S=\{000,111,010\}$，令 $C=\operatorname{span}(S)$。求 $C$ 的维数与最小距离，并判断它们能否分别由 $S$ 的大小和 $S$ 中向量的最小重量直接得到。
::::

:::: solution
零向量不影响张成空间，$111$ 与 $010$ 线性无关，所以

$$
C=\{000,111,010,101\},\qquad \dim C=2.
$$

非零码字重量分别为 $3,1,2$，故最小距离为 $1$。而 $S$ 含有 $3$ 个向量且最小重量为 $0$，因此不能直接用生成集的大小和最小重量代替码的维数与最小距离。
::::

> [!NOTE]
> 即使生成集是一组基，也不能仅比较基向量的重量。例如，$110$ 与 $111$ 的重量分别为 $2$ 和 $3$，但两者之和 $001$ 的重量为 $1$。

## 4-7 有限域上的消元 Gaussian Elimination over Finite Fields

### 4-7-1 行变换与阶梯形 Row Operations and Echelon Forms

:::: definition 初等行变换 Elementary Row Operation
**初等行变换 Elementary Row Operation** 包括以下操作：

- 交换两行；
- 用非零标量乘一行；
- 把另一行的标量倍数加到某行。

可通过这些操作相互转化的矩阵称为**行等价 Row Equivalent**。
::::

三种操作均可逆，不改变矩阵的行空间。消元涉及除法时须乘以域内乘法逆元，而非作实数除法。

:::: definition 行阶梯形与简化行阶梯形 Row Echelon Form and Reduced Row Echelon Form
**行阶梯形 Row Echelon Form，REF** 要求所有非零行位于零行之前，且各非零行的主元（首个非零元素）列号随行号严格递增。**简化行阶梯形 Reduced Row Echelon Form，RREF** 进一步要求每个主元为 $1$，且主元所在列的其余元素均为 $0$。
::::

任意有限域矩阵都可通过初等行变换化为 REF 或 RREF。给定矩阵的 RREF 唯一，但 REF 可以不同。

---

### 4-7-2 用消元求码的基 Finding a Code Basis by Elimination

若码由有限集合 $S$ 生成，将向量逐行写入矩阵 $A$，再对 $A$ 做**高斯消元 Gaussian Elimination**。所得阶梯形的非零行线性无关，且仍张成原码，因此构成一组基。

:::: stem L4-1-E8
在 $\mathbb F_3$ 中给定

$$
S=\{12101,20110,01122,11010\},\qquad C=\operatorname{span}(S).
$$

用初等行变换求 $C$ 的一组基，并求其维数与码字数量。
::::

:::: solution
将向量逐行写入矩阵，执行 $R_2\leftarrow R_2-2R_1$ 与 $R_4\leftarrow R_4-R_1$：

$$
A=
\begin{bmatrix}
1&2&1&0&1\\
2&0&1&1&0\\
0&1&1&2&2\\
1&1&0&1&0
\end{bmatrix}
\longrightarrow
\begin{bmatrix}
1&2&1&0&1\\
0&2&2&1&1\\
0&1&1&2&2\\
0&2&2&1&2
\end{bmatrix}.
$$

用第三行消去第二行和第四行的第二个坐标，再将非零行移到前面，可得

$$
A\sim
\begin{bmatrix}
1&2&1&0&1\\
0&1&1&2&2\\
0&0&0&0&1\\
0&0&0&0&0
\end{bmatrix}.
$$

所以 $\{12101,01122,00001\}$ 是一组基，$\dim C=3$，码字数为 $3^3=27$。
::::

![alt text](<Lecture 4-1.attachments/ternary-row-echelon-reduction.png>)

## 4-8 线性判定与码空间运算 Linearity Tests and Code-Space Operations

### 4-8-1 不同域上的线性判定 Linearity over Different Fields

:::: stem L4-1-E9
对 $n>1$，定义

$$
C_q=\left\{(a_1,\ldots,a_n)\in\mathbb F_q^n\colon
\sum_{i=1}^{n}a_i^{\,i}=0\right\}.
$$

分别判断 $q=2$ 与 $q=3$ 时该码是否线性；若线性，求其维数与大小。
::::

:::: solution
在 $\mathbb F_2$ 中，任意 $a\in\{0,1\}$ 与正整数 $i$ 均满足 $a^i=a$。约束因此化为线性方程

$$
\sum_{i=1}^{n}a_i=0.
$$

前 $n-1$ 个坐标可独立选取，最后一个坐标由约束确定。因此 $C_2$ 的维数为 $n-1$，大小为 $2^{n-1}$。

在 $\mathbb F_3$ 中，$(2,1,0,\ldots,0)$ 满足 $2+1^2=0$，但乘以 $2$ 后得到 $(1,2,0,\ldots,0)$，在 $\mathbb F_3$ 中有

$$
1+2^2=2\ne0.
$$

所以 $C_3$ 对数乘不封闭，不是线性码。同一形式的约束在不同域上可能呈现不同线性性，须结合所在域的运算规则检验。
::::

---

### 4-8-2 交集、并集与码的和 Intersections, Unions and Sums of Codes

:::: stem L4-1-E10
判断以下命题是否成立，并说明理由：

1. 存在含有 $36$ 个元素的二元向量空间；
2. 同一码长、同一域上的两个线性码，其交集仍为线性码；
3. 同一码长、同一域上的两个线性码，其并集仍为线性码。
::::

:::: solution
二元向量空间的大小必须是 $2$ 的整数次幂，$36$ 不满足这一条件，所以第一条不成立。交集包含零向量，且对任意线性组合封闭，所以第二条成立。

取 $C=\{000,100\}$、$D=\{000,010\}$。它们都是线性码，但

$$
100+010=110\notin C\cup D,
$$

因此并集不一定线性，第三条不成立。线性码的交集仍为线性码，但并集一般不满足加法封闭。
::::

:::: definition 码空间的和 Sum of Code Spaces
同一域、同一码长的线性码 $C,D$，其**和 Sum** 定义为

$$
C+D=\{\boldsymbol c+\boldsymbol d\colon
\boldsymbol c\in C,\ \boldsymbol d\in D\}.
$$
::::

任意两个和向量的线性组合可以写为

$$
a(\boldsymbol c_1+\boldsymbol d_1)+b(\boldsymbol c_2+\boldsymbol d_2)
=(a\boldsymbol c_1+b\boldsymbol c_2)+(a\boldsymbol d_1+b\boldsymbol d_2).
$$

右侧两项分别属于 $C$ 和 $D$，因此 $C+D$ 是包含 $C$ 与 $D$ 的线性码。

---

### 4-8-3 对偶运算与包含关系 Duality and Inclusion

若 $C\subseteq D$，任何与 $D$ 中所有向量正交的向量，也与 $C$ 中所有向量正交。因此

$$
C\subseteq D\quad\Longrightarrow\quad D^\perp\subseteq C^\perp.
$$

:::: stem L4-1-E11
设 $C,D$ 为同一有限域上、具有相同码长的线性码。证明

$$
(C+D)^\perp=C^\perp\cap D^\perp.
$$
::::

:::: solution
由于 $C,D\subseteq C+D$，对偶运算使包含关系反向，故

$$
(C+D)^\perp\subseteq C^\perp\cap D^\perp.
$$

反过来，若 $\boldsymbol x\in C^\perp\cap D^\perp$，则它同时与 $C$、$D$ 中的向量正交。对任意 $\boldsymbol c\in C$、$\boldsymbol d\in D$，有

$$
\boldsymbol x\cdot(\boldsymbol c+\boldsymbol d)
=\boldsymbol x\cdot\boldsymbol c+\boldsymbol x\cdot\boldsymbol d=0.
$$

故 $\boldsymbol x\in(C+D)^\perp$，即 $C^\perp\cap D^\perp\subseteq(C+D)^\perp$。结合双向包含关系，等式成立。
::::
