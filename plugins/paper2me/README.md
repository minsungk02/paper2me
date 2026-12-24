# paper2me

논문 PDF 하나를 넣으면 **번역본, 구조도, 발표 PPT 초안**을 한 번에 만드는 Claude Code 스킬입니다. [paper2ko](../paper2ko/README.md), [paper2arch](../paper2arch/README.ko.md), [paper2ppt](../paper2ppt/README.md)를 순서대로 돌리고, 앞에서 만든 것을 뒤에서 다시 씁니다.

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
