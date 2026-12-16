---
title: '2 I Wireless Channel and Large-Scale Path Loss'
description: '2-1 无线信道基础 Fundamentals of Wireless Channels / 2-1-1 噪声、频段划分与信道挑战 Noise, Frequency Bands and Channel Challenges / 无线通信系统中的加性噪声主要包括热噪声 Therma…'
section: 'year4'
category: '移动通信 MC'
order: 3
courseId: 'mc'
updatedAt: '2026-12-14T16:15:00+08:00'
math: true
cover: './attachments/lecture-2-i/large-small-scale-fading.png'
coverAlt: '2 I Wireless Channel and Large-Scale Path Loss'
---
## 章节目录

- [2-1 无线信道基础 Fundamentals of Wireless Channels](#2-1-无线信道基础-fundamentals-of-wireless-channels)
  - [2-1-1 噪声、频段划分与信道挑战 Noise, Frequency Bands and Channel Challenges](#2-1-1-噪声频段划分与信道挑战-noise-frequency-bands-and-channel-challenges)
  - [2-1-2 大尺度与小尺度传播特性 Large-Scale and Small-Scale Propagation Characteristics](#2-1-2-大尺度与小尺度传播特性-large-scale-and-small-scale-propagation-characteristics)
- [2-2 自由空间传播模型 Free Space Propagation Model](#2-2-自由空间传播模型-free-space-propagation-model)
  - [2-2-1 路径损耗定义与 Friis 自由空间方程 Path Loss Definition and Friis Equation](#2-2-1-路径损耗定义与-friis-自由空间方程-path-loss-definition-and-friis-equation)
  - [2-2-2 远场条件与参考距离表示 Far-Field Region and Reference-Distance Form](#2-2-2-远场条件与参考距离表示-far-field-region-and-reference-distance-form)
- [2-3 三种基本传播机制 Three Basic Propagation Mechanisms](#2-3-三种基本传播机制-three-basic-propagation-mechanisms)
  - [2-3-1 反射与两径地面反射模型 Reflection and Two-Ray Ground Reflection Model](#2-3-1-反射与两径地面反射模型-reflection-and-two-ray-ground-reflection-model)
  - [2-3-2 绕射与第一菲涅尔区 Diffraction and First Fresnel Zone](#2-3-2-绕射与第一菲涅尔区-diffraction-and-first-fresnel-zone)
  - [2-3-3 散射与表面粗糙度判据 Scattering and Surface Roughness Criterion](#2-3-3-散射与表面粗糙度判据-scattering-and-surface-roughness-criterion)
- [2-4 实用路径损耗与阴影模型 Log-Distance and Log-Normal Shadowing Models](#2-4-实用路径损耗与阴影模型-log-distance-and-log-normal-shadowing-models)
  - [2-4-1 对数距离与多折点路径损耗模型 Log-Distance and Multi-Breakpoint Models](#2-4-1-对数距离与多折点路径损耗模型-log-distance-and-multi-breakpoint-models)
  - [2-4-2 对数正态阴影与链路预算 Log-Normal Shadowing and Link Budget Design](#2-4-2-对数正态阴影与链路预算-log-normal-shadowing-and-link-budget-design)
- [2-5 经验传播预测模型 Empirical Propagation Models](#2-5-经验传播预测模型-empirical-propagation-models)
  - [2-5-1 室外 Okumura 与 Hata 模型 Outdoor Okumura and Hata Models](#2-5-1-室外-okumura-与-hata-模型-outdoor-okumura-and-hata-models)
  - [2-5-2 室内穿透与楼层衰减模型 Indoor Partition and Floor Attenuation Models](#2-5-2-室内穿透与楼层衰减模型-indoor-partition-and-floor-attenuation-models)
- [2-6 本讲小结 Summary](#2-6-本讲小结-summary)

## 2-1 无线信道基础 Fundamentals of Wireless Channels

### 2-1-1 噪声、频段划分与信道挑战 Noise, Frequency Bands and Channel Challenges

无线通信系统中的加性噪声主要包括**热噪声 Thermal Noise**、**交调噪声 Inter-Modulation Noise**、**串音 Crosstalk** 与**脉冲噪声 Impulse Noise**。其中热噪声由非零温度下电子电路中电子的无规则热运动产生，与频率无关，在课程中通常建模为零均值**加性白高斯噪声 Additive White Gaussian Noise, AWGN**，满足 $n \sim \mathcal{N}(0, \sigma^2)$。

在带宽 $B$（$\mathrm{Hz}$）内，热噪声功率为

$$
N = N_0 B,
$$

其中 $N_0$ 为噪声单边功率谱密度（$\mathrm{W/Hz}$）。

无线电波按载频高低划分为不同频段，各频段对应不同的大气传播机制：

| 频段分类 | 缩写 | 频率范围 | 典型传播方式与大气层 |
| --- | :---: | :---: | --- |
| 极低频 Extremely Low | ELF | $< 300\,\mathrm{Hz}$ | 地波（Ground wave） |
| 甚低频 / 低频 | VLF / LF | $3\text{--}300\,\mathrm{kHz}$ | 地波、电离层反射 |
| 中频 Medium | MF | $300\,\mathrm{kHz}\text{--}3\,\mathrm{MHz}$ | 地波 / 天波 |
| 高频 High | HF | $3\text{--}30\,\mathrm{MHz}$ | 天波（Sky wave，电离层反射） |
| 甚高频 Very High | VHF | $30\text{--}300\,\mathrm{MHz}$ | 空间波、视距（LOS）、对流层 |
| 特高频 Ultra High | UHF | $300\,\mathrm{MHz}\text{--}3\,\mathrm{GHz}$ | 空间波、移动蜂窝主力频段 |
| 超高频 Super High | SHF | $3\text{--}30\,\mathrm{GHz}$ | 空间波、5G 中高频与卫星链路 |
| 极高频 / 至高频 | EHF / THF | $30\text{--}3000\,\mathrm{GHz}$ | 毫米波、太赫兹、星间通信（Ka 及以上） |

无线信道的传输畸变可分为**时变乘性衰落 Multiplicative Fading**（由多径传播与终端移动引起）与**加性干扰噪声 Additive Noise and Interference** 两类，基本输入输出关系写为

$$
y_t = h_t x_t + n_t,
$$

其中信道冲激响应记作 $h(t, \tau)$。受乘性信道与干扰共同制约，接收端信噪比与信道容量满足

$$
\mathrm{SNR} = \frac{\lvert h \rvert^2 P_x}{P_{\mathrm{noise}} + P_{\mathrm{interference}}} \propto \frac{P_{\mathrm{RX}}}{P_{\mathrm{noise}}},
\qquad
C = B \log_2{(1 + \mathrm{SNR})}.
$$

---

### 2-1-2 大尺度与小尺度传播特性 Large-Scale and Small-Scale Propagation Characteristics

将无线信道乘性衰落分解为大尺度与小尺度两部分 $h_t = h_{t,1} h_{t,2}$，接收信号功率随收发距离 $d = vt$ 的变化呈现三个不同空间尺度的机制：

![alt text](<./attachments/lecture-2-i/large-small-scale-fading.png>)

- **路径损耗 Path Loss**：由传播距离引起的平均功率衰减（包含平均阴影效应），变化尺度约为 $100\text{--}1000\,\mathrm{m}$，对应图中的极慢变趋势（Very slow）；
- **阴影效应 Shadowing**：由地形起伏与建筑物遮挡导致的局部均值随机起伏，室外变化尺度约为 $10\text{--}100\,\mathrm{m}$（室内更小），对应图中的慢变包络（Slow）；
- **多径衰落 Multipath Fading**：由多条传播路径相干叠加引起的剧烈幅相起伏，空间尺度仅为若干个波长（时间尺度为毫秒至秒级），对应图中的快变波动（Fast）。

路径损耗与阴影效应合称**大尺度传播模型 Large-Scale Propagation Models**，用于预测大范围距离上的平均接收场强与小区覆盖半径；多径衰落对应**小尺度衰落模型 Small-Scale Fading Models**，将在 2 II 专题讨论。

## 2-2 自由空间传播模型 Free Space Propagation Model

### 2-2-1 路径损耗定义与 Friis 自由空间方程 Path Loss Definition and Friis Equation

:::: definition 路径损耗与路径增益 Path Loss and Path Gain
**路径损耗 Path Loss** 定义为发射功率 $P_t$ 与接收功率 $P_r$ 之比的对数值（$\mathrm{dB}$），**路径增益 Path Gain** 为路径损耗的相反数：

$$
PL\,(\mathrm{dB}) = 10\log_{10}{\left( \frac{P_t}{P_r} \right)},
\qquad
G_P = -PL = 10\log_{10}{\left( \frac{P_r}{P_t} \right)}.
$$
::::

当发射机与接收机之间存在无遮挡的**视距 Line of Sight, LOS** 直射路径且周围无反射与散射物时，电磁波沿直线传播，称为**自由空间传播 Free Space Propagation**（实际大气中还受 $\mathrm{O_2}$ 与 $\mathrm{H_2O}$ 分子吸收影响）。

:::: definition Friis 自由空间传播方程 Friis Free Space Equation
在无遮挡自由空间中，收发天线相距 $d$ 时，接收功率为

$$
P_r(d) = \frac{P_t G_t G_r \lambda^2}{(4\pi)^2 d^2 L} = \frac{P_t G_t G_r}{L} \left( \frac{\lambda}{4\pi d} \right)^2 \quad \mathrm{(W)}.
$$
::::

其中：
- $P_t$：发射功率（$\mathrm{W}$）；
- $G_t, G_r$：发射天线与接收天线增益（无量纲），与有效孔径面积 $A_e$ 的关系为 $G = \dfrac{4\pi A_e}{\lambda^2}$；
- $\lambda$：载波波长，$\lambda = \dfrac{c}{f} = \dfrac{2\pi c}{\omega}$（$\mathrm{m}$），$c = 3 \times 10^8\,\mathrm{m/s}$；
- $d$：收发天线间距（$\mathrm{m}$）；
- $L \ge 1$：与传播无关的系统杂项损耗（馈线、连接器、合路器等），无损时取 $L = 1$。

当 $L = 1$ 时，自由空间路径损耗为

$$
PL\,(\mathrm{dB}) = 10\log_{10}{\left( \frac{P_t}{P_r} \right)}
= -10\log_{10}{\left[ \frac{G_t G_r \lambda^2}{(4\pi d)^2} \right]}
= -10\log_{10}{\left[ \frac{c^2 G_t G_r}{(4\pi f d)^2} \right]}.
$$

将载波频率 $f$ 的单位统一为 $\mathrm{MHz}$、传播距离 $d$ 的单位统一为 $\mathrm{km}$，代入 $c = 3 \times 10^8\,\mathrm{m/s}$ 整理常数项 $20\log_{10}{(4\pi \times 10^9 / (3 \times 10^8))} \approx 32.45$，可得工程常用表达式：

$$
\boxed{
PL\,(\mathrm{dB}) = 32.45 + 20\log_{10}{(f\,[\mathrm{MHz}])} + 20\log_{10}{(d\,[\mathrm{km}])} - 10\log_{10}{(G_t)} - 10\log_{10}{(G_r)}.
}
$$

若收发天线均为各向同性归一化天线（$G_t G_r = 1$），上式简化为 $PL\,(\mathrm{dB}) = 32.45 + 20\log_{10}{f} + 20\log_{10}{d}$。在功率换算中，以 $1\,\mathrm{mW}$ 为基准的绝对功率单位 $\mathrm{dBm}$ 定义为

$$
P\,(\mathrm{dBm}) = 10\log_{10}{\left( P\,[\mathrm{mW}] \right)},
\qquad
1\,\mathrm{W} = 30\,\mathrm{dBm},
\qquad
PL\,(\mathrm{dB}) = P_{t,\mathrm{dBm}} - P_{r,\mathrm{dBm}}.
$$

:::: stem L2-E1
某无线通信系统遵循 Friis 自由空间传播模型，发射功率 $P_t = 10\,\mathrm{W}$，发射天线增益 $G_t = 1$，接收天线增益 $G_r = 0.8$，载波频率 $f = 20\,\mathrm{MHz}$（即 $0.02\,\mathrm{GHz}$），收发距离 $d = 100\,\mathrm{m}$，$L = 1$。求路径损耗（$\mathrm{dB}$）与接收功率（$\mathrm{W}$ 与 $\mathrm{dBm}$）。
::::

:::: solution
载波波长为 $\lambda = \dfrac{c}{f} = \dfrac{3 \times 10^8}{20 \times 10^6} = 15\,\mathrm{m}$。由 Friis 方程直接计算接收功率：

$$
P_r = P_t G_t G_r \left( \frac{\lambda}{4\pi d} \right)^2
= 10 \times 1 \times 0.8 \times \left( \frac{15}{4\pi \times 100} \right)^2
\approx 1.14 \times 10^{-3}\,\mathrm{W} = 1.14\,\mathrm{mW}.
$$

换算为 $\mathrm{dBm}$ 得 $P_r \approx 10\log_{10}{(1.14)} \approx 0.57\,\mathrm{dBm}$。亦可先利用工程公式（$f = 20\,\mathrm{MHz}$，$d = 0.1\,\mathrm{km}$）求路径损耗：

$$
PL\,(\mathrm{dB}) = 32.45 + 20\log_{10}{(20)} + 20\log_{10}{(0.1)} - 10\log_{10}{(1 \times 0.8)}
\approx 32.45 + 26.02 - 20.00 + 0.97 = 39.44\,\mathrm{dB}.
$$

因 $P_t = 10\,\mathrm{W} = 40\,\mathrm{dBm}$，故 $P_r(\mathrm{dBm}) = 40 - 39.44 = 0.56\,\mathrm{dBm}$。
::::

---

### 2-2-2 远场条件与参考距离表示 Far-Field Region and Reference-Distance Form

Friis 自由空间模型仅在发射天线的**远场区 Far-Field Region**（又称夫琅禾费区）内成立，即传播距离 $d$ 须大于**远场距离 Fraunhofer Distance** $d_f$：

:::: definition 夫琅禾费远场距离 Fraunhofer Distance
设发射天线的最大线性物理尺寸为 $D$，载波波长为 $\lambda$，则远场边界距离为

$$
d_f = \frac{2D^2}{\lambda},
$$

且同时要求满足 $d_f \gg D$ 与 $d_f \gg \lambda$。
::::

当参考点距离 $d_0$ 与待测距离 $d$ 均处于远场区（$d \ge d_0 \ge d_f$）时，将两处 Friis 方程相除可消去 $P_t, G_t, G_r, \lambda$，得到以参考点功率 $P_r(d_0)$ 表示的相对衰减关系：

$$
P_r(d) = P_r(d_0) \left( \frac{d_0}{d} \right)^2,
\qquad
P_r(d)\,(\mathrm{dBm}) = P_r(d_0)\,(\mathrm{dBm}) + 20\log_{10}{\left( \frac{d_0}{d} \right)},
\qquad
d \ge d_0 \ge d_f.
$$

## 2-3 三种基本传播机制 Three Basic Propagation Mechanisms

实际移动通信环境常为**非视距 Non-Line of Sight, NLOS** 传播，电磁波与障碍物相互作用主要包含三种基本物理机制：

![alt text](<./attachments/lecture-2-i/three-propagation-mechanisms.png>)

- **反射 Reflection**：电磁波入射至尺寸远大于波长的平滑表面（如墙面、地面）时发生镜面反射；
- **绕射 Diffraction**：发射机与接收机间存在尖锐边缘障碍物（如高楼屋顶、山脊）时，电磁波绕过边缘进入阴影区；
- **散射 Scattering**：电磁波穿过含大量小尺寸障碍物的介质或入射至粗糙表面（如树叶、路标、灯柱）时向多方向辐射能量。

### 2-3-1 反射与两径地面反射模型 Reflection and Two-Ray Ground Reflection Model

在室外移动信道中，除直射路径 $d'$ 外，信号还经地面反射以路径 $d''$ 到达接收机，构成**两径地面反射模型 Two-Ray Ground Reflection Model**。设发射天线高度为 $h_t$、接收天线高度为 $h_r$、水平收发距离为 $d$，两径路程差为 $\Delta l = d'' - d'$，对应相位差 $\Delta\phi = 2\pi \Delta l / \lambda$，地面反射系数为 $R$，则合成接收功率近似为

![alt text](<./attachments/lecture-2-i/two-ray-geometry.png>)

$$
P_r \approx P_t G_t G_r \left( \frac{\lambda}{4\pi d} \right)^2 \left| 1 + R e^{j\Delta\phi} \right|^2.
$$

在大距离条件 $h_r < h_t \ll d$ 下，掠射角 $\theta \approx 0$，地面反射系数 $R \approx -1$，路程差近似为 $\Delta l \approx \dfrac{2 h_t h_r}{d}$。当 $\Delta\phi \ll 1$ 时，$\left| 1 - e^{j\Delta\phi} \right| \approx \Delta\phi = \dfrac{4\pi h_t h_r}{\lambda d}$，代入上式得远距两径接收功率：

$$
\boxed{
P_r = P_t G_t G_r \frac{h_t^2 h_r^2}{d^4} \propto \frac{1}{d^4}.
}
$$

相比自由空间模型 $P_r \propto d^{-2}$ 与 $P_r \propto f^{-2}$，远距两径模型的接收功率按 $d^{-4}$ 快速衰减（每十倍距离衰减 $40\,\mathrm{dB}$），且在大距离近似下与载波频率 $f$ 无关，而与天线高度平方乘积 $h_t^2 h_r^2$ 成正比。

若信道中存在 1 条直射径与 $N-1$ 条反射径，其合成接收功率推广为

$$
P_r = P_t G_t G_r \left( \frac{\lambda}{4\pi d} \right)^2 \left| 1 + \sum_{i=1}^{N-1} R_i e^{j\Delta\phi_i} \right|^2.
$$

---

### 2-3-2 绕射与第一菲涅尔区 Diffraction and First Fresnel Zone

根据**惠更斯原理 Huygens' Principle**，波阵面上的每一点均可视为产生次级子波的点源，各次级子波叠加形成新的传播波前。绕射即次级子波向障碍物后方阴影区传播的结果。

设障碍物顶端位于距发射端 $d_1$、距接收端 $d_2$ 处（总距 $d = d_1 + d_2$），顶端高出收发连线（LOS）的高度为 $h$（$h \ll d_1, d_2$）。绕射路径 $S_0 + S_1$ 相对直射路径 $d$ 的超额路程差 $\Delta$ 与相位差 $\phi$ 分别为

$$
\Delta = S_0 + S_1 - d \approx \frac{h^2}{2}\left( \frac{1}{d_1} + \frac{1}{d_2} \right),
\qquad
\phi = \frac{2\pi \Delta}{\lambda} \approx \pi h^2 \frac{d_1 + d_2}{\lambda d_1 d_2}.
$$

:::: definition 第一菲涅尔区 First Fresnel Zone
使绕射路径相对直射路径产生 $\phi = \pi$（即半波长 $\Delta = \lambda/2$）相位差的椭球面边界，定义为**第一菲涅尔区 First Fresnel Zone**，其横截面半径为

$$
F_1 = \sqrt{\frac{\lambda d_1 d_2}{d}} = \sqrt{\frac{c d_1 d_2}{f d}}.
$$
::::

![alt text](<./attachments/lecture-2-i/fresnel-zone-ellipsoid.png>)

各阶菲涅尔区对接收场强的贡献依次递减（$E_1 > E_2 > E_3 > \cdots$）且相邻区反相，接收点总场强约等于第一菲涅尔区单独贡献场强的一半：$E \approx E_1 / 2$。工程判据如下：

- 若障碍物未侵入第一菲涅尔区内部（$h < -F_1$），绕射损耗极小，可近似按自由空间处理；
- 当载频升高时（$f \uparrow \implies \lambda \downarrow \implies F_1 \downarrow$），第一菲涅尔区变窄；
- 相同障碍物高度下，若遮挡区域占第一菲涅尔区比例越大，绕射损耗越严重，接收信号越弱。

---

### 2-3-3 散射与表面粗糙度判据 Scattering and Surface Roughness Criterion

粗糙表面或不规则小目标（树叶、交通标志、灯杆等）将入射电磁波向多个方向散射，原本可能被吸收的部分能量经散射抵达接收端，使实际接收信号往往高于纯反射与绕射模型的预测值。

![alt text](<./attachments/lecture-2-i/scattering-rough-surface.png>)

采用**瑞利粗糙度判据 Rayleigh Criterion** 判断表面是否粗糙，临界起伏高度 $h_c$ 定义为

$$
\boxed{
h_c = \frac{\lambda}{8 \sin{\theta_i}},
}
$$

其中 $\theta_i$ 为入射掠射角。若表面实际最小到最大高度差 $h < h_c$，视为光滑表面（镜面反射为主）；若 $h > h_c$，视为粗糙表面（发生显著散射）。

## 2-4 实用路径损耗与阴影模型 Log-Distance and Log-Normal Shadowing Models

### 2-4-1 对数距离与多折点路径损耗模型 Log-Distance and Multi-Breakpoint Models

综合自由空间传播（$P_r \propto d^{-2}$）与远距两径反射模型（$P_r \propto d^{-4}$），实际复杂环境中的平均接收功率随距离的幂次律衰减可统一建模为**对数距离路径损耗模型 Log-Distance Path Loss Model**。

:::: definition 对数距离路径损耗模型 Log-Distance Path Loss Model
设已知远场参考距离 $d_0$ 处的路径损耗为 $\overline{PL}(d_0)$，路径损耗指数为 $n$，则任意距离 $d \ge d_0$ 处的平均路径损耗与接收功率满足

$$
\overline{PL}(d)\,(\mathrm{dB}) = \overline{PL}(d_0) + 10 n \log_{10}{\left( \frac{d}{d_0} \right)},
\qquad
P_r(d)\,(\mathrm{dBm}) = P_r(d_0)\,(\mathrm{dBm}) - 10 n \log_{10}{\left( \frac{d}{d_0} \right)}.
$$
::::

对于 $1\text{--}2\,\mathrm{GHz}$ 低增益天线，室内参考距离通常取 $d_0 = 1\,\mathrm{m}$，室外取 $d_0 = 100\,\mathrm{m}$ 或 $1\,\mathrm{km}$。**路径损耗指数 Path Loss Exponent** $n$ 反映路径损耗随距离增长的速率（对数坐标下斜率为 $10n\,\mathrm{dB/decade}$），典型场景取值如下：

| 通信场景 | 路径损耗指数 $n$ |
| --- | :---: |
| 自由空间（Free space） | $2$ |
| 城区蜂窝（Urban） | $2.7\text{--}3.5$ |
| 阴影遮挡城区（Shadowed urban） | $3\text{--}5$ |
| 室内视距（Indoor LOS） | $1.6\text{--}1.8$ |
| 室内非视距（Indoor NLOS） | $2\text{--}6$ |

:::: tip
室内 LOS 场景的 $n$ 可小于 $2$（约 $1.6\text{--}1.8$），原因是走廊墙面、天花板与地板形成的波导效应将多径反射能量汇聚至接收端。
::::

:::: stem L2-E2
已知接收机灵敏度（最小可用信号电平）为 $-100\,\mathrm{dBm}$，参考距离 $d_0 = 100\,\mathrm{m}$ 处接收功率 $P_r(d_0) = -24.5\,\mathrm{dBm}$（$P_t = 50\,\mathrm{W}$，$G_t = G_r = 1$，$f = 900\,\mathrm{MHz}$）。分别求路径损耗指数 $n = 2$ 与 $n = 4$ 时的最大覆盖距离 $d$。
::::

:::: solution
由对数距离模型 $P_r(d) = P_r(d_0) - 10 n \log_{10}{(d / d_0)}$，令 $P_r(d) = -100\,\mathrm{dBm}$，有

$$
10 n \log_{10}{\left( \frac{d}{100} \right)} = -24.5 - (-100) = 75.5\,\mathrm{dB}.
$$

当 $n = 2$ 时：

$$
\log_{10}{\left( \frac{d}{100} \right)} = \frac{75.5}{20} = 3.775
\implies
d = 100 \times 10^{3.775} \approx 5.96 \times 10^5\,\mathrm{m} = 596\,\mathrm{km}.
$$

当 $n = 4$ 时：

$$
\log_{10}{\left( \frac{d}{100} \right)} = \frac{75.5}{40} = 1.8875
\implies
d = 100 \times 10^{1.8875} \approx 7.72 \times 10^3\,\mathrm{m} = 7.72\,\mathrm{km}.
$$

由此可见，路径损耗指数增大使有效覆盖半径急剧缩小。
::::

在实际多径测量中，不同距离区间的衰减斜率并不相同（如近距接近自由空间 $d^{-2}$，越过折点距离后转为两径 $d^{-4}$），因而引入**多折点对数距离模型 Multi-Breakpoint Log-Distance Path Loss Model**。设折点依次为 $d_0, d_1, d_2, \dots$，对应区间路径损耗指数为 $n_0, n_1, \dots$：

![alt text](<./attachments/lecture-2-i/multi-breakpoint-curve.png>)

$$
P_r(d) = \begin{cases}
\propto d^{-2}, & d_f \le d \le d_0, \\[6pt]
P_r(d_0) \left( \dfrac{d_0}{d} \right)^{n_0}, & d_0 \le d \le d_1, \\[8pt]
P_r(d_1) \left( \dfrac{d_1}{d} \right)^{n_1}, & d_1 \le d \le d_2.
\end{cases}
$$

对于 $d \ge d_1$，其对数形式为分段累加：

$$
P_r(d)\,(\mathrm{dB}) = P_r(d_1) - 10 n_1 \log_{10}{\left( \frac{d}{d_1} \right)}
= P_r(d_0) - 10 n_0 \log_{10}{\left( \frac{d_1}{d_0} \right)} - 10 n_1 \log_{10}{\left( \frac{d}{d_1} \right)}.
$$

:::: stem L2-E3
发射功率 $P_t = 50\,\mathrm{W}$，载波频率 $f = 1000\,\mathrm{MHz}$（假设 $G_t = G_r = 1$）。信道采用折点模型：$d < 50\,\mathrm{m}$ 时按自由空间传播；$d \ge 50\,\mathrm{m}$ 时接收功率与 $d^{-n}$ 成正比。

1. 当基站与移动台相距 $d = 8500\,\mathrm{m}$、$n = 4$ 时，求移动台接收功率；
2. 若系统带宽 $B = 10\,\mathrm{Hz}$，AWGN 单边功率谱密度 $N_0 = 1.143 \times 10^{-12}\,\mathrm{W/Hz}$，求该链路的最大无差错传输速率。
::::

:::: solution
1. 载波波长 $\lambda = c/f = 0.3\,\mathrm{m}$。在折点 $d_0 = 50\,\mathrm{m}$ 处，由自由空间模型得

$$
P_r(d_0) = P_t G_t G_r \left( \frac{\lambda}{4\pi d_0} \right)^2
= 50 \times \left( \frac{0.3}{4\pi \times 50} \right)^2
\approx 1.14 \times 10^{-5}\,\mathrm{W}.
$$

在 $d = 8500\,\mathrm{m}$ 处（$n = 4$）：

$$
P_r(8500) = P_r(50)\left( \frac{50}{8500} \right)^4
= 1.14 \times 10^{-5} \times \left( \frac{1}{170} \right)^4
\approx 1.365 \times 10^{-14}\,\mathrm{W} \approx -108.65\,\mathrm{dBm}.
$$

2. 接收机带宽内噪声功率为 $N = N_0 B = 1.143 \times 10^{-12} \times 10 = 1.143 \times 10^{-11}\,\mathrm{W}$，信噪比与香农信道容量分别为

$$
\mathrm{SNR} = \frac{P_r(8500)}{N_0 B} \approx \frac{1.365 \times 10^{-14}}{1.143 \times 10^{-11}} \approx 1.194 \times 10^{-3},
$$

$$
C = B \log_2{(1 + \mathrm{SNR})} \approx 10 \log_2{(1 + 1.194 \times 10^{-3})} \approx 1.72 \times 10^{-2}\,\mathrm{bit/s}.
$$
::::

---

### 2-4-2 对数正态阴影与链路预算 Log-Normal Shadowing and Link Budget Design

对数距离模型仅给出相同收发距离 $d$ 上所有测量位置的**系综平均路径损耗** $\overline{PL}(d)$。实际中相同距离处的周边障碍物（建筑、地形起伏）各异，导致实测路径损耗围绕均值随机波动，服从对数尺度下的高斯分布，称为**对数正态阴影 Log-Normal Shadowing**。

:::: definition 对数正态阴影模型 Log-Normal Shadowing Model
任意距离 $d$ 处的路径损耗（$\mathrm{dB}$）表示为平均路径损耗与零均值高斯随机变量 $X_\sigma$ 之和：

$$
PL(d)\,[\mathrm{dB}] = \overline{PL}(d) + X_\sigma = \overline{PL}(d_0) + 10 n \log_{10}{\left( \frac{d}{d_0} \right)} + X_\sigma,
$$

其中 $X_\sigma \sim \mathcal{N}(0, \sigma^2)$（单位 $\mathrm{dB}$），概率密度函数为

$$
f(X_\sigma) = \frac{1}{\sqrt{2\pi}\,\sigma} \exp{\left( -\frac{X_\sigma^2}{2\sigma^2} \right)}.
$$
::::

阴影标准差 $\sigma$（$\mathrm{dB}$）随工作频段升高及地形起伏高度差 $\Delta h$ 增大而增大（例如在 $900\,\mathrm{MHz}$ 下，平坦城区 $\Delta h < 20\,\mathrm{m}$ 时 $\sigma \approx 6.5\,\mathrm{dB}$，郊区约 $8\,\mathrm{dB}$，山地起伏 $\Delta h = 300\,\mathrm{m}$ 时可达 $24\,\mathrm{dB}$）。

计入对数正态阴影后，某距离 $d$ 处接收功率 $P_r(d) = P_t - PL(d)$ 为正态随机变量，其均值为 $\mathrm{E}[P_r(d)] = P_t - \overline{PL}(d)$，标准差为 $\sigma$。定义两项覆盖可靠性指标：

- **信号可靠性 / 边缘覆盖概率 Signal Reliability**：距离 $d$ 处接收信号电平超过门限 $\gamma$ 的概率，

$$
\boxed{
\Pr\left( P_r(d) > \gamma \right) = Q\left( \frac{\gamma - \mathrm{E}[P_r(d)]}{\sigma} \right),
\qquad
Q(z) = \frac{1}{\sqrt{2\pi}} \int_z^{\infty} \exp{\left( -\frac{x^2}{2} \right)}\,dx.
}
$$

- **小区面积可靠性 Cell Reliability**：半径为 $R$ 的圆形小区内，接收信号电平超过门限 $\gamma$ 的有效服务面积占比，

$$
U(\gamma) = \frac{1}{\pi R^2} \iint \Pr\left( P_r(d) > \gamma \right)\,dA.
$$

**链路预算 Link Budget** 综合发射功率、收发天线增益、馈线/合路器损耗、路径损耗与**衰落余量 Fading Margin**（用于克服阴影与快衰落引起的接收功率下探），核验接收端是否满足解调所需的信噪比门限。

![alt text](<./attachments/lecture-2-i/shadowing-fading-margin.png>)

:::: stem L2-E4
某移动通信链路预算参数如下：发射功率 $25\,\mathrm{dBm}$，发射端合路器及连接器损耗 $15\,\mathrm{dB}$，发射天线增益 $G_{\mathrm{TX}} = 5\,\mathrm{dB}$；发射端至 $100\,\mathrm{m}$ 折点路径损耗 $69.6\,\mathrm{dB}$，$100\,\mathrm{m}$ 至 $2\,\mathrm{km}$ 路径损耗 $50.4\,\mathrm{dB}$，衰落余量 $15\,\mathrm{dB}$，接收天线增益 $G_{\mathrm{RX}} = 10\,\mathrm{dB}$，接收机热噪声功率 $-130\,\mathrm{dBm}$。求等效全向辐射功率（EIRP）、接收信号功率 $P_{\mathrm{RX}}$ 与信噪比门限 $\mathrm{SNR}_{\mathrm{th}}$。
::::

:::: solution
1. **等效全向辐射功率 EIRP**：

$$
\mathrm{EIRP} = P_{\mathrm{TX}} - L_{\mathrm{misc}} + G_{\mathrm{TX}} = 25 - 15 + 5 = 15\,\mathrm{dBm}.
$$

2. **接收信号功率 $P_{\mathrm{RX}}$**：

$$
P_{\mathrm{RX}} = \mathrm{EIRP} - PL_1 - PL_2 - M_{\mathrm{fading}} + G_{\mathrm{RX}}
= 15 - 69.6 - 50.4 - 15 + 10 = -110\,\mathrm{dBm}.
$$

3. **接收端信噪比门限 $\mathrm{SNR}_{\mathrm{th}}$**：

$$
\mathrm{SNR}_{\mathrm{th}} = P_{\mathrm{RX}} - N = -110 - (-130) = 20\,\mathrm{dB}.
$$
::::

## 2-5 经验传播预测模型 Empirical Propagation Models

### 2-5-1 室外 Okumura 与 Hata 模型 Outdoor Okumura and Hata Models

工程网络规划常基于大量实测曲线拟合经验传播模型。室外常用模型包括 Longley-Rice 模型、Okumura-Hata 模型与 Walfisch-Bertoni 模型。

1. **Okumura 模型**（适用范围：$150\text{--}1920\,\mathrm{MHz}$，距离 $1\text{--}100\,\mathrm{km}$）：

$$
L_{50}\,(\mathrm{dB}) = L_F + A_{mu}(f, d) - G(h_{te}) - G(h_{re}) - G_{\mathrm{AREA}},
$$

其中 $L_F$ 为自由空间损耗，$A_{mu}(f, d)$ 为相对于自由空间的中值衰减，$G_{\mathrm{AREA}}$ 为由环境类型查表得到的增益修正因子（开阔区、准开阔区、郊区），基站有效高度 $h_{te}$ 与移动台有效高度 $h_{re}$ 的天线高度增益因子为

$$
\begin{aligned}
G(h_{te}) &= 20\log_{10}{\left( \frac{h_{te}}{200} \right)}, && 30\,\mathrm{m} < h_{te} < 1000\,\mathrm{m}, \\[6pt]
G(h_{re}) &= \begin{cases}
10\log_{10}{\left( \dfrac{h_{re}}{3} \right)}, & h_{re} \le 3\,\mathrm{m}, \\[6pt]
20\log_{10}{\left( \dfrac{h_{re}}{3} \right)}, & 3\,\mathrm{m} < h_{re} < 10\,\mathrm{m}.
\end{cases}
\end{aligned}
$$

2. **Hata 模型**（Okumura 实测曲线的解析拟合公式，适用范围 $150\text{--}1500\,\mathrm{MHz}$）：城区标准路径损耗中值为

$$
L_{50}(\mathrm{urban})\,(\mathrm{dB}) = 69.55 + 26.16\log_{10}{f_c} - 13.82\log_{10}{h_{te}} - a(h_{re}) + \left( 44.9 - 6.55\log_{10}{h_{te}} \right)\log_{10}{d},
$$

其中 $f_c$ 单位为 $\mathrm{MHz}$，$h_{te}, h_{re}$ 单位为 $\mathrm{m}$，$d$ 单位为 $\mathrm{km}$；中小城市移动台天线高度修正因子为

$$
a(h_{re}) = \left( 1.1\log_{10}{f_c} - 0.7 \right) h_{re} - \left( 1.56\log_{10}{f_c} - 0.8 \right)\,\mathrm{dB}.
$$

---

### 2-5-2 室内穿透与楼层衰减模型 Indoor Partition and Floor Attenuation Models

室内传播除遵循对数距离衰减外，还需计入墙体隔断与楼板穿透附加损耗：

$$
L(d) = L(d_0) + 10 n \log_{10}{\left( \frac{d}{d_0} \right)} + \zeta,
$$

$$
\overline{L(d)} = L(d_0) + 10 n_F \log_{10}{\left( \frac{d}{d_0} \right)} + \mathrm{FAF},
$$

其中 $\zeta$ 表示同层隔断与阴影附加损耗，$n_F$ 为同层路径损耗指数，**楼层衰减因子 Floor Attenuation Factor, FAF** 表征电磁波穿透多层楼板引入的附加衰减（典型办公楼穿透 1 层楼板 FAF 约 $13\text{--}16\,\mathrm{dB}$，穿透 3 层可达 $24\text{--}32\,\mathrm{dB}$）。

## 2-6 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 无线信道三类尺度 | 路径损耗（$100\text{--}1000\,\mathrm{m}$）、阴影（$10\text{--}100\,\mathrm{m}$）、多径衰落（若干波长） | $y_t = h_{t,1} h_{t,2} x_t + n_t$ |
| Friis 自由空间方程 | $P_r = \dfrac{P_t G_t G_r}{L}\left(\dfrac{\lambda}{4\pi d}\right)^2$，$PL = 32.45 + 20\log_{10}{f} + 20\log_{10}{d} - G_{t,\mathrm{dB}} - G_{r,\mathrm{dB}}$ | $f$ 用 $\mathrm{MHz}$，$d$ 用 $\mathrm{km}$；要求 $d \ge d_f = 2D^2/\lambda$ |
| 两径地面反射模型 | $P_r = P_t G_t G_r \dfrac{h_t^2 h_r^2}{d^4} \propto d^{-4}$ | 远距条件 $h_r < h_t \ll d$，与载频无关 |
| 第一菲涅尔区半径 | $F_1 = \sqrt{\dfrac{\lambda d_1 d_2}{d}}$ | 障碍物不侵入第一菲涅尔区时绕射损耗可忽略 |
| 瑞利粗糙度判据 | $h_c = \dfrac{\lambda}{8\sin{\theta_i}}$ | 表面起伏 $h > h_c$ 时发生显著散射 |
| 对数正态阴影模型 | $PL(d) = \overline{PL}(d_0) + 10n\log_{10}{(d/d_0)} + X_\sigma$ | $X_\sigma \sim \mathcal{N}(0, \sigma^2)$；信号可靠性 $\Pr(P_r > \gamma) = Q\!\left(\dfrac{\gamma - \mathrm{E}[P_r]}{\sigma}\right)$ |
| 室外 / 室内经验模型 | Okumura-Hata 模型、室内楼层衰减模型（FAF） | 工程网络覆盖与链路预算依据 |
