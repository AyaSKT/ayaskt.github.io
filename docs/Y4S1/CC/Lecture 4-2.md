---
lastUpdated: 2026-11-06T17:23:31+08:00
---

# 4-2 Generator Matrices, Parity-Check Matrices and Equivalent Codes

## 章节目录

- [4-9 生成矩阵与校验矩阵 Generator and Parity-Check Matrices](#_4-9-生成矩阵与校验矩阵-generator-and-parity-check-matrices)
  - [4-9-1 生成矩阵 Generator Matrix](#_4-9-1-生成矩阵-generator-matrix)
  - [4-9-2 对偶码与校验矩阵 Dual Code and Parity-Check Matrix](#_4-9-2-对偶码与校验矩阵-dual-code-and-parity-check-matrix)
- [4-10 正交关系与码字判定 Orthogonality and Membership Tests](#_4-10-正交关系与码字判定-orthogonality-and-membership-tests)
  - [4-10-1 成员判定 Membership Tests](#_4-10-1-成员判定-membership-tests)
  - [4-10-2 矩阵正交关系 Matrix Orthogonality](#_4-10-2-矩阵正交关系-matrix-orthogonality)
- [4-11 由矩阵确定最小距离 Minimum Distance from Matrices](#_4-11-由矩阵确定最小距离-minimum-distance-from-matrices)
  - [4-11-1 校验矩阵的列相关性 Column Dependence of the Parity-Check Matrix](#_4-11-1-校验矩阵的列相关性-column-dependence-of-the-parity-check-matrix)
  - [4-11-2 生成矩阵的子矩阵秩 Ranks of Generator Submatrices](#_4-11-2-生成矩阵的子矩阵秩-ranks-of-generator-submatrices)
- [4-12 标准形与系统码 Standard Form and Systematic Codes](#_4-12-标准形与系统码-standard-form-and-systematic-codes)
  - [4-12-1 标准形与信息符号 Standard Form and Information Symbols](#_4-12-1-标准形与信息符号-standard-form-and-information-symbols)
  - [4-12-2 标准形校验矩阵 Standard-Form Parity-Check Matrix](#_4-12-2-标准形校验矩阵-standard-form-parity-check-matrix)
- [4-13 线性码的等价 Equivalence of Linear Codes](#_4-13-线性码的等价-equivalence-of-linear-codes)
  - [4-13-1 等价变换 Equivalent Transformations](#_4-13-1-等价变换-equivalent-transformations)
  - [4-13-2 行变换与列变换 Row and Column Operations](#_4-13-2-行变换与列变换-row-and-column-operations)
- [4-14 标准形的坐标条件 Coordinate Conditions for Standard Form](#_4-14-标准形的坐标条件-coordinate-conditions-for-standard-form)
  - [4-14-1 固定坐标顺序的限制 Restrictions from Fixed Coordinate Order](#_4-14-1-固定坐标顺序的限制-restrictions-from-fixed-coordinate-order)
  - [4-14-2 选列与标准化 Column Selection and Standardization](#_4-14-2-选列与标准化-column-selection-and-standardization)
- [4-15 重量奇偶性与码的计数 Weight Parity and Counting Codes](#_4-15-重量奇偶性与码的计数-weight-parity-and-counting-codes)
  - [4-15-1 重量奇偶性 Weight Parity](#_4-15-1-重量奇偶性-weight-parity)
  - [4-15-2 单校验码的计数 Counting Single-Parity-Check Codes](#_4-15-2-单校验码的计数-counting-single-parity-check-codes)

## 4-9 生成矩阵与校验矩阵 Generator and Parity-Check Matrices

### 4-9-1 生成矩阵 Generator Matrix

设 $C$ 是**有限域 Finite Field** $\mathbb F_q$ 上的 $[n,k]$ **线性码 Linear Code**，向量均写成行向量。

其中：

- $n$：**码长 Length**；
- $k$：**维数 Dimension**。

:::: definition 生成矩阵 Generator Matrix

**生成矩阵 Generator Matrix** 的行向量构成 $C$ 的一组基 $\boldsymbol g_1,\ldots,\boldsymbol g_k$：

$$
G=\begin{bmatrix}
\boldsymbol g_1\\
\vdots\\
\boldsymbol g_k
\end{bmatrix}\in\mathbb F_q^{k\times n},
\qquad
C=\left\{\boldsymbol uG:\boldsymbol u\in\mathbb F_q^k\right\}.
$$

::::

生成矩阵的**秩 Rank** 满足 $\operatorname{rank}G=k$，因此 $\boldsymbol u\mapsto\boldsymbol uG$ 是单射，**码字 Codeword** 数为 $q^k$。同一码可以选择不同的基，所以生成矩阵通常不唯一。

---

### 4-9-2 对偶码与校验矩阵 Dual Code and Parity-Check Matrix

:::: definition 对偶码 Dual Code

**对偶码 Dual Code** 定义为

$$
C^\perp=
\left\{\boldsymbol v\in\mathbb F_q^n:
\boldsymbol v\boldsymbol c^{\mathsf T}=0\text{，对所有 }\boldsymbol c\in C\right\}.
$$

::::

对偶码满足 $\dim C^\perp=n-k$。

:::: definition 校验矩阵 Parity-Check Matrix

**校验矩阵 Parity-Check Matrix** $H$ 的行向量构成 $C^\perp$ 的一组基：

$$
H\in\mathbb F_q^{(n-k)\times n},
\qquad \operatorname{rank}H=n-k.
$$

::::

判断一个 $k\times n$ 矩阵是否为 $[n,k]$ 码 $C$ 的生成矩阵，只需确认其各行均属于 $C$ 且**线性无关 Linearly Independent**。类似地，判定校验矩阵除验证正交关系外，还必须确认其满行秩。

## 4-10 正交关系与码字判定 Orthogonality and Membership Tests

### 4-10-1 成员判定 Membership Tests

向量与 $C$ 的每个基向量正交，就与 $C$ 的全部码字正交。因此

$$
\boldsymbol v\in C^\perp
\iff \boldsymbol vG^{\mathsf T}=\boldsymbol0,
\qquad
\boldsymbol c\in C
\iff \boldsymbol cH^{\mathsf T}=\boldsymbol0.
$$

第一式由线性性直接得到：若 $\boldsymbol v\boldsymbol g_i^{\mathsf T}=0$，则对任意 $\boldsymbol c=\sum_i u_i\boldsymbol g_i$，有 $\boldsymbol v\boldsymbol c^{\mathsf T}=\sum_i u_i\boldsymbol v\boldsymbol g_i^{\mathsf T}=0$；第二式再利用 $(C^\perp)^\perp=C$ 导出。

---

### 4-10-2 矩阵正交关系 Matrix Orthogonality

矩阵形式为

$$
GH^{\mathsf T}=0,
\qquad HG^{\mathsf T}=0.
$$

若一个 $(n-k)\times n$ 矩阵 $H$ 满行秩且满足 $HG^{\mathsf T}=0$，则其**行空间 Row Space** 包含于 $C^\perp$，两者维数又同为 $n-k$，故其行空间恰为 $C^\perp$。

:::: stem L4-2-E1

设三元线性码 $C$ 的生成矩阵为

$$
G=\begin{bmatrix}
1&2&1&0&1\\
0&1&1&2&2\\
0&0&0&0&1
\end{bmatrix}.
$$

判断 $\boldsymbol v_1=(1,1,0,1,0)$ 与 $\boldsymbol v_2=(1,1,0,0,2)$ 是否属于 $C^\perp$。

::::

:::: solution

对 $\boldsymbol v_1=(1,1,0,1,0)$，有

$$
\boldsymbol v_1G^{\mathsf T}
=(1+2,\;1+2,\;0)=(0,0,0),
$$

故 $\boldsymbol v_1\in C^\perp$。对 $\boldsymbol v_2=(1,1,0,0,2)$，有

$$
\boldsymbol v_2G^{\mathsf T}
=(1+2+2,\;1+4,\;2)=(2,2,2),
$$

因此 $\boldsymbol v_2\notin C^\perp$（以上运算均在 $\mathbb F_3$ 中按模 $3$ 进行）。

::::

## 4-11 由矩阵确定最小距离 Minimum Distance from Matrices

### 4-11-1 校验矩阵的列相关性 Column Dependence of the Parity-Check Matrix

:::: definition 汉明重量 Hamming Weight

**汉明重量 Hamming Weight** $\operatorname{wt}(\boldsymbol c)$ 是 $\boldsymbol c$ 中非零坐标的个数。

::::

线性码的**最小距离 Minimum Distance** 等于非零码字的最小重量：

$$
d(C)=\min_{\boldsymbol c\in C\setminus\{\boldsymbol0\}}
\operatorname{wt}(\boldsymbol c).
$$

将校验矩阵按列写成 $H=[\boldsymbol h_1\;\cdots\;\boldsymbol h_n]$，码字条件等价于

$$
\sum_{j=1}^n c_j\boldsymbol h_j=\boldsymbol0.
$$

重量为 $w$ 的非零码字对应 $H$ 中 $w$ 列的一个非平凡线性关系；反之，若 $H$ 中有 $w$ 列**线性相关 Linearly Dependent**，则存在重量至多为 $w$ 的非零码字。因此，$d(C)$ 等于 $H$ 中线性相关列组的最小列数。

在 $1\leq d\leq n$ 的范围内，

$$
\begin{aligned}
d(C)\geq d
&\iff H\text{ 的任意 }d-1\text{ 列线性无关},\\
d(C)\leq d
&\iff H\text{ 中存在 }d\text{ 列线性相关}.
\end{aligned}
$$

两条同时成立时，$d(C)=d$。

在二元码中，零列对应重量为 $1$ 的码字，两列相同对应重量为 $2$ 的码字；对一般 $q$ 元码，任意两列只要成非零比例即线性相关，不能仅检查两列是否相等。

:::: stem L4-2-E2

设

$$
H=\begin{bmatrix}
1&0&1&0&0\\
1&1&0&1&0\\
0&1&0&0&1
\end{bmatrix}\in\mathbb F_2^{3\times5}.
$$

求对应二元线性码的参数 $[n,k,d]$。

::::

:::: solution

各列均非零且互不相同，故任意两列线性无关；第 $1$、$3$、$4$ 列满足

$$
\boldsymbol h_1+\boldsymbol h_3+\boldsymbol h_4=\boldsymbol0.
$$

因此 $d(C)=3$。矩阵秩为 $3$，码的参数为 $[5,2,3]$。

::::

---

### 4-11-2 生成矩阵的子矩阵秩 Ranks of Generator Submatrices

生成矩阵也有对应的距离判据。若 $G_J$ 表示保留列集合 $J$ 后的子矩阵，则

$$
\begin{aligned}
d(C)\geq d
&\iff \operatorname{rank}G_J=k
\quad\text{对所有满足 }\lvert J\rvert=n-d+1\text{ 的 }J,\\
d(C)\leq d
&\iff \text{存在 }J\text{，使 }\lvert J\rvert=n-d
\text{ 且 }\operatorname{rank}G_J<k.
\end{aligned}
$$

若某个 $G_J$ 不满行秩，就存在非零 $\boldsymbol u$ 使 $\boldsymbol uG_J=0$，相应码字至少在 $J$ 的全部位置为零。反过来，重量至多为 $d$ 的非零码字至少有 $n-d$ 个零坐标，这些列组成的子矩阵不能满行秩。

## 4-12 标准形与系统码 Standard Form and Systematic Codes

### 4-12-1 标准形与信息符号 Standard Form and Information Symbols

:::: definition 标准形 Standard Form

生成矩阵的**标准形 Standard Form** 为

$$
G=\begin{bmatrix}I_k&X\end{bmatrix},
\qquad X\in\mathbb F_q^{k\times(n-k)}.
$$

::::

:::: definition 系统编码 Systematic Encoding

**系统编码 Systematic Encoding** 将信息向量直接保留在码字的固定坐标中。标准形生成矩阵给出

$$
\boldsymbol uG=(\boldsymbol u,\boldsymbol uX).
$$

::::

---

### 4-12-2 标准形校验矩阵 Standard-Form Parity-Check Matrix

对应的标准形校验矩阵为

$$
H=\begin{bmatrix}-X^{\mathsf T}&I_{n-k}\end{bmatrix}.
$$

其右侧包含单位矩阵 $I_{n-k}$，故行秩为 $n-k$，且满足

$$
GH^{\mathsf T}
=\begin{bmatrix}I_k&X\end{bmatrix}
\begin{bmatrix}-X\\I_{n-k}\end{bmatrix}
=-X+X=0.
$$

在 $\mathbb F_2$ 中有 $-X^{\mathsf T}=X^{\mathsf T}$；在奇特征有限域上，负号不可省略。

:::: stem L4-2-E3

给定二元码的生成集合

$$
S=\{11101,\;10110,\;01011,\;11010\},
\qquad C=\operatorname{span}_{\mathbb F_2}S.
$$

求 $C$ 的生成矩阵、校验矩阵和参数 $[n,k,d]$。

::::

:::: solution

将这些向量排成矩阵，并在 $\mathbb F_2$ 上做**高斯消元 Gaussian Elimination**，其**简化行阶梯形 Reduced Row Echelon Form，RREF** 为

$$
\begin{bmatrix}
1&1&1&0&1\\
1&0&1&1&0\\
0&1&0&1&1\\
1&1&0&1&0
\end{bmatrix}
\longrightarrow
\begin{bmatrix}
1&0&0&0&1\\
0&1&0&1&1\\
0&0&1&1&1\\
0&0&0&0&0
\end{bmatrix}.
$$

去掉零行后得到

$$
G=\begin{bmatrix}
1&0&0&0&1\\
0&1&0&1&1\\
0&0&1&1&1
\end{bmatrix},
\qquad
H=\begin{bmatrix}
0&1&1&1&0\\
1&1&1&0&1
\end{bmatrix}.
$$

此时 $GH^{\mathsf T}=0$，且 $\operatorname{rank}G=3$、$\operatorname{rank}H=2$。$H$ 没有零列，但第 $1$、$5$ 列相同，故 $d(C)=2$，码的参数为 $[5,3,2]$。

::::

![alt text](<Lecture 4-2.attachments/generator-row-reduction.png>)

## 4-13 线性码的等价 Equivalence of Linear Codes

### 4-13-1 等价变换 Equivalent Transformations

:::: definition 等价码 Equivalent Code

对所有码字同时进行**坐标置换 Coordinate Permutation**，或将某个固定坐标乘以非零域元素，得到的码称为原码的**等价码 Equivalent Code**。

::::

这些操作是可逆线性变换，并保持任意两向量之间的**汉明距离 Hamming Distance**，所以保持 $n$、$k$ 和 $d$。

---

### 4-13-2 行变换与列变换 Row and Column Operations

生成矩阵的行变换与列变换对码产生不同影响：

| 矩阵操作 | 对码的影响 |
| --- | --- |
| 可逆初等行变换 | 改变基，码字集合不变 |
| 交换两列 | 对所有码字交换相应坐标，得到等价码 |
| 某列乘非零常数 | 对相应坐标缩放，得到等价码 |
| 将一列加到另一列 | 一般不保持汉明距离 |

由于 $\mathbb F_2$ 的非零元素只有 $1$，二元线性码的等价变换仅涉及坐标置换。一般的初等列变换（如列相加）虽保持维数，但未必保持最小距离。

:::: stem L4-2-E4

对二元码 $C_1=\{0000,0101,0010,0111\}$，按 $(2,4,1,3)$ 重排坐标。对三元码 $C_2=\{000,011,022\}$，先交换前两个坐标，再把第三个坐标乘以 $2$，分别求变换后的码。

::::

:::: solution

二元码按指定顺序重排后得到

$$
C_1'=\{0000,1100,0001,1101\}.
$$

三元码中的两个非零码字变换为

$$
011\mapsto101\mapsto102,
\qquad
022\mapsto202\mapsto201,
$$

故 $C_2'=\{000,102,201\}$。这些变换都保持码字间距离。

::::

## 4-14 标准形的坐标条件 Coordinate Conditions for Standard Form

### 4-14-1 固定坐标顺序的限制 Restrictions from Fixed Coordinate Order

固定坐标顺序时，生成矩阵未必能仅靠行变换写成 $[I_k\;X]$。例如

$$
C=\{000,001,100,101\}
$$

的第二个坐标恒为零，任何生成矩阵的第二列都为零，因而前两列不可能组成 $I_2$。

---

### 4-14-2 选列与标准化 Column Selection and Standardization

满行秩矩阵 $G$ 总能选出 $k$ 个线性无关列。先把这些列移到最前，再对左侧可逆子矩阵做行变换，就能得到一个等价码的标准形生成矩阵。

若置换后 $GP=[A\;B]$，其中 $A$ 可逆，则

$$
A^{-1}GP=\begin{bmatrix}I_k&A^{-1}B\end{bmatrix}.
$$

对于上面的三位码，交换第二、第三个坐标得到 $C'=\{000,010,100,110\}$，其生成矩阵可以取为

$$
G'=\begin{bmatrix}1&0&0\\0&1&0\end{bmatrix}.
$$

另一个例子为

$$
G=\begin{bmatrix}
1&1&0&0&0&0&1\\
0&0&1&0&0&1&1\\
0&0&0&1&0&0&1
\end{bmatrix}.
$$

按列序 $(1,3,4,2,5,6,7)$ 重排列后，前三列构成单位矩阵：

$$
G'=\begin{bmatrix}
1&0&0&1&0&0&1\\
0&1&0&0&0&1&1\\
0&0&1&0&0&0&1
\end{bmatrix}.
$$

## 4-15 重量奇偶性与码的计数 Weight Parity and Counting Codes

### 4-15-1 重量奇偶性 Weight Parity

:::: definition 重量奇偶性 Weight Parity

二元向量的**重量奇偶性 Weight Parity** 由下式给出：

$$
p(\boldsymbol c)=\sum_{i=1}^n c_i\in\mathbb F_2.
$$

::::

由线性性，$p(\boldsymbol x+\boldsymbol y)=p(\boldsymbol x)+p(\boldsymbol y)$。两向量重量奇偶性相同时，其和为偶重量；不同时，其和为奇重量。

对二元 $[n,k]$ 线性码 $C$，若 $p$ 在 $C$ 上恒为零，则全部码字均为偶重量；否则线性映射 $p:C\to\mathbb F_2$ 为满射，偶重量码字构成其 $k-1$ 维的核，故偶重量与奇重量码字各有 $2^{k-1}$ 个。

---

### 4-15-2 单校验码的计数 Counting Single-Parity-Check Codes

:::: stem L4-2-E5

设 $n\geq2$，$q$ 为素数。在固定的 $n$ 个坐标上，求 $\mathbb F_q$ 上不同的 $[n,n-1,2]$ 线性码的个数。

::::

:::: solution

每个 $[n,n-1,2]$ 码都有一行校验矩阵

$$
H=\begin{bmatrix}h_1&\cdots&h_n\end{bmatrix},
\qquad h_i\neq0.
$$

无零列保证了 $d\ge2$，而单行矩阵的任意两列必线性相关，故 $d=2$。各分量均非零的向量共有 $(q-1)^n$ 个，同一码对应的校验向量恰好相差一个非零标量倍，因此不同码的个数为

$$
\frac{(q-1)^n}{q-1}=(q-1)^{n-1}.
$$

此处按固定坐标位置计数，未将等价码合并。

::::

> [!NOTE]
> 同一证明对任意素数幂 $q$ 仍成立，因为只用到了有限域的非零倍数关系。
