<p align="center">
  <img src="demo/img/banner.png" width="100%" alt="paper2me: 논문 PDF 하나로 한국어 번역본, 구조도, 발표 PPT까지">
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

논문 PDF 하나를 넣으면 **한국어 번역본, 구조도, 발표 PPT 초안**을 만들어 주는 [Claude Code](https://claude.com/claude-code) 스킬 모음입니다. 한 번에 다 만들 수도 있고, 필요한 것만 골라 쓸 수도 있습니다.

<table>
  <tr><th width="200">스킬</th><th width="560">하는 일</th><th width="240">결과 언어</th></tr>
  <tr><td><a href="plugins/paper2me/README.md"><b>paper2me</b></a></td><td>아래 셋을 한 번에. 앞에서 만든 것을 뒤에서 다시 씀</td><td>한국어</td></tr>
  <tr><td><a href="plugins/paper2ko/README.md"><b>paper2ko</b></a></td><td>논문 전체 한국어 번역본 (HTML + PDF)</td><td>한국어</td></tr>
  <tr><td><a href="plugins/paper2arch/README.ko.md"><b>paper2arch</b></a></td><td>텐서 크기까지 채운 구조도 한 장 + 모든 식 카드</td><td>한국어 · 영어</td></tr>
  <tr><td><a href="plugins/paper2ppt/README.md"><b>paper2ppt</b></a></td><td>PowerPoint에서 바로 고칠 수 있는 발표 초안</td><td>한국어</td></tr>
</table>

> **English** — Claude Code skills that make research papers easier to read. `paper2arch` turns a paper PDF into a one-page architecture diagram with tensor shapes and every equation, in English or Korean. The other three write in Korean: `paper2ko` translates the whole paper (HTML and PDF), `paper2ppt` drafts an editable PowerPoint talk, and `paper2me` runs all three. [Read the English guide →](plugins/paper2arch/README.md)

## 이렇게 동작해요

![논문 PDF 한 편에 /paper2me를 입력하면 한국어 번역본과 구조도가 만들어지고, 이어서 발표 PPT가 만들어지는 과정](demo/img/pipeline.gif)

<sub>예시 논문: [DETR](https://arxiv.org/abs/2005.12872) (Carion et al., 2020, CC0). 구조도와 발표 자료의 그림은 대부분 다시 그리고 본문은 번역했습니다. 자세한 출처는 [demo/NOTICE](demo/NOTICE)에 있습니다.</sub>

번역본과 구조도를 동시에 만들고, 발표 PPT는 구조도의 블록 이름, 텐서 크기, 색, 사진을 이어받아 만듭니다. 그림은 과정을 줄여 보여 주는 애니메이션이고, 실제로는 스킬 하나에 5~20분, 셋을 한 번에 하면 30분쯤 걸립니다([시간과 토큰](#시간과-토큰)).

만든 뒤에는 자동 점검을 하고, 고칠 곳이 나오면 앞 단계로 돌아가 고칩니다.

- **paper2arch**는 식이 제대로 그려졌는지, 번호가 서로 맞는지, 그림 밖으로 나간 것이 없는지를 봅니다.
- **paper2ko**는 절, 식, 그림, 표, 인용 번호, 숫자 가운데 빠진 것이 없는지를 봅니다.
- **paper2ppt**는 글이 상자를 넘거나 겹치지 않는지, 글자가 너무 작지 않은지, 클릭 수가 발표자 노트와 맞는지를 봅니다.

이 점검은 프로그램이 하는 것이라 뜻이 맞는지는 보지 못합니다. 그래서 마지막에 **결과물을 만들지 않은 AI가 논문 원문과 한 번 더 대조하고**, 틀린 곳을 고친 뒤 무엇을 고쳤는지 쪽 번호와 함께 알려 줍니다. 그래도 놓치는 것이 있을 수 있으니 중요한 식과 숫자, 문장은 원문과 함께 보세요.

## 이렇게 만들어져요

### 구조도: DETR · 물체 검출

```
/paper2arch ./detr ko
```

[![DETR 구조도](demo/detr.ko.png)](demo/detr.ko.png)

<table>
  <tr><th width="300">그림에서</th><th width="700">뜻</th></tr>
  <tr><td><b>파랑 굵은 글씨</b> <code>100×256</code></td><td>논문에 적힌 텐서 shape</td></tr>
  <tr><td><b>초록 고정폭 글씨</b></td><td>논문에 없어 저자의 공개 코드에서 확인한 값. 마우스를 올리면 코드의 파일과 줄이 나옴 (아래 WoTE 예시)</td></tr>
  <tr><td><b>회색 기울임</b></td><td>계산하거나 추정한 값</td></tr>
  <tr><td><b>검정 번호</b> <code>(3)</code></td><td>그 자리에서 계산되는 식. 그림 아래 식 카드와 번호가 같음</td></tr>
  <tr><td><b>주황 동그라미</b> <code>가</code> <code>나</code> <code>다</code></td><td>같은 글자가 붙은 확대 칸에서 내부를 자세히 보여 줌</td></tr>
  <tr><td><b>사진</b></td><td>그 논문에 실린 실제 이미지</td></tr>
</table>

<details>
<summary><b>그림 아래에 이어지는 식 카드 보기</b></summary>
<br>

[![DETR 식 카드](demo/detr.ko.eq.png)](demo/detr.ko.eq.png)

</details>

### 발표 PPT: 같은 논문으로

```
/paper2ppt ./detr 15
```

[![DETR 발표 덱](demo/detr.deck.png)](demo/detr.deck.png)

구조도는 도형, 수식은 PowerPoint 수식, 그래프는 PowerPoint 차트라 받은 뒤에 바로 고칠 수 있습니다. 이미지로 남는 것은 사진과 논문의 결과 그림뿐입니다. 클릭 순서와 발표자 노트(대본, 예상 질문, 논문 쪽 번호)도 들어 있습니다. [18장 모두 보기](plugins/paper2ppt/skills/paper2ppt/examples/DETR/slides.png)

발표에 그대로 쓰는 완성본이 아니라 **초안**입니다. 이 예시도 만든 뒤 화면을 보며 몇 곳을 다듬었습니다.

### 전체 번역: Mixtral 8x7B

```
/paper2ko ./mixtral
```

[![Mixtral 한국어 번역본](demo/mixtral.translation.png)](demo/mixtral.translation.png)

부록까지 모두 옮기고, 원문에 앞뒤가 안 맞는 곳이 있으면 고치지 않고 역주로 알려 줍니다. 같은 번역본이 두 가지 파일로 나오니 **공부하던 방식대로** 골라 쓰면 됩니다.

<table>
  <tr><th width="200">파일</th><th width="800">이럴 때</th></tr>
  <tr><td><b>HTML</b></td><td>컴퓨터에서 바로 읽을 때. 브라우저에서 열어 펜, 형광펜, 메모로 필기합니다</td></tr>
  <tr><td><b>PDF</b></td><td>Zotero나 Goodnotes에 넣어 원문 논문처럼 필기할 때. 목차와 글자 선택이 됩니다</td></tr>
</table>

이 예시도 번역한 뒤 원문과 대조해 표현과 그림 몇 곳을 손본 것입니다.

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

<sub>원작: [Mixtral of Experts](https://arxiv.org/abs/2401.04088) (Jiang et al., 2024), [WoTE](https://arxiv.org/abs/2504.01941) (Li et al., 2025). 둘 다 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)이고, 그림을 다시 그리고 설명을 더했습니다. WoTE 논문 속 주행 사진은 권리자가 다를 수 있어 여기서는 그림으로 바꿨습니다. 직접 만들면 논문에 실린 사진이 들어갑니다.</sub>

그림을 누르면 크게 볼 수 있고, 실제 결과는 식 카드까지 이어지는 HTML 파일 하나입니다. 구조도 예시는 모두 스킬로 만든 뒤 원문과 대조해 손본 것입니다.

## 설치

미리 있어야 하는 것은 [Claude Code](https://claude.com/claude-code)와 [Git](https://git-scm.com/downloads)뿐입니다. Claude Code 안에서 한 줄씩 입력하면 네 스킬이 모두 설치됩니다.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2me@paper2me
```

`/plugin`이 없는 데스크톱 앱에서는 터미널에 `claude plugin marketplace add minsungk02/paper2me`와 `claude plugin install paper2me@paper2me`를 입력한 뒤 새 대화를 여세요.

필요한 것만 쓰려면 둘째 줄 대신 아래에서 골라 설치하세요.

```
/plugin install paper2arch@paper2me
```
```
/plugin install paper2ko@paper2me
```
```
/plugin install paper2ppt@paper2me
```

스킬 자체는 글과 작은 스크립트뿐입니다. 스킬이 쓰는 프로그램은 **처음 실행할 때 Claude가 확인하고, 없는 것만 물어본 뒤 대신 설치합니다.** 관리자 암호가 필요한 것은 입력할 명령을 알려 줍니다(Mac에 [Homebrew](https://brew.sh)가 없을 때 등).

<table>
  <tr><th width="280">쓰는 프로그램</th><th width="220">paper2arch</th><th width="260">paper2ko</th><th width="240">paper2ppt</th></tr>
  <tr><td>Python 3.9 이상, poppler (PDF 읽기)</td><td>필요</td><td>필요</td><td>poppler와 uv 필요</td></tr>
  <tr><td>Chrome이나 Edge</td><td>자동 점검에 사용</td><td>수식 점검과 PDF 만들기에 사용</td><td>없어도 됨</td></tr>
  <tr><td>MinerU (모델까지 몇 GB)</td><td><b>필요 없음</b></td><td>필요</td><td><b>필요 없음</b></td></tr>
  <tr><td>LibreOffice (수백 MB)</td><td>필요 없음</td><td>필요 없음</td><td>화면 확인에 사용</td></tr>
</table>

<table>
  <tr><th width="400">컴퓨터</th><th width="250">paper2arch, paper2ppt</th><th width="350">paper2ko, paper2me</th></tr>
  <tr><td>Mac (M1 이후)</td><td>✅</td><td>✅ macOS 14 이상</td></tr>
  <tr><td>Windows 10 · 11 (Intel · AMD)</td><td>✅</td><td>✅</td></tr>
  <tr><td>Linux (Ubuntu · Debian 등)</td><td>✅</td><td>✅</td></tr>
  <tr><td>Intel Mac, Windows ARM</td><td>시험하지 않음</td><td>❌ 번역에 쓰는 MinerU가 지원하지 않음. paper2me는 <code>번역 빼고</code>를 붙이면 되지만 시험하지 않음</td></tr>
</table>

Mac에서는 논문을 넣어 끝까지 써 봤습니다. Windows와 Linux는 GitHub의 컴퓨터로 자동 검사만 했고, 개인 PC에서 끝까지 써 보지는 못했습니다. Windows에서 LibreOffice로 발표 자료의 화면을 확인하는 단계는 자동 검사에도 들어 있지 않습니다. 안 되는 곳이 있으면 [Issues](https://github.com/minsungk02/paper2me/issues)에 알려 주세요.

### 업데이트

이미 쓰고 있다면 터미널에 차례로 입력하고 Claude Code를 다시 시작하세요. 새로 나온 paper2ppt와 paper2me까지 함께 설치되고, 만들어 둔 결과물은 그대로 있습니다.

```
claude plugin marketplace update paper2me
```
```
claude plugin install paper2me@paper2me
```

전에 설치한 스킬을 새 버전으로 올리는 명령은 따로 있습니다. 설치한 것만 입력하세요.

```
claude plugin update paper2arch@paper2me
```
```
claude plugin update paper2ko@paper2me
```

앞으로 저절로 받으려면 Claude Code에서 `/plugin`을 열고 **Marketplaces** 탭에서 `paper2me`의 자동 업데이트를 켜세요.

## 사용

논문마다 폴더를 하나씩 만들어 PDF를 넣고, 그 폴더를 넘깁니다. 도중에 Claude Code가 명령을 실행해도 되는지 물으면 답할 때까지 멈춰 있으니, 처음 몇 분은 화면을 보고 있는 편이 좋습니다.

<table>
  <tr><th width="500">입력</th><th width="500">결과</th></tr>
  <tr><td><code>/paper2me ./my-paper</code></td><td>번역본, 구조도, 발표 덱을 모두</td></tr>
  <tr><td><code>/paper2arch ./my-paper</code></td><td>구조도. 지금 쓰는 언어로</td></tr>
  <tr><td><code>/paper2arch ./my-paper en</code></td><td>구조도. 영어로</td></tr>
  <tr><td><code>/paper2arch ./my-paper ko 2</code></td><td>구조도. 한국어로, Figure 2를 바탕으로</td></tr>
  <tr><td><code>/paper2arch ./my-paper https://github.com/…</code></td><td>구조도. 논문에 없는 값은 이 코드에서</td></tr>
  <tr><td><code>/paper2ko ./my-paper</code></td><td>논문 전체 번역</td></tr>
  <tr><td><code>/paper2ko ./my-paper 3.1-3.4</code></td><td>3.1절부터 3.4절까지만 번역</td></tr>
  <tr><td><code>/paper2ppt ./my-paper 10</code></td><td>10분 발표용 PowerPoint. 숫자를 빼면 15분</td></tr>
</table>

구조도는 그 폴더의 `figures/`에, 번역본은 `translation.html`과 `translation_<논문>.pdf`로, 발표 덱은 `slides/<논문>.pptx`로 생깁니다. 덱을 고치고 싶으면 "6쪽 그림에서 encoder를 더 크게"처럼 말하세요. 그곳만 바꿉니다.

결과물은 내 컴퓨터에만 저장됩니다. 다만 스킬이 읽은 논문 내용은 쓰고 있는 AI 회사(Claude Code면 Anthropic)로 보내지니, 심사 중이거나 공개되지 않은 원고는 넣지 마세요.

## 시간과 토큰

원문 대조까지 포함해 처음부터 끝까지 한 번씩 돌려 잰 시간과 토큰입니다. 입력 토큰에는 캐시가 들어 있고, Claude Opus 5.5를 썼습니다.

<table>
  <tr><th width="240">스킬</th><th width="380">Mixtral (13쪽)</th><th width="380">DETR (26쪽)</th></tr>
  <tr><td>paper2arch</td><td><b>10분</b><br>출력 5.2만 · 입력 496만</td><td><b>18분</b><br>출력 9.2만 · 입력 887만</td></tr>
  <tr><td>paper2ko</td><td><b>5분</b><br>출력 3.6만 · 입력 219만</td><td><b>9분</b><br>출력 6.2만 · 입력 438만</td></tr>
</table>

<table>
  <tr><th width="240">스킬</th><th width="380">논문</th><th width="380">시간과 토큰</th></tr>
  <tr><td>paper2ppt</td><td>Deformable DETR (16쪽), 15분 발표</td><td><b>17분</b><br>출력 9.0만 · 입력 602만</td></tr>
  <tr><td>paper2ppt</td><td>WOD-E2E (15쪽, 데이터셋 논문), 15분 발표</td><td><b>19분</b><br>출력 10.0만 · 입력 776만</td></tr>
  <tr><td>paper2me (셋을 한 번에)</td><td>DETR (26쪽), 15분 발표</td><td><b>30분</b><br>출력 18.1만 · 입력 1,997만</td></tr>
  <tr><td>paper2me (구조도 없이 번역과 덱)</td><td>Data-Centric AD (12쪽, 서베이), 15분 발표</td><td><b>19분</b><br>출력 14.3만 · 입력 1,299만</td></tr>
</table>

- 구독 요금제에서는 그만큼 사용 한도에서 빠지고, 사용 크레딧을 켜 두었다면 한도를 넘긴 만큼 돈이 듭니다. 실제로 쓴 양은 끝난 뒤 `/usage`로 볼 수 있습니다.
- 입력 토큰은 대부분 캐시 읽기이고, 모델과 논문에 따라 꽤 달라집니다. paper2ko의 시간에는 토큰을 쓰지 않는 PDF 추출이 빠져 있습니다.
- paper2me를 잰 DETR은 paper2ppt에 예시 덱이 들어 있는 논문이라, 다른 논문은 덱을 만드는 데 더 걸릴 수 있습니다. 또 도중에 검토용으로 다른 모델이 세 번 불려, 토큰에는 그 몫(약 52만)이 빠져 있습니다.

## Claude Code가 아닌 도구에서

이 스킬들은 여러 AI 도구가 함께 쓰는 [Agent Skills](https://agentskills.io) 형식이라 Codex나 GitHub Copilot 등도 읽을 수 있습니다. `plugins/paper2arch/skills/paper2arch` 폴더(번역은 `plugins/paper2ko/skills/paper2ko`, 발표 덱은 `plugins/paper2ppt/skills/paper2ppt`)를 통째로 프로젝트의 `.agents/skills/` 아래에 복사해 써 보세요. 다만 **지금까지 시험한 것은 Claude Code뿐입니다.**

## 라이선스

- **코드:** [MIT](LICENSE)
- **예시 속 논문 내용:** 각 논문의 라이선스를 따릅니다. 원작과 바꾼 점은 [demo/NOTICE](demo/NOTICE)와 [paper2ppt의 NOTICE](plugins/paper2ppt/NOTICE)에 적었습니다.
- **구조도와 번역본:** 혼자 읽는 용도로 쓰세요. 남에게 보내거나 올릴 때(연구실·스터디 포함)는 그 논문의 라이선스를 먼저 확인하세요. 구조도에는 논문의 Figure를 바탕으로 한 그림, 식, 사진이, 번역본에는 본문 전체가 들어 있습니다. 사진은 논문과 권리자가 다를 수 있으니 따로 확인하세요.
- **발표 덱:** 발표할 때 쓰라고 만든 것입니다. 논문의 그림과 사진이 들어 있으니 출처를 밝히고, 파일을 나눠 주거나 인터넷에 올릴 때는 역시 라이선스를 먼저 확인하세요.

<details>
<summary><b>논문 라이선스별로 결과물을 나눠도 되는지 보기</b></summary>
<br>

<table>
  <tr><th width="400">논문의 라이선스 (arXiv 초록 쪽의 "view license")</th><th width="600">결과물을 나눠도 되나</th></tr>
  <tr><td>CC0</td><td>됩니다</td></tr>
  <tr><td>CC BY, CC BY-SA</td><td>저자, 원문 링크, 라이선스, 바꾼 점을 적으면 됩니다. BY-SA는 같은 라이선스로 나눠야 합니다</td></tr>
  <tr><td>CC BY-NC-SA</td><td>위와 같고, 돈벌이가 아닐 때만 됩니다</td></tr>
  <tr><td>CC BY-NC-ND</td><td>번역하거나 고친 것은 나눌 수 없습니다</td></tr>
  <tr><td>arXiv 비독점 라이선스, 출판사 PDF</td><td>저자나 출판사의 허락이 필요합니다. arXiv에서 무료로 볼 수 있다는 것이 나눠도 된다는 뜻은 아닙니다</td></tr>
</table>

</details>

일반적인 안내이고 법률 자문은 아닙니다. paper2me는 개인이 만든 비공식 프로젝트이며, Anthropic이나 논문 저자와 관계가 없습니다.
