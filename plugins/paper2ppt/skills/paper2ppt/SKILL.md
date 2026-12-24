---
name: paper2ppt
description: 논문 PDF 하나를 발표용 PowerPoint(.pptx) 초안으로 만들고, 고친다. 그림, 수식, 그래프를 이미지가 아니라 PowerPoint에서 고칠 수 있는 도형으로 그리고, 클릭 순서와 발표자 노트까지 넣는다. 한국어 덱. "발표 자료 만들어줘", "이 논문 PPT로", "세미나 슬라이드", "덱 고쳐줘" 같은 요청에 사용. Turns a paper PDF into an editable PowerPoint talk with redrawn figures, native equations and charts, click-by-click builds and speaker notes (Korean slides).
argument-hint: <논문 폴더 또는 PDF> [발표 시간(분), 기본 15] [구성안 먼저]
---

# 논문 발표 PPT

결과는 논문 폴더의 `slides/`에 둔다. PDF 경로를 받았으면 그 PDF가 있는 폴더가 논문 폴더다.

| 파일 | 내용 |
|---|---|
| `slides/<약칭>.pptx` | 덱. 도형, 수식, 그래프를 PowerPoint에서 바로 고칠 수 있다 |
| `slides/outline.md` | 구성안: 장마다 제목, 그림, 클릭, 초, 출처 |
| `slides/deck.py` | 덱을 만드는 원본. `slides/img/`는 논문에서 자른 그림 |

Claude Code가 아닌 도구에서 읽고 있다면: `${CLAUDE_SKILL_DIR}`는 이 SKILL.md가 있는 폴더, "Read"는 파일 읽기, "Agent 도구"는 서브에이전트를 뜻한다. PDF 쪽을 그림으로 볼 수 없으면 `pdftoppm -r 110 -png`로 뽑아 이미지로 본다.

만들기 전에 셋을 모두 읽는다:
- [reference/style.md](reference/style.md): 제목, 글, 그림, 실험, 클릭의 규칙
- [reference/api.md](reference/api.md): `deck.py`에서 쓰는 부품
- [examples/DETR/deck.py](examples/DETR/deck.py)와 그 결과 [examples/DETR/slides.png](examples/DETR/slides.png): 실제 논문의 완성 예시. **그림의 밀도와 수준을 여기에 맞춘다.**

## 시작하는 말
**도구를 하나도 부르기 전에**, 첫 답을 아래 문장으로 시작한다. 숫자를 바꾸거나 이 논문의 사용량을 추측하지 않는다. 대답을 기다리지 않고 곧바로 이어서 한다. `paper2me`에서 이어서 하는 중이거나 만든 덱을 고치기만 하면 생략한다. 이 말부터 마지막 보고까지 사용자에게 하는 말은 모두 한국어로 쓴다(사용자가 다른 언어로 말하면 그 언어로).
> 참고로 이 작업은 15~16쪽 논문에 약 17~19분·610만~790만 토큰이 들었습니다. Claude Opus 5.5로 두 편을 원문 대조까지 한 번씩 잰 값이고, 토큰은 대부분 캐시 읽기입니다. 논문과 모델에 따라, 같은 논문도 돌릴 때마다 달라집니다. 실제로 쓴 양은 끝난 뒤 `/usage`에서 볼 수 있습니다.

## 0. 준비
1. **PDF**: 폴더에 PDF가 하나면 그것을 쓴다(`translation_`으로 시작하는 PDF는 paper2ko가 만든 번역본이니 세지 않는다). 여러 개면 어느 것인지 묻고, 없으면 PDF를 넣어 달라고 말하고 멈춘다.
2. **프로그램**: `uv --version`을 본 뒤 `uv run "${CLAUDE_SKILL_DIR}/scripts/ppt.py" setup`을 돌린다(처음 한 번은 Python 패키지를 작게 내려받는다). `없음`으로 나온 것만 무엇이 왜 필요한지 말한 뒤 동의를 받아 설치한다. 경로는 큰따옴표로 감싸고 `/`로 쓴다.
   - **uv**(Python과 패키지), **poppler**(PDF 쪽 읽기와 자르기), **LibreOffice**(만든 화면을 눈으로 확인, 수백 MB)
   - Chrome · Edge · Chromium은 PowerPoint가 아닌 프로그램에서 보일 수식 그림과 수식의 폭 점검에만 쓴다. 없어도 설치를 권하지 않는다.
   - PowerPoint는 만드는 데 필요 없다. 발표하거나 고칠 때 쓴다.

   | | macOS | Windows | Ubuntu · Debian |
   |---|---|---|---|
   | uv | `brew install uv` | `winget install --id=astral-sh.uv -e --source winget --accept-source-agreements --accept-package-agreements` | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
   | poppler | `brew install poppler` | `winget install --id=oschwartz10612.Poppler -e --source winget --accept-source-agreements --accept-package-agreements` | `sudo apt install poppler-utils` |
   | LibreOffice | `brew install --cask libreoffice` | `winget install --id=TheDocumentFoundation.LibreOffice -e --source winget --accept-source-agreements --accept-package-agreements` | `sudo apt install libreoffice-impress fonts-noto-cjk` |

   - `sudo`나 관리자 암호가 필요한 명령은 사용자에게 직접 실행해 달라고 한다. Mac에 `brew`가 없으면 https://brew.sh 의 설치 명령을 사용자에게 직접 실행해 달라고 한다.
   - Windows에서 설치했으면 **터미널 창까지 모두 닫고 새 창에서** Claude Code를 열어 같은 명령을 다시 입력하라고 말하고 멈춘다.
   - LibreOffice를 설치하지 않겠다고 하면 화면 확인 없이 만들고, 마지막에 그렇게 말한다.
3. **사용자의 규칙**: `~/.paper2me/ppt-style.md`를 Read로 열어 본다(없으면 넘어간다). 전에 받은 지적을 모은 파일이고, style.md와 다르면 이 파일이 앞선다.
4. `slides/`에 덱이 이미 있으면 덮어쓰지 않는다. 고칠지(6절) 새로 만들지 묻는다.
5. **묻지 않고 끝까지** 만든다. 발표 시간은 인자가 없으면 15분, 발표자와 날짜는 모르면 비워 둔다. 인자에 "구성안 먼저"가 있을 때만 1절 뒤에 멈춰 확인을 받는다.

## 1. 읽고 구성하기 (그리기 전에 전부)
1. 이미 있는 것을 먼저 쓴다. 없어도 된다.
   - `translation.md`: 절 구조, 식의 LaTeX, 표
   - `figures/arch-sheet.fig.js`: 블록 이름, 텐서 shape와 그 출처, 논문의 색. `figures/img/`: 논문에서 꺼낸 사진
   - 사용자의 노트(`notes.md` 등)
2. PDF를 Read로 직접 본다: 초록, Introduction, Method 전체, 발표에 쓸 식과 표와 Figure가 있는 모든 쪽, 구현 세부, 저자가 적은 한계(따로 절이 없으면 결론, Introduction 끝, 부록을 찾는다). 위의 파일에서 가져온 식과 숫자도 PDF 쪽에서 확인한다.
3. **이야기를 정한다.** 내용이 모두 맞아도 장들이 한 주장으로 이어지지 않으면 듣는 사람은 놓친다. 아래를 `slides/outline.md` 맨 위에 적는다.
   - **주장 한 문장**: 이 논문은 무엇이 문제라서 무엇을 했고 얼마나 좋아졌는가. 본문의 모든 장은 이 문장의 한 부분을 설명하거나 증명한다.
   - **핵심 낱말** 한두 개: 주장이 걸려 있는 말(DETR이면 `겹친 박스`). Introduction에서 뜻을 말하고 Method의 모든 장에 다시 나오게 한다.
   - **Introduction의 논리**: 논문의 Introduction을 문단마다 읽고 `배경 → 지금의 방법 → 안 되는 것 → 그 원인 → 그러면 필요한 것 → 그래서 한 일`에 원문 표현과 쪽을 적는다. 논문에 없는 칸은 비워 두고, 몇 장으로 나눌지는 발표 시간에 맞춘다.
     `그 원인`은 `기존은 ~, 이 논문은 ~`의 짝으로 적는다. 이 논문도 똑같이 하는 일이면 진짜 원인이 아니니, 정말 달라진 한 가지를 찾는다. ✗ `기존은 박스를 많이 냄`(DETR도 100개를 냄) → ○ `기존은 박스끼리 서로 모른 채 예측, DETR은 100개가 서로를 보고 예측`
   - **용어표**: 덱에서 쓸 이름, 쉬운 뜻, 모델에 들어가는 것인지 나오는 것인지. 같은 것은 끝까지 한 이름으로 부른다. 논문이 새로 지은 이름은 그 뜻을 보인 **뒤에** 처음 부른다.
   - **예시 하나**: 주장을 실제로 보여 주는 장면. Introduction부터 추론까지 같은 것을 쓴다.
   - **하지 않을 말**: 논문이 보이지 않은 것, 한데 섞으면 안 되는 결과(모델, 평가 방식, 학습 조건이 다른 값).
4. **장을 나눈다.** 이어서 장마다 적는다: 제목(짧은 영어 명사구, style.md 1절) · 앞 장이 남긴 질문 · 그 답이 되는 할 말 한 문장 · 무엇을 그리나 · 클릭마다 나올 것 · 초 · 출처 쪽. 끝에 예상 질문과 답을 적는다.
   - 할 말은 구성안과 노트에만 쓰고 슬라이드의 제목으로 쓰지 않는다.
   - 본문에 둘지는 이 질문으로 정한다: **이것을 빼면 주장이 왜 성립하는지 설명할 수 없나?** 아니면 Appendix로 보낸다. 전체 구조와 학습은 늘 본문에 둔다. 같은 말을 하는 장이 둘이면 합친다.
   - 실험 장마다 두 가지를 더 적는다: 주장의 **어느 부분**을 확인하나, 비교하는 모델 사이에 다른 점은 **무엇무엇인가**. 다른 점이 여럿이면 그 차이 하나의 효과라고 말할 수 없으니, 그것만 다른 표(주로 ablation)를 찾아 쓴다. 확인하는 부분을 적을 수 없는 실험은 Appendix로 보낸다.
   - 본문 장은 1분에 하나꼴, 초의 합은 발표 시간의 90%까지.
   - 뼈대: 표지 → Contents → Introduction → Method → Experiments → Conclusion → 끝 장(Q & A) → Appendix. Method가 가장 길다(style.md 5절). Conclusion도 Contents와 구분 장에 넣고, 본문은 한 장이다(style.md 7절).
5. **그리기 전에 구성안을 점검한다.** 그린 뒤에 흐름을 고치면 그림부터 다시 그려야 한다. 하나씩 답하고, 걸리면 구성안을 고친다.
   - 질문과 할 말만 이어 읽어도 줄거리가 되나. 앞 장과 상관없는 이야기로 시작하는 장이 없나.
   - 핵심 낱말이 할 말에 없는 Method 장이 없나. 있으면 그 장에서 이야기가 끊긴다.
   - 뜻을 보이기 전에 부른 이름이 없나(Contents와 구분 장은 뺀다).
   - Background의 할 말이 `그 원인`에 적은 짝과 같은 말을 하나. 이 논문도 하는 일을 기존 방법의 잘못으로 적지 않았나.
   - 예시가 주장을 정말 보여 주나. ✗ `문장을 읽어야 맞힌다`면서 사진만 봐도 답이 보이는 문제
   - 같은 사진을 여러 장에 쓰면, 장마다 그 사진을 두고 하는 말을 나란히 적어 본다. 서로 반대면 한쪽의 사진을 바꾼다. ✗ 앞 장 `사진만 봐도 답을 앎`, 뒤 장 `사진만으로는 답을 모름`
   - 한 장에서 틀렸다고 한 것을 다른 장에서 맞다고 하지 않나. 평가 방식이 달라서 그렇다면 그 말을 먼저 한다.

**출처 규칙**: 수치, 식, 주장마다 쪽을 확인하고 노트의 `출처:` 줄에 적는다. 논문에 없는 장면이나 숫자를 만들어 설명하면 캡션에 `(숫자는 예시)`처럼 밝히고, 노트에도 적는다. 저자가 하지 않은 주장을 만들지 않는다.

## 2. 재료 자르기
논문의 사진과 다시 그릴 필요가 없는 Figure를 `slides/img/`에 자른다. 좌표는 PDF의 pt이고, 눈금을 먼저 본다.
```bash
uv run "${CLAUDE_SKILL_DIR}/scripts/ppt.py" grid "<논문.pdf>" 7 "<임시 폴더>/p7.png"
uv run "${CLAUDE_SKILL_DIR}/scripts/ppt.py" crop "<논문.pdf>" "<논문 폴더>/slides/img" fig2=7:34,36,380,120 photo=7:308,38,380,118@500
```
자른 그림은 Read로 열어 잘린 곳이나 남은 캡션이 없는지 본다. 사진 하나는 표지에 쓴다.

## 3. 만들기
1. `slides/deck.py`를 새로 쓴다. 첫 줄은 설명, 다음은 `from paper2ppt import *`. 스킬 폴더의 경로를 적지 않는다.
2. **가장 설명하기 어려운 그림 한 장을 먼저** 완성해 화면으로 본다. 그 수준으로 나머지를 만든다.
3. 구조, 학습, 추론 그림은 **도형으로 다시 그린다**. 논문 Figure를 통째로 붙이는 것은 결과 그래프, 정성 결과, 사진뿐이다. 글만 든 상자를 늘어놓지 않는다. 실제 사진, token 줄, 행렬, 텐서 shape, 식을 넣는다.
4. 결과 숫자는 `bars`, `lines`, `ranges`로 그린다. 정확한 값을 모두 보여야 할 때만 `table`.
5. 라이브러리에 없는 모양은 `deck.py` 안에 함수로 만든다. **스킬 폴더의 파일은 고치지 않는다.** 플러그인을 업데이트하면 사라진다.

## 4. 점검 (통과 기준: `result OK` + 화면을 눈으로 확인)
```bash
uv run "${CLAUDE_SKILL_DIR}/scripts/ppt.py" build "<논문 폴더>/slides/deck.py" --shot "<임시 폴더>/shots"
```
- 자동 점검: 글이 자리나 상자보다 큰 곳, 그림 자리보다 넓은 식, 겹친 글, 12pt보다 작은 글, 슬라이드 밖으로 나간 것, 두 줄이거나 문장인 제목, 클릭 수와 노트의 `(클릭)` 수, 출처가 없는 노트, 쓰지 않는 표기, 깨진 파일.
- `sheet.png`로 전체를 본 뒤 **본문 장은 모두** `p<쪽>.png`를 하나씩 Read로 연다. 선이나 강조 상자의 변이 글자(논문 그림 속 글자도)를 지나가는지, 화살표가 닿는지, 한쪽이 비었는지, 그림이 자리에 비해 작은지, 예시 그림의 수준에 못 미치는지 본다. 고치고 다시 만든다. 일부만 볼 때는 `--pages 6,8-9`.
- 클릭 순서는 `ppt.py shot <덱> <폴더> --steps`로 단계마다 본다. 아직 나오지 않은 것을 가리키는 화살표가 먼저 보이면 묶음을 다시 나눈다.
- `result UNCHECKED`는 LibreOffice가 없어 화면을 보지 못한 것이다. 통과로 보지 말고 사용자에게 그렇게 말한다.
- LibreOffice 화면에서 수식은 대신 넣은 그림으로 보이고, 글꼴이 없으면 줄바꿈이 조금 다르다.

## 5. 원문 대조 (4절을 끝낸 뒤 반드시 한 번)
자동 점검은 내용이 논문과 맞는지 보지 못하고, 만든 AI는 자기가 잘못 읽은 곳을 또 지나치기 쉽다. 그래서 **덱을 만들지 않은 AI**에게 맡긴다.
1. Agent 도구로 새 서브에이전트 하나를 띄우고(이 대화를 이어받지 않게, 모델은 지정하지 않는다) 끝날 때까지 기다린다. 아래 글만 준다. 이미 확인했다는 말이나 의심 가는 곳을 덧붙이지 않는다.
   > `${CLAUDE_SKILL_DIR}/reference/content-check.md`를 읽고 그대로 하라. 논문: `<PDF 절대 경로>` / 덱 원본: `<deck.py 절대 경로>` / 화면: `<shots 폴더 절대 경로>`
2. 보고에 적힌 곳마다 PDF의 그 쪽을 직접 보고 판단한다. 맞는 지적만 고치고, 같은 값이 나온 곳(제목, 본문, 그림, 노트, `outline.md`)을 모두 고친다.
3. 고쳤으면 4절의 명령을 다시 돌린다. 대조는 되풀이하지 않는다.
4. 서브에이전트를 띄울 수 없으면 같은 지침대로 직접 대조하고, 만든 AI가 스스로 대조했다고 사용자에게 말한다.

## 6. 넘긴 뒤에 고치기
사용자는 PowerPoint에서 덱을 직접 고친다. `build`는 그런 덱을 덮어쓰지 않고 `덮어쓰지 않음`이라고 말하며 멈춘다. 지우거나 피해 가지 않는다.
- **사용자가 덱을 고치지 않았으면** `deck.py`를 고쳐 다시 만든다.
- **고쳤으면** 저장본을 열어 말한 곳만 바꾼다. 직접 고친 글, 색, 위치는 모두 지킨다.
  1. 다른 이름으로 다시 만든 것과 `ppt.py diff <만든 덱> <저장본>`으로 견주어 직접 고친 곳을 안다.
  2. `slides/edit.py`에 `D = Deck.open('<저장본>')`으로 열어 `named`, `retext`, `replace`, `drop`으로 고치고(api.md 6절), `D.save('<약칭>_v2.pptx')`로 새 파일에 저장한다. `ppt.py build slides/edit.py --shot …`로 돌린다.
  3. `ppt.py diff <저장본> <새 덱>`으로 말한 곳만 바뀌었는지 확인한다.
- 다음 논문에도 적용할 지적이면 `~/.paper2me/ppt-style.md`에 `✗ 하지 말 것 → ○ 할 것` 한 줄로 더하고, 적었다고 말한다.

## 7. 마무리
- 덱의 위치, 장 수와 예상 시간, 발표의 줄거리(구성안의 할 말을 이어 서너 문장으로)를 짧게 말한다.
- 따로 알릴 것: 논문에 없어 만든 예시(장면, 숫자), 원문 대조에서 고친 곳과 판단하지 못한 곳의 쪽 번호, 비워 둔 칸(발표자, 날짜). Conclusion의 `더 확인할 점`은 AI가 쓴 의견이니 발표 전에 자기 생각으로 고치라는 것, `Limitations`를 뺐으면 논문에 저자가 적은 한계가 없었다는 것.
- PowerPoint에서 직접 볼 것: 수식, 그래프, 클릭 순서. 쓴 글꼴(`saved` 줄에 나온다)이 발표할 컴퓨터에 없으면 줄바꿈이 달라진다.
- 논문의 그림과 사진이 들어 있다. 발표에서는 출처를 밝히고, 파일을 인터넷에 올릴 때는 논문의 라이선스를 먼저 확인하라고 한 줄로 알린다.
