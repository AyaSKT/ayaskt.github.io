---
lastUpdated: 2026-11-06T17:27:10+08:00
---

# 5-1 Bounds and Classical Codes

**码的界 Code Bounds** 刻画码长、码字数与最小距离之间的制约关系：固定码长与最小距离时，上界限制码字数的最大可能值，下界给出码的存在性保证。

## 章节目录

- [5-1 最优码问题 Optimal Code Problem](#_5-1-最优码问题-optimal-code-problem)
  - [5-1-1 最优码字数 Optimal Code Size](#_5-1-1-最优码字数-optimal-code-size)
  - [5-1-2 边界参数与码率 Extreme Parameters and Code Rate](#_5-1-2-边界参数与码率-extreme-parameters-and-code-rate)
- [5-2 扩展码与奇偶性 Extended Codes and Parity](#_5-2-扩展码与奇偶性-extended-codes-and-parity)
  - [5-2-1 扩展构造 Extension](#_5-2-1-扩展构造-extension)
  - [5-2-2 二元码的奇偶性 Parity of Binary Codes](#_5-2-2-二元码的奇偶性-parity-of-binary-codes)
- [5-3 汉明球与覆盖下界 Hamming Balls and the Covering Bound](#_5-3-汉明球与覆盖下界-hamming-balls-and-the-covering-bound)
  - [5-3-1 汉明球及其大小 Hamming Balls and Their Size](#_5-3-1-汉明球及其大小-hamming-balls-and-their-size)
  - [5-3-2 球覆盖下界 Sphere-Covering Lower Bound](#_5-3-2-球覆盖下界-sphere-covering-lower-bound)
- [5-4 吉尔伯特–瓦尔沙莫夫界 Gilbert-Varshamov Bound](#_5-4-吉尔伯特–瓦尔沙莫夫界-gilbert-varshamov-bound)
  - [5-4-1 存在性条件 Existence Condition](#_5-4-1-存在性条件-existence-condition)
  - [5-4-2 校验矩阵的逐列构造 Columnwise Construction of a Parity-Check Matrix](#_5-4-2-校验矩阵的逐列构造-columnwise-construction-of-a-parity-check-matrix)
- [5-5 辛格尔顿界与 MDS 码 Singleton Bound and MDS Codes](#_5-5-辛格尔顿界与-mds-码-singleton-bound-and-mds-codes)
  - [5-5-1 删余证明 Proof by Puncturing](#_5-5-1-删余证明-proof-by-puncturing)
  - [5-5-2 达到辛格尔顿界的码 Codes Meeting the Singleton Bound](#_5-5-2-达到辛格尔顿界的码-codes-meeting-the-singleton-bound)
- [5-6 MDS 码的矩阵判据 Matrix Criteria for MDS Codes](#_5-6-mds-码的矩阵判据-matrix-criteria-for-mds-codes)
  - [5-6-1 等价条件 Equivalent Conditions](#_5-6-1-等价条件-equivalent-conditions)
  - [5-6-2 列相关性与距离 Column Dependence and Distance](#_5-6-2-列相关性与距离-column-dependence-and-distance)
- [5-7 汉明码与单纯形码 Hamming Codes and Simplex Codes](#_5-7-汉明码与单纯形码-hamming-codes-and-simplex-codes)
  - [5-7-1 一维子空间与校验列 One-Dimensional Subspaces and Check Columns](#_5-7-1-一维子空间与校验列-one-dimensional-subspaces-and-check-columns)
  - [5-7-2 汉明码参数 Parameters of Hamming Codes](#_5-7-2-汉明码参数-parameters-of-hamming-codes)
  - [5-7-3 单纯形码 Simplex Codes](#_5-7-3-单纯形码-simplex-codes)
- [5-8 汉明界与完备码 Hamming Bound and Perfect Codes](#_5-8-汉明界与完备码-hamming-bound-and-perfect-codes)
  - [5-8-1 球填充上界 Sphere-Packing Upper Bound](#_5-8-1-球填充上界-sphere-packing-upper-bound)
  - [5-8-2 完备码与汉明码 Perfect Codes and Hamming Codes](#_5-8-2-完备码与汉明码-perfect-codes-and-hamming-codes)
- [5-9 汉明码的伴随式译码 Syndrome Decoding of Hamming Codes](#_5-9-汉明码的伴随式译码-syndrome-decoding-of-hamming-codes)
  - [5-9-1 伴随式与错误位置 Syndrome and Error Position](#_5-9-1-伴随式与错误位置-syndrome-and-error-position)
- [5-10 里德–所罗门码 Reed-Solomon Codes](#_5-10-里德–所罗门码-reed-solomon-codes)
  - [5-10-1 多项式求值编码 Polynomial Evaluation Encoding](#_5-10-1-多项式求值编码-polynomial-evaluation-encoding)
  - [5-10-2 最小距离与生成矩阵 Minimum Distance and Generator Matrix](#_5-10-2-最小距离与生成矩阵-minimum-distance-and-generator-matrix)
- [5-11 擦除译码与拉格朗日插值 Erasure Decoding and Lagrange Interpolation](#_5-11-擦除译码与拉格朗日插值-erasure-decoding-and-lagrange-interpolation)
- [5-12 错误定位多项式与代数译码 Error-Locator Polynomials and Algebraic Decoding](#_5-12-错误定位多项式与代数译码-error-locator-polynomials-and-algebraic-decoding)
  - [5-12-1 线性方程组 Linear Equation System](#_5-12-1-线性方程组-linear-equation-system)
  - [5-12-2 唯一恢复条件 Conditions for Unique Recovery](#_5-12-2-唯一恢复条件-conditions-for-unique-recovery)

## 5-1 最优码问题 Optimal Code Problem

### 5-1-1 最优码字数 Optimal Code Size

对 **$q$ 元分组码 $q$-ary Block Code**，以 $(n,M,d)$ 表示参数。其中：

- $n$：码长；
- $M$：码字数；
- $d$：**最小距离 Minimum Distance**。

:::: definition 最优码字数 Optimal Code Size
固定大小为 $q$ 的字母表 $A$，最小距离至少为 $d$ 的码的最大码字数为

$$
A_q(n,d)=\max\left\{\#C:C\subseteq A^n,\ d_{\min}(C)\ge d,\ \#A=q\right\}.
$$

当 $q$ 为素数幂时，限制在 $\mathbb F_q$ 上的**线性码 Linear Code** 中，记最大码字数为

$$
B_q(n,d)=\max\left\{q^k:C\subseteq\mathbb F_q^n,\ \dim C=k,\ d_{\min}(C)\ge d\right\}.
$$
::::

由于线性码是一般分组码的子类，有

$$
B_q(n,d)\le A_q(n,d)\le q^n.
$$

---

### 5-1-2 边界参数与码率 Extreme Parameters and Code Rate

当 $d=1$ 时，全空间均可作为码；当 $d=n$ 时，任意两个不同码字在每一坐标上均须相异，故码字数至多为 $q$，且**重复码 Repetition Code** 达到此上界：

$$
A_q(n,1)=B_q(n,1)=q^n,\qquad
A_q(n,n)=B_q(n,n)=q.
$$

:::: definition 码率与归一化距离 Code Rate and Normalized Distance
**码率 Code Rate** 是每个发送符号携带的信息量；**归一化距离 Normalized Distance** 按本讲约定取为 $\delta=(d-1)/n$：

$$
R(C)=\frac{\log_q M}{n},\qquad
\delta(C)=\frac{d-1}{n}.
$$
::::

## 5-2 扩展码与奇偶性 Extended Codes and Parity

### 5-2-1 扩展构造 Extension

:::: definition 扩展码 Extended Code
设 $q$ 为素数幂，$C\subseteq\mathbb F_q^n$。在每个码字后追加一个校验符号，定义**扩展码 Extended Code**：

$$
\overline C=
\left\{
\left(c_1,\ldots,c_n,-\sum_{i=1}^n c_i\right):
(c_1,\ldots,c_n)\in C
\right\}.
$$
::::

新增坐标至多使任意两个码字的距离增加 $1$，故

$$
C:(n,M,d)
\quad\Longrightarrow\quad
\overline C:(n+1,M,d'),\qquad d\le d'\le d+1.
$$

---

### 5-2-2 二元码的奇偶性 Parity of Binary Codes

扩展映射保持线性；二元情形下，所有扩展码字的重量均为偶数。若原最小距离 $d$ 为奇数，则扩展后的最小距离恰为 $d+1$。

反向删去任意一个坐标，距离最多下降 $1$。由扩展与**删余 Puncturing** 两个方向可得

$$
A_2(n+1,d+1)=A_2(n,d),\qquad d\text{ 为奇数}.
$$

## 5-3 汉明球与覆盖下界 Hamming Balls and the Covering Bound

### 5-3-1 汉明球及其大小 Hamming Balls and Their Size

:::: definition 汉明球 Hamming Ball
以 $\boldsymbol u$ 为中心、半径为 $r$ 的**汉明球 Hamming Ball** 是到中心的**汉明距离 Hamming Distance** 不超过 $r$ 的全部向量组成的集合：

$$
S_q(\boldsymbol u,r)=
\left\{\boldsymbol v\in A^n:d_H(\boldsymbol u,\boldsymbol v)\le r\right\}.
$$
::::

:::: definition 汉明球的大小 Hamming-Ball Size
**汉明球的大小 Hamming-Ball Size** 记为 $V_q(n,r)$，表示球内向量的个数：

$$
V_q(n,r)=
\begin{cases}
\displaystyle\sum_{i=0}^{r}\binom ni(q-1)^i,&0\le r\le n,\\
q^n,&r>n.
\end{cases}
$$
::::

与中心恰有 $i$ 个坐标不同的向量共有 $\binom ni(q-1)^i$ 个。对 $i=0,\ldots,r$ 求和即得上式，因此球的大小与中心无关。

当 $r\ge n$ 时，球覆盖整个空间，包含全部 $q^n$ 个向量。

---

### 5-3-2 球覆盖下界 Sphere-Covering Lower Bound

:::: definition 球覆盖界 Sphere-Covering Bound
对 $1\le d\le n$，**球覆盖界 Sphere-Covering Bound** 为

$$
A_q(n,d)\ge
\frac{q^n}{V_q(n,d-1)}
=\frac{q^n}{\displaystyle\sum_{i=0}^{d-1}\binom ni(q-1)^i}.
$$
::::

取最小距离至少为 $d$ 的极大码 $C$（无法再加入新码字而不破坏最小距离条件）。若存在向量不在任意码字为中心、半径为 $d-1$ 的汉明球内，则该向量与所有码字的距离均至少为 $d$，可加入 $C$ 中，与极大性矛盾。

因此这些汉明球必覆盖整个 $A^n$，即 $M V_q(n,d-1)\ge q^n$。由于球允许重叠，由此得到码字数的下界。

## 5-4 吉尔伯特–瓦尔沙莫夫界 Gilbert-Varshamov Bound

### 5-4-1 存在性条件 Existence Condition

**吉尔伯特–瓦尔沙莫夫界 Gilbert-Varshamov Bound**，简称 GV 界。设 $q$ 为素数幂，$2\le d\le n$、$1\le k\le n$，若

$$
\sum_{i=0}^{d-2}\binom{n-1}{i}(q-1)^i<q^{n-k},
$$

则存在最小距离至少为 $d$ 的 $q$ 元 $[n,k]$ 线性码。

---

### 5-4-2 校验矩阵的逐列构造 Columnwise Construction of a Parity-Check Matrix

构造 $r=n-k$ 行的**校验矩阵 Parity-Check Matrix**，逐列选取列向量：选第 $j$ 列时，排除前 $j-1$ 列中任意至多 $d-2$ 列的全部线性组合。被排除的向量数不超过上式左端，严格不等式保证了 $\mathbb F_q^r$ 中总存在可选向量。

由此构造的矩阵满足任意 $d-1$ 列线性无关，其**核空间 Null Space** 对应的线性码最小距离至少为 $d$。若矩阵秩小于 $r$，核空间维数大于 $k$，任取其一个 $k$ 维子空间即可。

记 $V=V_q(n-1,d-2)$，可将整数条件写成

$$
r=\left\lceil\log_q(V+1)\right\rceil,\qquad
B_q(n,d)\ge q^{\,n-r}.
$$

> [!NOTE]
> 以下为补充算例，演示如何利用 GV 界确定保证存在的线性码维数。

:::: stem L5-1-E1
取 $q=2,n=7,d=3$，利用 GV 界求可保证的线性码维数。
::::

:::: solution
有 $V=V_2(6,1)=1+6=7$，取 $r=3$ 满足 $7<2^3$。由 $k=n-r$ 得

$$
k=7-3=4.
$$

因此存在最小距离至少为 $3$ 的二元 $[7,4]$ 线性码。
::::

## 5-5 辛格尔顿界与 MDS 码 Singleton Bound and MDS Codes

### 5-5-1 删余证明 Proof by Puncturing

对最小距离至少为 $d$ 的码，删去任意 $d-1$ 个坐标后，不同码字仍然不同。剩余 $n-d+1$ 个坐标最多形成 $q^{n-d+1}$ 种序列，由此得到**辛格尔顿界 Singleton Bound**：

$$
M\le q^{n-d+1}.
$$

对 $[n,k,d]$ 线性码，该式化为

$$
k+d\le n+1,\qquad
R+\frac{d-1}{n}\le1.
$$

---

### 5-5-2 达到辛格尔顿界的码 Codes Meeting the Singleton Bound

:::: definition 最大距离可分码 Maximum Distance Separable Code
满足下式的 $[n,k,d]$ 线性码称为**最大距离可分码 Maximum Distance Separable Code**，简称 MDS 码：

$$
d=n-k+1.
$$
::::

固定 $n,k$ 时，MDS 码达到辛格尔顿界允许的最大最小距离。重复码 $[n,1,n]$ 与**单奇偶校验码 Single Parity-Check Code** $[n,n-1,2]$ 均满足该等式。

## 5-6 MDS 码的矩阵判据 Matrix Criteria for MDS Codes

### 5-6-1 等价条件 Equivalent Conditions

设 $1\le k<n$，$G$ 与 $H$ 分别为 $[n,k,d]$ 线性码的**生成矩阵 Generator Matrix** 和校验矩阵。以下条件等价：

1. $C$ 为 MDS 码；
2. $H$ 的任意 $n-k$ 列线性无关；
3. $G$ 的任意 $k$ 列线性无关；
4. **对偶码 Dual Code** $C^\perp$ 为 MDS 码。

---

### 5-6-2 列相关性与距离 Column Dependence and Distance

最小距离等于 $H$ 中线性相关列组的最小列数，因此第二条给出 $d\ge n-k+1$，结合辛格尔顿界即得等号。若 $G$ 中存在 $k$ 列线性相关，则对应的 $k\times k$ 子矩阵奇异，存在非零消息向量使码字在这 $k$ 个位置全为零，从而产生重量至多为 $n-k$ 的非零码字。

当 $G$ 的任意 $k$ 列均线性无关时，由任意 $k$ 个未擦除符号即可唯一解出消息向量；因此 MDS 码能够恢复任意 $n-k$ 个**擦除 Erasure**。

## 5-7 汉明码与单纯形码 Hamming Codes and Simplex Codes

### 5-7-1 一维子空间与校验列 One-Dimensional Subspaces and Check Columns

$\mathbb F_q^r$ 的每个一维子空间含有 $q-1$ 个非零向量，一维子空间总数为

$$
n=\frac{q^r-1}{q-1},\qquad r\ge2.
$$

:::: definition 汉明码 Hamming Code
从 $\mathbb F_q^r$ 的每个一维子空间选取一个非零代表，以这些向量作为校验矩阵的列，所得码称为**汉明码 Hamming Code**，记为 $\operatorname{Ham}(r,q)$。
::::

---

### 5-7-2 汉明码参数 Parameters of Hamming Codes

校验矩阵无零列、无成比例的两列，且包含一组基，因而秩为 $r$、最小距离至少为 $3$。

任取两个线性无关的代表列，其和所在的一维子空间也必有代表列，这三列线性相关，故最小距离恰为 $3$。由此参数为

$$
\operatorname{Ham}(r,q):
\left[\frac{q^r-1}{q-1},\
\frac{q^r-1}{q-1}-r,\
3\right]_q.
$$

更换各子空间的代表向量或重排列顺序，仅相当于坐标缩放与置换，所得码彼此等价。二元 $\operatorname{Ham}(3,2)$ 的校验矩阵可按列编号的二进制表示排列：

$$
H=
\begin{bmatrix}
0&0&0&1&1&1&1\\
0&1&1&0&0&1&1\\
1&0&1&0&1&0&1
\end{bmatrix}.
$$

---

### 5-7-3 单纯形码 Simplex Codes

:::: definition 单纯形码 Simplex Code
二元汉明码的对偶称为**单纯形码 Simplex Code**，记为

$$
S(r,2)=\operatorname{Ham}(r,2)^\perp.
$$
::::

> [!NOTE]
> 以汉明码的校验矩阵 $H$ 为生成矩阵，可得
>
> $$
> S(r,2)=[2^r-1,r,2^{r-1}]_2.
> $$
>
> 任意非零行组合对应 $\mathbb F_2^r$ 上的一个非零线性函数，恰在一半向量上取值为 $1$。由于零向量处函数值为 $0$，去掉零向量列后，每个非零码字的重量仍为 $2^{r-1}$。

## 5-8 汉明界与完备码 Hamming Bound and Perfect Codes

### 5-8-1 球填充上界 Sphere-Packing Upper Bound

令 $t=\lfloor(d-1)/2\rfloor$，以不同码字为中心、半径为 $t$ 的汉明球互不相交。否则某个向量到两个码字的距离都不超过 $t$，三角不等式将给出两码字距离至多为 $2t<d$。

因此得到**汉明界 Hamming Bound**，亦称**球填充界 Sphere-Packing Bound**：

$$
M V_q(n,t)\le q^n,\qquad
M\le\frac{q^n}{\displaystyle\sum_{i=0}^{t}\binom ni(q-1)^i}.
$$

---

### 5-8-2 完备码与汉明码 Perfect Codes and Hamming Codes

:::: definition 完备码 Perfect Code
达到汉明界等号的码称为**完备码 Perfect Code**：

$$
M V_q(n,t)=q^n,\qquad t=\left\lfloor\frac{d-1}{2}\right\rfloor.
$$
::::

此时互不相交的半径 $t$ 汉明球恰好覆盖整个空间，每个接收向量都位于唯一一个球中。

汉明码满足 $t=1$ 且

$$
V_q(n,1)=1+n(q-1)=q^r,\qquad
q^{n-r}V_q(n,1)=q^n,
$$

所以 $q$ 元汉明码均为完备码。注意区分：球覆盖下界采用半径 $d-1$（允许球重叠），汉明上界采用半径 $\lfloor(d-1)/2\rfloor$（要求球互不相交）。

## 5-9 汉明码的伴随式译码 Syndrome Decoding of Hamming Codes

### 5-9-1 伴随式与错误位置 Syndrome and Error Position

采用行向量约定，接收向量为 $\boldsymbol y=\boldsymbol c+\boldsymbol e$。回顾**伴随式 Syndrome** 的定义：

$$
\boldsymbol s=\boldsymbol yH^{\mathsf T}
=\boldsymbol eH^{\mathsf T}.
$$

二元单比特错误 $\boldsymbol e_j$ 的伴随式是 $H$ 第 $j$ 列的转置。若各列按编号的二进制表示排列，非零伴随式直接给出错误位置。

:::: stem L5-1-E2
采用第 5-7 节按二进制列编号排列的汉明码校验矩阵 $H$，收到

$$
\boldsymbol y=(1,0,0,1,0,0,1).
$$

假设至多发生一个比特错误，求伴随式、错误位置和译码结果。
::::

:::: solution
接收向量在第 $1,4,7$ 位为 $1$，因此

$$
\boldsymbol s=(0,0,1)+(1,0,0)+(1,1,1)=(0,1,0).
$$

这对应位置 $2$，在至多一错的条件下，译码结果为

$$
\widehat{\boldsymbol c}
=\boldsymbol y+\boldsymbol e_2
=(1,1,0,1,0,0,1),\qquad
\widehat{\boldsymbol c}H^{\mathsf T}=\boldsymbol0.
$$
::::

:::: tip
零伴随式只说明接收向量属于码空间；多比特错误可能把一个码字变为另一个码字。单错译码器处理超出纠错半径的错误时，也可能输出错误的合法码字。
::::

## 5-10 里德–所罗门码 Reed-Solomon Codes

### 5-10-1 多项式求值编码 Polynomial Evaluation Encoding

取 $n\le q$ 个互异元素 $\alpha_1,\ldots,\alpha_n\in\mathbb F_q$，将消息 $\boldsymbol a=(a_0,\ldots,a_{k-1})$ 写成次数小于 $k$ 的多项式

$$
f(x)=\sum_{j=0}^{k-1}a_jx^j,\qquad 1\le k\le n.
$$

:::: definition 里德–所罗门码 Reed-Solomon Code
在互异点 $\alpha_1,\ldots,\alpha_n$ 上对次数小于 $k$ 的多项式求值，得到**里德–所罗门码 Reed-Solomon Code**，简称 RS 码：

$$
\operatorname{RS}[n,k]
=\left\{(f(\alpha_1),\ldots,f(\alpha_n)):
f\in\mathbb F_q[x],\ \deg f<k\right\}.
$$
::::

集合包含零多项式。求值映射为线性映射；次数小于 $k$ 的非零多项式至多有 $k-1$ 个根，不可能在 $n\ge k$ 个互异点上全为零，故该映射为单射，码的维数为 $k$。

---

### 5-10-2 最小距离与生成矩阵 Minimum Distance and Generator Matrix

非零多项式至多有 $k-1$ 个根，故非零码字重量至少为 $n-k+1$。结合辛格尔顿界，

$$
d=n-k+1,\qquad
t=\left\lfloor\frac{n-k}{2}\right\rfloor.
$$

RS 码因此为 MDS 码。其生成矩阵是**范德蒙德矩阵 Vandermonde Matrix**：

$$
G=
\begin{bmatrix}
1&1&\cdots&1\\
\alpha_1&\alpha_2&\cdots&\alpha_n\\
\vdots&\vdots&&\vdots\\
\alpha_1^{k-1}&\alpha_2^{k-1}&\cdots&\alpha_n^{k-1}
\end{bmatrix}.
$$

## 5-11 擦除译码与拉格朗日插值 Erasure Decoding and Lagrange Interpolation

擦除位置已知时，只需留下任意 $k$ 个正确求值点。设这些位置组成集合 $J$，由**拉格朗日插值 Lagrange Interpolation** 恢复

$$
f(x)=
\sum_{i\in J}y_i
\prod_{\substack{j\in J\\j\ne i}}
\frac{x-\alpha_j}{\alpha_i-\alpha_j},
\qquad \#J=k.
$$

各求值点互异，所有分母在域中均非零，故可求逆。RS 码由此能够恢复任意 $n-k$ 个擦除。

> [!NOTE]
> 同时存在 $v$ 个未知位置错误与 $s$ 个擦除时，唯一译码的充分条件为 $2v+s\le n-k$。

![alt text](<Lecture 5-1.attachments/reed-solomon-erasure-decoding.png>)

## 5-12 错误定位多项式与代数译码 Error-Locator Polynomials and Algebraic Decoding

### 5-12-1 线性方程组 Linear Equation System

:::: definition 错误定位多项式 Error-Locator Polynomial
设未知错误位置集合为 $E$，$\#E\le t$。以这些位置的求值点为根，定义**错误定位多项式 Error-Locator Polynomial**：

$$
\Lambda(x)=\prod_{i\in E}(x-\alpha_i).
$$
::::

令 $Q(x)=\Lambda(x)f(x)$，则 $\deg\Lambda\le t$、$\deg Q\le k+t-1$。

在正确位置有 $y_i=f(\alpha_i)$，在错误位置有 $\Lambda(\alpha_i)=0$，因此所有位置都满足

$$
Q(\alpha_i)-y_i\Lambda(\alpha_i)=0,\qquad i=1,\ldots,n,
$$

以 $Q(x)$ 与 $\Lambda(x)$ 的系数为未知量，上述 $n$ 个等式构成齐次线性方程组；真实的 $(\Lambda,\Lambda f)$ 即为其一个非零解。

---

### 5-12-2 唯一恢复条件 Conditions for Unique Recovery

对任意满足次数约束的非零解，$Q-\Lambda f$ 在至少 $n-t$ 个正确位置为零，同时次数不超过 $k+t-1$。由 $n\ge k+2t$ 可得

$$
n-t\ge k+t>\deg(Q-\Lambda f),
$$

从而 $Q=\Lambda f$，可通过多项式除法恢复 $f$。非零解中的 $\Lambda(x)$ 不可能恒为零，否则由方程可知 $Q(x)$ 有 $n$ 个互异根，而 $\deg Q\le k+t-1<n$，必推出 $Q\equiv0$，与非零解矛盾。

求出商后，须检验整除性、商的次数小于 $k$，以及重编码结果与接收向量的距离不超过 $t$；任一条件不满足时，报告译码失败。

> [!NOTE]
> 上述线性方程译码法称为**伯利坎普–韦尔奇译码 Berlekamp-Welch Decoding**。以下为 $\mathbb F_7$ 上的补充算例。

:::: stem L5-1-E3
在 $\mathbb F_7$ 上取 $n=5,k=3$，求值点为 $0,1,2,3,4$，发送消息多项式 $f(x)=1+2x+3x^2$。若第三个符号发生错误，接收向量为 $\boldsymbol y=(1,6,4,6,1)$，求定位多项式并验证译码结果。
::::

:::: solution
在五个求值点上计算得

$$
\boldsymbol c=(1,6,3,6,1).
$$

第三个符号从 $3$ 变为 $4$，对应求值点为 $2$。取

$$
\Lambda(x)=x-2,\qquad
Q(x)=(x-2)(1+2x+3x^2)=3x^3+3x^2+4x+5,
$$

即可满足五个位置的线性方程。由于 $d=3$、$t=1$，该错误位于唯一纠错范围内，多项式除法给出

$$
\frac{Q(x)}{\Lambda(x)}=1+2x+3x^2,\qquad
\widehat{\boldsymbol c}=(1,6,3,6,1).
$$
::::
