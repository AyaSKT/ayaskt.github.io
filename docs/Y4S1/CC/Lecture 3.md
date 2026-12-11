---
lastUpdated: 2026-11-06T17:22:03+08:00
---

# 3 Finite Fields

## 章节目录

- [3-1 码字空间与标量域 Codeword Space and Scalar Field](#_3-1-码字空间与标量域-codeword-space-and-scalar-field)
  - [3-1-1 码字坐标与标量 Codeword Coordinates and Scalars](#_3-1-1-码字坐标与标量-codeword-coordinates-and-scalars)
  - [3-1-2 逐坐标运算 Coordinatewise Operations](#_3-1-2-逐坐标运算-coordinatewise-operations)
- [3-2 域的公理与基本性质 Field Axioms and Basic Properties](#_3-2-域的公理与基本性质-field-axioms-and-basic-properties)
  - [3-2-1 域与有限域 Fields and Finite Fields](#_3-2-1-域与有限域-fields-and-finite-fields)
  - [3-2-2 零乘积与消去律 Zero Products and Cancellation](#_3-2-2-零乘积与消去律-zero-products-and-cancellation)
  - [3-2-3 二元域的运算 Binary Field Operations](#_3-2-3-二元域的运算-binary-field-operations)
- [3-3 同余与剩余类环 Congruence and Residue Class Rings](#_3-3-同余与剩余类环-congruence-and-residue-class-rings)
  - [3-3-1 同余、余数与运算相容性 Congruence, Remainders and Compatible Operations](#_3-3-1-同余、余数与运算相容性-congruence-remainders-and-compatible-operations)
  - [3-3-2 模整数的环结构 Ring Structure Modulo an Integer](#_3-3-2-模整数的环结构-ring-structure-modulo-an-integer)
  - [3-3-3 模四运算与逆元条件 Modulo-Four Arithmetic and Invertibility](#_3-3-3-模四运算与逆元条件-modulo-four-arithmetic-and-invertibility)
- [3-4 素域与逆元计算 Prime Fields and Inverse Computation](#_3-4-素域与逆元计算-prime-fields-and-inverse-computation)
  - [3-4-1 素数模数判据 Criterion for a Prime Modulus](#_3-4-1-素数模数判据-criterion-for-a-prime-modulus)
  - [3-4-2 域内运算与逆元求解 Field Arithmetic and Inverse Computation](#_3-4-2-域内运算与逆元求解-field-arithmetic-and-inverse-computation)
- [3-5 二元互补码字 Complementary Binary Codewords](#_3-5-二元互补码字-complementary-binary-codewords)

## 3-1 码字空间与标量域 Codeword Space and Scalar Field

### 3-1-1 码字坐标与标量 Codeword Coordinates and Scalars

设**码字母表 Code Alphabet** 为 $A$，长度为 $n$ 的**码字 Codeword** 属于 $A^n$，码 $C$ 是这些字的一个非空集合。要在码字之间进行线性运算，字母表需要支持加法与**标量乘法 Scalar Multiplication**。

:::: definition 有限域上的坐标空间 Coordinate Space over a Finite Field
当 $\mathbb F_q$ 是含有 $q$ 个元素的域时，**坐标空间 Coordinate Space** 为

$$
\mathbb F_q^n=\left\{(a_1,\ldots,a_n)\colon a_i\in\mathbb F_q\right\}.
$$

它采用逐坐标的加法与数乘，构成 $\mathbb F_q$ 上的**向量空间 Vector Space**。
::::

其中：

- $q$：字母表中的元素个数；
- $n$：码字的坐标数；
- $\mathbb F_q$：提供标量及运算规则的域。

---

### 3-1-2 逐坐标运算 Coordinatewise Operations

对 $\boldsymbol u,\boldsymbol v\in\mathbb F_q^n$ 和 $\lambda\in\mathbb F_q$，有

$$
\begin{aligned}
\boldsymbol u+\boldsymbol v&=(u_1+v_1,\ldots,u_n+v_n),\\
\lambda\boldsymbol u&=(\lambda u_1,\ldots,\lambda u_n).
\end{aligned}
$$

向量属于 $\mathbb F_q^n$，标量 $\lambda$ 取自 $\mathbb F_q$；各坐标上的加法与乘法均按 $\mathbb F_q$ 的运算规则进行。

## 3-2 域的公理与基本性质 Field Axioms and Basic Properties

### 3-2-1 域与有限域 Fields and Finite Fields

:::: definition 域 Field
**域 Field** 是配有加法与乘法的集合 $F$，其中存在不同的单位元 $0$ 和 $1$。对任意 $a,b,c\in F$，两种运算封闭，并满足

$$
\begin{gathered}
a+b=b+a,\qquad ab=ba,\\
(a+b)+c=a+(b+c),\qquad (ab)c=a(bc),\\
a(b+c)=ab+ac,\\
a+0=a,\qquad a\cdot1=a,\\
a+(-a)=0,\qquad aa^{-1}=1\quad(a\ne0).
\end{gathered}
$$

其中 $-a$ 为**加法逆元 Additive Inverse**，$a^{-1}$ 为非零元素 $a$ 的**乘法逆元 Multiplicative Inverse**。
::::

减法与除法由逆元定义：

$$
a-b=a+(-b),\qquad \frac{a}{b}=ab^{-1},\quad b\ne0.
$$

有理数域 $\mathbb Q$、实数域 $\mathbb R$ 与复数域 $\mathbb C$ 均满足上述公理，但均为无限域；有限码字母表需要使用元素个数有限的域。

:::: definition 有限域 Finite Field
元素个数有限的域称为**有限域 Finite Field**。元素个数称为域的**阶 Order**，含有 $q$ 个元素的域记为 $\mathbb F_q$。
::::

---

### 3-2-2 零乘积与消去律 Zero Products and Cancellation

由分配律，$0a=(0+0)a=0a+0a$。两端加上 $-(0a)$，得到

$$
0a=0.
$$

若 $ab=0$ 且 $a\ne0$，左乘 $a^{-1}$ 可得 $b=0$。因此，域中的零乘积满足

$$
ab=0\quad\Longrightarrow\quad a=0\ \text{或}\ b=0.
$$

同理可得**消去律 Cancellation Law**：当 $a\ne0$ 时，$ab=ac$ 蕴含 $b=c$。有限域消元中除以非零主元，即乘以该主元的乘法逆元。

---

### 3-2-3 二元域的运算 Binary Field Operations

:::: definition 二元域 Binary Field
**二元域 Binary Field** 为 $\mathbb F_2=\{0,1\}$，加法与乘法均按模 $2$ 进行。其非零元素满足

$$
1+1=0,\qquad 1\cdot1=1,\qquad 1^{-1}=1.
$$
::::

每个元素都是自身的加法逆元，因此

$$
-a=a,\qquad a-b=a+b,\quad a,b\in\mathbb F_2.
$$

这些等式逐坐标适用于二元向量。例如，$(1,0,1)+(1,1,0)=(0,1,1)$，二元码字的差可直接通过加法计算。

> [!NOTE]
> $\mathbb F_2$ 中的加法对应**异或 Exclusive OR，XOR**，乘法对应逻辑与（AND），二元编码器可直接用逻辑门实现。

![alt text](<Lecture 3.attachments/binary-field-operation-tables.png>)

## 3-3 同余与剩余类环 Congruence and Residue Class Rings

### 3-3-1 同余、余数与运算相容性 Congruence, Remainders and Compatible Operations

:::: definition 模同余 Congruence Modulo an Integer
对整数 $a,b$ 和 $m>1$，若 $m$ 整除 $a-b$，称 $a$ 与 $b$ 模 $m$ **同余 Congruence**，记为

$$
a\equiv b\pmod m
\quad\Longleftrightarrow\quad m\mid(a-b).
$$
::::

例如，$90\equiv30\pmod{12}$（因为 $90-30=5\times12$），$15\equiv3\pmod4$。两整数模 $m$ 同余，当且仅当它们除以 $m$ 的余数相同。

**带余除法 Division Algorithm** 给出

$$
a=mt+r,\qquad 0\le r<m.
$$

其中：

- $m$：正整数模数，且 $m>1$；
- $t$：整数商；
- $r$：由 $a,m$ 唯一确定的余数。

若 $a\equiv b\pmod m$ 且 $c\equiv d\pmod m$，则

$$
\begin{aligned}
a+c&\equiv b+d\pmod m,\\
a-c&\equiv b-d\pmod m,\\
ac&\equiv bd\pmod m.
\end{aligned}
$$

前两式由整除的线性性直接得到，乘法相容性由 $ac-bd=c(a-b)+b(c-d)$ 得到。因此，模 $m$ 加减乘法与取余顺序无关。

---

### 3-3-2 模整数的环结构 Ring Structure Modulo an Integer

:::: definition 剩余类环 Residue Class Ring
**剩余类环 Residue Class Ring** $\mathbb Z_m=\mathbb Z/m\mathbb Z$ 包含 $m$ 个同余类，通常用 $0,1,\ldots,m-1$ 表示。其加法与乘法定义为

$$
a\oplus b=(a+b)\bmod m,\qquad
a\odot b=ab\bmod m.
$$
::::

这些运算满足交换律、结合律与分配律，且保留 $0,1$ 两个单位元。元素 $a$ 的加法逆元是 $-a$ 所属的同余类，但非零元素不一定有乘法逆元。

:::: definition 含幺交换环 Commutative Ring with Identity
满足域公理中除「每个非零元素均有乘法逆元」以外条件的集合，称为**含幺交换环 Commutative Ring with Identity**。本讲中的**环 Ring** 均采用这一约定。
::::

整数集 $\mathbb Z$ 在通常加乘法下构成环，$\mathbb Z_m$ 在模运算下同样构成环。判定 $\mathbb Z_m$ 是否为域，只需检查所有非零元素是否均存在乘法逆元。

---

### 3-3-3 模四运算与逆元条件 Modulo-Four Arithmetic and Invertibility

:::: stem L3-E1
给定 $\mathbb Z_4=\{0,1,2,3\}$，加法与乘法均按模 $4$ 运算。判断 $\mathbb Z_4$ 是否为域，并检查元素 $2$ 是否存在乘法逆元。
::::

:::: solution
在 $\mathbb Z_4$ 中，$2\ne0$，但

$$
2\cdot2\equiv0\pmod4.
$$

若 $2^{-1}$ 存在，两端同乘 $2^{-1}$ 将得 $2=0$，产生矛盾。因此 $2$ 没有乘法逆元，$\mathbb Z_4$ 是环而非域。
::::

![alt text](<Lecture 3.attachments/modulo-four-operation-tables.png>)

## 3-4 素域与逆元计算 Prime Fields and Inverse Computation

### 3-4-1 素数模数判据 Criterion for a Prime Modulus

对整数 $m>1$，$\mathbb Z_m$ 构成域的充要条件为

$$
\mathbb Z_m\text{ 是域}
\quad\Longleftrightarrow\quad m\text{ 是素数}.
$$

若 $m=ab$ 为合数，其中 $1<a,b<m$，则 $a,b$ 在 $\mathbb Z_m$ 中均非零而 $ab=0$。这与域的零乘积性质矛盾。

若 $m=p$ 为素数，对任意 $1\le a<p$，都有 $\gcd(a,p)=1$。由**贝祖等式 Bézout Identity**，存在整数 $u,v$ 使

$$
ua+vp=1.
$$

对 $p$ 取模可得 $ua\equiv1\pmod p$，所以 $u\bmod p$ 是 $a$ 的乘法逆元。每个非零元素都有逆元，故 $\mathbb Z_p$ 是域。

:::: definition 素域 Prime Field
当 $p$ 为素数时，以整数模 $p$ 运算构成的域 $\mathbb Z_p$ 记作 $\mathbb F_p$，称为**素域 Prime Field**。
::::

---

### 3-4-2 域内运算与逆元求解 Field Arithmetic and Inverse Computation

在 $\mathbb F_3$ 中，$2=-1$，因而

$$
2+2=1,\qquad 2\cdot2=1,\qquad 2^{-1}=2.
$$

在 $\mathbb F_5$ 中，$3+4=2$、$3\cdot4=2$，且 $2\cdot3=1$。加法与乘法均取普通整数运算结果的模 $5$ 余数。

:::: stem L3-E2
在 $\mathbb F_{17}$ 中求元素 $4$、$7$ 和 $11$ 的乘法逆元，并验证结果。
::::

:::: solution
由 $17=4\times4+1$，在 $\mathbb F_{17}$ 中有

$$
1=17-4\times4,
\qquad 4^{-1}=-4=13.
$$

由 $17=2\times7+3$ 与 $7=2\times3+1$，回代得到

$$
1=7-2(17-2\times7)=5\times7-2\times17,
\qquad 7^{-1}=5.
$$

由 $17=11+6$、$11=6+5$ 与 $6=5+1$，回代并在 $\mathbb F_{17}$ 中取标准代表元，得到

$$
1=2\times17-3\times11,
\qquad 11^{-1}=-3=14.
$$

验证如下：

$$
\begin{aligned}
4\times13&=52\equiv1\pmod{17},\\
7\times5&=35\equiv1\pmod{17},\\
11\times14&=154\equiv1\pmod{17}.
\end{aligned}
$$

同一逆元可有不同整数代表元（同属一个同余类）；在 $\mathbb F_{17}$ 中取标准代表元，结果依次为 $13,5,14$。
::::

## 3-5 二元互补码字 Complementary Binary Codewords

:::: definition 二元互补码字 Complementary Binary Codeword
对 $\boldsymbol c\in\mathbb F_2^n$，在每个坐标上交换 $0$ 与 $1$，得到其**互补码字 Complementary Codeword**：

$$
\overline{\boldsymbol c}
=\boldsymbol c+\boldsymbol1
=(c_1+1,\ldots,c_n+1).
$$
::::

这里的加法均在 $\mathbb F_2$ 中进行。原码字与互补码字在全部 $n$ 个位置不同。

:::: stem L3-E3
设 $n\ge1$，二元 $(n,2,n)$ 码含有两个长度为 $n$ 的码字，且两者的**汉明距离 Hamming Distance** 为 $n$。求不同码字集合的数量。
::::

:::: solution
若其中一个码字为 $\boldsymbol c$，另一个必须在每个位置都与它不同，即 $\overline{\boldsymbol c}$。因此，每个这样的码都具有形式

$$
C=\left\{\boldsymbol c,\overline{\boldsymbol c}\right\}.
$$

$\boldsymbol c$ 有 $2^n$ 种取法，而取 $\boldsymbol c$ 与取 $\overline{\boldsymbol c}$ 得到同一个码字集合，每个码被重复计数两次，故不同码的数量为

$$
N=\frac{2^n}{2}=2^{n-1}.
$$

这里计数的是具体码字集合，不对坐标置换后的等价码再次合并。例如，$n=2$ 时有 $\{00,11\}$ 与 $\{01,10\}$ 两个码，只有前者包含零码字。
::::
