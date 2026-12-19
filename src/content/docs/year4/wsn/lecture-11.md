---
title: '11 网络层：分层、地理与 QoS 路由'
titleEn: 'Network Layer: Hierarchical, Geographical and QoS Routing'
description: 'LEACH 的轮次与簇头选举，PEGASIS 链式结构，TEEN 的硬阈值与软阈值及 APTEEN，MECN 的中继区域与 SMECN，可行区域与贪心转发度量，基于距离和接收率的黑名单，PRR×距离，知识范围与 PRADA，SAR、最小代价路径转发与 SPEED。'
order: 8
tocMaxDepth: 3
---

## 11-1 分层路由 Hierarchical Protocols

### 11-1-1 分簇思想 Clustering

分层路由把节点分成若干**簇 Cluster**，簇成员之间的本地交互由**簇头 Cluster Head** 控制。簇头对数据进行聚合与融合以节省能量，簇头之间还可以再组成一层簇，然后到达汇聚节点。代表协议有：

1. **低能耗自适应分簇层次 Low-Energy Adaptive Clustering Hierarchy, LEACH**；
2. **传感器信息系统中的高能效收集 Power-Efficient Gathering in Sensor Information Systems, PEGASIS**；
3. **阈值敏感的高能效传感器网络 Threshold-Sensitive Energy-Efficient Sensor Network, TEEN**；
4. **自适应周期性阈值敏感的高能效传感器网络 Adaptive Periodic TEEN, APTEEN**。

![](./attachments/lecture-11/cluster-hierarchy.svg)

---

### 11-1-2 LEACH 的轮次结构 Rounds in LEACH

LEACH 的目标是动态选择传感器节点作为簇头并形成簇。簇内通信都发往簇头，由簇头聚合后直接与汇聚节点通信。LEACH 还动态轮换簇头角色，使与汇聚节点通信的高能耗分摊到网络中所有节点。

LEACH 按**轮 Round** 运行，每轮分为两个阶段：

1. **建立阶段 Setup Phase**：广告、簇建立、调度生成；
2. **稳态阶段 Steady State Phase**：簇成员与簇头之间进行数据通信。

稳态阶段比建立阶段长得多，以减少开销。

---

### 11-1-3 LEACH 的建立阶段 Setup Phase

**广告阶段 Advertisement**。每个节点在 $0$ 到 $1$ 之间选取一个随机数，小于阈值 $T(n)$ 就成为簇头。选出的簇头向邻居广播自己是新簇头。节点收到广告后确定自己所属的簇：只收到一个簇头的广告，就自动加入该簇；收到多个簇头的广告，就选择信号强度最高的簇头，以保证簇成员与簇头之间的信道质量。

> [!NOTE] LEACH 簇头选举阈值
> [LEACH 原论文](https://pdos.csail.mit.edu/archive/decouto/papers/heinzelman00.pdf#page=8)中，设期望的簇头比例为 $P$，$1/P$ 为整数，轮次 $r$ 从 $0$ 开始。每 $1/P$ 轮为一个周期，$G$ 为本周期内尚未当过簇头的节点集合，则
>
> $$
> T(n) =
> \begin{cases}
> \dfrac{P}{1 - P\left(r \bmod \dfrac{1}{P}\right)}, & n \in G,\\[2ex]
> 0, & \text{otherwise}.
> \end{cases}
> $$
>
> 一个周期 $1/P$ 轮内，阈值随轮次逐渐增大，到最后一轮变为 $1$，保证每个节点在周期内恰好当一次簇头。

**簇建立阶段 Cluster Setup**。广告阶段结束后，节点通知所选簇头自己将成为其成员。

**调度生成阶段 Schedule Creation**。簇头按**时分多址 Time Division Multiple Access, TDMA** 为每个成员分配发送时隙，这一调度在整个稳态阶段沿用。

---

### 11-1-4 LEACH 的稳态阶段 Steady State Phase

节点开始感知并把数据发给簇头，簇头聚合簇内数据后发给汇聚节点。

- 只有簇头始终处于活跃状态；
- 簇成员只在分配给自己的时隙和建立阶段活跃，普通节点的能耗大幅降低；
- 稳态阶段结束后网络重新进入建立阶段，开始新一轮簇头选举，簇头任务的能耗因此在节点间均匀分摊。

![](./attachments/lecture-11/leach-clusters.svg)

---

### 11-1-5 PEGASIS

PEGASIS 用节点**链 Chain** 代替簇，以消除 LEACH 中分簇带来的开销。

- 链按贪心算法构造，每次把离当前链尾最近、尚未入链的节点接到链尾；
- 假设节点拥有网络的全局知识，构造从离汇聚节点最远的节点开始；
- 节点不维护簇的组成和成员关系，只记录链中的前一个和后一个邻居。

节点轮流担任**链首 Chain Leader**。本轮链首通过令牌控制通信顺序，数据从链的两端逐跳聚合到链首，再由链首发往汇聚节点。

![](./attachments/lecture-11/pegasis-chain.svg)

| 方面 | 结果 |
| --- | --- |
| 能耗 | 链式通信的开销远小于分簇，能耗低于 LEACH |
| 时延 | 数据必须沿链顺序传输，链首收齐所有消息后才与汇聚节点通信，时延显著 |
| 准确性 | 链上所有信息要聚合成一个包，可能导致发往汇聚节点的信息不准确 |

---

### 11-1-6 TEEN 与 APTEEN

LEACH 和 PEGASIS 支持节点周期性向汇聚节点报告的应用，用聚合技术减少来自多个节点的信息量，对事件驱动应用的响应可能不够及时。**TEEN** 通过应用设定的阈值决定何时上报观测值。

TEEN 把节点组织成多级层次。节点先把数据发给簇头，簇头聚合后发给更高一级的簇头，直到到达基站。簇头在簇内定期轮换，使能耗分布均匀。

![](./attachments/lecture-11/teen-hierarchy.svg)

TEEN 用两个阈值实现事件驱动通信：

| 阈值 | 作用 |
| --- | --- |
| **硬阈值 Hard Threshold, HT** | 节点持续感知。本轮首次达到 HT 时，向簇头发送读数，并把它存为 $SV$ |
| **软阈值 Soft Threshold, ST** | 后续读数 $x$ 满足 $x>\mathrm{HT}$ 且 $\lvert x-SV\rvert\ge\mathrm{ST}$ 时才发送，发送后用 $x$ 更新 $SV$ |

[TEEN 的软阈值](https://doi.org/10.1109/IPDPS.2001.925197)以**上次发送值**为基准。即使相邻两次采样只变化一点，累计变化达到 ST 时也能触发上报。

TEEN 在阈值条件一直不满足时可能长期没有报告。**APTEEN** 在簇内采用 TDMA，除阈值触发外，还规定两次上报的最大间隔。即使没有新事件，节点也要在间隔到期时上报。

:::stem[L11-E1]
某 TEEN 节点的硬阈值为 $50\,^{\circ}\mathrm{C}$，软阈值为 $2\,^{\circ}\mathrm{C}$。依次测得温度 $48$、$51$、$52$、$54.5$、$55$、$49\,^{\circ}\mathrm{C}$。哪些读数会被发送？
:::

:::solution
节点首次发送 $51\,^{\circ}\mathrm{C}$ 后，$52\,^{\circ}\mathrm{C}$ 未触发上报，所以判断 $54.5\,^{\circ}\mathrm{C}$ 时仍与 $51\,^{\circ}\mathrm{C}$ 比较。

| 读数 | 是否超过 HT | 与上次发送值之差 | 发送 |
| --- | --- | --- | --- |
| $48$ | 否 | — | 否 |
| $51$ | 是 | 首次超过 HT | 是 |
| $52$ | 是 | $1 < 2$ | 否 |
| $54.5$ | 是 | $3.5 > 2$ | 是 |
| $55$ | 是 | $0.5 < 2$ | 否 |
| $49$ | 否 | — | 否 |

六次读数中只发送 $51$ 和 $54.5$ 两次。
:::

---

### 11-1-7 分层路由的评价 Evaluation of Hierarchical Routing

**优点**：

- 通信限制在簇内，只有簇头与网络通信，可扩展性更高；
- 动态分簇比平面拓扑的能量效率更高；
- 在节点大多休眠的事件驱动 WSN 中，簇头可以让大部分传感器进入休眠，进一步降低能耗；
- 大部分智能交给少数簇头，其余节点只执行简单任务，网络整体寿命延长。

**缺点**：

- 分簇协议严重依赖簇头，簇头失效带来鲁棒性问题；
- 分簇需要额外信令，簇头频繁更换时开销增加；
- 需要权衡簇头增加的能耗与分簇的开销；
- 簇间通信仍是许多分层协议的难题。通常假设簇头用较大的发射功率直接与汇聚节点通信，这在单跳无法到达汇聚节点的超大规模网络中不可行。

## 11-2 地理路由 Geographical Routing

### 11-2-1 位置信息与路由 Location Information and Routing

WSN 的许多应用关心环境中的物理现象，需要把传感器观测与节点位置关联起来，位置信息必不可少。可以在节点的嵌入式板上集成 GPS 提供位置，但 GPS 主要用于能量充足的静止节点，能量有限的节点使用 GPS 有困难。

既然多数应用都需要并且通常已经掌握位置信息，自然可以把它也用于路由。**地理路由协议 Geographical Routing Protocols** 利用每个节点的位置信息提供高效、可扩展的路由。WSN 中的目的地（汇聚节点）通常是固定的，可以用目的地的位置制定本地规则，把数据逐步送向该位置。

---

### 11-2-2 MECN 的最小能量子图 Minimum Energy Subgraph in MECN

**最小能量通信网络 Minimum Energy Communication Network, MECN** 为给定的通信网络计算一个高能效子网，使任意两节点之间的通信能耗最小。

起点是网络图 $G$，每个顶点代表一个节点，边连接可以相互通信的两个节点。两节点之间的发射功率为

$$
p(A, B) = \kappa\,d(A, B)^n,
\qquad
n \ge 2,
$$

其中 $\kappa$ 为常数，$d(A, B)$ 为距离。发射功率随距离的 $n$ 次方增长，A 能直接与 B 通信，但经 C 中继可能节能得多。

MECN 由 $G$ 导出子图 $G'$。$G'$ 包含 $G$ 的全部节点但边更少，某节点能直接通信的节点数减少；$G$ 中相连的两个节点在 $G'$ 中可能经其他节点相连。节点 A 向 $G'$ 中所有邻居发送数据所需的能量，少于向 $G$ 中所有邻居发送所需的能量。

![](./attachments/lecture-11/mecn-comparison.svg)

两节点间的路径记为 $r = (A_0, A_1, \ldots, A_k)$，其中每对 $(A_i, A_{i+1})$ 都是 $G' = (V, E)$ 中的边，路径长度为 $k$。路径的总功耗为

$$
\boxed{
C(r) = \sum_{i=0}^{k-1}\left[p(A_i, A_{i+1}) + c\right],
}
$$

其中 $c$ 是接收数据所需的功率。各跳传输时间相同时，最小化这个和就等价于最小化总能耗。若对 $G$ 中任意一对可达节点，$G'$ 都保留了它们之间至少一条原图中的最小能量路径，则称 $G'$ 具有**最小能量性质 Minimum Energy Property**。

---

### 11-2-3 中继区域 Relay Region

给定发送节点 A 和中继节点 C，**中继区域 Relay Region** 由经 C 转发比 A 直接发送更节能的所有目的位置组成。图中的 B、D、E 都在该区域内，因此 A 向它们发送数据时可以用 C 作中继。

![](./attachments/lecture-11/relay-region.png)

:::stem[L11-E2]
取 $\kappa = 1$，$n = 2$，接收功率 $c = 20$（任意功率单位）。A 与 B 相距 $d$，中继节点 C 位于 A、B 连线的中点。分别就 $d = 10\,\mathrm{m}$ 和 $d = 6\,\mathrm{m}$ 判断是否应经 C 中继。
:::

:::solution
直接发送有一段链路，经 C 中继有两段链路，每段都要计入接收功率：

$$
C_{\mathrm{direct}} = d^2 + c,
\qquad
C_{\mathrm{relay}} = 2\left[\left(\frac{d}{2}\right)^2 + c\right] = \frac{d^2}{2} + 2c.
$$

$d = 10\,\mathrm{m}$：$C_{\mathrm{direct}} = 120$，$C_{\mathrm{relay}} = 50 + 40 = 90$，中继更省。

$d = 6\,\mathrm{m}$：$C_{\mathrm{direct}} = 56$，$C_{\mathrm{relay}} = 18 + 40 = 58$，直接发送更省。

两者相等时 $d^2/2 = c$，即 $d = \sqrt{2c} \approx 6.3\,\mathrm{m}$。距离较短时，多一次接收的固定代价超过了发射功率的节省，B 不在 A、C 的中继区域内。
:::

---

### 11-2-4 SMECN

**小型 MECN Small MECN, SMECN** 利用中继区域剔除冗余直连边，保留最小能量性质。搜索区域为圆形时，[SMECN 原论文定理 IV.4](https://www.cs.cornell.edu/home/halpern/papers/icc01.pdf)证明了所得图是 MECN 所得图的子图。若障碍物使搜索区域不规则，就不能直接套用这一结论。

---

### 11-2-5 地理转发与可行区域 Geographical Forwarding and the Feasible Region

无线信道容易失效、出错，MECN 或 SMECN 构造的网络图可能频繁变化，需要频繁交换消息重建图。与其付出开销构造网络图，不如制定全网节点都遵守的本地转发规则。能耗也未必是建立路由的唯一重要指标。本地转发方案主要分为两类：

1. **基于距离的转发 Distance-Based Forwarding**，只使用距离信息；
2. **基于接收的转发 Reception-Based Forwarding**，把信道状态也纳入路由决策。

源节点 A 要经传输范围内的某个邻居把包转发给汇聚节点。若要求每跳都缩短到汇聚节点的距离，可以把 A 的传输范围分成两个区域。

| 区域 | 定义 |
| --- | --- |
| **不可行区域 Infeasible Region** | 其中的邻居到汇聚节点的距离大于或等于 A 到汇聚节点的距离 |
| **可行区域 Feasible Region** | 其中的邻居比 A 离汇聚节点更近，称为可行节点 |

![](./attachments/lecture-11/feasible-region.png)

每一跳都严格缩短到目的地的距离，就不会形成环路。若没有可行邻居，贪心转发会停在局部最优点，即使网络中仍有绕行路径。

---

### 11-2-6 贪心转发 Greedy Forwarding

**贪心转发 Greedy Forwarding** 中，A 选择朝向目的地的可行节点，有四种选择度量：

| 度量 | 规则 | 图中选中 |
| --- | --- | --- |
| **半径内最远推进 Most Forward within Radius, MFR** | 在源–目的地连线上推进最多的节点 | M |
| **最近前向推进 Nearest Forward Progress, NFP** | 离源最近、且比源更靠近目的地的节点 | N |
| **贪心路由方案 Greedy Routing Scheme, GRS** | 离目的地最近的节点 | G |
| **罗盘度量 Compass** | 从 A 指向邻居的方向与从 A 指向目的地的方向夹角最小的节点 | C |

![](./attachments/lecture-11/greedy-forwarding.png)

选择离目的地最近的邻居有机会减少跳数，但较长的链路可能需要更多重传。无线多跳路由还要考虑信道质量。

---

### 11-2-7 黑名单与 PRR×距离 Blacklisting and PRR×Distance

**基于距离的黑名单 Distance-Based Blacklisting**。为减轻信道质量下降的影响，可以把位于传输范围边缘的节点列入黑名单。例如传输范围为 $100\,\mathrm{m}$、黑名单阈值为 $20\%$ 时，源节点只选择 $80\,\mathrm{m}$ 以内的节点。

![](./attachments/lecture-11/distance-blacklisting.png)

**基于接收的黑名单 Reception-Based Blacklisting**。两节点之间的距离与信道质量没有直接对应关系，基于距离的黑名单不一定能避开低质量节点。

- **绝对接收黑名单 Absolute Reception-Based Blacklisting**：每个节点跟踪与各邻居之间的**包接收率 Packet Reception Rate, PRR** 并与邻居交换。发送时只在 PRR 高于阈值的可行节点中选下一跳。若没有邻居满足阈值，网络可能断连。
- **相对接收黑名单 Relative Reception-Based Blacklisting**：按 PRR 对邻居排序，根据阈值把 PRR 最差的一定比例的节点列入黑名单，能根据每个节点的邻居情况自适应调整。
- **最佳接收邻居算法 Best Reception Neighbour**：下一跳选可行邻居中 PRR 最高的节点。

**最佳 PRR×距离 Best PRR×Distance**。只依赖 PRR 的转发机制时延较大，最佳接收邻居算法倾向于选离源最近的节点，包要经过更多跳才能到达目的地。PRR×距离算法在 PRR 与距离之间折中。

![](./attachments/lecture-11/reception-progress.png)

:::stem[L11-E3]
A 有三个可行邻居，它们向汇聚节点推进的距离和 PRR 如下。分别按 GRS（推进最远）、最佳接收邻居和最佳 PRR×距离选择下一跳。

| 邻居 | 推进距离 | PRR |
| --- | --- | --- |
| P | $80\,\mathrm{m}$ | $0.30$ |
| Q | $60\,\mathrm{m}$ | $0.70$ |
| R | $30\,\mathrm{m}$ | $0.95$ |
:::

:::solution
- GRS 只看推进距离，选 P，但 $70\%$ 的包会丢失，需要大量重传。
- 最佳接收邻居只看 PRR，选 R，每跳只推进 $30\,\mathrm{m}$，跳数多、时延大。
- PRR×距离：P 为 $80\times0.30 = 24$，Q 为 $60\times0.70 = 42$，R 为 $30\times0.95 = 28.5$，选 Q。

PRR×距离可以理解为每次发送的期望推进距离，Q 在可靠性与推进速度之间取得了最好的折中。
:::

---

### 11-2-8 知识范围与 PRADA Knowledge Range and PRADA

地理路由需要邻居信息（距离、PRR 等）来选择下一跳，收集这些信息代价不小，而邻居信息只给出网络的局部视图。节点若掌握全网知识，可以找到通往目的地的最优路径，但 WSN 密度高、代价大，实际上不可能收集全局信息。地理路由协议因此要在有限视图（节点邻居的信息）下做决策。

下图中，实线表示已知全网拓扑时的最优路由，虚线表示每个节点只知道一跳邻居位置时得到的路由。拓扑知识有限时，路由偏离最优；节点掌握的拓扑知识越多，决策越准确，偏差越小，但获取更多拓扑知识需要消耗更多能量。

![](./attachments/lecture-11/knowledge-range.svg)

**基于探测的知识范围分布式调整协议 Probe-Based Distributed Protocol for Knowledge Range Adjustment, PRADA** 利用这一权衡：节点要获得更大范围的拓扑知识，就得用更大的发射功率扩大传输范围，获取知识的代价随之增加；知识越多，路由越接近最优，数据传递的能耗越低。

PRADA 基于一种称为**部分拓扑知识转发 Partial Topology Knowledge Forwarding, PTKF** 的集中式方案。PTKF 同时最小化数据通信的能耗和获取拓扑信息的代价：每个节点以能耗为链路代价，用加权最短路径算法构造路由，选出下一跳后，由下一跳根据自己的拓扑知识重新计算路由。PTKF 寻找各节点知识范围的最优取值组合，使总能耗最小。

---

### 11-2-9 地理路由的评价 Evaluation of Geographical Routing

**优点**：路由决策利用本地位置信息，不需要显式构造路由表；邻居信息由节点的物理位置隐式推断，协议可扩展；根据本地信息选择下一跳，复杂度低。

**缺点**：

- 性能依赖准确的位置信息，定位误差会导致路由错误；
- GPS 对某些应用来说成本太高，功耗和尺寸也可能不合适；
- 节点容易失效，可能部署在恶劣环境中，GPS 或定位装置损坏后，依赖它的节点就无法工作。

## 11-3 基于 QoS 的路由 QoS-Based Routing

### 11-3-1 SAR

前面许多路由协议只关注能耗。能耗虽是 WSN 最重要的性能指标之一，但不是唯一的。多媒体通信等应用还要求在协议设计中考虑吞吐量、时延和抖动，在保证能量效率的同时满足 QoS 要求。

**顺序分配路由 Sequential Assignment Routing, SAR** 是一种考虑 QoS 要求的表驱动多路径方法。它的目标是建立多棵树，每棵树的根是汇聚节点的某个单跳邻居。树从汇聚节点向外生长，避开 QoS 很差（吞吐量低、时延高）或能量储备很低的节点，从而为网络中任意节点建立多条通往汇聚节点的路径。

![](./attachments/lecture-11/sar-trees.svg)

每个节点为通往汇聚节点的每条路径记录两个参数：

1. **能量资源**：假设节点独占该路径，估计它能发送的最大包数；
2. **可加 QoS 度量 Additive QoS Metric**：度量值越高，QoS 越差。

加权 QoS 度量为路径的可加 QoS 度量与包优先级权重的乘积。SAR 在各路径能量有限的条件下，力求降低网络生命周期内所有包的平均加权代价，优先把高质量路径留给高优先级包。

---

### 11-3-2 最小代价路径转发 Minimum Cost Path Forwarding

**最小代价路径转发 Minimum Cost Path Forwarding** 给每条链路指定代价，可综合考虑时延、吞吐量和能耗。每个节点只记录自己到汇聚节点的最小代价，这些值共同构成**代价场 Cost Field**。判断能否经某个邻居转发时，还要计入到该邻居的链路代价。

**代价场建立阶段 Cost Field Establishment**，确定任意节点到汇聚节点的最小代价：

1. 汇聚节点广播初始代价为 $0$ 的 ADV 消息，其他节点的初始代价为 $\infty$。
2. 节点 $j$ 收到节点 $i$ 的 ADV 后，用经 $i$ 的候选代价更新本地记录。

$$
L_j \leftarrow \min\{L_j,\ L_i + C_{j,i}\}.
$$

其中 $L_i$ 是节点 $i$ 到汇聚节点的代价，$C_{j,i}$ 是 $j$ 到 $i$ 的链路代价。

3. 仅当 $L_j$ 降低时，节点才将退避定时器设为 $\gamma C_{j,i}$，其中 $\gamma$ 为正常数。退避期间若发现更优路径，就按新路径的**单跳链路代价**重设定时器。到期时广播当前的 $L_j$。

在 ADV 可靠送达且其他时延可忽略的条件下，沿路径累加的退避时间与路径总代价成正比。代价低的节点先广播，每个节点只需广播一次 ADV，推导见[原论文第 3.3 节](https://irl.cs.ucla.edu/data/files/papers/ye2001minimum.pdf#page=3)。

**代价路径转发阶段 Cost Path Forwarding**：

1. 源节点广播数据消息，初始**预算 Budget** 等于源到汇聚节点的最小代价。
2. 节点 $j$ 收到 $i$ 发来的消息，设剩余预算为 $B$。若 $C_{i,j}+L_j>B$，则丢弃该消息。
3. 允许转发时，先扣除刚经过的链路代价 $C_{i,j}$，再带着剩余预算 $B-C_{i,j}$ 广播，直至到达汇聚节点。

消息不需要特定的路由信息、邻居信息或节点 ID 就能沿最小代价路由传递，每个包都以广播发出，不指定下一跳，下一跳由预算比较的结果自然产生。

:::stem[L11-E4]
节点 A 到汇聚节点的最小代价为 $L_A = 0.5$，链路代价 $C_{B,A} = 1.5$，$C_{C,A} = 4$，$C_{C,B} = 1$。

1. 描述代价场建立过程，求 B、C 的最小代价；
2. C 有包要发，A 和 B 收到后是否转发？
:::

:::solution
1. A 广播 ADV。B 算得 $L_B = 0.5 + 1.5 = 2$，退避 $1.5\gamma$。C 算得 $L_C = 0.5 + 4 = 4.5$，退避 $4\gamma$。B 先广播代价为 $2$ 的 ADV。C 发现经 B 的代价 $2 + 1 = 3 < 4.5$，把 $L_C$ 更新为 $3$，再退避 $\gamma C_{C,B}=\gamma$ 后广播。最终 $L_B = 2$，$L_C = 3$。
2. C 广播消息，预算为 $3$。A 直接收到时，$4+0.5>3$，不转发。B 收到时，$1+2=3$，扣去 $1$ 后以预算 $2$ 转发。此时 A 再收到消息，$1.5+0.5=2$，可以用剩下的 $0.5$ 送达汇聚节点。
:::

![](./attachments/lecture-11/min-cost-field.svg)

:::stem[L11-E5]
$L_X = 0.5$，$C_{Y,X} = 2.7$，$C_{Z,X} = 3.5$，$C_{Z,Y} = 2$。从 Z 到汇聚节点的最小代价转发路径是 Z-X-Sink 还是 Z-Y-X-Sink？
:::

:::solution
Z-X-Sink：

$$
L_Z = L_X + C_{Z,X} = 0.5 + 3.5 = 4.
$$

Z-Y-X-Sink：

$$
L_Y = L_X + C_{Y,X} = 0.5 + 2.7 = 3.2,
\qquad
L_Z = L_Y + C_{Z,Y} = 3.2 + 2 = 5.2.
$$

$4 < 5.2$，Z 选择 Z-X-Sink。
:::

![](./attachments/lecture-11/min-cost-example.svg)

---

### 11-3-3 SPEED

无线多跳网络中的端到端时延取决于逐跳时延和包要推进的距离。**SPEED** 通过维持目标传递**速度 Speed**，使端到端时延与源到目的地的距离近似成正比。它提供软实时服务，个别包仍可能超时。

SPEED 由几个部分组成：

- **邻居信标交换协议**周期性运行，在邻居间交换位置信息；
- 每个节点建立邻居表，字段包括 NeighborID、Position、SendToDelay 和 ExpireTime。SendToDelay 是到该邻居的估计时延；ExpireTime 控制表项的过期时间，没有更新时删除该表项。

时延估计在发送方完成。每向某邻居发送一个包，发送方记录从包放入队列到收到该邻居 ACK 的时间；接收方在 ACK 中告知自己处理 ACK 所用的时间，从估计值中扣除。向同一邻居发送多个包时，邻居表中保存时延估计的滑动平均。

**无状态非确定性地理转发 Stateless Nondeterministic Geographic Forwarding, SNGF** 用每跳向目的地推进的距离除以 SendToDelay 来估计速度，优先选择达到目标速度的邻居。

---

### 11-3-4 QoS 路由的评价 Evaluation of QoS-Based Routing

基于 QoS 的路由在能耗之外还考虑其他度量，使 WSN 能支持更复杂的应用。然而提供额外保证会增加能耗、缩短网络寿命，需要根据应用需求仔细权衡额外能力与其代价。

## 11-4 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| LEACH | 按轮运行；随机数 $< T(n)$ 成为簇头；TDMA 调度 | 簇头轮换使能耗均匀 |
| PEGASIS | 贪心构链，令牌控制顺序，链首汇总 | 能耗低于 LEACH，时延大 |
| TEEN | 首次达到 HT 上报，随后高于 HT 且与上次发送值的差达到 ST 才再发 | APTEEN 限制最长报告间隔 |
| MECN | $p(A,B) = \kappa d^n$，$C(r) = \sum_{i=0}^{k-1}[p(A_i,A_{i+1}) + c]$ | 中继区域；SMECN 考虑障碍物 |
| 可行区域 | 只在比源更靠近汇聚节点的邻居中选下一跳 | 避免环路 |
| 贪心度量 | MFR、NFP、GRS、Compass | 远节点信道差 |
| 黑名单 | 距离阈值、绝对 / 相对 PRR、最佳接收邻居 | PRR×距离兼顾两者 |
| PRADA | 知识范围越大路由越优，获取代价越高 | 基于 PTKF |
| SAR | 多棵树，路径能量与可加 QoS 度量 | 高优先级走高 QoS 路径 |
| 最小代价转发 | 经 $i$ 的代价为 $L_i + C_{j,i}$，退避 $\gamma C_{j,i}$ | 逐跳扣减预算 |
| SPEED | SendToDelay，SNGF | 目标推进速度，软实时 |
