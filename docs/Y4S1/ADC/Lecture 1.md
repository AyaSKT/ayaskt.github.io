---
lastUpdated: 2026-11-03T22:47:32+08:00
---

# 1 Digital Communication System

<LyricCover
  image="Lecture 1.attachments/1793780893664.jpg"
  title="迷星叫"
  artist="MyGO!!!!!"
  lang="ja"
  netease-url="https://music.163.com/song?id=2097485069"
>
  <LyricLine
    original="僕(ぼく)のため"
    translation="为了我自己"
  />
  <LyricLine
    original="それだけ それだけだったんだよ"
    translation="只是如此 就仅仅是如此而已"
  />
</LyricCover>

## 章节目录

- [1-1 通信系统概述 Communication System Overview](#_1-1-通信系统概述-communication-system-overview)
  - [1-1-1 目标与性能维度 Objectives and Performance Dimensions](#_1-1-1-目标与性能维度-objectives-and-performance-dimensions)
  - [1-1-2 基本结构与信道损伤 Basic Structure and Channel Impairments](#_1-1-2-基本结构与信道损伤-basic-structure-and-channel-impairments)
- [1-2 数字通信基础 Fundamentals of Digital Communication](#_1-2-数字通信基础-fundamentals-of-digital-communication)
  - [1-2-1 信息表示与数字化 Information Representation and Digitisation](#_1-2-1-信息表示与数字化-information-representation-and-digitisation)
  - [1-2-2 核心性能指标 Performance Metrics](#_1-2-2-核心性能指标-performance-metrics)
  - [1-2-3 再生机制与优缺点 Regeneration, Advantages and Disadvantages](#_1-2-3-再生机制与优缺点-regeneration-advantages-and-disadvantages)
- [1-3 数字通信系统架构 Digital Communication System Architecture](#_1-3-数字通信系统架构-digital-communication-system-architecture)
  - [1-3-1 收发链路总览 End-to-End Transceiver Chain](#_1-3-1-收发链路总览-end-to-end-transceiver-chain)
  - [1-3-2 信息源与信源编码 Information Source and Source Encoding](#_1-3-2-信息源与信源编码-information-source-and-source-encoding)
  - [1-3-3 信道编码 Channel Coding](#_1-3-3-信道编码-channel-coding)
  - [1-3-4 数字调制与速率关系 Digital Modulation and Rate Relations](#_1-3-4-数字调制与速率关系-digital-modulation-and-rate-relations)
  - [1-3-5 通信信道与接收端处理 Communication Channel and Receiver Processing](#_1-3-5-通信信道与接收端处理-communication-channel-and-receiver-processing)
- [1-4 设计目标与应用权衡 Design Goals and Trade-offs](#_1-4-设计目标与应用权衡-design-goals-and-trade-offs)
  - [1-4-1 指标冲突与工程折中 Conflicting Goals and Engineering Trade-offs](#_1-4-1-指标冲突与工程折中-conflicting-goals-and-engineering-trade-offs)
  - [1-4-2 典型应用的通信需求 Application-Driven Requirements](#_1-4-2-典型应用的通信需求-application-driven-requirements)
- [1-5 本章小结 Summary](#_1-5-本章小结-summary)

## 1-1 通信系统概述 Communication System Overview

### 1-1-1 目标与性能维度 Objectives and Performance Dimensions

通信的根本需求是将信息可靠、高效地从空间一点传递至另一点。仅将信号送达接收端并不足以保证通信成功，实际系统还必须满足业务对准确性、速率、时延与资源开销的综合约束。

:::: definition 通信系统 Communication System
**通信系统 Communication System** 通过**物理信道 Physical Channel**，将信息从**信源 Source** 传输至**信宿 Destination / Recipient** 的完整工程体系。
::::

评价一个实际通信系统需考察以下六个相互制约的维度：

- **可靠性 Reliability**：信息送达接收端的准确程度；
- **数据速率 Data Rate**：单位时间内能够传输的信息量；
- **延迟 Latency**：信息从发出到被接收所需的时间；
- **覆盖范围 Coverage**：能够维持可靠通信的最大传输距离；
- **频谱效率 Spectral Efficiency**：单位可用带宽的利用效率；
- **能量效率 Energy Efficiency**：成功传输单位信息所需的能量开销。

上述六项指标在有限频谱、功率、复杂度与时延约束下无法同时取到最优。现代数字通信系统设计的核心任务，是在给定工程约束下对这些指标进行合理折中。

---

### 1-1-2 基本结构与信道损伤 Basic Structure and Channel Impairments

从电报、固定电话网（PSTN）、广播电视到卫星通信、计算机网络与蜂窝移动网络，尽管业务形态（语音、数据、视频、音频等）各不相同，所有通信系统均可抽象为同一五段式基本链路：

![alt text](<Lecture 1.attachments/1793777691949.png>)

图中五个基本组成部分的职责如下：

- **信源 Source**：产生待传输的模拟或数字消息，非电物理量（如声波）先由**换能器 Transducer** 转换为电信号；
- **发射机 Transmitter**：包含换能器、电子处理电路、放大器、调制器、振荡器、功放与天线等，将消息变换为适于在信道上传播的物理信号；
- **信道 Channel**：连接收发两端的物理媒介，如铜缆、光纤或自由空间；
- **接收机 Receiver**：包含天线、放大器、解调器、振荡器与换能器等，负责从受损信号中恢复消息；
- **信宿 Recipient**：信息的最终接收对象，如人耳、扬声器或计算机。

信号在信道传播过程中不可避免地偏离原始形态，主要损伤包括：

- **衰减 Attenuation**：接收信号功率随传播距离下降；
- **噪声 Noise**：叠加在信号上的随机无用能量；
- **干扰 Interference**：来自其他发射机或系统的无用信号；
- **失真 Distortion**：信号中不同频率分量经历不同的信道响应，导致波形畸变；
- **衰落 Fading**：接收信号强度随时间、频率或空间位置起伏；
- **定时与同步误差 Timing and Synchronisation Errors**：收发两端时钟或相位失配。

> [!IMPORTANT]
> 接收机必须在存在上述信道损伤的条件下推断发送信息。数字通信的核心研究内容，即设计在非理想信道下仍能保持可靠恢复能力的信号形式与接收机结构。

## 1-2 数字通信基础 Fundamentals of Digital Communication

### 1-2-1 信息表示与数字化 Information Representation and Digitisation

物理世界中的信源可分为数字与模拟两类，前者如计算机数据、文本与控制消息，后者如语音、音频、图像与传感器测量值。为使所有类型信息能够在同一数字链路上统一处理、存储与抗噪传输，模拟信号须先经过模数转换表示为二进制比特序列：

$$
\text{采样 Sampling}
\;\longrightarrow\;
\text{量化 Quantisation}
\;\longrightarrow\;
\text{二进制编码 Binary Encoding}.
$$

其中，采样将连续时间离散化，量化将连续幅度映射至有限个离散电平，二进制编码再将各量化电平表示为比特串。由于物理信道只能传播连续时间电磁波或电信号，比特序列仍须进一步映射为符号并调制为物理波形。

:::: tip
信息（Information）、比特（Bits）、符号（Symbols）与波形（Waveform）属于四个不同层次的概念。信息是待传递的抽象内容，比特是信息的二进制表示，符号是调制字母表中的离散元素，波形则是最终在物理信道中传播的连续时间信号。
::::

---

### 1-2-2 核心性能指标 Performance Metrics

为定量评估和比较不同数字通信系统的传输能力与质量，需引入一组标准化物理量与无量纲指标：

| 指标 | 符号 | 单位 | 定义与含义 |
| --- | :---: | :---: | --- |
| 比特 Bit | — | $0$ 或 $1$ | 二进制信息的基本单元 |
| 符号 Symbol | — | $\mathrm{symbol}$ | 从调制字母表中选取的一个发送元素 |
| 符号字母表大小 | $M$ | 无量纲 | 可选传输符号的总数 |
| 比特率 Bit Rate | $R_b$ | $\mathrm{bit/s}$ | 单位时间传输的信息比特数 |
| 符号速率 / 波特率 Symbol Rate | $R_s$ | $\mathrm{symbol/s}$ 或 $\mathrm{baud}$ | 单位时间传输的符号数 |
| 带宽 Bandwidth | $B$ | $\mathrm{Hz}$ | 信号占用或信道可通过的频率范围 |
| 误比特率 Bit Error Rate | $\mathrm{BER}$ | 无量纲 | 判决错误的比特占总传输比特的比例或概率 |
| 信噪比 Signal-to-Noise Ratio | $\mathrm{SNR}$ | 线性比值或 $\mathrm{dB}$ | 接收信号功率与噪声功率之比 |
| 频谱效率 Spectral Efficiency | $\eta$ | $\mathrm{bit/s/Hz}$ | 每赫兹带宽每秒可传输的比特数，即 $\eta = R_b / B$ |
| 延迟 Latency | — | $\mathrm{s}$ | 信息通过系统所需的总时间 |
| 能量效率 Energy Efficiency | — | $\mathrm{bit/J}$ 等 | 单位能量成功传输的信息量 |

---

### 1-2-3 再生机制与优缺点 Regeneration, Advantages and Disadvantages

模拟信号取值连续，长距离传输中一旦叠加噪声，中继放大器无法区分信号与噪声，噪声会在每一级持续累积。数字信号仅取有限个离散状态，沿途部署的**再生中继器 Regenerative Repeater** 可在噪声尚未淹没离散状态前对符号作出判决，并重新发射干净的无噪波形，从而阻断噪声逐级累积。

> [!WARNING]
> 再生机制能够清除尚未引起误判的噪声与畸变，但无法纠正已经发生的判决错误。一旦噪声或失真导致某级中继做出错误判决，其再生并向后级转发的符号也将保持错误。

围绕离散表示与数字电路特性，数字通信相对模拟通信具有以下优势：

- **易于信号再生 Regenerate Distorted Signals**：通过再生中继器消除噪声逐级累积，适合长距离链路；
- **支持压缩与差错控制 Data Compression, Error Detection and Correction**：可结合信源编码与信道编码提升抗噪鲁棒性；
- **硬件实现灵活 Flexible Hardware**：可借助微处理器、数字交换与超大规模集成电路（VLSI）实现，缩短设计与生产周期；
- **成本更低 Low Cost**：大规模集成电路（LSI/VLSI）工艺使硬件成本随技术进步持续下降；
- **复用更高效 Efficient Multiplexing**：时分多址（TDMA）与码分多址（CDMA）等数字复用方式比模拟频分方式更易实现；
- **多业务统一承载 Combine Different Signal Types**：语音、文本、图像与计算机数据均转为比特流，可在同一物理介质中混合传输；
- **存储能力强、安全性高**：数字信号便于大容量存储，且可直接施加加密算法保障隐私与安全；
- **整体性能更优**：便于在多种指标之间按需折中优化。

相应地，数字通信也引入了四类固有代价：

- **带宽开销更大**：数字化与脉冲传输通常需要更宽的信道带宽；
- **依赖可靠同步**：接收端必须精确恢复载波相位、符号定时与帧边界；
- **功耗较高**：多级数字信号处理与模数/数模转换模块增加了能耗；
- **电路复杂度更高**：编码、调制、均衡与译码流程使收发机结构更复杂。

## 1-3 数字通信系统架构 Digital Communication System Architecture

### 1-3-1 收发链路总览 End-to-End Transceiver Chain

为同时满足高效表示、抗噪纠错与物理信道适配三项工程需求，现代数字通信系统将发射端与接收端拆分为对称的多级功能模块：

![alt text](<Lecture 1.attachments/1793780204857.png>)

发射端按以下顺序逐级处理信息：

$$
\text{信息源} \;\longrightarrow\; \text{信源编码} \;\longrightarrow\; \text{信道编码} \;\longrightarrow\; \text{数字调制器}.
$$

接收端则按逆序恢复信息：

$$
\text{数字解调器} \;\longrightarrow\; \text{信道译码} \;\longrightarrow\; \text{信源译码} \;\longrightarrow\; \text{输出换能器}.
$$

发射机的目标是将信息转换为适合在信道中可靠传输的物理波形，接收机的目标则是从带噪声与失真的观测信号中推断原始发送信息。

---

### 1-3-2 信息源与信源编码 Information Source and Source Encoding

信息源输出模拟（音频、视频）或数字（离散有限字符集）消息；非电信号先经输入换能器转为电信号。直接发送原始信源输出往往包含大量自然冗余（例如图像中相邻像素高度相关），会白白消耗有限的带宽资源，因此需在进入信道编码前引入信源编码。

:::: definition 信源编码 Source Encoding
**信源编码 Source Encoding** 将模拟或数字信源的输出高效地转换为二进制比特序列，以去除自然冗余、实现数据压缩并提高带宽利用率。
::::

对连续时间、连续幅度的模拟信源，信源编码涵盖采样、量化与压缩三个环节；对离散数字信源，则主要完成高效二进制表示与无损/有损压缩。信源编码只提升信息表示效率，不引入用于抗信道噪声的冗余。

---

### 1-3-3 信道编码 Channel Coding

去除自然冗余后的比特流信息密度高，对信道噪声更加敏感，单个比特翻转就可能导致严重解码失真。为使接收端能够在噪声环境下发现甚至自动纠正传输错误，发射端在信源编码之后引入信道编码。

:::: definition 信道编码 Channel Coding
**信道编码 Channel Coding** 按预定数学规则向二进制序列添加**受控冗余 Controlled Redundancy**，使接收端能够检测或纠正信道噪声引起的比特错误，从而提高传输可靠性。
::::

自然语言本身的拼写与语境冗余可直观说明这一机理。例如发送英文短语

$$
\text{Glasgow College, UESTC},
$$

经受扰信道后若部分字符受损而变为

$$
\text{Gxasgxw Cxllxge, UExTC},
$$

接收者仍可依据词汇结构与上下文恢复原句。信道编码将这一思路形式化，收发双方预先约定编码约束，译码器据此利用合法码字间的结构关联从受损序列中重构原始比特。

---

### 1-3-4 数字调制与速率关系 Digital Modulation and Rate Relations

信道编码输出的是抽象的二进制逻辑序列，无法直接在无线自由空间或带通有线信道中传播。发射端因此引入数字调制器，将离散比特映射为与物理信道频率特性匹配的连续时间模拟波形。

:::: definition 数字调制器 Digital Modulator
**数字调制器 Digital Modulator** 执行数模转换（Digital-to-Analog Conversion），将二进制信息序列映射为可在物理信道中传播的高频连续时间模拟波形，并馈送至天线或有线接口。
::::

在调制过程中，发射机可将单个比特直接映射为一种波形（二进制调制，$M=2$），也可将每 $k$ 个连续比特打包为一个符号，从 $M=2^k$ 种可选波形中选取一种发送（多进制调制）。由于每个符号携带

$$
k = \log_2 M
$$

个比特，**比特率 Bit Rate** $R_b$ 与**符号速率 Symbol Rate** $R_s$ 满足

$$
\boxed{
R_b = k R_s = R_s \log_2 M,
\qquad
R_s = \frac{R_b}{\log_2 M}.
}
$$

其中：

- $R_b$：比特率，单位 $\mathrm{bit/s}$；
- $R_s$：符号速率（波特率），单位 $\mathrm{symbol/s}$ 或 $\mathrm{baud}$；
- $M$：调制字母表中的符号总数，无量纲；
- $k$：每个符号承载的比特数，单位 $\mathrm{bit/symbol}$。

在给定比特率 $R_b$ 下，增大调制阶数 $M$ 可降低所需符号速率 $R_s$，从而减小占用带宽、提高频谱效率；代价是相邻符号波形更接近，对信道信噪比的要求提高。

:::: stem L1-E1
某 16-QAM 系统的符号速率为 $R_s = 5\,\mathrm{Mbaud}$。求该系统的比特率 $R_b$。
::::

:::: solution
16-QAM 共有 $M = 16$ 种可选符号，每个符号承载的比特数为

$$
k = \log_2 16 = 4\,\mathrm{bit/symbol}.
$$

代入 $R_b = k R_s$ 可得

$$
R_b = 4 \times 5\,\mathrm{Mbaud} = 20\,\mathrm{Mbit/s}.
$$
::::

---

### 1-3-5 通信信道与接收端处理 Communication Channel and Receiver Processing

:::: definition 通信信道 Communication Channel
**通信信道 Communication Channel** 是已调波形从发射端传播至接收端所经过的物理环境，包括铜缆、光纤、地面无线信道与卫星信道等。
::::

信号在通过信道时总会以随机方式遭受损伤，总效应可概括为：

$$
\text{衰减 Attenuation}
+ \text{噪声 Noise}
+ \text{干扰 Interference}
+ \text{失真 Distortion}
+ \text{衰落 Fading}.
$$

接收端逐级抵消信道影响并还原消息：

- **数字解调器 Digital Demodulator**：处理受噪声与失真污染的接收波形，输出对发送比特的二进制估计序列；
- **信道译码器 Channel Decoder**：结合编码规则与接收序列中的受控冗余，检测并纠正传输错误，重构原始信息比特流；
- **信源译码器与输出换能器**：将比特流解压还原为原始模拟或数字消息，并输出给最终信宿。

信道译码器输出的平均误比特率（BER）用于综合衡量“数字解调器—信道译码器”级联后的整体检测性能。

## 1-4 设计目标与应用权衡 Design Goals and Trade-offs

### 1-4-1 指标冲突与工程折中 Conflicting Goals and Engineering Trade-offs

数字通信系统设计希望最大化数据速率、覆盖范围与可靠性，同时最小化带宽占用、传输延迟、能量消耗与硬件复杂度。这两组目标存在内在冲突，改进任一项通常需以另一项为代价：

| 工程手段 | 主要收益 | 对应代价 |
| --- | --- | --- |
| 提高发射功率 | 提升接收信噪比与可靠性，扩大覆盖 | 能耗、发热与邻道干扰增加 |
| 加强信道编码 | 显著降低误码率，提高可靠性 | 引入更多冗余，降低有效信息速率或扩大带宽 |
| 采用高阶调制（增大 $M$） | 提高频谱效率与比特率 | 符号间距缩小，需要更高的信道信噪比 |
| 引入重传机制 | 保证数据最终无误交付 | 传输延迟显著上升 |
| 展宽信号带宽 | 提高可达数据速率 | 受限于稀缺且受管制的频谱资源 |

---

### 1-4-2 典型应用的通信需求 Application-Driven Requirements

不存在适用于所有场景的单一最优物理层方案。实际设计须根据具体业务的首要约束来确定各指标的权重：

| 应用场景 | 核心通信需求 | 典型设计侧重 |
| --- | --- | --- |
| 视频流媒体 Video Streaming | 高数据速率、中等可靠性 | 优先提升频谱效率与吞吐量，允许适度缓冲时延 |
| 远程驾驶 Remote Driving | 极低时延、极高可靠性 | 限制重传次数，采用强健调制编码并保障连续覆盖 |
| 环境传感 Environmental Sensing | 低功耗、低数据速率、广覆盖 | 牺牲速率换取极低发射能耗与远距离链路余量 |
| 远程机器人控制 Remote Robotic Control | 低时延、高可靠性、稳定连接 | 同时保证低抖动、高可靠译码与持续链路稳定性 |

## 1-5 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 模拟信号数字化流程 | $\text{采样} \to \text{量化} \to \text{二进制编码}$ | 将连续信号转为离散比特流 |
| 四层概念区分 | 信息 $\neq$ 比特 $\neq$ 符号 $\neq$ 波形 | 比特经调制映射为符号波形 |
| 比特率与符号速率 | $R_b = R_s \log_2 M$，$k = \log_2 M$ | 增大 $M$ 可降低符号速率但提高 SNR 需求 |
| 信源编码 vs 信道编码 | 信源编码去冗余（压缩）；信道编码加受控冗余（抗噪） | 发射端先信源编码后信道编码，接收端逆序 |
| 数字再生特性 | 再生中继器消除未致错噪声，但不能纠正已误判比特 | 优于模拟放大器的噪声逐级累积 |
| 系统设计原则 | 速率、覆盖、可靠性与带宽、时延、能耗、复杂度相互制约 | 物理层方案按具体应用需求折中确定 |
