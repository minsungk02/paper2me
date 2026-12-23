# paper2arch

논문 PDF를 읽고 **구조도 한 장과 모든 식 카드**를 HTML 파일 하나로 만드는 Claude Code 스킬입니다. [English](README.md)

- 논문의 메인 Figure에서 출발해 블록 사이 **텐서 shape**와 Transformer 같은 **블록 내부**를 채웁니다.
- 식마다 번호 배지가 있어, 그 식이 **그림의 어디에서 계산되는지** 바로 찾을 수 있습니다. 그림에 자리가 없는 식은 카드에 그렇게 적습니다.
- 입력 사진이나 출력 예시 자리에는 **그 논문에 실린 실제 이미지**를 넣습니다.
- 값마다 **어디서 왔는지**를 글자 모양으로 구분합니다. 논문에서 먼저 찾고, 없으면 저자의 공개 코드에서, 그래도 없으면 계산하거나 추정합니다. 끝내 알 수 없는 값은 짐작하지 않고 `N×d` 같은 기호로 남깁니다.

<table>
  <tr><th width="300">글자 모양</th><th width="700">어디서 온 값인가</th></tr>
  <tr><td><b>파랑 굵게</b></td><td>논문에 적혀 있음</td></tr>
  <tr><td><b>초록 고정폭</b></td><td>저자의 공개 코드에서 확인함. 마우스를 올리면 파일과 줄이 나옴</td></tr>
  <tr><td><b>회색 기울임</b></td><td>계산하거나 추정함</td></tr>
</table>

[![DETR 구조도](../../demo/detr.ko.png)](../../demo/detr.ko.png)

다른 예시는 [첫 화면](../../README.md#이렇게-만들어져요)에 있습니다.

## 준비물

미리 있어야 하는 것은 [Claude Code](https://claude.com/claude-code)와 [Git](https://git-scm.com/downloads)뿐입니다. 나머지는 처음 실행할 때 Claude가 확인하고, 없는 것만 물어본 뒤 대신 설치합니다. 관리자 암호가 필요한 것은 입력할 명령을 알려 줍니다(Mac에 [Homebrew](https://brew.sh)가 없을 때 등).

<table>
  <tr><th width="250">프로그램</th><th width="375">쓰는 곳</th><th width="375">없으면</th></tr>
  <tr><td>Python 3.9 이상</td><td>HTML 만들기</td><td>쓸 수 없음</td></tr>
  <tr><td>poppler</td><td>PDF 쪽을 그림으로 읽기</td><td>쓸 수 없음</td></tr>
  <tr><td>Chrome이나 Edge</td><td>완성된 시트 자동 점검</td><td>HTML은 만들어지고 점검만 빠짐</td></tr>
</table>

macOS, Windows, Linux에서 씁니다. 어디까지 시험했는지는 [첫 화면](../../README.md#설치)에 있습니다. 결과 HTML은 수식을 그릴 때 인터넷(KaTeX CDN)을 씁니다.

## 설치

Claude Code 안에서 두 줄을 차례로 입력합니다.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2arch@paper2me
```

나중에 새 버전을 받으려면 터미널에서 `claude plugin update paper2arch@paper2me`를 실행하고 Claude Code를 다시 시작합니다.

## 사용

<table>
  <tr><th width="500">입력</th><th width="500">결과</th></tr>
  <tr><td><code>/paper2arch ./my-paper</code></td><td>지금 쓰는 언어로</td></tr>
  <tr><td><code>/paper2arch ./my-paper en</code></td><td>영어로</td></tr>
  <tr><td><code>/paper2arch ./my-paper ko 2</code></td><td>한국어로, Figure 2를 바탕으로</td></tr>
  <tr><td><code>/paper2arch ./my-paper https://github.com/…</code></td><td>논문에 없는 값은 이 코드에서 찾기</td></tr>
</table>

`./my-paper`는 PDF가 든 폴더나 PDF 파일입니다. 결과는 그 폴더의 `figures/`에 생깁니다.

<table>
  <tr><th width="450">파일</th><th width="550">내용</th></tr>
  <tr><td><code>arch-sheet.html</code> / <code>arch-sheet.en.html</code></td><td>완성된 시트. 브라우저로 엽니다</td></tr>
  <tr><td><code>arch-sheet.fig.js</code> / <code>arch-sheet.en.fig.js</code></td><td>그림의 원본. 고치고 싶으면 Claude에게 "이 부분 바꿔 줘"라고 하면 됩니다</td></tr>
</table>

## 알아 둘 점

- 논문에 없는 값이 있으면 저자의 GitHub 저장소에서 코드만 임시 폴더에 받아 **읽기만 합니다**. 설치하거나 실행하지 않습니다. 저자가 올린 것으로 확인되지 않은 코드는 쓰지 않습니다. 직접 넘긴 주소는 이 확인 없이 씁니다. 코드를 보지 않게 하려면 `코드는 보지 마`라고 덧붙이세요.
- 식과 숫자는 Claude가 PDF를 보고 옮긴 것이라 틀릴 수 있습니다. 자동 점검은 그려진 모양과 배지만 보고, 내용은 시트를 만들지 않은 AI가 원문과 한 번 더 대조합니다. 그래도 놓칠 수 있으니 중요한 곳은 카드에 적힌 쪽 번호로 원문을 확인하세요.
- 만든 시트를 남에게 보내거나 올리려면 논문의 라이선스를 먼저 확인하세요. 시트에는 논문의 Figure를 바탕으로 한 그림과 식이 들어 있습니다. 원본 Figure나 논문 속 사진이 그대로 들어갈 수도 있는데, 사진은 논문과 권리자가 다를 수 있습니다.
