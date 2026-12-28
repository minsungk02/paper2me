# paper2me

논문 PDF 하나를 넣으면 **번역본, 구조도, 발표 PPT 초안**을 한 번에 만드는 Claude Code 스킬입니다. [paper2ko](../paper2ko/README.md), [paper2arch](../paper2arch/README.ko.md), [paper2ppt](../paper2ppt/README.md)를 이어서 돌리고, 앞에서 만든 것을 뒤에서 다시 씁니다.

```
논문 PDF ─┬─ paper2ko   → translation.html, translation_<논문>.pdf
          └─ paper2arch → figures/arch-sheet.html
                             └─ paper2ppt → slides/<논문>.pptx
```

번역과 구조도는 동시에 만들고, 덱은 구조도의 블록 이름, 텐서 shape, 색, 사진을 이어받아 만듭니다.

## 설치

두 줄이면 네 스킬이 모두 설치됩니다.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2me@paper2me
```

쓰는 프로그램은 세 스킬의 것을 합친 것입니다. 처음 실행할 때 한 번에 확인하고, 없는 것만 물어본 뒤 설치합니다. 그중 번역에 쓰는 MinerU가 모델까지 몇 GB로 가장 큽니다.

## 사용

<table>
  <tr><th width="450">입력</th><th width="550">결과</th></tr>
  <tr><td><code>/paper2me ./my-paper</code></td><td>번역본, 구조도, 15분 발표용 덱</td></tr>
  <tr><td><code>/paper2me ./my-paper 10</code></td><td>덱을 10분 분량으로</td></tr>
  <tr><td><code>/paper2me ./my-paper 번역 빼고</code></td><td>구조도와 덱만. MinerU가 필요 없음</td></tr>
</table>

이미 만들어 둔 것은 다시 만들지 않습니다. 중간에 멈췄으면 같은 명령을 다시 입력하세요. 하나만 필요하면 그 스킬만 설치해 쓰는 편이 빠르고 토큰도 적게 듭니다.

덱을 고치고 싶으면 "6쪽 그림에서 encoder를 더 크게"처럼 말하세요. 그곳만 바꿉니다. PowerPoint에서 직접 고친 덱도 덮어쓰지 않습니다([덱 고치는 법](../paper2ppt/README.md#고치기)).

## 알아 둘 점

- 처음부터 끝까지 30분쯤 걸립니다. 처음 한 번은 프로그램과 모델을 내려받는 시간이 더 듭니다. 논문별로 잰 시간과 토큰은 [여기](../../README.md#시간과-토큰)에 있습니다.
- 도중에 Claude Code가 명령을 실행해도 되는지 물으면 답할 때까지 멈춥니다. 처음 몇 분은 화면을 보고 있는 편이 좋습니다.
- 서베이처럼 제안한 모델이 없는 논문은 구조도를 건너뛰고 번역본과 덱만 만듭니다.
- 덱은 **초안**입니다. 발표하기 전에 그림과 숫자를 원문과 함께 확인하세요.
- 결과물을 남에게 보내거나 올릴 때는 그 논문의 라이선스를 먼저 확인하세요. 논문별 안내는 [라이선스](../../README.md#라이선스)에 있습니다.
