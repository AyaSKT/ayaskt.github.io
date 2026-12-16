---
title: '4-3 Encoding and Decoding of Linear Codes'
description: '4-10 线性码的编码 Encoding with a Linear Code / 4-10-1 矩阵乘法编码与系统码优势 Matrix Encoding and Standard-Form Advantages / 经信源编码后，所有明文消息均可被切分并表示为有限域向量空间 \…'
section: 'year4'
category: '纠错编码 CC'
order: 7
courseId: 'cc'
updatedAt: '2026-11-06T17:23:31+08:00'
math: true
---
## 章节目录

- [4-10 线性码的编码 Encoding with a Linear Code](#4-10-线性码的编码-encoding-with-a-linear-code)
  - [4-10-1 矩阵乘法编码与系统码优势 Matrix Encoding and Standard-Form Advantages](#4-10-1-矩阵乘法编码与系统码优势-matrix-encoding-and-standard-form-advantages)
- [4-11 陪集、标准阵列与最近邻译码 Cosets, Standard Array and Decoding](#4-11-陪集标准阵列与最近邻译码-cosets-standard-array-and-decoding)
  - [4-11-1 陪集的定义与六大性质 Definition and Properties of Cosets](#4-11-1-陪集的定义与六大性质-definition-and-properties-of-cosets)
  - [4-11-2 陪集首、错误图样与标准阵列译码 Coset Leaders and Standard Array Decoding](#4-11-2-陪集首错误图样与标准阵列译码-coset-leaders-and-standard-array-decoding)
- [4-12 伴随式译码 Syndrome Decoding](#4-12-伴随式译码-syndrome-decoding)
  - [4-12-1 伴随式的定义与一一对应定理 Definition and Syndrome Bijection](#4-12-1-伴随式的定义与一一对应定理-definition-and-syndrome-bijection)
  - [4-12-2 伴随式查找表（SDA）构造与译码流程 Syndrome Look-Up Table and Procedure](#4-12-2-伴随式查找表sda构造与译码流程-syndrome-look-up-table-and-procedure)
  - [4-12-3 基于纠错半径的快速建表法 Fast SDA Construction via Low-Weight Errors](#4-12-3-基于纠错半径的快速建表法-fast-sda-construction-via-low-weight-errors)
- [4-13 综合练习 Exercises](#4-13-综合练习-exercises)
- [4-14 本讲小结 Summary](#4-14-本讲小结-summary)

## 4-10 线性码的编码 Encoding with a Linear Code

### 4-10-1 矩阵乘法编码与系统码优势 Matrix Encoding and Standard-Form Advantages

经信源编码后，所有明文消息均可被切分并表示为有限域向量空间 $\mathbb{F}_q^k$ 中的长度 $k$ 信息向量 $\mathbf{u} = (u_1, \dots, u_k)$。利用 $[n, k, d]$-线性码 $C$ 进行**信道编码 Channel Encoding**，就是建立从信息空间 $\mathbb{F}_q^k$ 到码字子空间 $C \subseteq \mathbb{F}_q^n$ 的线性双射。

:::: definition 线性码矩阵编码 Matrix Encoding Scheme
设 $\mathbf{G}$ 是 $[n, k, d]$-线性码 $C$ 的 $k \times n$ 生成矩阵。对任意信息向量 $\mathbf{u} \in \mathbb{F}_q^k$，编码器通过一次矩阵乘法输出码字：

$$
\boxed{
\mathbf{v} = \mathbf{u}\mathbf{G} \in C.
}
$$
::::

由于 $\mathbf{G}$ 行满秩，映射 $\mathbf{u} \mapsto \mathbf{u}\mathbf{G}$ 是一一映射（单射且满射），且硬件实现只需极少量有限域乘加运算（在 $\mathbb{F}_2$ 上仅需若干异或门），因此线性码的**编码极其高效**。

若进一步采用**标准形式生成矩阵** $\mathbf{G} = (\mathbf{I}_k \mid \mathbf{X})$，还将获得两项突出的工程优势：
1. **校验矩阵直出**：无需解方程，直接写出 $\mathbf{H} = (-\mathbf{X}^T \mid \mathbf{I}_{n - k})$；
2. **信息位透明提取（系统编码 Systematic Encoding）**：编码结果为

$$
\mathbf{v} = \mathbf{u}\mathbf{G} = \mathbf{u}(\mathbf{I}_k \mid \mathbf{X}) = (\mathbf{u} \mid \mathbf{u}\mathbf{X}).
$$

码字的前 $k$ 位原封不动地保留了原始消息 $\mathbf{u}$（称为**信息位 Message Digits**），后 $n - k$ 位 $\mathbf{u}\mathbf{X}$ 是为抗噪声附加的冗余（称为**校验位 / 监督位 Check Digits**）。接收端纠错恢复 $\mathbf{v}$ 后，直接截取前 $k$ 位即可零开销还原消息 $\mathbf{u}$。

## 4-11 陪集、标准阵列与最近邻译码 Cosets, Standard Array and Decoding

### 4-11-1 陪集的定义与六大性质 Definition and Properties of Cosets

线性码的编码实现较为直接，因此一个线性码能否在工程中实用，关键取决于**是否拥有高效的译码算法**。回想第 2 章的最近邻译码：若对接收字 $\mathbf{w}$ 逐一计算它与全部 $q^k$ 个码字的汉明距离，复杂度随 $k$ 呈指数增长。借助线性码的加法群结构，可将整个接收空间 $\mathbb{F}_q^n$ 按“相同的错误偏移”划分为若干互不相交的等价类，即**陪集**。

:::: definition 陪集 Coset
设 $C$ 是 $\mathbb{F}_q^n$ 上的线性码，$\mathbf{u} \in \mathbb{F}_q^n$ 为任意向量。由 $\mathbf{u}$ 决定的 $C$ 的**陪集 Coset** 定义为将 $C$ 中所有码字统一平移 $\mathbf{u}$ 得到的集合：

$$
\boxed{
C + \mathbf{u} = \mathbf{u} + C \triangleq \{\mathbf{v} + \mathbf{u} : \mathbf{v} \in C\}.
}
$$
::::

例如，对二元线性码 $C = \{000, 101, 010, 111\} \subseteq \mathbb{F}_2^3$，逐一平移可见：
- $C + 000 = C + 010 = C + 101 = C + 111 = \{000, 101, 010, 111\} = C$；
- $C + 001 = C + 011 = C + 100 = C + 110 = \{001, 100, 011, 110\} = \mathbb{F}_2^3 \setminus C$。

全部 $8$ 个字被恰好划分成 $2$ 个互不相交、各含 $4$ 个元素的陪集。一般地，线性码的陪集满足以下六条核心性质：

:::: definition 定理 4.8.4（陪集的基本性质） Properties of Cosets
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k, d]$-线性码，则：
1. **全空间覆盖**：$\mathbb{F}_q^n$ 中的每个向量 $\mathbf{u}$ 都包含在某个陪集中（因为 $\mathbf{0} \in C \implies \mathbf{u} \in \mathbf{u} + C$）；
2. **等大小与等距性**：对任意 $\mathbf{u} \in \mathbb{F}_q^n$，$\lvert \mathbf{u} + C \rvert = \lvert C \rvert = q^k$；实际上平移保持汉明距离，故 $\mathbf{u} + C$ 本身也是参数为 $(n, q^k, d)$ 的分组码；
3. **代表元无关性**：若 $\mathbf{u} \in \mathbf{v} + C$，则 $\mathbf{u} + C = \mathbf{v} + C$；
4. **划分性**：任意两个陪集要么完全重合，要么交集为空；
5. **陪集总数**：整个 $\mathbb{F}_q^n$ 被精确划分为 $q^n / q^k = q^{n - k}$ 个互不相交的陪集；
6. **同陪集充要条件**：$\mathbf{u}$ 与 $\mathbf{v}$ 落在同一陪集中，**当且仅当 $\mathbf{u} - \mathbf{v} \in C$**。
::::

---

### 4-11-2 陪集首、错误图样与标准阵列译码 Coset Leaders and Standard Array Decoding

设发送码字为 $\mathbf{v} \in C$，经信道传输后收到字 $\mathbf{w} \in \mathbb{F}_q^n$，定义信道引入的**错误图样（错误串）Error Pattern** 为

$$
\mathbf{e} \triangleq \mathbf{w} - \mathbf{v} \implies \mathbf{w} = \mathbf{v} + \mathbf{e}.
$$

由于 $\mathbf{w} - \mathbf{e} = \mathbf{v} \in C$，由定理 4.8.4(6) 可得一条关键结论：**错误图样 $\mathbf{e}$ 与接收字 $\mathbf{w}$ 必然位于同一个陪集 $\mathbf{w} + C$ 中**，且两者的汉明距离等于错误图样的重量：

$$
d(\mathbf{w}, \mathbf{v}) = \mathrm{wt}(\mathbf{w} - \mathbf{v}) = \mathrm{wt}(\mathbf{e}).
$$

因此，寻找距 $\mathbf{w}$ 最近的合法码字 $\mathbf{v} \in C$，**等价于在 $\mathbf{w}$ 所在的陪集 $\mathbf{w} + C$ 中寻找汉明重量最小的向量 $\mathbf{e}$**，随后令 $\hat{\mathbf{v}} = \mathbf{w} - \mathbf{e}$。

:::: definition 陪集首与标准阵列 Coset Leader and Standard Array
1. 在一个陪集中，**汉明重量最小**的向量称为该陪集的**陪集首 Coset Leader**（若同一陪集中有多个向量并列达到最小重量，则任选其一作为陪集首）；
2. 将线性码 $C$ 的全部 $q^{n - k}$ 个陪集按行排成一张 $q^{n - k} \times q^k$ 表格，首行放码字集 $C = \mathbf{0} + C$（$\mathbf{0}$ 在最左列），其余每一行以该陪集的陪集首 $\mathbf{u}_i$ 开头、第 $j$ 列元素为 $\mathbf{u}_i + \mathbf{c}_j$，所得阵列称为**标准阵列 Standard Array**。
::::

**标准阵列译码规则**：收到 $\mathbf{w} \in \mathbb{F}_q^n$ 后，在标准阵列中定位 $\mathbf{w}$ 所在的行，读出该行最左端的陪集首 $\mathbf{e}$，译码为

$$
\boxed{
\hat{\mathbf{v}} = \mathbf{w} - \mathbf{e}
}
$$

（该结果恰为 $\mathbf{w}$ 所在列首行的码字）。

:::: stem L4-3-E1
设二元 $[4, 2]$-线性码 $C = \{0000,\; 1011,\; 0101,\; 1110\}$。
1. 列出 $C$ 的全部陪集并构造标准阵列，指出哪些陪集的陪集首不唯一；
2. 利用标准阵列分别对接收字 $\mathbf{w}_1 = 1101$ 与 $\mathbf{w}_2 = 1111$ 进行最近邻译码。
::::

:::: solution
1. 共有 $2^{4 - 2} = 4$ 个陪集。首行为 $C$ 本身（陪集首 $0000$）；在剩余向量中依次选取重量最小的字作为陪集首（$0001, 0010, 1000$），生成标准阵列如下：

| 陪集 | 陪集首 $\mathbf{u}_i$ | $\mathbf{u}_i + 1011$ | $\mathbf{u}_i + 0101$ | $\mathbf{u}_i + 1110$ |
| :---: | :---: | :---: | :---: | :---: |
| $0000 + C$ | $\mathbf{0000}$ | $1011$ | $0101$ | $1110$ |
| $0001 + C$ | $\mathbf{0001}$ | $1010$ | $0100$ | $1111$ |
| $0010 + C$ | $\mathbf{0010}$ | $1001$ | $0111$ | $1100$ |
| $1000 + C$ | $\mathbf{1000}$ | $0011$ | $1101$ | $0110$ |

注意第 $2$ 个陪集 $0001 + C$ 中同时包含两个重量为 $1$ 的字 $0001$ 与 $0100$，因此该陪集的陪集首**不唯一**（任选其一即可，此处选 $0001$）；而其余三个陪集的陪集首均唯一。

2. 查表译码（$\mathbb{F}_2$ 上减法即加法）：
   - 对 $\mathbf{w}_1 = 1101$：位于第 $4$ 行（$1000 + C$）、第 $3$ 列，唯一陪集首为 $\mathbf{e} = 1000$，故译码为

$$
\hat{\mathbf{v}}_1 = 1101 - 1000 = 1101 + 1000 = 0101
$$

（恰为第 $3$ 列首行码字）。
   - 对 $\mathbf{w}_2 = 1111$：位于第 $2$ 行（$0001 + C$）、第 $4$ 列，按所选陪集首 $\mathbf{e} = 0001$ 译码为

$$
\hat{\mathbf{v}}_2 = 1111 - 0001 = 1111 + 0001 = 1110
$$

（若陪集首改选 $0100$，则译为 $1011$，两者与 $1111$ 同为并列最近邻，距离均为 $1$）。
::::

## 4-12 伴随式译码 Syndrome Decoding

### 4-12-1 伴随式的定义与一一对应定理 Definition and Syndrome Bijection

标准阵列译码在概念上将最近邻译码规约到了陪集首的查找，但存储整张标准阵列仍需保存全部 $q^n$ 个向量，当码长 $n$ 较大时存储与检索开销依然过高。实际上，译码时仅需确定接收字 $\mathbf{w}$ 属于哪一个陪集，从而找出对应的陪集首 $\mathbf{e}$，而无需保存每个陪集内的其余 $q^k - 1$ 个向量。校验矩阵 $\mathbf{H}$ 为区分各个陪集提供了直接的代数标识。

:::: definition 伴随式（校正子） Syndrome
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k, d]$-线性码，$\mathbf{H}$ 是其 $(n - k) \times n$ 校验矩阵。对任意向量 $\mathbf{w} \in \mathbb{F}_q^n$，定义 $\mathbf{w}$ 的**伴随式（校正子）Syndrome** 为长度为 $n - k$ 的行向量：

$$
\boxed{
S(\mathbf{w}) = S_{\mathbf{H}}(\mathbf{w}) \triangleq \mathbf{w}\mathbf{H}^T \in \mathbb{F}_q^{n - k}.
}
$$
::::

（严格而言，伴随式依赖于校验矩阵 $\mathbf{H}$ 的选取，无歧义时省去下标 $\mathbf{H}$。）

:::: definition 定理 4.8.11（伴随式基本定理） Fundamental Properties of Syndromes
对任意 $\mathbf{u}, \mathbf{v} \in \mathbb{F}_q^n$，伴随式满足：
1. **线性性**：$S(\mathbf{u} + \mathbf{v}) = S(\mathbf{u}) + S(\mathbf{v})$；
2. **码字检验性**：$S(\mathbf{u}) = \mathbf{0} \iff \mathbf{u} \in C$；
3. **同陪集判定性**：

$$
\boxed{
S(\mathbf{u}) = S(\mathbf{v}) \iff \mathbf{u} \text{ 与 } \mathbf{v} \text{ 属于 } C \text{ 的同一个陪集.}
}
$$
::::

**证明**：
- (1) 直接由矩阵乘法分配律：$(\mathbf{u} + \mathbf{v})\mathbf{H}^T = \mathbf{u}\mathbf{H}^T + \mathbf{v}\mathbf{H}^T$；
- (2) 即注 4.5.5(1)：$\mathbf{u}\mathbf{H}^T = \mathbf{0} \iff \mathbf{u} \in C$；
- (3) 结合 (1)、(2) 与定理 4.8.4(6)：

$$
S(\mathbf{u}) = S(\mathbf{v}) \iff S(\mathbf{u} - \mathbf{v}) = \mathbf{0} \iff \mathbf{u} - \mathbf{v} \in C \iff \mathbf{u} + C = \mathbf{v} + C.
$$

由此立即得到**陪集与伴随式的一一对应（Remark 4.8.12）**：
- 同一陪集内所有向量共享同一个伴随式，不同陪集的伴随式互不相同；
- 陪集总数为 $q^{n - k}$，而伴随式空间 $\mathbb{F}_q^{n - k}$ 的总向量数亦为 $q^{n - k}$，因此**陪集集合与 $\mathbb{F}_q^{n - k}$ 构成严格双射**，$\mathbb{F}_q^{n - k}$ 中的每一个向量都恰好作为某个陪集的伴随式出现一次。

特别地，若发送 $\mathbf{v} \in C$、接收 $\mathbf{w} = \mathbf{v} + \mathbf{e}$，则 $S(\mathbf{w}) = S(\mathbf{v}) + S(\mathbf{e}) = \mathbf{0} + S(\mathbf{e}) = S(\mathbf{e})$，即**伴随式只取决于错误图样 $\mathbf{e}$，与发送码字 $\mathbf{v}$ 完全无关**。

---

### 4-12-2 伴随式查找表（SDA）构造与译码流程 Syndrome Look-Up Table and Procedure

既然每个陪集由其伴随式唯一标识，可将标准阵列压缩为仅含两列、共 $q^{n - k}$ 行的查表结构（存储开销较完整标准阵列减少 $q^k$ 倍）：

:::: definition 伴随式查找表 Syndrome Look-Up Table / Standard Decoding Array (SDA)
将线性码 $C$ 的每个陪集首 $\mathbf{u}$ 与其对应伴随式 $S(\mathbf{u}) = \mathbf{u}\mathbf{H}^T$ 一一配对构成的表格称为**伴随式查找表 Syndrome Look-Up Table**（亦称**标准译码阵列 Standard Decoding Array, SDA**）。
::::

**伴随式译码三步流程**：
1. 对接收字 $\mathbf{w}$ 计算伴随式 $S(\mathbf{w}) = \mathbf{w}\mathbf{H}^T$；
2. 在伴随式查找表中查出满足 $S(\mathbf{u}) = S(\mathbf{w})$ 的陪集首 $\mathbf{u}$；
3. 将 $\mathbf{w}$ 译码为 $\hat{\mathbf{v}} = \mathbf{w} - \mathbf{u}$。

:::: stem L4-3-E2
继续考察例 L4-3-E1 的二元线性码 $C = \{0000, 1011, 0101, 1110\}$，其校验矩阵为

$$
\mathbf{H} =
\begin{bmatrix}
1 & 0 & 1 & 0 \\
1 & 1 & 0 & 1
\end{bmatrix}.
$$

1. 构造该码的伴随式查找表（SDA）；
2. 用伴随式译码流程分别对 $\mathbf{w}_1 = 1101$ 与 $\mathbf{w}_2 = 1111$ 进行译码。
::::

:::: solution
1. 取例 L4-3-E1 中选定的四个陪集首 $0000, 0001, 0010, 1000$，逐一计算 $S(\mathbf{u}) = \mathbf{u}\mathbf{H}^T$（单比特陪集首的伴随式即为 $\mathbf{H}$ 对应列的转置）：

| 陪集首 $\mathbf{u}$ | 伴随式 $S(\mathbf{u}) = \mathbf{u}\mathbf{H}^T$ |
| :---: | :---: |
| $0000$ | $00$ |
| $0001$ | $01$ |
| $0010$ | $10$ |
| $1000$ | $11$ |

可见 $\mathbb{F}_2^2$ 中全部 $4$ 个向量均恰好出现一次。

2. 伴随式译码：
   - 对 $\mathbf{w}_1 = 1101$：

$$
S(1101) = \begin{bmatrix} 1 & 1 & 0 & 1 \end{bmatrix}
\begin{bmatrix} 1 & 1 \\ 0 & 1 \\ 1 & 0 \\ 0 & 1 \end{bmatrix}
= (1,\; 1+1+1) = (1, 1).
$$

   查表得陪集首 $\mathbf{u} = 1000$，故译码为 $\hat{\mathbf{v}}_1 = 1101 + 1000 = 0101$。
   - 对 $\mathbf{w}_2 = 1111$：

$$
S(1111) = (1 + 1,\; 1 + 1 + 1) = (0, 1).
$$

   查表得陪集首 $\mathbf{u} = 0001$，故译码为 $\hat{\mathbf{v}}_2 = 1111 + 0001 = 1110$。结果与标准阵列译码完全一致。
::::

---

### 4-12-3 基于纠错半径的快速建表法 Fast SDA Construction via Low-Weight Errors

若建立伴随式查找表仍需先枚举完整标准阵列，则预处理开销依然过高。利用码的最小距离 $d$，可以直接从低重量错误图样出发构造 SDA，无需列出全部标准阵列。

:::: definition 引理 4.8.16（纠错半径内错误图样的伴随式互异性） Distinct Syndromes within Correction Radius
设 $C$ 是 $\mathbb{F}_q$ 上的 $[n, k, d]$-线性码。若 $\mathbf{e}_1, \mathbf{e}_2 \in \mathbb{F}_q^n$ 是两个**不同**的字，且均满足

$$
\mathrm{wt}(\mathbf{e}_1) \le \left\lfloor \frac{d - 1}{2} \right\rfloor,
\qquad
\mathrm{wt}(\mathbf{e}_2) \le \left\lfloor \frac{d - 1}{2} \right\rfloor,
$$

则它们的伴随式必然互不相同：$S(\mathbf{e}_1) \neq S(\mathbf{e}_2)$。
::::

**证明**：反证。若 $S(\mathbf{e}_1) = S(\mathbf{e}_2)$，则 $\mathbf{e}_1 - \mathbf{e}_2$ 是 $C$ 中的非零码字。由重量三角不等式得

$$
0 < \mathrm{wt}(\mathbf{e}_1 - \mathbf{e}_2) \le \mathrm{wt}(\mathbf{e}_1) + \mathrm{wt}(\mathbf{e}_2) \le 2\left\lfloor \frac{d - 1}{2} \right\rfloor \le d - 1 < d(C),
$$

与最小距离为 $d(C)$ 矛盾。

由此得到**快速构造伴随式查找表的方法（Remark 4.8.17）**：
1. 由校验矩阵 $\mathbf{H}$ 确定最小距离 $d$ 及纠错半径 $t = \lfloor (d - 1)/2 \rfloor$；
2. 枚举全部满足 $\mathrm{wt}(\mathbf{e}) \le t$ 的错误图样 $\mathbf{e}$——由引理 4.8.16，它们必分属不同陪集且各自是所在陪集的**唯一陪集首**，直接计算它们的伴随式 $S(\mathbf{e}) = \mathbf{e}\mathbf{H}^T$ 填入表内；
3. 若此时已填满全部 $q^{n - k}$ 个伴随式（即完备码），建表完成；否则对尚未出现的剩余伴随式 $\mathbf{s}$，按重量 $t + 1, t + 2, \dots$ 由小到大寻找满足 $\mathbf{u}\mathbf{H}^T = \mathbf{s}$ 的最轻向量 $\mathbf{u}$ 补齐即可。

:::: stem L4-3-E3
已知二元线性码 $C$ 的校验矩阵为

$$
\mathbf{H} =
\begin{bmatrix}
1 & 0 & 1 & 1 & 0 & 0 \\
1 & 1 & 1 & 0 & 1 & 0 \\
0 & 1 & 1 & 0 & 0 & 1
\end{bmatrix}.
$$

利用快速建表法构造 $C$ 的完整伴随式查找表。
::::

:::: solution
**第一步：判定参数与最小距离**。
$\mathbf{H}$ 为 $3 \times 6$ 矩阵（后三列为 $\mathbf{I}_3$），故 $n = 6,\; n - k = 3,\; k = 3$，共有 $2^3 = 8$ 个陪集与 $8$ 个伴随式。观察 $\mathbf{H}$ 的 $6$ 列无零列且两两互异，故任意 $2$ 列线性无关；但第 $2, 3, 4$ 列满足 $(0,1,1)^T + (1,1,1)^T + (1,0,0)^T = \mathbf{0}$，存在 $3$ 列线性相关，因此 $d(C) = 3$，纠错半径 $t = \lfloor (3 - 1)/2 \rfloor = 1$。

**第二步：列出全部重量 $\le 1$ 的错误图样**。
重量为 $0$ 的字有 $1$ 个，重量为 $1$ 的字有 $6$ 个，共 $7$ 个字，它们必是各自陪集的唯一陪集首，其伴随式直接为 $\mathbf{0}$ 以及 $\mathbf{H}$ 的各列转置（第 $1$ 至 $7$ 行）。

**第三步：补全剩余伴随式**。
$\mathbb{F}_2^3$ 共 $8$ 个向量，前 $7$ 行已涵盖除 `101` 以外的全部向量。剩下的唯一伴随式 `101` 对应的陪集首重量必 $\ge 2$。检查两列之和等于 $(1, 0, 1)^T$ 的组合，恰有三组重量为 $2$ 的解：
- 第 $4$ 列 $+$ 第 $6$ 列：$(1,0,0)^T + (0,0,1)^T = (1,0,1)^T \implies 000101$；
- 第 $3$ 列 $+$ 第 $5$ 列：$(1,1,1)^T + (0,1,0)^T = (1,0,1)^T \implies 001010$；
- 第 $1$ 列 $+$ 第 $2$ 列：$(1,1,0)^T + (0,1,1)^T = (1,0,1)^T \implies 110000$。

任选其一（如 `000101`）填入末行，即得完整的伴随式查找表：

| 陪集首 $\mathbf{u}$ | 伴随式 $S(\mathbf{u}) = \mathbf{u}\mathbf{H}^T$ | 说明 |
| :---: | :---: | --- |
| $000000$ | $000$ | 无错（重量 $0$） |
| $100000$ | $110$ | $\mathbf{H}$ 第 $1$ 列 |
| $010000$ | $011$ | $\mathbf{H}$ 第 $2$ 列 |
| $001000$ | $111$ | $\mathbf{H}$ 第 $3$ 列 |
| $000100$ | $100$ | $\mathbf{H}$ 第 $4$ 列 |
| $000010$ | $010$ | $\mathbf{H}$ 第 $5$ 列 |
| $000001$ | $001$ | $\mathbf{H}$ 第 $6$ 列 |
| $000101$ | $101$ | 重量 $2$（并列候选：$001010, 110000$） |
::::

## 4-13 综合练习 Exercises

:::: stem L4-3-E4
求由二元集合 $S = \{1000,\; 0110,\; 0010,\; 0001,\; 1001\} \subseteq \mathbb{F}_2^4$ 生成的线性码 $C = \langle S \rangle$ 的生成矩阵、校验矩阵及参数 $[n, k, d]$。
::::

:::: solution
将 $S$ 排成 $5 \times 4$ 矩阵并在 $\mathbb{F}_2$ 上化简为行最简形（RREF）：
- $R_2 + R_3 = 0110 + 0010 = 0100$；
- $R_5 + R_1 + R_4 = 1001 + 1000 + 0001 = 0000$。

由此得 $4$ 个标准基向量 $\{1000, 0100, 0010, 0001\}$，即 $C = \mathbb{F}_2^4$：
- **生成矩阵**：$\mathbf{G} = \mathbf{I}_4$；
- **对偶码与校验矩阵**：$C^\perp = \{\mathbf{0}\}$ 维数为 $0$，不存在非空基，故**没有校验矩阵**；
- **码参数**：最小非零重量为 $1$，故为二元 **$[4, 4, 1]$-线性码**。
::::

:::: stem L4-3-E5
设 $n \ge 4$，$\mathbf{H}$ 为长度为 $n$ 的二元线性码 $C$ 的校验矩阵。假设 $\mathbf{H}$ 的所有列互不相同，且每一列的汉明重量均为奇数。证明：$d(C) \ge 4$。
::::

:::: solution
根据定理 4.5.6，证明 $d(C) \ge 4$ 等价于证明 $\mathbf{H}$ 中**任意 $3$ 列（及更少列）在 $\mathbb{F}_2$ 上线性无关**：
1. **任意 $1$ 列线性无关**：每列重量均为奇数（$\ge 1$），故 $\mathbf{H}$ 中不存在全零列；
2. **任意 $2$ 列线性无关**：$\mathbf{H}$ 中任意两列 $\mathbf{c}_i, \mathbf{c}_j$（$i \neq j$）互不相同，故在 $\mathbb{F}_2$ 上必有 $\mathbf{c}_i + \mathbf{c}_j \neq \mathbf{0}$；
3. **任意 $3$ 列线性无关**：任取三列 $\mathbf{c}_i, \mathbf{c}_j, \mathbf{c}_l$，由引理 4.3.5（模 $2$ 意义下重量可加），其和的重量满足

$$
\mathrm{wt}(\mathbf{c}_i + \mathbf{c}_j + \mathbf{c}_l)
\equiv \mathrm{wt}(\mathbf{c}_i) + \mathrm{wt}(\mathbf{c}_j) + \mathrm{wt}(\mathbf{c}_l)
\equiv 1 + 1 + 1 \equiv 1 \pmod{2}.
$$

奇数重量的向量不可能是全零向量（全零向量重量为 $0$，是偶数），因此 $\mathbf{c}_i + \mathbf{c}_j + \mathbf{c}_l \neq \mathbf{0}$，任意三列线性无关。

综上，$d(C) \ge 4$。
::::

## 4-14 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 线性码矩阵编码 | $\mathbf{v} = \mathbf{u}\mathbf{G}$；标准形下 $\mathbf{v} = (\mathbf{u} \mid \mathbf{u}\mathbf{X})$ | 前 $k$ 位为信息位，后 $n-k$ 位为校验位 |
| 陪集与划分性质 | $\mathbf{u} + C = \{\mathbf{u} + \mathbf{c} : \mathbf{c} \in C\}$，共 $q^{n-k}$ 个，各含 $q^k$ 个字 | $\mathbf{u}, \mathbf{v}$ 同陪集 $\iff \mathbf{u} - \mathbf{v} \in C$ |
| 陪集首与标准阵列 | 每陪集最轻向量为陪集首 $\mathbf{e}$；译码 $\hat{\mathbf{v}} = \mathbf{w} - \mathbf{e}$ | 错误图样 $\mathbf{e} = \mathbf{w} - \mathbf{v}$ 必与 $\mathbf{w}$ 同陪集 |
| 伴随式定义与性质 | $S(\mathbf{w}) = \mathbf{w}\mathbf{H}^T \in \mathbb{F}_q^{n-k}$；$S(\mathbf{u}) = S(\mathbf{v}) \iff$ 同陪集 | $S(\mathbf{w}) = S(\mathbf{e})$，与发送码字无关；与陪集一一对应 |
| 伴随式译码流程 | 算 $S(\mathbf{w}) = \mathbf{w}\mathbf{H}^T \to$ 查 SDA 得 $\mathbf{u} \to$ 输出 $\hat{\mathbf{v}} = \mathbf{w} - \mathbf{u}$ | 查表空间由 $q^n$ 压缩至 $q^{n-k}$ |
| 快速构造 SDA | 所有重量 $\le \lfloor (d-1)/2 \rfloor$ 的错误图样伴随式互异，必为唯一陪集首 | 余下伴随式按重量递增依次补齐最轻向量 |
