---
lastUpdated: 2026-11-04T15:12:58+08:00
---

# 3 Link Budget Analysis

<LyricCover
  image="Lecture 3.attachments/1793781993269.JPG"
  title="堕天"
  artist="Creepy Nuts"
  lang="ja"
  netease-url="https://music.163.com/song?id=1958186823"
>
  <LyricLine
    original="あの日(ひ)林檎(りんご)の木(き)の下(した) 共犯(きょうはん)で"
    translation="那一天在苹果树下 你我作为共犯"
  />
  <LyricLine
    original="踏(ふ)み越(こ)えてみた境界線(きょうかいせん)"
    translation="跨过了分界线"
  />
</LyricCover>

## 章节目录

- [3-1 链路预算概述 Overview of Link Budget Analysis](#_3-1-链路预算概述-overview-of-link-budget-analysis)
  - [3-1-1 链路预算的作用与目标 Role and Goals of Link Budget](#_3-1-1-链路预算的作用与目标-role-and-goals-of-link-budget)
- [3-2 自由空间损耗 Free Space Loss](#_3-2-自由空间损耗-free-space-loss)
  - [3-2-1 波前扩散与 Friis 传输方程 Wavefront Spreading and Friis Equation](#_3-2-1-波前扩散与-friis-传输方程-wavefront-spreading-and-friis-equation)
  - [3-2-2 自由空间路径损耗的 dB 形式 Free Space Path Loss in dB](#_3-2-2-自由空间路径损耗的-db-形式-free-space-path-loss-in-db)
- [3-3 链路预算方程与 EIRP Link Budget Equation and EIRP](#_3-3-链路预算方程与-eirp-link-budget-equation-and-eirp)
  - [3-3-1 对数域链路预算方程 Logarithmic Link Budget Equation](#_3-3-1-对数域链路预算方程-logarithmic-link-budget-equation)
  - [3-3-2 等效全向辐射功率 EIRP Effective Isotropic Radiated Power](#_3-3-2-等效全向辐射功率-eirp-effective-isotropic-radiated-power)
- [3-4 噪声基底与接收灵敏度 Noise Floor and Receiver Sensitivity](#_3-4-噪声基底与接收灵敏度-noise-floor-and-receiver-sensitivity)
  - [3-4-1 噪声系数与接收机噪声基底 Noise Figure and Receiver Noise Floor](#_3-4-1-噪声系数与接收机噪声基底-noise-figure-and-receiver-noise-floor)
  - [3-4-2 接收灵敏度 Receiver Sensitivity](#_3-4-2-接收灵敏度-receiver-sensitivity)
- [3-5 链路余量与最大允许路径损耗 Link Margin and MAPL](#_3-5-链路余量与最大允许路径损耗-link-margin-and-mapl)
  - [3-5-1 链路余量与衰落余量 Link Margin and Fade Margin](#_3-5-1-链路余量与衰落余量-link-margin-and-fade-margin)
  - [3-5-2 最大允许路径损耗 Maximum Allowable Path Loss](#_3-5-2-最大允许路径损耗-maximum-allowable-path-loss)
- [3-6 上下行链路平衡 Uplink and Downlink Balance](#_3-6-上下行链路平衡-uplink-and-downlink-balance)
  - [3-6-1 瓶颈方向与链路不对称性 Limiting Direction and Link Asymmetry](#_3-6-1-瓶颈方向与链路不对称性-limiting-direction-and-link-asymmetry)
- [3-7 射频链路工程参数 RF Link Engineering Parameters](#_3-7-射频链路工程参数-rf-link-engineering-parameters)
  - [3-7-1 增益与损耗器件 Gain and Loss Components](#_3-7-1-增益与损耗器件-gain-and-loss-components)
- [3-8 链路预算计算实例 Link Budget Calculations](#_3-8-链路预算计算实例-link-budget-calculations)
  - [3-8-1 双向链路预算 Two-Way Link Budget](#_3-8-1-双向链路预算-two-way-link-budget)
  - [3-8-2 单向链路预算 One-Way Link Budgets](#_3-8-2-单向链路预算-one-way-link-budgets)
- [3-9 本章小结 Summary](#_3-9-本章小结-summary)

## 3-1 链路预算概述 Overview of Link Budget Analysis

### 3-1-1 链路预算的作用与目标 Role and Goals of Link Budget

部署无线通信系统之前，必须先从功率层面定量校核发端辐射的信号在经历空间传播与射频损耗后，到达收端时是否仍高于解调门限。链路预算正是用于完成这一可行性核算的系统方法。

:::: definition 链路预算 Link Budget
**链路预算 Link Budget** 将发射功率、收发天线增益、馈线损耗、传播路径损耗、接收机噪声与灵敏度统一折算至分贝体系，以定量评估无线链路能否可靠建立并估算覆盖范围。
::::

实际工程中，链路预算直接回答以下七类核心问题：

- 接收信号强度是否足以支持可靠译码；
- 收发两端最远可以相隔多少距离；
- 满足覆盖要求需要多大的发射功率；
- 需要配备多大的收发天线增益；
- 双向链路中哪一方向构成覆盖瓶颈；
- 链路还能容忍多少额外损耗或衰落；
- 更换工作载频将如何改变覆盖范围。

![alt text](<Lecture 3.attachments/l3-power-budget.png>)

如图中功率剖面所示，发射机输出功率先扣除发射侧馈线损耗并叠加发射天线增益得到等效全向辐射功率（EIRP），经空间路径大幅衰减后，再经接收天线增益抬升并扣除接收侧馈线损耗到达接收机输入端；实际接收功率高出接收灵敏度的差值即为链路余量。

链路预算分析的四个主要工程目标与输出如下：

- 估算**最大允许路径损耗（MAPL）**，进而推算小区半径与所需基站数量；
- 计算建立平衡双向链路所需的发射功率；
- 估算覆盖门限（Coverage Threshold）；
- 评估不同通信技术方案与硬件配置的性能差异。

## 3-2 自由空间损耗 Free Space Loss

### 3-2-1 波前扩散与 Friis 传输方程 Wavefront Spreading and Friis Equation

无线信号在无障碍物的理想**自由空间 Free Space** 中传播时，即使不存在任何介质吸收，接收功率仍随距离急剧减小。原因在于电磁波能量沿不断膨胀的球面波前几何扩散，单位面积上的功率密度按距离平方反比稀释。

设各向同性发射天线输出功率为 $P_t$，在距离 $d$ 处的球面波前总面积为

$$
A = 4\pi d^2.
$$

该距离处的空间功率密度（通量密度）服从平方反比定律：

$$
S_{\mathrm{iso}} = \frac{P_t}{4\pi d^2} \propto \frac{1}{d^2}.
$$

若发射天线在目标方向具有线性增益 $G_t$，则该方向功率密度增大至 $S = \dfrac{P_t G_t}{4\pi d^2}$。接收天线以其有效面积 $A_{e,r}$ 截获入射能量，回顾第 2 讲天线增益公式 $A_{e,r} = \dfrac{G_r \lambda^2}{4\pi}$，可得接收功率 $P_r = S A_{e,r}$，即 **Friis 传输方程 Friis Transmission Equation**：

$$
\boxed{
P_r = P_t G_t G_r \left(\frac{\lambda}{4\pi d}\right)^2.
}
$$

其中：

- $P_t$：发射功率，单位 $\mathrm{W}$；
- $P_r$：接收功率，单位 $\mathrm{W}$；
- $G_t, G_r$：发射与接收天线的线性增益，无量纲；
- $d$：收发天线间距，单位 $\mathrm{m}$；
- $\lambda$：载波波长，单位 $\mathrm{m}$。

---

### 3-2-2 自由空间路径损耗的 dB 形式 Free Space Path Loss in dB

为将空间传播本身的能量稀释与收发天线方向性分离开来，定义两副参考各向同性天线（$G_t = G_r = 1$，即 $0\,\mathrm{dBi}$）之间的收发功率比为自由空间路径损耗。

:::: definition 自由空间路径损耗 Free Space Path Loss
**自由空间路径损耗 Free Space Path Loss, FSPL** 是自由空间中收发天线均为各向同性天线时的发射功率与接收功率之比：

$$
L_p = \left(\frac{4\pi d}{\lambda}\right)^2 = \left(\frac{4\pi f d}{c}\right)^2.
$$
::::

将距离换算为千米 $D$（$d = 10^3 D$）、频率换算为吉赫兹 $f$（$f_{\mathrm{Hz}} = 10^9 f$），取 $c = 3\times 10^8\,\mathrm{m/s}$ 代入上式：

$$
L_p = \left(\frac{4\pi \times 10^9 f \times 10^3 D}{3\times 10^8}\right)^2 \approx \left(41887.9\, f D\right)^2.
$$

两边取 $10\log_{10}(\cdot)$，因 $20\log_{10}(41887.9) \approx 92.44\,\mathrm{dB}$，即得工程常用的对数形式：

$$
\boxed{
L_p(\mathrm{dB}) = 92.4 + 20\log_{10} D + 20\log_{10} f.
}
$$

其中：

- $L_p$：自由空间路径损耗，单位 $\mathrm{dB}$；
- $D$：收发距离，单位 $\mathrm{km}$；
- $f$：载波频率，单位 $\mathrm{GHz}$。

由 $L_p \propto 20\log_{10} D$ 与 $L_p \propto 20\log_{10} f$ 可直接得出两条重要的标度规律：

| 距离（或频率）变化倍数 | FSPL 增量 |
| :---: | :---: |
| $2\times$ | $+6\,\mathrm{dB}$ |
| $4\times$ | $+12\,\mathrm{dB}$ |
| $10\times$ | $+20\,\mathrm{dB}$ |
| $100\times$ | $+40\,\mathrm{dB}$ |

例如，若某自由空间链路在 $1\,\mathrm{km}$ 处路径损耗为 $100\,\mathrm{dB}$，则 $2\,\mathrm{km}$ 处约为 $106\,\mathrm{dB}$，$4\,\mathrm{km}$ 处约为 $112\,\mathrm{dB}$；同理，在天线增益不变时，$6\,\mathrm{GHz}$ 链路的自由空间路径损耗比 $3\,\mathrm{GHz}$ 同距离链路高约 $6\,\mathrm{dB}$。

> [!NOTE]
> 高频自由空间路径损耗更大，源于定义中固定了接收天线增益 $G_r = 0\,\mathrm{dBi}$。由 $A_e = G_r\lambda^2/(4\pi)$ 可知，保持各向同性增益不变时，高频接收天线的有效截获面积随 $\lambda^2$ 缩小，导致捕获功率下降，自由空间本身不存在介质吸收。

:::: stem L3-E1
计算工作频率为 $2.4\,\mathrm{GHz}$ 时，收发距离分别为 $1\,\mathrm{m}$ 与 $10\,\mathrm{m}$ 的自由空间路径损耗。
::::

:::: solution
当 $f = 2.4\,\mathrm{GHz}$ 时，常数项与频率项之和为

$$
92.4 + 20\log_{10}(2.4) \approx 92.4 + 7.60 = 100\,\mathrm{dB},
$$

因此 $2.4\,\mathrm{GHz}$ 下的简化路径损耗公式为

$$
L_p = 100 + 20\log_{10} D,
$$

其中 $D$ 以 $\mathrm{km}$ 计。

对于 $d = 1\,\mathrm{m}$，即 $D = 10^{-3}\,\mathrm{km}$：

$$
L_p = 100 + 20\log_{10}\left(10^{-3}\right) = 100 - 60 = 40\,\mathrm{dB}.
$$

对于 $d = 10\,\mathrm{m}$，即 $D = 10^{-2}\,\mathrm{km}$：

$$
L_p = 100 + 20\log_{10}\left(10^{-2}\right) = 100 - 40 = 60\,\mathrm{dB}.
$$

距离增大 $10$ 倍，路径损耗恰好增加 $20\,\mathrm{dB}$。
::::

:::: stem L3-E2
某 $2.4\,\mathrm{GHz}$ 无线链路的线性自由空间路径损耗为 $2\times 10^{13}$。求收发两端之间的距离。
::::

:::: solution
先将线性路径损耗换算为分贝值：

$$
L_p = 10\log_{10}\left(2\times 10^{13}\right) \approx 133\,\mathrm{dB}.
$$

代入 $2.4\,\mathrm{GHz}$ 简化公式 $L_p = 100 + 20\log_{10} D$：

$$
20\log_{10} D = 133 - 100 = 33\,\mathrm{dB}.
$$

解得收发距离：

$$
D = 10^{33/20} \approx 44.7\,\mathrm{km}.
$$
::::

## 3-3 链路预算方程与 EIRP Link Budget Equation and EIRP

### 3-3-1 对数域链路预算方程 Logarithmic Link Budget Equation

实际射频收发机还包含天线馈线、跳线与连接器引入的损耗。将 Friis 方程取对数并计入收发两侧馈线损耗，即得链路预算的核心加减方程：

$$
\boxed{
P_r = P_t + G_t + G_r - L_p - L_{\mathrm{feed}}.
}
$$

其中：

- $P_r$：接收机输入端功率，单位 $\mathrm{dBm}$ 或 $\mathrm{dBW}$；
- $P_t$：发射机输出功率，单位与 $P_r$ 一致；
- $G_t, G_r$：发射与接收天线增益，单位 $\mathrm{dBi}$；
- $L_p$：路径损耗，单位 $\mathrm{dB}$；
- $L_{\mathrm{feed}} = L_t + L_r$：发射侧馈线损耗 $L_t$ 与接收侧馈线损耗 $L_r$ 之和，单位 $\mathrm{dB}$。

:::: tip
绝对功率（$\mathrm{dBm}$ 或 $\mathrm{dBW}$）加减相对增益或损耗（$\mathrm{dBi}$ 或 $\mathrm{dB}$）后，结果仍保持原绝对功率单位；两个绝对功率相减（如 $P_r - P_{\min}$）则得到相对比值（$\mathrm{dB}$）。
::::

---

### 3-3-2 等效全向辐射功率 EIRP Effective Isotropic Radiated Power

无线电频谱监管与系统规范通常不单独限制发射机功放功率或天线增益，而是限制进入自由空间的综合有效辐射能力，为此引入等效全向辐射功率。

:::: definition 等效全向辐射功率 Effective Isotropic Radiated Power
**等效全向辐射功率 Effective Isotropic Radiated Power, EIRP** 是以各向同性天线为参考、表征发射端在最大辐射方向上实际辐射能力的功率指标：

$$
\mathrm{EIRP} = P_t + G_t - L_t.
$$
::::

EIRP 将发射侧的发射功率、天线增益与发射馈线损耗合并为单一参数。利用 EIRP，链路预算方程可紧凑写为 $P_r = \mathrm{EIRP} - L_p + G_r - L_r$。

## 3-4 噪声基底与接收灵敏度 Noise Floor and Receiver Sensitivity

### 3-4-1 噪声系数与接收机噪声基底 Noise Figure and Receiver Noise Floor

仅求出接收功率 $P_r$ 仍无法判定链路能否可靠解调，还必须确定接收机输入端的总噪声电平。回顾第 2 讲，理想接收机在室温 $290\,\mathrm{K}$、带宽 $B$ 内的热噪声功率为 $N = -174 + 10\log_{10} B\,(\mathrm{dBm})$。

然而，实际接收机内部的低噪声放大器、混频器等有源与无源电路还会附加额外内部噪声，使输出信噪比低于输入信噪比。工程上引入**噪声系数 Noise Figure, NF** 来量化接收机自身引入的噪声恶化程度。

> [!NOTE]
> 线性噪声因子定义为接收机输入端与输出端信噪比之比 $F = \mathrm{SNR}_{\mathrm{in}} / \mathrm{SNR}_{\mathrm{out}} \ge 1$，噪声系数即其分贝值 $\mathrm{NF} = 10\log_{10} F\,\mathrm{dB}$。

计入接收机噪声系数后，实际接收机的**噪声基底 Noise Floor** 为

$$
\boxed{
N(\mathrm{dBm}) = -174 + 10\log_{10} B + \mathrm{NF}.
}
$$

其中：

- $N$：接收机总等效输入噪声功率，单位 $\mathrm{dBm}$；
- $B$：接收机工作带宽，单位 $\mathrm{Hz}$；
- $\mathrm{NF}$：接收机噪声系数，单位 $\mathrm{dB}$。

:::: stem L3-E3
某接收机工作在室温 $290\,\mathrm{K}$ 下，带宽 $B = 10\,\mathrm{MHz}$，噪声系数 $\mathrm{NF} = 5\,\mathrm{dB}$。求接收机噪声基底。
::::

:::: solution
$B = 10\,\mathrm{MHz} = 10^7\,\mathrm{Hz}$，故 $10\log_{10}(10^7) = 70\,\mathrm{dB\text{-}Hz}$。代入噪声基底公式可得

$$
N = -174 + 70 + 5 = -99\,\mathrm{dBm}.
$$
::::

---

### 3-4-2 接收灵敏度 Receiver Sensitivity

不同调制编码方案达到目标误码率需要各自对应的最低信噪比 $\mathrm{SNR}_{\min}$。将接收机噪声基底与所需最低信噪比相加，即得到接收机能够正常解调的最低输入信号电平。

:::: definition 接收灵敏度 Receiver Sensitivity
**接收灵敏度 Receiver Sensitivity** $P_{\min}$ 是接收机在满足指定误码率或通信质量要求时所需的最小接收信号功率：

$$
P_{\min} = N + \mathrm{SNR}_{\min}.
$$
::::

例如，若接收机噪声基底 $N = -99\,\mathrm{dBm}$、目标解调所需 $\mathrm{SNR}_{\min} = 8\,\mathrm{dB}$，则接收灵敏度为

$$
P_{\min} = -99 + 8 = -91\,\mathrm{dBm}.
$$

## 3-5 链路余量与最大允许路径损耗 Link Margin and MAPL

### 3-5-1 链路余量与衰落余量 Link Margin and Fade Margin

真实无线信道存在多径衰落、阴影遮挡与气象变化，接收功率并非恒定不变。如果仅按 $P_r = P_{\min}$ 临界设计，任何微小波动都会导致链路中断，因此必须引入链路余量与衰落余量。

:::: definition 链路余量 Link Margin
**链路余量 Link Margin** $M$ 是实际接收信号功率高出接收灵敏度的差值：

$$
M = P_r - P_{\min}.
$$
::::

当 $M > 0$（即 $P_r > P_{\min}$）时链路可用；当 $M < 0$（即 $P_r < P_{\min}$）时链路无法建立。例如，$P_r = -74\,\mathrm{dBm}$、$P_{\min} = -82\,\mathrm{dBm}$ 时，$M = -74 - (-82) = 8\,\mathrm{dB}$。

为抵御接收电平随时间与环境起伏而特意预留的额外功率裕度称为**衰落余量 Fade Margin**。增大衰落余量可显著提升链路鲁棒性，但必须付出相应工程代价：

- 提高发射功率；
- 采用更高增益天线；
- 缩短通信距离；
- 改善接收机灵敏度（降低噪声系数或采用更强纠错编码）。

---

### 3-5-2 最大允许路径损耗 Maximum Allowable Path Loss

在蜂窝网络规划中，往往希望先撇开具体地形传播模型，单独刻画收发设备组合最多能承受多大的空间损耗，再结合传播模型反推小区最大覆盖半径。这一关键桥梁参数即为最大允许路径损耗。

:::: definition 最大允许路径损耗 Maximum Allowable Path Loss
**最大允许路径损耗 Maximum Allowable Path Loss, MAPL** 是接收功率恰好降至接收灵敏度（$P_r = P_{\min}$）时，链路所能承受的最大路径损耗：

$$
\mathrm{MAPL} = P_t + G_t - L_t + G_r - L_r - P_{\min} = \mathrm{EIRP} + G_r - L_r - P_{\min}.
$$
::::

将 MAPL 定义与链路预算方程联立，链路余量也可简洁表示为

$$
\boxed{
M = \mathrm{MAPL} - L_p.
}
$$

例如，给定 $P_t = 20\,\mathrm{dBm}$、$G_t = 10\,\mathrm{dBi}$、$G_r = 14\,\mathrm{dBi}$、$L_t = L_r = 2\,\mathrm{dB}$ 与 $P_{\min} = -82\,\mathrm{dBm}$，则

$$
\mathrm{MAPL} = 20 + 10 - 2 + 14 - 2 - (-82) = 122\,\mathrm{dB}.
$$

若实际路径损耗 $L_p = 114\,\mathrm{dB}$，则链路余量为 $M = 122 - 114 = 8\,\mathrm{dB}$。

## 3-6 上下行链路平衡 Uplink and Downlink Balance

### 3-6-1 瓶颈方向与链路不对称性 Limiting Direction and Link Asymmetry

双向无线通信包含**下行链路 Downlink, DL**（基站到终端）与**上行链路 Uplink, UL**（终端到基站）。即便单方向信号很强，只要另一方向无法解调，双向通信就会中断，因此有效覆盖范围由较弱的一侧决定。

![alt text](<Lecture 3.attachments/l3-uplink-downlink.png>)

如图中两种受限情形所示：

- **上行受限 Uplink Limited**：终端可正常收到基站信号，但基站无法收到终端信号；
- **下行受限 Downlink Limited**：基站可正常收到终端信号，但终端无法收到基站信号。

当上下行两侧的覆盖能力匹配时，称为**平衡路径 Balanced Path**，双方向同时触及覆盖边缘。

> [!NOTE]
> 课件中常将平衡条件简述为“上行路径损耗 $=$ 下行路径损耗”。由于同一物理路径在双向传播中的实际衰减近似互易，工程上真正需要调平的是上下行两侧的**最大允许路径损耗（$\mathrm{MAPL}_{\mathrm{UL}} = \mathrm{MAPL}_{\mathrm{DL}}$）**。

实际移动通信链路天然不对称，根本原因在于基站与用户终端的硬件条件悬殊：

- **基站（BS）**：拥有更高发射功率、更大尺寸的高增益天线以及更优的接收机噪声性能；
- **用户设备（UE）**：受电池容量、机身尺寸、内置低增益天线及法规发射功率上限严格约束。

因此通常有 $P_{t,\mathrm{UL}} \neq P_{t,\mathrm{DL}}$，上下行链路余量往往相差显著，实际蜂窝系统中常呈上行受限特征。

## 3-7 射频链路工程参数 RF Link Engineering Parameters

### 3-7-1 增益与损耗器件 Gain and Loss Components

实际射频前端由多种有源和无源部件构成，按基站（BS）与用户设备（UE）两侧的增益与损耗归类如下：

| 类别 | 基站侧（BS） | 终端侧（UE） |
| --- | --- | --- |
| 增益器件 Gains | 天线、功率放大器（PA）、分集（Diversity）、低噪声放大器（LNA） | 天线、功率放大器（PA） |
| 损耗器件 Losses | 电缆与主馈线、双工器（Duplexer）、合路器（Combiner）、跳线（Jumper）、连接器 | 馈线与内部走线 |

各关键工程参数的典型数量级与设计权衡如下：

- **天线增益**：相对参考天线（或各向同性辐射器）的定向辐射或接收倍数，直接计入 MAPL；手持移动设备受体积限制，天线增益通常较低，约为 $0\,\mathrm{dBi}$；
- **发射功率放大器（TX PA）**：在发射前提升射频信号功率（例如 GSM 基站功放典型值为 $2.5\text{--}32\,\mathrm{W}$），但增大发射功率会同步增加能耗、散热负担、邻小区干扰与硬件成本；
- **低噪声放大器（LNA）**：部署于接收机前端放大微弱信号，增益可达 $20\,\mathrm{dB}$；
- **馈线与连接器损耗**：电缆损耗随长度与工作频率升高而增大，须全部计入 $L_{\mathrm{feed}}$。在 $900\,\mathrm{MHz}$ 下的典型损耗参考值为：
  - $1/2$ 英寸 LDF4-50 跳线：$2.16\,\mathrm{dB} / 100\,\mathrm{ft}$；
  - $7/8$ 英寸 LDF5-50 主馈线：$1.21\,\mathrm{dB} / 100\,\mathrm{ft}$；
  - 单个射频连接器：约 $0.1\,\mathrm{dB}$。

## 3-8 链路预算计算实例 Link Budget Calculations

### 3-8-1 双向链路预算 Two-Way Link Budget

核算双向无线链路可行性时，须分别对下行与上行逐项累加发射功率、天线增益并扣除馈线与路径损耗，比较两侧余量以确定覆盖瓶颈。

:::: stem L3-E4
评估一条长 $5\,\mathrm{km}$、工作在 $2.4\,\mathrm{GHz}$ 的无线链路（自由空间路径损耗为 $114\,\mathrm{dB}$）。接入点（AP）发射功率 $20\,\mathrm{dBm}$、天线增益 $10\,\mathrm{dBi}$、接收灵敏度 $-89\,\mathrm{dBm}$；客户端发射功率 $15\,\mathrm{dBm}$、天线增益 $14\,\mathrm{dBi}$、接收灵敏度 $-82\,\mathrm{dBm}$；两侧电缆损耗均为 $2\,\mathrm{dB}$。分别计算两个方向的接收功率与链路余量，并判断哪一方向受限。
::::

:::: solution
**1. 下行方向（AP 至客户端）**

总有效增益与发射功率叠加后扣除路径损耗：

$$
P_{r,\mathrm{DL}} = 20 + 10 - 2 + 14 - 2 - 114 = 40 - 114 = -74\,\mathrm{dBm}.
$$

客户端接收灵敏度为 $-82\,\mathrm{dBm}$，下行链路余量为

$$
M_{\mathrm{DL}} = -74 - (-82) = 8\,\mathrm{dB}.
$$

**2. 上行方向（客户端至 AP）**

同理计算 AP 端接收功率：

$$
P_{r,\mathrm{UL}} = 15 + 14 - 2 + 10 - 2 - 114 = 35 - 114 = -79\,\mathrm{dBm}.
$$

AP 接收灵敏度为 $-89\,\mathrm{dBm}$，上行链路余量为

$$
M_{\mathrm{UL}} = -79 - (-89) = 10\,\mathrm{dB}.
$$

由于两侧余量均大于零，双向链路均可建立；但 $M_{\mathrm{DL}} = 8\,\mathrm{dB} < M_{\mathrm{UL}} = 10\,\mathrm{dB}$，故该链路受**下行方向**限制。
::::

---

### 3-8-2 单向链路预算 One-Way Link Budgets

:::: stem L3-E5
两座高塔相距 $30\,\mathrm{km}$，均装有增益为 $27\,\mathrm{dBi}$ 的天线，工作频率为 $6\,\mathrm{GHz}$。假设最小可接受接收功率为 $-120\,\mathrm{dBm}$，不计电缆损耗，求所需的最小发射功率。
::::

:::: solution
先由对数路径损耗公式计算 $30\,\mathrm{km}$、$6\,\mathrm{GHz}$ 处的自由空间路径损耗：

$$
L_p = 92.4 + 20\log_{10}(30) + 20\log_{10}(6) \approx 92.4 + 29.54 + 15.56 = 137.5\,\mathrm{dB}.
$$

不计馈线损耗时，链路预算方程为 $P_r = P_t + G_t + G_r - L_p$，反解最小发射功率：

$$
P_t = P_r - G_t - G_r + L_p = -120 - 27 - 27 + 137.5 = -36.5\,\mathrm{dBm}.
$$
::::

:::: stem L3-E6
两副半波偶极子天线（增益均为 $2.15\,\mathrm{dBi}$）相距 $50\,\mathrm{km}$ 并对准最佳接收方向。发射机以 $10\,\mathrm{W}$ 功率在 $144\,\mathrm{MHz}$ 频率馈电，不计电缆损耗。求接收功率。
::::

:::: solution
先将发射功率与工作频率统一单位：

$$
P_t = 10\log_{10}\left(\frac{10\,\mathrm{W}}{1\,\mathrm{mW}}\right) = 10\log_{10}(10^4) = 40\,\mathrm{dBm},
\qquad
f = 144\,\mathrm{MHz} = 0.144\,\mathrm{GHz}.
$$

计算自由空间路径损耗：

$$
L_p = 92.4 + 20\log_{10}(50) + 20\log_{10}(0.144) \approx 92.4 + 33.98 - 16.83 \approx 109.6\,\mathrm{dB}.
$$

代入链路预算方程求得接收功率：

$$
P_r = P_t + G_t + G_r - L_p = 40 + 2.15 + 2.15 - 109.6 \approx -65.3\,\mathrm{dBm}.
$$
::::

## 3-9 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| Friis 传输方程 | $P_r = P_t G_t G_r \left(\dfrac{\lambda}{4\pi d}\right)^2$ | 线性功率域，理想自由空间 |
| 自由空间路径损耗（dB） | $L_p = 92.4 + 20\log_{10} D + 20\log_{10} f$ | $D$ 取 $\mathrm{km}$，$f$ 取 $\mathrm{GHz}$；加倍 $+6\,\mathrm{dB}$ |
| 链路预算方程 | $P_r = P_t + G_t + G_r - L_p - L_{\mathrm{feed}}$ | $L_{\mathrm{feed}} = L_t + L_r$ |
| 等效全向辐射功率 | $\mathrm{EIRP} = P_t + G_t - L_t$ | 合并发射侧所有增益与损耗 |
| 噪声基底与接收灵敏度 | $N = -174 + 10\log_{10} B + \mathrm{NF}$，$P_{\min} = N + \mathrm{SNR}_{\min}$ | $290\,\mathrm{K}$ 室温下，$B$ 取 $\mathrm{Hz}$ |
| 链路余量与 MAPL | $M = P_r - P_{\min} = \mathrm{MAPL} - L_p$ | $M > 0$ 可用；双向覆盖由较小余量一侧决定 |
