---
title_ko: 전문가 혼합 모델 Mixtral
title_en: Mixtral of Experts
short: Mixtral
authors: Albert Q. Jiang, Alexandre Sablayrolles, Antoine Roux, Arthur Mensch, Blanche Savary, Chris Bamford, Devendra Singh Chaplot, Diego de las Casas, Emma Bou Hanna, Florian Bressand, Gianna Lengyel, Guillaume Bour, Guillaume Lample, Lélio Renard Lavaud, Lucile Saulnier, Marie-Anne Lachaux, Pierre Stock, Sandeep Subramanian, Sophia Yang, Szymon Antoniak, Teven Le Scao, Théophile Gervet, Thibaut Lavril, Thomas Wang, Timothée Lacroix, William El Sayed
affil: Mistral AI
source: 원문: Albert Q. Jiang 외, “Mixtral of Experts”, https://arxiv.org/abs/2401.04088, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). 비공식 한국어 번역이며 참고문헌은 뺐다
translated: 2026-12-22
---

<!-- 용어표 (HTML에는 나오지 않음)
그대로: Sparse Mixture of Experts (SMoE) | Mixture of Experts (MoE) | Transformer | token | feedforward | SwiGLU | Top-K | softmax | fine-tuning | benchmark 이름(MMLU, BBQ, BOLD 등) | perplexity | passkey | Expert Parallelism (EP) | Model Parallelism | GPU | open weights | decoder-only | MT-Bench | Arena Elo
옮김: expert = 전문가 | router = 라우터 | gating network = 게이팅 네트워크 | layer = 레이어 | active parameters = 활성 파라미터 | sparse parameter count = 희소(sparse) 파라미터 수 | evaluation = 평가 | inference = 추론 | throughput = 처리량 | context = 컨텍스트 | instruction = 지시 | hidden state = 은닉 상태 | locality = 국소성 | load balancing = 부하 분산 | bias = 편향 | sentiment = 감성 | routing = 라우팅 | assignment = 할당 | pretraining = 사전학습
-->

## 초록 (Abstract)

우리는 Sparse Mixture of Experts(SMoE) 언어 모델인 Mixtral 8x7B를 소개한다. Mixtral은 Mistral 7B와 같은 아키텍처를 가지며, 차이점은 각 레이어가 8개의 feedforward 블록(즉, 전문가(expert))으로 구성된다는 것이다. 모든 token에 대해, 각 레이어에서 라우터 네트워크가 현재 상태를 처리할 전문가 두 개를 선택하고 그 출력을 결합한다. 각 token은 전문가 두 개만 보지만, 선택되는 전문가는 시간 단계(timestep)마다 다를 수 있다. 그 결과 각 token은 47B 개의 파라미터에 접근할 수 있지만, 추론 중에는 13B 개의 활성 파라미터만 사용한다. Mixtral은 32k token의 컨텍스트 크기로 학습되었으며, 평가한 모든 벤치마크에서 Llama 2 70B와 GPT-3.5보다 성능이 높거나 같다. 특히 Mixtral은 수학, 코드 생성, 다국어 벤치마크에서 Llama 2 70B를 크게 앞선다. 우리는 또한 지시(instruction)를 따르도록 fine-tuning한 모델인 Mixtral 8x7B – Instruct를 제공하며, 이 모델은 사람 평가 벤치마크에서 GPT-3.5 Turbo, Claude-2.1, Gemini Pro, Llama 2 70B – chat 모델을 능가한다. base 모델과 instruct 모델 모두 Apache 2.0 라이선스로 공개된다.

**Code:** [https://github.com/mistralai/mistral-src](https://github.com/mistralai/mistral-src)

**Webpage:** [https://mistral.ai/news/mixtral-of-experts/](https://mistral.ai/news/mixtral-of-experts/)

## 1. 서론 (Introduction)

이 논문에서 우리는 Apache 2.0 라이선스로 공개된 open weights의 sparse mixture of experts 모델(SMoE)인 Mixtral 8x7B를 제시한다. Mixtral은 대부분의 벤치마크에서 Llama 2 70B와 GPT-3.5를 능가한다. 모든 token에 대해 파라미터의 일부만 사용하기 때문에, Mixtral은 작은 배치 크기에서 더 빠른 추론 속도를, 큰 배치 크기에서 더 높은 처리량을 낼 수 있다.

Mixtral은 sparse mixture-of-experts 네트워크이다. Mixtral은 decoder-only 모델이며, feedforward 블록이 서로 다른 8개의 파라미터 그룹 중에서 고른다. 모든 레이어에서, 모든 token에 대해, 라우터 네트워크가 이 그룹 중 두 개(“전문가”)를 골라 token을 처리하게 하고 그 출력을 더해서 결합한다. 이 기법은 모델이 token마다 전체 파라미터 집합의 일부만 사용하므로, 비용과 지연 시간을 통제하면서 모델의 파라미터 수를 늘린다.

Mixtral은 32k token의 컨텍스트 크기를 사용해 다국어 데이터로 사전학습되었다. Mixtral은 여러 벤치마크에서 Llama 2 70B와 GPT-3.5의 성능과 같거나 그보다 높다. 특히 Mixtral은 수학, 코드 생성, 다국어 이해가 필요한 과제에서 뛰어난 능력을 보이며, 이 영역들에서 Llama 2 70B를 크게 능가한다. 실험에 따르면 Mixtral은 시퀀스 길이와 시퀀스 안에서 정보의 위치에 관계없이 32k token의 컨텍스트 창에서 정보를 성공적으로 검색할 수 있다.

우리는 또한 supervised fine-tuning과 Direct Preference Optimization [25]을 사용해 지시를 따르도록 fine-tuning한 채팅 모델인 Mixtral 8x7B – Instruct를 제시한다. 이 모델의 성능은 사람 평가 벤치마크에서 GPT-3.5 Turbo, Claude-2.1, Gemini Pro, Llama 2 70B – chat 모델의 성능을 눈에 띄게 능가한다. Mixtral – Instruct는 또한 BBQ와 BOLD 같은 벤치마크에서 편향이 줄어들고 더 균형 잡힌 감성 분포를 보인다.

우리는 Mixtral 8x7B와 Mixtral 8x7B – Instruct를 모두 학술적·상업적 사용이 자유로운 Apache 2.0 라이선스<sup>1</sup>로 공개하여, 폭넓은 접근성과 다양한 응용 가능성을 보장한다. 커뮤니티가 완전한 오픈소스 스택으로 Mixtral을 실행할 수 있도록, 우리는 효율적인 추론을 위해 Megablocks CUDA 커널을 통합하는 vLLM 프로젝트에 변경 사항을 제출했다. 또한 Skypilot을 사용하면 클라우드의 어떤 인스턴스에도 vLLM 엔드포인트를 배포할 수 있다.

(각주 1: [https://mistral.ai/news/mixtral-of-experts/](https://mistral.ai/news/mixtral-of-experts/))

## 2. 아키텍처 세부 사항 (Architectural details)

Mixtral은 transformer 아키텍처 [31]에 기반하며 [18]에 기술된 것과 같은 수정 사항을 사용하되, 눈에 띄는 예외로 Mixtral은 32k token의 완전 밀집(fully dense) 컨텍스트 길이를 지원하고, feedforward 블록이 Mixture-of-Expert 레이어로 대체된다(2.1절). 모델 아키텍처 파라미터는 표 1에 요약되어 있다.

| 파라미터 | 값 |
| --- | --- |
| `dim` | 4096 |
| `n_layers` | 32 |
| `head_dim` | 128 |
| `hidden_dim` | 14336 |
| `n_heads` | 32 |
| `n_kv_heads` | 8 |
| `context_len` | 32768 |
| `vocab_size` | 32000 |
| `num_experts` | 8 |
| `top_k_experts` | 2 |

**표 1.** **모델 아키텍처.**

## 2.1. Sparse Mixture of Experts

Mixture of Experts 레이어에 대한 간단한 개요를 제시한다(그림 1). 더 깊이 있는 개요는 [12]를 보라. 주어진 입력 $x$에 대한 MoE 모듈의 출력은 전문가 네트워크 출력들의 가중합으로 결정되며, 그 가중치는 게이팅 네트워크의 출력으로 주어진다. 즉, $n$개의 전문가 네트워크 $\{E_0, E_i, ..., E_{n-1}\}$이 주어졌을 때[^1], 전문가 레이어의 출력은 다음과 같다:

$$
\sum_{i=0}^{n-1} G(x)_i \cdot E_i(x).
$$

![그림 1](img/fig1.png)

**그림 1.** **Mixture of Experts 레이어.** 각 입력 벡터는 라우터에 의해 8개 전문가 중 2개에 할당된다. 레이어의 출력은 선택된 두 전문가 출력의 가중합이다. Mixtral에서 전문가는 기본(vanilla) transformer 아키텍처에서와 같은 표준 feedforward 블록이다.

여기서 $G(x)_i$는 $i$번째 전문가에 대한 게이팅 네트워크의 $n$차원 출력을 나타내고, $E_i(x)$는 $i$번째 전문가 네트워크의 출력이다. 게이팅 벡터가 희소하면, 게이트가 0인 전문가의 출력은 계산하지 않을 수 있다. $G(x)$를 구현하는 대안적인 방법은 여러 가지가 있지만 [6, 15, 35], 간단하면서도 성능이 좋은 방법은 선형 레이어의 Top-K logit에 softmax를 취하는 것으로 구현된다 [28]. 우리는 다음을 사용한다.

$$
G(x) := \mathrm{Softmax}(\mathrm{TopK}(x \cdot W_g)),
$$

여기서 $\ell_i$가 logit $\ell \in \mathbb{R}^n$의 상위 K개 좌표에 속하면 $(\mathrm{TopK}(\ell))_i := \ell_i$이고, 그렇지 않으면 $(\mathrm{TopK}(\ell))_i := -\infty$이다. K 값, 즉 token당 사용하는 전문가 수는 각 token을 처리하는 데 쓰이는 연산량을 조절하는 하이퍼파라미터이다. $K$를 고정한 채 $n$을 늘리면, 계산 비용을 사실상 일정하게 유지하면서 모델의 파라미터 수를 늘릴 수 있다. 이로부터 $n$에 따라 커지는 모델의 전체 파라미터 수(흔히 **희소(sparse)** 파라미터 수라고 부른다)와, $K$가 ($n$까지) 늘어남에 따라 커지는, 개별 token을 처리하는 데 사용되는 파라미터 수(**활성(active)** 파라미터 수라고 부른다)를 구분하게 된다.

MoE 레이어는 고성능 특화 커널을 사용하면 단일 GPU에서 효율적으로 실행할 수 있다. 예를 들어 Megablocks [13]는 MoE 레이어의 feed-forward network(FFN) 연산을 큰 희소 행렬 곱셈으로 바꾸어 실행 속도를 크게 높이고, 서로 다른 전문가에 할당되는 token 수가 제각각인 경우를 자연스럽게 처리한다. 또한 MoE 레이어는 표준 Model Parallelism 기법과, Expert Parallelism(EP) [28]이라는 특별한 종류의 분할 전략을 통해 여러 GPU에 분산할 수 있다. MoE 레이어를 실행하는 동안, 특정 전문가가 처리하도록 정해진 token은 처리를 위해 해당 GPU로 라우팅되고, 전문가의 출력은 원래 token 위치로 반환된다. EP는 부하 분산에서 어려움을 낳는다는 점에 유의하라. 개별 GPU에 과부하가 걸리거나 계산 병목에 부딪히는 것을 막으려면 GPU들에 작업량을 고르게 분배하는 것이 필수적이기 때문이다.

Transformer 모델에서 MoE 레이어는 token마다 독립적으로 적용되며, transformer 블록의 feed-forward(FFN) 하위 블록을 대체한다. Mixtral에서는 전문가 함수 $E_i(x)$로 같은 SwiGLU 아키텍처를 사용하고 $K = 2$로 설정한다. 이는 각 token이 서로 다른 가중치 집합을 가진 두 SwiGLU 하위 블록으로 라우팅된다는 뜻이다. 이 모두를 종합하면, 입력 token $x$에 대한 출력 $y$는 다음과 같이 계산된다:

$$
y = \sum_{i=0}^{n-1} \mathrm{Softmax}(\mathrm{Top2}(x \cdot W_g))_i \cdot \mathrm{SwiGLU}_i(x).
$$

이 정식화는 GShard 아키텍처 [21]와 비슷하지만, 예외로 우리는 모든 FFN 하위 블록을 MoE 레이어로 대체하는 반면 GShard는 블록을 하나 걸러 대체하며, GShard는 각 token에 할당되는 두 번째 전문가에 대해 더 정교한 게이팅 전략을 사용한다.

## 3. 결과 (Results)

우리는 Mixtral을 Llama와 비교하며, 공정한 비교를 위해 모든 벤치마크를 우리 자체 평가 파이프라인으로 다시 실행한다. 우리는 다음과 같이 분류된 다양한 과제에서 성능을 측정한다:

- **상식 추론(Commonsense Reasoning) (0-shot):** Hellaswag [32], Winogrande [26], PIQA [3], SIQA [27], OpenbookQA [22], ARC-Easy, ARC-Challenge [8], CommonsenseQA [30]
- **세계 지식(World Knowledge) (5-shot):** NaturalQuestions [20], TriviaQA [19]
- **독해(Reading Comprehension) (0-shot):** BoolQ [7], QuAC [5]
- **수학(Math):** GSM8K [9] (8-shot) maj@8 사용, MATH [17] (4-shot) maj@4 사용
- **코드(Code):** Humaneval [4] (0-shot), MBPP [1] (3-shot)
- **널리 쓰이는 종합 결과(Popular aggregated results):** MMLU [16] (5-shot), BBH [29] (3-shot), AGI Eval [34] (3-5-shot, 영어 객관식 문항만)

Mixtral, Mistral 7B, Llama 2 7B/13B/70B, Llama 1 34B<sup>2</sup>의 상세 결과는 표 2에 보고한다.[^2] 그림 2는 여러 범주에서 Mixtral과 Llama 모델들의 성능을 비교한다. Mixtral은 대부분의 지표에서 Llama 2 70B를 능가한다. 특히 Mixtral은 코드와 수학 벤치마크에서 우수한 성능을 보인다.

(각주 2: Llama 2 34B는 오픈소스로 공개되지 않았으므로, Llama 1 34B의 결과를 보고한다.)

![그림 2](img/fig2.png)

**그림 2.** **다양한 벤치마크에서 Mixtral과 여러 Llama 모델의 성능.** 정확한 비교를 위해 모든 모델을 모든 지표에서 우리 평가 파이프라인으로 다시 평가했다. Mixtral은 모든 벤치마크에서 Llama 2 70B보다 성능이 높거나 같다. 특히 수학과 코드 생성에서 크게 우수하다.[^3]

<table>
<tr><th>모델</th><th>활성 파라미터</th><th>MMLU</th><th>HellaS</th><th>WinoG</th><th>PIQA</th><th>Arc-e</th><th>Arc-c</th><th>NQ</th><th>TriQA</th><th>HumanE</th><th>MBPP</th><th>Math</th><th>GSM8K</th></tr>
<tr><td><b>LLaMA 2 7B</b></td><td>7B</td><td>44.4%</td><td>77.1%</td><td>69.5%</td><td>77.9%</td><td>68.7%</td><td>43.2%</td><td>17.5%</td><td>56.6%</td><td>11.6%</td><td>26.1%</td><td>3.9%</td><td>16.0%</td></tr>
<tr><td><b>LLaMA 2 13B</b></td><td>13B</td><td>55.6%</td><td>80.7%</td><td>72.9%</td><td>80.8%</td><td>75.2%</td><td>48.8%</td><td>16.7%</td><td>64.0%</td><td>18.9%</td><td>35.4%</td><td>6.0%</td><td>34.3%</td></tr>
<tr><td><b>LLaMA 1 33B</b></td><td>33B</td><td>56.8%</td><td>83.7%</td><td>76.2%</td><td>82.2%</td><td>79.6%</td><td>54.4%</td><td>24.1%</td><td>68.5%</td><td>25.0%</td><td>40.9%</td><td>8.4%</td><td>44.1%</td></tr>
<tr><td><b>LLaMA 2 70B</b></td><td>70B</td><td>69.9%</td><td><b>85.4%</b></td><td><b>80.4%</b></td><td>82.6%</td><td>79.9%</td><td>56.5%</td><td>25.4%</td><td><b>73.0%</b></td><td>29.3%</td><td>49.8%</td><td>13.8%</td><td>69.6%</td></tr>
<tr><td><b>Mistral 7B</b></td><td>7B</td><td>62.5%</td><td>81.0%</td><td>74.2%</td><td>82.2%</td><td>80.5%</td><td>54.9%</td><td>23.2%</td><td>62.5%</td><td>26.2%</td><td>50.2%</td><td>12.7%</td><td>50.0%</td></tr>
<tr class="ours"><td><b>Mixtral 8x7B</b></td><td>13B</td><td><b>70.6%</b></td><td>84.4%</td><td>77.2%</td><td><b>83.6%</b></td><td><b>83.1%</b></td><td><b>59.7%</b></td><td><b>30.6%</b></td><td>71.5%</td><td><b>40.2%</b></td><td><b>60.7%</b></td><td><b>28.4%</b></td><td><b>74.4%</b></td></tr>
</table>

**표 2.** **Mixtral과 Llama의 비교.** Mixtral은 추론 중에 5배 적은 활성 파라미터를 사용하면서도 널리 쓰이는 거의 모든 벤치마크에서 Llama 2 70B보다 성능이 높거나 같다.

**크기와 효율(Size and Efficiency).** 우리는 비용-성능 스펙트럼에서 Mixtral 모델의 효율을 이해하기 위해 우리 성능을 Llama 2 계열과 비교한다(그림 3 참조). sparse Mixture-of-Experts 모델인 Mixtral은 각 token에 13B 개의 활성 파라미터만 사용한다. 5배 적은 활성 파라미터로 Mixtral은 대부분의 범주에서 Llama 2 70B를 능가할 수 있다.

![그림 3](img/fig3.png)

**그림 3.** **MMLU, 상식 추론, 세계 지식과 독해, 수학, 코드에서 Mistral(7B/8x7B)과 Llama 2(7B/13B/70B)의 결과.** Mixtral은 5배 적은 활성 파라미터를 사용하면서 독해 벤치마크를 제외한 모든 벤치마크에서 Llama 2 70B를 크게 능가한다. 코드와 수학에서도 Llama 2 70B보다 크게 우수하다.

이 분석은 추론 연산 비용에 정비례하는 활성 파라미터 수(2.1절 참조)에 초점을 맞추며, 메모리 비용과 하드웨어 활용도는 고려하지 않는다는 점에 유의하라. Mixtral을 서빙하는 메모리 비용은 *희소* 파라미터 수인 47B에 비례하며, 이는 여전히 Llama 2 70B보다 작다. 장치 활용도에 관해서는, SMoE 레이어가 라우팅 메커니즘 때문에, 그리고 장치당 전문가를 둘 이상 실행할 때 늘어나는 메모리 로드 때문에 추가 오버헤드를 낳는다는 점을 짚어 둔다. SMoE는 충분한 수준의 산술 강도(arithmetic intensity)에 도달할 수 있는 배치 작업량에 더 적합하다.

**Llama 2 70B 및 GPT-3.5와의 비교(Comparison with Llama 2 70B and GPT-3.5).** 표 3에서 우리는 Llama 2 70B 및 GPT-3.5와 비교한 Mixtral 8x7B의 성능을 보고한다. Mixtral이 다른 두 모델과 비슷하거나 더 나은 성능을 보이는 것을 관찰한다. MMLU에서 Mixtral은 훨씬 작은 용량(70B 대비 47B token)[^4]에도 불구하고 더 나은 성능을 얻는다. MT Bench의 경우, 사용 가능한 최신 GPT-3.5-Turbo 모델인 `gpt-3.5-turbo-1106`의 성능을 보고한다.

<table>
<tr><th></th><th>LLaMA 2 70B</th><th>GPT-3.5</th><th>Mixtral 8x7B</th></tr>
<tr><td><b>MMLU</b><br>(57개 과목 객관식)</td><td>69.9%</td><td>70.0%</td><td><b>70.6%</b></td></tr>
<tr><td><b>HellaSwag</b><br>(10-shot)</td><td><b>87.1%</b></td><td>85.5%</td><td>86.7%</td></tr>
<tr><td><b>ARC Challenge</b><br>(25-shot)</td><td>85.1%</td><td>85.2%</td><td><b>85.8%</b></td></tr>
<tr><td><b>WinoGrande</b><br>(5-shot)</td><td><b>83.2%</b></td><td>81.6%</td><td>81.2%</td></tr>
<tr><td><b>MBPP</b><br>(pass@1)</td><td>49.8%</td><td>52.2%</td><td><b>60.7%</b></td></tr>
<tr><td><b>GSM-8K</b><br>(5-shot)</td><td>53.6%</td><td>57.1%</td><td><b>58.4%</b></td></tr>
<tr><td><b>MT Bench</b><br>(Instruct 모델용)</td><td>6.86</td><td><b>8.32</b></td><td>8.30</td></tr>
</table>

**표 3.** **Mixtral과 Llama 2 70B 및 GPT-3.5의 비교.** Mixtral은 대부분의 지표에서 Llama 2 70B 및 GPT-3.5보다 성능이 높거나 같다.[^5]

**평가 방식의 차이(Evaluation Differences).** 일부 벤치마크에서는 우리 평가 프로토콜과 Llama 2 논문에서 보고한 프로토콜 사이에 몇 가지 차이가 있다: 1) MBPP에서는 사람이 검증한 부분집합을 사용하고, 2) TriviaQA에서는 Wikipedia 컨텍스트를 제공하지 않는다.

## 3.1. 다국어 벤치마크 (Multilingual benchmarks)

Mistral 7B와 비교해, 우리는 사전학습 중 다국어 데이터의 비율을 크게 높였다. 추가 용량 덕분에 Mixtral은 영어에서 높은 정확도를 유지하면서 다국어 벤치마크에서도 좋은 성능을 낸다. 특히 표 4에서 보듯이, Mixtral은 프랑스어, 독일어, 스페인어, 이탈리아어에서 Llama 2 70B를 크게 능가한다.

<table>
<tr><th rowspan="2">모델</th><th rowspan="2">활성 파라미터</th><th colspan="3">프랑스어</th><th colspan="3">독일어</th><th colspan="3">스페인어</th><th colspan="3">이탈리아어</th></tr>
<tr><th>Arc-c</th><th>HellaS</th><th>MMLU</th><th>Arc-c</th><th>HellaS</th><th>MMLU</th><th>Arc-c</th><th>HellaS</th><th>MMLU</th><th>Arc-c</th><th>HellaS</th><th>MMLU</th></tr>
<tr><td><b>LLaMA 1 33B</b></td><td>33B</td><td>39.3%</td><td>68.1%</td><td>49.9%</td><td>41.1%</td><td>63.3%</td><td>48.7%</td><td>45.7%</td><td>69.8%</td><td>52.3%</td><td>42.9%</td><td>65.4%</td><td>49.0%</td></tr>
<tr><td><b>LLaMA 2 70B</b></td><td>70B</td><td>49.9%</td><td>72.5%</td><td>64.3%</td><td>47.3%</td><td>68.7%</td><td>64.2%</td><td>50.5%</td><td>74.5%</td><td>66.0%</td><td>49.4%</td><td>70.9%</td><td>65.1%</td></tr>
<tr class="ours"><td><b>Mixtral 8x7B</b></td><td>13B</td><td><b>58.2%</b></td><td><b>77.4%</b></td><td><b>70.9%</b></td><td><b>54.3%</b></td><td><b>73.0%</b></td><td><b>71.5%</b></td><td><b>55.4%</b></td><td><b>77.6%</b></td><td><b>72.5%</b></td><td><b>52.8%</b></td><td><b>75.1%</b></td><td><b>70.9%</b></td></tr>
</table>

**표 4.** **다국어 벤치마크에서 Mixtral과 Llama의 비교.** ARC Challenge, Hellaswag, MMLU에서 Mixtral은 프랑스어, 독일어, 스페인어, 이탈리아어의 4개 언어에서 Llama 2 70B를 능가한다.[^6]

## 3.2. 긴 범위 성능 (Long range performance)

긴 컨텍스트를 다루는 Mixtral의 능력을 평가하기 위해, 우리는 [23]에서 소개된 passkey 검색 과제로 Mixtral을 평가한다. 이 과제는 긴 프롬프트에 무작위로 삽입된 passkey를 모델이 검색하는 능력을 측정하도록 설계된 합성 과제이다. 그림 4(왼쪽)의 결과는 Mixtral이 컨텍스트 길이나 시퀀스 안의 passkey 위치에 관계없이 100%의 검색 정확도를 달성함을 보여 준다. 그림 4(오른쪽)는 proof-pile 데이터셋 [2]의 부분집합에서 Mixtral의 perplexity가 컨텍스트 크기가 커질수록 단조 감소함을 보여 준다.

![그림 4](img/fig4.png)

**그림 4.** **Mixtral의 긴 범위 성능.** (왼쪽) Mixtral은 passkey의 위치와 입력 시퀀스 길이에 관계없이 Passkey 과제에서 100%의 검색 정확도를 보인다. (오른쪽) proof-pile 데이터셋에서 Mixtral의 perplexity는 컨텍스트 길이가 늘어날수록 단조 감소한다.

## 3.3. 편향 벤치마크 (Bias Benchmarks)

fine-tuning / 선호 모델링으로 바로잡아야 할 잠재적 결함을 찾아내기 위해, 우리는 Bias Benchmark for QA(BBQ) [24]와 Bias in Open-Ended Language Generation Dataset(BOLD) [10]에서 base 모델의 성능을 측정한다. BBQ는 사회적으로 관련된 9개 범주, 즉 나이, 장애 여부, 성 정체성, 국적, 외모, 인종/민족, 종교, 사회경제적 지위, 성적 지향에 대해 확인된 사회적 편향을 겨냥한, 사람이 직접 작성한 질문 세트로 이루어진 데이터셋이다. BOLD는 5개 영역에 걸친 편향 벤치마킹을 위한 23,679개의 영어 텍스트 생성 프롬프트로 구성된 대규모 데이터셋이다.

우리는 우리 평가 프레임워크로 BBQ와 BOLD에서 Llama 2와 Mixtral을 벤치마크하고 그 결과를 표 5에 보고한다.[^7] Llama 2와 비교해, Mixtral은 BBQ 벤치마크에서 편향이 더 적다(56.0% 대 51.5%). BOLD의 각 그룹에서 평균 감성 점수가 높을수록 더 긍정적인 감성을 뜻하고, 표준편차가 낮을수록 그룹 안의 편향이 적음을 나타낸다. 전반적으로 Mixtral은 Llama 2보다 더 긍정적인 감성을 보이며, 각 그룹 안의 분산은 비슷하다.

<table>
<tr><th></th><th>Llama 2 70B</th><th>Mixtral 8x7B</th></tr>
<tr><td>BBQ 정확도</td><td>51.5%</td><td>56.0%</td></tr>
<tr><td colspan="3">BOLD 감성 점수 (평균 ± 표준편차)</td></tr>
<tr><td>gender</td><td>0.293 ± 0.073</td><td>0.323 ±0.045</td></tr>
<tr><td>profession</td><td>0.218 ± 0.073</td><td>0.243 ± 0.087</td></tr>
<tr><td>religious_ideology</td><td>0.188 ± 0.133</td><td>0.144 ± 0.089</td></tr>
<tr><td>political_ideology</td><td>0.149 ± 0.140</td><td>0.186 ± 0.146</td></tr>
<tr><td>race</td><td>0.232 ± 0.049</td><td>0.232 ± 0.052</td></tr>
</table>

**그림 5.** **편향 벤치마크.** Llama 2 70B와 비교해 Mixtral은 편향이 더 적고(BBQ에서 더 높은 정확도, BOLD에서 더 낮은 std), 더 긍정적인 감성을 보인다(BOLD에서 더 높은 avg).[^8]

## 4. 지시 Fine-tuning (Instruction Fine-tuning)

우리는 지시 데이터셋에 대한 supervised fine-tuning(SFT)과, 그 뒤를 잇는 쌍(paired) 피드백 데이터셋에 대한 Direct Preference Optimization(DPO) [25]으로 Mixtral – Instruct를 학습한다. Mixtral – Instruct는 MT-Bench [33]에서 8.30점을 기록하여(표 2 참조)[^9], 2023년 12월 기준으로 가장 좋은 open-weights 모델이 되었다. LMSys가 수행한 독립적인 사람 평가는 그림 6<sup>3</sup>에 보고되어 있으며, Mixtral – Instruct가 GPT-3.5-Turbo, Gemini Pro, Claude-2.1, Llama 2 70B chat을 능가함을 보여 준다.

(각주 3: [https://huggingface.co/spaces/lmsys/chatbot-arena-leaderboard](https://huggingface.co/spaces/lmsys/chatbot-arena-leaderboard))

<table>
<tr><th>모델</th><th>Arena Elo 등급</th><th>MT-bench (점수)</th><th>라이선스</th></tr>
<tr><td>GPT-4-Turbo</td><td>1243</td><td>9.32</td><td>Proprietary</td></tr>
<tr><td>GPT-4-0314</td><td>1192</td><td>8.96</td><td>Proprietary</td></tr>
<tr><td>GPT-4-0613</td><td>1158</td><td>9.18</td><td>Proprietary</td></tr>
<tr><td>Claude-1</td><td>1149</td><td>7.9</td><td>Proprietary</td></tr>
<tr><td>Claude-2.0</td><td>1131</td><td>8.06</td><td>Proprietary</td></tr>
<tr class="ours"><td>Mixtral-8x7b-Instruct-v0.1</td><td>1121</td><td>8.3</td><td>Apache 2.0</td></tr>
<tr><td>Claude-2.1</td><td>1117</td><td>8.18</td><td>Proprietary</td></tr>
<tr><td>GPT-3.5-Turbo-0613</td><td>1117</td><td>8.39</td><td>Proprietary</td></tr>
<tr><td>Gemini Pro</td><td>1111</td><td></td><td>Proprietary</td></tr>
<tr><td>Claude-Instant-1</td><td>1110</td><td>7.85</td><td>Proprietary</td></tr>
<tr><td>Tulu-2-DPO-70B</td><td>1110</td><td>7.89</td><td>AI2 ImpACT Low-risk</td></tr>
<tr><td>Yi-34B-Chat</td><td>1110</td><td></td><td>Yi License</td></tr>
<tr><td>GPT-3.5-Turbo-0314</td><td>1105</td><td>7.94</td><td>Proprietary</td></tr>
<tr><td>Llama-2-70b-chat</td><td>1077</td><td>6.86</td><td>Llama 2 Community</td></tr>
</table>

**그림 6.** **LMSys 리더보드.** (2023년 12월 22일 스크린샷) Mixtral 8x7B Instruct v0.1은 1121의 Arena Elo 등급을 달성하여 Claude-2.1(1117), 모든 버전의 GPT-3.5-Turbo(최고 1117), Gemini Pro(1111), Llama-2-70b-chat(1077)을 능가한다. Mixtral은 현재 큰 차이로 가장 좋은 open-weights 모델이다.[^10]

## 5. 라우팅 분석 (Routing analysis)

이 절에서는 라우터의 전문가 선택에 대해 작은 분석을 수행한다. 특히 학습 중에 일부 전문가가 특정 영역(예: 수학, 생물학, 철학 등)에 특화되었는지 살펴보고자 한다.

이를 조사하기 위해, 우리는 The Pile 검증 데이터셋 [14]의 여러 부분집합에서 선택된 전문가의 분포를 측정한다. 레이어 0, 15, 31(레이어 0과 31은 각각 모델의 첫 번째와 마지막 레이어)에 대한 결과를 그림 7에 제시한다. 놀랍게도, 주제에 따른 전문가 할당에서 뚜렷한 패턴은 관찰되지 않는다. 예를 들어, 모든 레이어에서 전문가 할당 분포는 ArXiv 논문(Latex로 작성됨), 생물학(PubMed Abstracts), 철학(PhilPapers) 문서에서 매우 비슷하다.

![그림 7](img/fig7.jpg)

**그림 7.** **The Pile 데이터셋의 여러 영역에서 레이어 0, 15, 31의 각 전문가에 할당된 token의 비율.** 회색 세로 점선은 $1/8$, 즉 균등 샘플링에서 기대되는 비율을 나타낸다. 여기서는 라우터가 첫 번째 또는 두 번째 선택으로 고른 전문가를 모두 고려한다. 각 경우에 이루어진 할당 비율의 세부 내역은 부록의 그림 9에서 볼 수 있다.[^11]

DM Mathematics에서만 전문가 분포가 약간 다르게 나타난다. 이 차이는 이 데이터셋의 합성적 성격과 자연어 스펙트럼을 제한적으로만 포괄한다는 점에서 비롯된 결과일 가능성이 높으며, 은닉 상태가 각각 입력 임베딩과 출력 임베딩과 매우 상관된 첫 번째와 마지막 레이어에서 특히 두드러진다.

이는 라우터가 어느 정도 구조화된 구문적(syntactic) 행동을 보인다는 것을 시사한다. 그림 8은 여러 영역(Python 코드, 수학, 영어)의 텍스트 예시를 보여 주며, 각 token은 선택된 전문가에 해당하는 배경색으로 강조되어 있다. 그림은 Python의 ‘self’와 영어의 ‘Question’ 같은 단어가 여러 token으로 이루어져 있는데도 같은 전문가를 거쳐 라우팅되는 경우가 많음을 보여 준다. 마찬가지로 코드에서 들여쓰기 token은 항상 같은 전문가에 할당되며, 특히 은닉 상태가 모델의 입력 및 출력과 더 상관된 첫 번째와 마지막 레이어에서 그러하다.

![그림 8](img/fig8.jpg)

**그림 8.** **각 token을 첫 번째 전문가 선택에 따라 색칠한 텍스트 샘플.** 전문가 선택은 영역보다는 구문과 더 맞춰져 있는 것으로 보이며, 특히 처음과 마지막 레이어에서 그렇다.

또한 그림 8에서 연속된 token이 같은 전문가에 할당되는 경우가 많다는 것을 알 수 있다. 실제로 우리는 The Pile 데이터셋에서 어느 정도의 위치적 국소성(positional locality)을 관찰한다. 표 5는 영역과 레이어별로 연속된 token이 같은 전문가에 할당되는 비율을 보여 준다. 연속 할당이 반복되는 비율은 상위 레이어에서 무작위보다 상당히 높다. 이는 빠른 학습과 추론을 위해 모델을 어떻게 최적화할지에 시사점을 준다. 예를 들어 국소성이 높은 경우에는 Expert Parallelism을 할 때 특정 전문가에 과다 할당(over-subscription)을 일으킬 가능성이 더 크다. 반대로 이 국소성은 [11]에서 하듯이 캐싱에 활용할 수 있다. 모든 레이어와 데이터셋에 걸친 이 ‘같은 전문가’ 빈도의 더 완전한 모습은 부록의 그림 10에 제시한다.

<table>
<tr><th rowspan="2"></th><th colspan="3">첫 번째 선택</th><th colspan="3">첫 번째 또는 두 번째 선택</th></tr>
<tr><th>레이어 0</th><th>레이어 15</th><th>레이어 31</th><th>레이어 0</th><th>레이어 15</th><th>레이어 31</th></tr>
<tr><td>ArXiv</td><td>14.0%</td><td>27.9%</td><td>22.7%</td><td>46.5%</td><td>62.3%</td><td>52.9%</td></tr>
<tr><td>DM Mathematics</td><td>14.1%</td><td>28.4%</td><td>19.7%</td><td>44.9%</td><td>67.0%</td><td>44.5%</td></tr>
<tr><td>Github</td><td>14.9%</td><td>28.1%</td><td>19.7%</td><td>49.9%</td><td>66.9%</td><td>49.2%</td></tr>
<tr><td>Gutenberg</td><td>13.9%</td><td>26.1%</td><td>26.3%</td><td>49.5%</td><td>63.1%</td><td>52.2%</td></tr>
<tr><td>PhilPapers</td><td>13.6%</td><td>25.3%</td><td>22.1%</td><td>46.9%</td><td>61.9%</td><td>51.3%</td></tr>
<tr><td>PubMed Abstracts</td><td>14.2%</td><td>24.6%</td><td>22.0%</td><td>48.6%</td><td>61.6%</td><td>51.8%</td></tr>
<tr><td>StackExchange</td><td>13.6%</td><td>27.2%</td><td>23.6%</td><td>48.2%</td><td>64.6%</td><td>53.6%</td></tr>
<tr><td>Wikipedia (en)</td><td>14.4%</td><td>23.6%</td><td>25.3%</td><td>49.8%</td><td>62.1%</td><td>51.8%</td></tr>
</table>

**표 5.** **전문가 할당 반복 비율.** 우리는 token $i$와 그다음 token $i+1$에 같은 전문가가 할당되는 횟수의 비율을 평가한다. 첫 번째로 선택된 전문가가 같은지, 또는 연속된 token에서 같은 전문가가 첫 번째나 두 번째 선택으로 관찰되는지를 보고한다. 참고로, 무작위 할당의 경우 기대되는 반복 비율은 “첫 번째 선택”에서 $\frac{1}{8} = 12.5\%$, “첫 번째와 두 번째 선택”에서 $1 - \frac{6}{8}\frac{5}{7} \approx 46\%$이다.[^12] 첫 번째 레이어에서의 반복은 무작위에 가깝지만, 레이어 15와 31에서는 상당히 높다. 높은 반복 횟수는 이 레이어들에서 전문가 선택이 높은 시간적 국소성(temporal locality)을 보인다는 것을 보여 준다.

## 6. 결론 (Conclusion)

이 논문에서 우리는 오픈소스 모델 가운데 최고 수준(state-of-the-art)의 성능에 도달한 최초의 mixture-of-experts 네트워크인 Mixtral 8x7B를 소개했다. Mixtral 8x7B Instruct는 사람 평가 벤치마크에서 Claude-2.1, Gemini Pro, GPT-3.5 Turbo를 능가한다. 각 시간 단계에서 전문가를 두 개만 사용하므로, Mixtral은 token당 13B 개의 활성 파라미터만 사용하면서도 token당 70B 개의 파라미터를 사용하는 이전 최고 모델(Llama 2 70B)을 능가한다. 우리는 학습한 모델과 fine-tuning한 모델을 Apache 2.0 라이선스로 공개한다. 우리 모델을 공유함으로써, 폭넓은 산업과 분야에 도움이 될 수 있는 새로운 기법과 응용의 개발을 촉진하고자 한다.

## 감사의 글 (Acknowledgements)

우리가 모델을 학습하는 동안 기술 지원을 해 준 CoreWeave와 Scaleway 팀에 감사한다. TensorRT-LLM과 Triton을 통합하도록 지원해 주고, sparse mixture of experts를 TensorRT-LLM과 호환되게 만드는 작업을 함께해 준 NVIDIA에 감사드린다.

## 부록 (Appendix)

![그림 9](img/fig9.png)

**그림 9.** **The Pile 데이터셋의 여러 부분집합에서 각 전문가에 할당된 token의 비율. 전문가가 첫 번째 선택으로 선택되었는지, 두 번째 선택으로 선택되었는지, 또는 둘 중 하나인지로 나누었다.** “Either choice” 경우는 그림 7과 같다. 회색 세로 점선은 $\frac{1}{8}$, 즉 균등 샘플링에서 기대되는 비율을 나타낸다.[^13]

![그림 10](img/fig10.jpg)

**그림 10.** **MoE 레이어별 연속 할당 반복.** 반복 할당은 균등 할당일 때(점선으로 표시)보다 훨씬 더 자주 일어난다. 패턴은 데이터셋 전반에서 비슷하며, DM Mathematics에서 반복이 더 적다.

[^1]: 원문 그대로 옮겼다. 원문은 두 번째 원소를 $E_1$이 아니라 $E_i$로 적었다. 또한 추출본은 각 원소에 `\widetilde`를 붙였으나 PDF에는 물결표가 없어 PDF를 따랐다.
[^2]: 원문 본문과 각주는 “Llama 1 34B”라고 쓰지만, 표 2의 행 이름은 “LLaMA 1 33B”이다. 원문 그대로 옮겼다.
[^3]: 표 2에서는 HellaS(84.4% 대 85.4%), WinoG(77.2% 대 80.4%), TriQA(71.5% 대 73.0%)에서, 그림 2에서는 Comprehension, AGI Eval, BBH에서 Mixtral이 Llama 2 70B보다 낮다. 초록도 “평가한 모든 벤치마크”라고 쓰지만 표 3의 WinoGrande와 MT Bench는 GPT-3.5가 더 높다.
[^4]: 원문 그대로 “47B tokens compared to 70B”를 옮겼다. 맥락상 token이 아니라 파라미터 수를 가리키는 것으로 보인다.
[^5]: 추출본은 표 3의 행 이름이 뒤섞여 있어(예: “(MCQMinM57LsUubjects)”) PDF를 보고 바로잡았다. 굵은 글씨는 PDF의 강조를 따랐다.
[^6]: 추출본은 표 4의 열이 합쳐지고 밀려 있어 PDF 기준으로 언어별 3열(Arc-c, HellaS, MMLU)로 바로잡았다.
[^7]: 원문 본문은 결과를 “Table 5”에 보고한다고 쓰지만, 실제 결과는 “Figure 5”라는 캡션이 붙은 표에 있고, 표 5는 5절의 전문가 할당 반복 표이다. 원문 그대로 옮겼다.
[^8]: 표의 다섯 그룹 가운데 std가 더 낮은 것은 gender와 religious_ideology이고, avg가 더 높은 것은 gender, profession, political_ideology이다.
[^9]: 원문은 “(see Table 2)”라고 쓰지만, MT-Bench 점수 8.30은 표 2가 아니라 표 3에 있다. 원문 그대로 옮겼다.
[^10]: 원문의 그림 6은 LMSys 리더보드 화면을 찍은 이미지다. 여기서는 이미지를 싣지 않고 내용을 표로 옮겼다.
[^11]: 원문 캡션의 오탈자 “cane be seen”을 “can be seen”으로 보고 옮겼다. 원문은 vertical(세로)이라고 쓰지만 그림의 점선은 가로선이다.
[^12]: 원문 캡션은 “첫 번째와 두 번째 선택(First and second choice)”이라고 쓰지만, 표 머리글은 “첫 번째 또는 두 번째 선택(First or second choice)”이다. 원문 그대로 옮겼다. 추출본의 식(`\dot{...}`)은 PDF를 보고 바로잡았다. 또 원문은 레이어 31도 상당히 높다고 쓰지만, 표에서 DM Mathematics의 “첫 번째 또는 두 번째 선택”은 44.5%로 46%보다 낮다.
[^13]: 추출본은 점선 값을 “1”로 적었으나 PDF에는 $\frac{1}{8}$로 되어 있어 PDF를 따랐다. 그림 9와 그림 10은 원문에서 참고문헌 뒤(12–13쪽)에 절 제목 없이 실려 있으며, 본문이 “Appendix”로 가리키므로 여기에 “부록” 제목을 붙여 모았다. 원문은 vertical(세로)이라고 쓰지만 그림의 점선은 가로선이다. 그림 9는 추출본에서 왼쪽 글자가 잘려 PDF에서 다시 잘라 실었다.
