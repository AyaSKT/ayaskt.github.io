---
title: '7 排队论建模'
titleEn: 'Modelling with Queueing Theory'
description: '泊松到达过程的定义与推导，Kendall 记号，M/M/1 队列的平衡方程、吞吐量、Little 公式与平均时延，M/M/1/N 有限缓存队列的丢包率、吞吐量和时延，以及节点缓存的计算例题。'
order: 5
tocMaxDepth: 3
---

## 7-1 到达过程 The Arrival Process

### 7-1-1 排队论与通信网络 Queueing Theory and Networks

排队论很早就用于评估通信网络的性能。1917 年，丹麦数学家 Erlang 将其用于电话交换机设计，提出了著名的 Erlang-B 和 Erlang-C 公式。分组交换出现后，排队论在通信网络设计与分析中的地位更加重要，因为分组交换网络与排队网络之间存在天然的类比：每个节点的缓存就是一个队列，数据包就是排队等待服务的顾客。

对分组交换网络建模，首先要描述数据包进入系统的方式。当相邻到达间隔相互独立且服从同一指数分布时，可采用**泊松到达过程 Poisson Arrival Process**。

---

### 7-1-2 泊松过程的三条定义 Three Defining Statements

考虑时间区间 $[t, t+\Delta t]$，令 $\Delta t \to 0$。泊松到达过程由以下三条陈述定义：

1. 在 $\Delta t$ 内恰有一次到达的概率为

$$
P(\text{one arrival in }\Delta t) = \lambda\Delta t + o(\Delta t),
$$

其中 $\lambda\Delta t \ll 1$，$\lambda$ 是给定的比例常数。$o(\Delta t)$ 表示除以 $\Delta t$ 后仍趋于 $0$ 的高阶项，例如 $(\lambda\Delta t)^2$。

2. 在 $\Delta t$ 内没有到达的概率为

$$
P(\text{no arrivals in }\Delta t) = 1 - \lambda\Delta t + o(\Delta t).
$$

3. 到达过程具有**独立增量 Independent Increments**，互不重叠的时间区间内的到达次数相互独立。

由前两式可知，发生两次及以上到达的概率为 $o(\Delta t)$。忽略高阶项后，一次到达和无到达的概率分别近似为 $\lambda\Delta t$ 和 $1 - \lambda\Delta t$。

![](./attachments/lecture-7/poisson-arrivals.png)

---

### 7-1-3 由二项分布到泊松分布 From Binomial to Poisson

把一段较长的时间 $T$ 等分为 $n$ 个区间，每个长 $\Delta t = T/n$。忽略高阶项，把每个小区间近似为一次独立的伯努利试验。在这个近似下，$T$ 内恰有 $k$ 次到达的概率为

$$
P_n(k) = \binom{n}{k}(\lambda\Delta t)^k(1 - \lambda\Delta t)^{n-k},
\qquad
\binom{n}{k} = \frac{n!}{(n-k)!\,k!}.
$$

代入 $\Delta t = T/n$ 并整理：

$$
P_n(k) = \frac{(\lambda T)^k}{k!}\left(1 - \frac{\lambda T}{n}\right)^n \frac{n(n-1)\cdots(n-k+1)}{n^k}\left(1 - \frac{\lambda T}{n}\right)^{-k}.
$$

令 $n \to \infty$ 而 $k$ 保持不变，有

$$
\left(1 - \frac{\lambda T}{n}\right)^n \to e^{-\lambda T},
\qquad
\frac{n(n-1)\cdots(n-k+1)}{n^k} \to 1,
\qquad
\left(1 - \frac{\lambda T}{n}\right)^{-k} \to 1.
$$

由此得到**泊松分布 Poisson Distribution**，即时间 $T$ 内到达 $k$ 个数据包的概率：

$$
\boxed{
P(k) = \frac{(\lambda T)^k}{k!}e^{-\lambda T},
\qquad
k = 0, 1, 2, \ldots
}
$$

---

### 7-1-4 平均到达数 Mean Number of Arrivals

$$
\mathrm{E}[k] = \sum_{k=0}^{\infty} kP(k) = \lambda T e^{-\lambda T}\sum_{k=1}^{\infty}\frac{(\lambda T)^{k-1}}{(k-1)!}.
$$

由 $\sum_{k=1}^{\infty}(\lambda T)^{k-1}/(k-1)! = e^{\lambda T}$ 得

$$
\mathrm{E}[k] = \lambda T.
$$

参数 $\lambda$ 因此就是单位时间内的平均到达数，即**平均到达率 Mean Arrival Rate**。

## 7-2 Kendall 记号 Kendall's Notation

### 7-2-1 五个字段 Five Fields

排队系统通常用 **Kendall 记号 Kendall's Notation** 描述，由斜杠分隔的五个字段 a/b/c/d/e 组成。

| 字段 | 含义 | 取值 |
| --- | --- | --- |
| a | 到达过程 | M、D、G、Geo 等 |
| b | 服务过程 | 与 a 相同，但描述服务时间分布 |
| c | 服务台数 | 正整数或无穷 |
| d | 系统容量，即队列容量加服务台数 | 正整数 |
| e | 潜在顾客的最大数量 | 正整数 |

字段 a 和 b 的常用描述符如下：

- **M**：无记忆 Memoryless，到达间隔服从指数分布，即泊松到达过程；
- **D**：确定性 Deterministic，到达间隔为常数；
- **G**：一般分布 General，可以是任意到达过程；
- **Geo**：几何分布 Geometric，是指数到达间隔分布的离散对应。

d 和 e 常常省略，省略的字段默认为无穷。

---

### 7-2-2 记号示例 Examples

| 记号 | 含义 |
| --- | --- |
| M/M/1 | 泊松到达，指数服务时间，单服务台，容量无限，潜在顾客无限 |
| M/D/N/K | 泊松到达，确定（常数）服务时间，例如固定长度的数据包；$N$ 个服务台，容量为 $K$ 个顾客，潜在顾客无限 |
| Geo/D/1//N | 几何分布到达间隔，确定服务时间，单服务台，容量无限，最多 $N$ 个潜在顾客 |

Geo/D/1//N 中两个斜杠之间为空，表示第四个字段（容量）省略，取默认的无穷。

## 7-3 M/M/1 队列 The M/M/1 Queue

### 7-3-1 状态转移与平衡方程 State Transitions and Balance Equations

M/M/1 队列的到达服从速率为 $\lambda$ 的泊松过程，服务时间独立同分布，服从均值为 $1/\mu$ 的指数分布，并与到达过程独立。定义队列的状态为系统中的顾客数（数据包数）。

![](./attachments/lecture-7/mm1-queue-model.png)

在很短的 $\Delta t$ 内，忽略高阶项，状态 $0$ 以概率 $\lambda\Delta t$ 转到状态 $1$。在状态 $1$ 时，系统以概率 $\mu\Delta t$ 完成服务回到状态 $0$，以概率 $\lambda\Delta t$ 接纳新顾客进入状态 $2$。这种只能在相邻状态间转移的连续时间马尔可夫过程称为**生灭过程 Birth–Death Process**。

```mermaid
flowchart LR
  S0((0)) -- "λ" --> S1((1))
  S1 -- "μ" --> S0
  S1 -- "λ" --> S2((2))
  S2 -- "μ" --> S1
  S2 -- "λ" --> S3((…))
  S3 -- "μ" --> S2
```

平衡时，状态 $k$ 与 $k+1$ 之间向上和向下的概率流相等：

$$
\lambda\Delta t\,P(k) = \mu\Delta t\,P(k+1).
$$

两边的 $\Delta t$ 约去。记**流量强度 Traffic Intensity** $\rho = \lambda/\mu$，得

$$
P(k+1) = \rho P(k),
\qquad
k \ge 0.
$$

---

### 7-3-2 平衡分布 Equilibrium Distribution

依次代入 $k = 0, 1, \ldots$：

$$
P(1) = \rho P(0),
\qquad
P(2) = \rho P(1) = \rho^2 P(0),
\qquad
\ldots,
\qquad
P(k) = \rho^k P(0).
$$

概率之和为 $1$：

$$
\sum_{k=0}^{\infty}P(k) = P(0)\sum_{k=0}^{\infty}\rho^k = 1.
$$

当 $\rho < 1$ 时，无穷等比级数收敛，$\sum_{k=0}^{\infty}\rho^k = 1/(1-\rho)$，于是 $P(0) = 1 - \rho$，代回得到 M/M/1 队列系统内容的**平衡分布 Equilibrium Distribution**：

$$
\boxed{
P(k) = \rho^k(1 - \rho),
\qquad
k \ge 0.
}
$$

$\rho < 1$ 是队列稳定的条件。到达率超过服务率时，队列会无限增长。

---

### 7-3-3 平均吞吐量 Mean Throughput

**平均吞吐量 Mean Throughput** 定义为单位时间内通过系统的平均顾客数，这一定义适用于任何系统。M/M/1 队列只要非空，服务台就以速率 $\mu$ 工作，因此

$$
S = \mu\left[1 - P(0)\right] = \mu\rho = \lambda.
$$

数据包离开系统的速率等于到达速率。无限缓存不会丢包，进入系统的包最终都会离开。

---

### 7-3-4 Little 公式与平均时延 Little's Result and Mean Delay

**平均系统时延 Mean System Delay** $W$ 定义为顾客从进入到离开系统所经历的平均时间，单位是时间单位。时延通常借助 **Little 公式 Little's Result** 间接计算：系统中的平均顾客数 $L$ 等于平均系统时延与平均吞吐量的乘积，

$$
\boxed{L = \lambda W.}
$$

M/M/1 队列的平均系统内容为

$$
L = \sum_{k=0}^{\infty}kP(k) = \rho(1-\rho)\sum_{k=1}^{\infty}k\rho^{k-1}.
$$

$\rho < 1$ 时，算术–几何级数 $\sum_{k=1}^{\infty}k\rho^{k-1} = 1/(1-\rho)^2$，故

$$
L = \frac{\rho}{1-\rho}.
$$

再由 Little 公式得到平均时延：

$$
\boxed{
W = \frac{L}{\lambda} = \frac{1}{\lambda}\cdot\frac{\rho}{1-\rho} = \frac{1}{\mu - \lambda}.
}
$$

第 5–6 讲用这一结果说明了静态 FDM 的时延，取服务率为 $\mu C$ 即得 $T = 1/(\mu C - \lambda)$。

:::stem[L7-E1]
M/M/1 队列的到达率为 $\lambda$，服务率为 $\mu$。到达率保持不变时：

1. 服务率应提高多少，才能使平均时延减半？
2. 服务率应提高多少，才能使平均时延降到原来的 $25\%$？
:::

:::solution
设原服务率为 $\mu_1$，原时延 $W_1 = 1/(\mu_1 - \lambda)$；新服务率为 $\mu_2$，新时延 $W_2 = 1/(\mu_2 - \lambda)$。

1. 令 $W_2 = W_1/2$：

$$
\frac{1}{\mu_2 - \lambda} = \frac{1}{2(\mu_1 - \lambda)}
\quad\Longrightarrow\quad
\mu_2 = 2\mu_1 - \lambda,
\qquad
\mu_2 - \mu_1 = \mu_1 - \lambda.
$$

2. 令 $W_2 = W_1/4$：

$$
4\mu_1 - 4\lambda = \mu_2 - \lambda
\quad\Longrightarrow\quad
\mu_2 = 4\mu_1 - 3\lambda,
\qquad
\mu_2 - \mu_1 = 3(\mu_1 - \lambda).
$$

时延只取决于余量 $\mu - \lambda$。把时延降为原来的 $1/m$，需要把余量放大到 $m$ 倍，服务率的增量为 $(m-1)(\mu_1 - \lambda)$。
:::

## 7-4 M/M/1/N 队列 The M/M/1/N Queue

### 7-4-1 平衡分布 Equilibrium Distribution

**M/M/1/N 队列**与 M/M/1 队列相同，只是系统容量有限，最多容纳 $N$ 个顾客，状态只有 $0$ 到 $N$。平衡方程两侧的 $\Delta t$ 会约去，因此连续时间马尔可夫过程的状态图通常直接用速率而非概率标注转移。

![](./attachments/lecture-7/mm1n-state-diagram.svg)

平衡方程的解法与 M/M/1 相同：

$$
P(k) = \rho^k P(0),
\qquad
0 \le k \le N.
$$

区别在于 $P(0)$ 由有限项之和确定：

$$
P(0)\sum_{k=0}^{N}\rho^k = 1
\quad\Longrightarrow\quad
P(0)\frac{1-\rho^{N+1}}{1-\rho} = 1\ (\rho \ne 1),
\qquad
P(0)(N+1) = 1\ (\rho = 1).
$$

因此

$$
P(k) =
\begin{cases}
\rho^k\dfrac{1-\rho}{1-\rho^{N+1}}, & \rho \ne 1,\\[2ex]
\dfrac{1}{N+1}, & \rho = 1,
\end{cases}
\qquad
0 \le k \le N.
$$

有限容量下 $\rho \ge 1$ 时也存在平衡分布，多出的到达会被丢弃。

---

### 7-4-2 丢包率 Probability of Packet Loss

**丢包率 Probability of Packet Loss** $P_L$ 定义为到达的数据包遇到满缓存的概率。泊松到达看到的系统状态与时间平均相同，因此

$$
\boxed{
P_L = P(N) =
\begin{cases}
\dfrac{\rho^N(1-\rho)}{1-\rho^{N+1}}, & \rho \ne 1,\\[2ex]
\dfrac{1}{N+1}, & \rho = 1.
\end{cases}
}
$$

$\rho$ 趋于无穷时 $P_L$ 渐近于 $1$。$\rho$ 超过 $1$ 后到达率大于服务率，丢包率迅速上升，这一区域称为**拥塞区 Region of Congestion**。

---

### 7-4-3 吞吐量与时延 Throughput and Delay

$1 - P_L$ 是被接纳的到达包所占的比例，吞吐量因此为

$$
S = \lambda(1 - P_L).
$$

有限缓存系统计算时延时，Little 公式中的 $\lambda$ 要换成 $S$：

$$
L = SW.
$$

先求平均系统人数 $L$，再除以吞吐量得到被接纳数据包的平均时延。当 $\rho \ne 1$ 时，

$$
W = \frac{L}{S} = \frac{1}{S}\sum_{k=0}^{N}kP(k) = \frac{1}{S}\cdot\frac{1-\rho}{1-\rho^{N+1}}\sum_{k=1}^{N}k\rho^k.
$$

利用有限算术–几何级数求和，得到

$$
\boxed{
W = \frac{\rho\left\{1 - \left[1 + N(1-\rho)\right]\rho^N\right\}}{S(1-\rho)(1-\rho^{N+1})}.
}
$$

当 $\rho = 1$ 时，状态 $0$ 到 $N$ 等概率，故 $L=N/2$，$S=\lambda N/(N+1)$，平均时延为

$$
W = \frac{N+1}{2\lambda}.
$$

:::note[系统容量 N 的取法]
题目给出的“缓存能容纳 9 个包”指队列容量。服务台中还有一个正在发送的包，系统容量 $N = 9 + 1 = 10$。
:::

:::stem[L7-E2]
分组交换网络中某节点的缓存可建模为 M/M/1/N 队列。到达率为 $2000$ 包/秒，平均包长 $1000$ 比特，信道速率 $2.5\,\mathrm{Mbit/s}$，缓存可容纳 $9$ 个平均长度的包。求丢包率和通过该节点的平均时延。
:::

:::solution
服务率与流量强度：

$$
\mu = \frac{2.5\times10^6}{1000} = 2500\ \text{包/秒},
\qquad
\rho = \frac{2000}{2500} = 0.8,
\qquad
N = 10.
$$

$\rho^{10} = 0.1074$，$\rho^{11} = 0.0859$。丢包率：

$$
P_L = \frac{0.8^{10}\times0.2}{1 - 0.8^{11}} = \frac{0.02147}{0.9141} = 0.0235.
$$

吞吐量：

$$
S = 2000\times(1 - 0.0235) = 1953\ \text{包/秒}.
$$

时延公式的分子：

$$
0.8\times\left\{1 - \left[1 + 10\times0.2\right]\times0.1074\right\} = 0.8\times0.6779 = 0.5423,
$$

故

$$
W = \frac{0.5423}{1953\times0.2\times0.9141} = \frac{0.5423}{357.0} = 1.52\,\mathrm{ms}.
$$

对应的平均系统人数 $L = SW = 1953\times1.52\times10^{-3} \approx 2.97$ 个包。
:::

:::stem[L7-E3]
传感器节点的缓存可建模为 M/M/1/N 队列。到达率为 $1000$ 包/秒，平均包长 $1000$ 比特，信道速率 $1.25\,\mathrm{Mbps}$，缓存可容纳 $9$ 个平均长度的包。求阻塞概率、每秒承载的流量（系统吞吐量）和平均时延。
:::

:::solution
$$
\mu = \frac{1.25\times10^6}{1000} = 1250\ \text{包/秒},
\qquad
\rho = \frac{1000}{1250} = 0.8,
\qquad
N = 10.
$$

阻塞概率与 L7-E2 相同，只取决于 $\rho$ 和 $N$：

$$
P_L = \frac{0.8^{10}\times0.2}{1 - 0.8^{11}} = 0.0235.
$$

系统吞吐量：

$$
S = 1000\times(1 - 0.0235) = 976.5\ \text{包/秒}.
$$

平均时延：

$$
W \approx \frac{0.5423}{976.5\times0.2\times0.9141} \approx 3.038\,\mathrm{ms}.
$$

$\rho$ 和 $N$ 不变时 $P_L$ 和 $L$ 都不变，速率减半使吞吐量减半，时延翻倍。
:::

## 7-5 本讲小结 Summary

| 内容 | 公式 / 结论 | 备注 |
| --- | --- | --- |
| 泊松分布 | $P(k) = (\lambda T)^k e^{-\lambda T}/k!$，$\mathrm{E}[k] = \lambda T$ | 到达间隔为指数分布 |
| Kendall 记号 | a/b/c/d/e | 省略的 d、e 默认无穷 |
| M/M/1 分布 | $P(k) = \rho^k(1-\rho)$ | 需 $\rho = \lambda/\mu < 1$ |
| M/M/1 性能 | $S = \lambda$，$L = \rho/(1-\rho)$，$W = 1/(\mu - \lambda)$ | Little 公式 $L = \lambda W$ |
| 时延缩减 | 时延降为 $1/m$，需 $\mu_2 - \mu_1 = (m-1)(\mu_1 - \lambda)$ | 只取决于余量 $\mu - \lambda$ |
| M/M/1/N 丢包 | $P_L = \rho^N(1-\rho)/(1-\rho^{N+1})$ | $\rho = 1$ 时为 $1/(N+1)$ |
| M/M/1/N 性能 | $S = \lambda(1 - P_L)$，$L = SW$ | $N$ 为缓存加服务台 |
