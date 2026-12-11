---
lastUpdated: 2026-11-06T17:23:31+08:00
---

# 6 Constructions of Codes

## 章节目录

- [6-1 补零延长与子码 Lengthening and Subcodes](#_6-1-补零延长与子码-lengthening-and-subcodes)
  - [6-1-1 补零延长 Lengthening by Zero Coordinates](#_6-1-1-补零延长-lengthening-by-zero-coordinates)
  - [6-1-2 子码 Subcodes](#_6-1-2-子码-subcodes)
- [6-2 删余与缩短 Puncturing and Shortening](#_6-2-删余与缩短-puncturing-and-shortening)
  - [6-2-1 删余与维数保持 Puncturing and Dimension Preservation](#_6-2-1-删余与维数保持-puncturing-and-dimension-preservation)
  - [6-2-2 缩短与零坐标约束 Shortening and Zero-Coordinate Constraints](#_6-2-2-缩短与零坐标约束-shortening-and-zero-coordinate-constraints)
  - [6-2-3 操作后的参数 Parameters after Coordinate Operations](#_6-2-3-操作后的参数-parameters-after-coordinate-operations)
- [6-3 扩展码 Extended Codes](#_6-3-扩展码-extended-codes)
  - [6-3-1 总体校验扩展 Overall-Parity Extension](#_6-3-1-总体校验扩展-overall-parity-extension)
  - [6-3-2 二元扩展码 Binary Extended Codes](#_6-3-2-二元扩展码-binary-extended-codes)
- [6-4 直和构造 Direct-Sum Construction](#_6-4-直和构造-direct-sum-construction)
  - [6-4-1 直和定义与参数 Definition and Parameters of the Direct Sum](#_6-4-1-直和定义与参数-definition-and-parameters-of-the-direct-sum)
  - [6-4-2 分块生成矩阵 Block Generator Matrix](#_6-4-2-分块生成矩阵-block-generator-matrix)
- [6-5 Plotkin 构造 Plotkin Construction](#_6-5-plotkin-构造-plotkin-construction)
  - [6-5-1 构造与生成矩阵 Construction and Generator Matrix](#_6-5-1-构造与生成矩阵-construction-and-generator-matrix)
  - [6-5-2 最小距离 Minimum Distance](#_6-5-2-最小距离-minimum-distance)
  - [6-5-3 以重复码为分量 Repetition Code as a Component](#_6-5-3-以重复码为分量-repetition-code-as-a-component)
- [6-6 一阶 Reed-Muller 码 First-Order Reed-Muller Codes](#_6-6-一阶-reed-muller-码-first-order-reed-muller-codes)
  - [6-6-1 递归定义 Recursive Definition](#_6-6-1-递归定义-recursive-definition)
  - [6-6-2 递归生成矩阵 Recursive Generator Matrices](#_6-6-2-递归生成矩阵-recursive-generator-matrices)
  - [6-6-3 非零码字的重量分布 Weight Distribution](#_6-6-3-非零码字的重量分布-weight-distribution)
- [6-7 Reed-Muller 码与扩展汉明码 Reed-Muller Codes and Extended Hamming Codes](#_6-7-reed-muller-码与扩展汉明码-reed-muller-codes-and-extended-hamming-codes)
  - [6-7-1 对偶关系 Duality Relation](#_6-7-1-对偶关系-duality-relation)
  - [6-7-2 最小距离为四 Minimum Distance Four](#_6-7-2-最小距离为四-minimum-distance-four)
- [6-8 残余码 Residual Codes](#_6-8-残余码-residual-codes)
  - [6-8-1 支撑集与残余码 Support and Residual Code](#_6-8-1-支撑集与残余码-support-and-residual-code)
  - [6-8-2 残余码的维数 Dimension of the Residual Code](#_6-8-2-残余码的维数-dimension-of-the-residual-code)
  - [6-8-3 残余码的距离下界 Lower Bound on Residual Distance](#_6-8-3-残余码的距离下界-lower-bound-on-residual-distance)
- [6-9 Griesmer 界 Griesmer Bound](#_6-9-griesmer-界-griesmer-bound)
  - [6-9-1 码长下界 Length Bound](#_6-9-1-码长下界-length-bound)
  - [6-9-2 基于残余码的归纳证明 Induction through Residual Codes](#_6-9-2-基于残余码的归纳证明-induction-through-residual-codes)

## 6-1 补零延长与子码 Lengthening and Subcodes

### 6-1-1 补零延长 Lengthening by Zero Coordinates

设 $C\subseteq\mathbb F_q^n$ 是一个 $[n,k,d]$ **线性码 Linear Code**。

其中：

- $n$：**码长 Length**；
- $k$：**维数 Dimension**；
- $d$：**最小距离 Minimum Distance**。

:::: definition 补零延长 Lengthening by Zero Coordinates

**补零延长 Lengthening by Zero Coordinates** 在每个**码字 Codeword** 后添加 $r$ 个零坐标：

$$
C_{\mathrm{len}}
=\left\{(\boldsymbol c,\boldsymbol0_r):\boldsymbol c\in C\right\}.
$$

::::

该映射保持码字数和**汉明重量 Hamming Weight**，因此新码的参数精确为 $[n+r,k,d]$，对应**生成矩阵 Generator Matrix** 为 $[G\;0]$。

---

### 6-1-2 子码 Subcodes

:::: definition 子码 Subcode

取 $C$ 的一个 $k-r$ 维子空间，即得**子码 Subcode** $D$，满足

$$
D\subseteq C,
\qquad \dim D=k-r.
$$

::::

子码的最小距离满足 $d(D)\geq d(C)$。当 $k-r\geq1$ 时，先选取一个重量为 $d$ 的码字，再将其扩充为 $k-r$ 维子空间的基，即可构造最小距离恰为 $d$ 的子码。

例如，二元 $[7,4,3]$ 码可补零延长为任意 $[n,4,3]$ 码，$n\geq7$。若在原码中选取包含一个重量 $3$ 码字的子空间，则可得到 $[7,k',3]$ 码，$1\leq k'\leq4$。

## 6-2 删余与缩短 Puncturing and Shortening

### 6-2-1 删余与维数保持 Puncturing and Dimension Preservation

:::: definition 删余 Puncturing

**删余 Puncturing** 删除所有码字的一组固定坐标，以剩余坐标构成新码。

::::

若删除 $r$ 个坐标，且 $r<d$，则任何非零码字都不会被删成零向量，所以投影仍为单射，码的维数保持为 $k$。

删余码满足

$$
C_{\mathrm{pun}}:[n-r,k,d'],
\qquad d'\geq d-r.
$$

如果所删的 $r$ 个位置全部取自某个最小重量码字的非零位置，该码字的重量恰好降至 $d-r$，此时等号成立。对任意选定的删余位置，只能预先保证上述下界。

---

### 6-2-2 缩短与零坐标约束 Shortening and Zero-Coordinate Constraints

:::: definition 缩短 Shortening

**缩短 Shortening** 先选出在指定位置为零的码字，再删除这些位置，以剩余坐标构成新码。

::::

设所选 $r$ 个位置对应生成矩阵中的 $r$ 个线性无关列，则置零约束的秩为 $r$，所得缩短码满足

$$
C_{\mathrm{sho}}:[n-r,k-r,d''],
\qquad d''\geq d.
$$

被删位置本身均为零，删除它们不改变所选码字的重量。删余是对全部码字直接投影，缩短则先施加零坐标约束再删除，因此两者的维数变化不同。

---

### 6-2-3 操作后的参数 Parameters after Coordinate Operations

| 操作 | 新码长 | 新维数 | 距离保证 |
| --- | --- | --- | --- |
| 补 $r$ 个零坐标 | $n+r$ | $k$ | $d$ |
| 取 $k-r$ 维子码 | $n$ | $k-r$ | 至少 $d$ |
| 删去 $r<d$ 个坐标 | $n-r$ | $k$ | 至少 $d-r$ |
| 在 $r$ 个独立坐标缩短 | $n-r$ | $k-r$ | 至少 $d$ |

> [!NOTE]
> 参数记号中的距离有时仅表示设计下界（最小距离至少为 $d$ 的码自然也满足至少为 $d-t$）。若要使实际最小距离恰好为 $d-t$，可从某个最小重量码字的非零位置中删去 $t<d$ 个坐标，再补回 $t$ 个零坐标。

## 6-3 扩展码 Extended Codes

### 6-3-1 总体校验扩展 Overall-Parity Extension

:::: definition 扩展码 Extended Code

**扩展码 Extended Code** 添加一个总体校验符号，使新码字的全部坐标之和为零：

$$
\overline C
=\left\{
\left(c_1,\ldots,c_n,-\sum_{i=1}^n c_i\right):
\boldsymbol c\in C
\right\}.
$$

::::

扩展映射可逆地保留原有的 $n$ 个坐标，因此维数仍为 $k$。每个非零码字的重量保持不变或增加 $1$，故

$$
\overline C:[n+1,k,\overline d],
\qquad d\leq\overline d\leq d+1.
$$

---

### 6-3-2 二元扩展码 Binary Extended Codes

在二元域中，新增符号就是原码字的**重量奇偶性 Weight Parity**。扩展后的码字均为偶重量，所以

$$
\overline d=
\begin{cases}
d+1,&d\text{ 为奇数},\\
d,&d\text{ 为偶数}.
\end{cases}
$$

> [!NOTE]
> 二元**汉明码 Hamming Code** $[7,4,3]$ 经总体校验扩展后得到 $[8,4,4]$ 码。用于纠错时可保证纠正一个错误；只作检错时能检测至多三个错误。

## 6-4 直和构造 Direct-Sum Construction

### 6-4-1 直和定义与参数 Definition and Parameters of the Direct Sum

:::: definition 直和 Direct Sum

设 $C_1$、$C_2$ 分别为 $[n_1,k_1,d_1]$ 和 $[n_2,k_2,d_2]$ 码。**直和 Direct Sum** 定义为

$$
C_1\oplus C_2
=\left\{(\boldsymbol c_1,\boldsymbol c_2):
\boldsymbol c_1\in C_1,\ \boldsymbol c_2\in C_2\right\}.
$$

::::

两段可独立选择，故维数相加；非零码字至少有一段非零，而另一段可以取零。因此

$$
C_1\oplus C_2:
[n_1+n_2,k_1+k_2,\min\{d_1,d_2\}].
$$

---

### 6-4-2 分块生成矩阵 Block Generator Matrix

直和的生成矩阵可取为

$$
G_{\oplus}=\begin{bmatrix}
G_1&0\\
0&G_2
\end{bmatrix}.
$$

:::: stem L6-E1

取

$$
C_1=\{000,110,101,011\},
\qquad
C_2=\{0000,1111\}.
$$

求直和码 $C_1\oplus C_2$ 的全部码字及参数。

::::

:::: solution

$C_1$ 为 $[3,2,2]$ 码，$C_2$ 为 $[4,1,4]$ **重复码 Repetition Code**，因此直和为 $[7,3,2]$ 码。其八个码字为

$$
\begin{aligned}
C_1\oplus C_2=\{&0000000,1100000,1010000,0110000,\\
&0001111,1101111,1011111,0111111\}.
\end{aligned}
$$

码字 $1100000$ 的重量为 $2$，达到直和距离的下界。两段相互独立、无耦合约束，故整体最小距离由距离较小的分量码决定。

::::

## 6-5 Plotkin 构造 Plotkin Construction

### 6-5-1 构造与生成矩阵 Construction and Generator Matrix

:::: definition Plotkin 构造 Plotkin Construction

设两个分量码长度均为 $n$，参数分别为 $[n,k_1,d_1]$ 和 $[n,k_2,d_2]$。**Plotkin 构造 Plotkin Construction**，也称 $(\boldsymbol u,\boldsymbol u+\boldsymbol v)$ 构造，定义为

$$
C=\left\{(\boldsymbol u,\boldsymbol u+\boldsymbol v):
\boldsymbol u\in C_1,\ \boldsymbol v\in C_2\right\}.
$$

::::

由第一段恢复 $\boldsymbol u$，再由两段之差恢复 $\boldsymbol v$，所以映射为单射。生成矩阵及维数为

$$
G=\begin{bmatrix}
G_1&G_1\\
0&G_2
\end{bmatrix},
\qquad \dim C=k_1+k_2.
$$

---

### 6-5-2 最小距离 Minimum Distance

若 $\boldsymbol v=0$ 且 $\boldsymbol u\neq0$，码字重量为 $2\operatorname{wt}(\boldsymbol u)\geq2d_1$。若 $\boldsymbol v\neq0$，则由汉明重量的三角不等式有

$$
\operatorname{wt}(\boldsymbol u)
+\operatorname{wt}(\boldsymbol u+\boldsymbol v)
\geq\operatorname{wt}(\boldsymbol v)
\geq d_2.
$$

分别取 $\boldsymbol v=\boldsymbol0$ 且 $\boldsymbol u$ 为 $C_1$ 的最小重量码字，以及取 $\boldsymbol u=\boldsymbol0$ 且 $\boldsymbol v$ 为 $C_2$ 的最小重量码字，即可分别取到 $2d_1$ 与 $d_2$。因此

$$
C:[2n,k_1+k_2,\min\{2d_1,d_2\}].
$$

取 $C_1=\{000,110,101,011\}$、$C_2=\{000,111\}$，得到二元 $[6,3,3]$ 码。其码字为

$$
\begin{aligned}
C=\{&000000,110110,101101,011011,\\
&000111,110001,101010,011100\}.
\end{aligned}
$$

![alt text](<Lecture 6.attachments/plotkin-codewords.png>)

---

### 6-5-3 以重复码为分量 Repetition Code as a Component

若二元 $C_2$ 取为 $\{\boldsymbol0,\boldsymbol1\}$，则对任意 $[n,k,d]$ 码 $A$，构造可写成

$$
C=\{(\boldsymbol c,\boldsymbol c):\boldsymbol c\in A\}
\cup
\{(\boldsymbol c,\boldsymbol1+\boldsymbol c):\boldsymbol c\in A\},
$$

参数为 $[2n,k+1,\min\{2d,n\}]$。其中 $\boldsymbol1$ 表示全 $1$ 向量，第二类码字的两段互补，总重量恒为 $n$。

## 6-6 一阶 Reed-Muller 码 First-Order Reed-Muller Codes

### 6-6-1 递归定义 Recursive Definition

:::: definition 一阶里德–穆勒码 First-Order Reed-Muller Code

**一阶里德–穆勒码 First-Order Reed-Muller Code** 记为 $R(1,m)$。它从 $R(1,1)=\mathbb F_2^2$ 出发，递归定义为

$$
\begin{aligned}
R(1,m+1)=
&\{(\boldsymbol u,\boldsymbol u):\boldsymbol u\in R(1,m)\}\\
&\cup\{(\boldsymbol u,\boldsymbol u+\boldsymbol1):
\boldsymbol u\in R(1,m)\}.
\end{aligned}
$$

::::

每次递归把长度加倍、维数增加 $1$。由上一节的距离公式和初值 $[2,2,1]$，得到

$$
R(1,m):[2^m,m+1,2^{m-1}],
\qquad m\geq1.
$$

例如，

$$
R(1,2)=\{0000,0101,1010,1111,0011,0110,1001,1100\},
$$

是一个 $[4,3,2]$ 码。其生成矩阵可取

$$
G_2=\begin{bmatrix}
1&1&1&1\\
0&1&0&1\\
0&0&1&1
\end{bmatrix}.
$$

---

### 6-6-2 递归生成矩阵 Recursive Generator Matrices

若 $G_m$ 生成 $R(1,m)$，则

$$
G_{m+1}=\begin{bmatrix}
G_m&G_m\\
\boldsymbol0&\boldsymbol1
\end{bmatrix},
\qquad
G_1=\begin{bmatrix}1&1\\0&1\end{bmatrix}.
$$

由此得到 $R(1,3)$ 的 $4\times8$ 生成矩阵，码的参数为 $[8,4,4]$。矩阵由全 $1$ 行和三组周期不同的 $0/1$ 行组成。

![alt text](<Lecture 6.attachments/reed-muller-generator.png>)

---

### 6-6-3 非零码字的重量分布 Weight Distribution

在 $R(1,m)$ 的全部 $2^{m+1}$ 个码字中，除全零和全 $1$ 码字外，其余 $2^{m+1}-2$ 个码字的重量均为 $2^{m-1}$。由 $R(1,m)$ 递推至 $R(1,m+1)$ 时：对非平凡码字 $\boldsymbol u$，$(\boldsymbol u,\boldsymbol u)$ 的重量加倍为 $2^m$；对任意 $\boldsymbol u\in R(1,m)$，$(\boldsymbol u,\boldsymbol u+\boldsymbol1)$ 的两段互补，重量恒为 $2^m$（全零与全 $1$ 码字由 $(\boldsymbol0,\boldsymbol0)$ 和 $(\boldsymbol1,\boldsymbol1)$ 生成）。

当 $m=3$ 时，全部 $16$ 个码字中重量为 $0$、$4$、$8$ 的码字分别有 $1$、$14$、$1$ 个，由此直接得到 $d=4$，与递归距离公式一致。

## 6-7 Reed-Muller 码与扩展汉明码 Reed-Muller Codes and Extended Hamming Codes

### 6-7-1 对偶关系 Duality Relation

将 $G_m$ 的第一行取为全 $1$ 行，其余 $m$ 行的各列恰好枚举 $\mathbb F_2^m$ 的全部向量。因而它的列可以写为

$$
\begin{bmatrix}1\\\boldsymbol a\end{bmatrix},
\qquad \boldsymbol a\in\mathbb F_2^m.
$$

把该矩阵视为**校验矩阵 Parity-Check Matrix**，其核就是**对偶码 Dual Code** $R(1,m)^\perp$。第一行约束码字具有偶重量，其余行给出汉明码的校验方程，零向量列对应新增的总体校验位置。

因此，对 $m\geq2$，$R(1,m)^\perp$ 与**扩展二元汉明码 Extended Binary Hamming Code** 等价，参数为

$$
[2^m,\;2^m-m-1,\;4].
$$

---

### 6-7-2 最小距离为四 Minimum Distance Four

任意两列互不相同，任意三列之和的第一项为 $1$，所以不存在三列以内的相关关系。选取线性无关的 $\boldsymbol a,\boldsymbol b\in\mathbb F_2^m$，由 $0,\boldsymbol a,\boldsymbol b,\boldsymbol a+\boldsymbol b$ 标记的四列之和为零，故距离恰为 $4$。

## 6-8 残余码 Residual Codes

### 6-8-1 支撑集与残余码 Support and Residual Code

:::: definition 支撑集 Support

向量 $\boldsymbol c$ 的**支撑集 Support** 为

$$
\operatorname{Supp}(\boldsymbol c)
=\{i:c_i\neq0\},
\qquad
\lvert\operatorname{Supp}(\boldsymbol c)\rvert
=\operatorname{wt}(\boldsymbol c).
$$

::::

:::: definition 残余码 Residual Code

相对于 $\boldsymbol c\in C$ 的**残余码 Residual Code** $\operatorname{Res}(C,\boldsymbol c)$，由 $C$ 删去 $\operatorname{Supp}(\boldsymbol c)$ 上全部坐标得到。若 $\operatorname{wt}(\boldsymbol c)=w$，残余码长度为 $n-w$。

::::

---

### 6-8-2 残余码的维数 Dimension of the Residual Code

设 $C$ 为 $[n,k,d]$ 线性码，$k\geq2$，且 $\boldsymbol c\in C$ 的重量为 $d$。则

$$
\operatorname{Res}(C,\boldsymbol c)
:[n-d,k-1,d'],
\qquad
d'\geq\left\lceil\frac dq\right\rceil.
$$

记删余映射为 $\pi$，其核由支撑集完全包含在 $\operatorname{Supp}(\boldsymbol c)$ 内的码字组成。若核中存在 $\boldsymbol u\notin\operatorname{span}\{\boldsymbol c\}$，可在 $\operatorname{Supp}(\boldsymbol c)$ 中选定一个 $\boldsymbol u$ 的非零坐标，并取标量 $\lambda$ 消去该坐标，使 $\boldsymbol u-\lambda\boldsymbol c$ 仍非零且重量至多为 $d-1$，与最小距离 $d$ 矛盾。

因此 $\ker\pi=\operatorname{span}\{\boldsymbol c\}$，由**秩与零度定理 Rank-Nullity Theorem**，残余码的维数为 $k-1$。

---

### 6-8-3 残余码的距离下界 Lower Bound on Residual Distance

取任意非零残余码字 $\pi(\boldsymbol u)$，设其重量为 $w$。对全部 $\alpha\in\mathbb F_q$，向量 $\boldsymbol u+\alpha\boldsymbol c$ 都非零，且在支撑集外各有 $w$ 个非零坐标。

对每个 $i\in\operatorname{Supp}(\boldsymbol c)$，因 $c_i\ne0$，当 $\alpha$ 遍历 $\mathbb F_q$ 时，$u_i+\alpha c_i$ 恰取零一次、非零 $q-1$ 次。因此

$$
\sum_{\alpha\in\mathbb F_q}
\operatorname{wt}(\boldsymbol u+\alpha\boldsymbol c)
=qw+(q-1)d.
$$

另一方面，每个被求和的码字重量至少为 $d$，所以

$$
qd\leq qw+(q-1)d,
\qquad
w\geq\frac dq,
\qquad
d'\geq\left\lceil\frac dq\right\rceil.
$$

## 6-9 Griesmer 界 Griesmer Bound

### 6-9-1 码长下界 Length Bound

**Griesmer 界 Griesmer Bound** 给出 $q$ 元线性码的码长下界。若 $C$ 的参数为 $[n,k,d]$，$k\geq1$，则

$$
\boxed{
n\geq\sum_{i=0}^{k-1}
\left\lceil\frac{d}{q^i}\right\rceil
}.
$$

---

### 6-9-2 基于残余码的归纳证明 Induction through Residual Codes

当 $k=1$ 时，结论为 $n\geq d$。当 $k\geq2$ 时，对重量为 $d$ 的码字取残余码。

其中：

- $n'=n-d$：残余码的码长；
- $k'=k-1$：残余码的维数；
- $d'\geq\lceil d/q\rceil$：残余码的最小距离下界。

对残余码应用归纳假设，有

$$
\begin{aligned}
n-d
&\geq\sum_{i=0}^{k-2}
\left\lceil\frac{d'}{q^i}\right\rceil\\
&\geq\sum_{i=0}^{k-2}
\left\lceil\frac{\lceil d/q\rceil}{q^i}\right\rceil
=\sum_{i=1}^{k-1}
\left\lceil\frac{d}{q^i}\right\rceil.
\end{aligned}
$$

最后一步使用正整数 $a,b$ 下的恒等式 $\lceil\lceil x/a\rceil/b\rceil=\lceil x/(ab)\rceil$。两端加 $d$ 即得 Griesmer 界；由于证明依赖子空间和残余码维数，该界仅适用于线性码。

> [!NOTE]
> 以下为补充算例，检验汉明码与 Reed-Muller 码是否达到 Griesmer 界。

:::: stem L6-E2

对维数为 $4$ 的二元线性码，分别求最小距离为 $3$ 和 $4$ 时 Griesmer 界给出的最短码长，并判断是否有已知码达到相应界。

::::

:::: solution

若二元码具有维数 $k=4$、最小距离 $d=3$，则

$$
n\geq3+\left\lceil\frac32\right\rceil
+\left\lceil\frac34\right\rceil
+\left\lceil\frac38\right\rceil
=3+2+1+1=7.
$$

$[7,4,3]$ 汉明码达到该界。若保持 $k=4$ 并要求 $d=4$，则

$$
n\geq4+2+1+1=8,
$$

故二元线性 $[7,4,4]$ 码不存在，而 $R(1,3)$ 码（参数 $[8,4,4]$）达到该最短码长。注意这一不存在性结论仅针对线性码，未排除非线性码。

::::
