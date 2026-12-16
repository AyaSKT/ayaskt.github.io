---
title: 概率论笔记
description: 贝叶斯共轭先验、多元高斯与协方差二次型、香农熵，以及 KL 散度非负性的完整证明。
section: notes
category: 概率与统计
order: 3
badge: KaTeX
updatedAt: 2026-12-15
math: true
---

## 贝叶斯推断与共轭先验

贝叶斯推断把未知参数 $\theta$ 当作随机变量，用先验表达已有信念，用似然吸收数据，再用归一化常数得到后验：

$$
p(\theta\mid x) = \frac{p(x\mid\theta)\,p(\theta)}{p(x)},
\qquad p(x) = \int p(x\mid\theta)\,p(\theta)\dd\theta
$$

分母通常没有解析形式，因此实际做法是只保留与 $\theta$ 有关的部分：$p(\theta\mid x)\propto p(x\mid\theta)p(\theta)$。若后验与先验属于同一分布族，就称先验是共轭的——共轭不是数学上的巧合，而是建模时刻意挑选先验的结果，让在线更新只需要改两个参数。

以抛一枚未知偏置的硬币为例。先验取 $\mathrm{Beta}(\alpha,\beta)$，观测到 $k$ 次正面、$n-k$ 次反面后：

$$
p(\theta\mid x) \propto \theta^{\alpha+k-1}(1-\theta)^{\beta+n-k-1}
\;\Longrightarrow\;
\theta\mid x \sim \mathrm{Beta}(\alpha+k,\ \beta+n-k)
$$

指数上的加法解释了共轭的全部机制：似然里的 $k$ 与 $n-k$ 直接加到先验的两个参数上，后验因此总是 Beta。均值随数据移动：后验均值是 $\frac{\alpha+k}{\alpha+\beta+n}$，介于先验均值与观测频率之间；当 $n\to\infty$ 时先验的影响消失。类别分布对应 Dirichlet 先验，结论完全平行——每次观测给对应分量加一。

## 多元高斯与协方差矩阵

$d$ 维高斯分布由均值 $\mu$ 与协方差 $\Sigma$ 完全确定，$\Sigma$ 必须对称正定：

$$
p(x) = \frac{1}{(2\pi)^{d/2}\lvert\Sigma\rvert^{1/2}}
\exp\left(-\frac{1}{2}(x-\mu)^\top\Sigma^{-1}(x-\mu)\right)
$$

理解这个密度的关键是协方差矩阵的谱分解。取 $\Sigma = U\Lambda U^\top$，令 $y = U^\top(x-\mu)$，则二次型变成对角形式：

$$
(x-\mu)^\top\Sigma^{-1}(x-\mu) = \sum_{i=1}^{d}\frac{y_i^2}{\lambda_i}
$$

于是高斯的等密度面是一组椭球，主轴方向为 $U$ 的列、半轴长度为 $\sqrt{\lambda_i}$：特征值越大，该方向越“松”，概率质量铺得越开。这也解释了为什么 $\Sigma$ 奇异时密度不存在——某个方向的半轴长为零，质量被压在一个低维子空间上。

协方差矩阵还编码了条件结构。把变量分成两块，条件分布仍是高斯：

$$
\mu_{1\mid 2} = \mu_1 + \Sigma_{12}\Sigma_{22}^{-1}(x_2-\mu_2),
\qquad
\Sigma_{1\mid 2} = \Sigma_{11} - \Sigma_{12}\Sigma_{22}^{-1}\Sigma_{21}
$$

条件协方差的表达式正是 Schur 补，与线性代数中分块求逆的形式一致；条件均值则是对 $x_2$ 的线性回归，回归系数恰为 $\Sigma_{12}\Sigma_{22}^{-1}$。这就是“高斯下的条件期望是线性函数”的准确含义。

## 香农熵

熵度量一个分布的不确定性，也就是编码该分布所需的最短平均码长：

$$
H(p) = -\sum_{x} p(x)\log p(x)
$$

当对数以 2 为底时单位是 bit，以 $e$ 为底时是 nat。离散分布中，支撑集大小为 $k$ 的均匀分布取到最大熵 $\log k$；这一结论由 Jensen 不等式给出，也正是“无信息先验”在离散情形取均匀分布的理由。

连续情形需要单独定义微分熵 $h(p) = -\int p\log p\dd x$，它可以是负数，也不能直接解释为码长。高斯的微分熵有闭式：

$$
h(\mathcal{N}(\mu,\Sigma)) = \frac{1}{2}\log\left((2\pi e)^{d}\lvert\Sigma\rvert\right)
$$

在给定协方差的所有分布中，高斯使微分熵最大。这条极值性质是最大熵原理的经典用例：只知道一二阶矩时，最“不武断”的选择就是高斯。

## KL 散度与 Gibbs 不等式

KL 散度度量用一个分布 $q$ 近似真实分布 $p$ 时多付出的代价：

$$
D_{\mathrm{KL}}(p\Vert q) = \sum_{x} p(x)\log\frac{p(x)}{q(x)}
$$

它非负，但不是距离：既不满足三角不等式，也不对称。非负性是信息论里最常用的一条不等式：

:::theorem[Gibbs 不等式]
设 $p,q$ 是同一离散支撑集上的概率分布，且 $q(x)>0$ 在所有 $p(x)>0$ 处成立。则 $D_{\mathrm{KL}}(p\Vert q)\ge 0$，等号成立当且仅当 $p=q$。
:::

:::proof
利用 $\log t \le t-1$（等号仅在 $t=1$ 处成立），取 $t = q(x)/p(x)$：

$$
\begin{aligned}
-D_{\mathrm{KL}}(p\Vert q)
&= \sum_{x} p(x)\log\frac{q(x)}{p(x)} \\
&\le \sum_{x} p(x)\left(\frac{q(x)}{p(x)} - 1\right) \\
&= \sum_{x} q(x) - \sum_{x} p(x) = 1 - 1 = 0 .
\end{aligned}
$$

两处求和都等于 1，故 $D_{\mathrm{KL}}(p\Vert q)\ge 0$。等号要求 $q(x)/p(x)=1$ 对所有满足 $p(x)>0$ 的 $x$ 成立，即 $p=q$。
:::

这条不等式直接支撑了变分推断：对数边际似然可分解为 $\log p(x) = \mathcal{L}(q) + D_{\mathrm{KL}}(q\Vert p(\cdot\mid x))$，第二项非负，因此最大化下界 $\mathcal{L}(q)$ 就是在最小化与真实后验的差距。它也解释了最大似然估计为何等价于最小化经验分布与模型分布之间的 KL 散度。

## 贝叶斯网络

贝叶斯网络用有向无环图把联合分布分解成局部条件分布的乘积，每条边表示“直接影响”，缺席的边表示条件独立。

```mermaid
graph LR
  G["基因 G"] --> C["肺癌 C"]
  S["吸烟 S"] --> C
  S --> B["支气管炎 B"]
  C --> X["咳嗽 X"]
  B --> X
```

图对应的分解是 $p(S,G,C,B,X) = p(S)p(G)p(C\mid S,G)p(B\mid S)p(X\mid C,B)$。注意 $C$ 有两个父节点，所以它的条件分布是三维表格；而 $X$ 只依赖 $C$ 与 $B$，一旦这两个变量确定，它与 $S$、$G$ 条件独立。

这张图也说明了“相关不等于因果”的图论版本：$S$ 与 $G$ 之间没有边，但如果只对 $C$ 做条件，两者会呈现相关性（对撞点导致的解释消除）。在实际建模中，边的方向来自假设而非数据，同一组条件独立关系往往可以由多个不同方向的图表达，选择哪一个必须由领域知识决定。
