# paper2arch

논문 PDF를 읽고 **구조도 한 장과 모든 식 카드**를 HTML 파일 하나로 만드는 Claude Code 스킬입니다. [English](README.md)

- 논문의 메인 Figure에서 출발해 블록 사이 **텐서 shape**와 Transformer 같은 **블록 내부**를 채웁니다.
- 식마다 번호 배지가 있어, 그 식이 **그림의 어디에서 계산되는지** 바로 찾을 수 있습니다. 그림에 자리가 없는 식은 카드에 그렇게 적습니다.
- 입력 사진이나 출력 예시 자리에는 **그 논문에 실린 실제 이미지**를 넣습니다.
- 논문에 적혀 있거나 논문 값으로 계산한 shape는 파랑, 추정한 shape는 회색 기울임으로 구분합니다. 공개 코드의 값을 썼으면 시트에 밝힙니다.

[![DETR 구조도](../../demo/detr.ko.png)](../../demo/detr.ko.png)

다른 예시는 [첫 화면](../../README.md#이렇게-만들어져요)에 있습니다.

## 준비물

미리 있어야 하는 것은 [Claude Code](https://claude.com/claude-code)와 [Git](https://git-scm.com/downloads)뿐입니다. 나머지는 처음 실행할 때 Claude가 확인하고, 없는 것만 물어본 뒤 대신 설치합니다. 관리자 암호가 필요한 것은 입력할 명령을 알려 줍니다(Mac에 [Homebrew](https://brew.sh)가 없을 때 등).

| 프로그램 | 쓰는 곳 | 없으면 |
|---|---|---|
| Python 3.9 이상 | HTML 만들기 | 쓸 수 없음 |
| poppler | PDF 쪽을 그림으로 읽기 | 쓸 수 없음 |
| Chrome이나 Edge | 완성된 시트 자동 점검 | HTML은 만들어지고 점검만 빠짐 |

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

| 입력 | 결과 |
|---|---|
| `/paper2arch ./my-paper` | 지금 쓰는 언어로 |
| `/paper2arch ./my-paper en` | 영어로 |
| `/paper2arch ./my-paper ko 2` | 한국어로, Figure 2를 바탕으로 |

`./my-paper`는 PDF가 든 폴더나 PDF 파일입니다. 결과는 그 폴더의 `figures/`에 생깁니다.

| 파일 | 내용 |
|---|---|
| `arch-sheet.html` / `arch-sheet.en.html` | 완성된 시트. 브라우저로 엽니다 |
| `arch-sheet.fig.js` / `arch-sheet.en.fig.js` | 그림의 원본. 고치고 싶으면 Claude에게 "이 부분 바꿔 줘"라고 하면 됩니다 |

## 알아 둘 점

- 식과 숫자는 Claude가 PDF를 보고 옮긴 것이라 틀릴 수 있습니다. 자동 점검은 그려진 모양과 배지만 보고, 내용은 시트를 만들지 않은 AI가 원문과 한 번 더 대조합니다. 그래도 놓칠 수 있으니 중요한 곳은 카드에 적힌 쪽 번호로 원문을 확인하세요.
- 만든 시트를 남에게 보내거나 올리려면 논문의 라이선스를 먼저 확인하세요. 시트에는 논문의 Figure를 바탕으로 한 그림과 식이 들어 있습니다. 원본 Figure나 논문 속 사진이 그대로 들어갈 수도 있는데, 사진은 논문과 권리자가 다를 수 있습니다.
