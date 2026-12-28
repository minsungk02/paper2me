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
`result OK`가 나와야 한다(uv 필요, LibreOffice가 있으면 덱의 화면까지). 플러그인 형식, 예시 시트와 덱 빌드, 잘못된 시트와 덱을 점검이 잡는지, 개인 경로·이메일이 섞이지 않았는지 본다. Windows에서는 Git Bash로 돌린다.

올리면 GitHub Actions의 `check`가 같은 검사를 Windows(Chrome · Edge)와 Ubuntu에서 돌리고 스크린샷을 남긴다. macOS는 GitHub에서 돌리지 않으니 올리기 전에 Mac에서 직접 돌린다. 글꼴이 달라 한 OS에서만 글이 상자를 넘을 수 있으니, 모양을 고쳤으면 스크린샷도 본다.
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

## 발표 덱(`paper2ppt`)을 고칠 때
1. 색과 배치는 `scripts/paper2ppt/template.py`의 `style()` 한 곳에 있다. 양식 파일(.pptx)은 두지 않는다. `.pptx`는 `.gitignore`가 막는다.
2. 부품을 더하면 `reference/api.md`에도 적는다. 기존 부품의 기본값을 바꾸면 사용자가 만들어 둔 `deck.py`의 그림이 달라진다.
3. 예시를 다시 만들고, 화면이 바뀌었으면 `examples/DETR/slides.png`를 새 `sheet.png`로 바꾼다. 이 그림이 스킬의 품질 기준이다. `demo/detr.deck.png`는 표지와 4, 6, 7, 8, 11쪽의 `p<쪽>.png`를 2열로 이어 붙인 그림이다.
   ```bash
   cp -r plugins/paper2ppt/skills/paper2ppt/examples/DETR /tmp/DETR
   uv run plugins/paper2ppt/skills/paper2ppt/scripts/ppt.py build /tmp/DETR/deck.py --shot /tmp/DETR/shots
   ```
4. LibreOffice의 화면은 PowerPoint와 조금 다르다. 올리기 전에 PowerPoint에서 복구 창 없이 열리는지, 수식과 차트와 클릭이 되는지 직접 본다.

## 예시 논문을 넣을 때
CC BY 또는 CC0 논문만 넣는다. arXiv 초록 쪽의 "view license"에서 확인하고, [demo/NOTICE](demo/NOTICE)에 원작·라이선스·바꾼 점을 적는다.
논문 속 사진은 제3자의 것일 수 있다. **출처와 자유 이용 조건을 확인할 수 있는 것만** 넣고 [demo/NOTICE](demo/NOTICE)에 적는다.
`demo/`에는 README에 보이는 그림만 둔다. 그 그림을 만든 원본(fig.js, 번역문)은 태그 `paper2arch-v0.3.0`의 `demo/`에 있고, 다시 만드는 방법은 그 태그의 `CONTRIBUTING.md`에 있다. 1.0.0에서 다시 만든 DETR 두 장(`detr.ko.png`, `detr.en.png`)의 원본은 커밋 `3f561fb`의 `demo/`에 있다. WoTE의 원본은 `plugins/paper2arch/skills/paper2arch/examples/wote.fig.js`다. 배너와 `img/pipeline.gif`는 DETR 구조도와 `paper2ppt` 예시 덱의 화면으로 만들었고, 만든 코드는 저장소에 넣지 않았다.

## 버전 올리기
`plugin.json`의 `version`과 `CHANGELOG.md`를 함께 올린다. `version`이 그대로면 이미 설치한 사람은 새 내용을 받지 못한다.
