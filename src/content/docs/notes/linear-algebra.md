---
title: 线性代数笔记
description: 从线性无关与基出发，用分块矩阵和正交投影推导最小二乘、QR 分解与谱定理。
section: notes
category: 数学基础
order: 1
badge: KaTeX
updatedAt: 2026-12-15
math: true
---

## 线性无关、基与维数

设 $V$ 是 $\R$ 上的向量空间，$v_1,\ldots,v_k\in V$。若方程 $a_1v_1+\cdots+a_kv_k=0$ 只有 $a_1=\cdots=a_k=0$ 这一组解，则称这组向量线性无关；否则存在非平凡关系，其中某个向量可以写成其余向量的线性组合。

一组既线性无关又能张成 $V$ 的向量称为基，基中向量的个数称为维数，它不依赖基的选择。这个不变量给出了子空间维数公式：

$$
\dim(U + W) = \dim U + \dim W - \dim(U \cap W)
$$

理解它的方式是把 $U+W$ 的基“拼”起来：$U$ 的基与 $W$ 的基合并后张成 $U+W$，重复计数恰好是交集 $U\cap W$ 的维数。另一个常用事实是坐标的唯一性——若 $v_1,\ldots,v_n$ 是基，任何 $x$ 的坐标 $(a_1,\ldots,a_n)$ 都是唯一的，这正是把抽象向量等同于 $\R^n$ 中数组的依据。

## 分块矩阵乘法

把矩阵按行、列切成块，只要“内侧”尺寸匹配，乘法规则与普通矩阵完全一致。设 $A_{ij}$ 的列数与 $B_{jk}$ 的行数相同：

$$
\begin{bmatrix} A_{11} & A_{12} \\ A_{21} & A_{22} \end{bmatrix}
\begin{bmatrix} B_{11} & B_{12} \\ B_{21} & B_{22} \end{bmatrix}
=
\begin{bmatrix}
A_{11}B_{11} + A_{12}B_{21} & A_{11}B_{12} + A_{12}B_{22} \\
A_{21}B_{11} + A_{22}B_{21} & A_{21}B_{12} + A_{22}B_{22}
\end{bmatrix}
$$

分块的价值在于把“大矩阵乘法”拆成若干个子问题：Strassen 算法把它变成 7 次子块乘法加 18 次加法，突破 $O(n^3)$ 的朴素界；数值线性代数则用分块把矩阵切成适配缓存的瓦片，让同一个 kernel 反复命中 L2。它同时提醒“分块不等于标量”：若 $A$、$D$ 与 Schur 补 $S = A - BD^{-1}C$ 都可逆，分块逆的右上块是 $-S^{-1}BD^{-1}$，把顺序换成 $BD^{-1}S^{-1}$ 就错了。

## 正交投影与 $P^2 = P$

设 $A\in\R^{m\times n}$ 列满秩，$\mathcal{C}(A)$ 是其列空间。把 $b$ 投影到 $\mathcal{C}(A)$ 上的矩阵是

$$
P = A(A^\top A)^{-1}A^\top
$$

它同时满足两个恒等式：$P^2 = P$ 与 $P^\top = P$。前者来自中间项 $(A^\top A)^{-1}(A^\top A)$ 相消，后者来自转置后各项位置互换——幂等与对称正是“正交投影”区别于一般投影的全部内容。

投影把空间分成两个互相正交的部分。对任意 $b$：

$$
b = \underbrace{Pb}_{\in\,\mathcal{C}(A)} + \underbrace{(I - P)b}_{\in\,\mathcal{N}(A^\top)}
$$

两项的内积为 $(Pb)^\top(I-P)b = b^\top P^\top(I-P)b = b^\top(P - P^2)b = 0$。残差落在 $A^\top$ 的零空间里，也就是与每一列都正交，这正是下一节最小二乘的几何来源。分块形式下幂等性同样直观：取 $P = \begin{bmatrix} I_r & 0 \\ 0 & 0 \end{bmatrix}$，它保留前 $r$ 个坐标、把其余坐标清零，平方与转置后都不变。

## 法方程与最小二乘

当 $Ax = b$ 无解时，最小二乘寻找使残差范数最小的 $x$。把目标函数展开并对 $x$ 求梯度：

$$
\begin{aligned}
\lVert Ax - b \rVert_2^2
&= x^\top A^\top A x - 2b^\top A x + b^\top b, \\
\nabla_x \lVert Ax - b \rVert_2^2
&= 2A^\top A x - 2A^\top b, \\
A^\top A x &= A^\top b .
\end{aligned}
$$

第三行就是法方程：梯度为零等价于 $A^\top(b - Ax) = 0$，即残差与列空间正交，与上一节的投影条件完全一致。$A$ 列满秩时 $A^\top A$ 正定可逆，解唯一，且 $\hat x = (A^\top A)^{-1}A^\top b$。

法方程的代价是条件数平方：若 $A$ 的条件数为 $\kappa$，则 $A^\top A$ 的条件数为 $\kappa^2$。数据接近共线时这一步会显著放大舍入误差，所以工程上更常用 QR 或 SVD；加权最小二乘则把目标改为 $\lVert W(Ax-b)\rVert_2$，法方程相应变成 $A^\top W^\top W A x = A^\top W^\top W b$。

## Gram-Schmidt 与 QR 分解

Gram-Schmidt 把一组线性无关的列向量逐个正交化，第 $k$ 步先减掉在已有正交方向上的投影，再单位化：

$$
q_k = \frac{v_k - \sum_{j=1}^{k-1}\langle v_k, q_j\rangle\, q_j}{\left\lVert v_k - \sum_{j=1}^{k-1}\langle v_k, q_j\rangle\, q_j\right\rVert_2}
$$

把系数记成 $r_{jk} = \langle v_k, q_j\rangle$、$r_{kk} = \lVert v_k - \sum_{j<k} r_{jk}q_j\rVert_2$，就得到 $A = QR$，其中 $Q$ 的列标准正交、$R$ 为上三角。由于 $Q$ 保持长度，最小二乘问题化为

$$
\lVert Ax - b\rVert_2 = \lVert QRx - b\rVert_2 = \lVert Rx - Q^\top b\rVert_2
$$

于是只需回代求解上三角方程，避免了显式形成 $A^\top A$。下面两段实现都是朴素 Gram-Schmidt，会逐步损失正交性；生产代码应直接调用 `numpy.linalg.qr` 或 `LinearAlgebra.qr`，它们默认使用 Householder 反射。

:::code-group
```python title="python · numpy"
import numpy as np

def gram_schmidt(A: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    m, n = A.shape
    Q, R = np.zeros((m, n)), np.zeros((n, n))
    for k in range(n):
        v = A[:, k].copy()
        for j in range(k):
            R[j, k] = Q[:, j] @ A[:, k]
            v = v - R[j, k] * Q[:, j]
        R[k, k] = np.linalg.norm(v)
        Q[:, k] = v / R[k, k]
    return Q, R
```
```julia title="julia · LinearAlgebra"
using LinearAlgebra

function gram_schmidt(A::Matrix{Float64})
    m, n = size(A)
    Q, R = zeros(m, n), zeros(n, n)
    for k in 1:n
        v = copy(A[:, k])
        for j in 1:k-1
            R[j, k] = dot(Q[:, j], A[:, k])
            v .-= R[j, k] .* Q[:, j]
        end
        R[k, k] = norm(v)
        Q[:, k] = v ./ R[k, k]
    end
    return Q, R
end
```
:::

## 实对称矩阵的谱定理 {#spectral-theorem}

实对称矩阵的特征值全为实数，且不同特征值对应的特征向量自动正交：若 $Aq_1=\lambda_1q_1$、$Aq_2=\lambda_2q_2$，则

$$
\lambda_1\langle q_1,q_2\rangle = \langle Aq_1,q_2\rangle = \langle q_1,Aq_2\rangle = \lambda_2\langle q_1,q_2\rangle
$$

当 $\lambda_1\ne\lambda_2$ 时只能有 $\langle q_1,q_2\rangle = 0$。把这一事实推到极端，就是谱定理：

:::theorem[谱定理]
设 $A\in\R^{n\times n}$ 且 $A^\top = A$。则存在正交矩阵 $Q$（$Q^\top Q = I$）与对角矩阵 $\Lambda = \operatorname{diag}(\lambda_1,\ldots,\lambda_n)$，使得

$$
A = Q\Lambda Q^\top .
$$
:::

:::proof[正交对角化证明]
先证存在实特征值。$A$ 在紧集 $\lVert x\rVert_2 = 1$ 上取得二次型 $x^\top A x$ 的最大值 $\lambda$，设取到点 $q$。由 Lagrange 乘子条件，$2Aq = 2\lambda q$，即 $Aq = \lambda q$，且 $1 = q^\top q$ 给出 $\lambda = q^\top A q$ 为实数。

再证可以把 $q$ 扩展成整组基。取特征空间 $E_\lambda$，对任意 $y\in E_\lambda^\perp$ 有 $\langle Ay, q\rangle = \langle y, Aq\rangle = \lambda\langle y,q\rangle = 0$，故 $E_\lambda^\perp$ 在 $A$ 下不变。把 $A$ 限制在 $E_\lambda^\perp$ 上仍是实对称算子，对其维数归纳即得一组正交特征基。把各特征空间的标准正交基按列拼成 $Q$，则 $Q^\top AQ = \Lambda$，展开即 $A = Q\Lambda Q^\top$。
:::

谱分解可以写成秩一矩阵的加权和：

$$
A = \sum_{i=1}^{n}\lambda_i q_i q_i^\top
$$

每个 $q_iq_i^\top$ 都是到一维子空间的投影，权重为特征值。由此可以直接读出三件事：$A$ 的秩等于非零特征值的个数、$\operatorname{tr}A = \sum\lambda_i$、以及 $A$ 正定当且仅当全部 $\lambda_i > 0$。这也是 PCA 与谱聚类只需要一次特征分解的原因——矩阵的全部几何信息都藏在这组正交方向上。

### 与概率论的衔接

::: theorem 谱定理（概率论形式）
设 $\Sigma$ 是实对称的协方差矩阵，则存在正交矩阵 $Q$ 与对角矩阵 $\Lambda = \operatorname{diag}(\lambda_1,\ldots,\lambda_n)$，使得 $\Sigma = Q\Lambda Q^\top$，且每个 $\lambda_i \ge 0$ 就是第 $i$ 个主成分方向上的方差。
:::

这段结论与上文的 [谱定理](#spectral-theorem) 是同一个命题：协方差矩阵实对称，因此可以正交对角化；特征向量给出主成分方向，特征值给出该方向上的方差。把 $\Sigma$ 换回任意实对称矩阵 $A$，推导一字不改。更细的概率推导见 [概率论笔记](./probability.md) 的多元高斯与协方差矩阵一节。

