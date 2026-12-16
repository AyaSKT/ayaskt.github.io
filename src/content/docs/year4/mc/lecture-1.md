---
title: '1 Introduction to Wireless Communication Systems'
description: '1-1 移动通信基本概念 Basic Concepts in Mobile Communications / 1-1-1 无线通信与移动通信收发架构 Wireless Communication Transceiver Architecture / 无线通信 Wireless C…'
section: 'year4'
category: '移动通信 MC'
order: 2
courseId: 'mc'
updatedAt: '2026-12-14T16:00:00+08:00'
math: true
cover: './attachments/lecture-1/wireless-transceiver.png'
coverAlt: '1 Introduction to Wireless Communication Systems'
---
## 章节目录

- [1-1 移动通信基本概念 Basic Concepts in Mobile Communications](#1-1-移动通信基本概念-basic-concepts-in-mobile-communications)
  - [1-1-1 无线通信与移动通信收发架构 Wireless Communication Transceiver Architecture](#1-1-1-无线通信与移动通信收发架构-wireless-communication-transceiver-architecture)
  - [1-1-2 蜂窝系统核心术语与链路方向 Core Cellular Terminology and Link Directions](#1-1-2-蜂窝系统核心术语与链路方向-core-cellular-terminology-and-link-directions)
  - [1-1-3 蜂窝系统设计与演进主线 Cellular System Design and Capacity Scaling](#1-1-3-蜂窝系统设计与演进主线-cellular-system-design-and-capacity-scaling)
- [1-2 移动蜂窝网络演进 Evolution of Mobile Cellular Networks](#1-2-移动蜂窝网络演进-evolution-of-mobile-cellular-networks)
  - [1-2-1 1G 至 4G 演进路线 From 1G to 4G](#1-2-1-1g-至-4g-演进路线-from-1g-to-4g)
  - [1-2-2 5G 新空口与面向 6G 的标准化进程 5G NR and IMT-2030 Roadmap](#1-2-2-5g-新空口与面向-6g-的标准化进程-5g-nr-and-imt-2030-roadmap)
- [1-3 其他无线通信系统 Other Wireless Communication Systems](#1-3-其他无线通信系统-other-wireless-communication-systems)
  - [1-3-1 局域网、个域网与城域网 WLAN, WPAN and WMAN](#1-3-1-局域网个域网与城域网-wlan-wpan-and-wman)
  - [1-3-2 卫星、自组织网络与无线传感器网络 Satellite, Ad Hoc and Sensor Networks](#1-3-2-卫星自组织网络与无线传感器网络-satellite-ad-hoc-and-sensor-networks)
- [1-4 本章小结 Summary](#1-4-本章小结-summary)

## 1-1 移动通信基本概念 Basic Concepts in Mobile Communications

### 1-1-1 无线通信与移动通信收发架构 Wireless Communication Transceiver Architecture

**无线通信 Wireless Communication** 利用电磁波在自由空间中传递信息，无需有线物理连接。**移动通信 Mobile Communication** 是无线通信的重要分支，强调通信双方至少一方处于移动状态，系统须在终端位置变化与时变传播环境下维持连续接入。

一个典型的无线数字通信收发链路如下所示：

![alt text](<./attachments/lecture-1/wireless-transceiver.png>)

发射端将消息信号依次送入**信源编码器 Source Encoder**、**信道编码器 Channel Encoder** 与**调制器 Modulator**，并在进入调制器前插入**信道参考序列 Channel Reference Sequence**（导频），形成经调制的发射信号进入无线信道。接收端由**解调器 Demodulator** 根据参考序列完成**信道估计 Channel Estimation** 与信号恢复，再经**信道译码器 Channel Decoder** 和**信源译码器 Source Decoder** 输出消息信号估计值。

与有线传输介质不同，无线信道受反射、散射、遮挡与终端移动影响，具有强时变性与随机性。无线电波信道通常基于特定通信系统或频段上的实测数据，以统计方式（Statistical Fashion）进行建模。

---

### 1-1-2 蜂窝系统核心术语与链路方向 Core Cellular Terminology and Link Directions

蜂窝移动通信网络将连续的地理覆盖区域划分为若干相邻的**小区 Cell**，由接入网与核心网协同完成终端互联：

- **接入网 Access Network**：通过无线空口连接**用户设备 User Equipment, UE** 与**基站 Base Transceiver Station, BTS / BS**；
- **核心网 Core Network**：通过有线或无线回传连接各基站，经**移动交换中心 Mobile Switching Center, MSC** 与**网关 Gateway** 接入**公共交换电话网 Public Switched Telephone Network, PSTN** 或互联网。

![alt text](<./attachments/lecture-1/cellular-system-basic.png>)

按信息传输方向，基站与终端之间的无线链路分为两条独立信道：

- **前向信道 / 下行链路 Forward Channel / Downlink**：从基站到移动终端的传输方向；
- **反向信道 / 上行链路 Reverse Channel / Uplink**：从移动终端到基站的传输方向。

为区分上下行传输并支持多用户并发接入，蜂窝系统引入双工与多址两项基础机制：

:::: definition 双工与多址 Duplexing and Multiple Access
- **双工 Duplexing**：利用不同资源（频段或时隙）隔离并支持同一链路上的上行与下行通信；
- **多址接入 Multiple Access**：利用不同资源（频段、时隙、扩频码或空间波束等）隔离并支持多个用户同时共享信道。
::::

按射频链路与天线的工作方式，双工形态可分为**单工 Simplex, SX**、**半双工 Half Duplex, HDX** 与**全双工 Full Duplex, FDX**。常见多址方式包括**频分多址 FDMA**、**时分多址 TDMA**、**码分多址 CDMA**、**正交频分多址 OFDMA**、**空分多址 SDMA** 以及**非正交多址 NOMA**。

---

### 1-1-3 蜂窝系统设计与演进主线 Cellular System Design and Capacity Scaling

蜂窝系统设计需统筹业务目标、可用资源与网络架构三类要素：

- **业务目标**：满足数据速率、移动性、连接密度与时延等服务需求；
- **系统资源**：受限于可用频谱宽度与无线信道特性；
- **网络架构**：涵盖物理层（PHY）、接入网、核心网与终端设备约束。

具体设计分为**物理层收发机设计**（调制、信道编码、抗衰落接收与多址）与**无线网络设计**（小区拓扑、小区尺寸、频率复用与漫游切换）两个层面。

从信道容量视角审视，多天线多用户无线系统的容量近似满足：

$$
\boxed{
C = \min{(N, K)}\, B \log_2{(1 + \mathrm{SNR})},
}
$$

其中：
- $N$：天线数；
- $K$：同时服务的用户数；
- $B$：系统带宽；
- $\mathrm{SNR}$：信道信噪比（表征信道质量）。

3G 至 5G 蜂窝物理层的核心多址演进可统一表示为正交（或准正交）基向量叠加形式：

- **3G（CDMA）**：不同用户数据 $x^{(k)}$ 乘以对应扩频码向量 $\mathbf{c}^{(k)} = \left[c_1^{(k)}, c_2^{(k)}, \dots, c_N^{(k)}\right]^T \in \mathbb{C}^{N \times 1}$ 后叠加，

$$
\mathbf{x}_{\mathrm{CDMA}} = \sum_{k=0}^{N-1} x^{(k)} \mathbf{c}^{(k)}.
$$

- **4G（OFDMA）**：频域数据符号 $X[k]$ 调制到正交复指数子载波 $\mathbf{c}^{(k)} = \left[1, e^{j\frac{2\pi}{N}(k-1)}, \dots, e^{j\frac{2\pi}{N}(N-1)(k-1)}\right]^T \in \mathbb{C}^{N \times 1}$ 上，

$$
\mathbf{x}_{\mathrm{OFDM}} = \sum_{k=0}^{N-1} X[k]\, e^{j 2\pi k n / N} = \sum_{k=0}^{N-1} X[k]\, \mathbf{c}^{(k)}.
$$

- **5G（SDMA / Massive MIMO）**：利用大规模天线阵列形成窄波束预编码矩阵 $\mathbf{W}[k]$，结合用户信道矢量 $\mathbf{h}^{(k)}$ 在空间维度区分用户，

$$
\mathbf{x}_{\mathrm{Massive\text{-}MIMO}} = \mathbf{h}^{(k)} \sum_{k=0}^{N-1} \mathbf{W}[k]\, \mathbf{x}[k].
$$

:::: tip
3G 到 5G 的多址演进始终围绕正交资源维度扩展：由码域正交（CDMA）发展到频域正交（OFDMA），再扩展至空域波束分离（Massive MIMO / SDMA）。面向下一代网络，非正交接入（NOMA）进一步探讨在资源受限时突破严格正交约束的容量增益。
::::

## 1-2 移动蜂窝网络演进 Evolution of Mobile Cellular Networks

### 1-2-1 1G 至 4G 演进路线 From 1G to 4G

移动蜂窝网络大致以十年为周期完成一次代际更迭，历经研发（R/D）、标准化（Standard）、产品开发（Product Development）与规模商用（Wide Application）四个阶段。各代网络的核心特征如下表所示：

| 代际 | 商用年代 | 信号与交换方式 | 核心多址技术 | 典型标准 | 主要业务与能力 |
| :---: | :---: | --- | :---: | --- | --- |
| 1G | 1980s | 模拟、电路交换 | FDMA | AMPS（美）、TACS（英） | 基础模拟语音，容量低，局域/区域覆盖 |
| 2G | 1990s | 数字、电路交换 | TDMA / CDMA | GSM、IS-136、PDC、IS-95 | 数字语音与低速基础数据，支持跨国与全球漫游 |
| 2.5G | 1990s 末 | 数字、引入分组交换 | TDMA / CDMA | HSCSD、GPRS、EDGE、IS-95B | 向分组交换过渡，提升数据速率 |
| 3G | 2000s | 数字、电路与分组并存 | CDMA | W-CDMA、TD-SCDMA（3GPP）；cdma2000 1xRTT/EV-DO/3xRTT（3GPP2） | 多媒体数据应用、较高速数据接入、全球覆盖与漫游 |
| 4G | 2010s | 数字、全 IP 分组交换（IPv6） | OFDMA | LTE / LTE-Advanced（FDD-LTE、TD-LTE） | 高速宽带移动数据、改进 QoS、多接入融合平台 |

2G 经由 2.5G 向 3G 两大标准阵营（3GPP 与 3GPP2）演进的具体路径及 1G--5G 整体代际时间线如下所示：

![alt text](<./attachments/lecture-1/cellular-evolution-2g-3g.png>)

![alt text](<./attachments/lecture-1/cellular-1g-to-5g-timeline.png>)

---

### 1-2-2 5G 新空口与面向 6G 的标准化进程 5G NR and IMT-2030 Roadmap

第五代移动通信系统 **5G 新空口 New Radio, NR** 于 2019 年前后进入规模商用，由 **3GPP** 分阶段推进标准化：

- **Release 15（5G Phase 1）**：支持非独立组网（NSA）与独立组网（SA），面向增强移动宽带（eMBB）及初步低时延高可靠业务；
- **Release 16（5G Phase 2）**：完善海量物联网（Massive IoT）与固定移动融合（FMC）能力；
- **Release 17 / 18 / 19**：持续演进至 5G-Advanced，扩展垂直行业应用，覆盖 VR/AR 沉浸交互、远程机器人操控、智能家居与自动驾驶编队等场景。

频谱部署方面，5G 同时使用 Sub-6 GHz 频段（如 $600\,\mathrm{MHz}$、$700\,\mathrm{MHz}$、$2.5\,\mathrm{GHz}$、$3.5\,\mathrm{GHz}$、$4.5\,\mathrm{GHz}$）与毫米波频段（$>24\,\mathrm{GHz}$，如 $24\,\mathrm{GHz}$、$28\,\mathrm{GHz}$、$39\,\mathrm{GHz}$），兼顾广域覆盖与超大带宽容量。

面向 2030 年的下一代移动通信（6G）由 **ITU-R** 制定 **IMT-2030** 时间表：2021--2023 年开展技术趋势研究、框架建议与 $100\,\mathrm{GHz}$ 以上可行性评估；2024--2026 年确定技术性能指标与评估方法；2027--2030 年完成技术提案征集、评估共识及 IMT-2030 规范发布。

![alt text](<./attachments/lecture-1/itu-imt-2030-roadmap.png>)

:::: stem L1-E1
对比并简述 1G 至 5G 移动通信系统的主要技术特征与业务演进规律。
::::

:::: solution
1. **传输体制与交换方式**：1G 为模拟电路交换；2G 转为数字电路交换，2.5G 引入分组交换；3G 电路与分组并存；4G 与 5G 采用全 IP 分组交换架构。
2. **核心多址技术**：依次由 1G 的 FDMA、2G 的 TDMA/窄带 CDMA、3G 的宽带 CDMA、4G 的 OFDMA 演进至 5G 的灵活参数集 OFDMA 与 Massive MIMO 空分多址（SDMA）。
3. **业务形态与频谱扩展**：业务由单一模拟语音扩展至数字语音与短信（2G）、移动多媒体（3G）、高清移动互联网（4G），直至 5G 的高速宽带、低时延高可靠控制与海量物联网；工作频段由 Sub-1 GHz 逐步拓展至 Sub-6 GHz 与毫米波频段。
::::

## 1-3 其他无线通信系统 Other Wireless Communication Systems

### 1-3-1 局域网、个域网与城域网 WLAN, WPAN and WMAN

除广域蜂窝网络外，面向不同覆盖半径、时延与能耗约束的无线通信系统共同构成泛在互联生态。IEEE 802 系列短中距无线网络标准包括：

| 网络类型 | 中文名 | 典型标准 | 典型代表与定位 |
| --- | --- | --- | --- |
| **WLAN** | 无线局域网 | IEEE 802.11 系列 | Wi-Fi，室内及热点高速无线接入 |
| **WPAN** | 无线个域网 | IEEE 802.15.1 / 802.15.3 / 802.15.4 | 蓝牙（Bluetooth）、超宽带（UWB）、ZigBee，短距低功耗互联 |
| **WMAN** | 无线城域网 | IEEE 802.16 系列、HiperAccess | WiMAX，城域宽带无线覆盖 |

不同蜂窝移动网络可通过核心网实现互联，并经由网关与无线互联网及其他外部通信网络互通。

---

### 1-3-2 卫星、自组织网络与无线传感器网络 Satellite, Ad Hoc and Sensor Networks

面向广域覆盖、无基础设施组网与低功耗监测等特定场景，还存在以下三类重要无线网络：

- **卫星通信网 Satellite Communication Network**：覆盖面积极大，天然适合单向广播业务（如数字音频广播 DAB 与卫星电视 SatTV）；传统双向卫星系统建设与运维成本高昂，而在 5G--6G 演进中，由低轨卫星星座与地面主控站/信关站构成的空天地一体化网络（Integrated Ground-Air-Space Network）成为广域无缝覆盖的重要补充；
- **自组织网络 Ad Hoc Networks**：采用对等通信（Peer-to-Peer），不依赖固定骨干基础设施，支持多跳路由（Multi-Hop Routing），网络拓扑随节点移动动态变化；
- **无线传感器网络 Wireless Sensor Networks, WSN**：由大量低成本、受严格能量约束的传感器节点采集目标信息并回传至汇聚基站，常同时面临严格的时延与功耗限制。

## 1-4 本章小结 Summary

| 内容 | 核心结论 / 关系 | 备注 |
| --- | --- | --- |
| 无线收发链路 | 信源编码 $\to$ 信道编码 $\to$ 插入导频 $\to$ 调制 $\to$ 无线信道 $\to$ 信道估计与解调 $\to$ 译码 | 无线信道具有随机性，采用统计建模 |
| 蜂窝基本结构 | 无线接入网（UE、BTS/BS）+ 核心网（MSC、Gateway） | 下行：BS $\to$ UE；上行：UE $\to$ BS |
| 双工与多址 | 双工隔离上下行（FDD/TDD）；多址共享多用户资源（FDMA/TDMA/CDMA/OFDMA/SDMA） | 按收发方式分为 SX / HDX / FDX |
| 容量扩展公式 | $C = \min{(N, K)}\, B \log_2{(1 + \mathrm{SNR})}$ | 驱动带宽、天线数、用户数与 SNR 协同提升 |
| 蜂窝代际演进 | 1G（FDMA 模拟）$\to$ 2G（TDMA 数字）$\to$ 3G（CDMA）$\to$ 4G（OFDMA 全 IP）$\to$ 5G（NR / Massive MIMO） | 面向 2030 年推进 ITU-R IMT-2030（6G） |
| 其他无线网络 | WLAN（802.11）、WPAN（802.15）、WMAN（802.16）、卫星网、Ad Hoc、WSN | 与蜂窝网通过核心网与网关互联 |
