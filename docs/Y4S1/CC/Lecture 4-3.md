---
lastUpdated: 2026-11-06T17:23:31+08:00
---

# 4-3 Encoding and Decoding of Linear Codes

## 章节目录

- [4-16 系统编码 Systematic Encoding](#_4-16-系统编码-systematic-encoding)
  - [4-16-1 信息映射 Information Mapping](#_4-16-1-信息映射-information-mapping)
  - [4-16-2 系统形式 Systematic Form](#_4-16-2-系统形式-systematic-form)
- [4-17 陪集及其划分 Cosets and Partitions](#_4-17-陪集及其划分-cosets-and-partitions)
  - [4-17-1 陪集定义 Coset Definition](#_4-17-1-陪集定义-coset-definition)
  - [4-17-2 陪集划分 Coset Partition](#_4-17-2-陪集划分-coset-partition)
- [4-18 陪集首与标准阵列 Coset Leaders and Standard Arrays](#_4-18-陪集首与标准阵列-coset-leaders-and-standard-arrays)
  - [4-18-1 陪集首 Coset Leaders](#_4-18-1-陪集首-coset-leaders)
  - [4-18-2 标准阵列的构造 Constructing a Standard Array](#_4-18-2-标准阵列的构造-constructing-a-standard-array)
- [4-19 最近邻译码 Nearest-Neighbor Decoding](#_4-19-最近邻译码-nearest-neighbor-decoding)
  - [4-19-1 错误图样 Error Patterns](#_4-19-1-错误图样-error-patterns)
  - [4-19-2 最近邻规则 Nearest-Neighbor Rule](#_4-19-2-最近邻规则-nearest-neighbor-rule)
- [4-20 伴随式及其性质 Syndromes and Their Properties](#_4-20-伴随式及其性质-syndromes-and-their-properties)
  - [4-20-1 伴随式定义 Syndrome Definition](#_4-20-1-伴随式定义-syndrome-definition)
  - [4-20-2 线性性与陪集对应 Linearity and Coset Correspondence](#_4-20-2-线性性与陪集对应-linearity-and-coset-correspondence)
  - [4-20-3 错误图样的伴随式 Syndrome of an Error Pattern](#_4-20-3-错误图样的伴随式-syndrome-of-an-error-pattern)
- [4-21 伴随式查表译码 Syndrome Look-Up Decoding](#_4-21-伴随式查表译码-syndrome-look-up-decoding)
  - [4-21-1 查找表与译码步骤 Look-Up Table and Decoding Steps](#_4-21-1-查找表与译码步骤-look-up-table-and-decoding-steps)
  - [4-21-2 查表计算与平局选择 Lookup Calculations and Tie Handling](#_4-21-2-查表计算与平局选择-lookup-calculations-and-tie-handling)
- [4-22 可纠错误的唯一性 Uniqueness of Correctable Errors](#_4-22-可纠错误的唯一性-uniqueness-of-correctable-errors)
  - [4-22-1 唯一性证明 Uniqueness Proof](#_4-22-1-唯一性证明-uniqueness-proof)
  - [4-22-2 部分查找表与完整查找表 Partial and Complete Tables](#_4-22-2-部分查找表与完整查找表-partial-and-complete-tables)
- [4-23 六位码的伴随式表 A Six-Bit Syndrome Table](#_4-23-六位码的伴随式表-a-six-bit-syndrome-table)
  - [4-23-1 单比特错误的伴随式 Syndromes of Single-Bit Errors](#_4-23-1-单比特错误的伴随式-syndromes-of-single-bit-errors)
  - [4-23-2 补齐剩余陪集 Completing the Remaining Coset](#_4-23-2-补齐剩余陪集-completing-the-remaining-coset)

## 4-16 系统编码 Systematic Encoding

### 4-16-1 信息映射 Information Mapping

经**信源编码 Source Coding** 后，消息可表示为向量 $\boldsymbol u\in\mathbb F_q^k$。

:::: definition 信道编码 Channel Coding

对 $[n,k,d]$ **线性码 Linear Code** $C$，**信道编码 Channel Coding** 使用满行秩**生成矩阵 Generator Matrix** $G$，将信息映射为

$$
\boldsymbol c=\boldsymbol uG\in C.
$$

::::

其中：

- $\boldsymbol u$：信息向量；
- $\boldsymbol c$：**码字 Codeword**；
- $G$：生成矩阵。

码率为 $R_c=k/n$。

---

### 4-16-2 系统形式 Systematic Form

:::: definition 系统编码 Systematic Encoding

**系统编码 Systematic Encoding** 在码字的固定坐标中保留信息向量。若 $G=[I_k\;X]$，其输出为

$$
\boldsymbol c=(\boldsymbol u,\boldsymbol uX).
$$

前 $k$ 个符号为**信息符号 Information Symbols**，后 $n-k$ 个符号为**校验符号 Check Symbols**。

::::

正确译码得到 $\boldsymbol c$ 后，直接读取前 $k$ 个坐标即可恢复 $\boldsymbol u$。

例如，在 $\mathbb F_2$ 上取

$$
G=\begin{bmatrix}
1&0&1&1\\
0&1&0&1
\end{bmatrix},
$$

则 $(1,0)G=1011$、$(0,1)G=0101$、$(1,1)G=1110$，生成的码为

$$
C=\{0000,1011,0101,1110\}.
$$

:::: stem L4-3-E1

在 $\mathbb F_2$ 上，设

$$
S=\{1000,0110,0010,0001,1001\}.
$$

求所生成码的生成矩阵、校验约束和参数 $[n,k,d]$。

::::

:::: solution

其中 $0110+0010=0100$，所以 $S$ 张成四个标准基向量，生成矩阵可取 $G=I_4$。对应码为 $\mathbb F_2^4$，参数为 $[4,4,1]$，**对偶码 Dual Code** 仅包含零向量。

此时没有非平凡校验约束，所有接收向量均为码字，因而没有检错能力。

> [!NOTE]
> 为统一矩阵记号，可将 $H$ 视为 $0\times4$ 空矩阵，伴随式长度为零。

::::

## 4-17 陪集及其划分 Cosets and Partitions

### 4-17-1 陪集定义 Coset Definition

:::: definition 陪集 Coset

对任意 $\boldsymbol a\in\mathbb F_q^n$，码 $C$ 的**陪集 Coset** 为

$$
\boldsymbol a+C
=\left\{\boldsymbol a+\boldsymbol c:\boldsymbol c\in C\right\}.
$$

::::

平移是双射，所以每个陪集包含 $q^k$ 个向量，并保持原码的两两距离。除了 $C=\boldsymbol0+C$ 本身，其他陪集不含零向量，因而不构成线性子空间。

---

### 4-17-2 陪集划分 Coset Partition

两个向量属于同一陪集，当且仅当它们的差是码字：

$$
\boldsymbol a+C=\boldsymbol b+C
\iff \boldsymbol a-\boldsymbol b\in C.
$$

若两个陪集有公共元素 $\boldsymbol z=\boldsymbol a+\boldsymbol c_1=\boldsymbol b+\boldsymbol c_2$，就有 $\boldsymbol a-\boldsymbol b=\boldsymbol c_2-\boldsymbol c_1\in C$，因此两个陪集相同。不同陪集互不相交，将 $\mathbb F_q^n$ 划分为

$$
\frac{q^n}{q^k}=q^{n-k}
$$

个大小相同的集合。

:::: stem L4-3-E2

设 $C=\{000,101,010,111\}$，它是一个 $[3,2]$ 二元线性码。

求 $C$ 的全部不同陪集，并判断 $010+C$、$100+C$ 分别等于哪个陪集。

::::

:::: solution

全部向量只分为两个不同陪集：

$$
\begin{aligned}
C&=\{000,101,010,111\},\\
001+C&=\{001,100,011,110\}.
\end{aligned}
$$

例如 $010+C=C$（因 $010\in C$），$100+C=001+C$（因 $100-001=101\in C$）。更换代表元不一定产生新的陪集。

::::

## 4-18 陪集首与标准阵列 Coset Leaders and Standard Arrays

### 4-18-1 陪集首 Coset Leaders

:::: definition 陪集首 Coset Leader

陪集中**汉明重量 Hamming Weight** 最小的向量称为**陪集首 Coset Leader**。

::::

一个陪集可能有多个同重量的最小向量，构造译码器时需要固定其中一个。

---

### 4-18-2 标准阵列的构造 Constructing a Standard Array

:::: definition 标准阵列 Standard Array

**标准阵列 Standard Array** 的首行依次列出码字 $\boldsymbol c_1=\boldsymbol0,\boldsymbol c_2,\ldots,\boldsymbol c_{q^k}$。其余每行选一个尚未列出的陪集首 $\boldsymbol e_i$，再填入

$$
\boldsymbol e_i+\boldsymbol c_1,
\boldsymbol e_i+\boldsymbol c_2,
\ldots,
\boldsymbol e_i+\boldsymbol c_{q^k}.
$$

::::

阵列共有 $q^{n-k}$ 行、$q^k$ 列，每个 $\mathbb F_q^n$ 向量恰好出现一次。同一列中的元素都按该行陪集首译为列顶的码字。

对 $C=\{0000,1011,0101,1110\}$，可选陪集首 $0000$、$0001$、$0010$、$1000$。其中 $0001+C$ 同时含有重量为 $1$ 的 $0001$ 和 $0100$，两者都可以担任该陪集的陪集首。

![alt text](<Lecture 4-3.attachments/standard-array-cosets.png>)

## 4-19 最近邻译码 Nearest-Neighbor Decoding

### 4-19-1 错误图样 Error Patterns

:::: definition 错误图样 Error Pattern

设发送码字为 $\boldsymbol c$，接收向量为 $\boldsymbol y$。**错误图样 Error Pattern** 定义为

$$
\boldsymbol e=\boldsymbol y-\boldsymbol c,
\qquad
\boldsymbol e\in\boldsymbol y+C.
$$

::::

线性码满足 $-C=C$，所以 $\boldsymbol y-C=\boldsymbol y+C$。遍历全部候选码字 $\boldsymbol c\in C$，等价于遍历接收向量所在陪集 $\boldsymbol y+C$ 中的全部错误图样 $\boldsymbol e$。

---

### 4-19-2 最近邻规则 Nearest-Neighbor Rule

:::: definition 最近邻译码 Nearest-Neighbor Decoding

**最近邻译码 Nearest-Neighbor Decoding** 选取与接收向量**汉明距离 Hamming Distance** 最小的码字：

$$
\widehat{\boldsymbol c}\in\operatorname*{arg\,min}_{\boldsymbol c\in C}d_H(\boldsymbol y,\boldsymbol c).
$$

::::

由汉明距离与重量的关系，

$$
d_H(\boldsymbol y,\boldsymbol c)
=\operatorname{wt}(\boldsymbol y-\boldsymbol c)
=\operatorname{wt}(\boldsymbol e).
$$

因此，选取 $\boldsymbol y+C$ 的陪集首 $\widehat{\boldsymbol e}$ 后，输出

$$
\widehat{\boldsymbol c}=\boldsymbol y-\widehat{\boldsymbol e}.
$$

> [!NOTE]
> 在符号独立出错的 $q$ 元对称信道上，若错误率 $p<(q-1)/q$，最近邻规则等价于**最大似然译码 Maximum-Likelihood Decoding**。对非对称信道或各符号可靠度不等的情形，应改用相应的概率度量。

:::: stem L4-3-E3

对 $C=\{0000,1011,0101,1110\}$，沿用上节标准阵列，分别译码 $\boldsymbol y_1=1101$ 和 $\boldsymbol y_2=1111$，并判断最近码字是否唯一。

::::

:::: solution

对 $\boldsymbol y=1101$，标准阵列给出陪集首 $1000$，因此

$$
\widehat{\boldsymbol c}=1101+1000=0101.
$$

该陪集只有一个重量为 $1$ 的向量，所以最近码字唯一。对 $\boldsymbol y=1111$，选用陪集首 $0001$ 时得到

$$
\widehat{\boldsymbol c}=1111+0001=1110.
$$

若改选同一陪集中的 $0100$，则输出 $1011$。两个候选码字与接收向量的距离均为 $1$；该码的**最小距离 Minimum Distance** 为 $2$，无法保证任意单比特错误都能唯一纠正。

::::

## 4-20 伴随式及其性质 Syndromes and Their Properties

### 4-20-1 伴随式定义 Syndrome Definition

:::: definition 伴随式 Syndrome

设 $H$ 为 $C$ 的**校验矩阵 Parity-Check Matrix**。向量 $\boldsymbol y$ 的**伴随式 Syndrome** 为

$$
S(\boldsymbol y)=\boldsymbol yH^{\mathsf T}
\in\mathbb F_q^{n-k}.
$$

::::

伴随式的数值依赖于所选 $H$。更换校验矩阵的基会改变伴随式坐标，但不会改变哪些向量属于同一陪集。

---

### 4-20-2 线性性与陪集对应 Linearity and Coset Correspondence

矩阵乘法直接给出线性性和零伴随式判据：

$$
\begin{aligned}
S(\boldsymbol u+\boldsymbol v)&=S(\boldsymbol u)+S(\boldsymbol v),\\
S(\boldsymbol u)=\boldsymbol0&\iff\boldsymbol u\in C.
\end{aligned}
$$

两个向量的伴随式相同，当且仅当它们属于同一陪集：

$$
\begin{aligned}
S(\boldsymbol u)=S(\boldsymbol v)
&\iff S(\boldsymbol u-\boldsymbol v)=\boldsymbol0\\
&\iff\boldsymbol u-\boldsymbol v\in C\\
&\iff\boldsymbol u+C=\boldsymbol v+C.
\end{aligned}
$$

由于 $H$ 的秩为 $n-k$，映射 $S:\mathbb F_q^n\to\mathbb F_q^{n-k}$ 满射，恰有 $q^{n-k}$ 个不同伴随式。每个伴随式唯一标识一个陪集。

---

### 4-20-3 错误图样的伴随式 Syndrome of an Error Pattern

对于 $\boldsymbol y=\boldsymbol c+\boldsymbol e$，有

$$
S(\boldsymbol y)=S(\boldsymbol c)+S(\boldsymbol e)=S(\boldsymbol e).
$$

因此伴随式仅取决于错误图样，与发送码字无关。零伴随式说明接收向量属于 $C$；但若错误图样本身是非零码字，伴随式同样为零，从而造成漏检。

## 4-21 伴随式查表译码 Syndrome Look-Up Decoding

### 4-21-1 查找表与译码步骤 Look-Up Table and Decoding Steps

:::: definition 伴随式查找表 Syndrome Look-Up Table

**伴随式查找表 Syndrome Look-Up Table** 为每个伴随式保存一个选定的陪集首。

::::

查找表仅需保存 $q^{n-k}$ 个陪集首，远少于完整标准阵列中的 $q^n$ 个向量。

对四位码 $C=\{0000,1011,0101,1110\}$ 取

$$
H=\begin{bmatrix}
1&0&1&0\\
1&1&0&1
\end{bmatrix},
$$

可得到下表。

| 伴随式 $S(\boldsymbol e)$ | 选定的陪集首 $\boldsymbol e$ |
| --- | --- |
| $00$ | $0000$ |
| $01$ | $0001$ |
| $10$ | $0010$ |
| $11$ | $1000$ |

译码步骤：

1. 计算接收向量的伴随式 $S(\boldsymbol y)$；
2. 查表取得对应的陪集首 $\widehat{\boldsymbol e}$；
3. 输出 $\widehat{\boldsymbol c}=\boldsymbol y-\widehat{\boldsymbol e}$。

在 $\mathbb F_2$ 中减法与加法相同；在一般有限域上须按域减法恢复码字。

---

### 4-21-2 查表计算与平局选择 Lookup Calculations and Tie Handling

沿用 L4-3-E3 中的接收向量，伴随式查表译码计算如下：

$$
\begin{aligned}
S(1101)&=(1,1),
&\widehat{\boldsymbol c}&=1101+1000=0101,\\
S(1111)&=(0,1),
&\widehat{\boldsymbol c}&=1111+0001=1110.
\end{aligned}
$$

构造查找表时，也可按重量由低到高枚举向量，每遇到尚未出现的伴随式即记录该向量为陪集首；若多个同重量向量对应同一伴随式，则按预先约定择一保留。

## 4-22 可纠错误的唯一性 Uniqueness of Correctable Errors

### 4-22-1 唯一性证明 Uniqueness Proof

设码的最小距离为 $d$，保证纠错能力为

$$
t=\left\lfloor\frac{d-1}{2}\right\rfloor.
$$

若两个不同错误图样 $\boldsymbol e_1$、$\boldsymbol e_2$ 均满足重量不超过 $t$，则它们的伴随式必不相同。否则 $\boldsymbol e_1-\boldsymbol e_2\in C\setminus\{\boldsymbol0\}$，但

$$
\operatorname{wt}(\boldsymbol e_1-\boldsymbol e_2)
\leq\operatorname{wt}(\boldsymbol e_1)+\operatorname{wt}(\boldsymbol e_2)
\leq2t<d,
$$

与最小距离定义矛盾。

---

### 4-22-2 部分查找表与完整查找表 Partial and Complete Tables

因此，重量不超过 $t$ 的错误图样都是所在陪集中唯一的最小重量向量。

> [!NOTE]
> 若译码器仅在保证纠错范围内工作，查找表可只保存重量不超过 $t$ 的错误图样，遇到表外伴随式时报告译码失败；若要求完整最近邻译码，则需为其余陪集补选陪集首。

重量不超过 $t$ 的错误图样数为

$$
\sum_{i=0}^{t}\binom ni(q-1)^i
$$

个。重量超过 $t$ 的错误不再保证都能正确纠正。

:::: stem L4-3-E4

设二元校验矩阵 $H$ 的各列互不相同，且每列重量均为奇数。

证明任意非零码字的重量至少为 $4$。

::::

:::: solution

奇重量列必非零，不同的二元非零列又不可能两两相关。

对任意三列 $\boldsymbol h_i,\boldsymbol h_j,\boldsymbol h_\ell$，在 $\mathbb F_2$ 中其各分量之和的奇偶性满足

$$
\sum_r(h_{ri}+h_{rj}+h_{r\ell})=1+1+1=1,
$$

故三列之和不为零。任意至多三列都线性无关，于是每个非零码字的重量至少为 $4$；当码包含非零码字时，$d(C)\geq4$。

::::

## 4-23 六位码的伴随式表 A Six-Bit Syndrome Table

### 4-23-1 单比特错误的伴随式 Syndromes of Single-Bit Errors

考虑二元校验矩阵

$$
H=\begin{bmatrix}
1&0&1&1&0&0\\
1&1&1&0&1&0\\
0&1&1&0&0&1
\end{bmatrix}.
$$

其六列均非零且互不相同，第 $2$、$3$、$4$ 列之和为零，故对应码为 $[6,3,3]$ 码，可以纠正任意单比特错误。若 $\boldsymbol e_i$ 仅在第 $i$ 位为 $1$，则 $S(\boldsymbol e_i)$ 即为 $H$ 第 $i$ 列的转置。

---

### 4-23-2 补齐剩余陪集 Completing the Remaining Coset

零错误和六个单比特错误共覆盖七个伴随式，剩余伴随式为 $101$。满足该伴随式的最小错误重量为 $2$，例如

$$
S(000101)=S(001010)=S(110000)=101.
$$

固定选用 $000101$ 作为陪集首后，即得完整的 $8$ 项查找表。这样可使译码器对所有接收向量均有输出，但仍无法纠正任意双比特错误。

![alt text](<Lecture 4-3.attachments/six-bit-syndrome-table.png>)
