---
lastUpdated: 2026-11-04T16:48:26+08:00
---

# 4-5 Channel Coding and Error Control

<LyricCover
  image="Lecture 4-5.attachments/1793782531494.jpg"
  title="猛独が襲う"
  artist="一二三"
  lang="ja"
  netease-url="https://music.163.com/song?id=1372315637"
>
  <LyricLine
    original="誰(だれ)に何(なん)と言(い)ったって もう戻(もど)れないんだって"
    translation="不管和别人说什么 也已经无法回头"
  />
  <LyricLine
    original="「面倒(めんどう)だ」なんて 手放(てばな)したことさえ"
    translation="就连觉得好麻烦 而放手不管 也做不到"
  />
</LyricCover>

## 章节目录

- [4-1 差错控制与编码架构 Error Control and Coding Architecture](#_4-1-差错控制与编码架构-error-control-and-coding-architecture)
  - [4-1-1 信道编码的动机与链路位置 Motivation and System Placement](#_4-1-1-信道编码的动机与链路位置-motivation-and-system-placement)
  - [4-1-2 前向纠错 Forward Error Correction](#_4-1-2-前向纠错-forward-error-correction)
  - [4-1-3 自动重传请求 Automatic Repeat Request](#_4-1-3-自动重传请求-automatic-repeat-request)
  - [4-1-4 混合 ARQ 与方案比较 Hybrid ARQ and Scheme Comparison](#_4-1-4-混合-arq-与方案比较-hybrid-arq-and-scheme-comparison)
- [4-2 码率、冗余与基础校验码 Code Rate, Redundancy and Basic Parity Codes](#_4-2-码率、冗余与基础校验码-code-rate-redundancy-and-basic-parity-codes)
  - [4-2-1 码率与冗余度 Code Rate and Redundancy](#_4-2-1-码率与冗余度-code-rate-and-redundancy)
  - [4-2-2 奇偶校验码 Parity-Check Codes](#_4-2-2-奇偶校验码-parity-check-codes)
  - [4-2-3 矩形码 Rectangular Code](#_4-2-3-矩形码-rectangular-code)
  - [4-2-4 编码增益与带宽代价 Coding Gain and Bandwidth Trade-off](#_4-2-4-编码增益与带宽代价-coding-gain-and-bandwidth-trade-off)
- [4-3 线性分组码基础 Fundamentals of Linear Block Codes](#_4-3-线性分组码基础-fundamentals-of-linear-block-codes)
  - [4-3-1 向量子空间与线性性质 Vector Subspace and Linearity](#_4-3-1-向量子空间与线性性质-vector-subspace-and-linearity)
  - [4-3-2 汉明重量、汉明距离与纠检错能力 Hamming Weight, Distance and Capabilities](#_4-3-2-汉明重量、汉明距离与纠检错能力-hamming-weight-distance-and-capabilities)
- [4-4 线性分组码的矩阵编码 Matrix Encoding of Linear Block Codes](#_4-4-线性分组码的矩阵编码-matrix-encoding-of-linear-block-codes)
  - [4-4-1 生成矩阵 Generator Matrix](#_4-4-1-生成矩阵-generator-matrix)
  - [4-4-2 系统线性分组码 Systematic Linear Block Codes](#_4-4-2-系统线性分组码-systematic-linear-block-codes)
- [4-5 校验矩阵与伴随式译码 Parity-Check Matrix and Syndrome Decoding](#_4-5-校验矩阵与伴随式译码-parity-check-matrix-and-syndrome-decoding)
  - [4-5-1 校验矩阵 Parity-Check Matrix](#_4-5-1-校验矩阵-parity-check-matrix)
  - [4-5-2 伴随式检验 Syndrome Testing](#_4-5-2-伴随式检验-syndrome-testing)
  - [4-5-3 标准阵列与陪集 Standard Array and Cosets](#_4-5-3-标准阵列与陪集-standard-array-and-cosets)
  - [4-5-4 伴随式查表纠错与综合实例 Syndrome Table Decoding and Worked Examples](#_4-5-4-伴随式查表纠错与综合实例-syndrome-table-decoding-and-worked-examples)
- [4-6 本章小结 Summary](#_4-6-本章小结-summary)

## 4-1 差错控制与编码架构 Error Control and Coding Architecture

### 4-1-1 信道编码的动机与链路位置 Motivation and System Placement

陆地移动通信常受反射、绕射、散射引发的**多径衰落 Multipath Fading** 及低信噪比困扰，卫星下行链路则受星上能源与发射功率严格限制。仅靠提高发射功率或增大天线尺寸往往受物理与成本约束，因此需要在数字基带引入信道编码与差错控制技术以保障传输可靠性。

:::: definition 信道编码 Channel Coding
**信道编码 Channel Coding** 在发送端按约定数学结构向信息比特加入受控冗余，使接收端能够检测甚至纠正信道噪声引起的传输错误。
::::

在分组传输中，未编码系统直接将 $k$ 个信息比特送入信道；采用信道编码后，$k$ 个信息比特被映射为 $n$ 个编码比特（$n > k$）。系统的传输质量由**误比特率 Bit Error Rate, BER** 与**误帧率 Frame Error Rate, FER** 衡量。

![alt text](<Lecture 4-5.attachments/l45-coding-chain.png>)

理想情况下，即使发送码字在信道中受损，信道译码器仍能准确判定原始发送码字。**差错控制 Error Control** 至少包含检错功能，并尽可能提供纠错能力；若编码仅能检错而无法纠错，接收端发现差错后必须请求重传。按处理方式划分，差错控制主要有**前向纠错（FEC）**与**自动重传请求（ARQ）**两类机制。

---

### 4-1-2 前向纠错 Forward Error Correction

在广播、深空通信或超低时延业务中，反向反馈链路不可用或重传等待时间不可接受。为此引入无需反向反馈即可在接收端独立完成纠错的机制。

:::: definition 前向纠错 Forward Error Correction
**前向纠错 Forward Error Correction, FEC** 在发送端向数据中加入足够的结构化冗余，使接收端在无需请求重传的情况下直接纠正一定数量的传输错误。
::::

常见的 FEC 码族包括：

- **线性分组码 Linear Block Codes**；
- **里德-所罗门码 Reed-Solomon Codes**；
- **卷积码 Convolutional Codes**；
- **Turbo 码 Turbo Codes**；
- **低密度奇偶校验码 Low-Density Parity-Check Codes, LDPC**；
- **极化码 Polar Codes**。

当重传引起的时延过大、缺乏反向反馈信道，或信道误码率较高导致频繁重传效率过低时，通常采用 FEC 机制。

---

### 4-1-3 自动重传请求 Automatic Repeat Request

当链路存在可靠反向信道且对一定时延不敏感时，采用仅需检错码的反馈重传机制可大幅降低译码器硬件复杂度。

:::: definition 自动重传请求 Automatic Repeat Request
**自动重传请求 Automatic Repeat Request, ARQ** 利用检错编码在接收端检测数据帧是否出错，并通过反向信道反馈确认信号以决定是否重新发送该帧。
::::

接收端在正确收帧时回送**肯定确认 Positive Acknowledgement, ACK**，检测到差错时回送**否定确认 Negative Acknowledgement, NAK**。数据帧出现错误或传输丢失时均需重传。工程中常用的 ARQ 协议有三种：

![alt text](<Lecture 4-5.attachments/l45-stop-and-wait.png>)

1. **停止等待 ARQ Stop-and-Wait ARQ**：发送端每发出一帧便停止发送，等待接收端返回 ACK 后再发下一帧；若帧出错或丢失，接收端不返回 ACK，发送端在**超时 Time Out** 后重传该帧。设单帧发送时间为 $T_p$、往返等待时间为 $T_{\mathrm{RTT}}$，则信道利用率约为

$$
\eta \approx \frac{T_p}{T_p + T_{\mathrm{RTT}}}.
$$

当 $T_p = 1\,\mathrm{ms}$、$T_{\mathrm{RTT}} = 20\,\mathrm{ms}$ 时，$\eta \approx 1/21 \approx 4.8\%$，长时延链路上信道闲置严重；

2. **回退 $N$ 帧 ARQ Go-Back-$N$ ARQ**：为克服停等协议的等待浪费，允许发送端在大小为 $N$ 的窗口内连续发送多帧，同时接收端并行回送 ACK。接收端不接收乱序到达的帧；一旦发现某帧出错或丢失，即对该帧回复 NAK 并丢弃后续收到的所有帧，发送端则从出错帧起依次重传；

3. **选择重传 ARQ Selective Repeat ARQ**：为避免回退 $N$ 帧重传大量已正确到达的后续帧，接收端增设缓冲区暂存所有正确到达的帧，仅请求重传出错的特定帧，收齐后再按序重排。其重传次数最少，代价是接收端需要更大缓存空间与更复杂的排序控制逻辑。

ARQ 实现比 FEC 简单，但在缺乏反向信道、重传时延不可接受、或未纠错时误码率过高导致重传开销过大的场景下不再适用。

---

### 4-1-4 混合 ARQ 与方案比较 Hybrid ARQ and Scheme Comparison

FEC 与 ARQ 的核心特性对比如下：

| 比较维度 | FEC | ARQ |
| --- | --- | --- |
| 冗余用途 | 用于前向纠错 | 用于差错检测 |
| 出现可纠正错误时 | 接收端直接纠正，无需重传 | 必须请求重传 |
| 时延特性 | 低时延 | 重传引入额外往返时延 |
| 反向反馈信道 | 不需要 | 必须具备 |
| 译码器复杂度 | 较高 | 较低 |

实际移动通信信道时变剧烈，单一 FEC 难以兼顾高吞吐与极端衰落下的可靠性，单一 ARQ 又在低信噪比下频繁重传。将两者结合即构成现代蜂窝系统的主流差错控制方案。

:::: definition 混合 ARQ Hybrid ARQ
**混合 ARQ Hybrid ARQ, HARQ** 将 FEC 与重传机制结合。发送端先发送经 FEC 编码的数据包，接收端尝试前向译码；若错误超出纠错能力导致译码失败，再请求重传，并将多次传输所得信息合并译码。
::::

## 4-2 码率、冗余与基础校验码 Code Rate, Redundancy and Basic Parity Codes

### 4-2-1 码率与冗余度 Code Rate and Redundancy

在分组编码中，编码器将每组 $k$ 比特信息块映射为 $n$ 比特的编码块（称为**码比特 Code Bits** 或**信道符号 Channel Symbols**）。新增的 $n - k$ 个比特称为**冗余比特 Redundant Bits**、**校验比特 Parity Bits** 或**监督比特 Check Bits**，其本身不携带新的信息，仅提供纠检错所需的代数约束。为量化编码引入的速率开销，定义码率与冗余度。

:::: definition 码率 Code Rate
**码率 Code Rate** $R_c$ 定义为每个码字中信息比特数与总编码比特数之比：

$$
R_c = \frac{k}{n}.
$$
::::

**冗余度 Redundancy** 定义为冗余比特数与信息比特数之比：

$$
\text{Redundancy} = \frac{n - k}{k}.
$$

例如，对于 $(15,11)$ 分组码，$k = 11$、$n = 15$，其码率为 $R_c = 11/15 \approx 0.733$，冗余度为 $(15 - 11)/11 \approx 36.4\%$。

---

### 4-2-2 奇偶校验码 Parity-Check Codes

最简单的信道编码方式只需附加 $1$ 个校验位，即可检验整个码块是否发生单比特翻转。

:::: definition 奇偶校验码 Parity-Check Code
**奇偶校验码 Parity-Check Code, PCC** 在信息比特块后附加一个校验位，使整个 $n$ 比特码字中 `1` 的总数为偶数（**偶校验 Even Parity**）或奇数（**奇校验 Odd Parity**）。
::::

接收端对收到码字的所有比特作模 $2$ 求和并与约定奇偶性比对。若发生奇数个比特错误，总和奇偶性翻转，差错被检出；若发生偶数个比特错误，奇偶性保持不变，差错漏检。此外，单奇偶校验无法判断哪一位出错（校验位本身也可能翻转），因此仅具备 $1$ 位保证检错能力，不具备纠错能力。

例如，采用偶校验发送码字 $U = 10111$（含 $4$ 个 `1`）。若传输中翻转 $1$ 位收到 $10011$（含 $3$ 个 `1`），奇偶性由偶变奇，错误检出；若翻转 $2$ 位收到 $11011$（仍含 $4$ 个 `1`），奇偶校验无法发现错误。

设各比特错误相互独立且单比特错码概率为 $p$，在 $n$ 比特码块中恰好发生 $j$ 位错误的可能位置组合数为

$$
\binom{n}{j} \triangleq \frac{n!}{j!\,(n - j)!},
$$

发生 $j$ 位错误的概率服从二项分布：

$$
\Pr(j, n) = \binom{n}{j} p^j (1 - p)^{n - j}.
$$

偶校验的**漏检概率 Probability of Missing an Error** 等于所有非零偶数位错误概率之和：

$$
P_m = \sum_{j = 1}^{\lfloor n/2 \rfloor} \binom{n}{2j} p^{2j} (1 - p)^{n - 2j}.
$$

:::: stem L4-5-E1
某 $(4,3)$ 奇偶校验码的单比特独立错误概率为 $p = 10^{-3}$。求码字中恰好出现 $2$ 个错误的概率及该码的漏检概率。
::::

:::: solution
$4$ 比特中出现 $2$ 个错误的位置组合数为

$$
\binom{4}{2} = \frac{4!}{2!\,2!} = 6.
$$

恰好出现 $2$ 个错误的概率为

$$
\Pr(2, 4) = \binom{4}{2} p^2 (1 - p)^2 = 6 \times 10^{-6} \times \left(1 - 10^{-3}\right)^2 \approx 6 \times 10^{-6}.
$$

对于 $n = 4$，非零偶数位错误包含 $2$ 位错误与 $4$ 位错误，故漏检概率为

$$
P_m = \binom{4}{2} p^2 (1 - p)^2 + \binom{4}{4} p^4 \approx 6 \times 10^{-6} + 10^{-12} \approx 6 \times 10^{-6}.
$$
::::

---

### 4-2-3 矩形码 Rectangular Code

一维单奇偶校验只能发现单比特错误而无法定位出错位置。将信息比特排布为二维阵列并同时对行与列施加奇偶校验，即可通过失败行与失败列的交点确定单比特错误坐标，从而实现纠错。

:::: definition 矩形码 Rectangular Code
**矩形码 Rectangular Code** 将信息比特排列成二维矩形矩阵，并为每一行和每一列分别附加一个奇偶校验位，使每行与每列均满足规定奇偶性。
::::

:::: stem L4-5-E2
采用偶校验的矩形码收到如下 $3 \times 4$ 接收阵列：

$$
\mathbf{r} = \begin{bmatrix} 1 & 1 & 1 & 0 \\ 0 & 1 & 1 & 0 \\ 1 & 0 & 1 & 0 \end{bmatrix}.
$$

定位并纠正其中的传输错误。
::::

:::: solution
按偶校验逐行统计 `1` 的个数，第 $1$ 行含 $3$ 个 `1`（校验失败），第 $2$、$3$ 行各含 $2$ 个 `1`（校验通过）。

逐列统计 `1` 的个数，第 $1$、$2$、$4$ 列分别含 $2$、$2$、$0$ 个 `1`（校验通过），第 $3$ 列含 $3$ 个 `1`（校验失败）。

出错行（第 $1$ 行）与出错列（第 $3$ 列）相交于第 $(1,3)$ 元素，将该位由 `1` 翻转为 `0`，得到纠正后的码字阵列：

$$
\mathbf{r}' = \begin{bmatrix} 1 & 1 & 0 & 0 \\ 0 & 1 & 1 & 0 \\ 1 & 0 & 1 & 0 \end{bmatrix}.
$$

当码块中仅发生单比特错误时，行、列各恰有一处校验失败，交点唯一确定错误位置；若发生多位错误导致多行或多列同时失败，则无法唯一纠错。
::::

---

### 4-2-4 编码增益与带宽代价 Coding Gain and Bandwidth Trade-off

信道编码通过添加冗余实现纠错，但为了在相同时间内送出更多编码比特，必须扩大传输带宽（扩展因子为 $n/k$），同时每个编码比特分摊到的平均能量 $E_c$ 也按码率比例下降为

$$
\frac{E_c}{N_0} = \frac{E_b}{N_0} \cdot \frac{k}{n}.
$$

因此，编码是否带来净收益，取决于译码器的纠错能力能否抵消并超越单码比特能量下降造成的原始误码率恶化。

![alt text](<Lecture 4-5.attachments/l45-coded-vs-uncoded.png>)

图中实线为未编码系统、虚线为编码系统的误比特率随 $E_b/N_0$ 变化曲线：

- **低 $E_b/N_0$ 区间（交点左侧）**：原始码比特错误过多，超出译码器纠错上限，能量稀释效应占主导，编码性能反而劣于未编码；
- **高 $E_b/N_0$ 区间（交点右侧）**：编码曲线陡峭下降，在相同 $E_b/N_0$ 下误码率大幅降低（例如 $8\,\mathrm{dB}$ 时由点 $A$ 的 $10^{-2}$ 降至点 $C$ 的 $10^{-4}$）；在相同目标误码率下所需 $E_b/N_0$ 显著降低（例如 $P_B = 10^{-6}$ 时由点 $D$ 的 $14\,\mathrm{dB}$ 降至点 $E$ 的 $9\,\mathrm{dB}$），该水平差值即为**编码增益 Coding Gain**（本例为 $5\,\mathrm{dB}$）。

:::: stem L4-5-E3
某 BPSK 系统工作在 $E_b/N_0 = 9.6\,\mathrm{dB}$（线性值 $9.12$），未编码误比特率为 $P_u = Q\left(\sqrt{2E_b/N_0}\right) = 1.02 \times 10^{-5}$。现采用每块可纠正 $1$ 位错误的 $(15,11)$ 分组码，求带宽扩展比例、编码比特信噪比 $E_c/N_0$，并比较编码前后的块错误概率。
::::

:::: solution
保持信息比特速率不变时，带宽扩展比例为

$$
\frac{n}{k} = \frac{15}{11} \approx 1.36,
$$

即占用带宽增加约 $36\%$。

由 $E_c/N_0 = (E_b/N_0)(k/n)$，在对数域计算编码比特信噪比：

$$
\left(\frac{E_c}{N_0}\right)_{\mathrm{dB}} = 9.6 + 10\log_{10}\left(\frac{11}{15}\right) \approx 9.6 - 1.35 \approx 8.3\,\mathrm{dB},
$$

对应线性值 $E_c/N_0 \approx 6.69$。

译码前单个编码比特的错误概率上升至

$$
p_c = Q\left(\sqrt{\frac{2E_c}{N_0}}\right) \approx 1.36 \times 10^{-4}.
$$

由于该码可纠正每块内任意 $1$ 位错误，仅当 $15$ 比特中出现 $2$ 个及以上错误时才会发生块译码失败，编码后的块错误概率近似由 $2$ 位错误项主导：

$$
P_{Bc} = \sum_{j = 2}^{15} \binom{15}{j} p_c^j (1 - p_c)^{15 - j} \approx \binom{15}{2} p_c^2 (1 - p_c)^{13} = 105 \times \left(1.36 \times 10^{-4}\right)^2 \left(1 - 1.36 \times 10^{-4}\right)^{13} \approx 1.94 \times 10^{-6}.
$$

对照未编码情形，$11$ 个信息比特中只要有至少 $1$ 位出错即导致块失败，其块错误概率为

$$
P_{Bu} = 1 - (1 - P_u)^{11} = 1 - \left(1 - 1.02 \times 10^{-5}\right)^{11} \approx 1.12 \times 10^{-4}.
$$

可见虽然译码前单码比特误码率由 $1.02 \times 10^{-5}$ 恶化至 $1.36 \times 10^{-4}$，但经纠错后块错误概率由 $1.12 \times 10^{-4}$ 降至 $1.94 \times 10^{-6}$（改善约 $60$ 倍），代价为 $36\%$ 的带宽扩展。
::::

> [!NOTE]
> 按 $Q$ 函数高精度数值计算，$E_c/N_0 = 6.69$ 时 $Q(\sqrt{2\times 6.69}) \approx 1.27 \times 10^{-4}$，对应 $P_{Bc} \approx 1.7 \times 10^{-6}$；上题采用课件中的 $Q$ 表查值 $1.36 \times 10^{-4}$ 与 $1.94 \times 10^{-6}$，数量级与结论完全一致。

## 4-3 线性分组码基础 Fundamentals of Linear Block Codes

### 4-3-1 向量子空间与线性性质 Vector Subspace and Linearity

任意 $(n,k)$ 分组码需从 $2^n$ 个二元 $n$ 元组中选出 $2^k$ 个合法码字。若随意选取码字，缺乏代数结构会导致大 $k$ 值下的编码与译码极度困难。要求码字集合构成二元向量空间中的线性子空间，即可用矩阵乘法高效实现编码与译码。

二元域 $\mathbb{F}_2 = \{0,1\}$ 上的模 $2$ 加法（异或 $\oplus$）与模 $2$ 乘法规则如下：

| 模 $2$ 加法 | 结果 | 模 $2$ 乘法 | 结果 |
| :---: | :---: | :---: | :---: |
| $0 \oplus 0$ | $0$ | $0 \cdot 0$ | $0$ |
| $0 \oplus 1$ | $1$ | $0 \cdot 1$ | $0$ |
| $1 \oplus 0$ | $1$ | $1 \cdot 0$ | $0$ |
| $1 \oplus 1$ | $0$ | $1 \cdot 1$ | $1$ |

全体二元 $n$ 元组构成 $\mathbb{F}_2$ 上的 $n$ 维**向量空间 Vector Space**。若非空子集 $S$ 包含全零向量 $\mathbf{0}$，且对模 $2$ 加法封闭（即任意两向量之和仍在 $S$ 中），则称 $S$ 为**向量子空间 Vector Subspace**。

:::: definition 线性分组码 Linear Block Code
**线性分组码 Linear Block Code** 是码字集合构成二元 $n$ 维向量空间中 $k$ 维子空间的 $(n,k)$ 分组码，其中全零向量必为码字，且任意两个码字 $\mathbf{V}_i, \mathbf{V}_j$ 的模 $2$ 和 $\mathbf{V}_i \oplus \mathbf{V}_j$ 仍是合法码字。
::::

下文以一个 $(6,3)$ 线性分组码作为贯穿示例，其 $2^3 = 8$ 个信息向量与对应码字如下表所示：

| 信息向量 $\mathbf{m}$ | 码字 $\mathbf{U}$ | 信息向量 $\mathbf{m}$ | 码字 $\mathbf{U}$ |
| :---: | :---: | :---: | :---: |
| $000$ | $000000$ | $001$ | $101001$ |
| $100$ | $110100$ | $101$ | $011101$ |
| $010$ | $011010$ | $011$ | $110011$ |
| $110$ | $101110$ | $111$ | $000111$ |

---

### 4-3-2 汉明重量、汉明距离与纠检错能力 Hamming Weight, Distance and Capabilities

传输错误表现为接收向量与发送码字在若干比特位置上取值不同。若两个合法码字彼此过于接近，少量比特翻转就会把一个合法码字变成另一个合法码字，导致漏检或误译；合法码字间隔越远，系统容忍错误的能力越强。为精确度量码字间的分离程度，引入汉明重量与汉明距离。

:::: definition 汉明重量 Hamming Weight
二元向量 $\mathbf{U}$ 的**汉明重量 Hamming Weight** $w(\mathbf{U})$ 定义为其非零元素（即 `1`）的个数。
::::

例如，$\mathbf{U} = 100101101$ 中包含 $5$ 个 `1`，故 $w(\mathbf{U}) = 5$。

:::: definition 汉明距离 Hamming Distance
两个等长二元向量 $\mathbf{U}, \mathbf{V}$ 的**汉明距离 Hamming Distance** $d(\mathbf{U}, \mathbf{V})$ 定义为二者对应位置取值不同的比特数，等价于二者模 $2$ 和的汉明重量：

$$
d(\mathbf{U}, \mathbf{V}) = w(\mathbf{U} + \mathbf{V}).
$$
::::

例如，对 $\mathbf{U} = 100101101$ 与 $\mathbf{V} = 011110100$，逐位比对有 $6$ 处不同，故 $d(\mathbf{U}, \mathbf{V}) = 6$。

:::: definition 最小距离 Minimum Distance
码集 $C$ 的**最小距离 Minimum Distance** $d_{\min}$ 定义为码集中任意两个不同码字间汉明距离的最小值：

$$
d_{\min} = \min_{i \neq j} d(\mathbf{U}_i, \mathbf{U}_j).
$$
::::

> [!NOTE]
> 对于线性分组码，因任意两码字之差（即模 $2$ 和）仍是非零码字，故最小距离等于全部非零码字的最小汉明重量，即 $d_{\min} = \min_{\mathbf{U} \neq \mathbf{0}} w(\mathbf{U})$，从而无需逐对比较全部码字。例如前述 $(6,3)$ 码的非零码字重量为 $3$ 或 $4$，立即可得 $d_{\min} = 3$。

最小距离直接决定了码的保证检错能力 $e$（任意不超过 $e$ 位错误都不会把合法码字变为另一合法码字）与保证纠错能力 $t$（任意不超过 $t$ 位错误使接收向量仍唯一靠近原发送码字）：

$$
\boxed{
e = d_{\min} - 1,
\qquad
t = \left\lfloor \frac{d_{\min} - 1}{2} \right\rfloor.
}
$$

:::: tip
此处 $e$ 表示最大保证检错位数，后文 4-5 节中的 $\mathbf{e}$ 表示信道引入的错误图样向量，两者物理含义不同。
::::

:::: stem L4-5-E4
某线性分组码的最小距离为 $d_{\min} = 5$。求该码的最大保证检错能力与最大保证纠错能力。
::::

:::: solution
直接代入最小距离与纠检错能力关系式：

$$
e = d_{\min} - 1 = 5 - 1 = 4,
\qquad
t = \left\lfloor \frac{5 - 1}{2} \right\rfloor = 2.
$$

该码可保证检测至多 $4$ 位错误，或保证纠正至多 $2$ 位错误。
::::

## 4-4 线性分组码的矩阵编码 Matrix Encoding of Linear Block Codes

### 4-4-1 生成矩阵 Generator Matrix

当信息块长度 $k$ 较大时，存储包含 $2^k$ 个条目的编码查找表在硬件上不可行。利用线性子空间可由一组基底张成的性质，只需保存 $k$ 个线性无关的基码字，即可通过矩阵乘法生成全部 $2^k$ 个码字。

:::: definition 生成矩阵 Generator Matrix
$(n,k)$ 线性分组码的**生成矩阵 Generator Matrix** $\mathbf{G}$ 是以 $k$ 个线性无关基码字 $\mathbf{V}_1, \dots, \mathbf{V}_k$ 为行构成的 $k \times n$ 二元矩阵：

$$
\mathbf{G} = \begin{bmatrix} \mathbf{V}_1 \\ \mathbf{V}_2 \\ \vdots \\ \mathbf{V}_k \end{bmatrix},
\qquad
\mathbf{U} = \mathbf{m}\mathbf{G} = m_1 \mathbf{V}_1 + m_2 \mathbf{V}_2 + \dots + m_k \mathbf{V}_k.
$$
::::

其中：

- $\mathbf{m}$：$1 \times k$ 信息行向量，$m_i \in \{0,1\}$；
- $\mathbf{G}$：$k \times n$ 生成矩阵；
- $\mathbf{U}$：$1 \times n$ 输出码字行向量，运算均为模 $2$ 运算。

对前述 $(6,3)$ 码，取信息向量 $100, 010, 001$ 对应的码字为基底，得生成矩阵

$$
\mathbf{G} = \begin{bmatrix} 1 & 1 & 0 & 1 & 0 & 0 \\ 0 & 1 & 1 & 0 & 1 & 0 \\ 1 & 0 & 1 & 0 & 0 & 1 \end{bmatrix}.
$$

当输入信息向量 $\mathbf{m} = [1\ 1\ 0]$ 时，码字为第 $1$、$2$ 行模 $2$ 相加：

$$
\mathbf{U} = 1\cdot \mathbf{V}_1 + 1\cdot \mathbf{V}_2 + 0\cdot \mathbf{V}_3 = 110100 \oplus 011010 = 101110.
$$

---

### 4-4-2 系统线性分组码 Systematic Linear Block Codes

若编码后信息比特与校验比特混合在一起，接收端纠错后还需执行额外的逆变换才能提取原始消息。将原始信息比特原封不动地保留在码字的固定位置，可大幅简化译码后的信息提取。

:::: definition 系统码 Systematic Code
**系统线性分组码 Systematic Linear Block Code** 将 $k$ 个原始信息比特直接保留在 $n$ 比特码字的指定分段中，其余 $n - k$ 位专门作为由信息比特线性组合生成的校验比特。
::::

本课程约定系统码采用“校验位在前、信息位在后”的排列格式：

$$
\mathbf{U} = [p_1,\ p_2,\ \dots,\ p_{n - k},\ m_1,\ m_2,\ \dots,\ m_k].
$$

相应地，系统生成矩阵可分块写为校验子阵与 $k$ 阶单位矩阵的拼接：

$$
\mathbf{G} = \begin{bmatrix} \mathbf{P} & \mathbf{I}_k \end{bmatrix},
$$

其中 $\mathbf{P}$ 为 $k \times (n - k)$ 校验系数矩阵，$\mathbf{I}_k$ 为 $k \times k$ 单位矩阵。由 $\mathbf{U} = \mathbf{m}\mathbf{G}$ 展开，前 $n - k$ 位校验比特满足

$$
p_i = u_i = m_1 p_{1i} + m_2 p_{2i} + \dots + m_k p_{ki} \pmod 2,
\qquad
i = 1, \dots, n - k,
$$

后 $k$ 位则直接等于原信息比特 $m_1, \dots, m_k$。

> [!NOTE]
> 本课程沿用 Sklar 教材的系统码排布约定，即 $\mathbf{G} = [\mathbf{P} \mid \mathbf{I}_k]$（校验位在前）；另一部分编码理论教材采用 $\mathbf{G} = [\mathbf{I}_k \mid \mathbf{P}]$（信息位在前）。求解校验矩阵 $\mathbf{H}$ 时须严格与 $\mathbf{G}$ 的分块顺序对应。

## 4-5 校验矩阵与伴随式译码 Parity-Check Matrix and Syndrome Decoding

### 4-5-1 校验矩阵 Parity-Check Matrix

编码端利用 $\mathbf{G}$ 由消息生成合法码字；在接收端，译码器事先并不知道发送的 $\mathbf{m}$，需要一种无需遍历全部 $2^k$ 个码字就能快速检验接收向量是否合法的代数工具，由此引入与 $\mathbf{G}$ 正交的校验矩阵。

:::: definition 校验矩阵 Parity-Check Matrix
$(n,k)$ 线性分组码的**校验矩阵 Parity-Check Matrix** $\mathbf{H}$ 是一个 $(n - k) \times n$ 二元矩阵，其每一行均与生成矩阵 $\mathbf{G}$ 的所有行正交：

$$
\mathbf{G}\mathbf{H}^T = \mathbf{0}.
$$
::::

对于任意由 $\mathbf{G}$ 生成的合法码字 $\mathbf{U} = \mathbf{m}\mathbf{G}$，必满足

$$
\mathbf{U}\mathbf{H}^T = \mathbf{m}\mathbf{G}\mathbf{H}^T = \mathbf{0}.
$$

反之，$\mathbf{U}$ 是由 $\mathbf{G}$ 生成的合法码字，当且仅当 $\mathbf{U}\mathbf{H}^T = \mathbf{0}$。

当 $\mathbf{G} = [\mathbf{P} \mid \mathbf{I}_k]$ 为系统形式时，直接构造

$$
\boxed{
\mathbf{H} = \begin{bmatrix} \mathbf{I}_{n - k} & \mathbf{P}^T \end{bmatrix},
}
$$

验证正交性（模 $2$ 运算下任意矩阵加自身为零）：

$$
\mathbf{G}\mathbf{H}^T = \begin{bmatrix} \mathbf{P} & \mathbf{I}_k \end{bmatrix} \begin{bmatrix} \mathbf{I}_{n - k} \\ \mathbf{P} \end{bmatrix} = \mathbf{P} + \mathbf{P} = \mathbf{0} \pmod 2.
$$

要使码能够检测并唯一纠正任意单比特错误，校验矩阵 $\mathbf{H}$ 必须满足两条列性质：

- **不能包含全零列**：若第 $i$ 列全为零，则第 $i$ 位出错不会改变校验结果，导致该位单比特错误完全无法检出；
- **所有列必须互不相同**：若第 $i$ 列与第 $j$ 列相同，则这两处单比特错误产生完全相同的校验结果，译码器无法区分出错位置。

:::: stem L4-5-E5
某线性分组码的码字定义为 $\mathbf{U} = (m_1 + m_2,\ m_2 + m_3,\ m_1 + m_2 + m_3,\ m_1 + m_3,\ m_1,\ m_2,\ m_3)$。写出该码的生成矩阵 $\mathbf{G}$ 与校验矩阵 $\mathbf{H}$。
::::

:::: solution
码字长 $n = 7$、信息长 $k = 3$，故为 $(7,3)$ 系统码，校验位数 $n - k = 4$。令信息向量 $\mathbf{m}$ 依次取单位基向量 $100$、$010$、$001$，得到三个基码字作为 $\mathbf{G}$ 的三行：

$$
\mathbf{G} = \begin{bmatrix}
1 & 0 & 1 & 1 & 1 & 0 & 0 \\
1 & 1 & 1 & 0 & 0 & 1 & 0 \\
0 & 1 & 1 & 1 & 0 & 0 & 1
\end{bmatrix}
= \begin{bmatrix} \mathbf{P} & \mathbf{I}_3 \end{bmatrix}.
$$

提取左侧 $3 \times 4$ 校验子阵 $\mathbf{P}$ 并转置得 $\mathbf{P}^T$，代入 $\mathbf{H} = [\mathbf{I}_4 \mid \mathbf{P}^T]$ 得 $4 \times 7$ 校验矩阵：

$$
\mathbf{H} = \begin{bmatrix}
1 & 0 & 0 & 0 & 1 & 1 & 0 \\
0 & 1 & 0 & 0 & 0 & 1 & 1 \\
0 & 0 & 1 & 0 & 1 & 1 & 1 \\
0 & 0 & 0 & 1 & 1 & 0 & 1
\end{bmatrix}.
$$
::::

---

### 4-5-2 伴随式检验 Syndrome Testing

信道噪声引起的比特翻转可在二元域中建模为发送码字与错误向量的逐位模 $2$ 加法。

:::: definition 错误图样 Error Pattern
**错误图样 Error Pattern** $\mathbf{e}$ 是长度为 $n$ 的二元向量，与发送码字 $\mathbf{U}$ 逐位模 $2$ 相加得到接收向量 $\mathbf{r} = \mathbf{U} + \mathbf{e}$；$\mathbf{e}$ 中取值为 `1` 的位置即发生翻转的错误比特位置。
::::

:::: definition 伴随式 Syndrome
接收向量 $\mathbf{r}$ 的**伴随式 Syndrome** 定义为 $\mathbf{r}$ 与校验矩阵转置的乘积：

$$
\mathbf{S} = \mathbf{r}\mathbf{H}^T.
$$
::::

将 $\mathbf{r} = \mathbf{U} + \mathbf{e}$ 代入伴随式定义，并利用 $\mathbf{U}\mathbf{H}^T = \mathbf{0}$，可得

$$
\boxed{
\mathbf{S} = (\mathbf{U} + \mathbf{e})\mathbf{H}^T = \mathbf{U}\mathbf{H}^T + \mathbf{e}\mathbf{H}^T = \mathbf{e}\mathbf{H}^T.
}
$$

若 $\mathbf{r}$ 为合法码字，则 $\mathbf{S} = \mathbf{0}$；若 $\mathbf{S} \neq \mathbf{0}$，则必定发生了传输错误。更重要的是，$\mathbf{S} = \mathbf{e}\mathbf{H}^T$ 表明伴随式仅取决于错误图样 $\mathbf{e}$，与具体发送了哪一个合法码字 $\mathbf{U}$ 无关。

> [!NOTE]
> 计算 $\mathbf{S} = \mathbf{r}\mathbf{H}^T$ 等价于将 $\mathbf{r}$ 中所有取值为 `1` 的位置所对应的 $\mathbf{H}$ 的列作模 $2$ 相加（再转置为行向量）。特别地，当仅第 $i$ 位发生单比特错误时，伴随式 $\mathbf{S}$ 直接等于 $\mathbf{H}$ 的第 $i$ 列转置。

---

### 4-5-3 标准阵列与陪集 Standard Array and Cosets

已知伴随式 $\mathbf{S}$ 为长度 $n - k$ 的向量，仅有 $2^{n-k}$ 种可能取值，而长度为 $n$ 的错误图样共有 $2^n$ 种，因此同一个伴随式必然对应 $2^k$ 个不同的候选错误图样。为确定每个伴随式应映射至哪一个最可能发生的错误图样（汉明重量最小，即出错位数最少），需构造标准阵列将全部 $2^n$ 个接收向量划分成不相交的集合。

:::: definition 标准阵列 Standard Array
**标准阵列 Standard Array** 是将全部 $2^n$ 个可能接收向量排列成的 $2^{n-k} \times 2^k$ 表格。其中第 $1$ 行为以全零码字打头的全体 $2^k$ 个合法码字，后续每一行称为一个**陪集 Coset**，由首列的**陪集首 Coset Leader** $\mathbf{e}_j$ 与第 $1$ 行各合法码字逐一模 $2$ 相加构成。
::::

构造标准阵列时，每一步从尚未出现在阵列中的 $n$ 元组里选取汉明重量最小者作为新的陪集首 $\mathbf{e}_j$（优先纳入全部单比特错误图样，再按需选入双比特等错误图样）。同一陪集中任意元素 $\mathbf{U}_i + \mathbf{e}_j$ 均具有完全相同的伴随式：

$$
\mathbf{S} = (\mathbf{U}_i + \mathbf{e}_j)\mathbf{H}^T = \mathbf{e}_j\mathbf{H}^T.
$$

不同陪集对应的伴随式互不相同，从而建立了 $2^{n-k}$ 个陪集首与 $2^{n-k}$ 个伴随式之间的一一映射。译码器在译码时把观测到的伴随式对应的陪集首 $\mathbf{e}_j$ 视为信道引入的真实错误；仅当真实错误图样恰为某一陪集首时译码正确，否则会发生错误译码。

以前述 $(6,3)$ 码为例，共 $2^6 = 64$ 个向量排成 $8 \times 8$ 标准阵列：

| 陪集首 $\mathbf{e}_j$ | $\mathbf{U}_1$ | $\mathbf{U}_2$ | $\mathbf{U}_3$ | $\mathbf{U}_4$ | $\mathbf{U}_5$ | $\mathbf{U}_6$ | $\mathbf{U}_7$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| $000000$ | $110100$ | $011010$ | $101110$ | $101001$ | $011101$ | $110011$ | $000111$ |
| $000001$ | $110101$ | $011011$ | $101111$ | $101000$ | $011100$ | $110010$ | $000110$ |
| $000010$ | $110110$ | $011000$ | $101100$ | $101011$ | $011111$ | $110001$ | $000101$ |
| $000100$ | $110000$ | $011110$ | $101010$ | $101101$ | $011001$ | $110111$ | $000011$ |
| $001000$ | $111100$ | $010010$ | $100110$ | $100001$ | $010101$ | $111011$ | $001111$ |
| $010000$ | $100100$ | $001010$ | $111110$ | $111001$ | $001101$ | $100011$ | $010111$ |
| $100000$ | $010100$ | $111010$ | $001110$ | $001001$ | $111101$ | $010011$ | $100111$ |
| $010001$ | $100101$ | $001011$ | $111111$ | $111000$ | $001100$ | $100010$ | $010110$ |

由 $\mathbf{G} = [\mathbf{P} \mid \mathbf{I}_3]$ 可得该 $(6,3)$ 码的校验矩阵为

$$
\mathbf{H} = \begin{bmatrix} 1 & 0 & 0 & 1 & 0 & 1 \\ 0 & 1 & 0 & 1 & 1 & 0 \\ 0 & 0 & 1 & 0 & 1 & 1 \end{bmatrix}.
$$

对标准阵列中的每个陪集首计算 $\mathbf{S}_j = \mathbf{e}_j \mathbf{H}^T$，即可大幅压缩存储空间，仅保留 $2^{n-k} = 8$ 行的**伴随式查找表 Syndrome Lookup Table**：

| 陪集首（错误图样）$\mathbf{e}_j$ | 伴随式 $\mathbf{S}_j$ |
| :---: | :---: |
| $000000$ | $000$ |
| $000001$ | $101$ |
| $000010$ | $011$ |
| $000100$ | $110$ |
| $001000$ | $001$ |
| $010000$ | $010$ |
| $100000$ | $100$ |
| $010001$ | $111$ |

---

### 4-5-4 伴随式查表纠错与综合实例 Syndrome Table Decoding and Worked Examples

利用伴随式查找表执行纠错译码的标准步骤如下：

1. 对接收向量 $\mathbf{r}$ 计算伴随式 $\mathbf{S} = \mathbf{r}\mathbf{H}^T$；
2. 在查找表中检索与 $\mathbf{S}$ 匹配的陪集首（估计错误图样）$\hat{\mathbf{e}}$；
3. 将估计错误图样与接收向量逐位模 $2$ 相加，输出纠正后的估计码字：

$$
\hat{\mathbf{U}} = \mathbf{r} + \hat{\mathbf{e}} = (\mathbf{U} + \mathbf{e}) + \hat{\mathbf{e}}.
$$

当 $\hat{\mathbf{e}} = \mathbf{e}$ 时，因模 $2$ 运算满足 $\mathbf{e} + \mathbf{e} = \mathbf{0}$，必有 $\hat{\mathbf{U}} = \mathbf{U}$，原始发送码字被准确恢复。

:::: stem L4-5-E6
使用上述 $(6,3)$ 线性分组码发送码字 $\mathbf{U} = 101110$，接收向量为 $\mathbf{r} = 001110$。计算伴随式 $\mathbf{S} = \mathbf{r}\mathbf{H}^T$，验证 $\mathbf{S} = \mathbf{e}\mathbf{H}^T$，并利用伴随式查找表纠正错误。
::::

:::: solution
$\mathbf{r} = [0\ 0\ 1\ 1\ 1\ 0]$ 在第 $3$、$4$、$5$ 位为 `1`，其伴随式等于 $\mathbf{H}$ 第 $3$、$4$、$5$ 列模 $2$ 相加（写成行向量）：

$$
\mathbf{S} = [0\ 0\ 1] \oplus [1\ 1\ 0] \oplus [0\ 1\ 1] = [1\ 0\ 0].
$$

实际错误图样为 $\mathbf{e} = \mathbf{U} + \mathbf{r} = 100000$，仅第 $1$ 位为 `1`，故 $\mathbf{e}\mathbf{H}^T$ 等于 $\mathbf{H}$ 的第 $1$ 列转置 $[1\ 0\ 0]$，验证 $\mathbf{S} = \mathbf{e}\mathbf{H}^T$ 成立。

查询伴随式查找表，$\mathbf{S} = 100$ 对应错误图样 $\hat{\mathbf{e}} = 100000$，纠正后的码字为

$$
\hat{\mathbf{U}} = \mathbf{r} + \hat{\mathbf{e}} = 001110 \oplus 100000 = 101110,
$$

与原发送码字一致。
::::

:::: stem L4-5-E7
已知 $(6,3)$ 码的生成矩阵为

$$
\mathbf{G} = \begin{bmatrix} 1 & 1 & 0 & 1 & 0 & 0 \\ 0 & 1 & 1 & 0 & 1 & 0 \\ 1 & 0 & 1 & 0 & 0 & 1 \end{bmatrix}.
$$

1. 求信息向量 $\mathbf{m} = [1\ 1\ 0]$ 对应的码字；
2. 写出该码的校验矩阵 $\mathbf{H}$；
3. 判断接收向量 $\mathbf{r} = [1\ 1\ 0\ 1\ 1\ 0]$ 是否为合法码字，若非合法码字则予以纠正。
::::

:::: solution
1. 计算 $\mathbf{U} = \mathbf{m}\mathbf{G}$，取 $\mathbf{G}$ 的第 $1$、$2$ 行模 $2$ 相加：

$$
\mathbf{U} = 110100 \oplus 011010 = 101110.
$$

2. $\mathbf{G}$ 已为系统形式 $[\mathbf{P} \mid \mathbf{I}_3]$，提取前三列构成 $\mathbf{P}$，代入 $\mathbf{H} = [\mathbf{I}_3 \mid \mathbf{P}^T]$ 得

$$
\mathbf{H} = \begin{bmatrix} 1 & 0 & 0 & 1 & 0 & 1 \\ 0 & 1 & 0 & 1 & 1 & 0 \\ 0 & 0 & 1 & 0 & 1 & 1 \end{bmatrix}.
$$

3. $\mathbf{r} = [1\ 1\ 0\ 1\ 1\ 0]$ 在第 $1$、$2$、$4$、$5$ 位为 `1`，求对应列之和得伴随式：

$$
\mathbf{S} = [1\ 0\ 0] \oplus [0\ 1\ 0] \oplus [1\ 1\ 0] \oplus [0\ 1\ 1] = [0\ 1\ 1].
$$

因 $\mathbf{S} = 011 \neq 000$，故 $\mathbf{r}$ 不是合法码字。查询 $(6,3)$ 伴随式查找表得 $\hat{\mathbf{e}} = 000010$，纠正后的码字为

$$
\hat{\mathbf{U}} = 110110 \oplus 000010 = 110100.
$$
::::

:::: stem L4-5-E8
某 $(7,4)$ 码的校验矩阵为

$$
\mathbf{H} = \begin{bmatrix} 1 & 0 & 0 & 1 & 0 & 1 & 1 \\ 0 & 1 & 0 & 1 & 1 & 1 & 0 \\ 0 & 0 & 1 & 0 & 1 & 1 & 1 \end{bmatrix}.
$$

现收到向量 $\mathbf{r} = [1\ 0\ 1\ 1\ 0\ 1\ 1]$。已知查找表中伴随式 $001$ 对应错误图样 $0010000$，求原发送码字。
::::

:::: solution
$\mathbf{r}$ 在第 $1$、$3$、$4$、$6$、$7$ 位为 `1`，累加 $\mathbf{H}$ 对应各列（写成行向量）：

$$
\mathbf{S} = [1\ 0\ 0] \oplus [0\ 0\ 1] \oplus [1\ 1\ 0] \oplus [1\ 1\ 1] \oplus [1\ 0\ 1] = [0\ 0\ 1].
$$

伴随式 $\mathbf{S} = 001$ 恰好与 $\mathbf{H}$ 第 $3$ 列一致，查表得错误图样 $\hat{\mathbf{e}} = 0010000$，故纠正后的发送码字为

$$
\hat{\mathbf{U}} = \mathbf{r} + \hat{\mathbf{e}} = [1\ 0\ 1\ 1\ 0\ 1\ 1] \oplus [0\ 0\ 1\ 0\ 0\ 0\ 0] = [1\ 0\ 0\ 1\ 0\ 1\ 1].
$$

校核 $\hat{\mathbf{U}}\mathbf{H}^T = [1\ 0\ 0] \oplus [1\ 1\ 0] \oplus [1\ 1\ 1] \oplus [1\ 0\ 1] = [0\ 0\ 0]$，确认为合法码字。
::::

## 4-6 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 差错控制三机制 | FEC（前向纠错）、ARQ（检错重传）、HARQ（纠错与重传合并） | 停等 ARQ 效率 $\eta \approx \dfrac{T_p}{T_p + T_{\mathrm{RTT}}}$ |
| 码率与冗余度 | $R_c = \dfrac{k}{n}$，$\text{Redundancy} = \dfrac{n - k}{k}$ | 带宽扩展倍数 $n/k$，码比特能量 $E_c = R_c E_b$ |
| 奇偶校验漏检概率 | $P_m = \sum_{j=1}^{\lfloor n/2 \rfloor} \binom{n}{2j} p^{2j}(1-p)^{n-2j}$ | 仅能检奇数位错，不能纠错 |
| 最小距离与纠检错能力 | $e = d_{\min} - 1$，$t = \left\lfloor \dfrac{d_{\min} - 1}{2} \right\rfloor$ | 线性码中 $d_{\min} = \min_{\mathbf{U} \neq \mathbf{0}} w(\mathbf{U})$ |
| 系统码生成与校验矩阵 | $\mathbf{G} = [\mathbf{P} \mid \mathbf{I}_k]$，$\mathbf{H} = [\mathbf{I}_{n-k} \mid \mathbf{P}^T]$ | 满足 $\mathbf{G}\mathbf{H}^T = \mathbf{0}$ 且 $\mathbf{U}\mathbf{H}^T = \mathbf{0}$ |
| 伴随式与纠错译码 | $\mathbf{S} = \mathbf{r}\mathbf{H}^T = \mathbf{e}\mathbf{H}^T$，$\hat{\mathbf{U}} = \mathbf{r} + \hat{\mathbf{e}}$ | $\mathbf{S}$ 仅由错误图样决定，与发送码字无关 |
