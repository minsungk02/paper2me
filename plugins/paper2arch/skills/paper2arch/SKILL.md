---
name: paper2arch
description: 논문 PDF를 읽고 모델 구조도 한 장(메인 Figure의 모양 + 블록 사이 텐서 shape + Transformer 등 블록 내부 + 논문 기호 + 식 번호 배지)과 그 아래 모든 식 카드(KaTeX)를 단독 HTML로 만든다. 한국어·영어 지원. "구조도 그려줘", "아키텍처 + 수식 정리", "Figure 1 바탕으로 그려줘" 같은 요청에 사용. Turns a paper PDF into a one-page HTML architecture diagram with tensor shapes, block internals and every equation, in Korean or English. Use for "draw the architecture of this paper", "diagram this model", "explain Figure 1 with shapes and equations".
argument-hint: <논문 폴더 또는 PDF> [ko|en] [Figure 번호] [공개 코드 주소]
---

# 논문 구조 + 식 대응 시트

결과는 논문 폴더의 `figures/`에 둔다. PDF 경로를 받았으면 그 PDF가 있는 폴더가 논문 폴더다.

| 언어 | 원본 (고칠 때는 이 파일) | 결과 (단독 HTML, KaTeX CDN이라 인터넷 필요) |
|---|---|---|
| 한국어 | `figures/arch-sheet.fig.js` | `figures/arch-sheet.html` |
| 영어 | `figures/arch-sheet.en.fig.js` | `figures/arch-sheet.en.html` |

Claude Code가 아닌 도구에서 읽고 있다면: `${CLAUDE_SKILL_DIR}`는 이 SKILL.md가 있는 폴더, "Read"는 파일 읽기, "Agent 도구"는 서브에이전트를 뜻한다. PDF 쪽을 그림으로 볼 수 없으면 `pdftoppm -r 110 -png`로 뽑아 이미지로 본다.

그리는 규칙은 [reference/visual-grammar.md](reference/visual-grammar.md). 완성 예시는 셋이다:
- [examples/wote.fig.js](examples/wote.fig.js): 한국어. 실제 논문(자율주행). Transformer·query 계열, 패널 3개, 학습·추론 비교표, 공개 코드에서 확인한 값
- [examples/toy-dual.fig.js](examples/toy-dual.fig.js): 영어. 가상 모델. 이중 encoder·행렬, 확대 띠, 숫자 예시, 줄 정렬 비교
- [examples/unfold.fig.js](examples/unfold.fig.js): 한국어. 가상 모델. **이름만으로는 이해되지 않는 연산을 펼쳐 그리는 법** 세 가지(다시 묶기, 옆에 좁은 길, 고르기)

## 시작하는 말
**도구를 하나도 부르기 전에**, 첫 답을 아래 문장으로 시작한다(영어 시트를 만들 때는 영어로). 숫자를 바꾸거나 이 논문의 사용량을 추측하지 않는다. 대답을 기다리지 않고 곧바로 이어서 한다.
> 참고로 이 작업은 13쪽 논문에 약 10분·500만 토큰, 26쪽 논문에 약 18분·900만 토큰이 들었습니다. Claude Opus 5.5로 공개 코드 확인과 원문 대조까지 한 번씩 잰 값이고, 토큰은 대부분 캐시 읽기입니다. 논문과 모델에 따라, 같은 논문도 돌릴 때마다 달라집니다. 실제로 쓴 양은 끝난 뒤 `/usage`에서 볼 수 있습니다.

## 0. 준비
1. **언어**: 인자에 `ko`/`en`이 있으면 그것, 없으면 사용자가 요청에 쓴 언어. 시트의 모든 글(부제·라벨·범례·카드 설명)과 사용자에게 하는 말을 그 언어로 쓴다. 맨 위 제목만 언어와 상관없이 `<모델 이름> Architecture`다. 이 문서와 예시가 한국어라도 영어 시트에 한국어를 섞지 않는다.
   **Figure 번호**: 인자에 숫자가 있으면 그 번호의 Figure를 메인 Figure로 쓴다. 없으면 전체 구조를 보여 주는 Figure를 고른다.
2. **PDF**: 폴더에 PDF가 하나면 그것을 쓴다(`translation_`으로 시작하는 PDF는 paper2ko가 만든 번역본이니 세지 않는다). 여러 개면 어느 것인지 묻고, 없으면 PDF를 넣어 달라고 말하고 멈춘다.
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
4. 표 네 개를 만든다. 앞의 셋은 머릿속이나 메모에, 마지막 것은 fig.js 맨 위 주석에 적는다:
   - **블록 목록**: Figure의 큰 칸 → 블록 → 입력·출력 shape(기호와 값) → 근거(논문 쪽). 논문에 값이 없는 칸은 비워 둔다. 5번에서 채운다.
   - **기호 목록**: 논문 기호 LaTeX → 뜻 → 처음 나온 식.
   - **식 목록**: 번호 → LaTeX(PDF를 보고 옮김) → 계산되는 그림 위치 → 한 줄 뜻 → 쪽.
   - **펼칠 연산**: 이름만 봐서는 무엇이 들어가 무엇이 되는지 알 수 없는 연산. 보통 2~5개다. 두 곳에서 찾는다.
     1. **논문이 이름만 대고 속은 설명하지 않는 기법.** 논문은 독자가 안다고 여기지만, 처음 보는 사람은 여기서 가장 많이 막힌다(예: LoRA·adapter처럼 일부만 학습하기, pixel unshuffle, top-k routing, deformable attention). 이 논문의 기여가 아니라는 이유로 빼지 않는다.
     2. 이 논문의 방법에서 모양·개수가 바뀌거나, 일부만 고르거나, 서로 짝짓는 곳.

     하나마다 `연산 → 처음 보는 사람이 물을 질문 → 그릴 칸`을 적는다. 예: `// 펼칠 연산: patch merging → 줄어든 칸의 값은 버려지나? → 확대 가`
     1번의 속은 널리 알려진 동작만 그리고, 그 칸의 `src`에 `[보충 설명]`을 쓴다. 논문이 준 설정값만 논문 근거(파랑)로 쓰고, 나머지 크기는 5번 순서로 찾는다.
5. **빈칸 채우기.** 블록 목록과 펼칠 연산에서 비어 있는 값만, 아래 순서로 찾아 **찾은 곳의 표시**로 적는다. 앞에서 찾았으면 뒤로 가지 않는다.

   | 순서 | 찾는 곳 | 표시 |
   |---|---|---|
   | ① 논문 | 본문, 표, 캡션, 구현 세부, 부록. 없다고 정하기 전에 `pdftotext`로 뽑은 글 전체에서 그 기호와 이름을 검색한다(`e.g., h = w = 8`처럼 엉뚱한 절에 한 번만 나오기도 한다) | `kind:'paper'`(기본) 파랑 굵게 |
   | ② 공개 코드 | 저자의 저장소. 찾고 받고 읽는 법은 [reference/public-code.md](reference/public-code.md) | `kind:'code', src:'파일:줄'` 초록 고정폭 |
   | ③ 일반 지식 | 위의 값으로 계산되거나, 이름이 정해지면 값도 정해지는 것(ResNet-50의 마지막 채널 2048, 224 입력의 patch 16 → 14×14) | `kind:'est'` 회색 기울임 |
   | ④ 모름 | 논문마다 다르게 정하는 값(차원, 층·head 수 등). 흔한 값이라도 짐작하지 않는다 | 기호 그대로(`N×d`). 논문의 기호가 아니라 시트에서 지은 기호가 들어가면 `kind:'est'` |

   빈칸이 없으면 ②를 하지 않는다. 한 shape 안에서 축마다 찾은 곳이 다르면 더 뒤의 표시를 쓴다(`256×64`에서 256은 논문, 64는 코드 → 초록).
6. Figure에 없지만 본문이 설명하는 내부(Transformer 층, query 생성, 입력 전처리, 추론 cost, 평가 방식 등)는 넣되 "그림 원본에 없던 단계"로 표시한다.
   논문에 없는 연결은 만들지 않는다.
7. 번호 식이 없는 논문은 의사코드·본문 문장을 식으로 옮기고 "번호는 이 시트용"이라고 밝힌다(`badgePrefix:'식 '`, 영어는 `'Eq. '`).
8. 사용자가 그림에서 바로 답을 보고 싶어 할 질문을 한두 개 적어 둔다(예: "encoder에 무엇이 들어가나"). 3절 검증의 기준이 된다.

**출처 규칙**: 수치·식·주장에는 쪽과 절을 단다(`p.3 Sec 3.2`). 논문에 없는 내용을 논문 주장처럼 쓰지 않는다. 덧붙인 설명은 `[보충 설명]`(영어 `[Added]`), 해석은 `[해석]`(`[Interpretation]`), 공개 코드에서 확인한 내용은 `[코드]`(`[Code]`)로 표시한다. 계산하거나 반올림한 shape도 그렇다고 밝힌다. 그 논문이 글로 적지 않은 일반적인 구조(residual, 정규화, causal mask, 출력 층 등)를 그리면 그것도 `[보충 설명]`이다. 직접 열어 보지 않은 코드나 다른 논문을 근거로 적지 않는다. 논문 기호를 다른 뜻으로 다시 쓰지 않고, 시트에서만 쓰는 약칭은 범례에 밝힌다. 한국어 시트에서도 모듈 이름과 굳어진 용어는 원문 그대로 쓴다.

## 2. 그리기
1. **메인 Figure에서 출발한다.** Figure의 모양 어휘(블록 모양·색·배치·번호)를 재현하고 그 위에 shape·내부·식 배지를 끼운다.
   배치 유형(다시 그리기 / 원본 Figure + 둘레 확대 / 확대 띠 / 줄 정렬 비교)은 visual-grammar.md 0절 표에서 고른다.
2. 가까운 예시를 맨 위 표의 원본 파일 이름으로 복사하고 `lang`과 내용을 그 논문 것으로 바꾼다. 예시의 문장·숫자·출처 주석을 남기지 않는다.
   제목은 언제나 `<모델 이름> Architecture`다. 논문 제목 전체와 Figure 번호는 부제 첫머리에 쓴다(visual-grammar.md 1절).
   API는 `PaperFig.render({lang, title, subtitle, W, H, draw(F), eqs})` 하나다. 부품은 visual-grammar.md 11절 목록을 따른다.
3. 순서: 큰 칸(panel·frame) → 입력(5절 부품) → 블록과 화살표(shape 라벨) → 블록 내부(transformer, 확대 칸)
   → chip → 배지 → note → 범례(legend 또는 legendRow) → eqs.
4. **펼칠 연산은 확대 칸에서 값을 따라가며 그린다.** 상자나 `pill`에 이름과 설정값만 적고 끝내지 않는다. 자리가 모자라면 `H`를 늘리거나 확대 칸 하나를 둘로 나눈다. 확대 칸을 넣느라 논문이 설명한 구조를 빼지 않는다. 그리는 법과 값이 없을 때의 규칙은 visual-grammar.md 16절, 코드는 `examples/unfold.fig.js`.
5. 색: Figure에 고유한 색 규칙이 있으면 그 색(`fig*` tone)을 따르고 범례에 밝힌다. 없으면 역할별 색 표. 원본에 없던 단계는 주황.
   도형 색은 `F.TONE`·`F.PANEL`의 이름으로만 쓴다(글자색·보조선 회색은 예외). `tokens`·`group`은 hex, 화살표는 정해진 다섯 색만 받는다(visual-grammar.md 4절).
6. 라이브러리에 없는 모양은 fig.js 안의 지역 helper(`F.mk`, `F.G`, `F.addText`, `F.anchors`)로 만든다(visual-grammar.md 12절).
   **스킬 폴더의 `assets/`는 고치지 않는다.** 플러그인을 업데이트하면 사라진다.
7. **이미지 자리에는 1절에서 꺼낸 실제 이미지를 넣는다**(`thumb({href})` · `cams({hrefs})` · `photos({hrefs})`). "입력 이미지"라고 쓴 빈 상자로 두지 않는다. 경로는 fig.js 기준 상대 경로 문자열로 쓴다. 빌드가 HTML에 내장한다(13절).

## 3. 빌드 · 검증 (통과 기준: 아래 명령이 `result OK` + 스크린샷 육안 확인)
```bash
python3 "${CLAUDE_SKILL_DIR}/scripts/build.py" "<논문 폴더>/figures/arch-sheet.fig.js" --check --shot "<임시 폴더>/arch.png"
```
- 자동 점검: 제목 형식, KaTeX 오류 0, 모든 식 카드에 그림 배지(또는 `where`에 `그림에 없음` / `Not in the figure`), 카드 없는 배지 0, 그림 밖으로 나간 것 0, 카드보다 길어 잘린 식 0(`\\\\`나 `aligned`로 줄을 나눈다), 내장되지 않은 이미지 0, 영어 시트에 한글 0, `파일:줄`이나 저장소가 빠진 코드 값 0.
- 스크린샷을 Read로 열어 겹침·잘림·선이 글자를 지나가는지 본다. 전체 그림에서는 작은 겹침이 보이지 않으니, `build.py --zoom 0,<y>,<너비>,600 "<임시 폴더>/arch.png"`로 위에서부터 600px씩 잘라 그림 부분의 **모든 조각**을 연다. 결과는 늘 `arch.zoom.png`에 덮어쓰니, 한 조각을 자르고 연 뒤에 다음 조각을 자른다. 고치고 다시 빌드.
- visual-grammar.md 14절 점검표를 본다.
- `result UNCHECKED`는 브라우저나 인터넷(KaTeX CDN)이 없거나 브라우저가 멈춰서 점검하지 못한 것이다. 이유는 바로 윗줄에 나온다. 통과로 보지 말고, 고칠 수 없으면 사용자에게 브라우저로 열어 맨 아래 점검 줄을 봐 달라고 말한다.
- `Running as root without --no-sandbox`가 나오면(root로 도는 컨테이너) 브라우저의 보호 기능을 끄는 일이니 사용자에게 먼저 묻는다. 허락하면 `exec <브라우저 경로> --no-sandbox "$@"` 한 줄을 넣은 셸 스크립트를 만들어 실행 권한을 주고, 환경변수 `PAPER2ME_BROWSER`에 그 경로를 넣어 다시 돌린다.
- `the drawing code stopped with an error`는 fig.js의 문법·실행 오류다. 아래에 나온 오류 문구를 보고 고친다.

## 4. 원문 대조 (3절을 끝낸 뒤 반드시 한 번. `result UNCHECKED`여도 한다)
자동 점검은 내용이 논문과 맞는지 보지 못하고, 만든 AI는 자기가 잘못 읽은 곳을 또 지나치기 쉽다. 그래서 **시트를 만들지 않은 AI**에게 맡긴다.
1. Agent 도구로 새 서브에이전트 하나를 띄우고(이 대화를 이어받지 않게, 모델은 지정하지 않는다) 끝날 때까지 기다린다. 아래 글만 준다. 이미 확인했다는 말이나 의심 가는 곳을 덧붙이지 않는다.
   > `${CLAUDE_SKILL_DIR}/reference/content-check.md`를 읽고 그대로 하라. 논문: `<PDF 절대 경로>` / 시트: `<fig.js 절대 경로>` / 코드: `<받은 코드 폴더의 절대 경로>` (코드 값을 쓰지 않았으면 `없음`)
2. 보고에 적힌 곳마다 PDF의 그 쪽(코드 값이면 그 파일의 그 줄)을 직접 보고 판단한다. 맞는 지적만 고치고, 아니면 그대로 둔다. 고친 값은 fig.js 전체에서 찾아 같은 값이 나온 곳을 모두 고친다.
3. 고쳤으면 3절의 명령을 다시 돌려 `result OK`와 스크린샷을 확인한다(브라우저가 없으면 `result UNCHECKED`까지만). 대조는 되풀이하지 않는다.
4. 서브에이전트를 띄울 수 없으면 같은 지침대로 직접 대조하고, 만든 AI가 스스로 대조했다고 사용자에게 말한다.

## 5. 마무리
- 0절에서 정한 언어로 말한다. 사용자에게 결과 HTML의 위치와 읽는 법 두세 줄(파랑/초록/회색 값, 배지 ↔ 카드, 원본에 없던 단계), 추정한 부분만 짧게 말한다.
- 코드를 봤으면 어느 저장소의 어느 commit인지, 논문과 다른 곳이 있었는지 말한다. 보지 못했으면 이유를 한 줄로 말하고(주소를 찾지 못함, 받지 못함 등), 저자의 저장소 주소를 알려 주면 빈 값을 채울 수 있다고 알린다.
- 원문 대조에서 고친 곳과 끝내 판단하지 못한 곳을 논문 쪽 번호와 함께 말한다. 대조도 AI가 한 것이라 놓칠 수 있으니 중요한 식과 숫자는 원문을 보라고 한 줄로 알린다.
- 시트에는 논문의 내용과 Figure를 바탕으로 한 그림이 들어 있다. 남에게 보내거나 올리려면 논문의 라이선스를 먼저 확인하라고 한 줄로 알린다. 원본 Figure나 논문 속 사진을 그대로 넣었으면 어느 것인지 말하고, 사진은 논문과 권리자가 다를 수 있다고 알린다.
