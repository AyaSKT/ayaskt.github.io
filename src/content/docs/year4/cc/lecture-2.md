---
title: '2 Detection, Correction and Decoding'
description: '2-1 分组码与信息传输率 Block Codes and Transmission Rate / 2-1-1 码字母表、字与分组码 Code Alphabet, Words and Block Codes / 第 1 章通过水果消息的简单例子直观展示了冗余如何带来检错和纠错能力…'
section: 'year4'
category: '纠错编码 CC'
order: 3
courseId: 'cc'
updatedAt: '2026-11-06T17:20:19+08:00'
math: true
---
## 章节目录

- [2-1 分组码与信息传输率 Block Codes and Transmission Rate](#2-1-分组码与信息传输率-block-codes-and-transmission-rate)
  - [2-1-1 码字母表、字与分组码 Code Alphabet, Words and Block Codes](#2-1-1-码字母表字与分组码-code-alphabet-words-and-block-codes)
  - [2-1-2 码的大小与信息传输率 Code Size and Transmission Rate](#2-1-2-码的大小与信息传输率-code-size-and-transmission-rate)
- [2-2 汉明距离与最小距离 Hamming Distance and Minimum Distance](#2-2-汉明距离与最小距离-hamming-distance-and-minimum-distance)
  - [2-2-1 汉明距离的定义与逐位分解 Definition and Componentwise Form](#2-2-1-汉明距离的定义与逐位分解-definition-and-componentwise-form)
  - [2-2-2 度量空间性质与三角不等式 Metric Properties and Triangle Inequality](#2-2-2-度量空间性质与三角不等式-metric-properties-and-triangle-inequality)
  - [2-2-3 码的最小距离与三参数表示 Minimum Distance and Code Parameters](#2-2-3-码的最小距离与三参数表示-minimum-distance-and-code-parameters)
- [2-3 最近邻译码规则 Nearest Neighbour Decoding](#2-3-最近邻译码规则-nearest-neighbour-decoding)
  - [2-3-1 最小距离译码准则 Minimum-Distance Decoding Rule](#2-3-1-最小距离译码准则-minimum-distance-decoding-rule)
  - [2-3-2 隐蔽差错与并列最近邻 Undetected Errors and Tied Neighbours](#2-3-2-隐蔽差错与并列最近邻-undetected-errors-and-tied-neighbours)
- [2-4 最小距离与检错能力 Minimum Distance and Error Detection](#2-4-最小距离与检错能力-minimum-distance-and-error-detection)
  - [2-4-1 u 重检错与精确检错能力 u-Error-Detecting Capability](#2-4-1-u-重检错与精确检错能力-u-error-detecting-capability)
  - [2-4-2 检错定理及其证明 Error-Detection Theorem and Proof](#2-4-2-检错定理及其证明-error-detection-theorem-and-proof)
- [2-5 最小距离与纠错能力 Minimum Distance and Error Correction](#2-5-最小距离与纠错能力-minimum-distance-and-error-correction)
  - [2-5-1 v 重纠错与精确纠错能力 v-Error-Correcting Capability](#2-5-1-v-重纠错与精确纠错能力-v-error-correcting-capability)
  - [2-5-2 纠错定理及其证明 Error-Correction Theorem and Proof](#2-5-2-纠错定理及其证明-error-correction-theorem-and-proof)
- [2-6 典型码构造与参数计算 Code Constructions and Calculations](#2-6-典型码构造与参数计算-code-constructions-and-calculations)
  - [2-6-1 给定纠检错指标的码构造 Constructing Codes from Distance Requirements](#2-6-1-给定纠检错指标的码构造-constructing-codes-from-distance-requirements)
  - [2-6-2 约束定义码的码率计算 Rate of Constrained Codes](#2-6-2-约束定义码的码率计算-rate-of-constrained-codes)
  - [2-6-3 四消息二重检错的最优码长 Optimal Binary Code for 2-Error Detection](#2-6-3-四消息二重检错的最优码长-optimal-binary-code-for-2-error-detection)
- [2-7 编码理论的两大核心问题 Two Main Directions of Coding Theory](#2-7-编码理论的两大核心问题-two-main-directions-of-coding-theory)
  - [2-7-1 码率与纠错能力的联合优化 The Main Coding Problem](#2-7-1-码率与纠错能力的联合优化-the-main-coding-problem)
  - [2-7-2 引入代数结构以简化编译码 Structuring Codes for Efficient Implementation](#2-7-2-引入代数结构以简化编译码-structuring-codes-for-efficient-implementation)
- [2-8 本章小结 Summary](#2-8-本章小结-summary)

## 2-1 分组码与信息传输率 Block Codes and Transmission Rate

### 2-1-1 码字母表、字与分组码 Code Alphabet, Words and Block Codes

第 1 章通过水果消息的简单例子直观展示了冗余如何带来检错和纠错能力。要建立普适的数学理论，首先需要把“码”、“码字”、“码长”和“传输速率”精确形式化。直观上，一个**码 Code** 就是所有合法编码结果的集合。

:::: definition q 元分组码 q-ary Block Code
设有限集合 $A = \{a_1, a_2, \dots, a_q\}$（$q \ge 2$）为**码字母表 Code Alphabet**。所有由 $A$ 中元素组成的长度为 $n$ 的有序元组构成集合

$$
A^n \triangleq \{(u_1, u_2, \dots, u_n) : u_i \in A\}.
$$

1. $A^n$ 的任意非空子集 $C \subseteq A^n$ 称为 $A$ 上长度为 $n$ 的 **$q$ 元分组码 $q$-ary Block Code**；
2. $C$ 中的元素称为**码字 Codeword**；
3. $A^n$ 中的元素称为 **$q$ 元字 $q$-ary Word**。
::::

其中：
- $q = \lvert A \rvert$：码字母表的符号数（$q = 2$ 时称为**二元码 Binary Code**，$q = 3$ 时称为**三元码 Ternary Code**）；
- $n$：**码长 Code Length**，即每个码字包含的符号个数；
- $u_i \in A$：字的第 $i$ 个坐标符号（简记时常省去括号与逗号，如将 $(0, 1, 1)$ 写为 $011$）。

在工程与理论研究中，码字母表 $A$ 通常取为阶为 $q$ 的**有限域 Finite Field** $\mathbb{F}_q$（将在第 3 章系统构造），以便为 $A^n$ 赋予线性空间结构。

---

### 2-1-2 码的大小与信息传输率 Code Size and Transmission Rate

一个分组码能够区分的消息总数取决于它包含多少个合法码字；而在固定码长下，码字越多，每个码字承载的有效信息就越多。

:::: definition 码的大小与信息传输率 Size and Transmission Rate
设 $C \subseteq A^n$ 为 $q$ 元分组码：
1. 码字总数 $M = \lvert C \rvert$ 称为码的**大小 Size**，码长为 $n$、大小为 $M$ 的码简记为 **$(n, M)$-码**；
2. 码的**信息传输率 Transmission Rate**（简称**码率 Code Rate**）定义为

$$
\boxed{
R(C) \triangleq \frac{\log_q M}{n} = \frac{\log_q \lvert C \rvert}{n}.
}
$$
::::

从信息论视角理解，$M$ 个等概消息需要 $\log_q M$ 个 $q$ 元信息符号来唯一标识，而信道实际传输了 $n$ 个 $q$ 元符号，因此 $R(C)$ 刻画了每个信道符号平均携带的 $q$ 元信息量。特别地，若 $M = q^k$，则 $R(C) = k/n$（与高阶数字通信中的线性分组码码率定义完全一致）。

由于 $1 \le M \le q^n$，码率必然满足

$$
0 \le R(C) \le 1.
$$

当且仅当 $C = A^n$（所有长度为 $n$ 的字均为合法码字、无任何冗余）时，$R(C) = 1$，传输速度达到理论上限。

:::: stem L2-E1
取字母表 $A = \{0, 1\}$、码长 $n = 3$，列出 $A^3$ 中的全部二元字，并说明 $C = \{000, 011, 101, 110\}$ 是何种参数 $(n, M)$ 的分组码。
::::

:::: solution
$A^3$ 包含 $2^3 = 8$ 个长度为 $3$ 的二元字：

$$
A^3 = \{000,\; 001,\; 010,\; 011,\; 100,\; 101,\; 110,\; 111\}.
$$

集合 $C = \{000, 011, 101, 110\}$ 是 $A^3$ 的非空子集，码长 $n = 3$、码字数 $M = 4$，因此 $C$ 是一个二元 $(3, 4)$-码。
::::

:::: stem L2-E2
计算下列各码的参数 $(n, M)$ 与信息传输率 $R(C)$：
1. 二元码 $C_1 = \{00, 01, 10, 11\}$；
2. 二元码 $C_2 = \{000, 011, 101, 110\}$；
3. 二元码 $C_3 = \{00000, 01111, 10110, 11001\}$；
4. 三元码 $C_4 = \{012, 220, 222, 111\}$（字母表 $A = \{0, 1, 2\}$）。
::::

:::: solution
代入 $R(C) = \dfrac{\log_q M}{n}$，注意对数底数必须与字母表大小 $q$ 保持一致：

| 码 | 字母表大小 $q$ | 参数 $(n, M)$ | 信息传输率 $R(C)$ | 物理含义 |
| :---: | :---: | :---: | :---: | --- |
| $C_1$ | $2$ | $(2, 4)$ | $\dfrac{\log_2 4}{2} = 1$ | 达到最大传输速率，无冗余 |
| $C_2$ | $2$ | $(3, 4)$ | $\dfrac{\log_2 4}{3} = \dfrac{2}{3}$ | 每 $3$ 个传输比特携带 $2$ 比特信息 |
| $C_3$ | $2$ | $(5, 4)$ | $\dfrac{\log_2 4}{5} = \dfrac{2}{5}$ | 每 $5$ 个传输比特携带 $2$ 比特信息 |
| $C_4$ | $3$ | $(3, 4)$ | $\dfrac{\log_3 4}{3} \approx 0.4206$ | 需以 $3$ 为底计算对数 |
::::

## 2-2 汉明距离与最小距离 Hamming Distance and Minimum Distance

### 2-2-1 汉明距离的定义与逐位分解 Definition and Componentwise Form

假设发送端送出码字 $\mathbf{w} = 0011000$，接收端收到 $\mathbf{x} = 1010000$。要衡量信道在传输过程中造成了多少个符号差错，只需清点 $\mathbf{w}$ 与 $\mathbf{x}$ 在多少个坐标位置上取值不同（此处为第 $1$ 位与第 $4$ 位，共 $2$ 处差错）。编码理论之父 Richard Wesley Hamming (1915–1998) 将这一计数抽象为离散空间上的距离度量。

:::: definition 汉明距离 Hamming Distance
设 $\mathbf{x} = (x_1, \dots, x_n)$ 与 $\mathbf{y} = (y_1, \dots, y_n)$ 是字母表 $A$ 上长度为 $n$ 的两个字。它们之间的**汉明距离 Hamming Distance** $d(\mathbf{x}, \mathbf{y})$ 定义为两者取值不同的坐标位置个数：

$$
\boxed{
d(\mathbf{x}, \mathbf{y}) = \#\{i \in \{1, \dots, n\} : x_i \neq y_i\} = \sum_{i=1}^{n} d(x_i, y_i),
}
$$

其中单符号距离满足

$$
d(x_i, y_i) =
\begin{cases}
1, & x_i \neq y_i, \\
0, & x_i = y_i.
\end{cases}
$$
::::

> [!NOTE]
> 汉明距离**只关注每个坐标是否相等，不关心非二元符号之间数值差的大小**。例如在五元字母表 $\{0, 1, 2, 3, 4\}$ 中，$d(1, 2) = d(1, 4) = 1$，这与欧氏距离有着本质区别。

:::: stem L2-E3
分别计算以下两组字的汉明距离 $d(\mathbf{x}, \mathbf{y})$、$d(\mathbf{y}, \mathbf{z})$ 与 $d(\mathbf{z}, \mathbf{x})$：
1. $A = \{0, 1\}$，$\mathbf{x} = 01010$，$\mathbf{y} = 01101$，$\mathbf{z} = 11101$；
2. $A = \{0, 1, 2, 3, 4\}$，$\mathbf{x} = 1234$，$\mathbf{y} = 1423$，$\mathbf{z} = 3214$。
::::

:::: solution
1. 二元情形：
   - $\mathbf{x} = 01\underline{010}$ 与 $\mathbf{y} = 01\underline{101}$ 在第 $3, 4, 5$ 位不同 $\implies d(\mathbf{x}, \mathbf{y}) = 3$；
   - $\mathbf{y} = \underline{0}1101$ 与 $\mathbf{z} = \underline{1}1101$ 仅在第 $1$ 位不同 $\implies d(\mathbf{y}, \mathbf{z}) = 1$；
   - $\mathbf{z} = \underline{1}1\underline{101}$ 与 $\mathbf{x} = \underline{0}1\underline{010}$ 在第 $1, 3, 4, 5$ 位不同 $\implies d(\mathbf{z}, \mathbf{x}) = 4$。
2. 五元情形：
   - $\mathbf{x} = 1\underline{234}$ 与 $\mathbf{y} = 1\underline{423}$ 在第 $2, 3, 4$ 位不同 $\implies d(\mathbf{x}, \mathbf{y}) = 3$；
   - $\mathbf{y} = \underline{1423}$ 与 $\mathbf{z} = \underline{3214}$ 在全部 $4$ 位均不同 $\implies d(\mathbf{y}, \mathbf{z}) = 4$；
   - $\mathbf{z} = \underline{3}2\underline{1}4$ 与 $\mathbf{x} = \underline{1}2\underline{3}4$ 在第 $1, 3$ 位不同 $\implies d(\mathbf{z}, \mathbf{x}) = 2$。
::::

---

### 2-2-2 度量空间性质与三角不等式 Metric Properties and Triangle Inequality

汉明距离赋予了 $A^n$ 标准的度量空间结构，后续所有检错、纠错定理与球填充界都建立在以下四条公理之上。

:::: definition 命题 2.1.7（汉明距离的度量性质） Metric Properties of Hamming Distance
对任意 $\mathbf{x}, \mathbf{y}, \mathbf{z} \in A^n$，恒有：
1. **有界非负性**：$0 \le d(\mathbf{x}, \mathbf{y}) \le n$；
2. **同一性**：$d(\mathbf{x}, \mathbf{y}) = 0 \iff \mathbf{x} = \mathbf{y}$；
3. **对称性**：$d(\mathbf{x}, \mathbf{y}) = d(\mathbf{y}, \mathbf{x})$；
4. **三角不等式 Triangle Inequality**：

$$
\boxed{
d(\mathbf{x}, \mathbf{z}) \le d(\mathbf{x}, \mathbf{y}) + d(\mathbf{y}, \mathbf{z}).
}
$$
::::

前三条性质直接由“不同坐标的计数”定义得出。对于**三角不等式**，只需按坐标分量逐位证明：
- 若第 $i$ 位满足 $x_i = z_i$，则 $d(x_i, z_i) = 0 \le d(x_i, y_i) + d(y_i, z_i)$ 显然成立；
- 若第 $i$ 位满足 $x_i \neq z_i$，则 $y_i$ 不可能同时等于 $x_i$ 与 $z_i$，即 $x_i \neq y_i$ 与 $y_i \neq z_i$ 至少有一个成立，因此

$$
d(x_i, z_i) = 1 \le d(x_i, y_i) + d(y_i, z_i).
$$

对 $i = 1, 2, \dots, n$ 两边求和，立即得到 $d(\mathbf{x}, \mathbf{z}) \le d(\mathbf{x}, \mathbf{y}) + d(\mathbf{y}, \mathbf{z})$。

---

### 2-2-3 码的最小距离与三参数表示 Minimum Distance and Code Parameters

决定一个码抗差错能力的并非任意一对码字的距离，而是最容易相互混淆的那一对“最近码字”之间的间距。

:::: definition 最小距离与码参数 Minimum Distance and Code Parameters
对于至少包含两个码字的分组码 $C$，其**最小距离 Minimum Distance** 定义为全部不同码字对之间汉明距离的最小值：

$$
\boxed{
d(C) \triangleq \min\{d(\mathbf{x}, \mathbf{y}) : \mathbf{x}, \mathbf{y} \in C,\; \mathbf{x} \neq \mathbf{y}\}.
}
$$

码长为 $n$、大小为 $M$、最小距离为 $d$ 的码称为 **$(n, M, d)$-码**，其中三元组 $(n, M, d)$ 称为该码的**码参数 Code Parameters**。
::::

简而言之，在 $(n, M, d)$ 三个核心参数中：**大小 $M$ 衡量信息传输速率，最小距离 $d$ 衡量检错与纠错能力**。

:::: stem L2-E4
已知分组码 $C$ 包含两个码字 $\mathbf{x} = 1001001$ 与 $\mathbf{y} = 1011100$。
1. 计算 $d(\mathbf{x}, \mathbf{y})$；
2. 仅凭这两个码字，能够对 $d(C)$ 作出怎样的判断？
::::

:::: solution
1. 逐位比对 $10\underline{0}1\underline{0}0\underline{1}$ 与 $10\underline{1}1\underline{1}0\underline{0}$，两者在第 $3, 5, 7$ 位不同，故

$$
d(\mathbf{x}, \mathbf{y}) = 3.
$$

2. 因为最小距离是在 $C$ 中**所有**不同码字对里取最小值，存在距离为 $3$ 的一对码字只能说明

$$
d(C) \le 3,
$$

不能断定 $d(C) = 3$（码中其余未知码字对之间的距离可能小于 $3$）。
::::

:::: stem L2-E5
构造一个三元分组码，使其码长 $n = 6$、信息传输率 $R(C) = 1/6$、最小距离 $d(C) = 6$。
::::

:::: solution
由三元码（$q = 3$）的传输率公式

$$
R(C) = \frac{\log_3 M}{6} = \frac{1}{6} \implies \log_3 M = 1 \implies M = 3.
$$

要使 $3$ 个长度为 $6$ 的三元码字两两在全部 $6$ 个坐标上互不相同，取重复码即可：

$$
C = \{000000,\; 111111,\; 222222\}.
$$

经验证，该码参数为 $(6, 3, 6)$，满足全部要求。
::::

## 2-3 最近邻译码规则 Nearest Neighbour Decoding

### 2-3-1 最小距离译码准则 Minimum-Distance Decoding Rule

设通信双方约定使用分组码 $C \subseteq A^n$：发送端只能发出码字 $\mathbf{w} \in C$，经信道传输后接收端收到字 $\mathbf{x} \in A^n$。在对称无记忆信道且符号出错概率较小（$< 1/2$，或 $q$ 元对称信道下错误符号转移概率小于正确概率）的典型假设下，出错位数越少的错误图样发生概率越大。因此，最自然的译码原则是寻找与接收字 $\mathbf{x}$ 差异最小的合法码字。

:::: definition 最近邻译码 Nearest Neighbour / Minimum-Distance Decoding
收到字 $\mathbf{x} \in A^n$ 后，**最近邻译码（最小距离译码）**按如下规则输出译码结果：
1. 若 $\mathbf{x} \in C$，则认为传输未发生差错，直接将 $\mathbf{x}$ 译码为自身；
2. 若 $\mathbf{x} \notin C$，则确认传输必然发生了差错，并将其译码为与 $\mathbf{x}$ 汉明距离最小的码字 $\mathbf{c} \in C$，即满足

$$
d(\mathbf{x}, \mathbf{c}) \le d(\mathbf{x}, \mathbf{y}), \qquad \forall\, \mathbf{y} \in C.
$$
::::

---

### 2-3-2 隐蔽差错与并列最近邻 Undetected Errors and Tied Neighbours

在实际执行最近邻译码时，有两类边界情况必须特别警惕：
- **收到合法码字并不意味着绝对无错**：若信道恰好把发送码字 $\mathbf{w}$ 改写成了另一个合法码字 $\mathbf{x} \in C$，接收端将无法察觉差错，并直接把 $\mathbf{x}$ 译为自身（发生漏检）；
- **并列最近邻（Ties）**：当 $\mathbf{x} \notin C$ 时，可能同时存在多个合法码字 $\mathbf{c}_1, \dots, \mathbf{c}_m \in C$ 达到最小距离 $d(\mathbf{x}, \mathbf{c}_1) = \dots = d(\mathbf{x}, \mathbf{c}_m) \le d(\mathbf{x}, \mathbf{y})$。在完整最近邻译码规则下，译码器可在这些最近码字中任选其一输出（或者在工程中宣告译码失败并请求重传）。

:::: stem L2-E6
假设使用二元分组码 $C = \{0000,\; 0011,\; 1000,\; 1100,\; 0001,\; 1001\}$ 发送码字：
1. 若接收端收到 $\mathbf{x} = 0111$，按最近邻译码规则最可能的原始码字是什么？
2. 若接收端收到 $\mathbf{x} = 0011$，能否据此断定原始发送码字一定是 $0011$？
::::

:::: solution
1. 逐一计算 $\mathbf{x} = 0111$ 到 $C$ 中全部 $6$ 个码字的汉明距离：

| 合法码字 $\mathbf{c}$ | $0000$ | $0011$ | $1000$ | $1100$ | $0001$ | $1001$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| $d(0111, \mathbf{c})$ | $3$ | $\mathbf{1}$ | $4$ | $3$ | $2$ | $3$ |

唯一最近邻是 $0011$（距离为 $1$），因此最近邻译码输出 **$0011$**。

2. **不能断定**。虽然 $0011 \in C$，但例如当发送码字为 $0001$ 且第 $3$ 位发生单比特翻转时，接收端同样会收到 $0011$（本码最小距离 $d(C) = 1$）。因此仅凭收到合法码字 $0011$ 无法排除传输差错的可能。
::::

## 2-4 最小距离与检错能力 Minimum Distance and Error Detection

### 2-4-1 u 重检错与精确检错能力 u-Error-Detecting Capability

在最近邻译码框架下，接收端能够检测到 $\mathbf{x}$ 中存在差错，**当且仅当 $\mathbf{x} \notin C$**。由此可以严格刻画码的检错能力。

:::: definition u 重检错码 u-Error-Detecting Code
设 $u$ 为正整数：
1. 若任意码字 $\mathbf{w} \in C$ 在传输中经历至少 $1$ 个、至多 $u$ 个符号错误后，所得接收字 $\mathbf{x}$ 均不属于 $C$（即 $1 \le d(\mathbf{w}, \mathbf{x}) \le u \implies \mathbf{x} \notin C$），则称 $C$ 为 **$u$ 重检错码 $u$-Error-Detecting Code**；
2. 若 $C$ 是 $u$ 重检错码，但**不是** $(u + 1)$ 重检错码，则称 $C$ 为**精确 $u$ 重检错码 Exactly $u$-Error-Detecting Code**。
::::

由定义直接可见单调性：若 $C$ 是 $u$ 重检错码，则对任意 $1 \le \ell \le u$，$C$ 自动也是 $\ell$ 重检错码。反之，$C$ **不是** $u$ 重检错码，意味着存在两个不同码字 $\mathbf{w}, \mathbf{x} \in C$ 满足 $1 \le d(\mathbf{w}, \mathbf{x}) \le u$，使得 $\mathbf{w}$ 发生至多 $u$ 个错误后可能变成另一个合法码字 $\mathbf{x}$ 而逃逸检测。

以两个简单二元码为例：
- $C_1 = \{000, 101, 011, 110\}$：任意两码字距离均为 $2$，因此是 $1$ 重检错码，但不是 $2$ 重检错码（如 $000$ 错 $2$ 位变为 $011 \in C_1$），故为**精确 $1$ 重检错码**；
- $C_2 = \{0000, 1111\}$：两码字距离为 $4$，因此可检测 $1, 2, 3$ 位错误，但无法检测 $4$ 位错误，故为**精确 $3$ 重检错码**。

---

### 2-4-2 检错定理及其证明 Error-Detection Theorem and Proof

上述两个例子的规律具有完全的普适性：码的检错能力由最小距离 $d(C)$ 唯一决定。

:::: definition 定理 2.1.10（检错定理） Error-Detection Theorem
分组码 $C$ 是 $u$ 重检错码，当且仅当 $d(C) \ge u + 1$。等价地，最小距离为 $d$ 的分组码是**精确 $(d - 1)$ 重检错码**：

$$
\boxed{
u_{\max} = d(C) - 1.
}
$$
::::

**证明**：
- **充分性（$d(C) \ge u + 1 \implies u$ 重检错）**：设发送码字为 $\mathbf{c} \in C$，接收字 $\mathbf{x}$ 满足 $1 \le d(\mathbf{c}, \mathbf{x}) \le u$。由于 $d(\mathbf{c}, \mathbf{x}) \le u < d(C)$ 且 $\mathbf{x} \neq \mathbf{c}$，根据最小距离的定义，$\mathbf{x}$ 不可能是 $C$ 中的任何码字（否则将存在一对不同码字距离严格小于 $d(C)$，矛盾）。故 $\mathbf{x} \notin C$，差错必定被检出。
- **必要性（逆否命题：$d(C) \le u \implies$ 非 $u$ 重检错）**：若 $d(C) < u + 1$ 即 $d(C) \le u$，由最小距离定义，存在两个不同码字 $\mathbf{c}_1, \mathbf{c}_2 \in C$ 满足 $1 \le d(\mathbf{c}_1, \mathbf{c}_2) = d(C) \le u$。当发送 $\mathbf{c}_1$ 并恰好在两者相异的 $d(C)$ 个位置发生错误时，接收字恰为合法码字 $\mathbf{c}_2 \in C$，此时无法检出差错，故 $C$ 不是 $u$ 重检错码。

## 2-5 最小距离与纠错能力 Minimum Distance and Error Correction

### 2-5-1 v 重纠错与精确纠错能力 v-Error-Correcting Capability

说接收端能“纠正”接收字 $\mathbf{x}$ 中的差错，指的是采用最近邻译码规则能够**唯一地**把 $\mathbf{x}$ 译回原始发送码字 $\mathbf{w}$。

:::: definition v 重纠错码 v-Error-Correcting Code
设 $v$ 为正整数：
1. 若对任意发送码字 $\mathbf{w} \in C$ 及任意满足 $1 \le d(\mathbf{w}, \mathbf{x}) \le v$ 的接收字 $\mathbf{x}$，最近邻译码均能唯一且正确地将 $\mathbf{x}$ 译码为 $\mathbf{w}$（即对所有 $\mathbf{c} \in C \setminus \{\mathbf{w}\}$ 都有 $d(\mathbf{x}, \mathbf{w}) < d(\mathbf{x}, \mathbf{c})$），则称 $C$ 为 **$v$ 重纠错码 $v$-Error-Correcting Code**；
2. 若 $C$ 是 $v$ 重纠错码，但不是 $(v + 1)$ 重纠错码，则称 $C$ 为**精确 $v$ 重纠错码 Exactly $v$-Error-Correcting Code**。
::::

同样具有单调性：若 $C$ 是 $v$ 重纠错码，则对任意 $1 \le \ell \le v$，$C$ 也是 $\ell$ 重纠错码。例如：
- $C_3 = \{00000, 11111\}$（$d = 5$）：发生 $1$ 或 $2$ 位错时，接收字到原码字距离 $\le 2$，到另一码字距离 $\ge 3$，可唯一纠错；发生 $3$ 位错则会更靠近另一码字，故为**精确 $2$ 重纠错码**；
- $C_4 = \{00000, 01111, 10110, 11001\}$（$d = 3$）：为**精确 $1$ 重纠错码**。

---

### 2-5-2 纠错定理及其证明 Error-Correction Theorem and Proof

:::: definition 定理 2.1.11（纠错定理） Error-Correction Theorem
分组码 $C$ 是 $v$ 重纠错码，当且仅当 $d(C) \ge 2v + 1$。等价地，最小距离为 $d$ 的分组码是**精确 $\left\lfloor \dfrac{d - 1}{2} \right\rfloor$ 重纠错码**：

$$
\boxed{
v_{\max} = \left\lfloor \frac{d(C) - 1}{2} \right\rfloor.
}
$$
::::

**证明**：
- **充分性（$d(C) \ge 2v + 1 \implies v$ 重纠错）**：设发送码字为 $\mathbf{w} \in C$，接收字 $\mathbf{x}$ 满足 $d(\mathbf{w}, \mathbf{x}) \le v$。对任意其他码字 $\mathbf{c} \in C \setminus \{\mathbf{w}\}$，由三角不等式得

$$
2v + 1 \le d(C) \le d(\mathbf{w}, \mathbf{c}) \le d(\mathbf{w}, \mathbf{x}) + d(\mathbf{x}, \mathbf{c}) \le v + d(\mathbf{x}, \mathbf{c}),
$$

从而

$$
d(\mathbf{x}, \mathbf{c}) \ge v + 1 > v \ge d(\mathbf{x}, \mathbf{w}).
$$

故 $\mathbf{w}$ 是距 $\mathbf{x}$ **严格唯一最近**的码字，最近邻译码必将 $\mathbf{x}$ 唯一译回 $\mathbf{w}$。
- **必要性（逆否命题：$d(C) \le 2v \implies$ 非 $v$ 重纠错）**：若 $d(C) \le 2v$，取距离恰为 $d = d(C)$ 的两个不同码字 $\mathbf{c}_1, \mathbf{c}_2 \in C$。令 $r = \min(v, d)$（或将 $\mathbf{c}_1$ 中与 $\mathbf{c}_2$ 不同的前 $\lceil d/2 \rceil \le v$ 个坐标改为 $\mathbf{c}_2$ 的对应符号，构造字 $\mathbf{x}$），则

$$
d(\mathbf{c}_1, \mathbf{x}) = \left\lceil \frac{d}{2} \right\rceil \le v,
\qquad
d(\mathbf{c}_2, \mathbf{x}) = d - \left\lceil \frac{d}{2} \right\rceil = \left\lfloor \frac{d}{2} \right\rfloor \le d(\mathbf{c}_1, \mathbf{x}).
$$

当发送 $\mathbf{c}_1$ 并经 $\lceil d/2 \rceil \le v$ 个错误收到 $\mathbf{x}$ 时，$\mathbf{c}_2$ 到 $\mathbf{x}$ 的距离小于等于 $\mathbf{c}_1$ 到 $\mathbf{x}$ 的距离，最近邻译码无法保证将 $\mathbf{x}$ 唯一译回 $\mathbf{c}_1$。因此 $C$ 不是 $v$ 重纠错码。

:::: tip
几何直观：以每个码字 $\mathbf{c} \in C$ 为球心、$v$ 为半径作离散**汉明球 Hamming Ball**。定理 2.1.11 表明，码能纠正 $v$ 个错误等价于**所有半径为 $v$ 的汉明球两两互不相交**，这要求任意两球心间距至少为 $2v + 1$。这一几何视角在第 5 章推导汉明界（球填充上界）时将发挥关键作用。
::::

## 2-6 典型码构造与参数计算 Code Constructions and Calculations

### 2-6-1 给定纠检错指标的码构造 Constructing Codes from Distance Requirements

设计满足给定检错或纠错指标的分组码，第一步总是通过检错定理与纠错定理把差错指标转化为最小距离下界：
- 要求 $u$ 重检错 $\iff d(C) \ge u + 1$；
- 要求 $v$ 重纠错 $\iff d(C) \ge 2v + 1$。

:::: stem L2-E7
分别构造满足以下要求的二元分组码：
1. 码长 $n = 6$、大小 $M = 8$ 的 $1$ 重纠错二元码；
2. 码长 $n = 5$、大小 $M = 2$ 的 $4$ 重检错二元码。
::::

:::: solution
1. 要求 $1$ 重纠错，需满足 $d(C) \ge 2 \times 1 + 1 = 3$。取由 $3$ 个信息位和 $3$ 个校验位构成的如下 $8$ 个长度为 $6$ 的二元码字：

$$
C = \{000000,\; 001011,\; 010111,\; 111001,\; 011100,\; 110010,\; 101110,\; 100101\}.
$$

将这 $8$ 个码字列表如下：

| 编号 | 码字 | 编号 | 码字 |
| :---: | :---: | :---: | :---: |
| $\mathbf{c}_0$ | $000000$ | $\mathbf{c}_4$ | $011100$ |
| $\mathbf{c}_1$ | $001011$ | $\mathbf{c}_5$ | $110010$ |
| $\mathbf{c}_2$ | $010111$ | $\mathbf{c}_6$ | $101110$ |
| $\mathbf{c}_3$ | $111001$ | $\mathbf{c}_7$ | $100101$ |

逐对检验最小距离 $d(C) = 3 \ge 3$，满足码长 $6$、大小 $8$、$1$ 重纠错要求。

2. 要求 $4$ 重检错，需满足 $d(C) \ge 4 + 1 = 5$。码长 $n = 5$ 且 $M = 2$，只需任取一对互补字（最简单为重复码）：

$$
C = \{00000,\; 11111\},
$$

其最小距离 $d(C) = 5$，为精确 $4$ 重检错码。
::::

---

### 2-6-2 约束定义码的码率计算 Rate of Constrained Codes

当码由坐标满足的数论或代数条件隐式给出时，计算码率的关键是先准确求出满足约束的码字总数 $M = \lvert C \rvert$。

:::: stem L2-E8
求由下述约束定义的长度为 $n$ 的三元分组码的信息传输率：

$$
C = \left\{(a_1, a_2, \dots, a_n) \in \{0, 1, 2\}^n : 3 \mid (a_1^2 - 1)\right\}.
$$
::::

:::: solution
约束条件 $3 \mid (a_1^2 - 1)$ 仅限制第 $1$ 个坐标 $a_1 \in \{0, 1, 2\}$，逐一检验：
- $a_1 = 0 \implies a_1^2 - 1 = -1$，不能被 $3$ 整除；
- $a_1 = 1 \implies a_1^2 - 1 = 0$，能被 $3$ 整除；
- $a_1 = 2 \implies a_1^2 - 1 = 3$，能被 $3$ 整除。

因此 $a_1$ 有 $2$ 种合法取值（$1$ 或 $2$），而其余 $n - 1$ 个坐标 $a_2, \dots, a_n$ 各自可在 $\{0, 1, 2\}$ 中任意取值，各有 $3$ 种选择。故码的大小为

$$
M = \lvert C \rvert = 2 \cdot 3^{n - 1}.
$$

代入三元码传输率公式得

$$
R(C) = \frac{\log_3\!\left(2 \cdot 3^{n - 1}\right)}{n}
= \frac{n - 1 + \log_3 2}{n}
= 1 - \frac{1 - \log_3 2}{n}.
$$
::::

---

### 2-6-3 四消息二重检错的最优码长 Optimal Binary Code for 2-Error Detection

:::: stem L2-E9
为消息源 $\{00, 01, 10, 11\}$ 设计一个能够检测至多 $2$ 个错误的二元编码方案，并证明所给方案在信息传输速率上是最优的。
::::

:::: solution
要检测至多 $2$ 个错误，由检错定理（定理 2.1.10）必须满足

$$
d(C) \ge 2 + 1 = 3.
$$

首先给出码长 $n = 5$、大小 $M = 4$ 的编码方案（传输率 $R(C) = \log_2 4 / 5 = 2/5$）：

$$
00 \longmapsto 00000,\qquad
01 \longmapsto 01110,\qquad
10 \longmapsto 10111,\qquad
11 \longmapsto 11001.
$$

逐对核验全部 $\binom{4}{2} = 6$ 对码字之间的汉明距离：
- $d(00000, 01110) = 3$，$d(00000, 10111) = 4$，$d(00000, 11001) = 3$；
- $d(01110, 10111) = 3$，$d(01110, 11001) = 4$；
- $d(10111, 11001) = 3$。

故 $d(C) = 3$，满足 $2$ 重检错要求。

下面证明**不存在码长 $n \le 4$、大小 $M = 4$ 且 $d(C) \ge 3$ 的二元码**，从而说明 $n = 5$ 达到最大传输速率：
- 若 $n \le 4$ 且存在 $4$ 个二元码字满足 $d(C) \ge 3$，则 $C$ 必能纠正 $1$ 个错误（$d \ge 3 = 2\times 1 + 1$）；
- 每个码字及其全部单比特翻转字构成一个大小为 $1 + n$ 的汉明球，且这 $4$ 个半径为 $1$ 的汉明球必须两两互不相交；
- 当 $n = 4$ 时，$4$ 个互不相交的球至少需要占用 $4 \times (1 + 4) = 20$ 个不同的 4 比特字，超过空间总容量 $2^4 = 16$（同理 $n = 3$ 时 $4 \times 4 = 16 > 2^3 = 8$），产生矛盾。

因此最短可能码长为 $n = 5$，上述编码方案具有最优信息传输率 $2/5$。
::::

## 2-7 编码理论的两大核心问题 Two Main Directions of Coding Theory

### 2-7-1 码率与纠错能力的联合优化 The Main Coding Problem

综合全章内容，整个编码理论围绕**两个核心方向**展开：
1. **逼近极限的好码设计**：寻找同时具备高信息传输率与强纠错能力的码；
2. **简化结构与高效实现**：赋予码良好的数学结构，实现快速编码与快速译码。

对于任意 $q$ 元 $(n, M, d)$-码，我们希望**码率 $R(C)$** 与**相对距离 $\delta(C)$** 尽可能同时取得较大值：

$$
\boxed{
R(C) = \frac{\log_q M}{n}, \qquad \delta(C) = \frac{d - 1}{n}.
}
$$

然而，二者存在本质制约：增大码字数 $M$ 会使码字在空间 $A^n$ 中更加拥挤，从而压缩最小距离 $d$；反之拉大最小距离 $d$ 必然减少可容纳的码字数 $M$。如何在给定 $(q, n, d)$ 下确定最大可能码字数 $M$ 并构造逼近该极限的码族，构成了**编码理论的主要问题 Main Coding Problem**（将在第 5、6 章通过各种参数界与经典码深入研究，参考教材 San Ling & Chaoping Xing, *Coding Theory — A First Course*, Cambridge University Press, 2004）。

---

### 2-7-2 引入代数结构以简化编译码 Structuring Codes for Efficient Implementation

如果一个 $(n, M, d)$-码只是 $A^n$ 中毫无规律的任意子集，那么：
- 存储整个码本需要记录全部 $M$ 个码字；
- 执行最近邻译码时，必须把接收字与全部 $M$ 个码字逐一比较距离。当消息长度达到几百甚至上千比特（如 $M = 2^{500}$）时，查表与穷举在计算与存储上都完全不可行。

解决这一瓶颈的根本出路是**为码 $C$ 赋予代数结构**——最自然、最重要的途径便是**将 $C$ 构造为有限域向量空间 $\mathbb{F}_q^n$ 的线性子空间**（即第 4 章的**线性码 Linear Codes**）。一旦具备线性结构，整个指数级规模的码本只需几行基向量（生成矩阵）即可刻画，译码也可通过伴随式与代数算法大幅加速。而要使 $A^n$ 成为线性空间，首先需要码字母表 $A$ 构成一个**有限域**——这正是第 3 章的研究主题。

## 2-8 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 分组码与码率 | $C \subseteq A^n$，$\lvert A \rvert = q$，$M = \lvert C \rvert$，$R(C) = \dfrac{\log_q M}{n}$ | $0 \le R(C) \le 1$；对数底数与字母表大小 $q$ 一致 |
| 汉明距离 | $d(\mathbf{x}, \mathbf{y}) = \#\{i : x_i \neq y_i\} = \sum_{i=1}^n d(x_i, y_i)$ | 满足非负性、同一性、对称性与三角不等式 |
| 最小距离与码参数 | $d(C) = \min_{\mathbf{x} \neq \mathbf{y} \in C} d(\mathbf{x}, \mathbf{y})$，记为 $(n, M, d)$-码 | $M$ 衡量传输速率，$d$ 衡量纠检错能力 |
| 最近邻译码 | $\mathbf{x} \in C \mapsto \mathbf{x}$；$\mathbf{x} \notin C \mapsto \arg\min_{\mathbf{c} \in C} d(\mathbf{x}, \mathbf{c})$ | 接收字落入另一合法码字时发生漏检；可能存在并列最近邻 |
| 检错定理 | $u$ 重检错 $\iff d(C) \ge u + 1$，$u_{\max} = d - 1$ | $d$ 距离码是精确 $(d - 1)$ 重检错码 |
| 纠错定理 | $v$ 重纠错 $\iff d(C) \ge 2v + 1$，$v_{\max} = \lfloor (d - 1)/2 \rfloor$ | 等价于各码字周围半径 $v$ 的汉明球两两不相交 |
| 编码理论两大方向 | 联合优化 $R(C)$ 与 $(d-1)/n$；引入线性/代数结构简化编译码 | 线性化需先将字母表 $A$ 装备为有限域 $\mathbb{F}_q$ |
