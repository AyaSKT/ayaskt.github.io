---
title: '3–4 物理层'
titleEn: 'Physical Layer Issues in WSNs'
description: 'WSN 物理层：窄带、DSSS、FHSS 与 UWB，光、声与磁感应通信，O-QPSK 调制，路径损耗、阴影、SINR、BER/BLER/PER，单位圆盘图与统计信道模型，IEEE 802.15.4，BCH、RS 与 CRC 码。'
order: 3
tocMaxDepth: 3
---

## 3-1 物理层基础 Physical Layer Fundamentals

### 3-1-1 物理层的职责 Responsibilities of the PHY Layer

**物理层 Physical Layer, PHY** 负责把比特流转换为最适合在无线信道上传输的信号，具体包括：

- 频率选择；
- 载波频率产生；
- 信号检测；
- 调制与解调。

通信的可靠性还取决于天线增益和接收机灵敏度等硬件特性。部分收发芯片也集成加密电路，例如 CC2420 支持 MAC 层的 AES 加密。

![](./attachments/lecture-3-4/digital-comm-system.png)

---

### 3-1-2 无线信道的优势与挑战 Pros and Cons of the Wireless Channel

WSN 的许多优点来自无线通信：部署方便、无需基础设施、天然支持广播。无线通信也带来了通信距离有限、误码频繁和干扰等问题。

长距离无线通信在能耗和实现复杂度上都很昂贵。设计 WSN 物理层时，能量最小化与衰减、散射、阴影、反射、绕射、多径和衰落等效应同样重要。发送距离 $d$ 所需的最小输出功率满足

$$
P_{t,\min} \propto d^{\,n}.
$$

自由空间中 $n=2$。在近地双径模型中，距离足够远时 $n$ 接近 $4$。节点密度足够高时，多跳通信可减小每跳的路径损耗。传播损耗限制了单条链路的可靠性，但同样的衰减也让相距较远的链路可以复用同一频率，实现**空间频率复用 Spatial Frequency Reuse**。

## 3-2 物理层技术 PHY Technologies

### 3-2-1 射频通信的分类 Classification of RF Communication

无线链路可以由射频、光、声或磁感应技术建立。目前多数节点硬件基于射频电路设计，射频通信使用 $3\,\mathrm{Hz}\text{–}300\,\mathrm{GHz}$ 频谱中的电磁波，常用免许可的 ISM 频段。WSN 中的射频技术分为三类：

| 技术 | 思路 |
| --- | --- |
| **窄带 Narrow-Band** | 在窄带内使用 $M$ 进制调制，追求带宽效率 |
| **扩频 Spread Spectrum** | 通过高速码片或跳频，使信号占用更宽的频带 |
| **超宽带 Ultra-Wide-Band, UWB** | 使用很宽的频带，例如用极短脉冲相对于参考时间的位置传递信息 |

早期平台多采用窄带通信。Mica2 使用 CC1000 收发机，工作于 $433$、$868$ 或 $915\,\mathrm{MHz}$。芯片的 FSK 符号速率最高为 $76.8\,\mathrm{kBd}$，Mica2 使用曼彻斯特编码时的数据率为 $38.4\,\mathrm{kbps}$。

扩频把信号能量分散到比原数据所需带宽更宽的频带上。**直接序列扩频 DSSS** 在接收端用同步码解扩，使窄带干扰的能量分散。**跳频扩频 FHSS** 则通过切换载频，减少信号停留在受干扰信道上的时间。

![](./attachments/lecture-3-4/spectrum-comparison.png)

---

### 3-2-2 直接序列扩频 Direct Sequence Spread Spectrum, DSSS

:::definition[直接序列扩频 DSSS]
**直接序列扩频 Direct Sequence Spread Spectrum, DSSS** 用高速的**伪噪声 Pseudo-Noise, PN** 序列扩展信号带宽。序列中的每个元素称为**码片 Chip**。码片速率远高于比特速率，接收端用同步的本地扩频序列解扩。
:::

二进制情形下，发送端把数据 $A$ 与本地 PN 序列 $B$ 逐码片异或，得到发送信号 $C = A \oplus B$；接收端再与同一 PN 序列异或，恢复 $A = C \oplus B$。

![](./attachments/lecture-3-4/dsss-transceiver.png)

![](./attachments/lecture-3-4/dsss-example.png)

MicaZ、TelosB 和 Imote2 等平台都采用 DSSS。它们使用的 CC2420 收发芯片工作在 $2.4\,\mathrm{GHz}$，码片速率 $2\,\mathrm{Mchip/s}$，比特率 $250\,\mathrm{kbps}$，即每比特对应

$$
\frac{2\times10^6}{250\times10^3} = 8
$$

个码片。

:::stem[L3-E1]
DSSS 发送端的一个数据比特为 $0$，对应的 PN 码片为 $0110$；下一个数据比特为 $1$，对应的 PN 码片为 $1001$。写出发送码片序列，并说明接收端如何恢复数据。
:::

:::solution
逐码片异或：比特 $0$ 与 $0110$ 异或得 $0110$；比特 $1$ 与 $1001$ 异或得 $0110$。发送序列为 $0110\,0110$。

接收端用同步的 PN 序列 $0110\,1001$ 再做一次异或，得到 $0000\,1111$，每组码片全为 $0$ 或全为 $1$，分别判为比特 $0$ 和 $1$。
:::

---

### 3-2-3 跳频扩频 Frequency Hopping Spread Spectrum, FHSS

:::definition[跳频扩频 FHSS]
**跳频扩频 Frequency Hopping Spread Spectrum, FHSS** 把宽带频谱划分为若干频率信道，收发双方按预先约定的跳频序列在这些信道之间跳变。
:::

蓝牙采用 FHSS 来减轻窄带干扰的影响。接收机需要与发送方的跳频序列同步。多个用户可以共用频带，但同时跳到同一信道时仍可能相互干扰。μAMPS 节点使用了集成频率合成器的蓝牙兼容 $2.4\,\mathrm{GHz}$ 收发机。

![](./attachments/lecture-3-4/frequency-hopping.png)

设频率每 $T_c$ 秒切换一次，每个信号单元持续 $T_s$ 秒，则：

| 类型 | 条件 | 含义 |
| --- | --- | --- |
| **慢跳频 Slow FHSS** | $T_c \ge T_s$ | 每跳内传送一个或多个符号 |
| **快跳频 Fast FHSS** | $T_c < T_s$ | 每个符号跨越多个跳频信道 |

设采用 $M=4$ 进制 FSK（MFSK），每个信道内有 $4$ 个频率可供选择。跳频信道数为 $2^k$（$k=2$），每个信道宽 $W_d$。输入数据为 `01 11 00 11 11 01 10 00 00 01`，共 $10$ 个符号。

- 慢跳频示例中，两个符号占一跳，共用 $5$ 组 PN 码 `00 11 01 10 00`。
- 快跳频示例中，一个符号占两跳，共用 $20$ 组 PN 码，每组 $2$ 比特。

![](./attachments/lecture-3-4/fhss-mfsk.svg)

:::stem[L3-E2]
慢跳频与快跳频相比，哪一种抗阻塞能力更强？为什么？
:::

:::solution
快跳频更强。快跳频时一个符号分散在多个频率上传送，窄带阻塞器只能破坏该符号的一部分，接收端仍可依据其余频率上的能量判决。慢跳频时一个或多个完整符号停留在同一频率，一旦该频率被阻塞，这些符号会整体出错。
:::

---

### 3-2-4 超宽带 Ultra-Wide-Band, UWB

UWB 的一种实现是**脉冲无线电 Impulse Radio**。这里讨论可省去连续射频载波、直接发送短脉冲的方案，例如**脉冲位置调制 Pulse Position Modulation, PPM**。这种方案的主要优点有：

- 对多径衰落有很强的抵抗力；
- 发射功率低；
- 收发电路简单。

---

### 3-2-5 三种射频技术的比较 Comparison of the Three RF Techniques

| 比较项 | 窄带 | 扩频 | UWB |
| --- | --- | --- | --- |
| 能量效率 | 提高 PSK 阶数通常要提高信噪比来维持误码率 | 窄带干扰下可利用处理增益 | 短脉冲可降低平均发射功率 |
| 抗多径与窄带干扰 | 同频干扰可覆盖整个信号频带 | DSSS 可抑制窄带干扰，FHSS 可避开部分受扰频点 | 短脉冲有利于分辨多径 |
| 收发机复杂度 | 低 | 中 | 低，基带传输无需中频 |
| 主要限制 | 易受同频窄带干扰 | 需要扩频码或跳频同步 | 这里考虑小于 $10\,\mathrm{m}$ 的短距链路，脉冲间存在空隙，常规载波侦听较困难 |

在二进制调制且带宽占用相同时，DSSS 的误包率可能低于脉冲 UWB。具体结果还取决于信道条件、接收机结构和调制方式。扩频技术在系统复杂度与抗干扰之间取得了较好的平衡。

---

### 3-2-6 光、声与磁感应通信 Optical, Acoustic and Magnetic Induction

#### 1. 光通信

**光通信 Optical Communication** 可使用红外光，这里讨论波长约为 $750\text{–}1000\,\mathrm{nm}$ 的近红外链路。发送端由发光二极管（LED）或激光二极管（LD）按信息调制红外光强，接收端用光电二极管把光信号转换为电流，构成**强度调制/直接检测 IM/DD** 系统。

| 方式 | 特点 |
| --- | --- |
| 点对点 Point-to-Point | 收发互相对准，需要视距；窄波束下距离可超过 $10\,\mathrm{m}$ |
| 漫射 Diffuse | 依靠周围物体反射，无需视距；发端宽波束、收端宽视场，距离有限 |

![](./attachments/lecture-3-4/optical-links.svg)

[Smart Dust 的远距离实验](https://people.eecs.berkeley.edu/~pister/publications/2001/Warneke2001_Smart_Dust_communicating_with_a_cubic-millimeter_computer.pdf#page=6)采用红色激光，峰值光功率为 $3.5\,\mathrm{mW}$，以每秒数比特的速率传输 $21.4\,\mathrm{km}$。定向光链路能减少相邻收发机之间的干扰，降低 MAC 协议的复杂度。

#### 2. 声学通信

射频和光通信在水中的距离都很有限，声波能在水中传播很远，适合传输数字信号。通信质量受路径损耗、噪声、多径、多普勒扩展和传播时延影响，这些因素又取决于水温、深度和成分。现有设备的数据率多为数十 $\mathrm{kbps}$。水下拓扑是三维的，声学链路按声线与海底的方向分为垂直链路和水平链路。

| 水下网络的挑战 | 原因 |
| --- | --- |
| 体积与成本 | 水下收发机复杂，需要抵御极端环境的硬件防护 |
| 部署 | 成本高、部署困难，通常比陆地网络稀疏 |
| 功率 | 距离更远，接收端信号处理更复杂，需要更大的电池容量 |
| 存储 | 水下信道可能间断，节点需要缓存数据 |

#### 3. 磁感应通信

地下环境中，土壤、岩石和隧道严重影响通信。电磁波在土壤中面临三个问题：

1. 被土壤、岩石和水吸收，衰减很大；
2. 路径损耗强烈依赖含水量、土壤组成（沙、粉砂、黏土）和密度，并随时间和空间剧烈变化；
3. 要获得实用的传输距离，工作频率需在兆赫兹或更低，所需天线尺寸过大，无法埋入土壤。

**磁感应 Magnetic Induction, MI** 可以解决信道动态变化和天线过大的问题。土壤、水和空气的磁导率相近，磁场在致密介质中的衰减率与空气中差别不大。

## 3-3 调制 Modulation

### 3-3-1 射频通信链路与基本键控 RF Link and Basic Keying

射频通信链路包括信源编码（数据压缩）、信道编码（差错控制编码）、交织与调制，以及无线信道传播。它的性能取决于各模块采用的技术、信道效应，以及频率、天线特性和环境噪声等工作参数。与常规移动通信相比，WSN 受能量效率约束，无法采用高复杂度的信道编码、调制或天线技术。

![](./attachments/lecture-3-4/rf-comm-blocks.png)

信源编码与信道编码在数字域确定要发送的比特，无线通信则在模拟域进行，由调制把比特流转换为波形。典型的调制波形为

$$
s(t) = r(t)\cos{[2\pi f_c t + \psi(t)]},
$$

包含幅度、频率和相位三个可调分量。

- **幅移键控 ASK**：最简单的形式是**通断键控 On–Off Keying, OOK**，比特 $1$ 发送波形，比特 $0$ 保持静默，接收端比较信号幅度即可判决。
- **频移键控 FSK**：按比特改变载频 $f_c$，选用相距足够远的频率便于区分。
- **相移键控 PSK**：按比特改变相位 $\psi(t)$，接收端把相位变化映射回比特。

![](./attachments/lecture-3-4/modulation-waveforms.svg)

---

### 3-3-2 IEEE 802.15.4 的 O-QPSK 与 DSSS O-QPSK with DSSS in IEEE 802.15.4

MicaZ 采用 IEEE 802.15.4 的 $2.4\,\mathrm{GHz}$ DSSS 方案，用**偏移 QPSK Offset QPSK, O-QPSK** 调制码片。调制过程如下。

1. 一个字节分成两个符号，每个符号 $4$ 比特，构成 $16$ 进制调制；
2. 每个符号映射为 $32$ 个码片的组合；
3. 偶数编号的码片送入 I 路，奇数编号的码片送入 Q 路，两路错开一个码片周期发送。

![](./attachments/lecture-3-4/qpsk-dsss-chain.png)

采用简化的多用户干扰模型，误比特率近似为

$$
p_b^{\mathrm{OQPSK}} = Q\left(\sqrt{\left(\frac{E_b}{N_0}\right)_{DS}}\right),
\qquad
\left(\frac{E_b}{N_0}\right)_{DS} = \frac{2N \times E_b/N_0}{N + 4\left(E_b/N_0\right)(K-1)/3},
$$

其中 $N$ 为每比特的码片数，$K$ 为同时发送的用户数。

:::stem[L3-E3]
取 $N=8$，$E_b/N_0 = 10$（即 $10\,\mathrm{dB}$）。分别计算 $K=1$ 和 $K=3$ 时的误比特率。已知 $Q(4.47)\approx3.9\times10^{-6}$，$Q(2.15)\approx1.6\times10^{-2}$。
:::

:::solution
$K=1$ 时分母中的干扰项为零：

$$
\left(\frac{E_b}{N_0}\right)_{DS} = \frac{2\times8\times10}{8} = 20,
\qquad
p_b = Q(\sqrt{20}) = Q(4.47) \approx 3.9\times10^{-6}.
$$

$K=3$ 时：

$$
\left(\frac{E_b}{N_0}\right)_{DS} = \frac{160}{8 + 4\times10\times2/3} = \frac{160}{34.67} = 4.62,
\qquad
p_b = Q(\sqrt{4.62}) = Q(2.15) \approx 1.6\times10^{-2}.
$$

两个额外的同时发送者使误比特率上升约四个数量级。WSN 的 MAC 协议需要限制同时发送，原因即在于此。
:::

## 3-4 无线信道效应 Wireless Channel Effects

### 3-4-1 衰减、反射、绕射与散射 Attenuation, Reflection, Diffraction and Scattering

电磁波在空气中传播时会因外部因素失真，导致接收端无法正确解码，即产生信道误码。无线信道的主要效应如下。

| 效应 | 机理 | 影响 |
| --- | --- | --- |
| **衰减 Attenuation** | 信号强度随传播距离下降 | 产生路径损耗 |
| **反射与折射 Reflection and Refraction** | 波到达两种介质的边界时，一部分反弹，一部分穿过边界 | 常见于地面和墙壁；多路波叠加使接收信号衰落 |
| **绕射 Diffraction** | 波经过山顶、楼角等尖锐边缘时，边缘成为新的波源 | 信号强度分散到新生成的波中 |
| **散射 Scattering** | 波照射到粗糙表面后向各个方向散开 | 产生多路信号副本 |

![](./attachments/lecture-3-4/propagation.png)

---

### 3-4-2 路径损耗与接收功率 Path Loss and Received Power

在指定数据率和测试条件下，达到规定误码率或误包率所需的最小接收功率称为**接收灵敏度 Receiver Sensitivity**。在确定性路径损耗模型中，接收功率降到接收灵敏度时对应的距离，可视为节点的**传输范围 Transmission Range**。

经验模型表明信号强度随收发距离 $d$ 下降。把**路径损耗 Path Loss** $PL(d)$ 定义为发射功率与接收功率之比：

$$
\frac{P_t}{P_r(d)} = PL(d) = PL(d_0)\left(\frac{d_0}{d}\right)^{-\eta},
$$

其中 $\eta$ 为**路径损耗指数 Path Loss Exponent**，$d_0$ 为参考距离。用分贝表示为

$$
PL(d)\,[\mathrm{dB}] = PL(d_0)\,[\mathrm{dB}] + 10\eta\log_{10}{\left(\frac{d}{d_0}\right)}.
$$

对数域中的接收功率为

$$
\boxed{
P_r(d) = P_t - PL(d_0) - 10\eta\log_{10}{\left(\frac{d}{d_0}\right)}.
}
$$

自由空间中由 Friis 公式可得

$$
P_r = P_t G_t G_r\left(\frac{\lambda}{4\pi d}\right)^2 = P_t G_t G_r\left(\frac{c}{4\pi f d}\right)^2,
$$

其中 $G_t$、$G_r$ 为收发天线增益，$\lambda$ 为波长。

:::stem[L3-E4]
节点发射功率 $P_t = 0\,\mathrm{dBm}$，$PL(1\,\mathrm{m}) = 40\,\mathrm{dB}$，$\eta = 3$，接收灵敏度为 $-95\,\mathrm{dBm}$。求该节点的传输范围。
:::

:::solution
令接收功率等于接收灵敏度：

$$
0 - 40 - 30\log_{10}{d} = -95
\quad\Longrightarrow\quad
\log_{10}{d} = \frac{55}{30} = 1.833,
$$

得 $d = 10^{1.833} \approx 68\,\mathrm{m}$。
:::

:::stem[L3-E5]
$2.4\,\mathrm{GHz}$ 节点在自由空间中通信，$P_t = 0\,\mathrm{dBm}$，$G_t = G_r = 1$。求 $d = 10\,\mathrm{m}$ 处的接收功率。
:::

:::solution
波长 $\lambda = c/f = 3\times10^8/(2.4\times10^9) = 0.125\,\mathrm{m}$，则

$$
\left(\frac{\lambda}{4\pi d}\right)^2 = \left(\frac{0.125}{125.7}\right)^2 = 9.9\times10^{-7},
$$

即路径损耗约 $60\,\mathrm{dB}$，接收功率 $P_r \approx -60\,\mathrm{dBm}$。
:::

固定发射功率时，接收功率正比于 $d^{-\eta}$。若要保持相同的接收功率，所需发射功率就正比于 $d^\eta$。缩短每跳距离可降低发射功率，总能耗还取决于中继的收发电路开销。

:::stem[L3-E6]
只考虑发射功率（忽略电子电路能耗），比较以下两种方式把数据送到距离 $D$ 处所需的总发射功率：直接单跳发送；在中点设一个中继，分两跳发送。分别取 $\eta = 2$ 和 $\eta = 4$。
:::

:::solution
发射功率正比于 $d^{\eta}$。单跳为 $D^{\eta}$，两跳为

$$
2\left(\frac{D}{2}\right)^{\eta} = 2^{1-\eta}D^{\eta}.
$$

$\eta=2$ 时两跳总功率为单跳的 $1/2$，$\eta=4$ 时为 $1/8$。路径损耗指数越大，多跳越有利。计入每跳固定的电子电路能耗后，跳数不能无限增加，第 15 讲会推导最优跳距。
:::

---

### 3-4-3 多径效应与对数正态阴影 Multipath and Log-Normal Shadowing

路径损耗模型只描述了随距离的衰减。WSN 通信距离短，绕射影响不大，但反射和散射不可忽略。发射端全向辐射，信号除了沿视距路径到达，还会经周围物体反射或散射后到达（**非视距分量 NLoS Component**）。衰减与视距路径相当的 NLoS 射线同样影响通信成败，这种现象称为**多径效应 Multipath Effects**。

多径分量因相位不同而叠加或抵消，引起小尺度衰落。障碍物遮挡还会使相同距离处的局部平均接收功率不同，这种大尺度变化称为**阴影效应 Shadowing**。用对数正态模型描述阴影时，路径损耗在分贝域增加一项：

$$
PL(d)\,[\mathrm{dB}] = PL(d_0)\,[\mathrm{dB}] + 10\eta\log_{10}{\left(\frac{d}{d_0}\right)} + X_\sigma,
$$

其中 $X_\sigma \sim \mathcal{N}(0, \sigma^2)$ 为零均值、标准差为 $\sigma$ 的正态随机变量（单位 $\mathrm{dB}$）。$X_\sigma$ 为正时，路径损耗增加，接收功率相应减小。

---

### 3-4-4 噪声、干扰与 SINR Noise, Interference and SINR

计算误比特率和误包率时，还需要考虑多用户环境中的两类失真：

- **噪声 Noise**：接收电路和外部噪声源影响接收精度，取决于接收机结构、环境和温度，体现为接收灵敏度。
- **干扰 Interference**：无线信道是广播的多用户环境。多个设备同时发送产生**同信道干扰 Co-Channel Interference**；邻近频段的设备产生**邻信道干扰 Adjacent-Channel Interference**。

:::definition[信干噪比 SINR]
**信干噪比 Signal to Interference and Noise Ratio, SINR** 定义为

$$
\mathrm{SINR}\,[\mathrm{dB}] = 10\log_{10}{\left(\frac{P_r}{N_0 + \sum_{i=1}^{k} I_i}\right)},
$$

其中 $P_r$ 为接收信号功率，$N_0$ 在此式中表示接收带宽内的总噪声功率，$I_i$ 为节点 $i$ 的干扰功率，$k$ 为产生干扰的邻居数。分式中的功率须用相同的线性单位。
:::

SINR 越高，信道质量越好。若 MAC 调度使同信道干扰可以忽略，并把邻信道干扰近似为附加噪声，则分贝域中的信噪比为

$$
\mathrm{SNR}(d) = \psi(d) = P_t - PL(d) - P_n,
$$

其中**噪声底 Noise Floor** $P_n$ 随环境（室内、室外、工厂等）和时间变化。

---

### 3-4-5 BER、BLER 与 PER

由**误比特率 Bit Error Rate, BER** $p_b$ 可以求出不同信道编码方案下的**误包率 Packet Error Rate, PER**。

对 ARQ 方案，采用 CRC-16 检错，假设各比特独立出错且所有差错都能检出。忽略帧头和校验位的传输差错，只计 $l$ 比特载荷时，单次传输的误包率为

$$
\mathrm{PER}^{\mathrm{CRC}}(l) = 1 - (1 - p_b)^{l}.
$$

对 BCH 码，假设收发机实现理想交织，码长为 $n$，每块包含 $k$ 个信息比特，超过 $t$ 位出错即判为译码失败。**误块率 Block Error Rate, BLER** 为

$$
\mathrm{BLER}(n, k, t) = \sum_{i=t+1}^{n}\binom{n}{i}p_b^{\,i}(1 - p_b)^{n-i}.
$$

若每个码块独立译码，最后一块不足 $k$ 比特时补齐，则 FEC 的误包率为

$$
\boxed{
\mathrm{PER}^{\mathrm{FEC}}(l, n, k, t) = 1 - \bigl(1 - \mathrm{BLER}(n, k, t)\bigr)^{\lceil l/k \rceil},
}
$$

其中 $\lceil l/k \rceil$ 为发送 $l$ 比特所需的块数。

:::stem[L3-E7]
$p_b = 10^{-3}$，载荷 $l = 256$ 比特。分别求不编码（CRC 检错）和使用 BCH$(31, 21, 2)$ 码时的 PER。
:::

:::solution
不编码时：

$$
\mathrm{PER}^{\mathrm{CRC}} = 1 - 0.999^{256} = 1 - e^{256\ln 0.999} = 1 - e^{-0.256} = 0.226.
$$

BCH$(31,21,2)$ 能纠正 $2$ 位错误，误块主要来自 $3$ 位错误：

$$
\mathrm{BLER} \approx \binom{31}{3}p_b^3(1-p_b)^{28} + \binom{31}{4}p_b^4(1-p_b)^{27}
\approx 4.37\times10^{-6} + 3.1\times10^{-8} = 4.40\times10^{-6}.
$$

所需块数 $\lceil 256/21 \rceil = 13$，故

$$
\mathrm{PER}^{\mathrm{FEC}} = 1 - (1 - 4.40\times10^{-6})^{13} \approx 5.7\times10^{-5}.
$$

代价是实际发送 $13\times31 = 403$ 比特，比原载荷多约 $57\%$。第 13 讲会比较这部分额外能耗是否划算。
:::

---

### 3-4-6 单位圆盘图与统计信道模型 Unit Disc Graph vs. Statistical Channel Models

物理层为多跳组网提供可靠的无线链路，信道特性几乎影响所有上层操作，需要准确的信道模型。WSN 中常用两类模型。

**单位圆盘图 Unit Disc Graph, UDG** 模型基于图论，把节点的通信范围表示为以节点为圆心、半径为 $1$ 的圆盘。圆盘内的邻居可以完美通信，圆盘外的节点完全断开，通信范围是固定距离 $r_{\mathrm{comm}}$：

$$
p_b^{\mathrm{udg}} =
\begin{cases}
0, & d \le r_{\mathrm{comm}}, \\
1, & d > r_{\mathrm{comm}}.
\end{cases}
$$

这里的 $p_b^{\mathrm{udg}}=1$ 表示链路断开，包必定丢失，不代表接收机逐位判反。

UDG 模型便于分析大规模连接图。**统计信道模型 Statistical Channel Model** 还能刻画无线链路的不确定性。将 3-4-3 节的路径损耗代入信噪比公式，得

$$
\psi(d) = P_t - PL(d_0)\,[\mathrm{dB}] - 10\eta\log_{10}{\left(\frac{d}{d_0}\right)} - X_\sigma - P_n,
$$

固定发射功率和噪声底时，$\psi(d) \sim \mathcal{N}\bigl(\beta(d, \eta), \sigma^2\bigr)$，均值 $\beta(d,\eta)$ 为不含 $X_\sigma$ 的部分。统计模型把节点周围分为三个区域：

| 区域 | 链路特性 |
| --- | --- |
| **连通区 Connected Region** | 链路大概率保持低 PER |
| **过渡区 Transitional Region** | PER 方差很大，链路只在部分时间质量良好 |
| **断开区 Disconnected Region** | 链路大概率处于高 PER |

UDG 只有连通和断开两种状态，统计模型多出了通信成败方差很大的过渡区。

![](./attachments/lecture-3-4/channel-models.png)

## 3-5 IEEE 802.15.4 物理层标准 IEEE 802.15.4 PHY Standard

### 3-5-1 频段、信道与物理层规范 Bands, Channels and PHY Specifications

早期各类平台独立开发、互不兼容。IEEE 为低功耗无线通信制定了 **IEEE 802.15.4** 标准，面向低数据率、长电池寿命、极低复杂度的收发技术，可视为 IEEE 802.11 的低功耗对应物。它已被多数平台和工业应用采用，成为 WSN 的事实标准。

该标准定义了物理层和 MAC 层，为上层留出灵活性，规定了使用的频谱、无线通信技术和 MAC 算法，使不同厂商的合规收发机可以互通。

IEEE 802.15.4-2006 用**信道页 Channel Page** 和信道号共同指定频点与物理层方案。信道页 0 的分配如下。

| 频段 | 地区 | 信道数 | 物理层 |
| --- | --- | --- | --- |
| $868\,\mathrm{MHz}$ | 欧洲 | $1$ | DSSS（BPSK），$20\,\mathrm{kbps}$ |
| $915\,\mathrm{MHz}$ | 美洲 | $10$ | DSSS（BPSK），$40\,\mathrm{kbps}$ |
| $2.4\,\mathrm{GHz}$ | 全球 | $16$ | DSSS（O-QPSK），$250\,\mathrm{kbps}$ |

按 [IEEE 802.15.4-2006 第 6.1.2.1 节](https://standards.ieee.org/ieee/802.15.4/3582/)，信道页 0 共 $1+10+16=27$ 个信道。页 1、2 各复用 $868/915\,\mathrm{MHz}$ 的 $11$ 个频点，分别支持 ASK（**并行序列扩频 PSSS**）与 O-QPSK。

IEEE 802.15.4a 还引入了 $2.4\,\mathrm{GHz}$ 的**线性调频扩频 Chirp Spread Spectrum, CSS** 和 UWB 物理层。

---

### 3-5-2 网络拓扑与设备类型 Topology and Device Types

IEEE 802.15.4 支持星形和对等两种基本拓扑。对等连接配合上层路由，可组成网状（mesh）或簇树网络。标准定义了两类设备：

| 设备 | 功能 | 适用拓扑 |
| --- | --- | --- |
| **全功能设备 Full Function Device, FFD** | 可作协调器，能与 FFD 或 RFD 通信 | 全部拓扑 |
| **精简功能设备 Reduced Function Device, RFD** | 同一时刻只关联一个 FFD，不能担任协调器 | 星形网络的终端，也可作簇树等网络的叶节点 |

![](./attachments/lecture-3-4/ieee802154-topology.png)

## 3-6 信源编码与信道编码 Source and Channel Coding

### 3-6-1 信源编码 Source Coding

信息传递的第一步是**信源编码 Source Coding**（数据压缩），在保留信息内容的前提下压缩冗余，减少数据量。WSN 中信源编码通常在应用层完成。

![](./attachments/lecture-3-4/source-coding-chain.png)

---

### 3-6-2 信道编码与分组码 Channel Coding and Block Codes

信源编码利用信息的统计特性减少数据量，编码后的信息需要可靠地通过无线信道。**信道编码 Channel Coding** 加入冗余，供接收端检错或纠错。接收端依靠冗余直接纠正差错，称为**前向纠错 Forward Error Correction, FEC**。

WSN 通常采用**分组码 Block Code**，因为其实现简单、所需存储小。

:::definition[分组码 Block Code]
分组码把 $k$ 比特的输入消息 $\mathbf{u}$ 变换为 $n$ 比特的输出消息 $\mathbf{v}$（$n > k$），$\mathbf{v}$ 称为**信道码字 Channel Codeword**。能纠正至多 $t$ 位错误的分组码用三元组 $(n, k, t)$ 表示。
:::

分组码的检错与纠错能力由最小距离决定。两个码字的**汉明距离 Hamming Distance** 是对应位置上不同符号的个数，码中任意两个码字之间汉明距离的最小值称为**最小距离** $d_{\min}$。最小距离为 $d_{\min}$ 的码可以检出至多 $d_{\min}-1$ 位错误，纠正至多 $t$ 位错误，其中

$$
2t + 1 \le d_{\min} \le 2t + 2.
$$

WSN 中使用的分组码包括 BCH 码、RS 码、CRC 码和汉明码。

---

### 3-6-3 BCH、RS 与 CRC 码 BCH, RS and CRC Codes

:::definition[BCH 码 Bose–Chaudhuri–Hocquenghem Code]
**BCH 码**以 $(n, k, t)$ 表示，$n$ 为码长，$k$ 为信息长度，$t$ 为设计纠错能力。对设计距离为 $2t+1$ 的二元本原窄义 BCH 码，有

$$
n = 2^m - 1,
\qquad
n - k \le mt,
\qquad
d_{\min} \ge 2t + 1.
$$

码字符号属于 $\mathrm{GF}(2)$，构造生成多项式与代数译码时可用扩域 $\mathrm{GF}(2^m)$。
:::

**RS 码 Reed–Solomon Code** 在 $\mathrm{GF}(q)$ 上运算，常取 $q = 2^m$。码长与差错数都按符号计。一般有 $d_{\min}=n-k+1$，可纠正 $\lfloor(n-k)/2\rfloor$ 个符号错误。取常用的满长本原 RS 码，配置 $2t$ 个校验符号时，

$$
n = q - 1,
\qquad
n - k = 2t,
\qquad
d_{\min} = 2t + 1.
$$

**循环冗余校验 Cyclic Redundancy Check, CRC** 通过多项式除法生成校验位，通常只用于检错。**自动重传请求 Automatic Repeat Request, ARQ** 可根据 CRC 的检错结果决定是否重传。

CRC 的最小距离取决于[生成多项式与受保护的数据长度](https://users.ece.cmu.edu/~koopman/crc/)。当 $d_{\min}=4$ 时，可保证检出所有不超过 $3$ 位的错误。

下面的 BCH 软件译码估算忽略编码开销，取译码运算量为 $2nt + 2t^2$ 次加法和同样次数的乘法。实际运算量取决于译码算法。

:::stem[L3-E8]
验证 BCH$(15, 7, 2)$ 满足 BCH 码的参数关系，并估算软件译码所需的加法和乘法次数。
:::

:::solution
$n = 15 = 2^4 - 1$，故 $m = 4$；$n - k = 8 \le mt = 8$，满足条件；$d_{\min} \ge 2t + 1 = 5$。

译码运算量为 $2nt + 2t^2 = 2\times15\times2 + 2\times4 = 68$，即约 $68$ 次加法和 $68$ 次乘法。
:::

---

### 3-6-4 联合信源–信道编码 Joint Source–Channel Coding

分离编码先用信源编码压缩统计冗余，再按信道特性加入校验位。在无记忆信源和无记忆点对点信道上，允许码长趋于无穷时，分离编码可达到理论最优性能。

WSN 观测的是物理现象，节点采集的信息服从被测现象的物理规律，信源特性可以与信道特性匹配。每个节点观测物理现象的含噪版本，汇聚节点希望以最高精度重建现象。被测现象可建模为随时间 $t$ 和位置 $(x, y)$ 变化的时空过程 $s(t, x, y)$。

多个节点通过共享信道发送相关观测时，点对点的分离定理不再保证最优性。**联合信源–信道编码 Joint Source–Channel Coding** 同时利用观测的相关性与信道特性，在某些多用户场景下可降低重建误差。

## 3-7 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 发射功率与距离 | $P_{t,\min} \propto d^{\,n}$，自由空间 $n=2$ | 近地双径远距离下 $n \approx 4$ |
| 射频技术 | 窄带、DSSS、FHSS、UWB | 扩频兼顾复杂度与抗干扰 |
| 跳频分类 | 慢跳频 $T_c \ge T_s$，快跳频 $T_c < T_s$ | 快跳频抗阻塞更强 |
| 802.15.4 调制 | O-QPSK + DSSS，$4$ 比特符号映射 $32$ 码片 | CC2420：$2\,\mathrm{Mchip/s}$，$250\,\mathrm{kbps}$ |
| 路径损耗 | $P_r(d) = P_t - PL(d_0) - 10\eta\log_{10}(d/d_0) - X_\sigma$ | 阴影损耗 $X_\sigma$ 在分贝域服从正态分布 |
| SINR | $10\log_{10}\left[P_r/(N_0+\sum I_i)\right]$ | 干扰远小于噪声时近似为 SNR |
| 误包率 | $\mathrm{PER}^{\mathrm{CRC}} = 1-(1-p_b)^l$，$\mathrm{PER}^{\mathrm{FEC}} = 1-(1-\mathrm{BLER})^{\lceil l/k\rceil}$ | BLER 为二项分布尾部 |
| 信道模型 | UDG：圆内 $p_b=0$，圆外 $p_b=1$ | 统计模型多出过渡区 |
| 分组码 | 保证纠错能力为 $\lfloor(d_{\min}-1)/2\rfloor$，RS 码按符号计 | CRC 常用于检错，最小距离随多项式与数据长度变化 |
