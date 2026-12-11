---
lastUpdated: 2026-12-10T18:52:21+08:00
---

# 12 BER Performance

<LyricCover
  image="Lecture 12.attachments/city-blue-cover.jpg"
  title="City Blue"
  artist="Mili"
  lang="en"
  qq-url="https://y.qq.com/n/ryqq/songDetail/003xtKla3EH6rg"
  netease-url="https://music.163.com/song?id=3457169400"
>
  <LyricLine
    original="Again and again in my head"
    translation="脑海中周而复始"
  />
  <LyricLine
    original="Wondering wondering what happens in the end"
    translation="始终好奇 结局究竟会如何"
  />
</LyricCover>

## 章节目录

- [12-1 比特信噪比与归一化度量 Energy per Bit to Noise Density Ratio](#_12-1-比特信噪比与归一化度量-energy-per-bit-to-noise-density-ratio)
  - [12-1-1 Eb/N0 的引入与换算关系 Motivation and Conversion of Eb/N0](#_12-1-1-eb-n0-的引入与换算关系-motivation-and-conversion-of-eb-n0)
- [12-2 M-PSK 的误码性能 Error Performance of M-PSK](#_12-2-m-psk-的误码性能-error-performance-of-m-psk)
  - [12-2-1 M-PSK 波形表示与 BPSK 误比特率 M-PSK Waveform and BPSK BER](#_12-2-1-m-psk-波形表示与-bpsk-误比特率-m-psk-waveform-and-bpsk-ber)
  - [12-2-2 QPSK 与高阶 M-PSK 的 BER 与 SER BER and SER of QPSK and M-PSK](#_12-2-2-qpsk-与高阶-m-psk-的-ber-与-ser-ber-and-ser-of-qpsk-and-m-psk)
- [12-3 单极性与双极性基带信号误码性能 Unipolar and Bipolar Baseband BER](#_12-3-单极性与双极性基带信号误码性能-unipolar-and-bipolar-baseband-ber)
  - [12-3-1 误比特率公式与 3 dB 性能差异 BER Formulas and 3 dB Performance Gap](#_12-3-1-误比特率公式与-3-db-性能差异-ber-formulas-and-3-db-performance-gap)
- [12-4 M-FSK 与效率对比 M-FSK and Efficiency Comparison](#_12-4-m-fsk-与效率对比-m-fsk-and-efficiency-comparison)
  - [12-4-1 相干 BFSK 与高阶 M-FSK Coherent BFSK and Higher-Order M-FSK](#_12-4-1-相干-bfsk-与高阶-m-fsk-coherent-bfsk-and-higher-order-m-fsk)
  - [12-4-2 带宽效率与功率效率权衡 Bandwidth and Power Efficiency Trade-offs](#_12-4-2-带宽效率与功率效率权衡-bandwidth-and-power-efficiency-trade-offs)
- [12-5 吞吐量与自适应调制编码 Throughput and Adaptive Modulation](#_12-5-吞吐量与自适应调制编码-throughput-and-adaptive-modulation)
  - [12-5-1 有效吞吐量与 LTE AMC 机制 Effective Throughput and LTE AMC](#_12-5-1-有效吞吐量与-lte-amc-机制-effective-throughput-and-lte-amc)
- [12-6 本章小结 Summary](#_12-6-本章小结-summary)

## 12-1 比特信噪比与归一化度量 Energy per Bit to Noise Density Ratio

### 12-1-1 Eb/N0 的引入与换算关系 Motivation and Conversion of Eb/N0

模拟通信系统通常采用信号总功率与噪声总功率之比（$\mathrm{SNR} = S/N$）评价链路质量。但在数字通信中，不同调制方案的数据速率 $R_b$ 与占用带宽 $W$ 各不相同，直接比较原始 SNR 无法公平反映每种方案传输单个比特所需的能量代价，因此引入归一化的比特信噪比。

:::: definition 比特信噪比 Energy per Bit to Noise Spectral Density Ratio
**比特信噪比 $E_b/N_0$** 定义为每比特信号能量 $E_b$ 与噪声单边功率谱密度 $N_0$ 之比，是跨调制阶数、跨速率与跨带宽系统的归一化信噪比指标。
::::

由功率与能量的基本关系，每比特能量等于信号平均功率除以比特率 $E_b = S/R_b$，噪声单边功率谱密度等于总噪声功率除以接收机带宽 $N_0 = N/W$。代入 $\mathrm{SNR} = S/N$ 可得

$$
\boxed{
\frac{E_b}{N_0} = \frac{S / R_b}{N / W} = \frac{S}{N} \cdot \frac{W}{R_b}.
}
$$

其中：

- $S$：接收信号平均功率，单位 $\mathrm{W}$；
- $N$：接收带宽内的总噪声功率，单位 $\mathrm{W}$；
- $W$：系统噪声带宽，单位 $\mathrm{Hz}$；
- $R_b$：信息比特率，单位 $\mathrm{bit/s}$。

类似地，每符号能量 $E_s$ 与每比特能量 $E_b$ 满足 $E_s = E_b \log_2 M$，因此**符号信噪比** $E_s/N_0$ 与 $E_b/N_0$ 的换算关系为

$$
\frac{E_s}{N_0} = (\log_2 M) \frac{E_b}{N_0},
\qquad
\left(\frac{E_s}{N_0}\right)_{\mathrm{dB}} = \left(\frac{E_b}{N_0}\right)_{\mathrm{dB}} + 10\log_{10}(\log_2 M).
$$

:::: stem L12-E1
某 8-PSK 系统的符号信噪比为 $10\,\mathrm{dB}$，符号速率 $R_s = 1\,\mathrm{symbol/s}$，带宽 $W = 1\,\mathrm{Hz}$。求比特信噪比 $E_b/N_0$。
::::

:::: solution
当 $R_s = 1\,\mathrm{symbol/s}$、$W = 1\,\mathrm{Hz}$ 时，符号信噪比数值上等于 $E_s/N_0 = 10\,\mathrm{dB}$。

8-PSK 每符号携带 $\log_2 8 = 3\,\mathrm{bit}$，故 $E_s = 3 E_b$：

$$
\frac{E_b}{N_0} = \frac{1}{3} \cdot \frac{E_s}{N_0}.
$$

转换至分贝域：

$$
\left(\frac{E_b}{N_0}\right)_{\mathrm{dB}} = 10 - 10\log_{10}(3) \approx 10 - 4.77 = 5.23\,\mathrm{dB}.
$$
::::

:::: stem L12-E2
已知某 8-PSK 系统的 $E_b/N_0 = 10\,\mathrm{dB}$，符号速率为 $1\,\mathrm{symbol/s}$，带宽为 $1\,\mathrm{Hz}$。求符号信噪比。
::::

:::: solution
由 $E_s = (\log_2 8) E_b = 3 E_b$，在分贝域中直接加上 $10\log_{10}(3)$：

$$
\left(\frac{E_s}{N_0}\right)_{\mathrm{dB}} = 10 + 10\log_{10}(3) \approx 10 + 4.77 = 14.77\,\mathrm{dB}.
$$
::::

## 12-2 M-PSK 的误码性能 Error Performance of M-PSK

### 12-2-1 M-PSK 波形表示与 BPSK 误比特率 M-PSK Waveform and BPSK BER

在带宽受限且功放非线性失真敏感的无线链路中，保持载波幅度恒定而仅用载波相位承载多比特信息，既能提高频谱利用率又有利于功放高效率工作，即**多进制相移键控 $M$-ary Phase Shift Keying, M-PSK**。

$M$-PSK 的载波相位在 $M$ 个等间隔相位 $\theta_i = \dfrac{2\pi(i - 1)}{M}$（$i = 1, 2, \dots, M$）中取值，恒包络已调波形为

$$
s_i(t) = \sqrt{\frac{2 E_s}{T_s}} \cos{\left( 2\pi f_c t + \frac{2\pi(i - 1)}{M} \right)},
\qquad
0 \le t \le T_s,
\qquad
i = 1, \dots, M,
$$

其中符号能量 $E_s = E_b \log_2 M$，符号周期 $T_s = T_b \log_2 M$。利用和角公式可展开为**正交分解形式 Quadrature Form**：

$$
s_i(t) = \sqrt{\frac{2 E_s}{T_s}} \cos{\left( \frac{2\pi(i - 1)}{M} \right)} \cos{(2\pi f_c t)}
- \sqrt{\frac{2 E_s}{T_s}} \sin{\left( \frac{2\pi(i - 1)}{M} \right)} \sin{(2\pi f_c t)}.
$$

当 $M = 2$ 时即为 **BPSK**，两个候选波形相位相差 $\pi$（$s_2(t) = -s_1(t)$），构成互为反相的信号对。其差值信号能量为 $E_d = \int_0^{T_b} [2 s_1(t)]^2 dt = 4 E_b$。回顾第 11 讲通用二进制误码率公式 $P_B = Q\left(\sqrt{\frac{E_d}{2N_0}}\right)$，代入 $E_d = 4 E_b$ 即得相干检测 BPSK 的误比特率：

$$
\boxed{
P_{B,\mathrm{BPSK}} = Q\left( \sqrt{\frac{2 E_b}{N_0}} \right).
}
$$

在所有二进制调制方式中，反相信号的欧氏距离最大，因此 BPSK 具有最优的功率效率。

---

### 12-2-2 QPSK 与高阶 M-PSK 的 BER 与 SER BER and SER of QPSK and M-PSK

当 $M = 4$ 时即为 **QPSK**。观察上述正交展开式可知，QPSK 可分解为两路完全正交的独立 BPSK 信道，其中偶比特流（同相支路 I）调制 $\cos{(2\pi f_c t)}$，奇比特流（正交支路 Q）调制 $\sin{(2\pi f_c t)}$。若保持合成载波幅度与 BPSK 相同，I 路和 Q 路各分得总符号功率的一半（即 $E_s / 2 = E_b$），且每路独立解调时互不干扰、噪声谱密度相同，因此每路比特仍具有与 BPSK 完全一致的 $E_b/N_0$，相干 QPSK（配合格雷映射）的误比特率与 BPSK 相同：

$$
\boxed{
P_{B,\mathrm{QPSK}} = Q\left( \sqrt{\frac{2 E_b}{N_0}} \right).
}
$$

需区分**误比特率（BER）**与**误符号率（Symbol Error Rate, SER, 记作 $P_e$）**：

- 对 BPSK，每符号仅含 $1$ 比特，因此严格有 $P_e = P_B$；
- 对 QPSK 及更高阶 M-PSK，每个符号承载 $\log_2 M$ 比特，只要符号内有至少 $1$ 个比特出错即构成一次符号错误，因此 $P_e > P_B$。

在二维信号空间（星座图）中，$M$-PSK 全部符号位于半径为 $\sqrt{E_s}$ 的圆周上，相邻两星座点之间的欧氏距离为 $d_{\min} = 2\sqrt{E_s}\sin{\left(\dfrac{\pi}{M}\right)}$。在 AWGN 信道下，相干检测 $M$-PSK 的平均误符号率满足联合上界（高信噪比下近似相等）：

$$
\boxed{
P_e \le 2 Q\left( \sqrt{\frac{2 E_s}{N_0}} \sin{\left( \frac{\pi}{M} \right)} \right)
= 2 Q\left( \sqrt{\frac{2 E_b \log_2 M}{N_0}} \sin{\left( \frac{\pi}{M} \right)} \right).
}
$$

例如对 QPSK（$M = 4$），$\log_2 4 = 2$、$\sin{(\pi/4)} = \sqrt{2}/2$，代入上式得 $P_e \approx 2 Q\left(\sqrt{2 E_b / N_0}\right)$，高信噪比下误符号率约为误比特率的两倍。

若系统采用差分编码与非相干检测（无需精确恢复载波相位），对于 $M \ge 4$，平均误符号率近似估计为

$$
P_e \approx 2 Q\left( \sqrt{\frac{4 E_s}{N_0}} \sin{\left( \frac{\pi}{2 M} \right)} \right).
$$

:::: stem L12-E3
某传输链路的发送比特序列为 `[1100 1010 1010 1001 0111]`，接收端检测出的比特序列为 `[1100 1100 1010 0001 0101]`。假设系统分别采用 BPSK、QPSK 与 16-PSK 调制，分别计算三种体制下的 BER 与 SER。
::::

:::: solution
序列总长度为 $20\,\mathrm{bit}$。逐位比对发送与检测序列（下划线标注出错位置）：

- 发送：`1100  1010  1010  1001  0111`；
- 检测：`1100  1100  1010  0001  0101`。

共发生 $4$ 处比特错误（第 $6$、$7$、$13$、$19$ 位），因此三种调制方式下的误比特率完全相同：

$$
\mathrm{BER} = \frac{4}{20} = 0.20.
$$

按各调制阶数的每符号比特数分组统计出错符号数：

1. **BPSK**（$1\,\mathrm{bit/symbol}$，共 $20$ 个符号）：出错符号数为 $4$，故

$$
\mathrm{SER}_{\mathrm{BPSK}} = \frac{4}{20} = 0.20;
$$

2. **QPSK**（$2\,\mathrm{bit/symbol}$，共 $10$ 个符号）：按两位切分后，出错的符号为第 $3$ 组（`10`$\to$`11`）、第 $4$ 组（`10`$\to$`00`）、第 $7$ 组（`10`$\to$`00`）与第 $10$ 组（`11`$\to$`01`），共 $4$ 个出错符号，故

$$
\mathrm{SER}_{\mathrm{QPSK}} = \frac{4}{10} = 0.40;
$$

3. **16-PSK**（$4\,\mathrm{bit/symbol}$，共 $5$ 个符号）：按四位切分后，第 $2$、$4$、$5$ 个符号均存在比特错误，共 $3$ 个出错符号，故

$$
\mathrm{SER}_{\mathrm{16\text{-}PSK}} = \frac{3}{5} = 0.60.
$$
::::

## 12-3 单极性与双极性基带信号误码性能 Unipolar and Bipolar Baseband BER

### 12-3-1 误比特率公式与 3 dB 性能差异 BER Formulas and 3 dB Performance Gap

第 8 讲介绍了单极性与双极性（极性）基带线路编码，本节借助第 11 讲的最优匹配滤波误码率公式 $P_B = Q\left(\sqrt{\frac{E_d}{2N_0}}\right)$ 定量比较二者的抗噪效率。

1. **单极性基带信号 Unipolar Baseband Signaling**：比特 `1` 对应 $s_1(t) = A$，比特 `0` 对应 $s_2(t) = 0$（$0 \le t \le T$）。两者内积为零，属基带正交信号。差值信号能量为 $E_d = \int_0^T (A - 0)^2 dt = A^2 T$；在等概条件下平均每比特能量为 $E_b = \frac{1}{2}(A^2 T + 0) = \frac{1}{2}A^2 T$，即 $E_d = 2 E_b$。代入通用公式得

$$
\boxed{
P_{B,\mathrm{unipolar}} = Q\left( \sqrt{\frac{E_d}{2 N_0}} \right) = Q\left( \sqrt{\frac{A^2 T}{2 N_0}} \right) = Q\left( \sqrt{\frac{E_b}{N_0}} \right).
}
$$

2. **双极性（极性）基带信号 Bipolar / Polar Baseband Signaling**：比特 `1` 对应 $s_1(t) = +A$，比特 `0` 对应 $s_2(t) = -A$（$0 \le t \le T$），属反相信号。差值信号能量为 $E_d = \int_0^T (2A)^2 dt = 4 A^2 T$；每比特平均能量为 $E_b = A^2 T$，即 $E_d = 4 E_b$。代入通用公式得

$$
\boxed{
P_{B,\mathrm{bipolar}} = Q\left( \sqrt{\frac{E_d}{2 N_0}} \right) = Q\left( \sqrt{\frac{2 A^2 T}{N_0}} \right) = Q\left( \sqrt{\frac{2 E_b}{N_0}} \right),
}
$$

其误码性能与相干 BPSK 完全一致。

![alt text](<Lecture 12.attachments/unipolar-bipolar-ber.png>)

对照两式与上图曲线可知，在相同目标误比特率下，单极性信号要求 $(E_b/N_0)_{\mathrm{unipolar}} = 2(E_b/N_0)_{\mathrm{bipolar}}$，即需要多消耗 $10\log_{10}(2) \approx 3\,\mathrm{dB}$ 的平均比特能量。这也是数字基带传输普遍采用极性波形而非单极性波形的根本原因。

:::: stem L12-E4
若某单极性基带调制系统的误比特率为 $P_B = 10^{-3}$，求单极性系统及达到相同误比特率的双极性系统各自所需的最低 $E_b/N_0$（以 $\mathrm{dB}$ 计），并比较二者差异。
::::

:::: solution
查 $Q$ 函数表，满足 $Q(x) = 10^{-3}$ 的自变量为 $x \approx 3.09$。

对于单极性调制，$Q\left(\sqrt{E_b/N_0}\right) = 10^{-3}$，故

$$
\sqrt{\frac{E_b}{N_0}} = 3.09
\;\Longrightarrow\;
\frac{E_b}{N_0} = 3.09^2 \approx 9.55,
$$

换算为分贝：

$$
\left(\frac{E_b}{N_0}\right)_{\mathrm{unipolar}} = 10\log_{10}(9.55) \approx 9.8\,\mathrm{dB}.
$$

对于双极性调制，$Q\left(\sqrt{2E_b/N_0}\right) = 10^{-3}$，故

$$
\sqrt{\frac{2 E_b}{N_0}} = 3.09
\;\Longrightarrow\;
\frac{E_b}{N_0} = \frac{3.09^2}{2} \approx 4.77,
$$

换算为分贝：

$$
\left(\frac{E_b}{N_0}\right)_{\mathrm{bipolar}} = 10\log_{10}(4.77) \approx 6.8\,\mathrm{dB}.
$$

双极性调制达到同等误比特率所需 $E_b/N_0$ 比单极性低 $9.8 - 6.8 = 3\,\mathrm{dB}$，与理论曲线一致。
::::

## 12-4 M-FSK 与效率对比 M-FSK and Efficiency Comparison

### 12-4-1 相干 BFSK 与高阶 M-FSK Coherent BFSK and Higher-Order M-FSK

在功率受限而带宽相对宽裕的场景（如深空或低功耗通信）中，可采用彼此正交的载波频率承载信息，即**多进制频移键控 $M$-ary Frequency Shift Keying, M-FSK**。

对于二进制相干检测 **BFSK**，两个发送频率波形相互正交，差值信号能量为 $E_d = E_b + E_b = 2 E_b$，因此其误比特率为

$$
\boxed{
P_{B,\mathrm{BFSK}} = \frac{1}{\sqrt{2\pi}} \int_{\sqrt{E_b / N_0}}^{\infty} \exp{\left( -\frac{u^2}{2} \right)} du
= Q\left( \sqrt{\frac{E_b}{N_0}} \right).
}
$$

在相同误比特率下，相干 BFSK 所需的 $E_b/N_0$ 比相干 BPSK 高 $3\,\mathrm{dB}$（与单极性基带信号相同）。

当扩展至高阶 $M$-FSK（$M = 2^k$ 个正交频点）时，随每符号比特数 $k$ 增大，在相同 $E_b/N_0$ 下误比特率持续降低（功率效率提升），但同时需要 $M$ 个正交频带，占用带宽随 $M$ 急剧扩张。这一演进方向与 $M$-PSK 恰好相反。

---

### 12-4-2 带宽效率与功率效率权衡 Bandwidth and Power Efficiency Trade-offs

以第一零点带宽计的带宽效率定义为 $\eta_B = R_b / B_{\mathrm{null}}$（单位 $\mathrm{bit/s/Hz}$），功率效率以达到目标 $\mathrm{BER} = 10^{-6}$ 所需的 $E_b/N_0$ 衡量。

**1. $M$-QAM（与 $M$-PSK 同属带宽高效型调制）**：

| 调制阶数 $M$ | $4$ | $16$ | $64$ | $256$ | $1024$ | $4096$ |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| $\eta_B = R_b / B_{\mathrm{null}}$ | $1$ | $2$ | $3$ | $4$ | $5$ | $6$ |
| $E_b/N_0$（$\mathrm{BER} = 10^{-6}$，$\mathrm{dB}$） | $10.5$ | $15.0$ | $18.5$ | $24.0$ | $28.0$ | $33.5$ |

**2. 相干 $M$-FSK（属功率高效型调制）**：

| 调制阶数 $M$ | $2$ | $4$ | $8$ | $16$ | $32$ | $64$ |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| $\eta_B = R_b / B_{\mathrm{null}}$ | $0.40$ | $0.57$ | $0.55$ | $0.42$ | $0.29$ | $0.18$ |
| $E_b/N_0$（$\mathrm{BER} = 10^{-6}$，$\mathrm{dB}$） | $13.5$ | $10.8$ | $9.3$ | $8.2$ | $7.5$ | $6.9$ |

> [!NOTE]
> 上表中 $M$-QAM 的 $\eta_B = \frac{1}{2}\log_2 M$ 按矩形脉冲带通第一零点带宽 $B_{\mathrm{null}} = 2 R_s$ 计算。两组数据趋势相反，增大 $M$ 时，$M$-PSK/$M$-QAM 以牺牲功率效率（所需 $E_b/N_0$ 升高）换取更高带宽效率，而相干 $M$-FSK 以牺牲带宽效率（$\eta_B$ 下降）换取更高功率效率（所需 $E_b/N_0$ 降低）。

## 12-5 吞吐量与自适应调制编码 Throughput and Adaptive Modulation

### 12-5-1 有效吞吐量与 LTE AMC 机制 Effective Throughput and LTE AMC

固定使用单一调制阶数难以适应时变无线信道。增大调制阶数 $M$（增大 $k = \log_2 M$）虽可提高原始传输速率，但也会使星座点间距缩小、误比特率 $P_B$ 升高，最终反而拉低有效无错比特速率。综合考虑符号速率、调制阶数与误比特率，系统**有效吞吐量 Effective Throughput** 表示为

$$
\boxed{
\mathrm{Throughput} = \frac{\log_2 M}{T_s} (1 - P_B).
}
$$

最优调制阶数 $M$ 取决于当前信道的 $E_b/N_0$，信道质量良好时宜采用高阶调制以提升吞吐量，信道恶化时则回退至低阶调制以抑制误码。现代移动通信系统（如 LTE）据此引入**自适应调制编码 Adaptive Modulation and Coding, AMC**（又称自适应 MCS），根据实时信道质量动态切换调制阶数与信道编码速率，从而在不同信道条件下最大化有效吞吐量。

:::: stem L12-E5
某二进制反相调制（BPSK）信号经匹配滤波后的采样幅度为 $\pm 0.15$，符号速率为 $R_s = 1000\,\mathrm{symbol/s}$。信号通过 AWGN 信道传输，输出噪声功率为 $N = -20\,\mathrm{dBW}$。求该系统的有效吞吐量。
::::

:::: solution
先将输出噪声功率换算为线性方差与标准差：

$$
\sigma_0^2 = 10^{-20/10} = 0.01\,\mathrm{W},
\qquad
\sigma_0 = \sqrt{0.01} = 0.1.
$$

由 $a_1 = +0.15$、$a_0 = -0.15$ 计算误比特率：

$$
P_B = Q\left( \frac{a_1 - a_0}{2\sigma_0} \right)
= Q\left( \frac{0.15 - (-0.15)}{2 \times 0.1} \right)
= Q(1.5) \approx 0.0668.
$$

对于 BPSK，$\log_2 M = 1$、$1/T_s = R_s = 1000\,\mathrm{symbol/s}$，代入吞吐量公式得

$$
\mathrm{Throughput} = 1000 \times 1 \times (1 - 0.0668) \approx 933.2\,\mathrm{bit/s}.
$$
::::

## 12-6 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 比特信噪比与 SNR 换算 | $\dfrac{E_b}{N_0} = \dfrac{S}{N}\cdot\dfrac{W}{R_b}$，$\dfrac{E_s}{N_0} = (\log_2 M)\dfrac{E_b}{N_0}$ | 跨带宽、跨速率系统的归一化比较基准 |
| BPSK / QPSK / 双极性 BER | $P_B = Q\left(\sqrt{\dfrac{2 E_b}{N_0}}\right)$ | QPSK 等效为两路正交 BPSK，BER 相同但 SER 不同 |
| 单极性 / 相干 BFSK BER | $P_B = Q\left(\sqrt{\dfrac{E_b}{N_0}}\right)$ | 相同 BER 下比 BPSK / 双极性多耗 $3\,\mathrm{dB}$ |
| 相干 $M$-PSK 误符号率 | $P_e \le 2 Q\left(\sqrt{\dfrac{2 E_b \log_2 M}{N_0}}\sin{\left(\dfrac{\pi}{M}\right)}\right)$ | 相邻星座点间距 $2\sqrt{E_s}\sin{(\pi/M)}$ |
| 效率权衡规律 | 增大 $M$：$M$-PSK/QAM 带宽效率升、功率效率降；$M$-FSK 反之 | 带宽受限选 PSK/QAM，功率受限选 FSK |
| 有效吞吐量与 AMC | $\mathrm{Throughput} = \dfrac{\log_2 M}{T_s}(1 - P_B)$ | 依据瞬时 $E_b/N_0$ 动态选择最优 MCS |
