---
lastUpdated: 2026-11-06T17:20:19+08:00
---

# 1 Introduction to Coding Theory

## 章节目录

- [1-1 信源编码与信道编码 Source and Channel Coding](#_1-1-信源编码与信道编码-source-and-channel-coding)
  - [1-1-1 编码分工 Coding Functions](#_1-1-1-编码分工-coding-functions)
  - [1-1-2 消息表示与传输差错 Message Representation and Transmission Errors](#_1-1-2-消息表示与传输差错-message-representation-and-transmission-errors)
- [1-2 冗余与差错检测 Redundancy and Error Detection](#_1-2-冗余与差错检测-redundancy-and-error-detection)
  - [1-2-1 检错与重复编码 Error Detection and Repetition Coding](#_1-2-1-检错与重复编码-error-detection-and-repetition-coding)
  - [1-2-2 奇偶校验 Parity Check](#_1-2-2-奇偶校验-parity-check)
  - [1-2-3 偶数位差错的漏检 Undetected Even Errors](#_1-2-3-偶数位差错的漏检-undetected-even-errors)
- [1-3 从检错到纠错 From Detection to Correction](#_1-3-从检错到纠错-from-detection-to-correction)
  - [1-3-1 纠错条件 Error-Correction Requirement](#_1-3-1-纠错条件-error-correction-requirement)
  - [1-3-2 一位纠错的唯一性 Uniqueness of Single-Error Correction](#_1-3-2-一位纠错的唯一性-uniqueness-of-single-error-correction)
- [1-4 编码效率与设计目标 Coding Efficiency and Design Goals](#_1-4-编码效率与设计目标-coding-efficiency-and-design-goals)
  - [1-4-1 信息比特比例 Information-Bit Proportion](#_1-4-1-信息比特比例-information-bit-proportion)
- [1-5 校验数字与 ISBN Check Digits and ISBN](#_1-5-校验数字与-isbn-check-digits-and-isbn)
  - [1-5-1 校验数字 Check Digits](#_1-5-1-校验数字-check-digits)
  - [1-5-2 十位 ISBN 校验 ISBN-10 Check](#_1-5-2-十位-isbn-校验-isbn-10-check)

## 1-1 信源编码与信道编码 Source and Channel Coding

### 1-1-1 编码分工 Coding Functions

**编码理论 Coding Theory** 研究如何对传输数据进行编码，使接收端能够发现或纠正信道引入的差错。深空通信和移动通信等场景都需要在噪声干扰下可靠恢复消息。

:::: definition 信源编码 Source Coding
**信源编码 Source Coding** 把消息表示为符号序列，例如二进制比特流。
::::

ASCII 和 Unicode 都是常见的字符编码。信源编码输出的比特序列经信道传输时，可能受噪声影响而发生符号差错。

:::: definition 信道编码 Channel Coding
**信道编码 Channel Coding** 按规定规则加入**冗余 Redundancy**，为接收端提供检错或纠错所需的约束。由编码规则产生的合法序列称为**码字 Codeword**。
::::

发送端先完成信源编码，再完成信道编码。接收端先进行**信道译码 Channel Decoding**，再通过**信源译码 Source Decoding** 恢复消息。

---

### 1-1-2 消息表示与传输差错 Message Representation and Transmission Errors

:::: stem L1-E1
四种水果消息采用如下二进制表示。若发送苹果对应的 $00$，且第二个比特在传输中翻转，求接收端恢复出的消息，并判断接收端能否发现差错。

| 消息 | 信源编码 |
| --- | --- |
| 苹果 apple | $00$ |
| 香蕉 banana | $01$ |
| 樱桃 cherry | $10$ |
| 榴莲 durian | $11$ |
::::

:::: solution
传输后的序列为

$$
00\xrightarrow{\text{一位差错}}01.
$$

接收端将 $01$ 解释为香蕉。由于四种二进制序列均已分配给合法消息，接收端无法仅凭收到的 $01$ 判断传输是否出错。
::::

![alt text](<Lecture 1.attachments/communication-coding-chain.png>)

## 1-2 冗余与差错检测 Redundancy and Error Detection

### 1-2-1 检错与重复编码 Error Detection and Repetition Coding

:::: definition 差错检测 Error Detection
**差错检测 Error Detection** 根据接收序列是否违反编码约束，判断传输中是否发生差错。
::::

加入冗余后，合法码字仅占全部可能序列的一部分；若接收序列不在合法码字集合中，即可判定传输发生了差错。

:::: definition 重复编码 Repetition Coding
**重复编码 Repetition Coding** 将同一消息重复发送若干次，以重复部分之间的一致性作为校验约束。
::::

将两比特消息重复一次，得到四比特码字：

$$
\begin{aligned}
00&\longmapsto0000, &01&\longmapsto0101,\\
10&\longmapsto1010, &11&\longmapsto1111.
\end{aligned}
$$

码字集合为

$$
C_{\mathrm{rep}}=\{0000,0101,1010,1111\}.
$$

每个码字的前两位与后两位相同；若传输中恰有一位出错，两份拷贝必然不一致。

:::: stem L1-E2
使用码 $C_{\mathrm{rep}}$，发送 $0000$ 后收到 $0100$。判断能否检测差错，以及在至多一位差错的条件下能否唯一恢复发送消息。
::::

:::: solution
收到的两份消息不同，且

$$
01\ne00,
\qquad
0100\notin C_{\mathrm{rep}},
$$

所以能够检测到差错。

$0100$ 既可能由 $0000$ 的第二位出错产生，也可能由 $0101$ 的第四位出错产生。两个候选码字与 $0100$ 均只相差一位，因此无法唯一确定原发送消息。
::::

---

### 1-2-2 奇偶校验 Parity Check

:::: definition 奇偶校验 Parity Check
**奇偶校验 Parity Check** 在消息后附加一个**校验位 Check Bit**，使编码后比特和满足规定的奇偶性。采用**偶校验 Even Parity** 时，总和模 $2$ 为零。

对两比特消息 $b_1b_2$，校验位满足

$$
p\equiv b_1+b_2\pmod2,
\qquad
b_1+b_2+p\equiv0\pmod2.
$$
::::

其中：

- $b_1,b_2$：原消息中的两个比特；
- $p$：附加的偶校验位。

相应编码为

$$
\begin{aligned}
00&\longmapsto000, &01&\longmapsto011,\\
10&\longmapsto101, &11&\longmapsto110,
\end{aligned}
$$

码字集合为

$$
C_{\mathrm{par}}=\{000,011,101,110\}.
$$

任意一位翻转都会改变比特和的奇偶性，因此偶校验只需附加一个冗余比特即可检测任意一位差错。

:::: stem L1-E3
使用码 $C_{\mathrm{par}}$，发送 $000$ 后收到 $010$。判断能否检测差错；若接收序列改为 $100$，判断在至多一位差错的条件下能否唯一恢复发送消息。
::::

:::: solution
对接收序列 $010$，有

$$
0+1+0=1\not\equiv0\pmod2,
$$

不满足偶校验条件，故可检测到差错。

接收序列 $100$ 与 $000$、$110$、$101$ 均只相差一位，因此即使已知至多发生一位差错，也无法唯一确定原发送码字。
::::

---

### 1-2-3 偶数位差错的漏检 Undetected Even Errors

若发生 $e$ 位翻转，接收序列的比特和相对发送码字改变 $e\pmod2$：奇数位差错会破坏偶校验，偶数位差错则保持奇偶性不变。

:::: stem L1-E4
对消息集合 $\{0000,1110,0001\}$ 分别附加偶校验位，求编码后的码字集合。若发送全零码字，而最后两位同时翻转，判断能否检测这次差错。
::::

:::: solution
三个消息的比特和分别为 $0,3,1$，所需校验位分别为 $0,1,1$，故

$$
C=\{00000,11101,00011\}.
$$

最后两位翻转产生

$$
00000\longrightarrow00011.
$$

$00011$ 既满足偶校验，又是另一合法码字，接收端会漏检此次差错。
::::

> [!NOTE]
> 若码字集合仅包含部分偶校验序列，某些偶数位差错仍可能落入非法序列，从而可通过核对码字集合检出；仅凭奇偶校验条件无法识别这类差错。

## 1-3 从检错到纠错 From Detection to Correction

### 1-3-1 纠错条件 Error-Correction Requirement

:::: definition 差错纠正 Error Correction
**差错纠正 Error Correction** 利用编码约束，从受差错影响的接收序列中恢复原发送码字。
::::

要实现纠错，允许差错范围内的每个接收序列都必须唯一对应到一个发送码字。考虑如下五比特编码：

$$
\begin{aligned}
00&\longmapsto00000,\\
01&\longmapsto01111,\\
10&\longmapsto10110,\\
11&\longmapsto11001.
\end{aligned}
$$

:::: stem L1-E5
使用上述五比特编码，发送 $00000$，且传输中恰有一位出错。列出所有可能的接收序列，并说明收到 $10000$ 时如何恢复消息。
::::

:::: solution
接收序列只能是

$$
10000,\quad01000,\quad00100,\quad00010,\quad00001.
$$

收到 $10000$ 时，与四个合法码字不同的位置数为

| 合法码字 | 不同位置数 |
| --- | --- |
| $00000$ | $1$ |
| $01111$ | $5$ |
| $10110$ | $2$ |
| $11001$ | $2$ |

在至多一位差错的假设下，发送码字只能是 $00000$，从而恢复出消息 $00$。
::::

---

### 1-3-2 一位纠错的唯一性 Uniqueness of Single-Error Correction

该码中任意两个不同码字至少在三个位置上不同。若同一接收序列与两个不同码字均至多相差一位，则这两个码字之间至多相差两位，与上述性质矛盾。

因此，该编码能够纠正任意一位差错；超过一位差错时，不再保证唯一恢复。

![alt text](<Lecture 1.attachments/single-error-correction.png>)

## 1-4 编码效率与设计目标 Coding Efficiency and Design Goals

### 1-4-1 信息比特比例 Information-Bit Proportion

四种消息携带两个比特的信息。若每次传输的码字长度为 $n$，则每个发送比特平均承载的信息量为 $2/n$。

| 方案 | 发送比特数 $n$ | 信息比特比例 | 保证能力 |
| --- | --- | --- | --- |
| 直接发送 | $2$ | $1$ | 无一位检错保证 |
| 重复一次 | $4$ | $1/2$ | 检测一位差错 |
| 添加偶校验位 | $3$ | $2/3$ | 检测一位差错 |
| 五比特编码 | $5$ | $2/5$ | 纠正一位差错 |

在信道比特率固定时，冗余比例越高，有效信息速率越低。重复编码与三比特偶校验都能检测一位差错，而后者所需发送比特数更少。

编码设计需要在信息传输率与检错、纠错能力之间权衡；工程实现中还需兼顾编解码速度与软硬件复杂度。

## 1-5 校验数字与 ISBN Check Digits and ISBN

### 1-5-1 校验数字 Check Digits

:::: definition 校验数字 Check Digit
**校验数字 Check Digit** 是根据消息中其他数字计算出的附加数字，用于检查输入或传输后的编号是否满足规定关系。
::::

校验数字也用于信用卡号等标识符。**Luhn 算法 Luhn Algorithm** 是一种常用的校验数字计算方法，其规则与 ISBN-10 的模 $11$ 带权和不同。

---

### 1-5-2 十位 ISBN 校验 ISBN-10 Check

十位**国际标准书号 International Standard Book Number，ISBN-10** 采用带权校验，有效编号必须满足

$$
\boxed{10x_1+9x_2+\cdots+2x_9+x_{10}\equiv0\pmod{11}.}
$$

其中：

- $x_1,\ldots,x_9$：编号从左至右的前九个符号；
- $x_{10}$：最后一个校验符号。

权重从右向左依次为 $1,2,\ldots,10$。给定前九个符号后，校验符号满足

$$
x_{10}\equiv-\sum_{i=1}^{9}(11-i)x_i\pmod{11}.
$$

:::: stem L1-E6
检验 ISBN 0-201-53082-1 是否通过 ISBN-10 校验。
::::

:::: solution
带权和为

$$
\begin{aligned}
S={}&0\times10+2\times9+0\times8+1\times7+5\times6\\
&+3\times5+0\times4+8\times3+2\times2+1\times1\\
={}&99.
\end{aligned}
$$

因为 $99=9\times11\equiv0\pmod{11}$，该编号通过 ISBN-10 校验。
::::

:::: stem L1-E7
检验 ISBN 0-201-43082-2 是否通过 ISBN-10 校验。
::::

:::: solution
带权和为

$$
\begin{aligned}
S={}&0\times10+2\times9+0\times8+1\times7+4\times6\\
&+3\times5+0\times4+8\times3+2\times2+2\times1\\
={}&94.
\end{aligned}
$$

由于 $94\equiv6\pmod{11}$，该编号未通过 ISBN-10 校验。
::::
