---
title: '5 II Cellular Network Procedures and Evolution'
description: '5-6 信道分配、干扰控制与功率控制 Channel Assignment, ACI and Power Control / 5-6-1 固定与动态信道分配策略 Fixed and Dynamic Channel Assignment / 除频率复用区群设计外，信道分配策略 Ch…'
section: 'year4'
category: '移动通信 MC'
order: 10
courseId: 'mc'
updatedAt: '2026-12-14T17:45:00+08:00'
math: true
cover: './attachments/lecture-5-ii/handoff-threshold-scenario.png'
coverAlt: '5 II Cellular Network Procedures and Evolution'
---
## 章节目录

- [5-6 信道分配、干扰控制与功率控制 Channel Assignment, ACI and Power Control](#5-6-信道分配干扰控制与功率控制-channel-assignment-aci-and-power-control)
  - [5-6-1 固定与动态信道分配策略 Fixed and Dynamic Channel Assignment](#5-6-1-固定与动态信道分配策略-fixed-and-dynamic-channel-assignment)
  - [5-6-2 邻频干扰抑制与功率控制 ACI Mitigation and Power Control](#5-6-2-邻频干扰抑制与功率控制-aci-mitigation-and-power-control)
- [5-7 无线链路过程与切换策略 Radio Link Procedures and Handoff Strategies](#5-7-无线链路过程与切换策略-radio-link-procedures-and-handoff-strategies)
  - [5-7-1 随机接入、寻呼与越区切换原理 Random Access, Paging and Handoff Principles](#5-7-1-随机接入寻呼与越区切换原理-random-access-paging-and-handoff-principles)
  - [5-7-2 硬切换、软切换与伞状小区策略 Hard Handoff, Soft Handoff and Umbrella Cells](#5-7-2-硬切换软切换与伞状小区策略-hard-handoff-soft-handoff-and-umbrella-cells)
- [5-8 蜂窝网络架构演进 Evolution of Cellular Network Architecture](#5-8-蜂窝网络架构演进-evolution-of-cellular-network-architecture)
  - [5-8-1 电路交换到全 IP 分组交换演进 From Circuit Switching to Packet Switching](#5-8-1-电路交换到全-ip-分组交换演进-from-circuit-switching-to-packet-switching)
  - [5-8-2 GSM（2G）与 LTE-A EPS（4G）网络架构 GSM and 4G EPS Architectures](#5-8-2-gsm2g与-lte-a-eps4g网络架构-gsm-and-4g-eps-architectures)
- [5-9 4G LTE-A 关键空口技术与过程 4G LTE-A Air Interface and Procedures](#5-9-4g-lte-a-关键空口技术与过程-4g-lte-a-air-interface-and-procedures)
  - [5-9-1 帧结构、资源块与物理信道 Frame Structure, Resource Blocks and Physical Channels](#5-9-1-帧结构资源块与物理信道-frame-structure-resource-blocks-and-physical-channels)
  - [5-9-2 小区搜索、RRC 随机接入、切换与寻呼 Cell Search, Random Access, Handover and Paging](#5-9-2-小区搜索rrc-随机接入切换与寻呼-cell-search-random-access-handover-and-paging)
- [5-10 5G NR 与面向 6G 的演进 5G NR and Beyond 5G Evolution](#5-10-5g-nr-与面向-6g-的演进-5g-nr-and-beyond-5g-evolution)
  - [5-10-1 5G 频段、灵活参数集与多波束管理 5G Spectrum, Scalable Numerology and Multi-Beam Operation](#5-10-1-5g-频段灵活参数集与多波束管理-5g-spectrum-scalable-numerology-and-multi-beam-operation)
  - [5-10-2 5G 信道编码与 B5G 非地面网络 5G Coding and B5G Non-Terrestrial Networks](#5-10-2-5g-信道编码与-b5g-非地面网络-5g-coding-and-b5g-non-terrestrial-networks)
- [5-11 本讲小结 Summary](#5-11-本讲小结-summary)

## 5-6 信道分配、干扰控制与功率控制 Channel Assignment, ACI and Power Control

### 5-6-1 固定与动态信道分配策略 Fixed and Dynamic Channel Assignment

除频率复用区群设计外，**信道分配策略 Channel Assignment Strategies** 直接决定蜂窝网络的呼损率（阻塞概率）与干扰水平，主要分为两类：

- **固定信道分配 Fixed Channel Assignment, FCA**：预先为每个小区指派一组固定的专用语音/业务信道。小区内的新呼叫只能使用本小区空闲信道；一旦本小区全部信道占满，新呼叫即被阻塞拒绝服务（可辅以向邻区借用信道的改进机制）；
- **动态信道分配 Dynamic Channel Assignment, DCA**：信道不永久固定归属某一小区，全网所有信道纳入公共资源池。当基站收到呼叫请求后上报移动交换中心（MSC），MSC 综合当前呼损状况与同频复用距离约束（评估与邻近同频小区的潜在干扰）实时按需动态指派信道，显著提升高话务波动下的资源利用率，但控制与信令开销高于 FCA。

---

### 5-6-2 邻频干扰抑制与功率控制 ACI Mitigation and Power Control

**邻频干扰 Adjacent Channel Interference, ACI** 主要源于同一小区内移动台发射信号的带外泄漏与接收滤波器滚降不理想（邻区之间的 ACI 为次要来源）。控制 ACI 的三项核心工程措施为：

1. 采用高选择性、滚降陡峭的射频/中频滤波器；
2. **信道间隔分配**：不在同一小区内分配连续相邻频段，尽可能拉大小区内各指派信道间的频率间隔；
3. **功率控制 Power Control**：消除**远近效应 Near-Far Effect**。

远近效应同时影响上下行链路：上行链路中靠近基站的强干扰终端会淹没远端弱终端；下行链路中目标基站信号较弱时易受邻近强同频基站干扰。基站与 MSC 持续监测终端接收信号强度，动态调整移动台发射功率，一方面保证链路质量与抑制 ACI/多址干扰（对 CDMA 尤为关键），另一方面显著延长移动终端电池续航。

## 5-7 无线链路过程与切换策略 Radio Link Procedures and Handoff Strategies

### 5-7-1 随机接入、寻呼与越区切换原理 Random Access, Paging and Handoff Principles

蜂窝移动网络在接入网（空口）与核心网协同下维持终端移动性，涵盖三项基本无线链路过程：

- **初始 / 随机接入 Initial / Random Access**：移动台进入系统覆盖区后搜索发现小区，并与目标小区建立空口连接以接入蜂窝网络的过程；
- **寻呼 Paging**：当核心网有主叫业务到达处于空闲态的目标移动台时，网络在其可能驻留区域内下发寻呼消息以激活无线链路的过程；
- **越区切换 Handoff / Handover**：处于通话或连接激活状态的移动台跨小区边界移动时，将其通信链路无缝转移至相邻基站新信道的过程。

由于中断正在进行的通话比拒绝一次新呼叫带来的用户体验损害更大，系统通常赋予**越区切换高于新呼叫接入的优先级**。

---

### 5-7-2 硬切换、软切换与伞状小区策略 Hard Handoff, Soft Handoff and Umbrella Cells

为在移动台离开原基站、接收信号跌破最小可用门限前完成信道切换，系统设定**切换门限 Handoff Threshold** 高于**最小可用信号电平 Minimum Usable Signal Level**，二者之差定义为**硬切换余量 Hard Handoff Margin** $\Delta$：

$$
\Delta = P_{\text{handoff threshold}} - P_{\text{minimum usable signal}} \quad \mathrm{(dB)}.
$$

![alt text](<./attachments/lecture-5-ii/handoff-threshold-scenario.png>)

- 若 $\Delta$ 过大：易触发频繁不必要的乒乓切换，显著加重 MSC 信令与计算负载；
- 若 $\Delta$ 过小：预留给 MSC 与基站完成切换流程的时间不足，信号先跌破最小可用电平导致**掉话 Dropped Call**（高话务下 MSC 处理延迟过大或目标小区无空闲信道也会导致切换掉话）。

为兼顾城市热点大容量与高速公路低切换频次需求，网络常部署**伞状小区 Umbrella Cells**：利用不同天线高度与发射功率构建分层覆盖——大半径宏小区（伞状小区）承接高速移动车辆以减少切换次数，小半径微小区承接低速步行用户以提升面容量。

![alt text](<./attachments/lecture-5-ii/umbrella-cell.png>)

按切换过程中旧链路断开与新链路建立的先后顺序，越区切换分为两类：

- **硬切换 Hard Handoff（先断后通 Break-Before-Make）**：跨小区时必须切换至不同载波频率或时隙（应用于 1G AMPS 及 2G GSM、IS-136 等 FDMA/TDMA 系统）；
- **软切换 Soft Handoff（先通后断 Make-Before-Break）**：在全网同频复用的 CDMA（如 IS-95、WCDMA）系统中，位于小区边界的移动台无需切换频率或时隙，可同时与多个相邻基站（BS A 与 BS B）保持连接并接收相同信号进行分集合并，待新链路稳定后再释放原基站连接，大幅降低边界掉话率。

![alt text](<./attachments/lecture-5-ii/soft-handoff-cdma.png>)

## 5-8 蜂窝网络架构演进 Evolution of Cellular Network Architecture

### 5-8-1 电路交换到全 IP 分组交换演进 From Circuit Switching to Packet Switching

蜂窝核心网的传输交换体制经历了由电路交换向全 IP 分组交换的彻底转型：

- **电路交换数据 Circuit Switched Data, CSD**：面向连接，通信全程独占从无线空口、核心网到固定网的专用端到端电路；时延小且稳定，但链路利用率低，不适合突发性数据业务（2G GSM 主体架构）；
- **分组交换数据 Packet Switched Data, PSD**：无需建立固定专用电路，数据封装为分组按动态资源调度共享链路；频谱与链路效率高，天然契合突发互联网业务。

演进路径如下：2G GSM 采用纯电路交换（CS）；2.5G GPRS 在 CS 基础上叠加分组交换域（PS）；3G UMTS 延续 CS + PS 双域核心网架构；自 B3G 向 4G LTE 演进起，3GPP 取消电路域，全面采用基于 IP 协议的全分组交换架构。

![alt text](<./attachments/lecture-5-ii/architecture-2g-to-4g.png>)

---

### 5-8-2 GSM（2G）与 LTE-A EPS（4G）网络架构 GSM and 4G EPS Architectures

1. **2G GSM 电路交换架构**分为**基站子系统 BSS** 与**网络子系统 NSS** 两层：
   - **BTS（基站收发信台）** 与 **BSC（基站控制器）**：构成接入侧基站子系统，负责无线收发与多基站集中控制；
   - **MSC（移动业务交换中心）**、**VLR（访问位置寄存器）**、**HLR（归属位置寄存器）**、**AUC（鉴权中心）** 与 **EIR（移动设备识别寄存器）**：构成核心网子系统，对接 PSTN/ISDN/PLMN 完成呼叫交换、漫游位置管理与安全鉴权。

2. **4G LTE-A 演进分组系统 Evolved Packet System, EPS** 大幅扁平化网络结构，由 **E-UTRAN** 接入网与 **EPC（演进分组核心网）** 组成：

![alt text](<./attachments/lecture-5-ii/lte-eps-architecture.png>)

- **E-UTRAN 扁平化接入**：取消独立的基站控制器（BSC/RNC），接入网仅保留单一网元 **eNodeB**，缩短传输时间间隔（TTI），显著降低控制面时延并提升切换灵活性；
- **EPC 核心网**：实现控制面与用户面分离——控制面由 **MME（移动性管理实体）** 配合 **HSS（归属用户服务器）** 负责信令与移动性管理；用户面由 **Serving GW（服务网关）** 与 **PDN GW（分组数据网关）** 负责 IP 数据包路由转发并接入 IMS 与外部互联网。

## 5-9 4G LTE-A 关键空口技术与过程 4G LTE-A Air Interface and Procedures

### 5-9-1 帧结构、资源块与物理信道 Frame Structure, Resource Blocks and Physical Channels

4G LTE-A 下行采用 OFDMA、上行采用 SC-FDMA，基准子载波间隔为 $15\,\mathrm{kHz}$（扩展形式 $2^\mu \times 15\,\mathrm{kHz}$）。每个无线帧时长 $10\,\mathrm{ms}$，包含 $10$ 个 $1\,\mathrm{ms}$ 子帧，每个子帧含 $2$ 个 $0.5\,\mathrm{ms}$ 时隙（常规 CP 下每时隙含 $7$ 个 OFDM 符号）。频域每 $12$ 个连续子载波（$180\,\mathrm{kHz}$）与时域 $1$ 个时隙组成最小调度单位——**资源块 Resource Block, RB**。

![alt text](<./attachments/lecture-5-ii/lte-frame-rb-fdd-tdd.png>)

LTE-A 定义两种双工帧结构：
- **LTE FDD（Frame Type 1）**：上下行使用成对独立频带，每帧 10 个子帧全部分配给对应方向连续传输；
- **LTE TDD（Frame Type 2）**：上下行共享同频带，由下行子帧（D）、上行子帧（U）及**特殊子帧**（含下行导频时隙 DwPTS、保护间隔 GP 与上行导频时隙 UpPTS）构成，支持多种上下行非对称配比。

LTE-A 空口物理信号与物理信道按上下行划分如下：

| 方向 | 物理参考/同步信号 | 物理信道 |
| :---: | --- | --- |
| **下行** | RS（参考信号）、PSS（主同步信号）、SSS（辅同步信号） | PBCH（广播）、PDSCH（下行共享数据）、PDCCH（下行控制）、PHICH（HARQ 指示）、PCFICH（控制格式指示） |
| **上行** | SRS（探测参考信号）、DRS（解调参考信号） | PRACH（物理随机接入）、PUSCH（上行共享数据）、PUCCH（上行控制） |

---

### 5-9-2 小区搜索、RRC 随机接入、切换与寻呼 Cell Search, Random Access, Handover and Paging

1. **小区搜索 Cell Search**：终端开机后先检测 PSS 与 SSS 获取帧定时同步及物理小区标识（PCI），随后解调中心 72 个子载波上以 QPSK 调制、每 $40\,\mathrm{ms}$ 发送一次的 **PBCH**，读取主信息块（MIB，含上下行系统带宽等核心参数）。
2. **RRC 状态与基于竞争的随机接入**：无线资源控制（RRC）包含激活态 `RRC_CONNECTED` 与空闲态 `RRC_IDLE`（无数据收发超时后 eNodeB 释放连接转入空闲态）。终端从 `RRC_IDLE` 发起初始接入时执行四步**基于竞争的随机接入 Contention-Based Random Access**：

![alt text](<./attachments/lecture-5-ii/lte-random-access-4step.png>)

   - Step 1：UE 在 PRACH 上发送随机接入前导码（Random Access Preamble）；
   - Step 2：eNodeB 回复随机接入响应（Random Access Response），分配临时标识与上行定时提前量；
   - Step 3：UE 发送调度传输（Scheduled Transmission）请求建立 RRC 连接；
   - Step 4：eNodeB 下发竞争解决消息（Contention Resolution）完成接入确认。

3. **LTE 切换过程 Handover Procedure**（终端处于 `RRC_CONNECTED` 状态）：
   1. 源 eNodeB 根据 UE 上报的无线测量报告作出切换判决；
   2. 源 eNodeB 与目标 eNodeB 通信并转移 UE 上下文信息；
   3. 目标 eNodeB 向 MME 更新位置标识，MME 通知 S-GW 将用户面路由切换至新 eNodeB；
   4. UE 通过无竞争随机接入（Non-Contention-Based）快速在目标 eNodeB 重建 RRC 连接。

4. **寻呼过程 Paging Procedure**（终端处于 `RRC_IDLE` 状态）：MME 指示 UE 可能驻留跟踪区内的多个 eNodeB 下发寻呼消息；UE 按周期从休眠中醒来监听寻呼信道，若检测到针对自身的寻呼则发起随机接入建立数据链路，否则返回 `RRC_IDLE` 继续省电。

## 5-10 5G NR 与面向 6G 的演进 5G NR and Beyond 5G Evolution

### 5-10-1 5G 频段、灵活参数集与多波束管理 5G Spectrum, Scalable Numerology and Multi-Beam Operation

3GPP **5G 新空口 New Radio, NR** 历经 Release 15（基础架构与 eMBB）、Release 16/17（增强垂直行业与 RAN 完成）至 Release 18（5G-Advanced）持续演进。频谱规划覆盖中频段（FR1，如 n77：$3.3\text{--}4.2\,\mathrm{GHz}$、n78：$3.3\text{--}3.8\,\mathrm{GHz}$、n79：$4.4\text{--}5.0\,\mathrm{GHz}$）与高频毫米波段（FR2，如 n257/n258/n260/n261：$24.25\text{--}40\,\mathrm{GHz}$）。

为在同一空口框架下适配低频宏覆盖与毫米波超大带宽场景，5G NR 引入**可扩展参数集 Scalable Numerology**，支持按 $2^\mu$ 倍率缩放的子载波间隔（SCS）：

$$
\Delta f = 2^\mu \times 15\,\mathrm{kHz} \in \{15, 30, 60, 120\,\mathrm{kHz}\}\;(\text{数据信道}).
$$

![alt text](<./attachments/lecture-5-ii/nr-scalable-numerology.png>)

- $15\,\mathrm{kHz}$：面向低频广域宏覆盖（$10\text{--}20\,\mathrm{MHz}$ 带宽）；
- $30\,\mathrm{kHz}$：面向 Sub-6 GHz 中频宏站/微站（$100\,\mathrm{MHz}$ 带宽）；
- $60\,\mathrm{kHz}$：面向室内热点（$200\,\mathrm{MHz}$ 带宽）；
- $120\,\mathrm{kHz}$：面向毫米波（$400\,\mathrm{MHz}$ 带宽），以更宽的子载波间隔抵抗高频相位噪声与多普勒频移，同时利用 $2^\mu$ 缩放保持 FFT 硬件处理高效性。

在毫米波高频段（如 $28\,\mathrm{GHz}$），自由空间路径损耗比 $2.8\,\mathrm{GHz}$ 高出约 $20\,\mathrm{dB}$，单宽波束覆盖严重缩水。5G NR 引入全维 MIMO（FD-MIMO）与**多波束操作 Multi-Beam Operation**，通过多支窄波束时分扫描（Beam Sweeping）弥补高频链路损耗并实现全小区覆盖：

![alt text](<./attachments/lecture-5-ii/nr-single-vs-multi-beam.png>)

完整的 5G 波束管理包含三项闭环过程：**波束测量与上报**（终端评估多组收发波束对完成初始选择与精细跟踪）、**波束指示**（网络指示上下行控制/数据与参考信号的波束方向）以及**波束失败恢复**（毫米波被遮挡时的低时延快速重选机制）。

---

### 5-10-2 5G 信道编码与 B5G 非地面网络 5G Coding and B5G Non-Terrestrial Networks

物理层信道编码方面，5G NR 在高速数据共享信道采用支持双基图（Base Graph 1 适配长码高码率，Base Graph 2 适配短码低码率）的 **LDPC 码**，在控制信道采用 **Polar 码**，兼顾高吞吐并行译码与短码高可靠译码性能。

面向 B5G（Beyond 5G）与 6G 的全球立体泛在覆盖，3GPP TR 38.811 定义了**非地面网络 Non-Terrestrial Networks, NTN**，将地球静止轨道卫星（GEO，高度 $35786\,\mathrm{km}$，波束覆盖 $200\text{--}1000\,\mathrm{km}$）、中低轨非静止卫星（Non-GEO：LEO $600\text{--}1500\,\mathrm{km}$、MEO $7000\text{--}20000\,\mathrm{km}$，波束覆盖 $100\text{--}500\,\mathrm{km}$）及高空平台（Aerial/HAPS，高度 $8\text{--}50\,\mathrm{km}$，波束覆盖 $5\text{--}200\,\mathrm{km}$）融入 5G 体系。

![alt text](<./attachments/lecture-5-ii/b5g-ntn-architecture.png>)

NTN 分为两种载荷架构：
- **透明转发架构 Transparent (Bent-Pipe)**：卫星或 HAPS 仅作射频变频与放大转发，5G gNB 位于地面信关站之后；
- **非透明 / 星上再生架构 Non-Transparent (On-Board Processor)**：卫星或 HAPS 直接集成星上基站（gNB）处理能力，经星地馈电链路直连地面 5G 核心网（5G CN），降低往返时延并支持星间路由。

## 5-11 本讲小结 Summary

| 内容 | 核心结论 / 参数 | 备注 |
| --- | --- | --- |
| 信道分配与 ACI | FCA（预固定，易阻塞）vs DCA（动态池，高效率）；ACI 通过滤波、非相邻频率分配与功控抑制 | 功控消除上下行远近效应并延长终端续航 |
| 越区切换策略 | 硬切换余量 $\Delta = P_{\text{th}} - P_{\min}$；伞状小区分离高低速用户 | 硬切换（先断后通，GSM）；软切换（先通后断，CDMA） |
| 架构演进 | 2G GSM（CS：BTS-BSC-MSC）$\to$ 3G（CS+PS）$\to$ 4G EPS（全 IP 扁平化：eNodeB + EPC） | EPC 控制面（MME/HSS）与用户面（S-GW/P-GW）分离 |
| 4G LTE-A 空口 | $10\,\mathrm{ms}$ 帧、$1\,\mathrm{ms}$ 子帧、$12$ 子载波 $\times 7$ 符号 $= 1$ RB | 小区搜索（PSS/SSS/PBCH）、4 步竞争随机接入、RRC 切换与寻呼 |
| 5G NR 核心特征 | FR1 + FR2 毫米波；可扩展子载波间隔 $2^\mu \times 15\,\mathrm{kHz}$；多波束管理；LDPC + Polar 编码 | 高频多窄波束补偿 $20\,\mathrm{dB}$ 路径损耗 |
| B5G / 6G NTN | GEO / Non-GEO（LEO/MEO） / HAPS 透明弯管与星上再生架构 | 构建空天地一体化广域覆盖网络 |
