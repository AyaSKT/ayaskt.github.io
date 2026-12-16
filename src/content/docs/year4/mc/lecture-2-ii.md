---
title: '2 II Small-Scale Fading and Multipath'
description: '2-7 多径传播与多普勒频移 Multipath Propagation and Doppler Shift / 2-7-1 多径叠加与小尺度衰落成因 Multipath Superposition and Causes of Fading / 在实际无线环境中，发射信号经视距（…'
section: 'year4'
category: '移动通信 MC'
order: 4
courseId: 'mc'
updatedAt: '2026-12-14T16:30:00+08:00'
math: true
cover: './attachments/lecture-2-ii/jakes-doppler-spectrum.png'
coverAlt: '2 II Small-Scale Fading and Multipath'
---
## 章节目录

- [2-7 多径传播与多普勒频移 Multipath Propagation and Doppler Shift](#2-7-多径传播与多普勒频移-multipath-propagation-and-doppler-shift)
  - [2-7-1 多径叠加与小尺度衰落成因 Multipath Superposition and Causes of Fading](#2-7-1-多径叠加与小尺度衰落成因-multipath-superposition-and-causes-of-fading)
  - [2-7-2 多普勒频移与多普勒扩展 Doppler Shift and Doppler Spread](#2-7-2-多普勒频移与多普勒扩展-doppler-shift-and-doppler-spread)
- [2-8 移动多径信道特性参数 Parameters of Mobile Multipath Channels](#2-8-移动多径信道特性参数-parameters-of-mobile-multipath-channels)
  - [2-8-1 时延扩展与相干带宽 Delay Spread and Coherence Bandwidth](#2-8-1-时延扩展与相干带宽-delay-spread-and-coherence-bandwidth)
  - [2-8-2 多普勒扩展与相干时间 Doppler Spread and Coherence Time](#2-8-2-多普勒扩展与相干时间-doppler-spread-and-coherence-time)
  - [2-8-3 角度扩展与相干距离 Angular Spread and Coherence Distance](#2-8-3-角度扩展与相干距离-angular-spread-and-coherence-distance)
- [2-9 小尺度衰落分类 Types of Small-Scale Fading](#2-9-小尺度衰落分类-types-of-small-scale-fading)
  - [2-9-1 平坦衰落与频率选择性衰落 Flat vs Frequency-Selective Fading](#2-9-1-平坦衰落与频率选择性衰落-flat-vs-frequency-selective-fading)
  - [2-9-2 慢衰落与快衰落及二维分类矩阵 Slow vs Fast Fading and 2D Matrix](#2-9-2-慢衰落与快衰落及二维分类矩阵-slow-vs-fast-fading-and-2d-matrix)
- [2-10 多径信道冲激响应模型 Impulse Response Model of a Multipath Channel](#2-10-多径信道冲激响应模型-impulse-response-model-of-a-multipath-channel)
  - [2-10-1 时变基带冲激响应推导 Derivation of Time-Varying Baseband Impulse Response](#2-10-1-时变基带冲激响应推导-derivation-of-time-varying-baseband-impulse-response)
  - [2-10-2 抽头延迟线与空时频信道建模 Tapped-Delay-Line and Space-Time-Frequency Modeling](#2-10-2-抽头延迟线与空时频信道建模-tapped-delay-line-and-space-time-frequency-modeling)
- [2-11 衰落的统计分布特性 Statistical Characteristics of Fading](#2-11-衰落的统计分布特性-statistical-characteristics-of-fading)
  - [2-11-1 瑞利衰落分布 Rayleigh Fading Distribution](#2-11-1-瑞利衰落分布-rayleigh-fading-distribution)
  - [2-11-2 莱斯衰落分布 Rician Fading Distribution](#2-11-2-莱斯衰落分布-rician-fading-distribution)
  - [2-11-3 Nakagami-m 衰落分布 Nakagami-m Distribution](#2-11-3-nakagami-m-衰落分布-nakagami-m-distribution)
- [2-12 本讲小结 Summary](#2-12-本讲小结-summary)

## 2-7 多径传播与多普勒频移 Multipath Propagation and Doppler Shift

### 2-7-1 多径叠加与小尺度衰落成因 Multipath Superposition and Causes of Fading

在实际无线环境中，发射信号经视距（LOS）、反射、绕射与散射等多条路径到达接收端。接收信号可写为大尺度衰落 $g(t)$ 与小尺度衰落 $h(t)$ 的乘积形式：

$$
r(t) = g(t)\cdot h(t)\cdot x(t),
\qquad
10\log_{10}{\left[ g(t)\cdot h(t) \right]} = PL(d)\,(\mathrm{dB}) + h_{\mathrm{dB}}(t).
$$

**小尺度衰落 Small-Scale Fading** 指接收信号幅度与相位在短距离（若干个波长，如 $1\,\mathrm{GHz}$ 时 $\lambda = 0.3\,\mathrm{m}$）或短时间内的剧烈起伏，瞬时功率波动幅度可达 $30\text{--}40\,\mathrm{dB}$。其两个直接物理成因为：

- **多径传播 Multipath Propagation**：各路径信号具有不同衰减与相位，相干叠加产生相长干涉（增强）或相消干涉（深衰落），增大接收包络起伏范围；
- **相对运动 Speed**：发射机、接收机或周围散射体的运动改变各路径长度与相位，运动速度越快，信道特征变化越快。

---

### 2-7-2 多普勒频移与多普勒扩展 Doppler Shift and Doppler Spread

设载波频率为 $f_c$（波长 $\lambda = c/f_c$），移动台以速度 $v$ 沿与入射波夹角为 $\theta$ 的方向运动。在时间间隔 $\Delta t$ 内，移动台位移为 $d = v\Delta t$，传播路径长度变化为 $\Delta l = d\cos{\theta} = v\Delta t\cos{\theta}$，引起的相位变化为

$$
\Delta\phi = \frac{2\pi \Delta l}{\lambda} = \frac{2\pi v \Delta t}{\lambda}\cos{\theta}.
$$

对应的瞬时频率变化称为**多普勒频移 Doppler Shift**：

:::: definition 多普勒频移与最大多普勒频移 Doppler Shift and Maximum Doppler Shift
移动台以速度 $v$、入射夹角 $\theta$ 运动时，多普勒频移与最大多普勒频移分别为

$$
f_d = \frac{1}{2\pi}\frac{\Delta\phi}{\Delta t} = \frac{v}{\lambda}\cos{\theta} = f_m\cos{\theta},
\qquad
f_m = \frac{v}{\lambda} = \frac{v f_c}{c}.
$$
::::

接收端瞬时频率为 $f_r = f_t + f_d$：
- 移动台朝向基站运动（$\lvert\theta\rvert < 90^\circ$）：$f_d > 0$，频率升高；
- 移动台背离基站运动（$\lvert\theta\rvert > 90^\circ$）：$f_d < 0$，频率降低；
- 移动方向垂直于入射波（$\theta = 90^\circ$）：$f_d = 0$，无频移。

当多条散射波以 $[0, 2\pi)$ 内均匀分布的入射角到达接收天线时，接收频率分布在 $[f_c - f_m, f_c + f_m]$ 区间内，导致信号频谱展宽，称为**多普勒扩展 Doppler Spread**。经典 **Jakes（Clarke）多普勒功率谱**呈 U 型双峰分布：

$$
\boxed{
S(f) = \begin{cases}
\dfrac{1}{\pi f_m \sqrt{1 - (f / f_m)^2}}, & \lvert f \rvert \le f_m, \\[8pt]
0, & \text{其他}.
\end{cases}
}
$$

![alt text](<./attachments/lecture-2-ii/jakes-doppler-spectrum.png>)

:::: stem L2-E5
载波频率 $f_c = 800\,\mathrm{MHz}$，移动台以速度 $v = 60\,\mathrm{km/h}$ 朝向发射机运动。求：
1. 最大多普勒频移 $f_m$；
2. 入射夹角 $\theta = 60^\circ$ 时的多普勒频移 $f_d$。
::::

:::: solution
载波波长与速度换算为

$$
\lambda = \frac{c}{f_c} = \frac{3 \times 10^8}{800 \times 10^6} = 0.375\,\mathrm{m},
\qquad
v = \frac{60 \times 1000}{3600} \approx 16.67\,\mathrm{m/s}.
$$

1. 最大多普勒频移：

$$
f_m = \frac{v}{\lambda} = \frac{16.67}{0.375} \approx 44.44\,\mathrm{Hz}.
$$

2. 当 $\theta = 60^\circ$ 时：

$$
f_d = f_m \cos{(60^\circ)} = 44.44 \times 0.5 \approx 22.22\,\mathrm{Hz}.
$$
::::

## 2-8 移动多径信道特性参数 Parameters of Mobile Multipath Channels

### 2-8-1 时延扩展与相干带宽 Delay Spread and Coherence Bandwidth

由于各多径传播距离不同，发射脉冲经信道卷积 $r(t) = s(t) * h(t, \tau)$ 后在时域展宽，称为**时间色散 Time Dispersion**。将瞬时多径功率分布按时间取平均，得到**功率时延分布 Power Delay Profile, PDP**：

$$
P(\tau) = \sum_i \overline{\alpha_i^2}\,\delta(\tau - \tau_i) = \sum_i P(\tau_i)\,\delta(\tau - \tau_i).
$$

基于 PDP 定义以下三个时延扩展指标：

:::: definition 功率时延分布的核心时延参数 Delay Spread Parameters
- **最大附加时延 Maximum Excess Delay** $\tau_m$：相对首径到达时刻，多径功率保持在最大功率电平 $X\,\mathrm{dB}$ 门限以内的最大时延；
- **平均附加时延 Mean Excess Delay** $\bar{\tau}$（PDP 的一阶矩）：

$$
\bar{\tau} = \frac{\sum_i \alpha_i^2 \tau_i}{\sum_i \alpha_i^2} = \frac{\sum_i P(\tau_i)\tau_i}{\sum_i P(\tau_i)};
$$

- **均方根时延扩展 RMS Delay Spread** $\sigma_\tau$（PDP 的二阶中心矩平方根）：

$$
\sigma_\tau = \sqrt{\overline{\tau^2} - \bar{\tau}^2},
\qquad
\overline{\tau^2} = \frac{\sum_i P(\tau_i)\tau_i^2}{\sum_i P(\tau_i)}.
$$
::::

其中 $\sigma_\tau$ 不依赖单一噪声门限，是衡量多径引起的**码间干扰 Inter-Symbol Interference, ISI** 严重程度的核心指标（经验无均衡条件通常要求 $T_s \ge 10\sigma_\tau$）。

对功率时延分布 $P(\tau)$ 作傅里叶变换，得到频域相关函数 $\lvert R(\Delta f) \rvert$，进而引出与 $\sigma_\tau$ 成反比的频域参数——**相干带宽 Coherence Bandwidth** $B_c$。

:::: definition 相干带宽 Coherence Bandwidth
**相干带宽 Coherence Bandwidth** $B_c$ 是信道频率响应近似保持平坦（两频点具有较强幅度相关性）的统计频率范围。按相关系数门限不同，常用近似式为

$$
B_c \approx \frac{1}{50\sigma_\tau} \quad (\text{相关系数} \ge 0.9),
\qquad
B_c \approx \frac{1}{5\sigma_\tau} \quad (\text{相关系数} \ge 0.5).
$$
::::

![alt text](<./attachments/lecture-2-ii/pdp-coherence-bw.png>)

:::: stem L2-E6
两径信道的附加时延为 $(\tau_0, \tau_0 + T)$，对应路径功率为 $\left(\dfrac{2}{3}P, \dfrac{1}{3}P\right)$。求平均附加时延 $\bar{\tau}$ 与均方根时延扩展 $\sigma_\tau$。
::::

:::: solution
总功率为 $\frac{2}{3}P + \frac{1}{3}P = P$，故平均附加时延为

$$
\bar{\tau} = \frac{2}{3}\tau_0 + \frac{1}{3}(\tau_0 + T) = \tau_0 + \frac{1}{3}T.
$$

二阶矩为

$$
\overline{\tau^2} = \frac{2}{3}\tau_0^2 + \frac{1}{3}(\tau_0 + T)^2 = \tau_0^2 + \frac{2}{3}\tau_0 T + \frac{1}{3}T^2.
$$

因此均方根时延扩展为

$$
\sigma_\tau = \sqrt{\overline{\tau^2} - \bar{\tau}^2}
= \sqrt{\tau_0^2 + \frac{2}{3}\tau_0 T + \frac{1}{3}T^2 - \left(\tau_0^2 + \frac{2}{3}\tau_0 T + \frac{1}{9}T^2\right)}
= \frac{\sqrt{2}}{3}T.
$$
::::

:::: stem L2-E7
某两径信道的功率时延分布在 $\tau_1 = 0\,\mu\mathrm{s}$ 与 $\tau_2 = 1\,\mu\mathrm{s}$ 处功率均为 $0\,\mathrm{dB}$。
1. 计算该信道的均方根时延扩展 $\sigma_\tau$；
2. 若采用 BPSK 调制且接收端不配置均衡器，求信道能支持的最大无明显 ISI 比特率。
::::

:::: solution
1. 两径线性功率均为 $P_1 = P_2 = 10^{0/10} = 1$：

$$
\bar{\tau} = \frac{1 \times 0 + 1 \times 1}{1 + 1} = 0.5\,\mu\mathrm{s},
\qquad
\overline{\tau^2} = \frac{1 \times 0^2 + 1 \times 1^2}{1 + 1} = 0.5\,\mu\mathrm{s}^2,
$$

$$
\sigma_\tau = \sqrt{0.5 - 0.5^2} = 0.5\,\mu\mathrm{s}.
$$

2. 不使用均衡器时，为使码间干扰可忽略，按工程判据取 $T_s \ge 10\sigma_\tau = 5\,\mu\mathrm{s}$。BPSK 每符号承载 $1\,\mathrm{bit}$，故最大比特率为

$$
R_{b,\max} = \frac{1}{T_{s,\min}} = \frac{1}{5\,\mu\mathrm{s}} = 200\,\mathrm{kbit/s}.
$$
::::

:::: stem L2-E8
某多径信道的功率时延分布包含四条路径：$\tau_1 = 0\,\mu\mathrm{s}$（$-20\,\mathrm{dB}$）、$\tau_2 = 1\,\mu\mathrm{s}$（$-10\,\mathrm{dB}$）、$\tau_3 = 2\,\mu\mathrm{s}$（$-10\,\mathrm{dB}$）、$\tau_4 = 5\,\mu\mathrm{s}$（$0\,\mathrm{dB}$）。设相干带宽按相关系数 $50\%$ 定义，发射信号带宽 $B_s = 200\,\mathrm{kHz}$。若无均衡器，系统能否正常工作？
::::

:::: solution
将各路径功率换算为线性比值：$P_1 = 0.01$，$P_2 = 0.1$，$P_3 = 0.1$，$P_4 = 1$，总功率 $\sum P_i = 1.21$。计算一阶矩、二阶矩与 RMS 时延扩展：

$$
\bar{\tau} = \frac{0.01 \times 0 + 0.1 \times 1 + 0.1 \times 2 + 1 \times 5}{1.21} = \frac{5.3}{1.21} \approx 4.38\,\mu\mathrm{s},
$$

$$
\overline{\tau^2} = \frac{0.01 \times 0^2 + 0.1 \times 1^2 + 0.1 \times 2^2 + 1 \times 5^2}{1.21} = \frac{25.5}{1.21} \approx 21.07\,\mu\mathrm{s}^2,
$$

$$
\sigma_\tau = \sqrt{21.074 - 4.380^2} \approx 1.37\,\mu\mathrm{s}.
$$

相关系数为 $0.5$ 时的相干带宽为

$$
B_c \approx \frac{1}{5\sigma_\tau} \approx \frac{1}{5 \times 1.37 \times 10^{-6}} \approx 145.5\,\mathrm{kHz}.
$$

因 $B_s = 200\,\mathrm{kHz} > B_c = 145.5\,\mathrm{kHz}$，信道呈现频率选择性衰落，会产生显著码间干扰，无均衡器时系统无法正常工作。
::::

---

### 2-8-2 多普勒扩展与相干时间 Doppler Spread and Coherence Time

多普勒扩展 $B_D$ 表征信道的**频率色散**，在时域上表现为信道的**时间选择性衰落**。对多普勒功率谱作逆傅里叶变换得到时间自相关函数 $\lvert R(\Delta t) \rvert$，对应定义**相干时间 Coherence Time** $T_c$。

:::: definition 相干时间 Coherence Time
**相干时间 Coherence Time** $T_c$ 是信道冲激响应近似保持不变（两时刻接收信号具有较强幅度相关性）的时间间隔。$T_c$ 与最大多普勒频移 $f_m$ 成反比，工程中常取几何均值近似：

$$
T_c \approx \frac{9}{16\pi f_m} \quad (\text{相关系数} \ge 0.5),
\qquad
T_c \approx \sqrt{\frac{9}{16\pi f_m^2}} = \frac{0.423}{f_m} \quad (\text{工程常用}).
$$
::::

从空间移动尺度理解，移动台以速度 $v$ 行进半个波长所需时间为 $T_0 = \dfrac{\lambda/2}{v} = \dfrac{0.5}{f_m}$，与 $T_c \approx \dfrac{0.423}{f_m}$ 量级一致。速度加倍时 $f_m$ 加倍，衰落包络在单位时间内的深衰落次数也随之加倍。

---

### 2-8-3 角度扩展与相干距离 Angular Spread and Coherence Distance

在空间域，发射端/接收端附近的本地散射体与远端散射体使多径波以不同**到达角 Angle of Arrival, AOA** 抵达接收阵列，形成**角度扩展 Angular Spread**。散射路径越丰富，角度扩展越大。

设归一化方位角功率谱（Power Azimuth Spectrum, PAS）为 $P_A(\theta)$，均方根角度扩展 $\delta$ 定义为

$$
\delta = \sqrt{\frac{\int_0^\infty (\theta - \bar{\theta})^2 P_A(\theta)\,d\theta}{\int_0^\infty P_A(\theta)\,d\theta}}.
$$

与角度扩展互为对偶的空间参数是**相干距离 Coherence Distance** $D_c$：两天线间距小于 $D_c$ 时接收信号具有强相关性，间距大于 $D_c$ 时各天线经历近似独立的衰落信道（空间选择性衰落）。二者满足反比关系：

$$
D_c \propto \frac{1}{\delta}.
$$

角度扩展越大，相干距离越小，空间相关性随天线间距衰减越快，越有利于多天线空间分集与空间复用。

## 2-9 小尺度衰落分类 Types of Small-Scale Fading

### 2-9-1 平坦衰落与频率选择性衰落 Flat vs Frequency-Selective Fading

由**多径时延扩展**引起的频域变化，通过比较信号带宽 $B_s$ 与信道相干带宽 $B_c$（或等价比较符号周期 $T_s$ 与时延扩展 $\sigma_\tau$）分为两类：

![alt text](<./attachments/lecture-2-ii/flat-vs-freq-selective.png>)

- **平坦衰落 Flat Fading**（$B_s < B_c \iff T_s \gg \sigma_\tau$）：全部多径分量在一个符号周期内到达，码间干扰可忽略；信道在信号整个通带内增益恒定且相位线性，发射信号频谱形状得以保持，仅整体幅度随时间起伏（单抽头信道即典型平坦衰落信道）；
- **频率选择性衰落 Frequency-Selective Fading**（$B_s > B_c \iff T_s < \sigma_\tau$）：延迟到达的多径分量落入后续符号周期，诱发严重 ISI，不同频率分量经历不同衰减导致信号频谱畸变。常用抑制手段包括将宽带拆分为窄带子载波的 **OFDM** 技术以及接收端**信道均衡 Equalization**。

---

### 2-9-2 慢衰落与快衰落及二维分类矩阵 Slow vs Fast Fading and 2D Matrix

由**多普勒扩展**引起的时域变化，通过比较符号周期 $T_s$ 与信道相干时间 $T_c$（或等价比较信号带宽 $B_s$ 与多普勒扩展 $B_D$）分为两类：

![alt text](<./attachments/lecture-2-ii/slow-vs-fast-fading.png>)

- **慢衰落 Slow Fading（时间非选择性衰落）**（$T_s \le T_c \iff B_D \ll B_s$）：信道变化慢于基带符号变化，在一个或多个符号周期内信道冲激响应近似恒定；
- **快衰落 Fast Fading（时间选择性衰落）**（$T_s > T_c \iff B_D > B_s$）：信道在一个符号周期内即发生显著变化，造成符号波形畸变与高误码率，低速率业务在高移动速度下更易落入快衰落区。

综合时间色散与频率色散两个正交维度，小尺度衰落构成四象限分类矩阵：

![alt text](<./attachments/lecture-2-ii/fading-classification-matrix.png>)

| 衰落组合类型 | 频域判据 | 时域判据 | 信道特征 |
| --- | :---: | :---: | --- |
| 慢平坦衰落 | $B_D \ll B_s < B_c$ | $\sigma_\tau \ll T_s \le T_c$ | 理想参考信道，无 ISI 且符号内信道恒定 |
| 慢频率选择性衰落 | $B_D \ll B_s$ 且 $B_s > B_c$ | $T_s < \sigma_\tau$ 且 $T_s \le T_c$ | 存在 ISI，需均衡或 OFDM 处理 |
| 快平坦衰落 | $B_s < B_D$ 且 $B_s < B_c$ | $T_s \gg \sigma_\tau$ 且 $T_s > T_c$ | 无 ISI，但符号内信道时变导致失真 |
| 快频率选择性衰落 | $B_s < B_D$ 且 $B_s > B_c$ | $T_s < \sigma_\tau$ 且 $T_s > T_c$ | 同时存在 ISI 与快速时变，最为恶劣 |

:::: tip
时延扩展、多普勒扩展与角度扩展虽引入选择性衰落，但并非绝对有害：它们分别提供了频率分集、时间分集与空间分集（及 MIMO 空间复用）的物理自由度，将在第 4 讲中加以利用。
::::

:::: stem L2-E9
已知无线系统信号带宽 $B_s = 400\,\mathrm{kHz}$，符号周期 $T_s = 10\,\mu\mathrm{s}$，信道 RMS 时延扩展 $\sigma_\tau = 2\,\mu\mathrm{s}$，最大多普勒频移 $f_m = 40\,\mathrm{Hz}$。判断该信道的衰落类型。
::::

:::: solution
按相关系数 $0.5$ 估算相干带宽，按工程公式估算相干时间：

$$
B_c \approx \frac{1}{5\sigma_\tau} = \frac{1}{5 \times 2 \times 10^{-6}} = 100\,\mathrm{kHz},
$$

$$
T_c \approx \frac{0.423}{f_m} = \frac{0.423}{40} \approx 10.58\,\mathrm{ms}.
$$

对比参数得：
- $B_s = 400\,\mathrm{kHz} > B_c = 100\,\mathrm{kHz}$（且 $T_s = 10\,\mu\mathrm{s}$ 未远大于 $\sigma_\tau$），属于**频率选择性衰落**；
- $T_s = 10\,\mu\mathrm{s} \ll T_c = 10.58\,\mathrm{ms}$，属于**慢衰落**。

因此该信道为**慢频率选择性衰落信道**。
::::

:::: stem L2-E10
移动台以 $v = 240\,\mathrm{km/h}$ 运动，载波频率 $f_c = 900\,\mathrm{MHz}$，发射信号带宽 $B_s = 900\,\mathrm{kHz}$，符号周期 $T_s = 3\,\mu\mathrm{s}$，信道 RMS 时延扩展 $\sigma_\tau = 2\,\mu\mathrm{s}$。判断信道衰落类型。
::::

:::: solution
载波波长 $\lambda = c/f_c = \dfrac{3\times 10^8}{900\times 10^6} = \dfrac{1}{3}\,\mathrm{m}$，移动速度 $v = \dfrac{240}{3.6} \approx 66.67\,\mathrm{m/s}$。最大多普勒频移与相干时间为

$$
f_m = \frac{v}{\lambda} = \frac{66.67}{1/3} = 200\,\mathrm{Hz},
\qquad
T_c \approx \frac{0.423}{f_m} = \frac{0.423}{200} = 2.115\,\mathrm{ms}.
$$

相干带宽为

$$
B_c \approx \frac{1}{5\sigma_\tau} = \frac{1}{5 \times 2 \times 10^{-6}} = 100\,\mathrm{kHz}.
$$

由于 $B_s = 900\,\mathrm{kHz} > B_c = 100\,\mathrm{kHz}$ 且 $T_s = 3\,\mu\mathrm{s} \ll T_c = 2.115\,\mathrm{ms}$，该信道为**慢频率选择性衰落信道**。
::::

## 2-10 多径信道冲激响应模型 Impulse Response Model of a Multipath Channel

### 2-10-1 时变基带冲激响应推导 Derivation of Time-Varying Baseband Impulse Response

设复基带发射信号为 $s(t)$，载频为 $f_c$，则发射射频信号为 $x(t) = \operatorname{Re}\left\{ s(t) e^{j 2\pi f_c t} \right\}$。经过 $N(t)$ 条传播路径，第 $i$ 径衰减为 $\alpha_i(t)$、传播距离为 $x_i(t)$（对应传播时延 $\tau_i(t) = x_i(t)/c$），接收射频信号为

$$
y(t) = \operatorname{Re}\left\{ \sum_{i=0}^{N(t)-1} \alpha_i(t)\, s\left( t - \frac{x_i(t)}{c} \right) \exp{\left[ j 2\pi f_c \left( t - \frac{x_i(t)}{c} \right) \right]} \right\}.
$$

记 $y(t) = \operatorname{Re}\left\{ r(t) e^{j 2\pi f_c t} \right\}$，消去载波因子后得静止多径下的复基带接收包络：

$$
r(t) = \sum_{i=0}^{N(t)-1} \alpha_i(t)\, \exp{\left( -j 2\pi f_c \frac{x_i(t)}{c} \right)} s\left( t - \frac{x_i(t)}{c} \right).
$$

考虑接收机运动引起路径长度变化 $x_i(t) \to x_i(t) + \Delta x_i$，其中 $\Delta x_i = -v t \cos{\theta_i}$。因 $f_c / c = 1/\lambda$ 且 $f_{d,i} = (v/\lambda)\cos{\theta_i}$，且运动位移引起的包络时延变化 $\Delta x_i / c \ll \tau_i(t)$ 可忽略，但相位项不可忽略，整理得

$$
r(t) = \sum_{i=0}^{N(t)-1} \alpha_i(t)\, \exp{\left[ -j 2\pi f_c \tau_i(t) + j 2\pi f_{d,i} t \right]} s\left( t - \tau_i(t) \right).
$$

令总相位 $\theta_i(t) = 2\pi f_c \tau_i(t) - 2\pi f_{d,i} t$，并利用冲激函数筛选性质 $s(t - \tau_i(t)) = \int_{-\infty}^{\infty} s(t - \tau)\,\delta(\tau - \tau_i(t))\,d\tau$，即可写成卷积形式 $r(t) = \int_{-\infty}^{\infty} s(t - \tau) h(t, \tau)\,d\tau = s(t) * h(t, \tau)$。

:::: definition 时变多径信道基带冲激响应 Time-Varying Multipath Baseband Impulse Response
在 $t - \tau$ 时刻发射单位冲激时，接收端于时刻 $t$ 观测到的等效低通（基带）时变冲激响应为

$$
h(t, \tau) = \sum_{i=0}^{N(t)-1} \alpha_i(t) \exp{\left[ -j\theta_i(t) \right]} \cdot \delta\left[ \tau - \tau_i(t) \right],
$$

其中 $\theta_i(t) = 2\pi f_c \tau_i(t) - 2\pi f_{d,i} t$，第一项对应第 $i$ 径空间传播相位差，第二项对应多普勒附加相移。
::::

---

### 2-10-2 抽头延迟线与空时频信道建模 Tapped-Delay-Line and Space-Time-Frequency Modeling

受限于系统带宽 $B$（时间分辨率约为 $T_s \approx 1/B$），时延差远小于 $T_s$ 的 $M$ 条子路径在接收端无法分辨，合并为一个**可分辨多径抽头 / 时延仓 Resolvable Path Component / Bin**：

$$
h_i(t) = \sum_{j=0}^{M(t)-1} \alpha_{i,j}(t)\, e^{-j\phi_{i,j}(t)}.
$$

由此可将宽带多径信道建模为**时变抽头延迟线滤波器 Tapped-Delay-Line Filter**：

$$
r(t) = \sum_{i=0}^{N(t)-1} h_i(t)\, s\left( t - \tau_i(t) \right).
$$

![alt text](<./attachments/lecture-2-ii/multipath-tdl-model.png>)

完整的空-时-频（Space-Time-Frequency）无线信道仿真建模按三个维度逐层构建：

- **时域（单径时间相关性）**：将复高斯白噪声通过采样后的 Jakes 多普勒滤波器 $S(f)$，经 IFFT 与插值生成具备指定多普勒频谱的单径瑞利衰落过程 $h_i(t)$；
- **频域（多径频率选择性）**：用上述独立的单径衰落过程作为各抽头系数，接入抽头延迟线滤波器构成多径频率选择性信道（单径退化为 $r(t) = h_0(t) s(t)$）；
- **空域（多天线 MIMO 信道）**：在 $N$ 发 $M$ 收天线阵元间建立包含空间相关性的多输入多输出（MIMO）信道矩阵。

结合大尺度路径损耗 $g(d)$ 与加性白高斯噪声 $n(t)$，端到端接收信号在时域与准静态频域可统一表示为

$$
r(t) = g(d)\cdot \left[ h(t, \tau) * s(t) \right] + n(t),
\qquad
R(f) = g\, H(f)\, S(f) + N(f),
\qquad
H(f) = \sum_{i=0}^{N-1} \alpha_i e^{-j 2\pi f \tau_i}.
$$

## 2-11 衰落的统计分布特性 Statistical Characteristics of Fading

### 2-11-1 瑞利衰落分布 Rayleigh Fading Distribution

对于无直射主径（NLOS）的单个可分辨多径仓 $h_i(t) = \sum_{j=0}^{M-1} \alpha_{i,j} e^{-j\phi_{i,j}} = T_c + j T_s$，当不可分辨散射径数 $M$ 足够大、各径独立同分布且来自均匀方位角时，由中心极限定理，同相分量 $T_c$ 与正交分量 $T_s$ 相互独立且服从零均值高斯分布 $\mathcal{N}(0, \sigma^2)$：

$$
p(T_c, T_s) = \frac{1}{2\pi\sigma^2} \exp{\left( -\frac{T_c^2 + T_s^2}{2\sigma^2} \right)}.
$$

作极坐标变换 $T_c = r\cos{\theta}$、$T_s = r\sin{\theta}$，雅可比行列式为

$$
J = \left| \begin{matrix} \cos{\theta} & -r\sin{\theta} \\ \sin{\theta} & r\cos{\theta} \end{matrix} \right| = r.
$$

于是幅度 $r = \sqrt{T_c^2 + T_s^2}$ 与相位 $\theta$ 的联合概率密度为

$$
p_{r,\theta}(r, \theta) = p(T_c, T_s)\,\lvert J \rvert = \frac{r}{2\pi\sigma^2}\exp{\left( -\frac{r^2}{2\sigma^2} \right)},
\qquad
r \ge 0,\; \theta \in [0, 2\pi).
$$

分别对 $r \in [0, \infty)$ 与 $\theta \in [0, 2\pi)$ 求边缘积分，得到**瑞利衰落 Rayleigh Fading** 的幅度与相位分布：

:::: definition 瑞利分布 Rayleigh Distribution
无主导直射径时，接收复基带信号的包络 $r$ 服从**瑞利分布 Rayleigh Distribution**，相位 $\theta$ 在 $[0, 2\pi)$ 上均匀分布：

$$
p(r) = \frac{r}{\sigma^2}\exp{\left( -\frac{r^2}{2\sigma^2} \right)}, \quad r \ge 0;
\qquad
p(\theta) = \frac{1}{2\pi}, \quad \theta \in [0, 2\pi).
$$
::::

瑞利分布的一阶矩（包络均值）与二阶矩（复基带平均接收功率）分别为

$$
\boxed{
E[r] = \sqrt{\frac{\pi}{2}}\,\sigma,
\qquad
E[r^2] = 2\sigma^2.
}
$$

---

### 2-11-2 莱斯衰落分布 Rician Fading Distribution

当多径传播中存在一条强主导直射分量（LOS，幅度为 $A$）叠加在大量零均值散射分量之上时，同相或正交高斯分量具有非零均值，合成信号包络服从**莱斯分布 Rician Distribution**。

:::: definition 莱斯分布与莱斯 K 因子 Rician Distribution and K-Factor
存在幅度为 $A$ 的主导分量与方差为 $\sigma^2$ 的散射分量时，接收包络概率密度为

$$
p(r) = \begin{cases}
\dfrac{r}{\sigma^2}\exp{\left( -\dfrac{r^2 + A^2}{2\sigma^2} \right)} I_0{\left( \dfrac{Ar}{\sigma^2} \right)}, & A \ge 0,\; r \ge 0, \\[8pt]
0, & r < 0,
\end{cases}
$$

其中 $I_0(\cdot)$ 为第一类零阶修正贝塞尔函数，定义为 $I_0(x) = \sum_{n=0}^{\infty} \dfrac{(x/2)^{2n}}{(n!)^2}$。**莱斯 $K$ 因子 Rician $K$-Factor** 定义为主导分量功率与散射多径总功率之比：

$$
K = \frac{A^2}{2\sigma^2},
\qquad
K\,(\mathrm{dB}) = 10\log_{10}{\left( \frac{A^2}{2\sigma^2} \right)}.
$$
::::

莱斯分布的平均功率为 $E[r^2] = A^2 + 2\sigma^2$。不同 $K$ 值对应的概率密度曲线如下所示：

![alt text](<./attachments/lecture-2-ii/rician-pdf.png>)

- 当 $A \to 0$（$K \to 0$）时，$I_0(0) = 1$，莱斯分布退化为瑞利分布，衰落最严重；
- 当 $K \gg 1$ 时，利用大自变量渐近式 $I_0(x) \approx \dfrac{e^x}{\sqrt{2\pi x}}$，莱斯分布趋近于均值为 $A$ 的高斯分布，衰落明显减弱，相位也趋向集中在直射分量相位附近。

---

### 2-11-3 Nakagami-m 衰落分布 Nakagami-m Distribution

**Nakagami-$m$ 分布**具有更强的统计适配能力，可通过形状参数 $m$ 统一刻画不同严重程度的小尺度衰落（含瑞利分布与近似莱斯分布）。

:::: definition Nakagami-m 分布 Nakagami-m Distribution
包络 $r \ge 0$ 的概率密度函数为

$$
p(r) = \frac{2 m^m r^{2m-1}}{\Gamma(m)\,\Omega^m} \exp{\left( -\frac{m r^2}{\Omega} \right)},
\qquad
m \ge \frac{1}{2},
$$

其中 $\Gamma(m) = \int_0^\infty x^{m-1} e^{-x}\,dx$ 为伽马函数，$\Omega = E[r^2]$ 为平均功率，衰落形状因子定义为

$$
m = \frac{\Omega^2}{E\left[ \left( r^2 - \Omega \right)^2 \right]} \ge \frac{1}{2}.
$$
::::

- $m = 1$ 时，Nakagami-$m$ 分布精确退化为瑞利分布；
- $m < 1$（最小至 $m = 1/2$，单边高斯分布）对应比瑞利更恶劣的深衰落；
- $m > 1$ 对应衰落更轻的信道，$m$ 越大信道质量越好，$m \to \infty$ 时趋近无衰落恒参信道。

## 2-12 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 多普勒频移与 Jakes 谱 | $f_d = f_m\cos{\theta}$，$f_m = \dfrac{v}{\lambda}$，$S(f) = \dfrac{1}{\pi f_m\sqrt{1-(f/f_m)^2}}$ | 接收频率展宽至 $[f_c - f_m, f_c + f_m]$ |
| 时延扩展与相干带宽 | $\sigma_\tau = \sqrt{\overline{\tau^2} - \bar{\tau}^2}$，$B_c \approx \dfrac{1}{5\sigma_\tau}$（$0.5$ 相关）或 $\dfrac{1}{50\sigma_\tau}$（$0.9$ 相关） | $B_s < B_c$：平坦衰落；$B_s > B_c$：频率选择性衰落（ISI） |
| 多普勒扩展与相干时间 | $T_c \approx \dfrac{0.423}{f_m} \approx \dfrac{9}{16\pi f_m}$ | $T_s \le T_c$：慢衰落；$T_s > T_c$：快衰落 |
| 角度扩展与相干距离 | $D_c \propto 1/\delta$ | 决定空间相关性与天线分集间距 |
| 时变多径冲激响应 | $h(t,\tau) = \sum_i \alpha_i(t) e^{-j\theta_i(t)} \delta(\tau - \tau_i(t))$ | $\theta_i(t) = 2\pi f_c \tau_i(t) - 2\pi f_{d,i} t$ |
| 瑞利 / 莱斯 / Nakagami-$m$ | 瑞利（NLOS，$K=0$）；莱斯（LOS，$K = A^2/(2\sigma^2)$）；Nakagami-$m$（$m \ge 1/2$） | $m=1$ 为瑞利；$K$ 或 $m$ 越大衰落越轻 |
