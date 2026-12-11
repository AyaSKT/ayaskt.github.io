---
lastUpdated: 2026-11-06T17:20:19+08:00
---

# 2 Detection, Correction and Decoding

## 章节目录

- [2-1 分组码与信息传输率 Block Codes and Transmission Rate](#_2-1-分组码与信息传输率-block-codes-and-transmission-rate)
  - [2-1-1 字母表、字与码字 Alphabet, Words and Codewords](#_2-1-1-字母表、字与码字-alphabet-words-and-codewords)
  - [2-1-2 信息传输率 Transmission Rate](#_2-1-2-信息传输率-transmission-rate)
- [2-2 汉明距离与最小距离 Hamming and Minimum Distance](#_2-2-汉明距离与最小距离-hamming-and-minimum-distance)
  - [2-2-1 汉明距离 Hamming Distance](#_2-2-1-汉明距离-hamming-distance)
  - [2-2-2 距离的基本性质 Metric Properties](#_2-2-2-距离的基本性质-metric-properties)
  - [2-2-3 码的最小距离 Minimum Distance of a Code](#_2-2-3-码的最小距离-minimum-distance-of-a-code)
- [2-3 最近邻译码 Nearest Neighbour Decoding](#_2-3-最近邻译码-nearest-neighbour-decoding)
  - [2-3-1 译码规则 Decoding Rule](#_2-3-1-译码规则-decoding-rule)
  - [2-3-2 非法接收字与并列最近邻 Invalid Words and Tied Neighbours](#_2-3-2-非法接收字与并列最近邻-invalid-words-and-tied-neighbours)
- [2-4 最小距离与检错能力 Minimum Distance and Error Detection](#_2-4-最小距离与检错能力-minimum-distance-and-error-detection)
  - [2-4-1 检错能力的定义 Error-Detecting Capability](#_2-4-1-检错能力的定义-error-detecting-capability)
  - [2-4-2 检错定理 Error-Detection Theorem](#_2-4-2-检错定理-error-detection-theorem)
- [2-5 最小距离与纠错能力 Minimum Distance and Error Correction](#_2-5-最小距离与纠错能力-minimum-distance-and-error-correction)
  - [2-5-1 纠错能力的定义 Error-Correcting Capability](#_2-5-1-纠错能力的定义-error-correcting-capability)
  - [2-5-2 纠错定理 Error-Correction Theorem](#_2-5-2-纠错定理-error-correction-theorem)
- [2-6 码的构造与计算 Code Construction and Calculations](#_2-6-码的构造与计算-code-construction-and-calculations)
  - [2-6-1 检错与纠错的距离条件 Distance Requirements for Detection and Correction](#_2-6-1-检错与纠错的距离条件-distance-requirements-for-detection-and-correction)
  - [2-6-2 约束码的码字计数 Counting Codewords under Constraints](#_2-6-2-约束码的码字计数-counting-codewords-under-constraints)
  - [2-6-3 四消息两重检错的最短编码 Shortest Code for Four Messages](#_2-6-3-四消息两重检错的最短编码-shortest-code-for-four-messages)
- [2-7 编码理论的主要问题 Main Problems in Coding Theory](#_2-7-编码理论的主要问题-main-problems-in-coding-theory)
  - [2-7-1 码率与差错能力的权衡 Rate and Error-Correction Trade-Off](#_2-7-1-码率与差错能力的权衡-rate-and-error-correction-trade-off)
  - [2-7-2 码结构与实现复杂度 Code Structure and Implementation Complexity](#_2-7-2-码结构与实现复杂度-code-structure-and-implementation-complexity)

## 2-1 分组码与信息传输率 Block Codes and Transmission Rate

### 2-1-1 字母表、字与码字 Alphabet, Words and Codewords

:::: definition 分组码 Block Code
设**码字母表 Code Alphabet** 为 $A=\{a_1,\ldots,a_q\}$，$q\ge2$。长度为 $n$ 的 **$q$ 元字 $q$-ary Word** 是 $A^n$ 中的元素，其中

$$
A^n=\{(u_1,u_2,\ldots,u_n):u_i\in A\}.
$$

长度为 $n$ 的 **$q$ 元分组码 $q$-ary Block Code** 是非空子集 $C\subseteq A^n$，$C$ 中的元素称为**码字 Codeword**。
::::

其中：

- $q$：字母表中符号的数量；
- $n$：每个字的长度；
- $u_i$：字的第 $i$ 个符号。

全部长度为 $n$ 的字都属于 $A^n$，只有被编码规则选中的字才属于 $C$。

:::: definition 码的大小 Size of a Code
码字数目称为**码的大小 Size**，记为

$$
M=\lvert C\rvert.
$$

长度为 $n$、大小为 $M$ 的码记作 $(n,M)$ 码。字母表为 $\{0,1\}$ 时称为**二元码 Binary Code**，字母表为 $\{0,1,2\}$ 时称为**三元码 Ternary Code**。
::::

实际应用中，码字母表常取为含 $q$ 个元素的**有限域 Finite Field** $\mathbb F_q$。其运算规则在下一章中讨论。

:::: stem L2-E1
取 $A=\{0,1\}$、$n=3$，列出 $A^3$ 的全部元素，并判断 $C=\{000,011,101,110\}$ 是否构成分组码，给出参数 $(n,M)$。
::::

:::: solution
每个位置有两种选择，共有 $2^3=8$ 个字：

$$
A^3=\{000,001,010,011,100,101,110,111\}.
$$

$C$ 是 $A^3$ 的非空子集，包含 $4$ 个长度为 $3$ 的码字，因此是二元 $(3,4)$ 码。
::::

---

### 2-1-2 信息传输率 Transmission Rate

:::: definition 信息传输率 Transmission Rate
$q$ 元 $(n,M)$ 码 $C$ 的**信息传输率 Transmission Rate**，也称码率，定义为

$$
R(C)=\frac{\log_qM}{n}=\frac{\log_q\lvert C\rvert}{n}.
$$
::::

$M$ 个可区分消息对应 $\log_qM$ 个 $q$ 元信息符号，每个码字占用 $n$ 个发送符号。若 $M=q^k$，则 $R(C)=k/n$。

由 $1\le M\le q^n$ 可得

$$
0\le R(C)\le1.
$$

$R(C)=1$ 等价于 $C=A^n$，此时全部长度为 $n$ 的字都被用作码字。固定信道符号速率时，码率越大，单位时间可承载的信息越多。

:::: stem L2-E2
求下列三个二元码的参数 $(n,M)$ 和码率：

$$
\begin{aligned}
C_1&=\{00,01,10,11\},\\
C_2&=\{000,011,101,110\},\\
C_3&=\{00000,01111,10110,11001\}.
\end{aligned}
$$
::::

:::: solution
三个码都含四个码字，每个码字承载 $\log_24=2$ 个信息比特。因此

| 码 | 参数 $(n,M)$ | 码率 |
| --- | --- | --- |
| $C_1$ | $(2,4)$ | $2/2=1$ |
| $C_2$ | $(3,4)$ | $2/3$ |
| $C_3$ | $(5,4)$ | $2/5$ |
::::

:::: stem L2-E3
求三元码 $C=\{012,220,222,111\}$ 的码率。
::::

:::: solution
该码满足 $q=3$、$n=3$、$M=4$，所以

$$
R(C)=\frac{\log_34}{3}\approx0.42062.
$$

计算码率时，对数底数与字母表大小一致。
::::

## 2-2 汉明距离与最小距离 Hamming and Minimum Distance

### 2-2-1 汉明距离 Hamming Distance

若发送 $w=0011000$，收到 $x=1010000$，则第 $1$ 位和第 $4$ 位发生了差错。逐位比较两个等长字即可统计差错数。

:::: definition 汉明距离 Hamming Distance
对 $x,y\in A^n$，**汉明距离 Hamming Distance** $d(x,y)$ 是它们取值不同的位置数：

$$
d(x,y)=\#\{i:x_i\ne y_i\}
=\sum_{i=1}^{n}d(x_i,y_i),
$$

其中单个位置的距离为

$$
d(x_i,y_i)=
\begin{cases}
1,&x_i\ne y_i,\\
0,&x_i=y_i.
\end{cases}
$$
::::

汉明距离只统计符号不同的位置数，不比较数值差的大小，对非二元字母表同样适用。

:::: stem L2-E4
分别计算下面两组字的 $d(x,y)$、$d(y,z)$ 与 $d(z,x)$：

1. $A=\{0,1\}$，$x=01010$，$y=01101$，$z=11101$；
2. $A=\{0,1,2,3,4\}$，$x=1234$，$y=1423$，$z=3214$。
::::

:::: solution
第一组中，$x,y$ 在第 $3,4,5$ 位不同，$y,z$ 在第 $1$ 位不同，$z,x$ 在第 $1,3,4,5$ 位不同，所以

$$
d(x,y)=3,\qquad d(y,z)=1,\qquad d(z,x)=4.
$$

第二组中，$x,y$ 在第 $2,3,4$ 位不同，$y,z$ 在全部四位不同，$z,x$ 在第 $1,3$ 位不同，所以

$$
d(x,y)=3,\qquad d(y,z)=4,\qquad d(z,x)=2.
$$
::::

---

### 2-2-2 距离的基本性质 Metric Properties

对任意 $x,y,z\in A^n$，汉明距离满足

$$
\begin{gathered}
0\le d(x,y)\le n,\\
d(x,y)=0\iff x=y,\\
d(x,y)=d(y,x),\\
d(x,z)\le d(x,y)+d(y,z).
\end{gathered}
$$

最后一个关系是**三角不等式 Triangle Inequality**。若某个位置满足 $x_i\ne z_i$，则 $x_i\ne y_i$ 与 $y_i\ne z_i$ 至少有一个成立，因此

$$
d(x_i,z_i)\le d(x_i,y_i)+d(y_i,z_i).
$$

对全部位置求和即可得到三角不等式。其余性质由不同位置的数量直接得到。

---

### 2-2-3 码的最小距离 Minimum Distance of a Code

:::: definition 最小距离与码参数 Minimum Distance and Code Parameters
对至少含两个码字的码 $C$，**最小距离 Minimum Distance** 定义为

$$
d(C)=\min\{d(x,y):x,y\in C,\ x\ne y\}.
$$

码长为 $n$、大小为 $M$、最小距离为 $d$ 的码记作 $(n,M,d)$ 码。这三个数称为**码参数 Code Parameters**。
::::

:::: stem L2-E5
已知码 $C$ 包含 $x=1001001$ 与 $y=1011100$，计算 $d(x,y)$，并说明能够对 $d(C)$ 作出何种判断。
::::

:::: solution
两个码字在第 $3,5,7$ 位不同，故 $d(x,y)=3$。最小距离是在全部不同码字对中取最小值，所以

$$
d(C)\le3.
$$

其余码字对的距离可能更小，不能仅由这两个码字断定 $d(C)=3$。
::::

:::: stem L2-E6
构造一个三元码，要求码长为 $6$、码率为 $1/6$、最小距离为 $6$。
::::

:::: solution
由码率条件

$$
\frac{\log_3M}{6}=\frac16,
$$

得到 $M=3$。取

$$
C=\{000000,111111,222222\}.
$$

任意两个不同码字在全部 $6$ 个位置上均不同，故 $d(C)=6$，该码为三元 $(6,3,6)$ 码。
::::

## 2-3 最近邻译码 Nearest Neighbour Decoding

### 2-3-1 译码规则 Decoding Rule

:::: definition 最近邻译码 Nearest Neighbour Decoding
**最近邻译码 Nearest Neighbour Decoding**，也称**最小距离译码 Minimum Distance Decoding**，选择一个与接收字距离最小的码字：

$$
\widehat w\in\operatorname*{arg\,min}_{c\in C}d(x,c).
$$
::::

其中：

- $C$：发送端使用的码；
- $w\in C$：实际发送码字；
- $x\in A^n$：接收字；
- $\widehat w\in C$：译码器输出的码字估计。

所选 $\widehat w$ 满足

$$
d(x,\widehat w)\le d(x,c),\qquad\forall c\in C.
$$

若 $x\in C$，译码器直接输出 $x$。但原码字可能已因差错变为另一合法码字，故此时不能断定传输无差错。

---

### 2-3-2 非法接收字与并列最近邻 Invalid Words and Tied Neighbours

若 $x\notin C$，则必然发生了差错。若存在多个码字与 $x$ 同为最近，可按预先约定择一输出，但无法保证恢复原发送码字。

:::: stem L2-E7
考虑二元码

$$
C=\{0000,0011,1000,1100,0001,1001\}.
$$

收到 $0111$ 时，求最近邻译码结果；若收到 $0011$，判断能否确定它就是原发送码字。
::::

:::: solution
接收字 $0111$ 与各码字的距离为

$$
\begin{aligned}
d(0111,0000)&=3, &d(0111,0011)&=1,\\
d(0111,1000)&=4, &d(0111,1100)&=3,\\
d(0111,0001)&=2, &d(0111,1001)&=3.
\end{aligned}
$$

最近码字唯一，因此译为 $0011$。

直接收到 $0011$ 时，译码器也输出 $0011$。但它可能由 $0001$ 的第三位翻转产生，故无法据此确认原发送码字。
::::

## 2-4 最小距离与检错能力 Minimum Distance and Error Detection

### 2-4-1 检错能力的定义 Error-Detecting Capability

基于码字集合的**差错检测 Error Detection** 采用规则

$$
x\notin C\quad\Longrightarrow\quad\text{检测到差错}.
$$

若差错把一个码字变成另一个码字，则接收字仍属于 $C$，这次差错会被漏检。

:::: definition 多重检错码 Multiple-Error-Detecting Code
设 $u$ 为正整数。若对任意发送码字 $w\in C$ 和接收字 $x$，只要

$$
1\le d(w,x)\le u,
$$

就有 $x\notin C$，则称 $C$ 为 **$u$ 重检错码 $u$-Error-Detecting Code**。

若 $C$ 是 $u$ 重检错码，但不是 $u+1$ 重检错码，则称其**恰为 $u$ 重检错码 Exactly $u$-Error-Detecting Code**。
::::

$u$ 重检错要求能够检测任意 $1$ 至 $u$ 位差错；因此，$u$ 重检错码对任意 $1\le\ell\le u$ 均为 $\ell$ 重检错码。

:::: stem L2-E8
分别求下列两个码所保证的最大检错数：

$$
C_1=\{000,101,011,110\},\qquad
C_2=\{0000,1111\}.
$$
::::

:::: solution
$C_1$ 中所有码字满足偶校验，任意一位差错都会产生非法码字。但 $000\to101$ 是一次两位差错，接收字仍属于 $C_1$，所以它恰为一重检错码。

$C_2$ 中一至三位差错都不能把一个码字变成另一个码字。四位全部翻转会在两个码字之间转换，所以它恰为三重检错码。
::::

---

### 2-4-2 检错定理 Error-Detection Theorem

对至少含两个码字的码 $C$，定理 2.1.10 给出

$$
\boxed{C\text{ 是 }u\text{ 重检错码}\iff d(C)\ge u+1.}
$$

因此，最小距离为 $d$ 的码恰能保证检测 $d-1$ 位差错。

#### 1. 充分性

若 $d(C)\ge u+1$，发送 $w\in C$ 后产生满足 $1\le d(w,x)\le u$ 的接收字，则 $x$ 不可能是另一个码字。否则

$$
d(C)\le d(w,x)\le u,
$$

与 $d(C)\ge u+1$ 矛盾，所以差错必被检测。

#### 2. 必要性

若 $d(C)\le u$，可取两个不同码字 $c_1,c_2$，使

$$
1\le d(c_1,c_2)=d(C)\le u.
$$

若发送 $c_1$ 时恰好在这 $d(C)$ 个位置发生差错并变为 $c_2$，则接收字仍为合法码字。此类至多 $u$ 位的差错会被漏检，故 $C$ 不具有 $u$ 重检错能力。

## 2-5 最小距离与纠错能力 Minimum Distance and Error Correction

### 2-5-1 纠错能力的定义 Error-Correcting Capability

**差错纠正 Error Correction** 要求译码输出等于发送码字。对最近邻译码，需要原发送码字是接收字的唯一最近邻。

:::: definition 多重纠错码 Multiple-Error-Correcting Code
若任意发送码字在受到至多 $v$ 位差错后，最近邻译码都能唯一恢复该码字，则称 $C$ 为 **$v$ 重纠错码 $v$-Error-Correcting Code**。

若具有 $v$ 重纠错能力，但不具有 $v+1$ 重纠错能力，则称其**恰为 $v$ 重纠错码 Exactly $v$-Error-Correcting Code**。
::::

具有 $v$ 重纠错能力的码，也具有任意 $\ell\le v$ 重纠错能力。

---

### 2-5-2 纠错定理 Error-Correction Theorem

对至少含两个码字的码 $C$，定理 2.1.11 给出

$$
\boxed{C\text{ 是 }v\text{ 重纠错码}\iff d(C)\ge2v+1.}
$$

最小距离为 $d$ 的码，所保证的最大纠错数为

$$
\boxed{t=\left\lfloor\frac{d-1}{2}\right\rfloor.}
$$

#### 1. 充分性

设 $d(C)\ge2v+1$，发送 $w$ 后收到满足 $d(w,x)\le v$ 的字 $x$。对任何其他码字 $c\ne w$，三角不等式给出

$$
\begin{aligned}
d(x,c)&\ge d(w,c)-d(w,x)\\
&\ge2v+1-v\\
&=v+1>d(x,w).
\end{aligned}
$$

因此，$w$ 是距离 $x$ 唯一最近的码字。

#### 2. 必要性

若存在两个不同码字 $c_1,c_2$，满足

$$
s=d(c_1,c_2)\le2v,
$$

在两者不同的 $s$ 个位置中，选取 $\lfloor s/2\rfloor$ 个位置改取 $c_2$ 的符号，其余位置保留 $c_1$ 的符号，构造字 $x$，则

$$
d(x,c_1)=\left\lfloor\frac{s}{2}\right\rfloor\le v,
\qquad
d(x,c_2)=\left\lceil\frac{s}{2}\right\rceil\le v.
$$

同一接收字 $x$ 既可能由 $c_1$ 经至多 $v$ 位差错产生，也可能由 $c_2$ 经至多 $v$ 位差错产生。译码器无法同时保证恢复原码字，故 $v$ 重纠错要求 $d(C)\ge2v+1$。

:::: stem L2-E9
求五比特重复码 $C_3=\{00000,11111\}$ 所保证的最大纠错数，并给出超过此范围后译错的例子。
::::

:::: solution
两个码字的距离为 $5$，所以

$$
t=\left\lfloor\frac{5-1}{2}\right\rfloor=2.
$$

若 $00000$ 经三位差错变成 $11100$，则

$$
d(11100,00000)=3,\qquad d(11100,11111)=2,
$$

最近邻译码会输出 $11111$，无法恢复原码字。
::::

> [!NOTE]
> 对五比特重复码，最近邻译码等价于多数表决：至多两位翻转时，至少三位保持原值，译码必然正确。

:::: stem L2-E10
给定码

$$
C_4=\{00000,01111,10110,11001\}.
$$

求最小距离，以及所保证的最大检错数和最大纠错数。
::::

:::: solution
不同码字之间的距离为 $3$ 或 $4$，故

$$
d(C_4)=3,\qquad
u_{\max}=d-1=2,\qquad
t=\left\lfloor\frac{d-1}{2}\right\rfloor=1.
$$

该码可保证两重检错或一重纠错。由于检错与纠错的处理规则不同，具备两重检错能力并不意味着能纠正两位差错。
::::

## 2-6 码的构造与计算 Code Construction and Calculations

### 2-6-1 检错与纠错的距离条件 Distance Requirements for Detection and Correction

构造码时，先把检错或纠错要求转化为最小距离要求。$u$ 重检错要求 $d\ge u+1$，$v$ 重纠错要求 $d\ge2v+1$。

:::: stem L2-E11
构造一个二元 $(6,8)$ 码，使其能够纠正任意一位差错，并求码率。
::::

:::: solution
一重纠错要求 $d\ge3$。可取

$$
\begin{aligned}
C=\{&000000,001011,010111,111001,\\
&011100,110010,101110,100101\}.
\end{aligned}
$$

集合中共有 $8$ 个长度为 $6$ 的码字，任意两个不同码字的距离为 $3$ 或 $4$，例如

$$
d(000000,001011)=3,\qquad
d(001011,010111)=3.
$$

因此该码参数为 $(6,8,3)$，具有一重纠错能力，且

$$
R(C)=\frac{\log_28}{6}=\frac12.
$$
::::

:::: stem L2-E12
构造一个二元 $(5,2)$ 码，使其能够检测任意一至四位差错，并求码率。
::::

:::: solution
四重检错要求 $d\ge5$，而码长为 $5$ 限制 $d\le5$，故必有 $d=5$。取

$$
C=\{00000,11111\},
$$

即可满足要求，其码率为

$$
R(C)=\frac{\log_22}{5}=\frac15.
$$
::::

---

### 2-6-2 约束码的码字计数 Counting Codewords under Constraints

码率由满足约束的码字总数决定；若各坐标的取值相互独立，将各位置的可选数相乘即得 $M$。

:::: stem L2-E13
给定 $n\ge1$，考虑三元码

$$
C=\left\{(a_1,\ldots,a_n)\in\{0,1,2\}^n:
3\mid(a_1^2-1)\right\}.
$$

求 $R(C)$。
::::

:::: solution
约束等价于 $a_1^2\equiv1\pmod3$。代入 $a_1=0,1,2$，只有 $1,2$ 满足条件，所以第一位有两种选择，其余 $n-1$ 位各有三种选择。

因此

$$
M=2\cdot3^{n-1},
$$

码率为

$$
R(C)=\frac{\log_3\left(2\cdot3^{n-1}\right)}{n}
=\frac{n-1+\log_32}{n}.
$$
::::

---

### 2-6-3 四消息两重检错的最短编码 Shortest Code for Four Messages

:::: stem L2-E14
消息集合为 $\{00,01,10,11\}$。设计能够检测至多两位差错的二元定长编码，并使信息传输率尽可能大。
::::

:::: solution
四个消息要求 $M=4$，两重检错要求 $d\ge3$。可采用

$$
\begin{aligned}
00&\longmapsto00000,\\
01&\longmapsto01110,\\
10&\longmapsto10111,\\
11&\longmapsto11001.
\end{aligned}
$$

四个码字的六个两两距离为

$$
3,\quad4,\quad3,\quad3,\quad4,\quad3,
$$

所以 $d=3$，能够检测两位差错，码率为

$$
R=\frac{\log_24}{5}=\frac25.
$$

要证明码率最优，只需证明四个二元码字在 $d\ge3$ 时不能具有更短的码长。设第 $i$ 个位置上有 $r_i$ 个码字取 $1$，其余 $4-r_i$ 个取 $0$，该位置对全部六对码字的距离和贡献为

$$
r_i(4-r_i)\le4.
$$

全部码字对的距离和至少为 $6\times3=18$，而逐坐标计算得到的上界为 $4n$，因此

$$
18\le\sum_{1\le a<b\le4}d(c_a,c_b)\le4n.
$$

因此 $n\ge\lceil18/4\rceil=5$。上述码长为 $5$ 的编码已达最短码长，故在四消息二元定长编码中取得最大码率 $2/5$。
::::

![alt text](<Lecture 2.attachments/code-construction-examples.png>)

## 2-7 编码理论的主要问题 Main Problems in Coding Theory

### 2-7-1 码率与差错能力的权衡 Rate and Error-Correction Trade-Off

对于 $q$ 元 $(n,M,d)$ 码，$M$ 决定可区分消息的数目，$d$ 决定保证的检错、纠错能力。在固定 $q$ 与 $n$ 时，希望既增大 $M$，又增大 $d$。

可用两个归一化量刻画这一设计目标：

$$
R(C)=\frac{\log_qM}{n},
\qquad
\frac{d-1}{n}.
$$

第二个量对应保证可检测的差错数占码长的比例；保证可纠正的差错数为 $\lfloor(d-1)/2\rfloor$。增加冗余会降低码率，但为扩大码字间最小距离提供空间。

---

### 2-7-2 码结构与实现复杂度 Code Structure and Implementation Complexity

对缺乏代数结构的一般码，枚举码字、计算距离与搜索最近邻的复杂度都很高。为码字集合赋予**线性空间 Linear Space** 结构后，只需少量生成向量即可描述整个码，并据此设计高效的编码与译码算法。
