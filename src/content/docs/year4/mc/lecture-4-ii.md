---
title: '4 II Channel Coding, Spread Spectrum and Equalization'
description: '4-6 差错控制编码与交织 Error Control Coding and Interleaving / 4-6-1 线性分组码与伴随式译码 Linear Block Codes and Syndrome Decoding / 在深衰落与噪声环境下，单纯重复发送信息虽可获得时间…'
section: 'year4'
category: '移动通信 MC'
order: 8
courseId: 'mc'
updatedAt: '2026-12-14T17:20:00+08:00'
math: true
cover: './attachments/lecture-4-ii/conv-state-trellis.png'
coverAlt: '4 II Channel Coding, Spread Spectrum and Equalization'
---
## 章节目录

- [4-6 差错控制编码与交织 Error Control Coding and Interleaving](#4-6-差错控制编码与交织-error-control-coding-and-interleaving)
  - [4-6-1 线性分组码与伴随式译码 Linear Block Codes and Syndrome Decoding](#4-6-1-线性分组码与伴随式译码-linear-block-codes-and-syndrome-decoding)
  - [4-6-2 卷积码编码、网格图与维特比译码 Convolutional Codes and Viterbi Decoding](#4-6-2-卷积码编码网格图与维特比译码-convolutional-codes-and-viterbi-decoding)
  - [4-6-3 交织技术与时间分集 Interleaving and Time Diversity](#4-6-3-交织技术与时间分集-interleaving-and-time-diversity)
  - [4-6-4 现代信道编码：Turbo 码、LDPC 码与 Polar 码 Modern Channel Codes](#4-6-4-现代信道编码turbo-码ldpc-码与-polar-码-modern-channel-codes)
- [4-7 扩频通信技术 Spread Spectrum Techniques](#4-7-扩频通信技术-spread-spectrum-techniques)
  - [4-7-1 直接序列扩频与处理增益 DSSS and Processing Gain](#4-7-1-直接序列扩频与处理增益-dsss-and-processing-gain)
  - [4-7-2 伪随机扩频码与 m 序列 Spreading Codes and m-Sequences](#4-7-2-伪随机扩频码与-m-序列-spreading-codes-and-m-sequences)
  - [4-7-3 RAKE 接收机与跳频系统 RAKE Receiver and Frequency Hopping](#4-7-3-rake-接收机与跳频系统-rake-receiver-and-frequency-hopping)
- [4-8 信道均衡技术 Channel Equalization](#4-8-信道均衡技术-channel-equalization)
  - [4-8-1 时域线性均衡与迫零 / MMSE 准则 Linear Equalization (ZF and MMSE)](#4-8-1-时域线性均衡与迫零--mmse-准则-linear-equalization-zf-and-mmse)
  - [4-8-2 频域单抽头均衡、DFE 与自适应均衡 Frequency, DFE and Adaptive Equalization](#4-8-2-频域单抽头均衡dfe-与自适应均衡-frequency-dfe-and-adaptive-equalization)
- [4-9 本讲小结 Summary](#4-9-本讲小结-summary)

## 4-6 差错控制编码与交织 Error Control Coding and Interleaving

### 4-6-1 线性分组码与伴随式译码 Linear Block Codes and Syndrome Decoding

在深衰落与噪声环境下，单纯重复发送信息虽可获得时间分集（要求重发间隔 $\Delta t \gg T_c \approx \dfrac{1}{2 f_m}$），但有效速率急剧下降。**差错控制编码 Error Control Coding** 通过引入结构化冗余校验比特，在可控码率开销下换取显著的**编码增益 Coding Gain**。

:::: definition (n, k) 线性分组码 Linear Block Code
二元域 $\mathrm{GF}(2)$ 上的 $(n, k)$ **线性分组码** 将每 $k$ 位信息比特映射为 $n$ 位码字（含 $n - k$ 位冗余校验比特），其全部 $2^k$ 个码字构成 $n$ 维二元空间的 $k$ 维线性子空间（任意两码字的模 2 和仍为合法码字）。**码率 Code Rate** 定义为 $R = k/n$。
::::

两等长二元序列对应位不同的个数称为**汉明距离 Hamming Distance** $d(\mathbf{v}_1, \mathbf{v}_2)$。编码过程可通过 $k \times n$ 生成矩阵 $\mathbf{G}$ 表示为 $\mathbf{c} = \mathbf{m}\mathbf{G}$；校验矩阵 $\mathbf{H}$ 满足 $\mathbf{H}\mathbf{c}^T = \mathbf{0}$。

接收到码字 $\mathbf{r} = \mathbf{c} \oplus \mathbf{e}$ 时，译码分三步：
1. 计算**伴随式 Syndrome** $\mathbf{s} = \mathbf{r}\mathbf{H}^T = \mathbf{e}\mathbf{H}^T$；
2. 查伴随式表确定最可能的错误图样 $\mathbf{e}$（若 $\mathbf{s} = \mathbf{0}$ 则判定无错）；
3. 模 2 加纠错得估计码字 $\hat{\mathbf{c}} = \mathbf{r} \oplus \mathbf{e}$。

例如对 $(7, 4)$ 汉明码，若接收矢量 $\mathbf{r} = 0101111$，算得伴随式 $\mathbf{s} = \mathbf{r}\mathbf{H}^T = 010$，查表对应错误图样 $\mathbf{e} = 0000010$，纠错后得 $\hat{\mathbf{c}} = \mathbf{r} \oplus \mathbf{e} = 0101101$。

---

### 4-6-2 卷积码编码、网格图与维特比译码 Convolutional Codes and Viterbi Decoding

与分组码的每段 $n$ 比特仅依赖当前 $k$ 比特不同，$(n, k, m)$ **卷积码 Convolutional Code** 引入深度为 $m$ 级的移位寄存器（每级存 $k$ 比特），当前 $n$ 位输出同时取决于当前 $k$ 比特与此前 $m$ 时刻的 $mk$ 比特，连续产生冗余信息：

- **编码速率**：$R = k/n$；
- **约束长度 Constraint Length**：$l = m + 1$（每段输出共受 $k(m+1)$ 位输入比特影响）。

以经典的 $(2, 1, 2)$ 卷积编码器为例，输入序列多项式记作 $a(D) = a_0 + a_1 D + a_2 D^2 + \dots$（$D^i$ 表示延迟 $i$ 个时隙），两路生成多项式为

$$
g_1(D) = 1 + D + D^2 \;(\text{八进制 } 7),
\qquad
g_2(D) = 1 + D^2 \;(\text{八进制 } 5),
\qquad
b_i(D) = a(D)\, g_i(D).
$$

编码器寄存器内容 $S_i = (a_{i-1}, a_{i-2}, \dots, a_{i-m})$ 共有 $2^m$ 种状态。下左图与下右图分别给出 $(2, 1, 2)$ 编码器（$2^2 = 4$ 种状态：$s_0=00, s_1=10, s_2=01, s_3=11$）的**状态转移图 State Transition Diagram** 与**网格图 Trellis Diagram**（图中虚线表示输入 $a=1$，实线表示输入 $a=0$，分支标注格式为 $a / b_1 b_2$）：

![alt text](<./attachments/lecture-4-ii/conv-state-trellis.png>)

:::: stem L4-E1
采用上述 $(2, 1, 2)$ 卷积编码器（$g_1(D) = 1 + D + D^2$，$g_2(D) = 1 + D^2$），寄存器初始状态为 `00`。求输入序列 `[1 1 1 0 1]` 对应的编码输出序列（及补 2 个归零尾比特后的完整输出）。
::::

:::: solution
逐拍计算状态与输出 $b_1 = a_i \oplus a_{i-1} \oplus a_{i-2}$、$b_2 = a_i \oplus a_{i-2}$：

| 节拍 $i$ | 输入 $a_i$ | 当前状态 $(a_{i-1}, a_{i-2})$ | 输出 $b_1 b_2$ | 下一状态 |
| :---: | :---: | :---: | :---: | :---: |
| 0 | $1$ | $00\,(s_0)$ | $11$ | $10\,(s_1)$ |
| 1 | $1$ | $10\,(s_1)$ | $01$ | $11\,(s_3)$ |
| 2 | $1$ | $11\,(s_3)$ | $10$ | $11\,(s_3)$ |
| 3 | $0$ | $11\,(s_3)$ | $01$ | $01\,(s_2)$ |
| 4 | $1$ | $01\,(s_2)$ | $00$ | $10\,(s_1)$ |

5 位信息比特对应的编码输出为 `11 01 10 01 00`。若末尾追加 2 个归零尾比特 `0, 0` 使寄存器清零，第 5 拍输出 `10`（进入 $s_2$），第 6 拍输出 `11`（回到 $s_0$），完整输出为 `11 01 10 01 00 10 11`。
::::

译码方面，当各码字等概发送时，最大后验概率（MAP）准则等价于**最大似然译码 Maximum Likelihood (ML) Decoding**：

$$
\hat{\mathbf{C}} = \arg\max_{\mathbf{C}_i} P(\mathbf{R} \mid \mathbf{C}_i)
= \arg\max_{\mathbf{C}_i} \sum_{l=1}^{L+m}\sum_{j=1}^{n} \log{P(r_{lj} \mid c_{lj}^{(i)})}.
$$

直接穷举全部 $2^L$ 条路径复杂度不可承受。**维特比译码 Viterbi Decoding** 利用网格图上的动态规划原理：在每一节拍 $l$，若多条路径汇聚到同一状态 $s_k$，仅保留累计**路径度量 Path Metric (PM)** 最优的一条**幸存路径 Survivor Path**，将每级待存路径数由 $2^l$ 锐减至固定值 $2^m$：

$$
PM_k^{(l)} = \begin{cases}
\min{\left( PM_i^{(l-1)} + BM_{ik}^{(l)},\; PM_j^{(l-1)} + BM_{jk}^{(l)} \right)}, & \text{硬判决（汉明距离最小）}, \\[4pt]
\max{\left( PM_i^{(l-1)} + BM_{ik}^{(l)},\; PM_j^{(l-1)} + BM_{jk}^{(l)} \right)}, & \text{软判决（对数似然 LLR 最大）}.
\end{cases}
$$

---

### 4-6-3 交织技术与时间分集 Interleaving and Time Diversity

无线衰落信道常引发连续的**突发错误 Burst Errors**，而常规纠错码主要针对独立随机错误设计。**交织 Interleaving** 在编码后按行写入、按列读出（列交织，另有卷积交织与随机交织），接收端执行逆向**解交织 De-interleaving**，从而把信道中的连续突发错误打散为分散的单比特错误，使衰落信道在译码器看来近似为独立无记忆信道。

![alt text](<./attachments/lecture-4-ii/interleaving-mechanism.png>)

设分组交织矩阵宽度（列数）为 $n$、**交织深度 Interleaving Depth**（行数）为 $d$，三项设计约束如下：

- **交织深度 $d$**：只要 $d$ 大于突发错误长度，解交织后每组内至多出现 1 个错误，易于纠错；为获得时间分集，要求相邻符号交织后的时间间隔远大于相干时间（$d T_s \ge T_c$）；
- **交织宽度 $n$**：分组码应大于码字长度，卷积码应大于译码约束长度；
- **交织时延 Interleaving Delay**：收发两端交织与解交织引入的总缓存时延为 \$2nd$ 个符号周期（不计信道传播时延）。

:::: stem L4-E2
某 BPSK 通信系统采用行列交织器对抗深衰落，符号速率 $R_s = 30\,\mathrm{kbit/s}$，信道最大多普勒频移 $f_m = 80\,\mathrm{Hz}$。求使相邻符号经历独立衰落所需的最小交织深度 $d$。
::::

:::: solution
符号周期为 $T_s = \dfrac{1}{R_s} = \dfrac{1}{30 \times 10^3} \approx 33.33\,\mu\mathrm{s}$。相邻输入符号经深度为 $d$ 的行列交织后在信道上的发送时间间隔为 $d T_s$，独立衰落要求 $d T_s \ge T_c$：

- 按常用相干时间公式 $T_c \approx \dfrac{0.423}{f_m} = \dfrac{0.423}{80} \approx 5.288\,\mathrm{ms}$：

$$
d \ge \frac{T_c}{T_s} = 5.288 \times 10^{-3} \times 30 \times 10^3 \approx 158.6
\implies
d_{\min} = 159.
$$

- 若按重发独立间隔近似 $T_c \approx \dfrac{1}{2 f_m} = \dfrac{1}{160} = 6.25\,\mathrm{ms}$，则 $d \ge 6.25 \times 10^{-3} \times 30 \times 10^3 = 187.5 \implies d_{\min} = 188$。
::::

---

### 4-6-4 现代信道编码：Turbo 码、LDPC 码与 Polar 码 Modern Channel Codes

为逼近香农信道容量极限（码率 $1/2$、$P_e < 10^{-5}$ 时的香农限约 $0\,\mathrm{dB}$），3G 至 5G 移动通信相继引入三类接近香农限的现代编码：

1. **Turbo 码（3G 数据、4G LTE 共享信道）**：采用两个**递归系统卷积码 Recursive Systematic Code, RSC** 经随机交织器并行级联（PCCC），并辅以可选打孔（Puncturing）调节码率。接收端两个软输入软输出（SISO）译码器通过交织/解交织循环交换外信息对数似然比 $L_e(u)$，实现迭代置信传播译码。

![alt text](<./attachments/lecture-4-ii/turbo-encoder.png>)

2. **LDPC 码（低密度奇偶校验码，5G NR 共享数据信道）**：由 Gallager 于 1960 年提出，其校验矩阵 $\mathbf{H}$（满足 $\mathbf{H}\mathbf{c}^T = \mathbf{0}$）极其稀疏（绝大多数元素为 $0$）。可等价表示为由**消息节点（变量节点）**与**校验节点**构成的稀疏二分图（**Tanner 图**），在图上运行**置信传播 Belief Propagation, BP（和积消息传递）**迭代译码，性能距香农限仅 $0.0045\,\mathrm{dB}$。

![alt text](<./attachments/lecture-4-ii/ldpc-tanner-graph.png>)

3. **极化码 Polar Code（5G NR 控制信道）**：由 Erdal Arıkan 于 2008 年提出，通过**信道合并与信道分裂**产生信道极化现象——码长 $N \to \infty$ 时，$N\cdot I(W)$ 个子信道容量趋近 $1$（用于传输信息比特），$N\cdot(1 - I(W))$ 个子信道容量趋近 $0$（置为已知冻结比特），成为首类被严格数学证明可达到对称离散无记忆信道容量的编码。

| 移动通信代际 | 主要业务信道编码标准 | 典型码率 $1/2$、$P_e < 10^{-5}$ 所需 SNR |
| :---: | --- | :---: |
| 2G（GSM / IS-95） | 卷积码（+ CRC 检错） | 约 $4.5\,\mathrm{dB}$ |
| 3G | 语音：卷积码；数据：卷积码 / Turbo 码 | Turbo 码约 $0.7\,\mathrm{dB}$ |
| 4G（LTE） | 共享信道：Turbo 码 | $0.7\,\mathrm{dB}$ |
| 5G（NR）/ 6G 演进 | 共享信道：LDPC 码；控制信道：Polar 码 | LDPC 约 $0.0045\,\mathrm{dB}$，Polar $\approx 0\,\mathrm{dB}$ |

## 4-7 扩频通信技术 Spread Spectrum Techniques

### 4-7-1 直接序列扩频与处理增益 DSSS and Processing Gain

**扩频通信 Spread Spectrum** 利用与信息数据无关的高速伪随机扩频序列，将信号传输带宽展宽至远大于原始信息带宽，接收端需与该扩频码同步解扩以恢复数据。其核心特点包括抗窄带干扰、隐蔽性（信号功率谱密度可埋没在噪声基底之下）、抗多径 ISI 及多用户码分共享带宽（CDMA）。

按扩频方式分为**直接序列扩频 Direct Sequence Spread Spectrum, DSSS**、**跳频扩频 Frequency Hopping, FH** 与混合扩频。DSSS 将比特周期为 $T_s$（带宽 $W_D = 1/T_s$）的数据直接与码片周期为 $T_c \ll T_s$（展宽带宽 $W_{SS} = 1/T_c$）的高速伪随机码（PN 码）相乘（二进制模 2 加），接收端再用同步的本地 PN 码相乘解扩：

![alt text](<./attachments/lecture-4-ii/dsss-spreading-despreading.png>)

:::: definition 扩频处理增益 Processing Gain
**处理增益 Processing Gain** $G_P$ 定义为解扩后输出信噪比与解扩前输入信噪比之比，等于扩频后带宽与原始信息带宽之比（即每符号包含的码片数）：

$$
G_P = \frac{(S/N)_{\mathrm{out}}}{(S/N)_{\mathrm{in}}} = \frac{W_{SS}}{W_D} = \frac{T_s}{T_c} = \frac{R_c}{R_s}.
$$
::::

当信道存在窄带干扰时，接收端解扩操作一方面将有用宽带信号重新压缩回窄带 $W_D$，另一方面将窄带干扰展宽至整个宽带 $W_{SS}$，随后经带宽为 $W_D$ 的带通滤波器滤除大部分干扰能量，使落入有用通带内的干扰功率下降 $G_P$ 倍（$P_J' = P_J / G_P$）。

---

### 4-7-2 伪随机扩频码与 m 序列 Spreading Codes and m-Sequences

优良的扩频序列需具备**尖锐的自相关性**（与自身移位副本相似度极低，便于精确同步与多径分离）和**极低的互相关性**（不同序列间干扰极小，便于多用户 CDMA 复用）。常用伪随机序列包括 **$m$ 序列（最长线性反馈移位寄存器序列）** 与 **Gold 序列**。

$n$ 级线性反馈移位寄存器（LFSR）由特征多项式 $f(x) = \sum_{i=0}^{n} c_i x^i$（$c_0 = c_n = 1$）定义，当 $f(x)$ 为本原多项式时生成最大周期 $N = 2^n - 1$ 的 $m$ 序列，具备良好的统计均衡性（每周期含 $2^{n-1}$ 个 `1` 与 $2^{n-1} - 1$ 个 `0`）与**双值周期自相关特性**：

$$
\boxed{
R_{a,a}(l) = \frac{A - D}{A + D} = \begin{cases}
1, & l = 0, \pm N, \pm 2N, \dots, \\[4pt]
-\dfrac{1}{N}, & \text{其他},
\end{cases}
}
$$

其中 $A$ 与 $D$ 分别为两序列对应位模 2 加后 `0`（相同）与 `1`（不同）的个数。

:::: stem L4-E3
某 4 级 LFSR 的反馈系数为 $C_0 = C_1 = C_4 = 1$（即 $f(x) = 1 + x + x^4$），初始状态为 $(s_1, s_2, s_3, s_4) = (1, 1, 1, 1)$。写出其一个完整周期的输出 $m$ 序列，并验证均衡性与周期自相关值。
::::

:::: solution
最大周期 $N = 2^4 - 1 = 15$。寄存器每拍右移，输入反馈位为 $s_1 \oplus s_4$，输出取末级状态（或等价循环移位序列）：

$$
\text{输出序列} = 111101011001000.
$$

统计一个周期内的码元：共有 $8$ 个 `1` 与 $7$ 个 `0`，满足均衡性（相差 1）。零移位时 $A = 15, D = 0 \implies R(0) = 1$；任意非零周期移位（$l \not\equiv 0 \pmod{15}$）下均有 $A = 7, D = 8 \implies R(l) = \dfrac{7 - 8}{15} = -\dfrac{1}{15}$。
::::

---

### 4-7-3 RAKE 接收机与跳频系统 RAKE Receiver and Frequency Hopping

在 DSSS 宽带系统中，只要码片周期 $T_c$ 小于多径时延差 $\Delta\tau$，利用扩频码的尖锐自相关峰即可将不同时延的多径信号彼此分离。**RAKE 接收机**（如 CDMA 3G 核心接收技术）配置 $L$ 个并行的相关解扩支路（称为**“手指” Finger**），分别搜索并锁定最强的 $L$ 条可分辨多径，经各自时延对齐与解扩后按信道估计权重合并（可采用 SC、EGC 或 MRC），从而将原本有害的多径 ISI 转化为**多径时间分集增益**。

![alt text](<./attachments/lecture-4-ii/rake-receiver.png>)

**跳频扩频 Frequency Hopping, FH** 则在伪随机码控制下令窄带载频在多个离散频点间高速跳变（应用于 GSM、Bluetooth、IEEE 802.11b 及抗干扰军用通信）。要求最小跳频间隔不小于已调信号带宽，总跳频带宽等于跳频点数乘以最小跳频间隔，跳频增益等于跳频点数。按跳变速率与符号速率的相对关系分为两类：

![alt text](<./attachments/lecture-4-ii/ffh-vs-sfh.png>)

- **快跳频 Fast Frequency Hopping, FFH**：跳频速率 $\ge$ 符号速率，单个符号内跳变一次或多次；
- **慢跳频 Slow Frequency Hopping, SFH**：跳频速率 $<$ 符号速率，单个跳频驻留时隙内传输多个符号。

对比 DSSS 与 FH 抗窄带强干扰的能力：

![alt text](<./attachments/lecture-4-ii/dsss-vs-fh-antijamming.png>)

DSSS 每次传输均必定遭遇窄带干扰（被干扰概率为 $1$），仅靠处理增益将干扰功率压低至 $P_J / G_P$；而 FH 仅在跳入干扰频点时才受影响（被干扰概率仅为 $1/G_P$），绝大多数跳频时隙完全避开窄带强干扰，故在极强窄带干扰下抗干扰性能满足 $\mathrm{FH} > \mathrm{DSSS}$。此外，跳频系统若令驻留时间小于多径时延可抗多径，采用正交跳频图案可抑制同频干扰，令跳频间隔大于相干带宽 $B_c$ 可抗频率选择性衰落。

## 4-8 信道均衡技术 Channel Equalization

### 4-8-1 时域线性均衡与迫零 / MMSE 准则 Linear Equalization (ZF and MMSE)

当无线信道存在时间色散（频率选择性衰落）时，接收脉冲产生前向与后向码间干扰（ISI）：$y(t) = s(t) * h(t) + n(t)$。**信道均衡 Channel Equalization** 在接收端串联响应为 $h_{\mathrm{eq}}(t)$ 的均衡滤波器，力图构造逆信道以恢复无失真信号：

$$
s'(t) = y(t) * h_{\mathrm{eq}}(t) = s(t) * \left[ h(t) * h_{\mathrm{eq}}(t) \right] + n(t) * h_{\mathrm{eq}}(t),
\qquad
\text{理想目标：} g(t) = h(t) * h_{\mathrm{eq}}(t) = \delta(t).
$$

均衡器按结构分为**线性均衡器**（横向滤波器 Transversal / 格型 Lattice）与**非线性均衡器**（判决反馈均衡器 DFE / 最大似然序列估计 MLSE）。一个 $(2N + 1)$ 抽头的时域横向线性均衡器如下所示：

![alt text](<./attachments/lecture-4-ii/linear-equalizer-structure.png>)

其离散输入输出关系与 $Z$ 变换表达式为

$$
y_n = \sum_{k=-N}^{N} c_k x_{n-k},
\qquad
Y(z) = X(z) E(z),
\qquad
E(z) = \sum_{k=-N}^{N} c_k z^{-k}.
$$

确定线性均衡器抽头权系数 $\{c_k\}$ 的两类核心准则如下：

1. **峰值失真准则 / 迫零均衡 Zero Forcing, ZF**：定义峰值失真 $D = \dfrac{1}{\lvert y_0 \rvert}\sum_{n \neq 0} \lvert y_n \rvert$。当输入信道初始失真满足 $D_0 = \dfrac{1}{\lvert x_0 \rvert}\sum_{n \neq 0}\lvert x_n \rvert < 1$（眼图未完全闭合）时，令输出主抽头归一化为 $1$、其余 \$2N$ 个相邻旁瓣强制归零即可取得全局最小失真：

$$
\boxed{
y_n = \sum_{k=-N}^{N} c_k x_{n-k} = \begin{cases}
1, & n = 0, \\
0, & n = \pm 1, \pm 2, \dots, \pm N.
\end{cases}
}
$$

写成 $(2N+1)$ 阶矩阵方程 $\mathbf{y} = \mathbf{X}\mathbf{c}$，直接求逆即得迫零抽头矢量 $\mathbf{c} = \mathbf{X}^{-1}\mathbf{y}$。ZF 在频域深衰落点具有极大的增益，会显著放大加性噪声。

2. **均方误差准则 MMSE**：最小化包含 ISI 与噪声在内的均方误差 $L = (y_0 - 1)^2 + \sum_{n \neq 0} y_n^2$（或含噪期望 $E[\lvert y_n - s_n \rvert^2]$）。令 $\dfrac{\partial L}{\partial c_k} = 0$（$k = 0, \pm 1, \dots, \pm N$），可得维纳–霍夫线性方程组：

$$
\sum_{i=-N}^{N} c_i\, r_{k-i} = x_{-k},
\qquad
r_{k-i} = \sum_{n=-\infty}^{\infty} x_{n-i} x_{n-k}.
$$

:::: stem L4-E4
发射单脉冲经多径信道后，接收采样序列为 $\{x_n\} = (0,\; 1/2,\; 1,\; 1/3,\; 0)$（中心样点 $x_0 = 1$，$x_{-1} = 1/2$，$x_1 = 1/3$）。设计一个 3 抽头（$N = 1$）迫零线性均衡器，求最优抽头系数 $(c_{-1}, c_0, c_1)$ 及均衡后的输出序列 $\{y_n\}$。
::::

:::: solution
由 3 抽头迫零条件 $y_{-1} = 0, y_0 = 1, y_1 = 0$，列出矩阵方程 $\mathbf{X}\mathbf{c} = \mathbf{y}$：

$$
\begin{bmatrix}
x_0 & x_{-1} & x_{-2} \\
x_1 & x_0 & x_{-1} \\
x_2 & x_1 & x_0
\end{bmatrix}
\begin{bmatrix} c_{-1} \\ c_0 \\ c_1 \end{bmatrix}
=
\begin{bmatrix}
1 & 1/2 & 0 \\
1/3 & 1 & 1/2 \\
0 & 1/3 & 1
\end{bmatrix}
\begin{bmatrix} c_{-1} \\ c_0 \\ c_1 \end{bmatrix}
=
\begin{bmatrix} 0 \\ 1 \\ 0 \end{bmatrix}.
$$

由第 1 行与第 3 行分别得 $c_{-1} = -\dfrac{1}{2} c_0$、$c_1 = -\dfrac{1}{3} c_0$，代入第 2 行：

$$
\left( -\frac{1}{6} + 1 - \frac{1}{6} \right) c_0 = \frac{2}{3} c_0 = 1
\implies
c_0 = \frac{3}{2},\quad c_{-1} = -\frac{3}{4},\quad c_1 = -\frac{1}{2}.
$$

用 $Z$ 变换验证均衡后输出序列：

$$
Y(z) = X(z) E(z) = \left( \frac{1}{2} z + 1 + \frac{1}{3} z^{-1} \right)\left( -\frac{3}{4} z + \frac{3}{2} - \frac{1}{2} z^{-1} \right)
= -\frac{3}{8} z^2 + 1 - \frac{1}{6} z^{-2}.
$$

即 $\{y_n\} = \left( -\dfrac{3}{8},\; 0,\; 1,\; 0,\; -\dfrac{1}{6} \right)$，紧邻主样点的两个 ISI 旁瓣均被精确迫零，仅在外侧保留较小残余拖尾。
::::

---

### 4-8-2 频域单抽头均衡、DFE 与自适应均衡 Frequency, DFE and Adaptive Equalization

1. **频域单抽头均衡（OFDM）**：在频域 $Y(f) = H(f)S(f) + N(f)$ 中，理想迫零频域均衡器为 $H_{\mathrm{eq}}(f) = 1/H(f)$，输出 $Y(f)H_{\mathrm{eq}}(f) = S(f) + N'(f)$，显著降低宽带多径的均衡复杂度。

2. **判决反馈均衡器 Decision Feedback Equalizer, DFE**：属于非线性均衡器，由 $(N+1)$ 抽头**前馈滤波器 Forward Filter**（消除前导干扰）与 $M$ 抽头**反馈滤波器 Feedback Filter**（利用已判决符号 $y_{m-i}$ 精确减去后向拖尾干扰）组成：

$$
\boxed{
z_m = \sum_{n=-N}^{0} c_n x_{m-n} - \sum_{i=1}^{M} b_i y_{m-i}.
}
$$

![alt text](<./attachments/lecture-4-ii/dfe-equalizer-structure.png>)

反馈支路作用于无噪声的硬判决符号 $y_{m-i}$，因而**不会像线性均衡器那样放大高频深衰落处的噪声**；只要前序判决无误即可彻底消除后向 ISI（仅在低 SNR 发生误判时存在一定错误传播风险）。

3. **自适应均衡器 Adaptive Equalizer**：由于移动信道随时间变化，均衡器抽头权值 $w_{nk}$ 需实时跟踪更新。发射端周期性发送已知**训练序列 Training Sequence** $d_k$（或在数据段采用判决引导模式），接收端依据误差信号 $e_k = d_k - \hat{d}_k$ 通过自适应算法（如 **LMS 最小均方算法**、**RLS 递归最小二乘算法**等）迭代更新抽头权值，实现时变信道下的持续均衡。

## 4-9 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 线性分组码译码 | 伴随式 $\mathbf{s} = \mathbf{r}\mathbf{H}^T$，查表得 $\mathbf{e}$，$\hat{\mathbf{c}} = \mathbf{r}\oplus\mathbf{e}$ | $(n,k)$ 码率 $R = k/n$ |
| 卷积码与维特比译码 | $(n,k,m)$ 约束长度 $l = m+1$，状态数 $2^m$ | 硬判决最小汉明距离，软判决最大 LLR，每级留 $2^m$ 幸存路径 |
| 交织技术 | 深度 $d >$ 突发错长且 $d T_s \ge T_c$；总时延 \$2nd$ | 将突发错误分散为随机错，提供时间分集 |
| 现代逼近香农限编码 | 3G/4G：Turbo 码（PCCC+交织迭代）；5G：LDPC（稀疏 Tanner 图 BP）+ Polar（信道极化） | LDPC 与 Polar 逼近 $0\,\mathrm{dB}$ 香农极限 |
| DSSS 与 RAKE / FH | 处理增益 $G_P = W_{SS}/W_D = T_s/T_c$；$m$ 序列周期 $N = 2^n - 1$ | RAKE 利用多径分集；强窄带干扰下 $\mathrm{FH} > \mathrm{DSSS}$ |
| 线性均衡与 DFE | ZF：$\mathbf{c} = \mathbf{X}^{-1}\mathbf{y}$；DFE：$z_m = \sum_{n=-N}^0 c_n x_{m-n} - \sum_{i=1}^M b_i y_{m-i}$ | DFE 避免深衰落噪声放大；时变信道采用 LMS/RLS 自适应更新 |
