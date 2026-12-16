---
title: '4 I Diversity and MIMO Techniques'
description: '4-1 分集技术原理与分类 Principles and Types of Diversity / 4-1-1 分集抗衰落基本原理 Fundamental Principle of Diversity / 小尺度多径衰落会导致单一无线链路频繁跌入深衰落谷底，使误码率显著恶化。分集…'
section: 'year4'
category: '移动通信 MC'
order: 7
courseId: 'mc'
updatedAt: '2026-12-14T17:05:00+08:00'
math: true
cover: './attachments/lecture-4-i/diversity-principle.png'
coverAlt: '4 I Diversity and MIMO Techniques'
---
## 章节目录

- [4-1 分集技术原理与分类 Principles and Types of Diversity](#4-1-分集技术原理与分类-principles-and-types-of-diversity)
  - [4-1-1 分集抗衰落基本原理 Fundamental Principle of Diversity](#4-1-1-分集抗衰落基本原理-fundamental-principle-of-diversity)
  - [4-1-2 微分集类型与独立条件 Micro-Diversity Types and Independence Conditions](#4-1-2-微分集类型与独立条件-micro-diversity-types-and-independence-conditions)
- [4-2 线性分集合并技术 Linear Diversity Combining Techniques](#4-2-线性分集合并技术-linear-diversity-combining-techniques)
  - [4-2-1 选择合并 Selection Combining (SC)](#4-2-1-选择合并-selection-combining-sc)
  - [4-2-2 等增益合并 Equal Gain Combining (EGC)](#4-2-2-等增益合并-equal-gain-combining-egc)
  - [4-2-3 最大比合并 Maximal Ratio Combining (MRC)](#4-2-3-最大比合并-maximal-ratio-combining-mrc)
- [4-3 MIMO 系统模型与空时分组码 MIMO Channel Model and STBC](#4-3-mimo-系统模型与空时分组码-mimo-channel-model-and-stbc)
  - [4-3-1 MIMO 信道模型与两类核心增益 MIMO Channel Model and Diversity-Multiplexing Gains](#4-3-1-mimo-信道模型与两类核心增益-mimo-channel-model-and-diversity-multiplexing-gains)
  - [4-3-2 Alamouti 空时分组码编码与线性解耦译码 Alamouti 2×1 STBC](#4-3-2-alamouti-空时分组码编码与线性解耦译码-alamouti-21-stbc)
- [4-4 空间复用、预编码与波束成形 Spatial Multiplexing, Precoding and Beamforming](#4-4-空间复用预编码与波束成形-spatial-multiplexing-precoding-and-beamforming)
  - [4-4-1 MIMO 容量与 V-BLAST 空间复用检测 MIMO Capacity and V-BLAST Detection](#4-4-1-mimo-容量与-v-blast-空间复用检测-mimo-capacity-and-v-blast-detection)
  - [4-4-2 线性预编码与 SVD 分解 Precoding and SVD Diagonalization](#4-4-2-线性预编码与-svd-分解-precoding-and-svd-diagonalization)
  - [4-4-3 波束成形与混合波束成形 Beamforming and Hybrid Beamforming](#4-4-3-波束成形与混合波束成形-beamforming-and-hybrid-beamforming)
- [4-5 本讲小结 Summary](#4-5-本讲小结-summary)

## 4-1 分集技术原理与分类 Principles and Types of Diversity

### 4-1-1 分集抗衰落基本原理 Fundamental Principle of Diversity

小尺度多径衰落会导致单一无线链路频繁跌入深衰落谷底，使误码率显著恶化。**分集 Diversity** 通过多条相互独立（或低相关）的衰落信道同时传输同一信息的多个副本，从而大幅降低所有支路同时陷入深衰落的概率。

设单条衰落链路增益低于门限 $\mathrm{Th}$ 的深衰落概率为 $P = \Pr(h < \mathrm{Th}) < 1$。若接收端获得 $M$ 条统计独立的分集支路，则全部 $M$ 条支路同时发生深衰落的概率指数级降至

$$
P_{\mathrm{all}} = P^M \ll P.
$$

![alt text](<./attachments/lecture-4-i/diversity-principle.png>)

分集接收包含两个核心问题：**分集获取**（如何在频域、时域或空域构造统计独立的信号副本）与**分集合并**（如何在接收端对多路副本加权合并以获得最优检测性能）。

---

### 4-1-2 微分集类型与独立条件 Micro-Diversity Types and Independence Conditions

为保证各分集支路经历近似独立的衰落，不同域上的分集须分别满足大于对应信道相干尺度的间隔条件：

![alt text](<./attachments/lecture-4-i/diversity-types.png>)

- **空间分集 Spatial (Antenna) Diversity**：在发射端或接收端部署多根天线（天线间距 $d$ 须大于信道相干距离 $D_c$；经验取值城区 $d \ge 0.5\lambda$，郊区 $d \ge 0.8\lambda$）。按部署位置分为**发射分集**（如 STBC、SFBC）与**接收分集**；
- **频率分集 Frequency Diversity**：在间隔大于信道相干带宽 $B_c$ 的多个不相关载频上传输同一信息，以避开窄带深衰落（典型应用：直接序列扩频 DSSS、跳频 FH、CDMA）；
- **时间分集 Temporal Diversity**：以大于信道相干时间 $T_c \approx \dfrac{1}{2 f_m}$ 的时间间隔重发或经信道编码加交织（Coding + Interleaving）分散突发深衰落；
- **角度分集与极化分集 Angular and Polarization Diversity**：利用不同到达角或正交极化方向获得低相关支路。

## 4-2 线性分集合并技术 Linear Diversity Combining Techniques

考虑单发多收（SIMO，$1 \times M$）接收分集系统，第 $k$ 条支路（$k = 1, \dots, M$）经历独立衰落 $h_k(t) = r_k e^{j\theta_k}$ 与独立高斯白噪声 $n_k(t)$：

$$
x_k(t) = h_k(t) s(t) + n_k(t) = r_k e^{j\theta_k} s(t) + n_k(t),
\qquad
\gamma_k = \frac{E\left[ \lvert h_k(t) s(t) \rvert^2 \right]}{E\left[ \lvert n_k(t) \rvert^2 \right]}.
$$

接收端对 $M$ 条支路进行同相校准（Co-phasing）与线性加权求和，输出合并信号：

$$
x_\Sigma(t) = \sum_{k=1}^{M} a_k(t)\, x_k(t).
$$

![alt text](<./attachments/lecture-4-i/spatial-combining-diagram.png>)

根据支路权重 $a_k(t)$ 的选取准则，线性合并分为选择合并（SC）、等增益合并（EGC）与最大比合并（MRC）三种体制。

### 4-2-1 选择合并 Selection Combining (SC)

**选择合并 Selection Combining, SC** 实时监测各支路瞬时信噪比 $\gamma_k$，仅选通瞬时信噪比最大的一路送入检测器，其余支路权重置零：

$$
\gamma_{\max} = \max{(\gamma_1, \gamma_2, \dots, \gamma_M)},
\qquad
a_k = \begin{cases}
1, & k = \arg\max_i \lvert h_i \rvert, \\
0, & \text{其他}.
\end{cases}
$$

SC 结构最简单、硬件成本最低，仅需单套射频解调链路切换，无需同相校准。当各支路服从独立同分布瑞利衰落且平均信噪比均为 $\bar{\gamma}$ 时，合并后的平均输出信噪比与**合并增益 Combining Gain** 为

$$
\bar{\gamma}_\Sigma = \bar{\gamma} \sum_{k=1}^{M} \frac{1}{k},
\qquad
G_{\mathrm{SC}} = \frac{\bar{\gamma}_\Sigma}{\bar{\gamma}} = \sum_{k=1}^{M} \frac{1}{k}.
$$

---

### 4-2-2 等增益合并 Equal Gain Combining (EGC)

**等增益合并 Equal Gain Combining, EGC** 对每条支路仅做相位共轭校准（$a_k = e^{-j\theta_k} = h_k^* / \lvert h_k \rvert$），幅度权重全部取 $1$ 后相干叠加：

$$
x_\Sigma = \sum_{k=1}^{M} r_k s + \sum_{k=1}^{M} e^{-j\theta_k} n_k.
$$

各支路噪声独立且平均功率均为 $N$，则等效信号功率为 $s^2 \left(\sum_{k=1}^M r_k\right)^2$，等效总噪声功率为 $MN$，合并输出瞬时信噪比为

$$
\gamma_\Sigma = \frac{s^2 \left( \sum_{k=1}^{M} r_k \right)^2}{M N}.
$$

在独立同分布瑞利衰落下（各支路平均信噪比均为 $\bar{\gamma}$），EGC 的平均输出信噪比与合并增益为

$$
\bar{\gamma}_\Sigma = \bar{\gamma}\left[ 1 + (M - 1)\frac{\pi}{4} \right],
\qquad
G_{\mathrm{EGC}} = 1 + (M - 1)\frac{\pi}{4}.
$$

EGC 无需估计各支路信道幅度，仅需相位同步，性能远优于 SC 且非常接近最优的 MRC。

---

### 4-2-3 最大比合并 Maximal Ratio Combining (MRC)

**最大比合并 Maximal Ratio Combining, MRC** 同时校正各支路相位并按信噪比（信道幅度）进行最优幅度加权，设 $a_k = a_k' e^{-j\theta_k}$（$a_k' \ge 0$），则合并输出为

$$
x_\Sigma = s \sum_{k=1}^{M} a_k' r_k + \sum_{k=1}^{M} a_k' e^{-j\theta_k} n_k.
$$

对应的输出信号功率与噪声功率分别为 $P_s = s^2 \left(\sum_{k=1}^M a_k' r_k\right)^2$ 与 $P_n = N \sum_{k=1}^M (a_k')^2$，瞬时输出信噪比为

$$
\gamma_\Sigma = \frac{s^2 \left( \sum_{k=1}^{M} a_k' r_k \right)^2}{N \sum_{k=1}^{M} (a_k')^2}.
$$

由**柯西–施瓦茨不等式 Cauchy–Schwarz Inequality**：

$$
\left( \sum_{k=1}^{M} a_k' r_k \right)^2 \le \left( \sum_{k=1}^{M} (a_k')^2 \right)\left( \sum_{k=1}^{M} r_k^2 \right),
$$

当且仅当幅度权重与支路幅度成正比 $a_k' = c r_k$（即复权重 $a_k = c r_k e^{-j\theta_k} = c h_k^*$）时取等号，输出信噪比达到所有线性合并器的理论上界：

$$
\boxed{
\gamma_{\Sigma,\mathrm{MRC}} = \sum_{k=1}^{M} \frac{s^2 r_k^2}{N} = \sum_{k=1}^{M} \gamma_k,
\qquad
\bar{\gamma}_{\Sigma,\mathrm{MRC}} = M\bar{\gamma},
\qquad
G_{\mathrm{MRC}} = M.
}
$$

若采用发射功率归一化表示，MRC 权重写为

$$
a_k(t) = \frac{h_k^*}{\lvert h_1 \rvert^2 + \dots + \lvert h_M \rvert^2},
\qquad
x_\Sigma = \frac{h_1^* x_1 + \dots + h_M^* x_M}{\lvert h_1 \rvert^2 + \dots + \lvert h_M \rvert^2}.
$$

三种线性合并方式对比如下（$M$ 条独立同分布瑞利支路）：

| 合并方式 | 权重 $a_k$ | 平均 SNR 合并增益 $G$ | 所需信道状态信息（CSI） | 性能与复杂度 |
| --- | :---: | :---: | --- | --- |
| **SC** | 最强支路取 $1$，其余 $0$ | $\sum_{k=1}^M \dfrac{1}{k}$ | 仅需各支路瞬时 SNR 大小 | 最简、性能最低 |
| **EGC** | $e^{-j\theta_k}$ | $1 + (M-1)\dfrac{\pi}{4}$ | 仅需各支路相位 $\theta_k$ | 折中、接近 MRC |
| **MRC** | $c h_k^* = c r_k e^{-j\theta_k}$ | $M$ | 需完整复信道幅度与相位 | 最优线性合并、复杂度最高 |

## 4-3 MIMO 系统模型与空时分组码 MIMO Channel Model and STBC

### 4-3-1 MIMO 信道模型与两类核心增益 MIMO Channel Model and Diversity-Multiplexing Gains

**多输入多输出 Multiple-Input Multiple-Output, MIMO** 在收发两端同时配置 $n_T$ 根发射天线与 $n_R$ 根接收天线。当天线间距足够大时，各收发天线对间经历独立的平坦衰落，系统输入输出矩阵模型为

$$
\mathbf{y} = \mathbf{H}\mathbf{x} + \mathbf{n}
\;\Longleftrightarrow\;
\begin{bmatrix} y_1 \\ y_2 \\ \vdots \\ y_{n_R} \end{bmatrix}
=
\begin{bmatrix}
h_{11} & h_{12} & \cdots & h_{1 n_T} \\
h_{21} & h_{22} & \cdots & h_{2 n_T} \\
\vdots & \vdots & \ddots & \vdots \\
h_{n_R 1} & h_{n_R 2} & \cdots & h_{n_R n_T}
\end{bmatrix}
\begin{bmatrix} x_1 \\ x_2 \\ \vdots \\ x_{n_T} \end{bmatrix}
+
\begin{bmatrix} n_1 \\ n_2 \\ \vdots \\ n_{n_R} \end{bmatrix},
$$

其中 $h_{ij}$ 为第 $j$ 根发射天线到第 $i$ 根接收天线间的复高斯随机衰落系数。MIMO 技术按目标分为三类：**空间分集**（STBC/STTC，降低误码率）、**空间复用**（V-BLAST，成倍提高频谱效率）以及**预编码与波束成形**（重塑等效空间信道）。

MIMO 提供的两类基本增益存在根本权衡（Diversity–Multiplexing Trade-off）：
- **分集增益 Diversity Gain $d$**：在高信噪比区，误码率以 $P_e \approx c(\gamma_c \cdot \mathrm{SNR})^{-d}$ 的斜率衰减（SISO 为 $1/\mathrm{SNR}$）；最大分集增益 $d_{\max} = n_T n_R$ 等于收发间独立链路总数，面向高可靠性；
- **空间复用增益 Spatial Multiplexing Gain $r$**：利用丰富散射构造 $r = \min{(n_T, n_R)}$ 条并行空间子信道同时传送独立数据流，成倍提升传输速率。

---

### 4-3-2 Alamouti 空时分组码编码与线性解耦译码 Alamouti 2×1 STBC

**Alamouti 空时分组码 Space-Time Block Code, STBC** 是最经典的 $2 \times 1$ 发射分集方案，无需发射端信道状态信息（CSIT）即可获得满速率（$R = 1$）与满发射分集阶数（$d = 2$）。

![alt text](<./attachments/lecture-4-i/alamouti-2x1-scheme.png>)

在两个连续符号周期 $[t, t+T]$ 内，两根发射天线发送正交编码矩阵：

$$
\mathbf{X} = \begin{bmatrix} x_1 & -x_2^* \\ x_2 & x_1^* \end{bmatrix},
\qquad
\mathbf{X}\mathbf{X}^H = \left( \lvert x_1 \rvert^2 + \lvert x_2 \rvert^2 \right)\mathbf{I}_2,
$$

其中行对应空域（Tx1、Tx2），列对应时域（$t$ 时刻与 $t+T$ 时刻）。假设信道在两个相邻符号周期内保持慢平坦衰落恒定（$h_1, h_2$ 不变），单接收天线在两时刻的接收信号为

$$
\begin{cases}
r_1 = h_1 x_1 + h_2 x_2 + n_1, & (\text{时刻 } t), \\
r_2 = -h_1 x_2^* + h_2 x_1^* + n_2, & (\text{时刻 } t+T).
\end{cases}
$$

对 $r_2$ 取复共轭，整理成等效线性矩阵形式 $\mathbf{r}' = \mathbf{H}'\mathbf{x} + \mathbf{n}'$：

$$
\begin{bmatrix} r_1 \\ r_2^* \end{bmatrix}
=
\begin{bmatrix} h_1 & h_2 \\ h_2^* & -h_1^* \end{bmatrix}
\begin{bmatrix} x_1 \\ x_2 \end{bmatrix}
+
\begin{bmatrix} n_1 \\ n_2^* \end{bmatrix}.
$$

等效信道矩阵 $\mathbf{H}'$ 的两列严格正交，即 $(\mathbf{H}')^H \mathbf{H}' = (\lvert h_1 \rvert^2 + \lvert h_2 \rvert^2)\mathbf{I}_2$。因此接收端只需左乘 $(\mathbf{H}')^H$ 执行线性合并，即可将 $x_1$ 与 $x_2$ 完全解耦：

$$
\boxed{
\begin{cases}
x_1' = h_1^* r_1 + h_2 r_2^* = \left( \lvert h_1 \rvert^2 + \lvert h_2 \rvert^2 \right) x_1 + h_1^* n_1 + h_2 n_2^*, \\[4pt]
x_2' = h_2^* r_1 - h_1 r_2^* = \left( \lvert h_1 \rvert^2 + \lvert h_2 \rvert^2 \right) x_2 + h_2^* n_1 - h_1 n_2^*.
\end{cases}
}
$$

两路符号不再互相干扰，最大似然（ML）联合译码直接退化为分别对 $x_1'$ 与 $x_2'$ 的独立标量最小欧氏距离判决：$\hat{x}_i = \arg\min_{x \in \mathcal{S}} d^2(x_i', x)$，同时在每路符号上获得二阶分集增益 $\lvert h_1 \rvert^2 + \lvert h_2 \rvert^2$（与 $1 \times 2$ MRC 具有相同分集阶数，仅因总发射功率均分至两根天线而存在 $3\,\mathrm{dB}$ 阵列功率差）。

## 4-4 空间复用、预编码与波束成形 Spatial Multiplexing, Precoding and Beamforming

### 4-4-1 MIMO 容量与 V-BLAST 空间复用检测 MIMO Capacity and V-BLAST Detection

在发射端未知 CSI、等功率分配（每根天线功率 $P/n_T$）的理想丰富散射环境中，$n_T \times n_R$ MIMO 信道容量为

$$
\boxed{
C_{\mathrm{MIMO}} = B \sum_{i=1}^{r} \log_2{\left( 1 + \frac{\lambda_i P}{n_T \sigma^2} \right)},
\qquad
r = \min{(n_T, n_R)},
}
$$

其中 $\lambda_i$ 为 $\mathbf{H}\mathbf{H}^H$ 的非零特征值（第 $i$ 条等效空间子信道增益）。如图所示，$4 \times 4$ MIMO 的频谱效率随 SNR 增长斜率约为 SISO 的 4 倍：

![alt text](<./attachments/lecture-4-i/mimo-capacity-curves.png>)

**垂直贝尔实验室分层空时架构 Vertical-BLAST, V-BLAST** 是典型的空间复用系统：发射端将高速比特流串并拆分为 $n_T$ 路独立子流，分别经信道编码与调制后从 $n_T$ 根天线并行发射；多用户扩展即为空分多址（MU-MIMO / SDMA）。

![alt text](<./attachments/lecture-4-i/vblast-architecture.png>)

接收端基于 $\mathbf{y} = \mathbf{H}\mathbf{x} + \mathbf{n}$ 从混合信号中分离 $n_T$ 路并发数据流，四类经典检测算法如下：

1. **迫零检测 Zero Forcing, ZF**：利用信道伪逆完全消除流间干扰（要求 $n_R \ge n_T$）：

$$
\mathbf{W}_{\mathrm{ZF}} = \left( \mathbf{H}^H \mathbf{H} \right)^{-1} \mathbf{H}^H,
\qquad
\hat{\mathbf{x}}_{\mathrm{ZF}} = \mathbf{W}_{\mathrm{ZF}}\mathbf{y} = \mathbf{x} + \left( \mathbf{H}^H \mathbf{H} \right)^{-1}\mathbf{H}^H \mathbf{n}.
$$

ZF 计算简单，但在信道矩阵病态（奇异值很小）时会严重放大噪声。

2. **最小均方误差检测 MMSE**：最小化均方误差 $E\left[ \lVert \mathbf{W}\mathbf{y} - \mathbf{x} \rVert^2 \right]$，在抑制流间干扰与控制噪声放大间取得折中：

$$
\mathbf{W}_{\mathrm{MMSE}} = \left( \mathbf{H}^H \mathbf{H} + \sigma_n^2 \mathbf{I} \right)^{-1} \mathbf{H}^H.
$$

3. **串行干扰消除检测 SIC / OSIC**：逐层检测并从接收矢量 $\mathbf{y}$ 中减去已判决层的信号贡献，更新剩余信道矩阵 $\mathbf{H}_{-k}$ 后检测下一层。**排序串行干扰消除（Ordered SIC, OSIC）** 优先检测信噪比最高的层，显著降低错误传播风险。

4. **最大似然检测 Maximum Likelihood, ML**：遍历全部 $M^{n_T}$ 种候选发送符号矢量集合 $\Omega$ 寻找最小欧氏距离解：

$$
\hat{\mathbf{x}}_{\mathrm{ML}} = \arg\min_{\mathbf{x} \in \Omega} \left\lVert \mathbf{y} - \mathbf{H}\mathbf{x} \right\rVert^2.
$$

ML 检测性能最优，但计算复杂度随发射天线数 $n_T$ 与调制阶数 $M$ 呈指数增长（$\mathcal{O}(M^{n_T})$）。下图给出 SIC 级联流程及 $2 \times 2$ V-BLAST（4-QAM）下五种检测器的误符号率对比（性能由劣到优依次为 $\mathrm{ZF} < \mathrm{MMSE} < \mathrm{SIC} < \mathrm{OSIC} < \mathrm{ML}$）：

![alt text](<./attachments/lecture-4-i/vblast-sic-ber.png>)

---

### 4-4-2 线性预编码与 SVD 分解 Precoding and SVD Diagonalization

当发射端获知信道状态信息（CSIT）时，可在发射端对符号矢量 $\mathbf{x}$ 乘以**预编码矩阵 Precoding Matrix** $\mathbf{W}$ 得到发射信号 $\mathbf{s} = \mathbf{W}\mathbf{x}$，接收信号写为 $\mathbf{y} = \mathbf{H}\mathbf{W}\mathbf{x} + \mathbf{n} = \mathbf{H}'\mathbf{x} + \mathbf{n}$，从而将空间耦合信道预先解耦。

- **ZF 预编码**：取 $\mathbf{W} = \mathbf{H}^H(\mathbf{H}\mathbf{H}^H)^{-1}$，使等效信道满足 $\mathbf{H}' = \mathbf{H}\mathbf{W} = \mathbf{I}$；
- **MMSE 预编码**：最小化 $E\left( \lVert \mathbf{H}\mathbf{W}\mathbf{x} + \mathbf{n} - \mathbf{x} \rVert^2 \right)$，取 $\mathbf{W} = b\,\mathbf{H}^H(\mathbf{H}\mathbf{H}^H + \sigma^2 \mathbf{I})^{-1}$（$b$ 为功率归一化系数）；
- **SVD 预编码与解耦**：对信道矩阵作奇异值分解 $\mathbf{H} = \mathbf{U}\mathbf{\Sigma}\mathbf{V}^H$（$\mathbf{U}, \mathbf{V}$ 为酉矩阵，$\mathbf{\Sigma}$ 为非负实奇异值对角阵）。发射端取预编码 $\mathbf{W} = \mathbf{V}$，接收端左乘合并矩阵 $\mathbf{U}^H$：

$$
\mathbf{y}' = \mathbf{U}^H \mathbf{y} = \mathbf{U}^H \left( \mathbf{U}\mathbf{\Sigma}\mathbf{V}^H \mathbf{V}\mathbf{x} + \mathbf{n} \right) = \mathbf{\Sigma}\mathbf{x} + \mathbf{n}',
$$

由于酉变换不改变白噪声统计特性，MIMO 信道被精确对角化为 $r$ 条互不干扰的独立并行标量高斯子信道，结合注水功率分配即可逼近 MIMO 信道容量。

---

### 4-4-3 波束成形与混合波束成形 Beamforming and Hybrid Beamforming

**波束成形 Beamforming** 通过对阵列各天线阵元施加复加权（相位与幅度调节），将辐射能量定向汇聚到目标用户方向并在干扰用户方向形成零陷（Null）。对于多用户下行系统中的第 $k$ 个用户，接收信号为

$$
\mathbf{y}_k = \mathbf{H}_k \mathbf{w}_k s_k + \sum_{j \neq k} \mathbf{H}_k \mathbf{w}_j s_j + \mathbf{n}_k,
$$

其中第一项为期望用户信号，第二项为用户间干扰。

![alt text](<./attachments/lecture-4-i/beamforming-patterns.png>)

如上图半波偶极子天线与多阵元相控阵方向图对比所示，相比全向天线，波束成形具有五项核心优势：
1. **高阵列增益**：$N$ 阵元可带来高达 $N^2$（辐射功率密度）的方向性增益，扩大覆盖范围；
2. **抑制干扰**：在干扰方向形成零陷，提升接收 SNR 与系统容量；
3. **定向发射节能**：减少向非目标方向散失的射频功率；
4. **支持空分多址（SDMA）**：同一时频资源内用不同波束服务多个空间分离用户；
5. **抑制时延扩展**：窄波束滤除大角度大时延多径分量，减轻频率选择性衰落。

在 5G 毫米波大规模天线阵列（Massive MIMO）中，全数字波束成形需为每根天线配置一套昂贵且高功耗的射频链路（RF Chain），工程成本过高；而纯模拟波束成形仅靠移相器控制，难以支持多流空间复用。为此采用**混合波束成形 Hybrid Beamforming**：先用低维数字基带预编码 $\mathbf{F}_{\mathrm{BB}}$ 处理 $N_S$ 路数据流并连接 $N_{\mathrm{RF}}$ 条射频链路（$N_S \le N_{\mathrm{RF}} \ll N_{\mathrm{BS}}$），再经射频模拟移相网络 $\mathbf{F}_{\mathrm{RF}}$ 驱动全部 $N_{\mathrm{BS}}$ 根天线。

![alt text](<./attachments/lecture-4-i/hybrid-beamforming.png>)

在实际宽带无线系统（如 4G LTE / 5G NR）中，MIMO 与 OFDM 紧密结合构成 **MIMO-OFDM** 架构：各发射天线通过正交时频导频图案实现独立信道估计，在每个子载波上并行完成 MIMO 预编码或检测。

## 4-5 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 分集独立条件 | 空域 $d > D_c$（$0.5\lambda\text{--}0.8\lambda$）；频域 $\Delta f > B_c$；时域 $\Delta t > T_c$ | $M$ 条独立支路深衰落概率降至 $P^M$ |
| 线性合并增益 | SC：$\sum_{k=1}^M \dfrac{1}{k}$；EGC：$1 + (M-1)\dfrac{\pi}{4}$；MRC：$M$ | MRC 权重 $a_k \propto h_k^*$ 为最优线性合并 |
| Alamouti $2\times 1$ STBC | $\mathbf{X} = \begin{bmatrix} x_1 & -x_2^* \\ x_2 & x_1^* \end{bmatrix}$，$x_1' = (\lvert h_1 \rvert^2 + \lvert h_2 \rvert^2)x_1 + \tilde{n}_1$ | 满速率、二阶发射分集、线性解耦 ML 译码 |
| MIMO 信道容量 | $C = B\sum_{i=1}^{\min(n_T,n_R)} \log_2{\left(1 + \dfrac{\lambda_i P}{n_T\sigma^2}\right)}$ | 分集增益 $d_{\max} = n_T n_R$ 与复用增益 $r = \min(n_T, n_R)$ 权衡 |
| V-BLAST 检测性能排序 | $\mathrm{ZF} < \mathrm{MMSE} < \mathrm{SIC} < \mathrm{OSIC} < \mathrm{ML}$ | ZF 放大噪声；ML 复杂度 $\mathcal{O}(M^{n_T})$ |
| 预编码与混合波束成形 | SVD：$\mathbf{y}' = \mathbf{\Sigma}\mathbf{x} + \mathbf{n}'$；混合架构 $\mathbf{F}_{\mathrm{RF}}\mathbf{F}_{\mathrm{BB}}$ | 兼顾多流复用能力与毫米波 RF 链路硬件成本 |
