<p align="center">
  <img src="demo/img/banner.png" width="100%" alt="paper2me: 논문을 더 읽기 쉽게. 논문 속 Figure가 텐서 shape와 식이 채워진 구조도로 바뀌는 그림">
</p>

<p align="center">
  <img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-e8842c">
  <img alt="한국어 · English" src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-English-2f5fb3">
  <img alt="macOS · Windows · Linux" src="https://img.shields.io/badge/macOS%20%C2%B7%20Windows%20%C2%B7%20Linux-55607a">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-55607a"></a>
</p>

<p align="center">
  <a href="#이렇게-동작해요">동작</a> ·
  <a href="#이렇게-만들어져요">예시</a> ·
  <a href="#설치">설치</a> ·
  <a href="#사용">사용</a> ·
  <a href="plugins/paper2arch/README.md">English guide</a>
</p>

논문을 더 읽기 쉽게 만드는 [Claude Code](https://claude.com/claude-code) 스킬 모음입니다. 필요한 것만 골라 설치할 수 있습니다.

| 스킬 | 하는 일 | 결과 언어 |
|---|---|---|
| [**paper2arch**](plugins/paper2arch/README.ko.md) | 논문 PDF → 구조도 한 장 + 모든 식 카드 | 한국어 · 영어 |
| [**paper2ko**](plugins/paper2ko/README.md) | 논문 PDF → 전체 한국어 번역본 + 필기 도구 | 한국어 |

> **English** — Claude Code skills that make research papers easier to read. `paper2arch` turns a paper PDF into a one-page architecture diagram with tensor shapes and every equation, in English or Korean. `paper2ko` translates a whole paper into Korean. [Read the English guide →](plugins/paper2arch/README.md)

## 이렇게 동작해요

![논문 PDF 한 편이 paper2arch를 거쳐 구조도와 식 카드로, paper2ko를 거쳐 한국어 번역본으로 바뀌는 과정](demo/img/pipeline.gif)

<sub>예시 논문: [Mixtral of Experts](https://arxiv.org/abs/2401.04088) (Jiang et al., 2024, CC BY 4.0). 그림은 다시 그리고 본문은 번역했습니다. 자세한 출처는 [demo/NOTICE](demo/NOTICE)에 있습니다.</sub>

실제로는 논문 한 편에 10분 안팎이 걸립니다([시간과 토큰](#시간과-토큰)). 자동 점검에서 고칠 곳이 나오면 앞 단계로 돌아가 고칩니다.

- **paper2arch**는 식이 제대로 그려졌는지, 번호가 서로 맞는지, 그림 밖으로 나간 것이 없는지를 봅니다.
- **paper2ko**는 절, 식, 그림, 표, 인용 번호, 숫자 가운데 빠진 것이 없는지를 봅니다.

이 점검은 프로그램이 하는 것이라 뜻이 맞는지는 보지 못합니다. 그래서 마지막에 **결과물을 만들지 않은 AI가 논문 원문과 한 번 더 대조하고**, 틀린 곳을 고친 뒤 무엇을 고쳤는지 쪽 번호와 함께 알려 줍니다. 그래도 놓치는 것이 있을 수 있으니 중요한 식과 숫자, 문장은 원문과 함께 보세요.

## 이렇게 만들어져요

### 구조도: DETR · 물체 검출

```
/paper2arch ./detr ko
```

[![DETR 구조도](demo/detr.ko.png)](demo/detr.ko.png)

| 그림에서 | 뜻 |
|---|---|
| **파랑 굵은 글씨** `100×256` | 논문에 적혀 있거나 논문 값으로 계산한 텐서 shape. 추정한 값은 회색 기울임 |
| **검정 번호** `(3)` | 그 자리에서 계산되는 식. 그림 아래 식 카드와 번호가 같음 |
| **주황 동그라미** `가` `나` `다` | 같은 글자가 붙은 확대 칸에서 내부를 자세히 보여 줌 |
| **사진** | 그 논문에 실린 실제 이미지 |

<details>
<summary><b>그림 아래에 이어지는 식 카드 보기</b></summary>
<br>

[![DETR 식 카드](demo/detr.ko.eq.png)](demo/detr.ko.eq.png)

</details>

### 구조도: 다른 분야

<table>
  <tr>
    <th width="50%">Mixtral 8x7B · 대형 언어 모델</th>
    <th width="50%">WoTE · 자율주행</th>
  </tr>
  <tr>
    <td valign="top"><a href="demo/mixtral.ko.png"><img src="demo/mixtral.ko.png" alt="Mixtral 8x7B 구조도"></a></td>
    <td valign="top"><a href="demo/wote.ko.png"><img src="demo/wote.ko.png" alt="WoTE 구조도"></a></td>
  </tr>
</table>

<sub>원작: [Mixtral of Experts](https://arxiv.org/abs/2401.04088) (Jiang et al., 2024), [WoTE](https://arxiv.org/abs/2504.01941) (Li et al., 2025). 둘 다 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)이고, 그림을 다시 그리고 설명을 더했습니다.</sub>

그림을 누르면 크게 볼 수 있습니다. 실제 결과는 식 카드까지 이어지는 HTML 파일 하나입니다.

DETR과 Mixtral은 명령 한 번으로 만든 뒤, 원문과 대조해 틀린 표현과 배치를 고치고 DETR에는 사진을 넣은 것입니다. WoTE는 공개 코드까지 대조해 손본 예시이고, 카메라 자리에는 데이터셋 사진 대신 직접 그린 길 그림을 넣었습니다.

### 전체 번역: Mixtral 8x7B

```
/paper2ko ./mixtral
```

[![Mixtral 한국어 번역본](demo/mixtral.translation.png)](demo/mixtral.translation.png)

부록까지 모두 옮기고, 원문에 앞뒤가 안 맞는 곳이 있으면 고치지 않고 역주로 알려 줍니다. 실제 결과는 HTML 파일 하나이고, 브라우저에서 열어 펜, 형광펜, 메모로 필기할 수 있습니다.

명령 한 번으로 번역한 뒤, 원문과 대조해 표 머리글과 표현 몇 곳을 고치고, 역주 두 개를 더하고, 그림 두 개를 다시 자르고, 다른 사이트의 화면을 찍은 그림 6은 표로 바꾼 것입니다.

## 설치

미리 있어야 하는 것은 [Claude Code](https://claude.com/claude-code)와 [Git](https://git-scm.com/downloads)뿐입니다. Claude Code 안에서 한 줄씩 입력합니다. 첫 줄은 한 번만 하면 되고, 스킬은 필요한 것만 설치하세요.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2arch@paper2me
```
```
/plugin install paper2ko@paper2me
```

스킬 자체는 글과 작은 스크립트뿐입니다. 스킬이 쓰는 프로그램은 **처음 실행할 때 Claude가 확인하고, 없는 것만 물어본 뒤 대신 설치합니다.** 관리자 암호가 필요한 것은 입력할 명령을 알려 줍니다(Mac에 [Homebrew](https://brew.sh)가 없을 때 등).

| 쓰는 프로그램 | paper2arch | paper2ko |
|---|---|---|
| Python 3.9 이상, poppler (PDF 읽기) | 필요 | 필요 |
| Chrome이나 Edge | 자동 점검에 사용 | 수식 점검에 사용 |
| MinerU (모델까지 몇 GB) | **필요 없음** | 필요 |

| 컴퓨터 | paper2arch | paper2ko |
|---|---|---|
| Mac (M1 이후) | ✅ | ✅ macOS 14 이상 |
| Windows 10 · 11 (Intel · AMD) | ✅ | ✅ |
| Linux (Ubuntu · Debian 등) | ✅ | ✅ |
| Intel Mac, Windows ARM | 시험하지 않음 | ❌ MinerU가 지원하지 않음 |

Mac에서는 논문을 넣어 끝까지 써 봤습니다. Windows와 Linux에서는 GitHub의 컴퓨터(Windows Server 2025, Ubuntu 24.04)로 스크립트와 PDF 추출을 자동 검사했고, 개인 PC에서 Claude Code로 끝까지 써 보는 시험은 아직 하지 못했습니다. 안 되는 곳이 있으면 [Issues](https://github.com/minsungk02/paper2me/issues)에 알려 주세요.

새 버전은 자동으로 받아지지 않습니다. 터미널에서 `claude plugin update paper2arch@paper2me`(번역은 `paper2ko@paper2me`)를 실행하고 Claude Code를 다시 시작하세요.

## 사용

논문마다 폴더를 하나씩 만들어 PDF를 넣고, 그 폴더를 넘깁니다.

| 입력 | 결과 |
|---|---|
| `/paper2arch ./my-paper` | 구조도. 지금 쓰는 언어로 |
| `/paper2arch ./my-paper en` | 구조도. 영어로 |
| `/paper2arch ./my-paper ko 2` | 구조도. 한국어로, Figure 2를 바탕으로 |
| `/paper2ko ./my-paper` | 논문 전체 번역 |
| `/paper2ko ./my-paper 3.1-3.4` | 3.1절부터 3.4절까지만 번역 |

구조도는 그 폴더의 `figures/`에, 번역본은 `translation.html`로 생깁니다.

결과물은 내 컴퓨터에만 저장됩니다. 다만 스킬이 읽은 논문 내용은 쓰고 있는 AI 회사(Claude Code면 Anthropic)로 보내지니, 심사 중이거나 공개되지 않은 원고는 넣지 마세요.

## 시간과 토큰

원문 대조까지 포함해 처음부터 끝까지 한 번씩 돌려 잰 값입니다. Claude Opus 5.5를 썼습니다.

| | 논문 | 시간 | 출력 토큰 | 입력 토큰 (캐시 포함) |
|---|---|---|---|---|
| paper2arch | Mixtral, 13쪽 | 7분 | 4.1만 | 248만 |
| paper2arch | DETR, 26쪽 | 14분 | 7.7만 | 489만 |
| paper2ko | Mixtral, 13쪽 | 5분 | 3.6만 | 219만 |
| paper2ko | DETR, 26쪽 | 9분 | 6.2만 | 438만 |

- **구독 요금제**에서는 그만큼 사용 한도에서 빠집니다. 한도를 넘어도 이어 쓰는 사용 크레딧을 켜 두었다면 넘긴 만큼은 돈이 듭니다. 한도의 몇 %인지는 요금제마다 다르고, 공식 환산표가 없습니다.
- **내가 실제로 쓴 양**은 끝난 뒤 Claude Code에서 `/usage`를 입력하면 볼 수 있습니다.
- 입력 토큰은 대부분 캐시 읽기입니다. 모델, 논문 길이, 식과 그림의 수에 따라 달라지고, 같은 논문도 돌릴 때마다 꽤 차이가 납니다.
- paper2ko의 시간에는 PDF 추출이 빠져 있습니다. 추출은 내 컴퓨터에서 돌아 토큰을 쓰지 않습니다.

## Claude Code가 아닌 도구에서

두 스킬은 여러 AI 도구가 함께 쓰는 [Agent Skills](https://agentskills.io) 형식(`SKILL.md`)이라 Claude Code에만 묶여 있지는 않습니다. Codex와 GitHub Copilot 등도 이 형식을 읽습니다. `plugins/paper2arch/skills/paper2arch` 폴더(번역은 `plugins/paper2ko/skills/paper2ko`)를 통째로 프로젝트의 `.agents/skills/` 아래에 복사해 써 볼 수 있습니다.

다만 **지금까지 시험한 것은 Claude Code뿐입니다.** 다른 도구에서는 PDF 쪽을 그림으로 보는 능력과 서브에이전트 기능에 따라 결과가 달라질 수 있습니다.

## 라이선스

- **코드:** [MIT](LICENSE)
- **예시 속 논문 내용:** 각 논문의 라이선스를 따릅니다. 원작과 바꾼 점은 [demo/NOTICE](demo/NOTICE)에 적었습니다.
- **만든 결과물:** 혼자 읽는 용도로 쓰세요. 남에게 보내거나 올릴 때(연구실·스터디 포함)는 그 논문의 라이선스를 먼저 확인하세요. 구조도에는 논문의 Figure를 바탕으로 한 그림, 식, 사진이, 번역본에는 본문 전체가 들어 있습니다. 사진은 논문과 권리자가 다를 수 있으니 따로 확인하세요.

| 논문의 라이선스 (arXiv 초록 쪽의 "view license") | 결과물을 나눠도 되나 |
|---|---|
| CC0 | 됩니다 |
| CC BY, CC BY-SA | 저자, 원문 링크, 라이선스, 바꾼 점을 적으면 됩니다. BY-SA는 같은 라이선스로 나눠야 합니다 |
| CC BY-NC-SA | 위와 같고, 돈벌이가 아닐 때만 됩니다 |
| CC BY-NC-ND | 번역하거나 고친 것은 나눌 수 없습니다 |
| arXiv 비독점 라이선스, 출판사 PDF | 저자나 출판사의 허락이 필요합니다. arXiv에서 무료로 볼 수 있다는 것이 나눠도 된다는 뜻은 아닙니다 |

일반적인 안내이고 법률 자문은 아닙니다. paper2me는 개인이 만든 비공식 프로젝트이며, Anthropic이나 논문 저자와 관계가 없습니다.
