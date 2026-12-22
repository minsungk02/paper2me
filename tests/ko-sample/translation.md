---
title_ko: EchoMatch: 소리와 문장 짝짓기
title_en: EchoMatch: Matching Sounds with Sentences
short: EchoMatch
translated: 2026-12-22
---

<!-- 용어표
그대로: baseline | 옮김: clip = 클립
-->

## 초록 (Abstract)

우리는 짧은 소리 클립을 문장과 짝짓는다. EchoMatch는 가상의 벤치마크에서 71.5점을 얻으며, 이는 baseline보다 3.2점 높다 [1].

## 1. 서론 (Introduction)

클립과 문장이 서로 다른 공간에 있기 때문에 말로 소리를 찾는 일은 어렵다 [1, 2]. 우리는 둘을 한 공간에 놓고 직접 비교한다. 이 방법은 30초보다 긴 클립에는 통하지 않을 수도 있다.

![그림 1](extracted/images/fig1.png)

**그림 1.** EchoMatch의 개요.

## 2. 방법 (Method)

클립 $i$와 문장 $j$의 점수는 두 단위 벡터의 내적을 온도로 나눈 값이다 [3].[^1]

$$
S_{ij} = \frac{a_i^\top b_j}{\tau} \tag{1}
$$

모든 실험에서 온도를 0.07로 둔다.

**표 1.** 가상의 벤치마크 결과.

| 방법 | 점수 |
| --- | --- |
| Baseline | 68.3 |
| EchoMatch | 71.5 |

[^1]: 검사용으로 지어낸 논문이다.
