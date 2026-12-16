---
title: '5 I Cellular Design and Multiple Access'
description: '5-1 蜂窝概念与频率复用 Cellular Concept and Frequency Reuse / 5-1-1 蜂窝架构、六边形拓扑与基站布设 Cellular Architecture and Hexagonal Topology / 早期大区制移动无线系统（如纽约贝尔系…'
section: 'year4'
category: '移动通信 MC'
order: 9
courseId: 'mc'
updatedAt: '2026-12-14T17:35:00+08:00'
math: true
cover: './attachments/lecture-5-i/hexagonal-reuse-ij.png'
coverAlt: '5 I Cellular Design and Multiple Access'
---
## 章节目录

- [5-1 蜂窝概念与频率复用 Cellular Concept and Frequency Reuse](#5-1-蜂窝概念与频率复用-cellular-concept-and-frequency-reuse)
  - [5-1-1 蜂窝架构、六边形拓扑与基站布设 Cellular Architecture and Hexagonal Topology](#5-1-1-蜂窝架构六边形拓扑与基站布设-cellular-architecture-and-hexagonal-topology)
  - [5-1-2 区群、频率复用与系统容量 Cell Clusters and System Capacity](#5-1-2-区群频率复用与系统容量-cell-clusters-and-system-capacity)
  - [5-1-3 正六边形区群尺寸与同频小区定位 Hexagonal Cluster Size and Co-Channel Cell Allocation](#5-1-3-正六边形区群尺寸与同频小区定位-hexagonal-cluster-size-and-co-channel-cell-allocation)
- [5-2 同频干扰与区群尺寸设计 Co-Channel Interference and Cluster Size Design](#5-2-同频干扰与区群尺寸设计-co-channel-interference-and-cluster-size-design)
  - [5-2-1 同频复用距离与复用比 Reuse Distance and Co-Channel Reuse Ratio](#5-2-1-同频复用距离与复用比-reuse-distance-and-co-channel-reuse-ratio)
  - [5-2-2 载干比推导与按 C/I 设计区群尺寸 SIR Derivation and Cluster Size Design](#5-2-2-载干比推导与按-ci-设计区群尺寸-sir-derivation-and-cluster-size-design)
- [5-3 双工与多址接入技术 Duplexing and Multiple Access Techniques](#5-3-双工与多址接入技术-duplexing-and-multiple-access-techniques)
  - [5-3-1 FDD 与 TDD 双工机制 FDD and TDD Duplexing](#5-3-1-fdd-与-tdd-双工机制-fdd-and-tdd-duplexing)
  - [5-3-2 FDMA、OFDMA 与 TDMA FDMA, OFDMA and TDMA](#5-3-2-fdmaofdma-与-tdma-fdma-ofdma-and-tdma)
  - [5-3-3 CDMA 与 SDMA 及远近效应 CDMA, SDMA and Near-Far Problem](#5-3-3-cdma-与-sdma-及远近效应-cdma-sdma-and-near-far-problem)
- [5-4 不同多址体制的系统容量 System Capacity of Multiple Access Schemes](#5-4-不同多址体制的系统容量-system-capacity-of-multiple-access-schemes)
  - [5-4-1 FDMA 与 TDMA 硬容量计算 Fixed Capacity of FDMA and TDMA](#5-4-1-fdma-与-tdma-硬容量计算-fixed-capacity-of-fdma-and-tdma)
  - [5-4-2 CDMA 软容量推导与修正因子 Soft Capacity of CDMA](#5-4-2-cdma-软容量推导与修正因子-soft-capacity-of-cdma)
- [5-5 本讲小结 Summary](#5-5-本讲小结-summary)

## 5-1 蜂窝概念与频率复用 Cellular Concept and Frequency Reuse

### 5-1-1 蜂窝架构、六边形拓扑与基站布设 Cellular Architecture and Hexagonal Topology

早期大区制移动无线系统（如纽约贝尔系统）采用单座高塔大功率发射覆盖整个区域，频率无法复用，频谱效率极低（千平方英里仅支持 12 条并发信道）。20 世纪 70 年代 AT&T 贝尔实验室提出**蜂窝概念 Cellular Concept**：以多个低功率小覆盖**小区 Cell** 替代单一高功率发射机，将总可用频谱划分为若干互不相交的信道组分配给相邻小区，并在相距足够远的小区中重复使用同一信道组（**频率复用 Frequency Reuse**），在受控干扰下实现大容量、广覆盖与高频谱利用率。

理论分析普遍采用**正六边形 Hexagonal** 作为理想小区几何模型：在满足无缝无重叠拼接的正多边形中，正六边形最接近全向天线的圆形覆盖足迹，所需基站数量最少且便于解析推导（实际无线覆盖足迹受地形与建筑物影响呈不规则形态）。按基站布设位置与天线类型分为两类：

- **中心激励小区 Center-Excited Cell**：基站位于小区中心（工程允许偏离理想中心至多 $R/4$），采用 $360^\circ$ 全向天线；
- **顶点激励小区 Edge-Excited Cell**：基站设于正六边形的三个顶点（或中心三扇区），采用 $120^\circ$ 定向扇区天线（Sectored Antenna）覆盖对应扇区，广泛用于降低同频干扰。

---

### 5-1-2 区群、频率复用与系统容量 Cell Clusters and System Capacity

:::: definition 区群与频率复用容量 Cell Cluster and System Capacity
设系统总可用双工信道数为 $S$，均匀分配给 $N$ 个相邻且互不相交的小区（每个小区分配 $K$ 条信道），这 $N$ 个使用完整频谱的小区集合称为一个**区群 Cell Cluster**，$N$ 为**区群尺寸 / 复用因子 Cluster Size**：

$$
S = K \cdot N.
$$

若该区群在整个地理覆盖区域内重复复制 $M$ 次，则系统总容量（全网可用双工信道总数）为

$$
C = M \cdot K N = M \cdot S.
$$
::::

在给定覆盖面积与小区半径下，区群尺寸 $N$ 越小，区群复制次数 $M$ 越大，单小区信道数 $K = S/N$ 与系统总容量 $C = MS$ 均成反比增大，频谱效率越高；但同频小区间距同步缩短，导致同频干扰加剧。因此区群尺寸 $N$ 是**系统容量与抗同频干扰质量之间的核心折中参数**。

:::: stem L5-E1
某地理区域由 28 个小区覆盖，系统总频谱划分为 $S = 280$ 条双工信道。分别采用区群尺寸 $N = 7$ 与 $N = 4$ 的频率复用方案，求两种方案下的每小区信道数与全网总容量。
::::

:::: solution
- 当 $N = 7$ 时：区群复制次数 $M = \dfrac{28}{7} = 4$，每小区信道数 $K = \dfrac{280}{7} = 40$，系统总容量 $C = M S = 4 \times 280 = 1120$ 条信道；
- 当 $N = 4$ 时：区群复制次数 $M = \dfrac{28}{4} = 7$，每小区信道数 $K = \dfrac{280}{4} = 70$，系统总容量 $C = M S = 7 \times 280 = 1960$ 条信道。
::::

:::: stem L5-E2
某 FDD 蜂窝系统总带宽为 $33\,\mathrm{MHz}$，每条全双工信道由两条 $25\,\mathrm{kHz}$ 单工信道组成。分别计算区群尺寸 $N = 4, 7, 12$ 时每小区可用双工信道数。
::::

:::: solution
每条全双工信道占用带宽 $B_{\mathrm{duplex}} = 2 \times 25\,\mathrm{kHz} = 50\,\mathrm{kHz}$，系统总双工信道数为

$$
S = \frac{33 \times 10^6}{50 \times 10^3} = 660.
$$

- $N = 4$：$K = 660 / 4 = 165$ 条/小区；
- $N = 7$：$K = 660 / 7 \approx 94.3$（按整数分配，部分小区 94 条、部分小区 95 条）；
- $N = 12$：$K = 660 / 12 = 55$ 条/小区。
::::

---

### 5-1-3 正六边形区群尺寸与同频小区定位 Hexagonal Cluster Size and Co-Channel Cell Allocation

为使全网各正六边形小区无重叠紧密拼接且任意同频小区间距相等并最大化，区群尺寸 $N$ 不能任取，只能满足离散约束：

$$
\boxed{
N = i^2 + i j + j^2,
\qquad
i, j \in \mathbb{Z}_{\ge 0}\;(\text{不同时为零}).
}
$$

常见合法区群尺寸依次为 $N \in \{1, 3, 4, 7, 9, 12, 13, 16, 19, 21, 25, 27, 28, \dots\}$。给定非负整数 $(i, j)$ 后，定位最近一圈（6 个）同频小区的标准几何步骤如下：

1. 沿任意一条正六边形边法向连线移动 $j$ 个小区；
2. 逆时针旋转 $60^\circ$；
3. 再沿新方向移动 $i$ 个小区即抵达最近同频小区中心。

![alt text](<./attachments/lecture-5-i/hexagonal-reuse-ij.png>)

典型区群尺寸 $N = 3\,(i=1,j=1)$、$N = 4\,(i=0,j=2)$ 与 $N = 7\,(i=1,j=2)$ 的标准区群形状如下所示：

![alt text](<./attachments/lecture-5-i/cluster-shapes-3-4-7.png>)

## 5-2 同频干扰与区群尺寸设计 Co-Channel Interference and Cluster Size Design

### 5-2-1 同频复用距离与复用比 Reuse Distance and Co-Channel Reuse Ratio

蜂窝系统中的主要无线干扰分为两类：**同频干扰 Co-Channel Interference, CCI**（来自使用相同频段的远端复用小区）与**邻频干扰 Adjacent Channel Interference, ACI**（来自相邻频段的带外泄漏）。在容量受限的蜂窝网中，干扰功率远大于热噪声，故信干噪比近似退化为**载干比 Carrier-to-Interference Ratio, $C/I$（或 SIR）**：

$$
\mathrm{SINR} = \frac{C}{N_0 + I} \approx \frac{C}{I}.
$$

通常模拟系统要求 $C/I > 18\,\mathrm{dB}$，数字系统要求 $C/I \approx 7\text{--}10\,\mathrm{dB}$。

设正六边形小区外接圆半径为 $R$，内切圆半径为 $H = R\cos{(30^\circ)} = \dfrac{\sqrt{3}}{2}R$，相邻两小区中心间距为 $2H = \sqrt{3}R$。按 $(i, j)$ 定位法走两段向量，长度分别为 $I = 2 i H = \sqrt{3} i R$ 与 $J = \sqrt{3} j R$，两向量夹角为 $120^\circ$。

![alt text](<./attachments/lecture-5-i/reuse-distance-geometry.png>)

由余弦定理导出**同频复用距离 Frequency Reuse Distance** $D$：

$$
D = \sqrt{I^2 + J^2 - 2 I J\cos{(120^\circ)}}
= \sqrt{I^2 + J^2 + I J}
= \sqrt{3 R^2 (i^2 + i j + j^2)}
= \sqrt{3 N}\, R.
$$

:::: definition 同频复用比 Co-Channel Reuse Ratio
**同频复用比 Co-Channel Reuse Ratio** $Q$ 定义为最近同频小区中心间距 $D$ 与小区半径 $R$ 之比：

$$
Q = \frac{D}{R} = \sqrt{3 N}.
$$
::::

$Q$ 越大，同频小区相对隔离度越高，CCI 越小但频率复用效率越低。例如对 $N = 4\,(i=0,j=2)$，正确拼接得到的复用距离为 $D = \sqrt{12}R = 2\sqrt{3}R \approx 3.46 R$（若错误排布可能缩小至 \$3R$，增大干扰）。

---

### 5-2-2 载干比推导与按 C/I 设计区群尺寸 SIR Derivation and Cluster Size Design

目标小区周围的同频干扰小区呈同心环状分布（第一圈 6 个同频小区最近、干扰最强）。工程分析通常只计第一圈 $L$ 个同频基站的干扰，考察移动台处于最恶劣位置——小区边缘（距服务基站距离 $R$，距第 $l$ 个同频基站距离 $D_l$）时的下行载干比。

![alt text](<./attachments/lecture-5-i/co-channel-interference-ring.png>)

假设各基站发射功率相同且遵循对数距离路径损耗模型（路径损耗指数 $n$），期望信号功率与总同频干扰功率分别为

$$
C = P_r(d_0)\left( \frac{R}{d_0} \right)^{-n},
\qquad
I = \sum_{l=1}^{L} P_r(d_0)\left( \frac{D_l}{d_0} \right)^{-n}
\implies
\frac{C}{I} = \frac{R^{-n}}{\sum_{l=1}^{L} D_l^{-n}}.
$$

当近似取各第一圈同频基站到边缘用户的距离均等于同频复用距离（$D_l \approx D$）时，得到蜂窝设计核心公式：

$$
\boxed{
\frac{C}{I} = \frac{R^{-n}}{L D^{-n}} = \frac{(D/R)^n}{L} = \frac{Q^n}{L} = \frac{\left( \sqrt{3 N} \right)^n}{L},
}
$$

其中全向天线小区取 $L = 6$；采用 $120^\circ$ 定向扇区天线时，干扰源数量减至 $L = 2$（$60^\circ$ 扇区进一步减至 $L = 1$），从而在不增大 $N$ 的前提下显著提升 $C/I$。

:::: stem L5-E3
某全向天线蜂窝系统（$L = 6$）路径损耗指数 $n = 4$，仅计第一圈同频干扰，要求下行载干比 $C/I \ge 13\,\mathrm{dB}$。
1. 确定满足要求的最小合法区群尺寸 $N$；
2. 分别计算全向蜂窝系统在 $n = 4$ 时，$N = 7$ 与 $N = 4$ 对应的 $C/I$（$\mathrm{dB}$）。
::::

:::: solution
1. 将门限换算为线性比值：$(C/I)_{\mathrm{req}} = 10^{13/10} \approx 19.95$。代入载干比公式（$L = 6, n = 4$）：

$$
\frac{C}{I} = \frac{\left( \sqrt{3N} \right)^4}{6} = \frac{9 N^2}{6} = 1.5 N^2 \ge 19.95
\implies
N^2 \ge 13.30
\implies
N \ge 3.65.
$$

由六边形合法区群尺寸集合 $\{1, 3, 4, 7, \dots\}$，满足 $N \ge 3.65$ 的最小整数为 $N = 4$（对应 $i = 0, j = 2$，信道组记为 $A, B, C, D$）。

2. 分别代入 $N = 7$ 与 $N = 4$：

$$
\left(\frac{C}{I}\right)_{N=7} = \frac{9 \times 7^2}{6} = 73.5 \approx 18.66\,\mathrm{dB},
\qquad
\left(\frac{C}{I}\right)_{N=4} = \frac{9 \times 4^2}{6} = 24 \approx 13.80\,\mathrm{dB}.
$$
::::

## 5-3 双工与多址接入技术 Duplexing and Multiple Access Techniques

### 5-3-1 FDD 与 TDD 双工机制 FDD and TDD Duplexing

双工用于隔离基站与移动台之间的下行（前向）与上行（反向）链路，主要有两种体制：

- **频分双工 Frequency Division Duplex, FDD**：上下行分别占用两个独立频段（$F_1$ 与 $F_2$），两方向在全部时隙内连续传输，射频前端须配备**双工器 Duplexer** 与带通滤波器分离收发信号；
- **时分双工 Time Division Duplex, TDD**：上下行共享同一完整频段（$F_1 + F_2$），以交替时隙（乒乓方式）切换收发，只需同步收发开关，无需双工器且易于灵活调整非对称上下行业务比例。

---

### 5-3-2 FDMA、OFDMA 与 TDMA FDMA, OFDMA and TDMA

多址接入用于在同一小区内区分多个并发用户：上行多址为各用户信号经独立信道叠加 $r(t) = \sum_{k=1}^K h_k s_k(t) + n(t)$，下行广播为基站发送叠加信号 $s(t) = \sum_{k=1}^K s_k(t)$ 后各用户各自解调提取。

1. **频分多址 FDMA**（1G AMPS，上下行各 $25\,\mathrm{MHz}$，每信道 $30\,\mathrm{kHz}$，共 $832$ 对双工信道）：将频段切分为若干窄带信道，每用户在通话全程独占一对频带，信道间须留**保护带 Guard Band**。

![alt text](<./attachments/lecture-5-i/fdma-channel-layout.png>)

FDMA 终端结构简单、符号周期长而几乎无需均衡；缺点是保护带浪费频谱，且非线性功放易产生交调（IM）带外辐射。演进为 **OFDMA**（4G/5G 下行）后，利用正交重叠子载波将带宽开销压缩近半，支持灵活多用户时频调度与单抽头均衡，但存在频偏敏感与高 PAPR 问题（故 4G 上行采用低 PAPR 的 **SC-FDMA**）。

2. **时分多址 TDMA**：仅适用于数字系统，多用户共享同一载波频率，按帧内的指定**时隙 Time Slot, TS** 以缓存突发（Buffer-and-Burst）方式非连续发送。

![alt text](<./attachments/lecture-5-i/tdma-frame-guard-time.png>)

由于小区中心用户（$\mathrm{MS}_1$）与边缘用户（$\mathrm{MS}_2$）到基站的传播时延存在差异 $\Delta\tau = \tau_2 - \tau_1$，各时隙内必须插入同步比特、尾比特与**保护时间 Guard Time** $T_G$，并满足 $T_G > \Delta\tau$ 以防止相邻时隙在基站接收端发生重叠。TDMA 易于在空闲时隙监听邻区基站以简化切换、支持多时隙按需分配，但同步开销与均衡复杂度高于 FDMA。

实际 2G **GSM** 系统采用 **FDMA/TDMA 混合多址**：上下行各 $25\,\mathrm{MHz}$（上行 $890\text{--}915\,\mathrm{MHz}$，下行 $935\text{--}960\,\mathrm{MHz}$），按 $200\,\mathrm{kHz}$ 划分载频（留 1 个保护带得 $124$ 个载频），每个载频承载 $8$ 时隙 TDMA 帧结构。

![alt text](<./attachments/lecture-5-i/gsm-fdma-tdma.png>)

---

### 5-3-3 CDMA 与 SDMA 及远近效应 CDMA, SDMA and Near-Far Problem

3. **码分多址 CDMA**（2G IS-95、3G WCDMA/cdma2000/TD-SCDMA）：所有用户在同一时间共享全部频带，通过彼此正交（或低互相关）的扩频码序列区分用户：

$$
\sum_{k} c_{ik} c_{jk} = \begin{cases}
K, & i = j, \\
0, & i \neq j.
\end{cases}
$$

CDMA 凭借宽带扩频与 RAKE 接收具备优异的抗多径衰落能力，支持同频组网（$N = 1$，免去繁琐频率规划）、**软切换 Soft Handoff** 与**软容量 Soft Capacity**（多接入用户仅平缓抬升本底干扰而无硬阻塞边界）。

CDMA 的核心制约是**远近效应 Near-Far Problem**：当干扰用户 B 靠近基站（路径损耗 $PL_b$ 极小）而期望用户 A 位于小区边缘（路径损耗 $PL_a \gg PL_b$）时，即使经处理增益 $G$ 抑制后的干扰功率 $P / (PL_b \cdot G)$ 仍可能淹没期望信号功率 $P / PL_a$。

![alt text](<./attachments/lecture-5-i/cdma-near-far.png>)

因此 CDMA 必须采用高速闭环**功率控制 Power Control**（微秒至毫秒级响应），动态调节各移动台发射功率，使所有用户到达基站的接收功率基本相等。

4. **空分多址 SDMA**（5G Massive MIMO）：利用多天线波束成形在空间角度维度形成定向窄波束服务不同位置的用户，大幅提升系统容量、降低发射功率并抑制多径与干扰。

各代蜂窝系统的双工与多址组合汇总如下：

| 代际 | 代表标准 | 双工方式 | 多址接入方式 |
| :---: | --- | :---: | --- |
| 1G | AMPS / TACS | FDD | FDMA |
| 2G | GSM / IS-95 | FDD | GSM：FDMA + TDMA；IS-95：CDMA |
| 3G | WCDMA / cdma2000 / TD-SCDMA | FDD / TDD | CDMA |
| 4G | LTE / LTE-A | FDD / TDD | 下行：OFDMA；上行：SC-FDMA |
| 5G | NR | FDD / TDD | 下行：OFDMA；上行：OFDMA / SC-FDMA（结合 Massive MIMO SDMA） |

## 5-4 不同多址体制的系统容量 System Capacity of Multiple Access Schemes

### 5-4-1 FDMA 与 TDMA 硬容量计算 Fixed Capacity of FDMA and TDMA

FDMA 与 TDMA 属于**硬容量 Fixed Capacity** 体制，受限于可用频率/时隙总数及满足目标载干比 $(C/I)_s$ 所需的区群尺寸 $N$。设系统总带宽为 $B_t$、单载波信道带宽为 $B_c$：

- **FDMA 每小区信道数**：

$$
m_{\mathrm{FDMA}} = \frac{B_t}{B_c N},
\qquad
\text{当 } L = 6,\; n = 4 \text{ 时 } N \ge \sqrt{\frac{2}{3}\left(\frac{C}{I}\right)_s}.
$$

- **TDMA 每小区信道数**：设每个载波包含 $m_{\mathrm{slot}}$ 个时隙，等效单信道带宽 $B_c' = B_c / m_{\mathrm{slot}}$：

$$
m_{\mathrm{TDMA}} = \frac{B_t}{B_c' N} = \frac{B_t \cdot m_{\mathrm{slot}}}{B_c N}.
$$

---

### 5-4-2 CDMA 软容量推导与修正因子 Soft Capacity of CDMA

CDMA 全网同频复用，容量由干扰受限的**软容量**决定。设单小区内有 $K$ 个等接收功率 $P_r$ 的并发用户（理想功率控制），系统总扩频带宽为 $B_c$，单用户比特速率为 $R_b$，干扰功率谱密度为 $I_0$，则忽略热噪声与其他小区干扰时，单用户载干比满足

$$
\frac{C}{I} = \frac{P_r}{(K - 1) P_r} = \frac{1}{K - 1} = \frac{E_b R_b}{I_0 B_c}.
$$

解得单小区理想 CDMA 容量（用户数/小区）：

$$
\boxed{
m = K = 1 + \frac{B_c / R_b}{E_b / I_0}.
}
$$

进一步计入三项实际蜂窝工程因子后，修正的 CDMA 单小区容量表达式为

$$
\boxed{
m = \frac{G F}{d}\left( 1 + \frac{B_c / R_b}{E_b / I_0} \right),
}
$$

其中：
- $d$：**语音激活因子 Voice Activity Ratio**（通话中实际发声时间占比，典型值 $d \approx 0.35$，静默期间关闭发射可降低多址干扰，容量提升 $1/d$ 倍）；
- $G$：**扇区化增益因子 Sectorization / Cell Split Factor**（三扇区定向天线减少约 $2/3$ 同小区干扰，计入波束重叠后典型值 $G \approx 2.55$）；
- $F$：**频率复用效率 / 小区间干扰因子**（计入邻区干扰后的折减系数，典型值 $F \approx 0.6$）。

:::: stem L5-E4
假设可用系统总带宽均为 $B_t = 1.25\,\mathrm{MHz}$，试对比以下三种体制的每小区容量：
1. FDMA（TACS）：信道间隔 $B_c = 25\,\mathrm{kHz}$，区群尺寸 $N = 7$；
2. TDMA：载波间隔 $B_c = 25\,\mathrm{kHz}$，每载波 $8$ 时隙，区群尺寸 $N = 4$；
3. CDMA：单用户速率 $R_b = 10\,\mathrm{kbit/s}$，解调门限 $E_b / I_0 = 5$（先算单小区理想容量，再计算取 $d = 0.35, G = 2.55, F = 0.6$ 时的实际蜂窝容量）。
::::

:::: solution
1. **FDMA**：总信道数 $1.25\,\mathrm{MHz} / 25\,\mathrm{kHz} = 50$，每小区容量 $m = 50 / 7 \approx 7.1$ 信道/小区；
2. **TDMA**：总信道数 $(1.25\,\mathrm{MHz} / 25\,\mathrm{kHz}) \times 8 = 400$，每小区容量 $m = 400 / 4 = 100$ 信道/小区；
3. **CDMA**：
   - 忽略小区间干扰与语音激活：$m = 1 + \dfrac{1.25 \times 10^6 / 10^4}{5} = 1 + \dfrac{125}{5} = 26$ 用户/小区；
   - 计入工程修正因子：$m = \dfrac{2.55 \times 0.6}{0.35} \times 26 \approx 113.7$ 用户/小区。
::::

## 5-5 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 频率复用与容量 | $S = KN$，$C = MS$，$N = i^2 + ij + j^2$ | 合法 $N \in \{1, 3, 4, 7, 9, 12, \dots\}$ |
| 复用距离与载干比 | $D = \sqrt{3N}\,R$，$Q = \sqrt{3N}$，$\dfrac{C}{I} = \dfrac{(\sqrt{3N})^n}{L}$ | 全向 $L = 6$；$120^\circ$ 扇区化降至 $L = 2$ |
| 多址接入机制 | FDMA（保护带）、TDMA（保护时间 $T_G > \Delta\tau$）、CDMA（扩频码 + 功控）、OFDMA（正交子载波）、SDMA（波束） | 远近效应是 CDMA 必须快速功控的根源 |
| 硬容量 vs 软容量 | FDMA/TDMA：$m = \dfrac{B_t m_{\mathrm{slot}}}{B_c N}$；CDMA：$m = \dfrac{GF}{d}\left(1 + \dfrac{B_c/R_b}{E_b/I_0}\right)$ | CDMA 具软容量特性，结合语音激活与扇区化可大幅扩容 |
