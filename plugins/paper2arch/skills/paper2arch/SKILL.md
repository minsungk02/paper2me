---
name: paper2arch
description: 논문 PDF를 읽고 모델 구조도 한 장(메인 Figure의 모양 + 블록 사이 텐서 shape + Transformer 등 블록 내부 + 논문 기호 + 식 번호 배지)과 그 아래 모든 식 카드(KaTeX)를 단독 HTML로 만든다. 한국어·영어 지원. "구조도 그려줘", "아키텍처 + 수식 정리", "Figure 1 바탕으로 그려줘" 같은 요청에 사용. Turns a paper PDF into a one-page HTML architecture diagram with tensor shapes, block internals and every equation, in Korean or English. Use for "draw the architecture of this paper", "diagram this model", "explain Figure 1 with shapes and equations".
argument-hint: <논문 폴더 또는 PDF> [ko|en] [Figure 번호]
---

# 논문 구조 + 식 대응 시트

결과는 논문 폴더의 `figures/`에 둔다. PDF 경로를 받았으면 그 PDF가 있는 폴더가 논문 폴더다.

| 언어 | 원본 (고칠 때는 이 파일) | 결과 (단독 HTML, KaTeX CDN이라 인터넷 필요) |
|---|---|---|
| 한국어 | `figures/arch-sheet.fig.js` | `figures/arch-sheet.html` |
| 영어 | `figures/arch-sheet.en.fig.js` | `figures/arch-sheet.en.html` |

그리는 규칙은 [reference/visual-grammar.md](reference/visual-grammar.md). 완성 예시는 둘이다:
- [examples/wote.fig.js](examples/wote.fig.js): 한국어. 실제 논문(자율주행). Transformer·query 계열, 패널 3개, 학습·추론 비교표
- [examples/toy-dual.fig.js](examples/toy-dual.fig.js): 영어. 가상 모델. 이중 encoder·행렬, 확대 띠, 숫자 예시, 줄 정렬 비교

## 0. 준비
1. **언어**: 인자에 `ko`/`en`이 있으면 그것, 없으면 사용자가 요청에 쓴 언어. 시트의 모든 글(부제·라벨·범례·카드 설명)과 사용자에게 하는 말을 그 언어로 쓴다. 맨 위 제목만 언어와 상관없이 `<모델 이름> Architecture`다. 이 문서와 예시가 한국어라도 영어 시트에 한국어를 섞지 않는다.
   **Figure 번호**: 인자에 숫자가 있으면 그 번호의 Figure를 메인 Figure로 쓴다. 없으면 전체 구조를 보여 주는 Figure를 고른다.
2. **PDF**: 폴더에 PDF가 하나면 그것을 쓴다. 여러 개면 어느 것인지 묻고, 없으면 PDF를 넣어 달라고 말하고 멈춘다.
3. **프로그램**: 아래를 확인하고, 없는 것만 무엇이 왜 필요한지 말한 뒤 동의를 받아 설치한다. 명령은 macOS·Linux·Windows(PowerShell)에서 같다. 경로는 큰따옴표로 감싸고 `/`로 쓴다.
   - **Python 3.9 이상**: `python3 --version`. 안 되거나 3.9보다 낮으면 `python`, `py -3` 순서로 보고, 되는 이름을 아래 명령의 `python3` 자리에 쓴다(Windows의 `python3`는 Store로 보내는 빈 이름일 수 있다).
   - **poppler**(PDF 쪽 읽기): `pdftoppm -v`
   - Chrome · Edge · Chromium 가운데 하나(자동 점검). 스크립트가 알아서 찾는다. 없어도 HTML은 만들 수 있으니 설치를 권하지 않는다.

   | | macOS | Windows | Ubuntu · Debian |
   |---|---|---|---|
   | Python | `brew install python` | `winget install --id=Python.Python.3.13 -e --source winget --accept-source-agreements --accept-package-agreements` | `sudo apt install python3` |
   | poppler | `brew install poppler` | `winget install --id=oschwartz10612.Poppler -e --source winget --accept-source-agreements --accept-package-agreements` | `sudo apt install poppler-utils` |

   - `sudo`나 관리자 암호가 필요한 명령은 사용자에게 직접 실행해 달라고 한다.
   - Mac에 `brew`가 없으면 https://brew.sh 의 설치 명령을 사용자에게 직접 실행해 달라고 한다.
   - Windows에서 설치했으면 **터미널 창까지 모두 닫고 새 창에서** Claude Code를 열어(VS Code나 데스크톱 앱이면 그 앱을 완전히 종료했다가 다시 열어) 같은 명령을 다시 입력하라고 말하고 멈춘다. 같은 창에서 Claude Code만 다시 켜면 새 프로그램을 찾지 못한다.
4. 같은 이름의 시트가 이미 있으면 덮어쓰지 않는다. 고칠지 새로 만들지 묻는다.

## 1. 재료 모으기 (그리기 전에 전부)
1. 폴더에 사용자의 노트(`notes.md` 등)가 있으면 먼저 읽는다. 이미 정리된 shape·식을 다시 만들지 않는다. 없으면 넘어간다.
2. PDF를 Read로 직접 본다: 메인 구조 Figure 쪽, Method 전체, 번호 식이 있는 모든 쪽, 구현 세부, 구조를 설명하는 부록.
3. **이미지**: 메인 Figure에 사진이나 출력 예시가 있으면 그 이미지를 PDF에서 꺼내 `figures/img/`에 둔다. 없으면 같은 논문의 다른 Figure에서 찾는다(visual-grammar.md 13절).
4. 표 세 개를 머릿속(또는 메모)에 만든다:
   - **블록 목록**: Figure의 큰 칸 → 블록 → 입력·출력 shape(기호) → 근거(논문 쪽 / 추정).
   - **기호 목록**: 논문 기호 LaTeX → 뜻 → 처음 나온 식.
   - **식 목록**: 번호 → LaTeX(PDF를 보고 옮김) → 계산되는 그림 위치 → 한 줄 뜻 → 쪽.
5. Figure에 없지만 본문이 설명하는 내부(Transformer 층, query 생성, 입력 전처리, 추론 cost, 평가 방식 등)는 넣되 "그림 원본에 없던 단계"로 표시한다.
   논문에 없는 연결은 만들지 않는다. 추정 shape는 `kind:'est'`.
6. 번호 식이 없는 논문은 의사코드·본문 문장을 식으로 옮기고 "번호는 이 시트용"이라고 밝힌다(`badgePrefix:'식 '`, 영어는 `'Eq. '`).
7. 사용자가 그림에서 바로 답을 보고 싶어 할 질문을 한두 개 적어 둔다(예: "encoder에 무엇이 들어가나"). 3절 검증의 기준이 된다.

**출처 규칙**: 수치·식·주장에는 쪽과 절을 단다(`p.3 Sec 3.2`). 논문에 없는 내용을 논문 주장처럼 쓰지 않는다. 덧붙인 설명은 `[보충 설명]`(영어 `[Added]`), 해석은 `[해석]`(`[Interpretation]`)으로 표시한다. 계산하거나 반올림한 shape도 그렇다고 밝힌다. 그 논문이 글로 적지 않은 일반적인 구조(residual, 정규화, causal mask, 출력 층 등)를 그리면 그것도 `[보충 설명]`이다. 직접 열어 보지 않은 코드나 다른 논문을 근거로 적지 않는다. 논문 기호를 다른 뜻으로 다시 쓰지 않고, 시트에서만 쓰는 약칭은 범례에 밝힌다. 한국어 시트에서도 모듈 이름과 굳어진 용어는 원문 그대로 쓴다.

## 2. 그리기
1. **메인 Figure에서 출발한다.** Figure의 모양 어휘(블록 모양·색·배치·번호)를 재현하고 그 위에 shape·내부·식 배지를 끼운다.
   배치 유형(다시 그리기 / 원본 Figure + 둘레 확대 / 확대 띠 / 줄 정렬 비교)은 visual-grammar.md 0절 표에서 고른다.
2. 가까운 예시를 맨 위 표의 원본 파일 이름으로 복사하고 `lang`과 내용을 그 논문 것으로 바꾼다. 예시의 문장·숫자·출처 주석을 남기지 않는다.
   제목은 언제나 `<모델 이름> Architecture`다. 논문 제목 전체와 Figure 번호는 부제 첫머리에 쓴다(visual-grammar.md 1절).
   API는 `PaperFig.render({lang, title, subtitle, W, H, draw(F), eqs})` 하나다. 부품은 visual-grammar.md 11절 목록을 따른다.
3. 순서: 큰 칸(panel·frame) → 입력(5절 부품) → 블록과 화살표(shape 라벨) → 블록 내부(transformer, 확대 칸)
   → chip → 배지 → note → 범례(legend 또는 legendRow) → eqs.
4. 색: Figure에 고유한 색 규칙이 있으면 그 색(`fig*` tone)을 따르고 범례에 밝힌다. 없으면 역할별 색 표. 원본에 없던 단계는 주황.
   도형 색은 `F.TONE`·`F.PANEL`의 이름으로만 쓴다(글자색·보조선 회색은 예외). `tokens`·`group`은 hex, 화살표는 정해진 다섯 색만 받는다(visual-grammar.md 4절).
5. 라이브러리에 없는 모양은 fig.js 안의 지역 helper(`F.mk`, `F.G`, `F.addText`, `F.anchors`)로 만든다(visual-grammar.md 12절).
   **스킬 폴더의 `assets/`는 고치지 않는다.** 플러그인을 업데이트하면 사라진다.
6. **이미지 자리에는 1절에서 꺼낸 실제 이미지를 넣는다**(`thumb({href})` · `cams({hrefs})` · `photos({hrefs})`). "입력 이미지"라고 쓴 빈 상자로 두지 않는다. 경로는 fig.js 기준 상대 경로 문자열로 쓴다. 빌드가 HTML에 내장한다(13절).

## 3. 빌드 · 검증 (통과 기준: 아래 명령이 `result OK` + 스크린샷 육안 확인)
```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/build.py" "<논문 폴더>/figures/arch-sheet.fig.js" --check --shot "<임시 폴더>/arch.png"
```
- 자동 점검: 제목 형식, KaTeX 오류 0, 모든 식 카드에 그림 배지(또는 `where`에 `그림에 없음` / `Not in the figure`), 카드 없는 배지 0, 그림 밖으로 나간 것 0, 내장되지 않은 이미지 0, 영어 시트에 한글 0.
- 스크린샷을 Read로 열어 겹침·잘림·선이 글자를 지나가는지 본다(작아서 안 보이면 `build.py --zoom <x,y,너비,높이> "<임시 폴더>/arch.png"`로 그 부분만 잘라서 본다). 고치고 다시 빌드.
- visual-grammar.md 14절 점검표를 본다. 식·수치·쪽 번호는 PDF 해당 쪽을 다시 보고 대조한다. 자동 점검은 내용이 논문과 맞는지 보지 못한다.
- `result UNCHECKED`는 브라우저나 인터넷(KaTeX CDN)이 없거나 브라우저가 멈춰서 점검하지 못한 것이다. 이유는 바로 윗줄에 나온다. 통과로 보지 말고, 고칠 수 없으면 사용자에게 브라우저로 열어 맨 아래 점검 줄을 봐 달라고 말한다.
- `Running as root without --no-sandbox`가 나오면(root로 도는 컨테이너) 브라우저의 보호 기능을 끄는 일이니 사용자에게 먼저 묻는다. 허락하면 `exec <브라우저 경로> --no-sandbox "$@"` 한 줄을 넣은 셸 스크립트를 만들어 실행 권한을 주고, 환경변수 `PAPER2ME_BROWSER`에 그 경로를 넣어 다시 돌린다.
- `the drawing code stopped with an error`는 fig.js의 문법·실행 오류다. 아래에 나온 오류 문구를 보고 고친다.

## 4. 마무리
- 사용자에게 결과 HTML의 위치와 읽는 법 두세 줄(파랑/회색 shape, 배지 ↔ 카드, 원본에 없던 단계), 추정한 부분만 짧게 말한다.
- 시트에는 논문의 내용과 Figure를 바탕으로 한 그림이 들어 있다. 사용자가 공개하려 하면 논문의 라이선스를 먼저 확인하라고 알린다. 원본 Figure나 논문 속 사진을 그대로 넣었으면 어느 것인지 말하고, 사진은 논문과 권리자가 다를 수 있다고 알린다.
