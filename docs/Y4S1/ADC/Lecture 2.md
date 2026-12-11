---
lastUpdated: 2026-11-04T10:34:19+08:00
---

# 2 Transmission Media

<LyricCover
  image="Lecture 2.attachments/egaku-mirai-cover.jpg"
  title="夢じゃないならなんなのさ"
  artist="Little Glee Monster"
  lang="ja"
  netease-url="https://music.163.com/song?id=2693374723"
>
  <LyricLine
    original="この身体(からだ)から溢(あふ)れるものが"
    translation="自这具身体之中满溢而出的"
  />
  <LyricLine
    original="夢(ゆめ)じゃないならなんなのさ"
    translation="如果不是梦想还能是什么呢"
  />
</LyricCover>

## 章节目录

- [2-1 传输介质与信号畸变 Transmission Medium and Signal Distortion](#_2-1-传输介质与信号畸变-transmission-medium-and-signal-distortion)
  - [2-1-1 介质的作用与分类 Role and Classification of Media](#_2-1-1-介质的作用与分类-role-and-classification-of-media)
  - [2-1-2 介质频率响应对数字脉冲的影响 Effect of Frequency Response on Digital Pulses](#_2-1-2-介质频率响应对数字脉冲的影响-effect-of-frequency-response-on-digital-pulses)
- [2-2 有线介质 Guided Media](#_2-2-有线介质-guided-media)
  - [2-2-1 双绞线 Twisted Pair](#_2-2-1-双绞线-twisted-pair)
  - [2-2-2 同轴电缆 Coaxial Cable](#_2-2-2-同轴电缆-coaxial-cable)
  - [2-2-3 光纤 Optical Fibre](#_2-2-3-光纤-optical-fibre)
  - [2-2-4 有线与无线介质对比 Comparison of Guided and Wireless Media](#_2-2-4-有线与无线介质对比-comparison-of-guided-and-wireless-media)
- [2-3 无线介质与天线 Wireless Media and Antennas](#_2-3-无线介质与天线-wireless-media-and-antennas)
  - [2-3-1 天线与辐射方向图 Antennas and Radiation Patterns](#_2-3-1-天线与辐射方向图-antennas-and-radiation-patterns)
  - [2-3-2 各向同性天线与天线增益 Isotropic Antenna and Antenna Gain](#_2-3-2-各向同性天线与天线增益-isotropic-antenna-and-antenna-gain)
- [2-4 频段划分、传播特性与介质选择 Frequency Bands, Propagation and Medium Selection](#_2-4-频段划分、传播特性与介质选择-frequency-bands-propagation-and-medium-selection)
  - [2-4-1 无线频段与典型应用 Wireless Frequency Bands and Applications](#_2-4-1-无线频段与典型应用-wireless-frequency-bands-and-applications)
  - [2-4-2 载波频率对传播与天线的影响 Effect of Carrier Frequency](#_2-4-2-载波频率对传播与天线的影响-effect-of-carrier-frequency)
  - [2-4-3 传输介质的工程选择 Engineering Selection of Transmission Media](#_2-4-3-传输介质的工程选择-engineering-selection-of-transmission-media)
- [2-5 模拟带宽与数字带宽 Analogue and Digital Bandwidth](#_2-5-模拟带宽与数字带宽-analogue-and-digital-bandwidth)
  - [2-5-1 带宽定义与匹配原则 Bandwidth Definitions and Matching Principle](#_2-5-1-带宽定义与匹配原则-bandwidth-definitions-and-matching-principle)
- [2-6 分贝与功率电平 Decibels and Power Levels](#_2-6-分贝与功率电平-decibels-and-power-levels)
  - [2-6-1 分贝的定义与级联运算 Definition and Cascade Operations of dB](#_2-6-1-分贝的定义与级联运算-definition-and-cascade-operations-of-db)
  - [2-6-2 绝对功率电平与其他量的分贝表示 Absolute Power Levels and Other dB Units](#_2-6-2-绝对功率电平与其他量的分贝表示-absolute-power-levels-and-other-db-units)
- [2-7 信道损伤 Channel Impairments](#_2-7-信道损伤-channel-impairments)
  - [2-7-1 衰减 Attenuation](#_2-7-1-衰减-attenuation)
  - [2-7-2 失真 Distortion](#_2-7-2-失真-distortion)
  - [2-7-3 噪声 Noise](#_2-7-3-噪声-noise)
- [2-8 热噪声、AWGN 与信噪比 Thermal Noise, AWGN and SNR](#_2-8-热噪声、awgn-与信噪比-thermal-noise-awgn-and-snr)
  - [2-8-1 热噪声功率与功率谱密度 Thermal Noise Power and Spectral Density](#_2-8-1-热噪声功率与功率谱密度-thermal-noise-power-and-spectral-density)
  - [2-8-2 AWGN 信道模型与信噪比 AWGN Channel Model and SNR](#_2-8-2-awgn-信道模型与信噪比-awgn-channel-model-and-snr)
- [2-9 再生中继器 Regenerative Repeater](#_2-9-再生中继器-regenerative-repeater)
  - [2-9-1 结构、功能与噪声放大权衡 Architecture, Functions and Noise Amplification](#_2-9-1-结构、功能与噪声放大权衡-architecture-functions-and-noise-amplification)
  - [2-9-2 定时提取与定时抖动 Timing Extraction and Timing Jitter](#_2-9-2-定时提取与定时抖动-timing-extraction-and-timing-jitter)
- [2-10 比特率、波特率与信道容量 Bit Rate, Baud Rate and Channel Capacity](#_2-10-比特率、波特率与信道容量-bit-rate-baud-rate-and-channel-capacity)
  - [2-10-1 比特率与符号速率计算 Bit Rate and Symbol Rate Calculations](#_2-10-1-比特率与符号速率计算-bit-rate-and-symbol-rate-calculations)
  - [2-10-2 香农信道容量 Shannon Channel Capacity](#_2-10-2-香农信道容量-shannon-channel-capacity)
- [2-11 本章小结 Summary](#_2-11-本章小结-summary)

## 2-1 传输介质与信号畸变 Transmission Medium and Signal Distortion

### 2-1-1 介质的作用与分类 Role and Classification of Media

第 1 讲从系统层面引入了通信信道，而物理层传输性能的根本限制来源于承载电磁能量的具体物理介质。

:::: definition 传输介质 Transmission Medium
**传输介质 Transmission Medium** 是发射机与接收机之间承载通信信号传播的物理路径。
::::

实际传输介质均非理想，其物理属性直接决定四个核心问题：

- 哪些频率分量能够有效通过；
- 信号在传播中损失多少功率；
- 波形遭受多大程度的失真；
- 接收信号叠加多少噪声与外部干扰。

按信号能量是否受物理结构约束，传输介质分为两大类：

![alt text](<Lecture 2.attachments/tm-taxonomy-wide.png>)

- **有线介质 Guided Media**：信号沿固体物理通道传播，包括双绞线、同轴电缆与光纤；
- **无线介质 Wireless Media**：信号以电磁波形式在自由空间中辐射传播，涵盖无线电波、微波、毫米波、红外与太赫兹频段。

---

### 2-1-2 介质频率响应对数字脉冲的影响 Effect of Frequency Response on Digital Pulses

实际通信信号通常由多个频率分量叠加而成，而真实介质的频率响应并非在全频段平坦。不同频率分量经过同一介质后，往往呈现不同的衰减幅度、相移量与传播时延，因此接收波形不再与发送波形完全一致：

$$
s_{\mathrm{received}}(t) \neq s_{\mathrm{transmitted}}(t).
$$

数字通信中常用的矩形脉冲（如方波）在频域上包含丰富的高次谐波分量。当介质强烈衰减高频分量或对各分量引入不均匀时延时，接收脉冲失去陡峭边沿并发生展宽，进而引发四类连锁后果：

- **脉冲展宽 Pulse Spreading**；
- **定时不确定性 Timing Uncertainty**；
- **码间干扰 Inter-Symbol Interference, ISI**；
- **符号错误概率上升**。

> [!IMPORTANT]
> 介质的频率响应与可用带宽从物理上限制了可靠传输速率的上限。在带宽受限介质上强行提高符号速率，会同步加剧脉冲展宽与码间干扰。

## 2-2 有线介质 Guided Media

### 2-2-1 双绞线 Twisted Pair

平行敷设的两根导线极易受邻近线对及外部电磁场耦合而引入干扰。为以最低成本抑制这类电磁耦合，工程上将两根绝缘铜导线周期性绞合在一起。

:::: definition 双绞线 Twisted Pair
**双绞线 Twisted Pair** 由两根绝缘铜导线相互绞合构成，通过周期性互换导线空间位置抑制相邻导体及外部电磁场的差分干扰。
::::

多对双绞线通常捆扎于同一电缆护套内，必要时增设金属屏蔽层以进一步削弱外部干扰。外部干扰电磁场在两根相邻导线上感应出的无用电压近似相等；导线经绞合反复交换相对位置后，两根导线上感应的干扰电压趋于一致，在接收端做差分提取时相互抵消。

| 优点 | 局限 |
| --- | --- |
| 制造成本低 | 衰减随频率升高而加剧 |
| 敷设与安装简便 | 线对之间存在**串扰 Crosstalk** |
| 技术成熟、普及度高 | 易受**电磁干扰 Electromagnetic Interference, EMI** |
| 适用于短至中距离链路 | 可用带宽远低于光纤 |

随着线缆长度增加，累计衰减与色散失真同步加剧，因此双绞线可达的数据速率随传输距离增大而下降。

---

### 2-2-2 同轴电缆 Coaxial Cable

在更高工作频率或更强电磁干扰环境下，无屏蔽双绞线的辐射泄漏与外界串扰会迅速恶化。为此引入同轴屏蔽结构，将电磁场严格约束在内外导体之间的介质层内。

:::: definition 同轴电缆 Coaxial Cable
**同轴电缆 Coaxial Cable** 由内导体、绝缘介质层、外导体屏蔽层与保护护套同轴套叠构成，外导体兼作信号回路与电磁屏蔽层。
::::

![alt text](<Lecture 2.attachments/coax-structure-wide.png>)

相较于无屏蔽双绞线，同轴电缆具备更强的抗干扰能力、更宽的可用频率范围以及更低的电磁辐射泄漏，广泛应用于有线电视、射频互连、天线馈线系统与测试测量仪器。

同轴电缆的性能主要受限于导体损耗、介质损耗、连接器损耗以及随频率单调上升的衰减特性，工作频率越高，单位长度电缆损耗越大。

---

### 2-2-3 光纤 Optical Fibre

铜缆受导体电阻损耗、高频衰减与电磁干扰制约，难以支撑超高速、长距离骨干传输。改用光波作为载波并在介质波导内传播，可从根本上突破电学导体的带宽与衰减瓶颈。

:::: definition 光纤 Optical Fibre
**光纤 Optical Fibre** 是由超纯玻璃或塑料制成的细长柔性光波导介质，由同心的**纤芯 Core**、**包层 Cladding** 与**护套 Jacket** 三层圆柱结构组成，用于引导光信号沿轴向传播。
::::

![alt text](<Lecture 2.attachments/fibre-structure-wide.png>)

> [!NOTE]
> 光纤导光的物理基础是**全内反射 Total Internal Reflection**。纤芯折射率略高于包层折射率，当光线以大于临界角的角度射向芯—包界面时被完全反射回纤芯，从而沿轴向低损耗传播。

按材料划分，超纯玻璃光纤损耗最低、性能最优；多组分玻璃光纤与塑料光纤成本较低，但传输损耗较大。光纤的核心优势与工程限制如下：

- **优势**：可用带宽极高；单位距离衰减极低；支持长距离传输；天然免疫电磁干扰；具备电气隔离特性；物理体积小巧；
- **限制**：收发端需额外进行光电/电光转换；连接器对准与熔接工艺要求高；存在弯曲损耗；敷设与安装成本及复杂度较高。

当系统设计的首要约束为传输容量与长距离覆盖时，通常优先选用光纤。

---

### 2-2-4 有线与无线介质对比 Comparison of Guided and Wireless Media

| 属性 | 有线介质 Guided Media | 无线介质 Wireless Media |
| --- | --- | --- |
| 物理路径 | 电缆或光纤 | 自由空间 |
| 移动性 | 受限 | 高 |
| 干扰暴露程度 | 通常较低 | 通常较高 |
| 覆盖范围 | 由物理布线决定 | 由电磁波传播条件决定 |
| 部署方式 | 需物理布线施工 | 需部署无线基础设施 |
| 频谱属性 | 取决于介质本身 | 受监管的公共无线电频谱 |

尽管光纤容量远高于无线信道，但在终端需要自由移动、地理环境无法布线或布线成本过高、以及需要快速实现广域广播与覆盖的场景下，无线介质仍是不可替代的选择。

## 2-3 无线介质与天线 Wireless Media and Antennas

### 2-3-1 天线与辐射方向图 Antennas and Radiation Patterns

无线介质没有固体波导，发射机输出的导行电信号无法自行脱离电路向空间传播，接收机也无法直接捕获空间电磁波。无线链路因此必须引入天线作为电路与自由空间之间的能量转换接口。

:::: definition 天线 Antenna
**天线 Antenna** 是用于辐射或接收电磁能量的导电结构，发射时将发射机输出的电能转化为电磁波辐射至周围空间，接收时将入射电磁波转化为电信号送入接收机。
::::

依据电磁互易性，同一副天线可同时用于发射与接收，且发射特性与接收特性完全一致。实际天线往往向空间多个方向辐射能量，但各方向的辐射强度并不均匀，因此需要借助辐射方向图定量刻画其空间指向性。

:::: definition 辐射方向图 Radiation Pattern
**辐射方向图 Radiation Pattern** 是表征天线辐射特性随空间角度变化的图形表示，常用**方位面 Azimuth** 与**俯仰面 Elevation** 两个正交切面描述。
::::

![alt text](<Lecture 2.attachments/radiation-patterns-wide.png>)

图中左侧与中间分别为某实际天线的方位面和俯仰面方向图，右侧为各向同性天线的球形三维方向图。

---

### 2-3-2 各向同性天线与天线增益 Isotropic Antenna and Antenna Gain

为定量比较不同实际天线将能量集中至特定方向的能力，需先定义一个无方向性的理想基准模型。

:::: definition 各向同性天线 Isotropic Antenna
**各向同性天线 Isotropic Antenna**（又称理想点源天线）是在空间所有方向上完全均匀辐射功率的理论参考模型，用作衡量天线增益的基准。
::::

:::: definition 天线增益 Antenna Gain
**天线增益 Antenna Gain** 是衡量天线方向性强弱的物理量，定义为天线在指定方向上辐射的功率密度与各向同性天线在相同输入功率、相同距离处产生的功率密度之比。
::::

天线的方向性与能够截获入射电磁波的**有效面积 Effective Area** $A_e$ 直接相关，而 $A_e$ 取决于天线的物理尺寸与几何形状。线性天线增益 $G$ 与有效面积 $A_e$ 及波长 $\lambda$ 满足

$$
\boxed{
G = \frac{4\pi A_e}{\lambda^2} = \frac{4\pi f^2 A_e}{c^2}.
}
$$

其中：

- $G$：线性天线增益，无量纲；用分贝表示时记作 $G_{\mathrm{dBi}} = 10\log_{10} G$（相对于各向同性天线）；
- $A_e$：天线有效面积，单位 $\mathrm{m^2}$；
- $\lambda$：电磁波波长，单位 $\mathrm{m}$；
- $f$：载波频率，单位 $\mathrm{Hz}$；
- $c$：真空光速，$c \approx 3\times 10^8\,\mathrm{m/s}$。

由 $G \propto f^2$ 可知，固定有效口径 $A_e$ 时，提高载波频率可获得更高增益；反之，要达到相同的方向性增益，高频天线所需的物理尺寸显著小于低频天线。

## 2-4 频段划分、传播特性与介质选择 Frequency Bands, Propagation and Medium Selection

### 2-4-1 无线频段与典型应用 Wireless Frequency Bands and Applications

不同频率电磁波的绕射能力、大气吸收特性及可用带宽差异巨大，工程上按频率范围将无线频谱划分为若干典型频段：

| 频段 | 频率范围 | 传播与天线特点 | 典型应用 |
| --- | --- | --- | --- |
| 无线电波 Radio | $30\text{--}300\,\mathrm{MHz}$ | 全向传播，无需抛物面定向天线 | 广播无线电 |
| 微波 Microwave | $300\,\mathrm{MHz}\text{--}30\,\mathrm{GHz}$ | 适于地面与卫星视距点对点传输，架高天线可减少中继数 | 蜂窝通信、物联网（IoT）、Wi-Fi、卫星电视、地球探测 |
| 毫米波 mmWave | $30\text{--}300\,\mathrm{GHz}$ | 介于微波与红外之间，波束窄、易受遮挡 | 5G 蜂窝、点对点高速链路、雷达、遥感 |
| 红外 Infrared | $300\,\mathrm{GHz}\text{--}430\,\mathrm{THz}$ | 调制非相干红外光，依赖视距或室内反射 | 短距离视距无线链路 |
| 太赫兹 Terahertz | $300\,\mathrm{GHz}\text{--}3\,\mathrm{THz}$ | 位于红外频段下端，波长极短、带宽极大 | 高精度感知、超高速短距通信 |

![alt text](<Lecture 2.attachments/wireless-spectrum-wide.png>)

---

### 2-4-2 载波频率对传播与天线的影响 Effect of Carrier Frequency

载波频率 $f$ 与波长 $\lambda$ 互为反比：

$$
\lambda = \frac{c}{f}.
$$

这一关系决定了载波频率会同步影响天线物理尺寸、自由空间传播损耗、绕射与穿透能力、可用频谱带宽以及对障碍物遮挡的敏感度：

| 较低频率 | 较高频率 |
| --- | --- |
| 绕射能力更强 | 可用连续带宽更大 |
| 建筑物穿透能力更强 | 天线阵元物理尺寸更小 |
| 单站覆盖面积更大 | 可形成更窄的定向波束 |
| 所需天线物理尺寸更大 | 可达峰值数据速率更高 |

相应地，高频系统更容易遭受障碍物遮挡与更大的路径传播损耗。

:::: stem L2-E1
计算载波频率为 $3.5\,\mathrm{GHz}$ 与 $28\,\mathrm{GHz}$ 时的电磁波波长，并说明短波长对天线阵列设计的工程意义。
::::

:::: solution
取光速 $c = 3\times 10^8\,\mathrm{m/s}$。当 $f = 3.5\,\mathrm{GHz}$ 时：

$$
\lambda = \frac{3\times 10^8}{3.5\times 10^9} \approx 8.57\times 10^{-2}\,\mathrm{m} \approx 8.6\,\mathrm{cm}.
$$

当 $f = 28\,\mathrm{GHz}$ 时：

$$
\lambda = \frac{3\times 10^8}{28\times 10^9} \approx 1.07\times 10^{-2}\,\mathrm{m} = 1.07\,\mathrm{cm}.
$$

$28\,\mathrm{GHz}$ 的波长缩短至 $3.5\,\mathrm{GHz}$ 的约 $1/8$。按半波长间距布阵时，在相同物理面积内可集成更多天线阵元（二维平面阵列阵元数增至约 $8^2 = 64$ 倍），从而在小封装内实现高增益与窄波束赋形。
::::

---

### 2-4-3 传输介质的工程选择 Engineering Selection of Transmission Media

传输介质选型是一项综合系统决策，需结合以下八项因素权衡：

- 目标数据速率；
- 覆盖范围或传输距离；
- 终端移动性需求；
- 实际传播环境；
- 频谱资源可用性；
- 系统能耗预算；
- 链路可靠性要求；
- 建设与运维成本。

数据中心骨干互联与移动手机终端可能需要相近的峰值数据速率，但受移动性与部署环境约束，前者采用光纤而后者采用无线电频谱，不存在脱离应用场景的通用最优介质。

## 2-5 模拟带宽与数字带宽 Analogue and Digital Bandwidth

### 2-5-1 带宽定义与匹配原则 Bandwidth Definitions and Matching Principle

通信工程中常在不同语境下使用“带宽”一词，既指介质可通过的频谱宽度，也指链路可承载的比特速率，必须严格区分二者的物理含义与量纲。

:::: definition 模拟带宽 Analogue Bandwidth
**模拟带宽 Analogue Bandwidth** 是传输介质能够有效通过的频率范围，单位为赫兹（$\mathrm{Hz}$），表征每秒可容纳的振荡周期数。
::::

:::: definition 数字带宽 Digital Bandwidth
**数字带宽 Digital Bandwidth** 是传输介质能够可靠通过的最大比特率，单位为 $\mathrm{bit/s}$。
::::

为避免信号关键频率分量被介质截断，信号带宽通常应小于介质的模拟带宽。例如，将 $4000\,\mathrm{Hz}$ 信号送入模拟带宽仅为 $1000\,\mathrm{Hz}$ 的介质时，$1000\,\mathrm{Hz}$ 以上分量会被严重滤除，接收端无法重建原始波形。

## 2-6 分贝与功率电平 Decibels and Power Levels

### 2-6-1 分贝的定义与级联运算 Definition and Cascade Operations of dB

通信链路中的信号功率从发射端的瓦级衰减至接收端的皮瓦甚至飞瓦级，跨越十余个数量级。直接在线性域中连乘与连除极易出错，因此引入对数标度——分贝，将极大或极小比值的乘除运算转化为简单的加减运算。

:::: definition 分贝 Decibel
**分贝 Decibel, dB** 是功率比值 $X$ 的对数表示，定义及逆换算关系为

$$
Y = 10\log_{10}(X),
\qquad
X = 10^{Y/10}.
$$
::::

依据对数运算法则 $\log(A\cdot B) = \log A + \log B$ 与 $\log(X^N) = N\log X$，熟记以下常用比值与分贝对应关系便于快速手算估算：

| 线性比值 | 分贝值 ($\mathrm{dB}$) | 线性比值 | 分贝值 ($\mathrm{dB}$) |
| ---: | ---: | ---: | ---: |
| $1$ | $0$ | $1/2$ | $-3$ |
| $10$ | $+10$ | $1/4$ | $-6$ |
| $100$ | $+20$ | $2$ | $+3$ |
| $1000$ | $+30$ | $8$ | $+9$ |
| $0.1$ | $-10$ | $20$ | $+13$ |
| $0.01$ | $-20$ | $200$ | $+23$ |
| $0.001$ | $-30$ | $400$ | $+26$ |

其中，功率加倍对应 $+3\,\mathrm{dB}$、功率减半对应 $-3\,\mathrm{dB}$ 是工程估算中最核心的基准换算。

对单级放大器，若输入功率 $P_i = 1\,\mathrm{mW}$、输出功率 $P_o = 1\,\mathrm{W}$，则功率增益为

$$
G = 10\log_{10}\left(\frac{P_o}{P_i}\right) = 10\log_{10}\left(\frac{1}{10^{-3}}\right) = +30\,\mathrm{dB}.
$$

衰减器增益为负值，通常定义正值的衰减量 $L = -G$。例如功率从 $1\,\mathrm{W}$ 衰减至 $0.1\,\mathrm{W}$ 时，$G = -10\,\mathrm{dB}$，对应衰减量 $L = 10\,\mathrm{dB}$。多级器件级联时，总增益直接等于各级分贝增益之和：

$$
G_{\mathrm{total}} = +30 - 10 + 20 = +40\,\mathrm{dB}.
$$

---

### 2-6-2 绝对功率电平与其他量的分贝表示 Absolute Power Levels and Other dB Units

纯分贝（$\mathrm{dB}$）仅表示相对比值，不含绝对功率尺度。若指定固定参考功率（$1\,\mathrm{W}$ 或 $1\,\mathrm{mW}$），即可用对数标度直接表示绝对功率电平：

$$
\mathrm{dBW} = 10\log_{10}\left(\frac{P}{1\,\mathrm{W}}\right),
\qquad
\mathrm{dBm} = 10\log_{10}\left(\frac{P}{1\,\mathrm{mW}}\right).
$$

由于 $1\,\mathrm{W} = 1000\,\mathrm{mW}$ 对应 $30\,\mathrm{dB}$ 差值，两者满足换算关系：

$$
\mathrm{dBW} = \mathrm{dBm} - 30\,\mathrm{dB}.
$$

| 线性功率 | $\mathrm{dBW}$ | $\mathrm{dBm}$ |
| ---: | ---: | ---: |
| $100\,\mathrm{W}$ | $+20$ | $+50$ |
| $10\,\mathrm{W}$ | $+10$ | $+40$ |
| $1\,\mathrm{W}$ | $0$ | $+30$ |
| $0.1\,\mathrm{W}$ | $-10$ | $+20$ |
| $0.01\,\mathrm{W}$ | $-20$ | $+10$ |
| $1\,\mathrm{mW}$ | $-30$ | $0$ |

为使热噪声与链路预算全程保持对数域加减运算，带宽、绝对温度与玻尔兹曼常数也可统一写作分贝形式：

- **带宽（$\mathrm{dB\text{-}Hz}$）**：$1\,\mathrm{kHz} = 10^3\,\mathrm{Hz} \to +30\,\mathrm{dB\text{-}Hz}$；$1\,\mathrm{MHz} = 10^6\,\mathrm{Hz} \to +60\,\mathrm{dB\text{-}Hz}$；
- **绝对温度（$\mathrm{dB\text{-}K}$）**：$200\,\mathrm{K} \to +23\,\mathrm{dB\text{-}K}$；$1000\,\mathrm{K} \to +30\,\mathrm{dB\text{-}K}$；
- **玻尔兹曼常数**：$k = 1.38\times 10^{-23}\,\mathrm{J/K} \to -228.6\,\mathrm{dBW/Hz/K}$。

## 2-7 信道损伤 Channel Impairments

### 2-7-1 衰减 Attenuation

信号经任意物理介质传播后，必然同时遭受衰减、失真与噪声三类损伤。

![alt text](<Lecture 2.attachments/attenuation-signal-wide.png>)

:::: definition 衰减 Attenuation
**衰减 Attenuation** 是信号在介质中传播时发生的能量损失，主要来源于导体损耗、介质损耗与空间传播损耗。
::::

信号传播时需克服介质阻力，部分电能不可逆地转化为热能（例如载流导线发热）。需要注意，衰减仅降低信号幅度而不破坏信息本身；只要接收信号仍能从噪声背景中有效分辨，弱信号依然完整携带全部原始信息，工程上通常采用放大器提升衰减后的信号电平。

有线介质与无线介质的衰减规律截然不同：

- **有线介质**：信号功率随距离按指数规律衰减，常以单位长度的恒定分贝衰减系数 $\alpha$（$\mathrm{dB/m}$ 或 $\mathrm{dB/km}$）描述；
- **无线介质**：自由空间中信号功率随距离平方反比下降，衰减增长慢于有线指数衰减，因此长距离链路所需中继器数量更少；其自由空间路径损耗为

$$
\boxed{
L = 10\log_{10}\left(\frac{4\pi d}{\lambda}\right)^2\,\mathrm{dB}.
}
$$

其中：

- $L$：自由空间路径损耗，单位 $\mathrm{dB}$；
- $d$：收发距离，单位 $\mathrm{m}$；
- $\lambda$：载波波长，单位 $\mathrm{m}$。

此外，降雨会对无线电波引入额外衰减，且工作频率越高，雨衰越显著。

:::: stem L2-E2
某信号经过一段传输介质后功率降为原来的一半。求该介质引入的衰减量。
::::

:::: solution
先计算功率增益：

$$
G = 10\log_{10}\left(\frac{0.5P}{P}\right) = 10\log_{10}(0.5) \approx -3.01\,\mathrm{dB}.
$$

由 $L = -G$ 可得衰减量为

$$
L \approx 3.01\,\mathrm{dB} \approx 3\,\mathrm{dB}.
$$
::::

---

### 2-7-2 失真 Distortion

复合信号由多个频率分量构成，实际介质对不同频率施加不同的传播时延与衰减系数，导致各分量到达接收端时无法按原始幅相比例重新叠加。

:::: definition 失真 Distortion
**失真 Distortion** 指传输信道改变了复合信号的波形形状，使接收波形偏离发送波形的现象。
::::

数字信号遭受失真后会引发相邻符号拖尾重叠，即**码间干扰 ISI**。接收端通常引入**均衡器 Equalizer**，通过逆向补偿信道特性将失真控制在可接受范围内。

> [!NOTE]
> 若信号中所有频率分量经历完全相同的衰减与相同的时间延迟，合成波形仅在时间轴上整体平移、幅度按比例缩放，波形形状保持不变，因而不构成失真。只有各频率分量之间的相对幅相差异才会引起波形畸变。

---

### 2-7-3 噪声 Noise

即使完全消除衰减与失真，接收端仍受随机无用信号干扰，这构成了所有通信系统性能的最终物理下限。

:::: definition 噪声 Noise
**噪声 Noise** 是叠加在有用信号上、劣化接收质量的无用随机信号。
::::

噪声在模拟系统中直接表现为画面雪花或音频静电杂音；在数字系统中则导致判决误码，迫使系统采用重传或增加纠错编码冗余，从而降低有效吞吐量。

按产生源头，噪声分为两类：

- **外部自然噪声**：大气扰动（雷暴、闪电、电离层效应）及宇宙噪声等，影响所有无线电传输，系统设计必须计入；
- **内部电路噪声**：通信设备内部有源与无源电子器件自身产生的噪声。

按物理机理，常见噪声可分为三种类型：

| 噪声类型 | 物理来源 | 主要特征 |
| --- | --- | --- |
| **热噪声 Thermal Noise** | 导体与电阻中电子的随机热运动 | 始终存在，功率与温度及带宽成正比 |
| **感应噪声 Induced Noise** | 电动机、家用电器等外部电磁源 | 通过电磁耦合进入信号链路 |
| **脉冲噪声 Impulse Noise** | 电力线开关、雷电、汽车点火系统 | 短时高幅尖峰，易引发连续突发误码 |

## 2-8 热噪声、AWGN 与信噪比 Thermal Noise, AWGN and SNR

### 2-8-1 热噪声功率与功率谱密度 Thermal Noise Power and Spectral Density

热噪声源于一切耗散电阻元件内部的微观电子热运动，无法彻底消除，因此常作为评估接收机本底噪声的基准。

:::: definition 热噪声 Thermal Noise
**热噪声 Thermal Noise** 由电阻性耗散器件内电子的无规则热运动产生，其在带宽 $B$ 内的平均功率为

$$
P_n = kTB.
$$
::::

其中：

- $k$：玻尔兹曼常数，$k = 1.38\times 10^{-23}\,\mathrm{J/K}$（即 $-228.6\,\mathrm{dBW/Hz/K}$）；
- $T$：等效绝对温度，标准室温取 $290\,\mathrm{K}$；
- $B$：接收机噪声带宽，单位 $\mathrm{Hz}$。

在标准室温 $T = 290\,\mathrm{K}$ 下，热噪声的单边功率谱密度 $N_0$ 为

$$
N_0 = kT = 1.38\times 10^{-23} \times 290 \approx 4.0\times 10^{-21}\,\mathrm{W/Hz} = 4.0\times 10^{-18}\,\mathrm{mW/Hz}.
$$

换算为 $\mathrm{dBm/Hz}$：

$$
N_0(\mathrm{dBm/Hz}) = 10\log_{10}\left(4.0\times 10^{-18}\right) \approx -173.98\,\mathrm{dBm/Hz} \approx -174\,\mathrm{dBm/Hz}.
$$

因此，常温下带宽 $B$（单位 $\mathrm{Hz}$）内的热噪声总功率可直接按对数相加计算：

$$
\boxed{
N(\mathrm{dBm}) = -174 + 10\log_{10} B.
}
$$

:::: stem L2-E3
某接收机在标准室温 $290\,\mathrm{K}$ 下工作，带宽 $B = 10\,\mathrm{MHz}$。求热噪声功率；若带宽加倍，噪声功率变化多少？
::::

:::: solution
将 $B = 10\,\mathrm{MHz} = 10^7\,\mathrm{Hz}$ 代入对数噪声公式：

$$
N = -174 + 10\log_{10}\left(10^7\right) = -174 + 70 = -104\,\mathrm{dBm}.
$$

带宽加倍时，$10\log_{10}(2) \approx +3\,\mathrm{dB}$，热噪声功率增加约 $3\,\mathrm{dB}$，变为 $-101\,\mathrm{dBm}$。
::::

---

### 2-8-2 AWGN 信道模型与信噪比 AWGN Channel Model and SNR

为在统一数学基准下分析不同调制与编码方案的抗噪性能，数字通信常采用理想化的加性白高斯噪声信道作为参考模型。

:::: definition 加性白高斯噪声 Additive White Gaussian Noise
**加性白高斯噪声 Additive White Gaussian Noise, AWGN** 是数字通信中最基本的参考噪声模型，具备三项统计特性：

- **加性 Additive**：噪声与发送信号线性叠加，即 $r(t) = s(t) + n(t)$；
- **白 White**：功率谱密度在工作频带内近似为常数；
- **高斯 Gaussian**：噪声瞬时幅度服从高斯（正态）分布。
::::

仅有信号绝对功率不足以判断能否正确判决，真正决定检测可靠性的是有用信号与背景噪声的相对强弱，为此引入信噪比。

:::: definition 信噪比 Signal-to-Noise Ratio
**信噪比 Signal-to-Noise Ratio, SNR** 定义为接收信号平均功率 $S$ 与噪声平均功率 $N$ 之比：

$$
\mathrm{SNR} = \frac{S}{N},
\qquad
\mathrm{SNR}_{\mathrm{dB}} = 10\log_{10}\left(\frac{S}{N}\right).
$$
::::

通信接收机设计的核心目标之一是最大化判决前的信噪比。SNR 越高，误比特率（BER）越低：

![alt text](<Lecture 2.attachments/ber-vs-snr-wide.png>)

BER–SNR 曲线给出给定信噪比下的平均误比特率。曲线位置越偏向左下方，说明系统在达到同等误码率时所需的信噪比越低、抗噪性能越强。

> [!NOTE]
> BER–SNR 曲线的具体形态取决于调制方式、编码方案与检测算法，不同调制阶数（如 BPSK 与 16-QAM）在同一信噪比下的误码率差异显著。

## 2-9 再生中继器 Regenerative Repeater

### 2-9-1 结构、功能与噪声放大权衡 Architecture, Functions and Noise Amplification

在长距离数字传输链路中，信号经衰减、色散失真与加性噪声污染后必须周期性再生，以避免误码率急剧恶化。**再生中继器 Regenerative Repeater** 执行三项核心任务：

1. 利用均衡器重塑畸变的接收脉冲波形；
2. 利用定时提取电路从接收信号中恢复同步时钟；
3. 利用采样与判决电路输出重新生成的干净数字脉冲。

![alt text](<Lecture 2.attachments/regenerative-repeater-wide.png>)

前置放大器与均衡器共同构成中继器前端，两者之间存在固有权衡：

- **均衡器 Equalizer**：逆向补偿信道频率响应，消除脉冲展宽与码间干扰；
- **前置放大器 Preamplifier**：提升微弱接收信号的电平，但会同步放大叠加在其上的噪声，称为**噪声放大 Noise Amplification**。

因此，前端设计必须在“充分抑制失真”与“控制噪声放大”之间取得平衡，确保判决电路输入端维持足够高的信噪比。

---

### 2-9-2 定时提取与定时抖动 Timing Extraction and Timing Jitter

接收端必须在每个符号的最佳时刻执行采样，为此需提取与发射端同步的时钟脉冲。定时提取有三种工程方案：

| 方式 | 基本原理 | 主要特点 |
| --- | --- | --- |
| 主基准或次基准同步 | 依赖全网统一的主时钟基准信息 | 适用于高速数据传输，实现成本高 |
| 独立同步信号（导频） | 随数据流并行发送单独的时钟导频信号 | 要求信道容量大于纯数据带宽，额外消耗功率 |
| **自同步 Self-synchronisation** | 不发送额外导频，直接从数据波形跳变中提取时钟 | 成本低、功耗低，需配合合适线路编码 |

实际提取的时钟难以绝对稳定，时钟脉冲时刻的随机偏移会直接破坏采样对准。

:::: definition 定时抖动 Timing Jitter
**定时抖动 Timing Jitter** 是数字脉冲到达时刻或时钟边沿相对于理想位置的随机偏差，会诱发脉冲失真与码间干扰。
::::

工程上常通过带**弹性存储器 Elastic Store** 的缓冲链路吸收并平滑定时抖动。**采样与判决电路 Sampling and Decision-Making Circuit, SDMC** 在定时提取模块输出的时钟脉冲触发下，对均衡后的波形执行采样并判决输出二进制 `0` 或 `1`，完成信号再生。

## 2-10 比特率、波特率与信道容量 Bit Rate, Baud Rate and Channel Capacity

### 2-10-1 比特率与符号速率计算 Bit Rate and Symbol Rate Calculations

由第 1 讲可知，若调制方案共有 $M$ 个可选符号，每符号承载 $k = \log_2 M$ 个比特，则 $R_b = k R_s = R_s \log_2 M$。以下三道例题演示三者之间的互推计算。

:::: stem L2-E4
某系统采用 16-QAM 调制，比特率 $R_b = 40\,\mathrm{Mbit/s}$。求每个符号承载的比特数及所需符号速率。
::::

:::: solution
16-QAM 满足 $M = 16$，每符号携带的比特数为

$$
k = \log_2 16 = 4\,\mathrm{bit/symbol}.
$$

因此所需符号速率为

$$
R_s = \frac{R_b}{k} = \frac{40\,\mathrm{Mbit/s}}{4\,\mathrm{bit/symbol}} = 10\,\mathrm{Mbaud}.
$$
::::

:::: stem L2-E5
某数字信号每个符号携带 $3\,\mathrm{bit}$，每秒发送 $600$ 个符号。求该信号的比特率。
::::

:::: solution
代入 $R_b = k R_s$ 可得

$$
R_b = 3 \times 600 = 1800\,\mathrm{bit/s}.
$$
::::

:::: stem L2-E6
某数字信号的比特率为 $4000\,\mathrm{bit/s}$，符号速率（波特率）为 $1000\,\mathrm{baud}$。求每个符号携带的比特数。
::::

:::: solution
由 $k = R_b / R_s$ 可得

$$
k = \frac{4000}{1000} = 4\,\mathrm{bit/symbol}.
$$

这对应于 $M = 2^4 = 16$ 个可选符号状态。
::::

---

### 2-10-2 香农信道容量 Shannon Channel Capacity

提高调制阶数 $M$ 虽能增加单符号比特数，但受噪声限制，速率不能无限提高。香农在 1948 年创立信息论时重点回答了三个问题，即如何定量度量信息、哪些物理因素限制信息传输的可靠性及其理论极限、以及如何设计通信系统以逼近该极限。

> The fundamental problem of communication is that of reproducing at one point either exactly or approximately a message selected at another point.
>
> ——Shannon, *A Mathematical Theory of Communication*, 1948

在 AWGN 信道下，香农定理给出了可靠传输速率的严格理论上界。

:::: definition 信道容量 Channel Capacity
**信道容量 Channel Capacity** 是在给定信道带宽 $B$ 与信噪比 $S/N$ 条件下，信道能够实现任意低误码率可靠传输的最高理论比特率。
::::

AWGN 信道的香农容量公式为

$$
\boxed{
C = B\log_2\left(1 + \frac{S}{N}\right).
}
$$

其中：

- $C$：最大理论可靠数据速率（信道容量），单位 $\mathrm{bit/s}$；
- $B$：信道带宽，单位 $\mathrm{Hz}$；
- $S/N$：线性形式的信噪比，无量纲。

由香农公式可知，提升信道容量的根本途径包括增大信道带宽 $B$、提高接收信号功率 $S$、降低噪声功率 $N$，或采用三者的合理组合。

> [!WARNING]
> 代入香农容量公式时，$S/N$ 必须为线性比值。若已知条件给出的是分贝值 $\mathrm{SNR}_{\mathrm{dB}}$，须先按 $S/N = 10^{\mathrm{SNR}_{\mathrm{dB}}/10}$ 转换后再代入计算，直接代入 $\mathrm{dB}$ 值会导致严重错误。

:::: stem L2-E7
某 AWGN 信道带宽 $B = 1\,\mathrm{MHz}$，接收信噪比为 $20\,\mathrm{dB}$。求该信道的香农容量。
::::

:::: solution
先将分贝信噪比转换为线性比值：

$$
\frac{S}{N} = 10^{20/10} = 100.
$$

代入香农容量公式：

$$
C = 10^6 \log_2(1 + 100) = 10^6 \times \frac{\ln 101}{\ln 2} \approx 6.66\,\mathrm{Mbit/s}.
$$
::::

> [!NOTE]
> 香农容量 $C$ 是可靠通信的理论上界。当传输速率 $R_b < C$ 时，理论上存在适当编码方案使误码率趋近于零；实际系统需依靠先进信道编码与调制技术逼近该极限，未编码传输在相同 SNR 下的可达速率显著低于 $C$。

## 2-11 本章小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 天线增益与有效面积 | $G = \dfrac{4\pi A_e}{\lambda^2} = \dfrac{4\pi f^2 A_e}{c^2}$ | $G$ 为线性比值，$G_{\mathrm{dBi}} = 10\log_{10} G$ |
| 频率与波长关系 | $\lambda = \dfrac{c}{f}$ | 低频绕射覆盖优；高频带宽大、阵元小 |
| 分贝与绝对功率换算 | $Y = 10\log_{10} X$，$\mathrm{dBW} = \mathrm{dBm} - 30$ | 功率加倍 $+3\,\mathrm{dB}$，减半 $-3\,\mathrm{dB}$ |
| 自由空间路径损耗 | $L = 10\log_{10}\left(\dfrac{4\pi d}{\lambda}\right)^2\,\mathrm{dB}$ | 无线随 $d^2$ 衰减，慢于有线指数衰减 |
| 热噪声功率 | $P_n = kTB$；常温 $N(\mathrm{dBm}) = -174 + 10\log_{10} B$ | $290\,\mathrm{K}$ 下 $N_0 \approx -174\,\mathrm{dBm/Hz}$ |
| 再生中继器核心任务 | 均衡重整脉冲、提取定时时钟、采样判决再生 | 需折中失真补偿与前置放大器噪声放大 |
| 香农信道容量 | $C = B\log_2\left(1 + \dfrac{S}{N}\right)$ | $S/N$ 必须代入线性比值 |
