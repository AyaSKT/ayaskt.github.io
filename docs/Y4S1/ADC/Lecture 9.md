---
lastUpdated: 2026-11-04T22:58:31+08:00
---

# 9 Introduction to Radio Access Networks

<LyricCover
  image="Lecture 9.attachments/1793871863182.jpg"
  title="シャルル(Cover)"
  artist="25時、ナイトコードで。"
  lang="ja"
  qq-url="https://y.qq.com/n/ryqq/songDetail/004T0fSJ2vxROI"
  netease-url="https://music.163.com/song?id=1935705479"
>
  <LyricLine
    original="愛(あい)を謳(うた)って謳って雲(くも)の上(うえ)"
    translation="将爱歌颂吧 歌颂吧 云层之上"
  />
  <LyricLine
    original="濁(にご)りきっては見(み)えないや 嫌(いや) 嫌"
    translation="越发浑浊 模糊不清 讨厌 讨厌"
  />
</LyricCover>

## 章节目录

- [9-1 移动网络架构与核心网 Mobile Network Architecture and Core Network](#_9-1-移动网络架构与核心网-mobile-network-architecture-and-core-network)
  - [9-1-1 端到端网络组成与核心网演进 End-to-End Composition and 5GC](#_9-1-1-端到端网络组成与核心网演进-end-to-end-composition-and-5gc)
  - [9-1-2 5G 核心网功能与用户数据通路 5GC Functions and User Data Path](#_9-1-2-5g-核心网功能与用户数据通路-5gc-functions-and-user-data-path)
- [9-2 无线接入网的作用与职责 Role and Functions of the RAN](#_9-2-无线接入网的作用与职责-role-and-functions-of-the-ran)
  - [9-2-1 无线资源管理与调度 HARQ RRM, Scheduling and HARQ](#_9-2-1-无线资源管理与调度-harq-rrm-scheduling-and-harq)
  - [9-2-2 移动性、QoS 与评价指标 Mobility, QoS and RAN Metrics](#_9-2-2-移动性、qos-与评价指标-mobility-qos-and-ran-metrics)
- [9-3 基站组成与协议分层 Base Station Components and Protocol Layers](#_9-3-基站组成与协议分层-base-station-components-and-protocol-layers)
  - [9-3-1 基站硬件与小区层级 Base Station Hardware and Cell Hierarchy](#_9-3-1-基站硬件与小区层级-base-station-hardware-and-cell-hierarchy)
  - [9-3-2 无线接入网协议栈 RAN Protocol Stack](#_9-3-2-无线接入网协议栈-ran-protocol-stack)
- [9-4 无线接入网架构演进 RAN Architecture Evolution](#_9-4-无线接入网架构演进-ran-architecture-evolution)
  - [9-4-1 传统 RAN、分布式与集中式 RAN Traditional, D-RAN and C-RAN](#_9-4-1-传统-ran、分布式与集中式-ran-traditional-d-ran-and-c-ran)
  - [9-4-2 虚拟化 RAN 与开放式无线接入网 vRAN and Open RAN](#_9-4-2-虚拟化-ran-与开放式无线接入网-vran-and-open-ran)
- [9-5 资源分配与调度 Resource Allocation and Scheduling](#_9-5-资源分配与调度-resource-allocation-and-scheduling)
  - [9-5-1 典型调度策略 Scheduling Strategies](#_9-5-1-典型调度策略-scheduling-strategies)
  - [9-5-2 调度权衡、动态适配与 KPI Trade-offs, Dynamic Allocation and KPIs](#_9-5-2-调度权衡、动态适配与-kpi-trade-offs-dynamic-allocation-and-kpis)
- [9-6 网络能耗优化 Energy Optimisation](#_9-6-网络能耗优化-energy-optimisation)
  - [9-6-1 节能动机、关键手段与智能部署 Motivation, Techniques and AI Deployment](#_9-6-1-节能动机、关键手段与智能部署-motivation-techniques-and-ai-deployment)
- [9-7 本章小结 Summary](#_9-7-本章小结-summary)

## 9-1 移动网络架构与核心网 Mobile Network Architecture and Core Network

### 9-1-1 端到端网络组成与核心网演进 End-to-End Composition and 5GC

前几讲讨论了物理层点对点链路传输、信道编码与多址接入；在实际蜂窝系统中，海量移动终端要稳定接入互联网，还需借助分层的网络基础设施完成接入控制、路由汇聚与移动性管理。

![alt text](<Lecture 9.attachments/l9-network.png>)

移动终端接入外部互联网的完整通路分为三段。**用户设备 User Equipment, UE** 经无线空口接入基站（构成**无线接入网 Radio Access Network, RAN**），再由**核心网 Core Network** 连接至互联网及其他外部网络。

:::: definition 核心网 Core Network
**核心网 Core Network** 位于无线接入网与外部网络之间，承担移动通信系统的控制与汇聚职能，负责会话建立、移动性管理、安全认证与端到端连通性。
::::

为摆脱传统专用硬件网元的刚性束缚、适应多业务敏捷部署需求，5G 核心网（5GC）全面转向软件化与云原生设计，引入三项关键架构特征：

- **服务化架构 Service-Based Architecture, SBA**：将核心网能力拆分为模块化、基于 API 交互的独立网络功能；
- **云原生 Cloud-Native**：面向容器或虚拟机部署设计，支持弹性扩缩容；
- **控制面与用户面分离 Control/User Plane Separation, CUPS**：将信令控制与用户数据转发彻底解耦，使两侧能够独立扩展并提升转发效率。

---

### 9-1-2 5G 核心网功能与用户数据通路 5GC Functions and User Data Path

5G 核心网的主要逻辑功能模块如下：

| 缩写 | 英文全称 | 中文名称 | 核心职责 |
| :---: | --- | --- | --- |
| **AMF** | Access and Mobility Management Function | 接入与移动性管理功能 | 终端注册、移动性管理与切换控制 |
| **SMF** | Session Management Function | 会话管理功能 | IP 会话建立、管理与路由控制 |
| **UPF** | User Plane Function | 用户面功能 | 用户数据包的路由与转发 |
| **AUSF** | Authentication Server Function | 认证服务器功能 | 用户接入认证与身份校验 |
| **UDM** | Unified Data Management | 统一数据管理 | 用户档案与签约数据管理 |
| **PCF** | Policy Control Function | 策略控制功能 | 网络策略与规则下发 |
| **CHF** | Charging Function | 计费功能 | 用户业务计费管理 |

基于 CUPS 架构，终端接入互联网的端到端信令与数据通路按以下五步建立：

1. UE 通过无线空口连接至 5G 基站（**gNB**）；
2. gNB 经 **N2** 接口将接入请求转发至控制面的 AMF；
3. AMF 触发 SMF 建立用户数据会话；
4. SMF 选定合适的 UPF，并经 **N4** 接口下发转发规则；
5. 用户数据流经 **N3** 接口从 gNB 送至 UPF，最终由 UPF 经 **N6** 接口路由至互联网。

其中，控制面信令经由 gNB—AMF—SMF 路径处理，用户面业务流量直接沿 UE—gNB—UPF—Internet 通道转发，互不阻塞。

## 9-2 无线接入网的作用与职责 Role and Functions of the RAN

### 9-2-1 无线资源管理与调度 HARQ RRM, Scheduling and HARQ

核心网并不直接面对时变且资源紧缺的无线空口，终端与核心网之间的无线连接、频谱调度与实时抗衰落控制均由无线接入网承担。

:::: definition 无线接入网 Radio Access Network
**无线接入网 Radio Access Network, RAN** 是位于用户设备与核心网之间的无线接入子系统，负责无线信号收发、频谱资源管理、移动性保障以及上下行数据与信令的双向转发。
::::

RAN 承担无线信号发送与接收、动态资源调度与分配、移动性管理与切换，以及服务质量（QoS）保障与链路自适应四项核心职责。

为在有限无线频谱内兼顾吞吐量与用户体验，RAN 引入了**无线资源管理 Radio Resource Management, RRM**，核心涵盖功率控制、负载均衡与接纳控制。在更细粒度的时间—频率资源块层面，调度器动态为各用户分配时频资源，贯彻公平性、吞吐量与 QoS 策略，并协同**混合自动重传请求（HARQ）**完成出错数据包的快速重传合并。

---

### 9-2-2 移动性、QoS 与评价指标 Mobility, QoS and RAN Metrics

用户移动过程中与基站的相对位置和信道质量持续变化，RAN 的**移动性管理 Mobility Management** 通过实时监测信号质量，触发小区内或跨小区**切换 Handover**，保障业务连接不中断。

不同业务对网络的要求差异显著（例如实时语音对时延敏感，而高清视频对吞吐量敏感）。**服务质量（QoS）处理**将各类应用业务流映射至对应的无线承载，分别施加差异化的优先级、时延与吞吐量保障。

衡量 RAN 运行质量的关键指标包括吞吐量（$\mathrm{Mbps}$）、覆盖面积（$\mathrm{km^2}$）、时延（$\mathrm{ms}$）、切换成功率、频谱与能量效率、资源利用率及连接密度。RAN 不仅直接决定用户对速率、时延和可靠性的主观感知，还占据移动网络资本支出（CAPEX）与运营成本（OPEX）的主要比重。

## 9-3 基站组成与协议分层 Base Station Components and Protocol Layers

### 9-3-1 基站硬件与小区层级 Base Station Hardware and Cell Hierarchy

物理基站主要由两部分构成：

- **射频单元 Radio Unit, RU**：包含射频前端、功率放大器、滤波器与天线，负责空口电磁波辐射与接收；
- **基带单元 Baseband Unit, BBU**：负责数字基带信号处理与协议栈运算。

为匹配不同人口密度与地形环境的覆盖和容量需求，基站按覆盖半径分为三级小区部署形态：

| 小区类型 | 典型覆盖半径 | 适用部署场景 |
| --- | :---: | --- |
| **宏小区 Macro Cell** | $1\text{--}20\,\mathrm{km}$ | 广域连续室外覆盖 |
| **微小区 Micro Cell** | $300\,\mathrm{m}\text{--}2\,\mathrm{km}$ | 城市街区与热点区域补盲扩容 |
| **皮小区 Pico Cell** | $50\text{--}200\,\mathrm{m}$ | 室内场馆、商场与局部高密覆盖 |

---

### 9-3-2 无线接入网协议栈 RAN Protocol Stack

为系统化管理从比特调制到会话加密的复杂流程，RAN 内部按控制面与用户面分离原则划分为清晰的功能协议层：

| 协议层 | 英文全称 | 核心职责 |
| :---: | --- | --- |
| **PHY** | Physical Layer | 调制解调、信道编解码与物理空口传输 |
| **MAC** | Medium Access Control | 资源调度、逻辑信道复用与 HARQ 重传 |
| **RLC** | Radio Link Control | 大包分段与重组、乱序重排、ARQ 重传与流量控制 |
| **PDCP** | Packet Data Convergence Protocol | 安全加密与完整性保护、包头压缩、按序递交 |

在 PDCP 之上，控制面与用户面分别接入各自的上层协议栈：

| 层级（自上而下） | 控制面 Control Plane | 用户面 User Plane |
| :---: | :---: | :---: |
| 顶层 | **NAS**（非接入层） | **IP**（应用/网络层） |
| 适配/控制层 | **RRC**（无线资源控制） | **SDAP**（服务数据适配协议） |
| 公共底层 | PDCP / RLC / MAC / PHY | PDCP / RLC / MAC / PHY |

各上层协议职责如下：

- **非接入层 Non-Access Stratum, NAS**：承载终端与核心网之间的核心网级信令；
- **无线资源控制 Radio Resource Control, RRC**：管控其下全部接入层协议，负责连接控制、无线承载建立、移动性切换与 QoS 配置；
- **服务数据适配协议 Service Data Adaptation Protocol, SDAP**：将核心网的 QoS 流框架映射至无线接入网的数据无线承载。

## 9-4 无线接入网架构演进 RAN Architecture Evolution

### 9-4-1 传统 RAN、分布式与集中式 RAN Traditional, D-RAN and C-RAN

**传统单体 RAN（Traditional Monolithic RAN）**将射频前端与全部基带协议栈（RF—PHY—MAC—RLC—PDCP—RRC）紧耦合在同一厂商的专用一体化基站硬件内。这种架构存在严重的**厂商锁定 Vendor Lock-in**、互操作性差、扩容升级成本高以及新业务部署僵化等瓶颈，推动了基带与射频的解耦演进。

按基带单元（BBU）与远端射频头（RRH）的部署拓扑，解耦架构首先分化为分布式与集中式两类：

| 比较维度 | **分布式 RAN（D-RAN）** | **集中式 RAN（C-RAN）** |
| --- | --- | --- |
| 拓扑结构 | BBU 与 RRH 共址部署，各站经**回传 Backhaul** 直连核心网 | 多站 BBU 集中为基带池（BBU Pool），经**前传 Fronthaul** 连至远端 RRH |
| 主要优势 | 部署简单，无需昂贵前传；BBU 紧邻 RRH，处理时延低 | 共享机房制冷与能耗，运维成本低；便于资源池化扩展；支持**协作多点传输 CoMP** 提升速率与覆盖 |
| 主要局限 | 每站点均需独立机房、供电与制冷，OPEX 高、扩展性受限 | 对前传链路容量与带宽要求极高（昂贵且复杂）；BBU 与 RRH 距离较远引入传输时延 |

---

### 9-4-2 虚拟化 RAN 与开放式无线接入网 vRAN and Open RAN

为进一步消除专用硬件限制，**虚拟化 RAN（Virtualised RAN, vRAN）**利用虚拟机或容器将基带软件与底层通用硬件解耦，实现低成本弹性扩容与**网络切片 Network Slicing**；但其内部接口仍往往由单一厂商私有实现，尚未做到彻底开放。

为彻底打破厂商锁定、引入多厂商互操作与智能化控制，业界进一步提出开放式无线接入网架构。

:::: definition 开放式无线接入网 Open Radio Access Network
**开放式无线接入网 Open RAN（O-RAN）** 将基站逻辑拆分为**集中单元（CU）**、**分布单元（DU）**与**射频单元（RU）**三个模块化组件，通过开放标准化接口互联，支持跨地点灵活部署、多厂商互操作及 AI/ML 智能控制。
::::

三个拆解单元的协议分工与部署位置如下：

- **射频单元 Radio Unit, RU**：承担射频收发与底层物理处理，包含天线、功放、滤波器及射频前端，计算能力有限，贴近天线部署；
- **分布单元 Distributed Unit, DU**：负责高物理层（High-PHY）、MAC 与部分 RLC 功能，承担低时延调度、HARQ 与实时链路控制，通常与 RU 共址或就近部署；
- **集中单元 Centralised Unit, CU**：负责 PDCP、上层 RLC 以及控制面（RRC、SDAP）功能，处理移动性、会话控制与承载建立，常部署于边缘云或数据中心。

![alt text](<Lecture 9.attachments/l9-oran.png>)

上图对比了 5G/NR 中典型的协议功能切分选项（Split 8、Split 7.x、Split 2 及其组合）。其中最右侧的组合切分（Split 7.x 与 Split 2）将基站拆解为 RU、DU、CU 三级，由**前传 Fronthaul** 连接 RU 与 DU、**中传 Midhaul（F1 接口）**连接 DU 与 CU、**回传 Backhaul（NG 接口）**连接 CU 与 5G 核心网（5GC）。

在 O-RAN 智能化管控框架下，主要开放管理与控制接口包括：

- **E2 接口**：连接 O-CU / O-DU 与**近实时无线接入网智能控制器（Near-RT RIC）**，支持运行 **xApp** 以利用 AI/ML 执行近实时无线资源优化；
- **A1 接口**：连接近实时 RIC 与非实时 RIC，下发策略引导与模型更新；
- **O1 接口**：连接 CU、DU、RU 与**服务管理与编排框架（SMO）**，承担配置、性能监测与故障管理。

## 9-5 资源分配与调度 Resource Allocation and Scheduling

### 9-5-1 典型调度策略 Scheduling Strategies

无线空口的时间、频率与功率资源有限，且多用户的业务需求与瞬时信道质量动态变化。如何将这些资源高效分配给不同用户，直接决定网络吞吐量与用户公平性。

:::: definition 资源分配 Resource Allocation
**资源分配 Resource Allocation** 是根据实时业务需求与信道状态，将时间、频率与发射功率等无线资源动态指派给接入用户的控制过程。
::::

三种经典无线调度策略的机制与性能特点对比如下：

| 调度策略 | 资源分配原则 | 性能特点 |
| --- | --- | --- |
| **轮询调度 Round Robin, RR** | 按固定顺序轮流向各用户分配相同机会的资源 | 分配绝对公平，但忽略信道质量差异，系统总吞吐量较低 |
| **最大吞吐量调度 Max Throughput** | 始终优先调度瞬时信道质量最优的用户 | 系统总吞吐量最大化，但信道较差的小区边缘用户可能长期无法获配资源 |
| **比例公平调度 Proportional Fair, PF** | 综合考量用户瞬时可达速率与历史平均速率 | 在总吞吐量与用户公平性之间取得良好折中，为实际蜂窝系统广泛采用 |

> [!NOTE]
> 比例公平调度通常按瞬时速率与历史平均吞吐量之比 $R_i(t) / \bar{R}_i(t)$ 排序。当某用户相对自身平均水平处于信道波峰时优先获配资源，既利用了多用户分集增益，又避免边缘用户长期得不到调度。

---

### 9-5-2 调度权衡、动态适配与 KPI Trade-offs, Dynamic Allocation and KPIs

实际调度器必须在三组核心矛盾中持续权衡：

- 高负载场景下的用户公平性与系统频谱效率；
- 保障小区边缘用户最低体验与追求小区总吞吐量最大化；
- 实时业务（低时延优先）与非实时业务（尽力而为）的优先级分配。

无论传统 RAN 还是 Open RAN，均采用**动态资源分配 Dynamic Resource Allocation**，依据实时性能指标与 AI 预测模型自适应调整调度参数。评价调度与资源分配质量的关键性能指标（KPI）包括每用户吞吐量、小区边缘性能、调度器利用率、资源块效率以及用户公平性。

## 9-6 网络能耗优化 Energy Optimisation

### 9-6-1 节能动机、关键手段与智能部署 Motivation, Techniques and AI Deployment

在移动通信网络整体电力消耗中，无线接入网（RAN）占比可高达 $80\%$。降低 RAN 能耗直接削减运营商 OPEX，同时是构建绿色 ICT 与实现可持续发展的关键环节。

工程中常用的无线节能手段包括：

- **休眠模式 Sleep Modes**：在夜间等低话务时段关闭空闲射频通道或硬件模块；
- **按负载动态启停小区 Load-Based Cell Activation / Deactivation**：根据实时业务负荷自动激活容量补充小区或关停冗余小区；
- **自适应发射功率控制 Adaptive Transmission Power Control**：按覆盖与业务需求动态调节发射功率，避免满功率空耗。

引入人工智能（AI）后，网络可提前预测未来时段的业务流量起伏，驱动能耗感知调度策略在预测低谷期主动缩减或休眠无线资源。实际部署已验证其节能收益，例如 Rakuten 的 Open RAN 试验实现了约 $30\%$ 的节能效果，电信基础设施项目（TIP）在农村场景开展了节能部署实践，密集城区亦广泛探索基于 AI 辅助的休眠调度 xApp。

## 9-7 本章小结 Summary

| 内容 | 核心结论 | 备注 |
| --- | --- | --- |
| 5GC 三大架构特征 | SBA（服务化）、Cloud-Native（云原生）、CUPS（控制面/用户面分离） | 核心网元：AMF、SMF、UPF、AUSF、UDM、PCF、CHF |
| 5G 数据与控制通路 | 控制面：UE–gNB–(N2)–AMF–SMF–(N4)–UPF；用户面：UE–gNB–(N3)–UPF–(N6)–Internet | 控制面与用户面独立扩展 |
| RAN 协议分层 | PHY / MAC / RLC / PDCP；上层控制面为 RRC/NAS，用户面为 SDAP/IP | 小区分宏、微、皮三级覆盖 |
| RAN 架构演进 | 单体 RAN $\to$ D-RAN / C-RAN $\to$ vRAN $\to$ Open RAN（CU/DU/RU） | O-RAN 开放接口：E2（连 Near-RT RIC）、A1、O1 |
| 调度策略对比 | RR（最公平、低吞吐）、Max Throughput（高吞吐、边缘差）、PF（均衡折中） | 兼顾效率、公平与实时性 |
| RAN 节能优化 | RAN 占网络能耗高达 $80\%$；休眠、按载启停、功率自适应 + AI 流量预测 | Rakuten Open RAN 实测节能约 $30\%$ |
