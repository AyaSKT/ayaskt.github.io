---
title: '3 II Orthogonal Frequency Division Multiplexing'
description: '3-6 多载波传输与 OFDM 基本原理 Multicarrier Transmission and OFDM Principles / 3-6-1 单载波 ISI 瓶颈与多载波思路 Single-Carrier ISI Bottleneck and Multicarrier I…'
section: 'year4'
category: '移动通信 MC'
order: 6
courseId: 'mc'
updatedAt: '2026-12-14T16:50:00+08:00'
math: true
cover: './attachments/lecture-3-ii/ofdm-subcarriers-time-freq.png'
coverAlt: '3 II Orthogonal Frequency Division Multiplexing'
---
## 章节目录

- [3-6 多载波传输与 OFDM 基本原理 Multicarrier Transmission and OFDM Principles](#3-6-多载波传输与-ofdm-基本原理-multicarrier-transmission-and-ofdm-principles)
  - [3-6-1 单载波 ISI 瓶颈与多载波思路 Single-Carrier ISI Bottleneck and Multicarrier Idea](#3-6-1-单载波-isi-瓶颈与多载波思路-single-carrier-isi-bottleneck-and-multicarrier-idea)
  - [3-6-2 正交子载波集与频谱效率 Orthogonal Subcarrier Set and Spectral Efficiency](#3-6-2-正交子载波集与频谱效率-orthogonal-subcarrier-set-and-spectral-efficiency)
- [3-7 IFFT/FFT 实现与循环前缀 IFFT/FFT Implementation and Cyclic Prefix](#3-7-ifftfft-实现与循环前缀-ifftfft-implementation-and-cyclic-prefix)
  - [3-7-1 离散化采样与 IFFT/FFT 调制解调 Discretization and IFFT/FFT Realization](#3-7-1-离散化采样与-ifftfft-调制解调-discretization-and-ifftfft-realization)
  - [3-7-2 保护间隔与循环前缀 Cyclic Prefix against ISI and ICI](#3-7-2-保护间隔与循环前缀-cyclic-prefix-against-isi-and-ici)
- [3-8 同步、信道估计与频域均衡 Synchronization, Channel Estimation and Equalization](#3-8-同步信道估计与频域均衡-synchronization-channel-estimation-and-equalization)
  - [3-8-1 导频结构与频域单抽头均衡 Pilot Structures and Single-Tap Frequency Equalization](#3-8-1-导频结构与频域单抽头均衡-pilot-structures-and-single-tap-frequency-equalization)
  - [3-8-2 LS、MMSE 与基于 DFT 的信道估计 LS, MMSE and DFT-Based Channel Estimation](#3-8-2-lsmmse-与基于-dft-的信道估计-ls-mmse-and-dft-based-channel-estimation)
- [3-9 OFDM 系统优势与关键缺陷 Advantages and Key Drawbacks of OFDM](#3-9-ofdm-系统优势与关键缺陷-advantages-and-key-drawbacks-of-ofdm)
  - [3-9-1 频偏敏感性与载波间干扰 Frequency Offset Sensitivity and ICI](#3-9-1-频偏敏感性与载波间干扰-frequency-offset-sensitivity-and-ici)
  - [3-9-2 高峰均功率比与功放非线性失真 High PAPR and Nonlinear Amplifier Distortion](#3-9-2-高峰均功率比与功放非线性失真-high-papr-and-nonlinear-amplifier-distortion)
- [3-10 本讲小结 Summary](#3-10-本讲小结-summary)

## 3-6 多载波传输与 OFDM 基本原理 Multicarrier Transmission and OFDM Principles

### 3-6-1 单载波 ISI 瓶颈与多载波思路 Single-Carrier ISI Bottleneck and Multicarrier Idea

在高速宽带无线传输中，单载波系统的符号周期 $T_s$ 随数据速率提高而急剧缩短。一旦 $T_s$ 小于信道均方根时延扩展 $\sigma_\tau$（不满足无显著 ISI 条件 $T_s > 10\sigma_\tau$），多径信道即呈现严重的频率选择性衰落与码间干扰（ISI）。

若在单载波符号间直接插入保护间隔 $T_g$，只有当多径时延小于 $T_g$ 时才能避免 ISI，否则保护间隔开销过高或仍受干扰。为从根本上延长符号周期，多载波传输通过**串并转换 Serial-to-Parallel, S/P** 将一路高速串行数据流拆分为 $N$ 路低速并行子流，各子流的符号周期延长为原来的 $N$ 倍：

$$
T_{\mathrm{OFDM}} = N T_s \gg \sigma_\tau,
\qquad
B_{\mathrm{sub}} \approx \frac{W}{N} \ll B_c.
$$

由此将单个宽带频率选择性衰落信道转化为 $N$ 个并行的窄带**平坦衰落子信道**。传统频分复用（FDM）需要在相邻子载波间预留保护带并配置 $N$ 组独立振荡器与带通滤波器，频谱利用率低且硬件复杂度高。1971 年 Weinstein 与 Ebert 提出基于 FFT 实现并结合保护间隔的完整 **OFDM** 方案，已广泛应用于 DAB/DVB 数字广播、IEEE 802.11a/HiperLAN2 无线局域网、IEEE 802.16（WiMAX）、4G LTE-A（下行 OFDMA、上行 SC-FDMA）及 5G NR（下行 OFDMA、上行 OFDMA/SC-FDMA）。

---

### 3-6-2 正交子载波集与频谱效率 Orthogonal Subcarrier Set and Spectral Efficiency

:::: definition 正交频分复用 Orthogonal Frequency Division Multiplexing (OFDM)
**OFDM** 选取一组在有用符号周期 $T = T_{\mathrm{OFDM}}$ 内两两严格正交且频谱重叠的子载波 $\{f_0, f_1, \dots, f_{N-1}\}$ 并行传输调制符号 $\{b_0, b_1, \dots, b_{N-1}\}$：

$$
s(t) = \sum_{k=0}^{N-1} b_k e^{j 2\pi f_k t},
\qquad
f_k = k\Delta f,
\qquad
\Delta f = \frac{1}{T_{\mathrm{OFDM}}}.
$$
::::

在积分区间 $[0, T]$ 内，各子载波满足正交归一条件：

$$
\frac{1}{T}\int_0^T e^{j 2\pi f_n t}\left( e^{j 2\pi f_m t} \right)^*\,dt = \delta_{nm} = \begin{cases}
1, & n = m, \\
0, & n \neq m.
\end{cases}
$$

![alt text](<./attachments/lecture-3-ii/ofdm-subcarriers-time-freq.png>)

从频域视角看，每个持续时间为 $T_{\mathrm{OFDM}}$ 的子载波对应一个 $\mathrm{sinc}$ 频谱，当子载波间隔取 $\Delta f = 1/T_{\mathrm{OFDM}}$ 时，任一子载波的频谱峰值恰好位于其余所有子载波的零点处，从而在频谱紧密重叠的同时完全消除理论上的**载波间干扰 Inter-Carrier Interference, ICI**。接收端对第 $m$ 个子载波作相关积分即可无失真恢复发送符号 $b_m$：

$$
r_m = \frac{1}{T}\int_0^T s(t) e^{-j 2\pi f_m t}\,dt
= \sum_{k=0}^{N-1} b_k \cdot \frac{1}{T}\int_0^T e^{j 2\pi (f_k - f_m)t}\,dt
= \sum_{k=0}^{N-1} b_k \delta_{km} = b_m.
$$

采用 $M$ 进制调制、$N$ 个子载波时，系统有用符号周期 $T_c = N T_s$，子载波间隔 $\Delta f = 1/T_c$，总带宽 $W = (N + R)\Delta f$（$R$ 为成形滚降修正项，当 $N$ 较大时 $W \approx N\Delta f$），比特率与近似频谱效率分别为

$$
R_b = \frac{N\log_2 M}{T_c} = \frac{\log_2 M}{T_s},
\qquad
\eta_B = \frac{R_b}{W} \approx \log_2 M \quad \mathrm{(bit/s/Hz)}.
$$

## 3-7 IFFT/FFT 实现与循环前缀 IFFT/FFT Implementation and Cyclic Prefix

### 3-7-1 离散化采样与 IFFT/FFT 调制解调 Discretization and IFFT/FFT Realization

在一个 OFDM 有用符号周期 $T$ 内以采样间隔 $\Delta t = T/N$ 对连续基带信号 $s(t)$ 均匀采样 $N$ 点（$t_n = n\Delta t = n T/N$，$n = 0, 1, \dots, N-1$），代入 $f_k = k\Delta f = k/T$ 得

$$
s(n\Delta t) = \sum_{k=0}^{N-1} X(k) \exp{\left( j 2\pi \frac{k}{T}\cdot \frac{n T}{N} \right)}
= \sum_{k=0}^{N-1} X(k) \exp{\left( j \frac{2\pi n k}{N} \right)},
\qquad
0 \le n \le N - 1.
$$

相应地，接收端离散样点 $r(n)$ 经 $N$ 点 DFT 恢复频域调制符号：

$$
\boxed{
Y(k) = \frac{1}{N}\sum_{n=0}^{N-1} r(n) \exp{\left( -j \frac{2\pi k n}{N} \right)},
\qquad
0 \le k \le N - 1.
}
$$

发射端无需 $N$ 组模拟振荡器，直接通过 **IFFT** 生成全部正交子载波的时域合成样本；接收端通过 **FFT** 一次性分离全部子载波。利用快速算法，运算复杂度从直接 DFT 的 $\mathcal{O}(N^2)$ 降至 $\mathcal{O}(N\log_2 N)$。

---

### 3-7-2 保护间隔与循环前缀 Cyclic Prefix against ISI and ICI

无线多径信道会在相邻 OFDM 符号间造成拖尾重叠，引起不同 OFDM 符号间的 **ISI** 与同一符号内各子载波正交性破坏带来的 **ICI**。

- **仅插补零保护间隔（Null GI）**：在符号间插入长度 $T_g \ge \tau_{\max}$ 的空保护间隔虽能隔离前一 OFDM 符号的拖尾（消除 ISI），但延迟到达的多径信号在 FFT 积分窗内不再包含完整的整数个正弦周期，仍破坏子载波正交性，导致 **ICI 依然存在**；
- **插入循环前缀（Cyclic Prefix, CP）**：将每个 $N$ 点 IFFT 输出符号的末尾 $N_g$ 个样点复制并粘贴到该符号头部，形成长度为 $N + N_g$ 的发送序列：

$$
\mathbf{s}_{\mathrm{CP}} = \left\{ x_{N - N_g}, \dots, x_{N-1},\; x_0, x_1, \dots, x_{N-1} \right\}.
$$

![alt text](<./attachments/lecture-3-ii/ofdm-cyclic-prefix.png>)

只要循环前缀时长 $T_{\mathrm{CP}} \ge \tau_{\max}$，接收端去除 CP 后的 $N$ 点 FFT 窗口内，任意多径延迟分量均构成原有用符号的**循环移位**，完整保留整数个子载波周期。根据 DFT 循环移位性质 $\mathrm{DFT}\{x[(n - m)_N]\} = X[k]\, W_N^{mk}$，多径线性卷积转化为循环卷积，既消除 **ISI** 又彻底消除 **ICI**。

## 3-8 同步、信道估计与频域均衡 Synchronization, Channel Estimation and Equalization

### 3-8-1 导频结构与频域单抽头均衡 Pilot Structures and Single-Tap Frequency Equalization

完整的 OFDM 收发系统结构如下所示：

![alt text](<./attachments/lecture-3-ii/ofdm-transceiver-chain.png>)

OFDM 接收端同步分为三个阶段：**符号定时同步**（确定 FFT 窗口起始位置）、**载波频率与相位偏移同步**以及**采样时钟同步**。在同步与去 CP 后，多径信道在频域对角化为各子载波上的独立标量乘法：

$$
\mathbf{Y} = \mathbf{H}\mathbf{X} + \mathbf{Z}
\;\Longleftrightarrow\;
\begin{bmatrix} Y_0 \\ Y_1 \\ \vdots \\ Y_{N-1} \end{bmatrix}
=
\begin{bmatrix}
H_0 & 0 & \cdots & 0 \\
0 & H_1 & \cdots & 0 \\
\vdots & \vdots & \ddots & \vdots \\
0 & 0 & \cdots & H_{N-1}
\end{bmatrix}
\begin{bmatrix} X_0 \\ X_1 \\ \vdots \\ X_{N-1} \end{bmatrix}
+
\begin{bmatrix} Z_0 \\ Z_1 \\ \vdots \\ Z_{N-1} \end{bmatrix}.
$$

因此，频域均衡仅需对每个子载波执行一次复数除法（**单抽头频域均衡 Single-Tap Frequency-Domain Equalization**）：$\hat{\mathbf{X}} = \mathbf{H}^{-1}\mathbf{Y}$，即 $\hat{X}_k = Y_k / \hat{H}_k$，极大降低了宽带均衡复杂度。

为获取各子载波信道响应 $\hat{H}_k$，系统在时频资源网格中插入已知**导频 Pilot**，按信道选择性分为三种典型图案：

![alt text](<./attachments/lecture-3-ii/ofdm-pilot-structures.png>)

| 导频结构 | 布置方式 | 适用信道 | 导频间距采样约束 |
| --- | --- | --- | :---: |
| **块状导频 Block-Type** | 每隔 $T_p$ 个 OFDM 符号在全部子载波插导频 | 慢变、频率选择性信道 | $T_p \le \dfrac{T_c}{T_{\mathrm{OFDM}}}$ |
| **梳状导频 Comb-Type** | 每个 OFDM 符号在间隔 $f_p$ 的子载波插导频 | 快变（时间选择性）信道 | $f_p \le \dfrac{B_c}{\Delta f}$ |
| **格状导频 Lattice-Type** | 时频二维交错布置导频 | 同时具时间与频率选择性的双选信道 | 兼顾 $T_p \le \dfrac{T_c}{T_{\mathrm{OFDM}}}$ 与 $f_p \le \dfrac{1}{2\tau_{\max}\Delta f}$ |

---

### 3-8-2 LS、MMSE 与基于 DFT 的信道估计 LS, MMSE and DFT-Based Channel Estimation

将导频频域接收方程改写为以信道矢量 $\mathbf{h}$ 为未知量的线性模型 $\mathbf{y} = \mathbf{X}\mathbf{h} + \mathbf{z}$（$\mathbf{X} = \operatorname{diag}(x_0, x_1, \dots, x_{N-1})$）：

1. **最小二乘估计 Least Squares, LS**：最小化代价函数 $J(\mathbf{h}) = \lVert \mathbf{y} - \mathbf{X}\mathbf{h} \rVert^2 = (\mathbf{y} - \mathbf{X}\mathbf{h})^H(\mathbf{y} - \mathbf{X}\mathbf{h})$。令 $\dfrac{\partial J}{\partial \mathbf{h}} = 0$ 得

$$
\boxed{
\hat{\mathbf{h}}_{\mathrm{LS}} = \left( \mathbf{X}^H \mathbf{X} \right)^{-1} \mathbf{X}^H \mathbf{y} = \mathbf{X}^{-1}\mathbf{y}.
}
$$

LS 估计实现极简（逐子载波相除 $\hat{H}_{\mathrm{LS}}[k] = Y[k]/X[k]$），无需信道先验统计信息，但在低信噪比下易受噪声放大影响。

2. **最小均方误差估计 Minimum Mean Square Error, MMSE**：寻找线性滤波矩阵 $\mathbf{W}$ 使均方误差 $J(\mathbf{W}) = E\left\{ \lVert \mathbf{W}\mathbf{y} - \mathbf{h} \rVert^2 \right\}$ 最小，解得

$$
\hat{\mathbf{H}}_{\mathrm{MMSE}} = \mathbf{R}_{\mathbf{H}\hat{\mathbf{H}}}\left( \mathbf{R}_{\mathbf{H}\mathbf{H}} + \frac{1}{\mathrm{SNR}}\mathbf{I} \right)^{-1} \hat{\mathbf{H}}_{\mathrm{LS}},
$$

其中 $\mathbf{R}_{\mathbf{H}\mathbf{H}}$ 为信道频域自相关矩阵。MMSE 估计精度显著高于 LS，但需已知信道统计相关性与信噪比，且涉及矩阵求逆运算。

3. **基于 DFT 的信道估计 DFT-Based Estimation**：将 LS 估计结果 $\hat{H}[0], \dots, \hat{H}[N-1]$ 经 $N$ 点 IFFT 变回时域冲激响应 $\hat{h}[n]$；由于真实多径信道能量集中在最大时延长度 $L$ 以内（$n = 0, \dots, L-1$），将 $n \ge L$ 的纯噪声抽头置零后再作 $N$ 点 FFT 变回频域，即可在不依赖先验自相关矩阵的前提下有效滤除带外噪声。

![alt text](<./attachments/lecture-3-ii/dft-channel-estimation.png>)

## 3-9 OFDM 系统优势与关键缺陷 Advantages and Key Drawbacks of OFDM

OFDM 成为 4G/5G 及 Wi-Fi 物理层核心体制的主要优势包括：

- 通过并行低速传输与循环前缀有效消除 ISI 与 ICI，仅需极简的单抽头频域均衡；
- 天然支持大带宽高速通信，且子载波频谱重叠提供高频谱效率；
- 便于扩展为 **OFDMA** 实现多用户灵活资源块分配、自适应频域调度与功率控制；
- 调制与解调可由成熟的 IFFT/FFT 数字硬件高效实现。

与此同时，OFDM 存在两项需要重点克服的固有缺陷：

### 3-9-1 频偏敏感性与载波间干扰 Frequency Offset Sensitivity and ICI

OFDM 以严格的子载波正交间隔 $\Delta f = 1/T_{\mathrm{OFDM}}$ 换取高频谱效率，因而对载波频率偏移（本振误差或高速多普勒频移）与定时误差极为敏感。当接收端采样频点偏离理想子载波中心频率时，发生频谱泄漏（Leakage Effect）并引发双重恶化：

1. 目标子载波（如 $f_2$）的采样幅值偏离 $\mathrm{sinc}$ 主瓣峰值，有用信号功率下降 $\Delta P$；
2. 其余所有子载波（$f_0, f_1, f_3, f_4, \dots$）在该偏移频点处不再过零，能量同时泄漏进来形成严重的 **载波间干扰 ICI**。

![alt text](<./attachments/lecture-3-ii/ofdm-ici-frequency-drift.png>)

---

### 3-9-2 高峰均功率比与功放非线性失真 High PAPR and Nonlinear Amplifier Distortion

时域 OFDM 波形是大量独立调制子载波的叠加。当多个子载波偶然同相相加时，瞬时峰值功率可远高于平均功率，即具有**高峰均功率比 High Peak-to-Average Power Ratio, PAPR**。

当高 PAPR 信号通过实际射频功放（如固态功放 SSPA/Rapp 模型、行波管功放 TWTA/Saleh 模型或软限幅器）的非线性区时，会产生严重的波形削顶失真与带外频谱再生。为保持线性放大，发射端必须选用高线性度功放并留出较大的功率回退（Backoff），显著增加成本并降低电池能效（在终端上行链路尤为敏感，这也是 4G LTE 上行采用低 PAPR 的 **SC-FDMA** 的直接原因）。

![alt text](<./attachments/lecture-3-ii/pa-nonlinear-distortion.png>)

:::: stem L3-E3
概括 OFDM 技术的主要优点与缺点。
::::

:::: solution
**主要优点**：
1. 抗多径频率选择性衰落能力强，结合循环前缀可消除 ISI 与 ICI，将宽带信道分解为平坦子信道；
2. 接收端仅需低复杂度的单抽头频域均衡，发射与接收可由 IFFT/FFT 高效实现；
3. 子载波正交重叠，无需载波间保护带，频谱效率高；
4. 易于实现 OFDMA 多用户灵活时频资源分配与自适应调制调度。

**主要缺点**：
1. 对载波频率偏移、多普勒频移及定时同步误差高度敏感，频偏会破坏正交性并引起严重的载波间干扰（ICI）；
2. 具有高峰均功率比（PAPR），易受功率放大器非线性失真与带外辐射影响，迫使功放采用较大功率回退而降低能效（尤其不利于移动终端上行）。
::::

## 3-10 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 正交子载波条件 | $\Delta f = \dfrac{1}{T_{\mathrm{OFDM}}}$，$T_{\mathrm{OFDM}} = N T_s$ | 频谱重叠且无理论 ICI，$\eta_B \approx \log_2 M$ |
| IFFT / FFT 实现 | $s(n) = \sum_{k=0}^{N-1} X(k) e^{j 2\pi n k/N}$ | 复杂度由 $\mathcal{O}(N^2)$ 降至 $\mathcal{O}(N\log_2 N)$ |
| 循环前缀（CP） | 复制末尾 $N_g$ 样点至头部，要求 $T_{\mathrm{CP}} \ge \tau_{\max}$ | 空 GI 仅消 ISI；CP 将线性卷积转循环卷积，同时消除 ISI 与 ICI |
| 导频与频域均衡 | 块状（慢选频）、梳状（快时变）、格状（双选）；$\hat{X}_k = Y_k/\hat{H}_k$ | 单抽头频域均衡替代复杂时域均衡 |
| 信道估计方法 | LS：$\hat{\mathbf{h}}_{\mathrm{LS}} = \mathbf{X}^{-1}\mathbf{y}$；MMSE：$\mathbf{R}_{\mathbf{H}\hat{\mathbf{H}}}(\mathbf{R}_{\mathbf{H}\mathbf{H}} + \mathrm{SNR}^{-1}\mathbf{I})^{-1}\hat{\mathbf{H}}_{\mathrm{LS}}$ | DFT 估计在时域置零 $n \ge L$ 噪声抽头 |
| 两大固有缺陷 | 频偏敏感（引发 ICI）与高 PAPR（功放非线性与高回退） | 4G 上行采用 SC-FDMA 降低终端 PAPR |
