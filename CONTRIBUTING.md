# 고칠 때 보는 문서

## 로컬에서 바로 써 보기
```bash
claude --plugin-dir ./plugins/paper2arch
```
파일을 고친 뒤 열려 있는 세션에서는 `/reload-plugins`로 다시 읽는다.

## 올리기 전
```bash
bash tests/smoke.sh
```
`result OK`가 나와야 한다. 플러그인 형식, 예시 시트 빌드, 잘못된 시트를 점검이 잡는지, 개인 경로·이메일이 섞이지 않았는지 본다. Windows에서는 Git Bash로 돌린다.

올리면 GitHub Actions의 `check`가 같은 검사를 Windows(Chrome · Edge), Ubuntu, macOS에서 돌리고 스크린샷을 남긴다. 글꼴이 달라 한 OS에서만 글이 상자를 넘을 수 있으니, 모양을 고쳤으면 스크린샷도 본다.
MinerU 버전이나 `extract.py`, 설치 명령을 고쳤으면 `mineru`도 돌린다(처음 설치부터 추출까지. Actions에서 직접 누르거나 `mineru-test` 브랜치에 올린다).

## 그리기 라이브러리(`assets/paperfig.js`)를 고칠 때
1. 새 모양은 먼저 fig.js 안의 지역 helper로 만든다. **두 번째 논문에서 다시 필요해지면** `F.*` 부품으로 올린다(한국어 JSDoc 한 줄, 인자는 객체 하나, 반환은 anchors).
2. **추가만** 한다. 기존 부품의 동작과 기본값을 바꾸면 사용자가 만들어 둔 fig.js의 그림이 달라진다.
3. 새 색은 `TONE` · `PANEL` 표에 이름으로 넣는다.
4. 라이브러리가 직접 쓰는 문구는 `MSG`의 `ko`와 `en`에 함께 넣는다.
5. 회귀 점검: 고치기 전과 뒤에 `examples/*.fig.js`를 찍어 `shasum`이 같은지 본다. `-o`를 빼면 HTML이 `examples/`에 남는다.
   ```bash
   python3 plugins/paper2arch/skills/paper2arch/scripts/build.py <fig.js> -o /tmp/a.html --check --shot /tmp/a.png
   ```

## 예시 논문을 넣을 때
CC BY 또는 CC0 논문만 넣는다. arXiv 초록 쪽의 "view license"에서 확인하고, fig.js 머리 주석과 [demo/NOTICE](demo/NOTICE)에 원작·라이선스·바꾼 점을 적는다.
논문 속 사진은 제3자의 것일 수 있다. **논문이 사진의 출처와 자유 이용 조건을 밝힌 것만** 넣고 [demo/NOTICE](demo/NOTICE)에 적는다(예: DETR Fig. 5).
`demo/`의 구조도 HTML과 PNG는 fig.js로, `mixtral.translation.*`은 `demo/mixtral-src/`로 만든 것이다. fig.js를 고치면 함께 다시 만든다(아래 "예시 그림 다시 만들기"). WoTE의 원본은 `plugins/paper2arch/skills/paper2arch/examples/wote.fig.js`다.

## 예시 그림 다시 만들기
1. HTML: `build.py demo/<이름>.fig.js` (WoTE는 `examples/wote.fig.js`에 `-o demo/wote.ko.html`)
2. PNG: 2배 해상도로 찍은 뒤 그림 부분만 자른다. `build.py --shot`은 1배에 전체 시트라 README에는 쓰지 않는다.
   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --virtual-time-budget=9000 --force-device-scale-factor=2 --window-size=1160,2800 --screenshot=/tmp/a.png "file://$PWD/demo/<이름>.html"
   python3 plugins/paper2arch/skills/paper2arch/scripts/build.py --zoom 0,2,2320,<높이> /tmp/a.png && mv /tmp/a.zoom.png demo/<이름>.png
   ```
3. DETR 한국어 시트를 고쳤으면 `detr.ko.eq.png`(같은 화면의 식 카드 부분)와 `img/banner.png`도 다시 만든다. 배너는 `demo/img/banner.html`을 `--window-size=1280,460 --default-background-color=00000000`으로 찍는다.
4. 번역 예시: `demo/mixtral-src/translation.md`, `translate.py`, `translation.css`, `anno.js` 가운데 하나라도 고쳤으면 다시 만든다. `smoke.sh`가 다르면 알려 준다.
   ```bash
   python3 plugins/paper2ko/skills/paper2ko/scripts/translate.py demo/mixtral-src --no-open && mv demo/mixtral-src/translation.html demo/mixtral.translation.html
   ```
   `mixtral.translation.png`와 `img/pipeline.gif`는 손으로 찍은 화면이라, 2.1절의 번역이나 모양이 바뀌었을 때만 다시 찍는다.

## 버전 올리기
`plugin.json`의 `version`과 `CHANGELOG.md`를 함께 올린다. `version`이 그대로면 이미 설치한 사람은 새 내용을 받지 못한다.
