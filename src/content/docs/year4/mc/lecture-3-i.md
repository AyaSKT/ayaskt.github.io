---
title: '3 I Digital Modulation Techniques'
description: '3-1 数字调制基础 Fundamentals of Digital Modulation / 3-1-1 调制定义、速率指标与信噪比换算 Modulation Definition, Rate Metrics and SNR Relations / 调制与解调 Modulati…'
section: 'year4'
category: '移动通信 MC'
order: 5
courseId: 'mc'
updatedAt: '2026-12-14T16:45:00+08:00'
math: true
cover: './attachments/lecture-3-i/raised-cosine-filter.png'
coverAlt: '3 I Digital Modulation Techniques'
---
## 章节目录

- [3-1 数字调制基础 Fundamentals of Digital Modulation](#3-1-数字调制基础-fundamentals-of-digital-modulation)
  - [3-1-1 调制定义、速率指标与信噪比换算 Modulation Definition, Rate Metrics and SNR Relations](#3-1-1-调制定义速率指标与信噪比换算-modulation-definition-rate-metrics-and-snr-relations)
  - [3-1-2 信号带宽定义与脉冲成形 Bandwidth Definitions and Pulse Shaping](#3-1-2-信号带宽定义与脉冲成形-bandwidth-definitions-and-pulse-shaping)
  - [3-1-3 信号空间、星座图与误码率联合界 Signal Space, Constellation and Union Bound](#3-1-3-信号空间星座图与误码率联合界-signal-space-constellation-and-union-bound)
- [3-2 数字相位调制 Digital Phase Modulation](#3-2-数字相位调制-digital-phase-modulation)
  - [3-2-1 二进制相移键控 BPSK](#3-2-1-二进制相移键控-bpsk)
  - [3-2-2 正交相移键控 QPSK 与包络起伏特性 QPSK and Envelope Fluctuation](#3-2-2-正交相移键控-qpsk-与包络起伏特性-qpsk-and-envelope-fluctuation)
  - [3-2-3 OQPSK 与 π/4-DQPSK](#3-2-3-oqpsk-与-π4-dqpsk)
- [3-3 数字频率调制与恒包络调制 Digital Frequency and Constant-Envelope Modulation](#3-3-数字频率调制与恒包络调制-digital-frequency-and-constant-envelope-modulation)
  - [3-3-1 二进制频移键控 BFSK 与调制指数 BFSK and Modulation Index](#3-3-1-二进制频移键控-bfsk-与调制指数-bfsk-and-modulation-index)
  - [3-3-2 连续相位 FSK、MSK 与 GMSK CPFSK, MSK and GMSK](#3-3-2-连续相位-fskmsk-与-gmsk-cpfsk-msk-and-gmsk)
- [3-4 高阶调制与香农容量界 High-Order Modulation and Shannon Bound](#3-4-高阶调制与香农容量界-high-order-modulation-and-shannon-bound)
  - [3-4-1 M-PSK、M-PAM、M-QAM 与 M-FSK](#3-4-1-m-pskm-pamm-qam-与-m-fsk)
  - [3-4-2 功率效率与频谱效率权衡及衰落信道误码率 Trade-off and Fading Channel BER](#3-4-2-功率效率与频谱效率权衡及衰落信道误码率-trade-off-and-fading-channel-ber)
- [3-5 本讲小结 Summary](#3-5-本讲小结-summary)

## 3-1 数字调制基础 Fundamentals of Digital Modulation

### 3-1-1 调制定义、速率指标与信噪比换算 Modulation Definition, Rate Metrics and SNR Relations

:::: definition 调制与解调 Modulation and Demodulation
- **调制 Modulation**：将基带消息信号（调制信号）搬移至适合无线信道传播的高频通带信号（已调信号）的过程；
- **解调 Demodulation**：在接收端通过检测载波的幅度、频率或相位变化，从已调信号中恢复基带消息的过程。
::::

现代蜂窝系统全面采用**数字调制 Digital Modulation**，相比模拟调制（AM、FM）更易于超大规模集成电路（VLSI）与数字信号处理（DSP）实现，且抗噪能力与抗信道损伤鲁棒性更强。

设调制星座包含 $M = 2^n$ 个离散状态，每符号携带 $n = \log_2 M$ 比特，则**比特率 Bit Rate** $R_b$、**符号速率 Symbol Rate** $R_s$、**比特周期** $T_b$ 与**符号周期** $T_s$ 满足

$$
R_b = n R_s = R_s \log_2 M,
\qquad
T_b = \frac{T_s}{n} = \frac{T_s}{\log_2 M}.
$$

在单边功率谱密度为 $N_0$ 的 AWGN 信道中，设平均信号功率为 $P_s$、噪声带宽为 $B$、平均噪声功率为 $P_n = N_0 B$，则信噪比 $\mathrm{SNR}$、比特信噪比 $E_b/N_0$ 与符号信噪比 $E_s/N_0$ 的换算关系为

$$
\boxed{
\mathrm{SNR} = \frac{P_s}{P_n} = \frac{P_s}{N_0 B},
\qquad
\frac{E_b}{N_0} = \frac{P_s T_b}{N_0} = \frac{P_s}{N_0 R_b} = \mathrm{SNR}\cdot\frac{B}{R_b},
\qquad
\frac{E_s}{N_0} = \frac{E_b}{N_0}\log_2 M.
}
$$

---

### 3-1-2 信号带宽定义与脉冲成形 Bandwidth Definitions and Pulse Shaping

无线频谱资源受严格管制，工程中常用的四种信号带宽定义如下：

- **半功率带宽（$-3\,\mathrm{dB}$ 带宽）**：功率谱密度下降至峰值一半（$-3\,\mathrm{dB}$）处的频率跨度；
- **第一零点带宽 Null-to-Null Bandwidth**：频谱主瓣两旁第一零点之间的宽度；
- **绝对带宽 Absolute Bandwidth**：功率谱密度非零的全部频率范围；
- **FCC 占用带宽 Occupied Bandwidth**：包含信号总功率 $99\%$ 的频率区间。

数字调制发射链路依次完成比特到符号映射、**脉冲成形 Pulse Shaping** 与载波上变频：

$$
s_{\mathrm{LP}}(t) = \sum_{i=-\infty}^{\infty} a_i\, g(t - i T_s),
\qquad
s_{\mathrm{BP}}(t) = \operatorname{Re}\left\{ s_{\mathrm{LP}}(t)\exp{(j 2\pi f_c t)} \right\}.
$$

基脉冲 $g(t)$ 需兼顾归一化功率、低码间干扰（ISI）与紧凑频谱（邻道带外辐射需压低至 $-40\text{--}-80\,\mathrm{dB}$）。矩形脉冲 $g_{\mathrm{rect}}(t)$ 虽无 ISI，但其频谱 $\mathrm{sinc}(f T_s)$ 旁瓣仅约 $-13\,\mathrm{dB}$、衰减缓慢，第一零点带宽为 $B_{\mathrm{rect}} = 2 R_s$。

:::: definition 奈奎斯特无 ISI 脉冲成形准则 Nyquist Pulse-Shaping Criterion
成形脉冲 $g(t)$ 在符号采样时刻无码间干扰的充要条件为

$$
g(n T_s) = \begin{cases}
1, & n = 0, \\
0, & n \neq 0 \; (n \in \mathbb{Z}).
\end{cases}
$$
::::

理想奈奎斯特脉冲 $g_{\mathrm{Nyq}}(t) = \mathrm{sinc}(t/T_s)$ 频带最窄（基带单边带宽 $1/(2T_s)$），但拖尾按 $1/t$ 缓慢衰减，对定时误差极其敏感。工程中广泛采用**升余弦滚降滤波器 Raised-Cosine (RC) Filter**（或在收发两端各放一个**根升余弦 RRC 滤波器**）：

$$
g(t) = \frac{1}{T_s}\,\mathrm{sinc}{\left( \frac{\pi t}{T_s} \right)} \frac{\cos{\left( \pi\alpha t / T_s \right)}}{1 - \left( 2\alpha t / T_s \right)^2},
$$

$$
H(f) = \begin{cases}
1, & \lvert f \rvert < \dfrac{1 - \alpha}{2 T_s}, \\[8pt]
\dfrac{1}{2}\left[ 1 + \cos{\left( \dfrac{\pi T_s}{\alpha}\left( \lvert f \rvert - \dfrac{1 - \alpha}{2 T_s} \right) \right)} \right], & \dfrac{1 - \alpha}{2 T_s} \le \lvert f \rvert \le \dfrac{1 + \alpha}{2 T_s}, \\[8pt]
0, & \lvert f \rvert > \dfrac{1 + \alpha}{2 T_s}.
\end{cases}
$$

![alt text](<./attachments/lecture-3-i/raised-cosine-filter.png>)

其中 $0 \le \alpha \le 1$ 为**滚降系数 Roll-off Factor**，RC 滤波器的通带占用带宽为

$$
\boxed{
B_s = (1 + \alpha)\frac{1}{T_s} = (1 + \alpha) R_s.
}
$$

实用滤波器典型占用带宽约为 $B = (1.2\text{--}1.8)R_s$。另一类常用滤波器为**高斯脉冲成形滤波器 Gaussian Filter**，其频响与冲激响应均为高斯函数：

$$
H_G(f) = \exp{\left( -\alpha^2 f^2 \right)},
\qquad
g_G(t) = \frac{\sqrt{\pi}}{\alpha}\exp{\left( -\frac{\pi^2 t^2}{\alpha^2} \right)},
\qquad
\alpha = \frac{0.5887}{B_{3\mathrm{dB}}}.
$$

高斯滤波器过渡平滑、带外衰减极快，但时域无过零点，属于非奈奎斯特滤波器，会引入受控的码间干扰（应用于 GMSK）。

---

### 3-1-3 信号空间、星座图与误码率联合界 Signal Space, Constellation and Union Bound

设 $M$ 元调制信号集为 $\{s_1(t), \dots, s_M(t)\}$，利用 $N$ 个在 $[0, T_s]$ 内正交归一的基函数 $\{\phi_1(t), \dots, \phi_N(t)\}$（满足 $\int_0^{T_s} \phi_i(t)\phi_j(t)\,dt = \delta_{ij}$），任一信号可展开为信号空间矢量：

$$
s_i(t) = \sum_{j=1}^{N} s_{ij}\phi_j(t),
\qquad
s_{ij} = \int_0^{T_s} s_i(t)\phi_j(t)\,dt.
$$

大多数二维调制（如 PSK、QAM）只需 $N = 2$ 个正交载波基函数 $\phi_1(t) = \sqrt{\dfrac{2}{T_s}}\cos{(\omega_c t)}$ 与 $\phi_2(t) = \sqrt{\dfrac{2}{T_s}}\sin{(\omega_c t)}$。两星座点间的**欧氏距离 Euclidean Distance** 与**相关系数 Correlation Coefficient** 定义为

$$
d_{ij} = \lVert \mathbf{s}_i - \mathbf{s}_j \rVert = \sqrt{\sum_{k=1}^{N} (s_{ik} - s_{jk})^2},
\qquad
\rho_{ij} = \frac{\mathbf{s}_i \cdot \mathbf{s}_j}{\sqrt{E_i E_j}}.
$$

在双边功率谱密度为 $N_0/2$ 的 AWGN 信道中，给定发送符号 $s_i$ 时，相干最佳检测的条件误符号率满足**联合上界 Union Bound**：

$$
P(\varepsilon \mid s_i) \le \sum_{\substack{j=1 \\ j \neq i}}^{M} Q\left( \frac{d_{ij}}{\sqrt{2 N_0}} \right),
\qquad
P(\varepsilon) = \frac{1}{M}\sum_{i=1}^{M} P(\varepsilon \mid s_i),
$$

其中 $Q(x) = \dfrac{1}{\sqrt{2\pi}}\int_x^{\infty} \exp{\left( -u^2/2 \right)}\,du$。

## 3-2 数字相位调制 Digital Phase Modulation

### 3-2-1 二进制相移键控 BPSK

**二进制相移键控 Binary Phase Shift Keying, BPSK** 用两种相差 $\pi$ 的载波相位表示双极性码元 $a_i \in \{+1, -1\}$：

$$
s_1(t) = \sqrt{\frac{2 E_b}{T_b}}\cos{(\omega_c t)} = \sqrt{E_b}\,\phi_1(t),
\qquad
s_2(t) = -\sqrt{\frac{2 E_b}{T_b}}\cos{(\omega_c t)} = -\sqrt{E_b}\,\phi_1(t).
$$

BPSK 星座位于实轴（$I$ 轴）的 $\pm\sqrt{E_b}$ 两点，欧氏距离 $d_{12} = 2\sqrt{E_b}$。接收端采用**相干解调 Coherent Demodulation**：将接收信号 $r(t) = s_i(t) + n(t)$ 与本地基函数 $\phi_1(t) = \sqrt{\dfrac{2}{T_b}}\cos{(\omega_c t)}$ 相乘并在 $[0, T_b]$ 上积分，输出检验统计量

$$
z(T_b) = \int_0^{T_b} r(t)\phi_1(t)\,dt = a_i(T_b) + n_0(T_b) = \pm\sqrt{E_b} + n_0(T_b),
$$

其中输出高斯噪声方差为 $\sigma_0^2 = N_0 / 2$。等概发送时最佳判决门限为 $\gamma = 0$，相干 BPSK 的精确误比特率为

$$
\boxed{
P_{b,\mathrm{BPSK}} = \int_{-\infty}^{0} \frac{1}{\sqrt{\pi N_0}}\exp{\left[ -\frac{(z - \sqrt{E_b})^2}{N_0} \right]}\,dz
= Q\left( \sqrt{\frac{2 E_b}{N_0}} \right).
}
$$

---

### 3-2-2 正交相移键控 QPSK 与包络起伏特性 QPSK and Envelope Fluctuation

**正交相移键控 Quadrature Phase Shift Keying, QPSK** 将每 2 比特串并转换为同相分量 $I_k \in \{\pm 1\}$ 与正交分量 $Q_k \in \{\pm 1\}$，分别调制正交载波 $\cos{(\omega_c t)}$ 与 $-\sin{(\omega_c t)}$ 后叠加：

$$
S_{\mathrm{QPSK}}(t) = \sqrt{\frac{2 E_s}{T_s}}\cos{\left( \omega_c t + \phi_k \right)}
= I_k A\cos{(\omega_c t)} - Q_k A\sin{(\omega_c t)},
\qquad
\phi_k \in \left\{ \frac{\pi}{4}, \frac{3\pi}{4}, -\frac{3\pi}{4}, -\frac{\pi}{4} \right\}.
$$

由于 $I$、$Q$ 两支路严格正交，QPSK 等价于两路相互独立、符号周期加倍（$T_s = 2 T_b$）的 BPSK 并行传输。与 BPSK 相比：
- **相同功率效率**：相同 $E_b/N_0$ 下误比特率与 BPSK 相同，即 $P_{b,\mathrm{QPSK}} = Q\left(\sqrt{2 E_b / N_0}\right)$；
- **两倍频谱效率**：相同比特率 $R_b$ 下符号率减半（$R_s = R_b/2$），矩形脉冲第一零点通带带宽为 $B = 2 R_s = R_b$，仅为 BPSK 的一半。

然而，当 QPSK 符号发生 $I$、$Q$ 两路同时反相跳变时，载波相位突变 $180^\circ$（$\pi$ 弧度），星座轨迹穿过原点。经过升余弦脉冲成形滤波后，瞬时包络在过零处跌落至零（非恒包络）；当该信号进入发射机末端的非线性功率放大器（如高效率 C 类功放）时，限幅效应会引起严重的**频谱再生与带外辐射 Out-of-Band Radiation**。

---

### 3-2-3 OQPSK 与 π/4-DQPSK

为消除 QPSK 的 $180^\circ$ 相位突变并抑制非线性放大后的带外辐射，工程中引入两种改进体制：

1. **偏置 QPSK（Offset QPSK, OQPSK）**：将 $Q$ 支路基带码元相对 $I$ 支路延迟半个符号周期（$T_s/2 = T_b$），使 $I$、$Q$ 不会在同一时刻翻转，最大相位跳变由 $180^\circ$ 降至 $90^\circ$，轨迹不经过原点；
2. **$\pi/4$-差分 QPSK（$\pi/4$-DQPSK）**：星座由两套互差 $\pi/4$ 弧度的 QPSK 星座交替构成（偶数符号位于 $\{0, \pi/2, \pi, 3\pi/2\}$，奇数符号位于 $\{\pi/4, 3\pi/4, 5\pi/4, 7\pi/4\}$）。信息承载于相邻符号的**相位差** $\psi_k \in \{\pm\pi/4, \pm 3\pi/4\}$，当前相位由 $\theta_k = \theta_{k-1} + \psi_k$ 递推决定。

![alt text](<./attachments/lecture-3-i/qpsk-vs-pi4qpsk.png>)

$\pi/4$-DQPSK 的任意状态转移均不经过原点，最大相位跳变为 $135^\circ$（小于 QPSK 的 $180^\circ$），计入带外辐射约束时频谱效率优于 QPSK，且支持非相干差分检测。典型双极性输入 $(S_I, S_Q)$ 与相移 $\psi_k$ 映射如下：

| 双极性码组 $(S_I, S_Q)$ | $(+1, +1)$ | $(+1, -1)$ | $(-1, -1)$ | $(-1, +1)$ |
| :---: | :---: | :---: | :---: | :---: |
| 相位差 $\psi_k$ | $+\pi/4$ | $+3\pi/4$ | $-3\pi/4$ | $-\pi/4$ |

:::: stem L3-E1
在 $\pi/4$-DQPSK 调制中，设初始相位 $\theta_0 = 0$（对应星座点 $s_0$），采用上述映射表。依次输入四组双极性码元 $(-1,-1)$、$(-1,+1)$、$(-1,+1)$、$(+1,-1)$，求各时刻相位 $\theta_k$ 及星座转移路径。
::::

:::: solution
按递推公式 $\theta_k = \theta_{k-1} + \psi_k \pmod{2\pi}$（星座点 $s_m$ 对应相位 $m\pi/4$，$m = 0,\dots,7$）：

1. 输入 $(-1,-1) \implies \psi_1 = -\dfrac{3\pi}{4}$，$\theta_1 = 0 - \dfrac{3\pi}{4} = -\dfrac{3\pi}{4} \equiv \dfrac{5\pi}{4} \to s_5$；
2. 输入 $(-1,+1) \implies \psi_2 = -\dfrac{\pi}{4}$，$\theta_2 = \dfrac{5\pi}{4} - \dfrac{\pi}{4} = \pi \to s_4$；
3. 输入 $(-1,+1) \implies \psi_3 = -\dfrac{\pi}{4}$，$\theta_3 = \pi - \dfrac{\pi}{4} = \dfrac{3\pi}{4} \to s_3$；
4. 输入 $(+1,-1) \implies \psi_4 = +\dfrac{3\pi}{4}$，$\theta_4 = \dfrac{3\pi}{4} + \dfrac{3\pi}{4} = \dfrac{3\pi}{2} \to s_6$。

星座转移路径为 $s_0 \to s_5 \to s_4 \to s_3 \to s_6$，全程未穿过原点。

![alt text](<./attachments/lecture-3-i/pi4-dqpsk-transition-example.png>)
::::

## 3-3 数字频率调制与恒包络调制 Digital Frequency and Constant-Envelope Modulation

### 3-3-1 二进制频移键控 BFSK 与调制指数 BFSK and Modulation Index

**频移键控 Frequency Shift Keying, FSK** 利用基带数字信号控制载波频率，属于典型的**恒包络调制 Constant-Envelope Modulation**。恒包络调制允许使用高功率效率的 C 类非线性功放而不恶化频谱特性，带外辐射低，抗幅度衰落与调频噪声能力强；缺点是频谱效率偏低。

对于**二进制频移键控 BFSK（2FSK）**，码元 $a_k = +1$ 发送高频 $f_H$，$a_k = -1$ 发送低频 $f_L$。定义中心载频 $f_c = \dfrac{f_H + f_L}{2}$ 与频偏 $\Delta f = \dfrac{f_H - f_L}{2}$，统一表达式为

$$
s(t) = \sqrt{\frac{2 E_b}{T_b}}\cos{\left( 2\pi(f_c + a_k\Delta f)t + \varphi_k \right)}
= \sqrt{\frac{2 E_b}{T_b}}\cos{\left( 2\pi f_c t + \theta_k(t) \right)}.
$$

:::: definition FSK 调制指数 Modulation Index
**调制指数 Modulation Index** $h$ 定义为两载频之差对符号/比特速率的归一化值：

$$
h = \frac{f_H - f_L}{R_b} = 2\Delta f\, T_b,
\qquad
f_H = f_c + \frac{h}{2 T_b},
\qquad
f_L = f_c - \frac{h}{2 T_b}.
$$
::::

在一个比特周期内，附加相位 $\theta_k(t) = \pm\dfrac{\pi h}{T_b}t + \varphi_k$ 线性变化 $\pm \pi h$。

---

### 3-3-2 连续相位 FSK、MSK 与 GMSK CPFSK, MSK and GMSK

若码元切换边界处载波相位不连续，功率谱会产生强烈的高频旁瓣。约束相邻比特边界相位连续的 FSK 称为**连续相位频移键控 Continuous-Phase FSK, CPFSK**。

:::: definition 最小频移键控 Minimum Shift Keying (MSK)
**最小频移键控 MSK** 是调制指数 $h = 0.5$ 的特殊 CPFSK，对应相干检测下保证两频信号正交（相关系数 $\rho = 0$，要求 $h = n/2$）所需的最小频率间隔：

$$
f_H = f_c + \frac{1}{4 T_b},
\qquad
f_L = f_c - \frac{1}{4 T_b},
\qquad
\theta_k(t) = a_k \frac{\pi t}{2 T_b} + \phi_k.
$$
::::

每个比特周期内，MSK 载波相位线性变化 $\pm\pi/2$ 且边界连续。将 MSK 与 QPSK/OQPSK 的归一化功率谱密度对比（$T = T_b$）：

$$
G_{\mathrm{QPSK}}(f) = 2 P T \left( \frac{\sin{(2\pi f T)}}{2\pi f T} \right)^2,
\qquad
G_{\mathrm{MSK}}(f) = \frac{16 P T}{\pi^2}\left( \frac{\cos{(2\pi f T)}}{1 - 16 f^2 T^2} \right)^2.
$$

![alt text](<./attachments/lecture-3-i/psd-psk-msk.png>)

虽然 MSK 主瓣宽度（$1.5 R_b$）略宽于 QPSK（$R_b$），但其高频旁瓣按 $f^{-4}$ 迅速滚降（QPSK 仅按 $f^{-2}$ 滚降），因此 $99\%$ 功率带宽反而更窄、邻道干扰更小。

为进一步压缩带外频谱，在 MSK 调制器前串联高斯低通滤波器对基带脉冲平滑成形，构成 **高斯滤波最小频移键控 Gaussian MSK, GMSK**（广泛应用于 GSM 2G 系统）。高斯滤波消除相位轨迹尖角，使频谱衰减更快并保持恒包络，但因高斯滤波器不满足奈奎斯特准则，带宽时间积 $B_b T$ 越小时引入的受控 ISI 越重（$B_b T \to \infty$ 时退化为普通 MSK）。

## 3-4 高阶调制与香农容量界 High-Order Modulation and Shannon Bound

### 3-4-1 M-PSK、M-PAM、M-QAM 与 M-FSK

在有限带宽下提升频谱效率需采用**高阶调制 High-Order Modulation**（通常指 $M = 2^k \ge 8$），将每 $k = \log_2 M$ 比特映射为一个 $M$ 元符号。

1. **$M$-PSK（多进制相移键控）**：$M$ 个星座点均匀分布在半径 $\sqrt{E_s}$ 的圆周上，信号为 $s_i(t) = \sqrt{\dfrac{2E_s}{T_s}}\cos{\left(\omega_c t + \dfrac{2\pi i}{M}\right)}$，最小欧氏距离 $d_{\min} = 2\sqrt{E_s}\sin{\left(\dfrac{\pi}{M}\right)}$。相干解调误符号率上界为

$$
P_{E,\mathrm{MPSK}} \le 2 Q\left( \sqrt{\frac{2 E_s}{N_0}}\sin{\left( \frac{\pi}{M} \right)} \right)
= 2 Q\left( \sqrt{\frac{2 (\log_2 M) E_b}{N_0}}\sin{\left( \frac{\pi}{M} \right)} \right).
$$

采用**格雷码 Gray Coding** 映射使相邻星座点仅差 1 比特，高信噪比下（$P_E \ll 1$）误比特率近似为 $P_b \approx \dfrac{P_E}{\log_2 M}$。随 $M$ 增大，恒定 $R_b$ 下占用带宽减小、频谱效率 $\eta_B$ 升高，但星座点变密导致功率效率 $\eta_p$ 下降。

2. **$M$-PAM（多进制脉冲幅度调制）**：一维等距电平，相干检测误符号率为

$$
P_{E,\mathrm{MPAM}} = \frac{2(M-1)}{M}\, Q\left( \sqrt{\frac{6 E_s}{(M^2 - 1) N_0}} \right).
$$

3. **$M$-QAM（多进制正交幅度调制）**：同时调制载波幅度与相位，可视为 $I$、$Q$ 两路正交的 $\sqrt{M}$-PAM 组合：

$$
s_i(t) = \sqrt{\frac{2 E_{\min}}{T_s}}\, a_i \cos{(2\pi f_c t)} + \sqrt{\frac{2 E_{\min}}{T_s}}\, b_i \sin{(2\pi f_c t)},
\qquad
a_i, b_i \in \{\pm 1, \pm 3, \dots, \pm(\sqrt{M} - 1)\}.
$$

例如标准 16-QAM（坐标取值 $\{\pm 1, \pm 3\}$），平均符号能量 $E_s = \dfrac{1}{16}\left[ 4(1^2+1^2) + 8(1^2+3^2) + 4(3^2+3^2) \right] = 10$，平均比特能量 $E_b = \dfrac{10}{\log_2 16} = 2.5$。方形 $M$-QAM 的相干误符号率上界为

$$
\boxed{
P_{E,\mathrm{MQAM}} = 1 - P_C^2 \le 4 Q\left( \sqrt{\frac{3 \bar{E}_s}{(M - 1) N_0}} \right)
= 4 Q\left( \sqrt{\frac{3 (\log_2 M) \bar{E}_b}{(M - 1) N_0}} \right).
}
$$

相比同阶数的 $M$-PSK（如 16-QAM 与 16-PSK），$M$-QAM 充分利用二维平面面积，在相同平均功率下具有更大的最小欧氏距离，因而功率效率显著更优。

![alt text](<./attachments/lecture-3-i/mqam-constellation-ber.png>)

4. **$M$-FSK（正交多进制频移键控）**：$M$ 个相互正交频率构成的 $M$ 维信号空间，相干解调误符号率上界为

$$
P_{E,\mathrm{MFSK}} \le (M - 1) Q\left( \sqrt{\frac{(\log_2 M) E_b}{N_0}} \right).
$$

与 $M$-PSK/$M$-QAM 相反，$M$-FSK 随 $M$ 增大**功率效率提高**（高维正交空间扩展了最小距离），但占用带宽成倍增长（非相干正交 $M$-FSK 最小带宽 $B_{\min} = M R_s$，频谱效率 $\dfrac{R_b}{B_{\min}} = \dfrac{\log_2 M}{M} \le \dfrac{1}{2}$），属于以带宽换功率的体制。

---

### 3-4-2 功率效率与频谱效率权衡及衰落信道误码率 Trade-off and Fading Channel BER

定义**频谱效率 Spectral Efficiency** $\eta_B = \dfrac{R_b}{B} = \dfrac{R_s}{B}\log_2 M\,\mathrm{(bit/s/Hz)}$，以及**功率效率 Power Efficiency** $\eta_p$（达到指定误码率如 $10^{-3}$ 所需的 $E_b/N_0$ 越低，功率效率越高）。由 AWGN 香农信道容量公式 $C = B\log_2{(1 + S/N)}$，令 $R_b = C$ 且 $S/N = \dfrac{E_b C}{N_0 B}$，可得理论极限关系：

$$
\frac{C}{B} = \log_2{\left( 1 + \frac{E_b}{N_0}\cdot\frac{C}{B} \right)}
\quad\Longleftrightarrow\quad
\boxed{
\frac{E_b}{N_0} = \frac{B}{C}\left( 2^{C/B} - 1 \right).
}
$$

当频谱效率 $C/B \to 0$（无限带宽极限）时，利用 $\lim_{x\to 0}(2^x - 1)/x = \ln 2$，得到**香农极限 Shannon Limit**：

$$
\left. \frac{E_b}{N_0} \right|_{\min} = \ln 2 \approx 0.693 \approx -1.59\,\mathrm{dB}.
$$

![alt text](<./attachments/lecture-3-i/shannon-capacity-modulation.png>)

- $M$-PSK 与 $M$-QAM 位于曲线右上方（带宽受限区，$R_b/B_{\min} = \log_2 M \ge 1$），提高阶数 $M$ 可换取更高频谱效率，代价是所需 $E_b/N_0$ 上升；
- 正交 $M$-FSK 位于曲线下方（功率受限区，$R_b/B_{\min} = \dfrac{\log_2 M}{M} \le \dfrac{1}{2}$），提高 $M$ 降低所需 $E_b/N_0$，趋近 $-1.59\,\mathrm{dB}$ 香农极限，但频谱效率下降。

在平坦衰落信道 $r(t) = h(t) s(t) + n(t)$（$h(t) = \alpha(t) e^{-j\theta(t)}$）中，瞬时比特信噪比 $\gamma_b = \alpha^2 E_b / N_0$ 成为随机变量。平均误比特率需将 AWGN 条件误比特率对 $\gamma_b$ 的概率密度求统计平均；在瑞利衰落下 $\gamma_b$ 服从指数分布：

$$
\overline{\mathrm{BER}} = \int_0^{\infty} \mathrm{BER}_{\mathrm{AWGN}}(\gamma_b)\, p(\gamma_b)\,d\gamma_b
= \int_0^{\infty} \mathrm{BER}_{\mathrm{AWGN}}(\gamma_b)\,\frac{1}{\bar{\gamma}_b}\exp{\left( -\frac{\gamma_b}{\bar{\gamma}_b} \right)}\,d\gamma_b.
$$

同时，瞬时信噪比低于门限 $\gamma_0$ 的**中断概率 Outage Probability** 为 $P_{\mathrm{out}} = \Pr(\gamma_b \le \gamma_0) = \int_0^{\gamma_0} p(\gamma_b)\,d\gamma_b$。相比 AWGN 中误码率随 SNR 呈指数衰减，瑞利衰落使平均误码率仅按 $1/\bar{\gamma}_b$ 缓慢下降，需要第 4 讲的分集与编码技术予以对抗。

:::: stem L3-E2
输入二进制比特流为 `[10001111]`，试写出采用 QPSK、$\pi/4$-DQPSK（设初始状态 $s_0$，相位 $\theta_0 = 0$，映射规则 $0 \to -1, 1 \to +1$）与方形 16-QAM（每 4 比特对应一个星座点）时的符号分组输出与星座相位变化特征。
::::

:::: solution
1. **QPSK**：每 2 比特构成 1 个符号，共 4 个符号：`10`、`00`、`11`、`11`。按双极性映射（$1 \to +1, 0 \to -1$）对应 $(+1,-1)\to -\pi/4$、$(-1,-1)\to -3\pi/4$、$(+1,+1)\to +\pi/4$、$(+1,+1)\to +\pi/4$。相邻相位差依次为 $-\pi/2$、$+\pi$（$180^\circ$ 过原点跳变）、$0$。
2. **$\pi/4$-DQPSK**：双极性码组依次为 $(+1,-1)$、$(-1,-1)$、$(+1,+1)$、$(+1,+1)$，查表得相移 $\psi_1 = +3\pi/4$、$\psi_2 = -3\pi/4$、$\psi_3 = +\pi/4$、$\psi_4 = +\pi/4$。相位递推为 $\theta_1 = 3\pi/4\,(s_3)$、$\theta_2 = 0\,(s_0)$、$\theta_3 = \pi/4\,(s_1)$、$\theta_4 = \pi/2\,(s_2)$，路径 $s_0 \to s_3 \to s_0 \to s_1 \to s_2$，最大相位跳变为 $135^\circ$，不经过原点。
3. **16-QAM**：每 4 比特构成 1 个符号，共 2 个符号：`1000` 与 `1111`。前 2 比特决定同相幅度 $a_i \in \{\pm 1, \pm 3\}$，后 2 比特决定正交幅度 $b_i \in \{\pm 1, \pm 3\}$（如格雷映射 `00` $\to -3$, `01` $\to -1$, `11` $\to +1$, `10` $\to +3$，则 `1000` $\to (+3,-3)$，相位 $-\pi/4$；`1111` $\to (+1,+1)$，相位 $+\pi/4$，转移同时改变幅度与相位，相移 $+\pi/2$）。
::::

## 3-5 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 速率与 SNR 关系 | $R_b = R_s\log_2 M$，$\dfrac{E_b}{N_0} = \mathrm{SNR}\cdot\dfrac{B}{R_b}$，$\dfrac{E_s}{N_0} = \dfrac{E_b}{N_0}\log_2 M$ | 评价调制方案的基础指标 |
| 升余弦脉冲成形 | $B_s = (1 + \alpha) R_s$（$0 \le \alpha \le 1$） | 满足奈奎斯特无 ISI 准则，抑制带外辐射 |
| BPSK 与 QPSK | $P_b = Q\left(\sqrt{\dfrac{2E_b}{N_0}}\right)$ | QPSK 与 BPSK 同功率效率、两倍频谱效率 |
| OQPSK 与 $\pi/4$-DQPSK | 最大相移分别为 $90^\circ$ 与 $135^\circ$（QPSK 为 $180^\circ$） | 轨迹不经过原点，抑制功放非线性频谱再生 |
| BFSK / MSK / GMSK | $h = \dfrac{f_H - f_L}{R_b}$；MSK 取 $h = 0.5$ | 恒包络适配 C 类功放；GMSK 加高斯滤波进一步压缩频谱 |
| 高阶 $M$-PSK / $M$-QAM | $P_{E,\mathrm{MQAM}} \le 4 Q\left(\sqrt{\dfrac{3(\log_2 M)\bar{E}_b}{(M-1)N_0}}\right)$ | 同阶数下 $M$-QAM 功率效率优于 $M$-PSK |
| 香农容量极限 | $\dfrac{E_b}{N_0} = \dfrac{B}{C}(2^{C/B}-1) \ge \ln 2 \approx -1.59\,\mathrm{dB}$ | 刻画频谱效率与功率效率的理论边界 |
