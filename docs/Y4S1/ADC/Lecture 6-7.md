---
lastUpdated: 2026-11-04T19:42:07+08:00
---

# 6-7 Duplexing, Multiplexing and Multiple Access

<LyricCover
  image="Lecture 6-7.attachments/1793870633192.jpg"
  title="her"
  artist="JVKE"
  lang="en"
  qq-url="https://y.qq.com/n/ryqq/songDetail/000UQnC13f57CU"
  netease-url="https://music.163.com/song?id=2621307695"
>
  <LyricLine
    original="You say that we're already done"
    translation="你说我们已经分道扬镳"
  />
  <LyricLine
    original="But what does that even mean"
    translation="但这究竟是什么意思"
  />
</LyricCover>

## 章节目录

- [6-1 双工技术 Duplexing](#_6-1-双工技术-duplexing)
  - [6-1-1 通信连接方式与双工引入 Connectivity Modes and Duplexing](#_6-1-1-通信连接方式与双工引入-connectivity-modes-and-duplexing)
  - [6-1-2 频分双工 FDD Frequency Division Duplexing](#_6-1-2-频分双工-fdd-frequency-division-duplexing)
  - [6-1-3 时分双工 TDD 与权衡 Time Division Duplexing and Trade-offs](#_6-1-3-时分双工-tdd-与权衡-time-division-duplexing-and-trade-offs)
- [6-2 复用技术 Multiplexing](#_6-2-复用技术-multiplexing)
  - [6-2-1 复用的动机与分类 Motivation and Types of Multiplexing](#_6-2-1-复用的动机与分类-motivation-and-types-of-multiplexing)
- [6-3 多址接入 Multiple Access](#_6-3-多址接入-multiple-access)
  - [6-3-1 多址模型与主要体制 Multiple Access Model and Schemes](#_6-3-1-多址模型与主要体制-multiple-access-model-and-schemes)
  - [6-3-2 频分多址 FDMA Frequency Division Multiple Access](#_6-3-2-频分多址-fdma-frequency-division-multiple-access)
  - [6-3-3 时分多址 TDMA Time Division Multiple Access](#_6-3-3-时分多址-tdma-time-division-multiple-access)
- [6-4 FDMA 与 TDMA 容量计算 Capacity Calculations](#_6-4-fdma-与-tdma-容量计算-capacity-calculations)
  - [6-4-1 信道数与时隙数计算 Number of Channels and Time Slots](#_6-4-1-信道数与时隙数计算-number-of-channels-and-time-slots)
  - [6-4-2 TDMA 帧效率 TDMA Frame Efficiency](#_6-4-2-tdma-帧效率-tdma-frame-efficiency)
- [6-5 码分多址 CDMA Code Division Multiple Access](#_6-5-码分多址-cdma-code-division-multiple-access)
  - [6-5-1 正交码与码片扩频 Orthogonal Codes and Chip Spreading](#_6-5-1-正交码与码片扩频-orthogonal-codes-and-chip-spreading)
  - [6-5-2 干扰图样与相关解码 Interference Pattern and Correlation Decoding](#_6-5-2-干扰图样与相关解码-interference-pattern-and-correlation-decoding)
  - [6-5-3 远近效应与功率控制 Near-Far Problem and Power Control](#_6-5-3-远近效应与功率控制-near-far-problem-and-power-control)
- [6-6 双工与多址的组合 Combinations of Duplexing and Multiple Access](#_6-6-双工与多址的组合-combinations-of-duplexing-and-multiple-access)
  - [6-6-1 资源划分组合与系统容量计算 Resource Partitioning and Capacity Example](#_6-6-1-资源划分组合与系统容量计算-resource-partitioning-and-capacity-example)
- [6-7 本章小结 Summary](#_6-7-本章小结-summary)

## 6-1 双工技术 Duplexing

### 6-1-1 通信连接方式与双工引入 Connectivity Modes and Duplexing

实际语音通话与数据交互通常要求链路两端均能发送与接收信息。若两个方向共用同一未隔离通道，强发射信号会直接淹没微弱的本地接收信号，因此必须为“去向”与“来向”建立相互隔离的独立通路。

:::: definition 双工 Duplexing
**双工 Duplexing** 是在同一通信链路中实现两个端节点双向收发的技术，两端可同时收发或轮流交替收发。
::::

按双向传输的连接能力划分，通信系统可分为三类：

| 连接方式 | 收发机制 | 典型示例 |
| --- | --- | --- |
| **单工 Simplex** | 角色固定，一端始终发送、另一端始终接收 | 无线电广播 |
| **半双工 Half-Duplex** | 双方均可收发，但同一时刻只能单方向传输 | 对讲机 |
| **全双工 Full Duplex** | 双方可同时发送并接收 | 移动电话 |

为分离双向信号、支持全双工或准全双工通信，工程上分别在频域和时域采用 **FDD** 与 **TDD** 两种隔离手段。

---

### 6-1-2 频分双工 FDD Frequency Division Duplexing

:::: definition 频分双工 Frequency Division Duplexing
**频分双工 Frequency Division Duplexing, FDD** 为每个通信连接分配前向（下行，基站至终端）与反向（上行，终端至基站）一对独立频段，在频域上完全分离双向传输。
::::

为防止本端大功率发射信号泄漏至接收频段造成自干扰，上下行频段之间必须留出足够的频率间距，称为**保护带 Guard Band**（或**双工间隔 Frequency Separation / Split**），且该间隔在整个系统中保持恒定。

收发共用一副天线时，必须配备**双工器 Duplexer** 实现发射与接收通道的频域隔离；双工器会引入插入损耗并显著提高硬件成本。

---

### 6-1-3 时分双工 TDD 与权衡 Time Division Duplexing and Trade-offs

成对频谱资源稀缺且双工器成本高昂，若允许上下行在同一频率上分时轮流传输，即可省去成对频段与双工器。

:::: definition 时分双工 Time Division Duplexing
**时分双工 Time Division Duplexing, TDD** 让前向（下行）与反向（上行）链路共享同一载频，但占用互不重叠的独立时隙，在时域上分离双向传输。
::::

上下行时隙切换之间须设置**保护时间 Guard Time**，防止因传播时延导致两方向信号在空中重叠。TDD 无需双工器，仅用一个高速射频开关即可完成收发切换；由于任一时刻仅有一个方向处于发射状态，TDD 引入了切换时延，严格意义上并非物理同时全双工。

![alt text](<Lecture 6-7.attachments/l67-duplexing.png>)

上图展示 FDD 的频域分离，下图展示 TDD 的时域分离。二者的核心工程权衡如下：

| 比较维度 | FDD | TDD |
| --- | --- | --- |
| 频谱需求 | 每信道需成对频段 | 仅需单个非成对频段 |
| 收发机复杂度 | 须同时工作于两个频段 | 单频工作，结构更简单 |
| 射频隔离器件 | 需双工器，成本较高 | 无需双工器，仅需射频开关 |
| 传输时延 | 双向信道持续开放，无切换时延 | 存在收发切换时延 |
| 全双工属性 | 真正的同时全双工 | 宏观双向、微观分时轮流收发 |

## 6-2 复用技术 Multiplexing

### 6-2-1 复用的动机与分类 Motivation and Types of Multiplexing

单条物理链路（如光纤或同轴干线）的可用容量往往远大于单个信源的速率需求。若为每路信号单独铺设物理链路，会造成严重的资源浪费与高昂的基础设施成本，因此需要通过复用技术把多路独立信号汇聚到同一条共享介质上传输。

:::: definition 复用 Multiplexing
**复用 Multiplexing** 将多路独立信号或数据流经发送端**复用器 Multiplexer, MUX** 合并后通过同一共享信道传输，再由接收端**解复用器 Demultiplexer, DEMUX** 还原为各自独立信号的技术。
::::

复用可以提高信道容量利用率，允许多个信号共享单条物理链路、缩减基础设施部署开销，并支持语音、视频与数据等多业务并行传输。两种基本复用方式如下：

- **频分复用 Frequency Division Multiplexing, FDM**：将可用总带宽划分为若干互不重叠的子频段，每路输入信号分配一个子频段并同时发送；相邻子频段间可插入保护带以抑制邻道干扰；
- **时分复用 Time Division Multiplexing, TDM**：将传输时间划分为周期性重复的帧，每帧细分为若干时隙，每路输入分配一个或多个时隙；任一时隙内仅允许一路信号独占信道，各帧按固定格式循环传输。

## 6-3 多址接入 Multiple Access

### 6-3-1 多址模型与主要体制 Multiple Access Model and Schemes

无线电频谱是有限的公共资源，蜂窝基站或卫星必须同时服务成百上千个地理位置分散的独立用户。为在不恶化单用户通信质量的前提下提升系统总容量，必须引入多址接入机制协调多用户共享无线资源。

:::: definition 多址接入 Multiple Access
**多址接入 Multiple Access** 是使多个独立用户能够同时共享有限无线电频谱资源、以提高系统总容量且不降低通信质量的资源划分与接入技术。
::::

在通用 $K$ 用户多址模型中，$K$ 个用户的信号与背景噪声叠加后到达接收端；第 $k$ 个用户的接收机须在其余 $K - 1$ 个用户的多址干扰及噪声中准确提取出目标用户信号。

> [!NOTE]
> **双工（Duplexing）**用于分离同一链路中的上下行双向信号，**复用（Multiplexing）**将本地多路数据流汇聚到一条共享物理通道，**多址接入（Multiple Access）**则协调空间分布的多个独立用户共同分享同一无线通信资源。

按划分物理资源的维度，多址接入技术分为四类：

| 多址方式 | 资源划分维度 | 基本分离机理 | 典型演进应用 |
| --- | --- | --- | --- |
| **频分多址 FDMA** | 频率 | 每用户独占一个窄带子信道 | 1G；4G 演进为正交频分多址 OFDMA |
| **时分多址 TDMA** | 时间 | 用户共享全带宽，在各自时隙突发发送 | 2G（GSM），3G 混合体制 |
| **码分多址 CDMA** | 码序列 | 用户共享同频同时，利用正交扩频码区分 | 3G（UMTS / cdma2000） |
| **空分多址 SDMA** | 空间 | 利用定向波束或空间信道差异区分用户 | 多天线 MIMO / 5G 波束赋形 |

---

### 6-3-2 频分多址 FDMA Frequency Division Multiple Access

FDMA 将可用总带宽细分为多个窄带频率信道，每个信道分配给一个用户独占。其传输是连续且并行的，系统复杂度低于 TDMA，且同步与成帧所需的控制比特开销较小。

FDMA 的主要局限在于：

- 用户处于静默或空闲期时，所占频带无法被他人使用，造成频谱浪费；
- 基站与用户终端均需配备双工器，设备成本高；
- 必须使用陡峭的射频滤波器抑制**邻道干扰 Adjacent Channel Interference**。

---

### 6-3-3 时分多址 TDMA Time Division Multiple Access

TDMA 让所有用户共享整个可用带宽，但将时间轴划分为周期帧与时隙，每个时隙分配给一个用户。传输以**突发 Burst** 形式非连续进行。

与 FDMA 相比，TDMA 具有总带宽利用率高、可按业务需求动态分配多个时隙、终端仅在所属时隙激活从而功耗较低，以及收发错开时间而无需双工器等优势。相应代价是全网需要高精度的定时同步，且帧内须预留保护间隔与训练序列等开销比特。

## 6-4 FDMA 与 TDMA 容量计算 Capacity Calculations

### 6-4-1 信道数与时隙数计算 Number of Channels and Time Slots

设 FDMA 系统总带宽为 $B_t$、单个业务信道带宽为 $B_{\mathrm{ch}}$、保护带宽度为 $B_g$。可用信道数 $N$ 取决于保护带的放置方式：

1. **保护带仅位于总频段两端**：总计消耗 $2 B_g$ 带宽，即 $N B_{\mathrm{ch}} + 2 B_g = B_t$，解得

$$
\boxed{
N = \frac{B_t - 2 B_g}{B_{\mathrm{ch}}}.
}
$$

2. **保护带插在每对相邻信道之间**：$N$ 个信道之间共有 $N - 1$ 段保护带，满足 $N B_{\mathrm{ch}} + (N - 1) B_g = B_t$，整理得

$$
\boxed{
N = \frac{B_t + B_g}{B_{\mathrm{ch}} + B_g}.
}
$$

:::: tip
计算结果若非整数，实际可容纳的最大完整信道数应向下取整。
::::

:::: stem L6-E1
某 FDMA 系统总带宽 $B_t = 12\,\mathrm{MHz}$，保护带 $B_g = 15\,\mathrm{kHz}$，单信道带宽 $B_{\mathrm{ch}} = 30\,\mathrm{kHz}$。分别求下列两种情况下的信道数：

1. 保护带仅放在总频段两端；
2. 保护带位于每两个相邻信道之间。
::::

:::: solution
1. 保护带仅位于两端：

$$
N = \frac{12 \times 10^6 - 2 \times 15 \times 10^3}{30 \times 10^3} = \frac{11970}{30} = 399.
$$

2. 保护带位于相邻信道之间：

$$
N = \frac{12 \times 10^6 + 15 \times 10^3}{30 \times 10^3 + 15 \times 10^3} = \frac{12015}{45} = 267.
$$

两种保护带配置相差 $132$ 个信道，可见保护带部署方式对系统容量影响显著。
::::

:::: stem L6-E2
某 FDMA 系统总带宽为 $20\,\mathrm{MHz}$，等分为 $5$ 个信道以支持 $5$ 个用户。相邻信道之间插入保护带，每段保护带宽度为单信道带宽的 $10\%$。求每个用户可用的信道带宽。
::::

:::: solution
$5$ 个信道之间共有 $4$ 段保护带，每段宽度为 $0.1 B_{\mathrm{ch}}$，总带宽满足

$$
5 B_{\mathrm{ch}} + 4 \times 0.1 B_{\mathrm{ch}} = 5.4 B_{\mathrm{ch}} = 20\,\mathrm{MHz}.
$$

解得单用户可用带宽及保护带宽度分别为

$$
B_{\mathrm{ch}} = \frac{20}{5.4} \approx 3.70\,\mathrm{MHz},
\qquad
B_g = 0.1 B_{\mathrm{ch}} \approx 0.37\,\mathrm{MHz}.
$$
::::

对于 TDMA 系统，设帧时长为 $T_F$、单时隙时长为 $T_s$、相邻时隙间保护间隔为 $T_g$。与 FDMA 的频域划分完全对偶，无保护间隔时每帧时隙数为

$$
N_s = \frac{T_F}{T_s};
$$

相邻时隙间存在保护间隔 $T_g$ 时（$N$ 个时隙含 $N - 1$ 段间隔），时隙数为

$$
N = \frac{T_F + T_g}{T_s + T_g}.
$$

例如 GSM 帧长 $T_F = 4.615\,\mathrm{ms}$、时隙长 $T_s = 0.577\,\mathrm{ms}$，一帧恰容纳 $4.615 / 0.577 \approx 8$ 个时隙。

---

### 6-4-2 TDMA 帧效率 TDMA Frame Efficiency

由于 TDMA 突发传输必须插入尾比特、保护比特与信道估计训练序列等控制开销，并非整帧比特都承载有效用户数据。

:::: definition 帧效率 Frame Efficiency
**帧效率 Frame Efficiency** $\eta_{\mathrm{fr}}$ 定义为 TDMA 帧中有效业务数据比特占整帧总比特数的百分比：

$$
\eta_{\mathrm{fr}} = \left(1 - \frac{b_o}{b_t}\right) \times 100\%.
$$
::::

其中：

- $b_t$：每帧总比特数；
- $b_o$：每帧开销比特数（含尾比特、保护比特、训练序列等）。

:::: stem L6-E3
某 GSM 时隙包含 $6$ 个尾比特、$8.25$ 个保护比特、$26$ 个训练序列比特，以及两段各 $58$ 比特的业务数据突发。已知 GSM 每帧含 $8$ 个时隙，求该系统的帧效率。
::::

:::: solution
先计算单个时隙的总比特数：

$$
6 + 8.25 + 26 + 2 \times 58 = 156.25\,\mathrm{bit}.
$$

一帧共 $8$ 个时隙，每帧总比特数与总开销比特数分别为

$$
b_t = 8 \times 156.25 = 1250\,\mathrm{bit},
\qquad
b_o = 8 \times (6 + 8.25 + 26) = 322\,\mathrm{bit}.
$$

代入帧效率公式得

$$
\eta_{\mathrm{fr}} = \left(1 - \frac{322}{1250}\right) \times 100\% = \frac{928}{1250} \times 100\% = 74.24\%.
$$
::::

## 6-5 码分多址 CDMA Code Division Multiple Access

### 6-5-1 正交码与码片扩频 Orthogonal Codes and Chip Spreading

FDMA 与 TDMA 分别在频率和时间上将资源切块，彼此互不重叠。CDMA 则打破了时频独占限制，允许所有用户在同一时刻共享全部频谱带宽，转而依靠数学上相互正交的码序列在接收端分离各路信号。

:::: definition 码分多址 Code Division Multiple Access
**码分多址 Code Division Multiple Access, CDMA** 为每个用户分配独特的扩频码序列，使所有用户在相同频段与相同时间并发传输，接收端利用码序列的正交性提取目标用户数据。
::::

同步 CDMA 利用向量内积的正交性质。两个等长实向量 $\mathbf{u}, \mathbf{v}$ 的**内积 Dot Product** 定义为对应分量乘积之和：

$$
\mathbf{u} \cdot \mathbf{v} = \sum_{i} u_i v_i.
$$

若 $\mathbf{u} \cdot \mathbf{v} = 0$，则称两向量**正交 Orthogonal**。正交码序列之间的互相关为零，因而不同用户信号在理想同步条件下互不干扰。

在 CDMA 编码中，每个数据比特的持续时间被细分为 $k$ 个更短的时间片，称为**码片 Chip**（典型值 $k = 64$ 或 $128$）。每个用户获配一条唯一的 $k$ 维双极性码片序列 $\mathbf{v} \in \{+1, -1\}^k$：

- 发送比特 `1` 时，发出原码片序列 $+\mathbf{v}$；
- 发送比特 `0` 时，发出反码片序列 $-\mathbf{v}$；
- 未发送数据时，输出全零。

例如，$k = 6$ 时若用户 A 的码片序列为 $\mathbf{v}_A = (1, -1, -1, 1, -1, 1)$，则发送 `1` 时输出 $(1, -1, -1, 1, -1, 1)$，发送 `0` 时输出 $(-1, 1, 1, -1, 1, -1)$。

---

### 6-5-2 干扰图样与相关解码 Interference Pattern and Correlation Decoding

多个用户同时发射时，各路码片信号在空中线性叠加（同相加强、反相相消），合成的原始接收波形称为**干扰图样 Interference Pattern**。

设 $K$ 个同步用户当前发送的符号系数为 $d_j \in \{+1, -1, 0\}$（分别对应发送 `1`、`0` 或静默），其正交码序列为 $\mathbf{v}_j$，则接收端在单个比特周期内收到的干扰图样为

$$
\mathbf{r} = \sum_{j = 1}^{K} d_j \mathbf{v}_j.
$$

接收机为恢复第 $m$ 个用户的数据，将 $\mathbf{r}$ 与已知码序列 $\mathbf{v}_m$ 作内积（相关运算）。由正交性 $\mathbf{v}_j \cdot \mathbf{v}_m = 0$（$j \neq m$）及 $\mathbf{v}_m \cdot \mathbf{v}_m = k$ 可得

$$
\boxed{
\mathbf{r} \cdot \mathbf{v}_m = \sum_{j = 1}^{K} d_j (\mathbf{v}_j \cdot \mathbf{v}_m) = d_m (\mathbf{v}_m \cdot \mathbf{v}_m) = k d_m.
}
$$

其他所有用户的贡献被精确抵消。判决规则随之确定：

- 内积 $> 0$：判为发送比特 `1`；
- 内积 $< 0$：判为发送比特 `0`；
- 内积 $= 0$：说明该用户未发送数据。

:::: stem L6-E4
同步 CDMA 系统中，用户 0 的码为 $(1, -1)$、数据为 $(1, 0, 1, 1)$；用户 1 的码为 $(1, 1)$、数据为 $(0, 0, 1, 1)$。求两路信号并发形成的干扰图样，并演示接收端如何独立恢复两路数据。
::::

:::: solution
比特 `1` 映射为 $+\mathbf{v}$，比特 `0` 映射为 $-\mathbf{v}$，两路用户的码片序列分别为

$$
\begin{aligned}
\text{用户 0：}&\quad (1, -1,\ -1, 1,\ 1, -1,\ 1, -1),\\
\text{用户 1：}&\quad (-1, -1,\ -1, -1,\ 1, 1,\ 1, 1).
\end{aligned}
$$

两路信号逐码片相加得到干扰图样：

$$
\mathbf{r} = (0, -2,\ -2, 0,\ 2, 0,\ 2, 0).
$$

用用户 0 的码 $(1, -1)$ 按每两位一段与 $\mathbf{r}$ 作内积：

$$
\begin{aligned}
(0, -2) \cdot (1, -1) &= +2, & (-2, 0) \cdot (1, -1) &= -2,\\
(2, 0) \cdot (1, -1) &= +2, & (2, 0) \cdot (1, -1) &= +2.
\end{aligned}
$$

相关结果 $(2, -2, 2, 2)$ 按正负号判决为 $(1, 0, 1, 1)$，准确还原用户 0 的数据。

同理，用用户 1 的码 $(1, 1)$ 逐段作内积：

$$
\begin{aligned}
(0, -2) \cdot (1, 1) &= -2, & (-2, 0) \cdot (1, 1) &= -2,\\
(2, 0) \cdot (1, 1) &= +2, & (2, 0) \cdot (1, 1) &= +2.
\end{aligned}
$$

相关结果 $(-2, -2, 2, 2)$ 按符号判决为 $(0, 0, 1, 1)$，准确还原用户 1 的数据。
::::

:::: stem L6-E5
某用户分配的 CDMA 码为 $(1, -1)$，待发数据为 $(0, 0, 1, 1)$。

1. 求该用户发出的 CDMA 码片信号；
2. 设另一用户 B 的码为 $(1, 1)$，接收端收到信号 $(1, -1, -1, 1, -1, 1, 1, -1)$，判断用户 B 是否发送了数据。
::::

:::: solution
1. 比特 `0` 发送 $-(1, -1) = (-1, 1)$，比特 `1` 发送 $+(1, -1) = (1, -1)$，故发送信号为

$$
(-1, 1,\ -1, 1,\ 1, -1,\ 1, -1).
$$

2. 用用户 B 的码 $(1, 1)$ 对接收信号按每 $2$ 码片分段作内积：

$$
\begin{aligned}
(1, -1) \cdot (1, 1) &= 0, & (-1, 1) \cdot (1, 1) &= 0,\\
(-1, 1) \cdot (1, 1) &= 0, & (1, -1) \cdot (1, 1) &= 0.
\end{aligned}
$$

全部四个比特周期的内积结果均为 $0$，说明用户 B 未发送任何数据。
::::

---

### 6-5-3 远近效应与功率控制 Near-Far Problem and Power Control

CDMA 中所有用户共享同一载频。在理想同步与完全正交假设下用户间零干扰；但在实际移动信道中，传播时延差异与多径效应使不同用户的扩频码呈现非零残余互相关，因而必须控制各用户到达基站的接收功率比例。

![alt text](<Lecture 6-7.attachments/l67-near-far.png>)

如上图所示，若用户 A 远离基站（路径损耗 $PL_A$ 极大），用户 B 紧邻基站（路径损耗 $PL_B$ 极小），两者以相同发射功率 $P$ 发送时，到达基站处的强干扰信号 B 会远强于微弱的目标信号 A，淹没目标用户的相关解扩输出。

:::: definition 远近效应 Near-Far Problem
**远近效应 Near-Far Problem** 指在共享同频的 CDMA 上行链路中，近距离强发射用户信号在基站接收端压制甚至淹没远距离弱用户信号的现象。
::::

此外，无线信道的快衰落也会引起到达基站的接收电平剧烈起伏。为抑制远近效应与多址干扰，CDMA 系统必须引入**功率控制 Power Control** 机制，由基站实时监测各终端的到达功率，动态调低近端终端发射功率并调高远端终端发射功率，使所有用户到达基站处的接收电平尽量保持一致。

## 6-6 双工与多址的组合 Combinations of Duplexing and Multiple Access

### 6-6-1 资源划分组合与系统容量计算 Resource Partitioning and Capacity Example

双工方式（分离上下行方向）与多址方式（分离多个用户）相互正交，任意组合可形成六种完整的无线资源划分架构：

| 体制组合 | 上下行分离方式 | 多用户分离方式 | 典型系统 |
| --- | --- | --- | --- |
| FDMA / FDD | 频分（成对频段） | 频分（子信道） | 1G 模拟蜂窝 |
| FDMA / TDD | 时分（单频切换） | 频分（子信道） | 适合非对称窄带链路 |
| TDMA / FDD | 频分（成对频段） | 时分（帧内时隙） | 2G（GSM） |
| TDMA / TDD | 时分（单频交替） | 时分（帧内时隙） | 无绳电话（DECT）等 |
| CDMA / FDD | 频分（成对频段） | 码分（扩频码） | 3G（WCDMA / cdma2000） |
| CDMA / TDD | 时分（单频交替） | 码分（扩频码） | 3G TDD 分支（TD-SCDMA） |

:::: stem L6-E6
某采用 TDMA 与 FDD 组合的无线系统总可用带宽为 $30\,\mathrm{MHz}$，由前向（下行）与反向（上行）方向平分。每个无线信道带宽为 $200\,\mathrm{kHz}$，每信道可同时支持 $8$ 个时隙用户。假设信道之间不设保护带，求下行方向最多可同时支持的用户数。
::::

:::: solution
按 FDD 平分总带宽，下行可用带宽为

$$
B_{\mathrm{DL}} = \frac{30\,\mathrm{MHz}}{2} = 15\,\mathrm{MHz}.
$$

下行可划分的无线信道数为

$$
N = \frac{B_{\mathrm{DL}}}{B_{\mathrm{ch}}} = \frac{15 \times 10^6}{200 \times 10^3} = 75.
$$

每个信道通过 TDMA 支持 $8$ 个并发用户，故下行最大并发用户数为

$$
N_{\mathrm{users}} = 75 \times 8 = 600.
$$
::::

## 6-7 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 核心概念区分 | 双工分上下行；复用合多流共链路；多址分多用户共频谱 | 三者按层次独立组合 |
| FDD vs TDD | FDD 成对频段、需双工器、无切换时延；TDD 单频、开关切换、有切换时延 | 保护带（FDD）对应保护时间（TDD） |
| FDMA 信道数 | 两端保护带：$N = \dfrac{B_t - 2B_g}{B_{\mathrm{ch}}}$；相邻保护带：$N = \dfrac{B_t + B_g}{B_{\mathrm{ch}} + B_g}$ | TDMA 时隙数公式形式完全对偶 |
| TDMA 帧效率 | $\eta_{\mathrm{fr}} = \left(1 - \dfrac{b_o}{b_t}\right)\times 100\%$ | GSM 典型值为 $74.24\%$ |
| CDMA 相关解扩 | $\mathbf{r}\cdot\mathbf{v}_m = k d_m$（正判 `1`，负判 `0`，零判未发） | 依赖码向量正交性 $\mathbf{v}_j \cdot \mathbf{v}_m = 0$ |
| 远近效应抑制 | 必须实施动态功率控制，拉平各用户到达基站的接收功率 | CDMA 同频共享的关键约束 |
