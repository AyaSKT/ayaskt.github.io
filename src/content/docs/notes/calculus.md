---
title: 微积分笔记
description: 从泰勒余项与牛顿-莱布尼茨公式出发，推导高斯积分，并解释雅可比行列式与场论算子。
section: notes
category: 数学基础
order: 2
badge: KaTeX
updatedAt: 2026-12-15
math: true
---

## 泰勒展开与余项

多项式是最容易计算的函数，泰勒展开把光滑函数在一点附近换成多项式，代价是一个余项。写成一阶到 $n$ 阶都成立的统一形式：

$$
f(x) = \sum_{k=0}^{n}\frac{f^{(k)}(x_0)}{k!}(x-x_0)^k + R_n(x)
$$

余项的大小决定这个替换能不能用。拉格朗日余项把误差写成一个额外的高阶项，其中 $\xi$ 位于 $x_0$ 与 $x$ 之间：

$$
R_n(x) = \frac{f^{(n+1)}(\xi)}{(n+1)!}(x-x_0)^{n+1}
$$

:::theorem[带拉格朗日余项的泰勒定理]
设 $f$ 在包含 $x_0$ 与 $x$ 的闭区间上有 $n+1$ 阶连续导数。则存在 $\xi$ 位于 $x_0$ 与 $x$ 之间，使上式成立。
:::

:::proof
固定 $x$ 并构造函数

$$
g(t) = f(x) - \sum_{k=0}^{n}\frac{f^{(k)}(t)}{k!}(x-t)^k - M(x-t)^{n+1},
$$

其中 $M$ 取为使 $g(x_0) = 0$ 的值。由构造 $g(x) = 0$ 且 $g'(t) = -\frac{f^{(n+1)}(t)}{n!}(x-t)^n + (n+1)M(x-t)^n$。对 $g$ 在 $[x_0,x]$ 上用罗尔定理，得到驻点 $\xi$；代入 $g'(\xi)=0$ 解出 $M = \frac{f^{(n+1)}(\xi)}{(n+1)!}$，即得所需余项。
:::

余项给出的实用信息是误差界：若在区间上 $\lvert f^{(n+1)}\rvert \le M$，则 $\lvert R_n(x)\rvert \le \frac{M}{(n+1)!}\lvert x-x_0\rvert^{n+1}$。计算 $e^{0.1}$ 时取到三阶，误差不超过 $\frac{e^{0.1}}{4!}\times 10^{-4} \approx 4.6\times 10^{-6}$；浮点库里 `exp` 在小区间上用多项式逼近，依据正是这个界。

## 牛顿-莱布尼茨公式

积分与导数互为逆运算，最直接的表达是：连续函数 $f$ 的任意原函数 $F$ 都能把定积分算成端点值之差。

$$
\int_a^b f(x)\dd x = F(b) - F(a), \qquad F' = f
$$

推导不需要高级工具，只需要分割与中值定理。把 $[a,b]$ 分成 $n$ 段 $a=x_0<x_1<\cdots<x_n=b$，对 $F$ 逐段用拉格朗日中值定理：

$$
F(b) - F(a) = \sum_{i=1}^{n}\bigl(F(x_i) - F(x_{i-1})\bigr) = \sum_{i=1}^{n} f(\xi_i)(x_i - x_{i-1})
$$

右端正是 $f$ 的一个黎曼和，取极限即得公式。反向结论同样重要：若定义 $\Phi(x) = \int_a^x f(t)\dd t$，则 $\Phi'(x) = f(x)$，这说明连续函数一定有原函数。

两个常见失效点值得记住：被积函数在区间内无界（例如 $\int_0^1 x^{-1}\dd x$）时不能直接套用公式；原函数在区间内不连续时，公式需要按分段点拆开。

## 高斯积分与极坐标换元

高斯积分 $\int_{-\infty}^{+\infty} e^{-x^2}\dd x$ 没有初等原函数，但它的平方可以。把两个独立的一元积分相乘，合并为平面上的二重积分：

$$
I^2 = \left(\int_{-\infty}^{+\infty} e^{-x^2}\dd x\right)\left(\int_{-\infty}^{+\infty} e^{-y^2}\dd y\right)
= \iint_{\R^2} e^{-(x^2+y^2)}\dd x\dd y
$$

右边出现 $x^2+y^2$，提示使用极坐标 $x = r\cos\theta$、$y = r\sin\theta$。关键在于面积元素也要换：

$$
\dd x\dd y = \left\lvert\det
\begin{pmatrix}
\partial x/\partial r & \partial x/\partial\theta \\
\partial y/\partial r & \partial y/\partial\theta
\end{pmatrix}\right\rvert \dd r\dd\theta
= \left\lvert\det\begin{pmatrix} \cos\theta & -r\sin\theta \\ \sin\theta & r\cos\theta \end{pmatrix}\right\rvert \dd r\dd\theta
= r\dd r\dd\theta
$$

行列式展开得 $r\cos^2\theta + r\sin^2\theta = r$，这个 $r$ 不是笔误：半径越大，同样的 $\dd r\dd\theta$ 对应的真实面积越大，所以被积函数要额外乘 $r$。代入后积分立刻分离：

$$
I^2 = \int_0^{2\pi}\int_0^{+\infty} e^{-r^2}\,r\dd r\dd\theta
= 2\pi\cdot\left[-\frac{1}{2}e^{-r^2}\right]_0^{+\infty}
= \pi
$$

于是 $I = \sqrt{\pi}$。整个推导只用到两件事：直角坐标到极坐标的双射（除原点外处处成立）与雅可比行列式给出的面积伸缩因子。

:::note
最常见的两处错误：把面积元直接写成 $\dd r\dd\theta$ 而漏掉因子 $r$，以及把角度区间写成 $[0,\pi]$ 只覆盖上半平面。前者会让内层积分退化为 $\int e^{-r^2}\dd r$，无法用初等函数求出；后者少算一半面积。另有一个有用的推论：把 $x$ 换成 $x/\sqrt{2}$ 可得 $\int_{-\infty}^{+\infty} e^{-x^2/2}\dd x = \sqrt{2\pi}$，这正是标准正态密度的归一化常数。
:::

## 梯度、散度与旋度

三个算子分别把标量场与向量场互相转换。设 $f$ 为标量场、$F=(F_1,\ldots,F_n)$ 为向量场：

$$
\nabla f = \left(\partial_1 f,\ldots,\partial_n f\right),
\qquad
\nabla\cdot F = \sum_{i=1}^{n}\partial_i F_i,
\qquad
\nabla\times F = \left(\partial_2F_3-\partial_3F_2,\ \partial_3F_1-\partial_1F_3,\ \partial_1F_2-\partial_2F_1\right)
$$

三者的几何含义分别是“最陡上升方向”“源的净流出密度”“局部旋转强度”。两个恒等式把它们串起来：$\nabla\times(\nabla f) = 0$（梯度场无旋）、$\nabla\cdot(\nabla\times F) = 0$（旋度场无散）。它们的证明只是二阶偏导可交换，但结论支撑了整个势论——无旋场才可能写成某个标量场的梯度。

散度定理与斯托克斯定理把这些局部量与边界积分联系起来：$\int_\Omega \nabla\cdot F\dd V = \int_{\partial\Omega} F\cdot n\dd S$。数值上，网格上的散度用中心差分近似，而旋度需要交错网格才能避免棋盘振荡，这也是流体求解器选择 MAC 网格的原因。

## 雅可比行列式与变量替换

把上面的极坐标推导抽象成一般结论。设 $(u,v)\mapsto(x(u,v),y(u,v))$ 是区域 $D'$ 到 $D$ 的光滑可逆映射，则

$$
\iint_D f(x,y)\dd x\dd y = \iint_{D'} f\bigl(x(u,v), y(u,v)\bigr)\,\lvert J(u,v)\rvert \dd u\dd v
$$

其中 $J$ 是映射的雅可比行列式。绝对值不可省：它保证面积伸缩因子非负，同时提醒我们换元可能翻转定向。在 $\R^n$ 中同样成立，只是行列式换成 $n\times n$ 矩阵：

$$
J(u) = \det\left(\frac{\partial x_i}{\partial u_j}\right)_{1\le i,j\le n}
$$

一维情形 $J = \varphi'(t)$，公式退化为 $\int f(x)\dd x = \int f(\varphi(t))\lvert\varphi'(t)\rvert\dd t$，与本科教材中的定积分换元完全一致。三维球坐标的 $J = \rho^2\sin\varphi$，正是重积分里那个“额外因子”的来源。

实际计算时有两条纪律：先写出映射与 $J$，再确定新区域的边界；两件事都做完再代公式。若映射不是全局一一的（例如极坐标在原点退化），需要把区域切分成若干块，让每块上映射可逆——这也是上面推导中“除原点外”这一说明的必要性。
