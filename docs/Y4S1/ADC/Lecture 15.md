---
lastUpdated: 2026-12-11T14:23:53+08:00
---

# 15 Orthogonal Frequency Division Multiplexing

<LyricCover
  image="Lecture 15.attachments/snowfield-cover.jpg"
  title="叶有灯"
  artist="MyGO!!!!!"
  lang="ja"
  qq-url="https://y.qq.com/n/ryqq/songDetail/0017iMJd4HEjTi"
  netease-url="https://music.163.com/song?id=3467788701"
>
  <LyricLine
    original="寒空(さむぞら)の下(した)で 白(しろ)い息(いき)を吐(は)き"
    translation="在寒冷的天空下 呵出洁白雾气"
  />
  <LyricLine
    original="あたたかな部屋(へや)に帰(かえ)り着(つ)くように"
    translation="仿佛我终于能回到那个温暖的房间里"
  />
</LyricCover>

## 章节目录

- [15-1 多载波调制与 OFDM 概念 Multicarrier Modulation and OFDM](#_15-1-多载波调制与-ofdm-概念-multicarrier-modulation-and-ofdm)
  - [15-1-1 从传统 FDMA 到 OFDM 与 OFDMA From Conventional FDMA to OFDM and OFDMA](#_15-1-1-从传统-fdma-到-ofdm-与-ofdma-from-conventional-fdma-to-ofdm-and-ofdma)
- [15-2 子载波正交性原理 Subcarrier Orthogonality](#_15-2-子载波正交性原理-subcarrier-orthogonality)
  - [15-2-1 整数周期条件与三角正交性 Integer-Cycle Condition and Sinusoidal Orthogonality](#_15-2-1-整数周期条件与三角正交性-integer-cycle-condition-and-sinusoidal-orthogonality)
- [15-3 基于 IDFT/DFT 的数字调制与解调 Modulation and Demodulation via IDFT/DFT](#_15-3-基于-idft-dft-的数字调制与解调-modulation-and-demodulation-via-idft-dft)
  - [15-3-1 复基带表示与 IFFT/FFT 实现 Complex Baseband Form and IFFT/FFT Implementation](#_15-3-1-复基带表示与-ifft-fft-实现-complex-baseband-form-and-ifft-fft-implementation)
- [15-4 多径信道、保护间隔与循环前缀 Multipath Channel, Guard Interval and Cyclic Prefix](#_15-4-多径信道、保护间隔与循环前缀-multipath-channel-guard-interval-and-cyclic-prefix)
  - [15-4-1 多径频率选择性衰落与保护间隔 Multipath Fading and Guard Interval](#_15-4-1-多径频率选择性衰落与保护间隔-multipath-fading-and-guard-interval)
  - [15-4-2 循环前缀与单抽头频域均衡 Cyclic Prefix and Single-Tap Equalisation](#_15-4-2-循环前缀与单抽头频域均衡-cyclic-prefix-and-single-tap-equalisation)
- [15-5 OFDM 参数关系与数据率计算 Parameters and Data Rate Calculations](#_15-5-ofdm-参数关系与数据率计算-parameters-and-data-rate-calculations)
  - [15-5-1 基本参数约束与设计实例 Parameter Relations and Worked Examples](#_15-5-1-基本参数约束与设计实例-parameter-relations-and-worked-examples)
- [15-6 优缺点与典型应用 Advantages, Drawbacks and Applications](#_15-6-优缺点与典型应用-advantages-drawbacks-and-applications)
  - [15-6-1 系统优势、主要缺陷与应用场景 Pros, Cons and Applications](#_15-6-1-系统优势、主要缺陷与应用场景-pros-cons-and-applications)
- [15-7 本章小结 Summary](#_15-7-本章小结-summary)

## 15-1 多载波调制与 OFDM 概念 Multicarrier Modulation and OFDM

### 15-1-1 从传统 FDMA 到 OFDM 与 OFDMA From Conventional FDMA to OFDM and OFDMA

随着高速宽带无线业务的发展，单载波系统的符号周期急剧缩短，无线多径传播引起的码间干扰（ISI）会横跨数十个符号周期，使第 14 讲中的时域均衡器变得极其复杂。将一路高速数据拆分为多路低速并行子流，并分别调制到多个窄带载波上传输（即**多载波调制 Multicarrier Modulation**），可有效延长符号周期并对抗频率选择性衰落。

然而，传统的频分复用（FDMA）与常规多载波调制必须在相邻载频之间留出宽阔的**保护带 Guard Band**，并在接收端借助带通滤波器分离各路信号，造成了可观的频谱浪费。为在保持多载波抗多径优势的同时最大化频谱利用率，现代宽带通信系统引入了允许相邻子载波频谱紧密重叠的 **OFDM** 技术。

![alt text](<Lecture 15.attachments/l15-spectrum.png>)

如上图相同数据率下的频谱对比所示，传统多载波因插入保护带而占用最宽频谱，单载波占据连续中等频带，而 OFDM 通过数学正交性允许各子载波频谱相互重叠且无需保护带，接收端直接利用离散傅里叶变换（DFT）即可无干扰分离成百上千个并行 PSK/QAM 子载波。

进一步将 OFDM 扩展至多用户接入场景，即为 4G LTE 与 5G 广泛采用的**正交频分多址 Orthogonal Frequency Division Multiple Access, OFDMA**，通过把不同子载波子集动态指派给不同用户实现高效多址共享。

## 15-2 子载波正交性原理 Subcarrier Orthogonality

### 15-2-1 整数周期条件与三角正交性 Integer-Cycle Condition and Sinusoidal Orthogonality

:::: definition 正交频分复用 Orthogonal Frequency Division Multiplexing
**正交频分复用 Orthogonal Frequency Division Multiplexing, OFDM** 是将高速数据流分解并调制到 $N$ 个相互正交、频谱重叠的窄带子载波上并行传输的多载波调制技术。
::::

要使频谱重叠的多个子载波在接收端完全互不干扰，必须精选各子载波频率，使每个子载波在一个有用符号周期 $T$ 内恰好完成整数个完整振荡周期，即第 $n$ 个子载波频率取基频 $f_0 = 1/T$ 的整数倍 $f_n = n f_0 = n/T$。因此，相邻子载波频率间隔严格锁定为有用符号周期的倒数：

$$
\boxed{
\Delta f = f_0 = \frac{1}{T}.
}
$$

对于任意整数 $m, n$，利用积化和差公式可验证各子载波在一个符号周期 $T = 1/f_0$ 内严格满足正交积分关系：

$$
\begin{aligned}
\int_0^T \cos{(2\pi m f_0 t)} \cos{(2\pi n f_0 t)}\,dt &=
\begin{cases}
\dfrac{T}{2}, & m = n \neq 0, \\[6pt]
0, & m \neq n,
\end{cases} \\[6pt]
\int_0^T \sin{(2\pi m f_0 t)} \sin{(2\pi n f_0 t)}\,dt &=
\begin{cases}
\dfrac{T}{2}, & m = n \neq 0, \\[6pt]
0, & m \neq n,
\end{cases} \\[6pt]
\int_0^T \cos{(2\pi m f_0 t)} \sin{(2\pi n f_0 t)}\,dt &= 0 \quad (\forall\, m, n).
\end{aligned}
$$

在每个子载波 $f_n = n f_0$ 上，数据通过改变同相分量 $a_n$ 与正交分量 $b_n$（等价于 QPSK / $M$-QAM 调制载波的幅度与相位）来承载：

$$
a_n \cos{(2\pi n f_0 t)} - b_n \sin{(2\pi n f_0 t)}
= \sqrt{a_n^2 + b_n^2} \cos{\left( 2\pi n f_0 t + \phi_n \right)},
\qquad
\phi_n = \tan^{-1}{\left( \frac{b_n}{a_n} \right)}.
$$

将全部 $N$ 个子载波叠加，得到实基带 OFDM 符号波形：

$$
s_B(t) = \sum_{n = 0}^{N - 1} \left[ a_n \cos{(2\pi n f_0 t)} - b_n \sin{(2\pi n f_0 t)} \right].
$$

解调时，将 $s_B(t)$ 分别与第 $k$ 个子载波的 $\cos{(2\pi k f_0 t)}$ 和 $-\sin{(2\pi k f_0 t)}$ 相乘并在 $[0, T]$ 内积分，所有 $n \neq k$ 的其余子载波项均因正交性积分为零，从而无失真提取出 $\frac{T}{2} a_k$ 与 $\frac{T}{2} b_k$。

> [!NOTE]
> 从频域视角理解正交性，每个持续时间为 $T$ 的矩形时窗子载波对应一个主瓣居中于 $f_c + k f_0$ 的 $\mathrm{sinc}$ 频谱，其全部零点恰好落在其余所有子载波中心频率 $f_c + m f_0$（$m \neq k$）上。因此各子载波在彼此采样频点处互不干扰，且大量子载波叠加后的总功率谱在通带内近似呈平坦矩形。

## 15-3 基于 IDFT/DFT 的数字调制与解调 Modulation and Demodulation via IDFT/DFT

### 15-3-1 复基带表示与 IFFT/FFT 实现 Complex Baseband Form and IFFT/FFT Implementation

虽然模拟乘法器与积分器在原理上可以生成并解调 OFDM 信号，但直接模拟实现需要 $N$ 套独立振荡器与数字调制器（WLAN 中 $N = 64$，数字电视与 5G 中 $N$ 可达数千），在硬件成本与频率同步精度上均不可行。1971 年提出利用离散傅里叶变换（DFT/IDFT）在数字基带统一完成调制与解调，结合超大规模集成电路（VLSI）与快速傅里叶变换（FFT/IFFT）使 OFDM 真正走向工程普及。

将实基带 OFDM 信号写作复基带包络 $u(t)$ 的实部 $s_B(t) = \operatorname{Re}\{u(t)\}$，其中

$$
u(t) = \sum_{n = 0}^{N - 1} d_n e^{j 2\pi n f_0 t},
\qquad
d_n = a_n + j b_n.
$$

在一个有用符号周期 $T = 1/f_0$ 内对 $u(t)$ 均匀采样 $N$ 点，采样时刻为 $t_k = \dfrac{k}{N f_0}$（$k = 0, 1, \dots, N - 1$），代入指数项得

$$
\boxed{
u(k) \triangleq u\left( \frac{k}{N f_0} \right)
= \sum_{n = 0}^{N - 1} d_n e^{j \frac{2\pi n k}{N}},
\qquad
k = 0, 1, \dots, N - 1.
}
$$

该离散求和形式与**逆离散傅里叶变换（IDFT）**完全一致（相差常数归一化因子 $1/N$）。因此，发射端只需将串行 QAM/PSK 复符号 $d_0, \dots, d_{N - 1}$ 经串并转换（S/P）送入 **IFFT** 模块，即可一次性产生全部 $N$ 个正交子载波叠加后的时域离散样点，随后经并串转换（P/S）、数模转换（D/A）与低通滤波（LPF）送出；接收端经正交下变频、LPF、模数转换（A/D）和 S/P 后送入 **FFT** 模块，即可一次性恢复全部子载波复符号 $d_n$。

对于 $N = 4$ 的系统，未归一化 DFT 矩阵 $\mathbf{F}$（元素 $W^{nk} = e^{-j 2\pi n k / 4}$）与 IDFT 矩阵 $\mathbf{F}^H$（元素 $e^{j 2\pi n k / 4}$）分别为

$$
\mathbf{F} = \begin{bmatrix}
1 & 1 & 1 & 1 \\
1 & -j & -1 & j \\
1 & -1 & 1 & -1 \\
1 & j & -1 & -j
\end{bmatrix},
\qquad
\mathbf{F}^H = \begin{bmatrix}
1 & 1 & 1 & 1 \\
1 & j & -1 & -j \\
1 & -1 & 1 & -1 \\
1 & -j & -1 & j
\end{bmatrix},
$$

两者满足 $\mathbf{F}\mathbf{F}^H = 4 \mathbf{I}_4$。

:::: tip
课程矩阵例题中的 $\mathbf{F}^H$ 省略了 $1/N$ 归一化系数（即直接计算 $\sum d_n e^{j 2\pi nk/N}$），接收端恢复原符号时须乘回 $1/N$；而 MATLAB 的 `ifft()` / `fft()` 函数已内置 $1/N$ 归一项，满足 `fft(ifft(d)) = d`。
::::

:::: stem L15-E1
某 OFDM 系统含 $N = 4$ 个子载波，频域调制符号为 $\mathbf{d} = [1,\ -2,\ 2,\ 4]^T$，多径信道长度为 $2$ 个采样点。使用未归一化 IDFT 矩阵求发射端 IFFT 输出的时域样本，并设计可消除 ISI 的循环前缀长度与发送序列。
::::

:::: solution
用 $N = 4$ 的未归一化 IDFT 矩阵乘以 $\mathbf{d}$：

$$
\mathbf{u} = \mathbf{F}^H \mathbf{d}
= \begin{bmatrix}
1 & 1 & 1 & 1 \\
1 & j & -1 & -j \\
1 & -1 & 1 & -1 \\
1 & -j & -1 & j
\end{bmatrix}
\begin{bmatrix} 1 \\ -2 \\ 2 \\ 4 \end{bmatrix}
= \begin{bmatrix}
1 - 2 + 2 + 4 \\
1 - 2j - 2 - 4j \\
1 + 2 + 2 - 4 \\
1 + 2j - 2 + 4j
\end{bmatrix}
= \begin{bmatrix}
5 \\ -1 - 6j \\ 1 \\ -1 + 6j
\end{bmatrix}.
$$

多径信道长度为 $L_h = 2$ 个采样点，其拖尾最多跨越 $L_h - 1 = 1$ 个采样间隔，因此循环前缀长度至少取 $1$ 个采样点。将末尾样本 $-1 + 6j$ 复制至符号头部，构成无 ISI 的 CP-OFDM 发送序列：

$$
\mathbf{u}_{\mathrm{CP}} = [-1 + 6j,\;\; 5,\ -1 - 6j,\ 1,\ -1 + 6j].
$$
::::

## 15-4 多径信道、保护间隔与循环前缀 Multipath Channel, Guard Interval and Cyclic Prefix

### 15-4-1 多径频率选择性衰落与保护间隔 Multipath Fading and Guard Interval

在无线环境中，电磁波经建筑物反射、绕射与散射沿多条路径到达接收机，接收信号是发送信号经不同衰减与时延后的多个副本叠加。多径传播在时域上引发跨符号拖尾（即码间干扰 ISI，又称**相邻符号干扰 Adjacent Symbol Interference, ASI**），且数据速率越高，单符号越短，ISI 跨越的符号数越多、时域均衡器越难以承受；在频域上则表现为不同频率经历不同程度的相长或相消干涉，即**频率选择性衰落 Frequency-Selective Fading**。

OFDM 通过两重机制化解多径衰落：

1. **并行降速与窄带平坦化**：将高速流分摊至 $N$ 个子载波并行传输后，每个 OFDM 符号的持续时间拉长至单载波的 $N$ 倍，多径时延扩展相对符号周期的占比大幅缩小；同时每个子载波占据极窄频带，其上的信道衰落近似恒定（转化为平坦衰落），仅引入单一复数幅度与相位变化；
2. **插入保护间隔 Guard Interval**：为彻底隔离前一 OFDM 符号残余的多径拖尾，在相邻符号之间预留一段长度不小于信道最大多径时延扩展的保护时间，使拖尾衰减完毕后再开启当前符号的 FFT 采样窗。

---

### 15-4-2 循环前缀与单抽头频域均衡 Cyclic Prefix and Single-Tap Equalisation

若保护间隔内仅填充零信号（静音），虽然能够隔绝前一符号的 ISI，但当前符号内部经多径延迟后在 FFT 窗内不再构成完整整数周期的正弦波，仍会破坏子载波间的正交性并引发**子载波间干扰 Inter-Carrier Interference, ICI**。为同时消除 ISI 与 ICI 并化简频域均衡，工程上将保护间隔填充为当前符号自身的尾部副本，即循环前缀。

:::: definition 循环前缀 Cyclic Prefix
**循环前缀 Cyclic Prefix, CP** 是将每个 OFDM 时域符号末尾的一段采样（长度不小于信道最大时延扩展 $L_h - 1$）复制到符号开头所构成的保护间隔。
::::

设多径离散信道冲激响应长度为 $L_h$，添加长度 $L_{\mathrm{CP}} \ge L_h - 1$ 的循环前缀后，经信道线性卷积并在接收端丢弃前 $L_{\mathrm{CP}}$ 个受前一符号污染的样本，剩余的 $N$ 个有效时域样本恰好等价于原 OFDM 符号与信道冲激响应的 **$N$ 点循环卷积 Circular Convolution**。

依据离散傅里叶变换的循环卷积定理，时域循环卷积经 FFT 变换后直接转化为频域各子载波上的独立逐点复数乘法：

$$
\boxed{
Y_k = H_k X_k,
\qquad
k = 0, 1, \dots, N - 1.
}
$$

其中：

- $X_k$：第 $k$ 个子载波的发送频域符号；
- $H_k$：信道冲激响应补零至 $N$ 点作 FFT 得到的第 $k$ 个子载波频响；
- $Y_k$：接收端去除 CP 并作 FFT 后的第 $k$ 个子载波输出。

接收端仅需对每个子载波执行一次简单的单抽头复数除法（或共轭乘法）$\hat{X}_k = Y_k / H_k$ 即可完成信道均衡，彻底规避了复杂的时域多抽头反卷积运算。

:::: stem L15-E2
已知某无噪声 OFDM 系统的时域发送符号（IFFT 输出）为 $x[n] = [3,\ 5,\ 7,\ 2]$（$N = 4$），多径信道冲激响应为 $h[n] = [0.9,\ 0.3,\ 0.1]$。

1. 设计对应的 CP-OFDM 发送序列；
2. 求接收端去除 CP 前的接收信号 $y[n]$；
3. 去除 CP 并作 FFT，验证频域满足逐点相乘关系 $Y_k = H_k X_k$ 并恢复原始时域信号。
::::

:::: solution
1. 信道长度 $L_h = 3$，需要循环前缀长度至少为 $L_{\mathrm{CP}} = L_h - 1 = 2$。将 $x[n]$ 末尾两个样本 $[7,\ 2]$ 复制至开头，得 CP-OFDM 发送序列：

$$
x_{\mathrm{CP}}[n] = [7,\ 2,\;\; 3,\ 5,\ 7,\ 2].
$$

2. 计算发送序列与信道冲激响应 $h[n] = [0.9,\ 0.3,\ 0.1]$ 的线性卷积 $y[n] = x_{\mathrm{CP}}[n] * h[n]$：

$$
y[n] = [6.3,\ 3.9,\;\; 4.0,\ 5.6,\ 8.1,\ 4.4,\;\; 1.3,\ 0.2].
$$

3. 丢弃前 $2$ 个 CP 样本（$6.3, 3.9$）及末尾溢出拖尾（$1.3, 0.2$），截取中间 $N = 4$ 个有效样本 $y_{\mathrm{eff}} = [4.0,\ 5.6,\ 8.1,\ 4.4]$ 并作 $4$ 点 FFT：

$$
Y = \mathrm{FFT}([4.0,\ 5.6,\ 8.1,\ 4.4]) = [22.1,\;\; -4.1 - 1.2j,\;\; 2.1,\;\; -4.1 + 1.2j].
$$

将信道冲激响应补零至 $4$ 点并作 FFT，求得各子载波信道频率响应：

$$
H = \mathrm{FFT}([0.9,\ 0.3,\ 0.1,\ 0]) = [1.3,\;\; 0.8 - 0.3j,\;\; 0.7,\;\; 0.8 + 0.3j].
$$

频域逐点相除执行单抽头均衡：

$$
\hat{X} = \frac{Y}{H} = [17,\;\; -4 - 3j,\;\; 3,\;\; -4 + 3j],
$$

与 $\mathrm{FFT}([3,\ 5,\ 7,\ 2])$ 完全一致，表明 $Y_k = H_k X_k$ 严格成立。对 $\hat{X}$ 作 $4$ 点 IFFT 即准确恢复原时域符号 $x[n] = [3,\ 5,\ 7,\ 2]$。
::::

## 15-5 OFDM 参数关系与数据率计算 Parameters and Data Rate Calculations

### 15-5-1 基本参数约束与设计实例 Parameter Relations and Worked Examples

OFDM 系统的有用符号时长 $T$、子载波间隔 $\Delta f$、子载波总数 $N$、总占用带宽 $B$ 与离散采样间隔 $T_s$ 之间满足三组严格约束：

$$
\boxed{
\Delta f = \frac{1}{T},
\qquad
B = N \Delta f,
\qquad
T_s = \frac{1}{B} = \frac{T}{N}.
}
$$

在给定符号周期、子载波间隔与系统带宽三者中的任意两个参数（或连同 $N$）后，其余基本物理层时间—频率参数即可唯一确定。若引入循环前缀（保护间隔时长 $T_{\mathrm{CP}}$），则单个 OFDM 符号总时长为 $T_{\mathrm{total}} = T + T_{\mathrm{CP}}$，OFDM 符号速率为 $R_{\mathrm{OFDM}} = 1 / T_{\mathrm{total}}$；设有效数据子载波数为 $N_d$、调制阶数为 $M$、信道编码码率为 $R_c$，则系统有效比特数据率为

$$
R_b = N_d (\log_2 M) R_c \cdot \frac{1}{T + T_{\mathrm{CP}}}.
$$

:::: stem L15-E3
某 OFDM 系统总带宽 $B = 10\,\mathrm{MHz}$，子载波总数 $N = 1000$。求子载波间隔 $\Delta f$、有用符号周期 $T$ 及采样间隔 $T_s$。
::::

:::: solution
依次代入 OFDM 基本参数关系：

$$
\Delta f = \frac{B}{N} = \frac{10 \times 10^6}{1000} = 10\,\mathrm{kHz},
$$

$$
T = \frac{1}{\Delta f} = \frac{1}{10 \times 10^3} = 100\,\mu\mathrm{s},
\qquad
T_s = \frac{1}{B} = \frac{T}{N} = 0.1\,\mu\mathrm{s}.
$$
::::

:::: stem L15-E4
某 OFDM 系统子载波间隔 $\Delta f = 2000\,\mathrm{Hz}$，子载波数 $N = 10000$，全部用于传输数据，采用 8-PSK 调制与码率 $R_c = 0.5$ 的信道编码（不计保护间隔）。求符号周期、OFDM 符号率及系统数据率。
::::

:::: solution
有用符号周期与 OFDM 符号速率分别为

$$
T = \frac{1}{\Delta f} = \frac{1}{2000} = 0.5\,\mathrm{ms},
\qquad
R_{\mathrm{OFDM}} = \frac{1}{T} = 2000\,\mathrm{symbol/s}.
$$

每个子载波在一个符号周期内承载的有效信息比特数为 $(\log_2 8) \times 0.5 = 3 \times 0.5 = 1.5\,\mathrm{bit}$，故每个 OFDM 符号共携带

$$
10000 \times 1.5 = 15000\,\mathrm{bit}.
$$

因此系统有效数据率为

$$
R_b = 15000 \times 2000 = 30\,\mathrm{Mbit/s}.
$$
::::

:::: stem L15-E5
设计一个有效传输速率为 $100\,\mathrm{kbit/s}$ 的 OFDM 系统，要求子载波间隔 $\Delta f = 1\,\mathrm{kHz}$，采用 16-PSK 调制，信道编码码率为 $0.5$（不计保护间隔）。求所需子载波数与系统总带宽。
::::

:::: solution
由 $\Delta f = 1\,\mathrm{kHz}$ 知 OFDM 符号速率为 $R_{\mathrm{OFDM}} = 1000\,\mathrm{symbol/s}$，因此每个 OFDM 符号需承载的信息比特数为

$$
\frac{100000\,\mathrm{bit/s}}{1000\,\mathrm{symbol/s}} = 100\,\mathrm{bit/symbol}.
$$

每个子载波每符号承载的有效比特数为 $(\log_2 16) \times 0.5 = 4 \times 0.5 = 2\,\mathrm{bit}$，故所需子载波数与总带宽分别为

$$
N = \frac{100}{2} = 50,
\qquad
B = N \Delta f = 50 \times 1\,\mathrm{kHz} = 50\,\mathrm{kHz}.
$$
::::

:::: stem L15-E6
HyperLAN2 无线局域网标准共设 $N_t = 64$ 个子载波，其中 $N_d = 48$ 个为数据子载波、$N_p = 4$ 个为导频子载波、$N_g = 12$ 个为保护子载波，信道总带宽 $W = 20\,\mathrm{MHz}$。求：

1. 子载波间隔 $\Delta f$ 与有用符号时长 $T$；
2. 若插入 $0.8\,\mu\mathrm{s}$ 保护间隔，采用码率 $0.5$ 的信道编码与 QPSK（及对照 BPSK）调制，求系统有效数据率。
::::

:::: solution
1. 子载波间隔与有用符号时长分别为

$$
\Delta f = \frac{W}{N_t} = \frac{20\,\mathrm{MHz}}{64} = 312.5\,\mathrm{kHz},
\qquad
T = \frac{1}{\Delta f} = \frac{1}{312.5\,\mathrm{kHz}} = 3.2\,\mu\mathrm{s}.
$$

2. 加入 $0.8\,\mu\mathrm{s}$ 保护间隔后，总 OFDM 符号周期与符号速率为

$$
T_{\mathrm{total}} = 3.2 + 0.8 = 4\,\mu\mathrm{s},
\qquad
R_{\mathrm{OFDM}} = \frac{1}{4\,\mu\mathrm{s}} = 0.25\,\mathrm{Msymbol/s}.
$$

仅 $N_d = 48$ 个数据子载波承载业务比特。采用 QPSK（$2\,\mathrm{bit/subcarrier}$）时每符号含 $48 \times 2 = 96$ 编码比特，未编码速率为 $96 \times 0.25 = 24\,\mathrm{Mbit/s}$，计入码率 $0.5$ 后有效数据率为

$$
R_{b,\mathrm{QPSK}} = 24 \times 0.5 = 12\,\mathrm{Mbit/s}.
$$

作为对照，采用 BPSK（每符号 $48$ 编码比特）时未编码速率为 $12\,\mathrm{Mbit/s}$，半码率编码后有效数据率为 $6\,\mathrm{Mbit/s}$。
::::

## 15-6 优缺点与典型应用 Advantages, Drawbacks and Applications

### 15-6-1 系统优势、主要缺陷与应用场景 Pros, Cons and Applications

OFDM 成为现代宽带数字通信物理层主流体制，核心优势包括：

- **抗多径能力强**：并行子载波拉长符号周期，循环前缀彻底消除残余 ISI 与 ICI；
- **频谱效率高**：子载波频谱正交重叠，省去传统 FDMA 的载波间保护带；
- **数字实现高效**：调制与解调由一对成熟的 IFFT/FFT 硬件完成，无需多组模拟振荡器与带通滤波器；
- **频域均衡极简**：多径信道在频域退化为各子载波上的独立标量乘法，仅需单抽头复数除法；
- **调制配置灵活**：可根据不同子载波的信道质量自适应分配不同的调制阶数与功率。

与此同时，OFDM 存在三项固有工程缺陷：

- **高峰均功率比 Peak-to-Average Power Ratio, PAPR**：大量独立子载波在时域偶然同相叠加会产生远高于平均功率的瞬时峰值，迫使发射端采用动态范围极大的高线性度功放，降低了功放能效；
- **对频率误差高度敏感**：子载波间隔较窄，收发本振频偏以及高速移动引起的多普勒频移会破坏子载波间的正交性，诱发严重的子载波间干扰（ICI），因此对本振精度与频率同步要求苛刻；
- **带外辐射较高 Out-of-Band Emission, OOBE**：时域矩形脉冲窗对应的 $\mathrm{sinc}$ 频谱旁瓣衰减较慢，需额外施加时域加窗或射频滤波以抑制邻频泄漏。

凭借上述特性，OFDM 广泛应用于数字视频广播（DVB，例如采用 $2048$ 点 IFFT 与 $1705$ 个有效子载波的地面数字电视）、无线局域网（IEEE 802.11a/g/n 与 HyperLAN2）、高速数字用户环路（ADSL）、WiMAX（IEEE 802.16d/e）以及 4G LTE 和 5G NR 移动通信系统。

## 15-7 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 正交子载波间隔 | $\Delta f = f_0 = \dfrac{1}{T}$ | 每子载波在有用符号周期 $T$ 内含整数个周期 |
| IFFT / FFT 数字实现 | $u(k) = \sum_{n=0}^{N-1} d_n e^{j 2\pi n k / N}$ | 替代 $N$ 组并行模拟调制器与带通滤波器 |
| 循环前缀（CP）作用 | 复制末尾 $\ge L_h - 1$ 样点至头部 | 消除 ISI/ICI，将线性卷积转为循环卷积 |
| 频域单抽头均衡 | $Y_k = H_k X_k \implies \hat{X}_k = Y_k / H_k$ | 省去复杂时域多抽头均衡器 |
| 基本参数约束 | $\Delta f = 1/T$，$B = N\Delta f$，$T_s = 1/B$ | 有效数据率 $R_b = \dfrac{N_d (\log_2 M) R_c}{T + T_{\mathrm{CP}}}$ |
| 三大主要缺陷 | 高 PAPR、对频偏与多普勒敏感、带外辐射高 | 需高线性功放、精确频偏同步与加窗滤波 |
