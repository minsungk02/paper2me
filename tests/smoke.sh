#!/bin/bash
# 배포 전 자동 검사. 사용: bash tests/smoke.sh   (macOS · Linux · Windows의 Git Bash, Chrome이나 Edge 필요, 1분 안쪽)
# SHOTS=<폴더>를 주면 정상 시트의 스크린샷을 그 폴더에 남긴다
# 1) 플러그인 형식  2) paper2arch 예시 빌드  3) 점검이 잘못된 시트를 잡는지  4) paper2ko 견본 번역과 잘못된 번역  5) paper2ppt 예시 덱과 잘못된 덱  6) 개인 정보·경로  7) LICENSE·링크
# paper2ppt에는 uv가 필요하다. LibreOffice가 있으면 덱의 화면까지 만든다
set -u
cd "$(dirname "$0")/.."
K=plugins/paper2arch/skills/paper2arch
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
command -v cygpath > /dev/null && T=$(cygpath -m "$T")   # Git Bash의 /tmp를 Windows Python도 읽는 경로로
PY=python3; [ "$(uname)" = Darwin ] && PY=/usr/bin/python3   # macOS 기본 Python(3.9)에서도 돌아야 한다
$PY -c '' 2> /dev/null || PY=python
ok()  { echo "ok    $1"; }
bad() { echo "FAIL  $1"; touch "$T/failed"; }   # 파일로 남긴다: 동시에 도는 하위 셸의 변수는 여기까지 오지 않는다
# expect <이름> <기대하는 result 줄> <fig.js>
expect() {
  $PY "$K/scripts/build.py" "$3" -o "$T/$1.html" --check --shot "$T/$1.png" > "$T/$1.log" 2>&1
  if grep -qx "result $2" "$T/$1.log"; then ok "$1 → $2"; else bad "$1 (expected: result $2)"; sed 's/^/      /' "$T/$1.log"; fi
}

# 1) 형식
if command -v claude > /dev/null; then
  for d in . plugins/*/; do
    (L="$T/v$(echo "$d" | tr -d /.).log"; claude plugin validate --strict "$d" > "$L" 2>&1 && ok "validate $d" || { bad "validate $d"; cat "$L"; }) &
  done
else echo "skip  claude CLI가 없어 형식 검사를 건너뜀"; fi

# 3)에 쓸 잘못된 시트: 정상 예시를 한 군데씩 망가뜨린다
$PY - "$K/examples/toy-dual.fig.js" "$T" <<'P'
import sys
s = open(sys.argv[1], encoding='utf-8').read()
D = "const { mk, G } = F;"
def make(name, a, b):
    assert s.count(a) >= 1, (name, a)
    open(f'{sys.argv[2]}/{name}.fig.js', 'w', encoding='utf-8').write(s.replace(a, b, 1))
make('bad-wide', "tex: 'S_{ij}=", "tex: '" + 'x+' * 60 + "S_{ij}=")
make('bad-hangul', "title: 'Search'", "title: '검색'")
make('bad-title', "title: 'EchoMatch Architecture'", "title: 'EchoMatch architecture (Figure 1)'")
make('bad-katex', "tex: 'S_{ij}=", "tex: '\\\\frac{S_{ij}=")
make('bad-badge', "F.badge({ x: 866, y: y1 - 14, n: 5 });", "")
make('bad-image', D, D + " F.photos({ x: 20, y: 20, size: 40, hrefs: ['none/missing.png'] });")
make('bad-command', "tex: 'S_{ij}=", "tex: '\\\\nosuch{1} S_{ij}=")
make('bad-number', "F.badge({ x: 866, y: y1 - 14, n: 5 });", "F.badge({ x: 866, y: y1 - 14, n: '5a' });")
make('bad-outside', D, D + " F.box({ x: 400, y: 1000, label: 'lost' });")
make('bad-code', D, D + " F.box({ x: 50, y: 50, tone: 'nosuch' });")
make('ok-data', D, D + " F.photos({ x: 20, y: 20, size: 40, hrefs: ['data:image/png;base64,AAAANaNAAAA'] });")
make('bad-lang.en', "  lang: 'en',", "")
C = " F.shape({ x: 60, y: 60, text: '64×256', kind: 'code'%s });"
R = "  lang: 'en', code: { url: 'https://github.com/a/b', commit: 'abc1234' },"
make('bad-norepo', D, D + C % ", src: 'model.py:12'")
make('ok-code', "  lang: 'en',", R); s2 = open(f'{sys.argv[2]}/ok-code.fig.js', encoding='utf-8').read()
open(f'{sys.argv[2]}/ok-code.fig.js', 'w', encoding='utf-8').write(s2.replace(D, D + C % ", src: 'model.py:12'", 1))
open(f'{sys.argv[2]}/bad-nosrc.fig.js', 'w', encoding='utf-8').write(s2.replace(D, D + C % "", 1))
P

# 2) 정상 예시와 3) 잘못된 시트를 코어 수만큼 동시에 빌드 (한꺼번에 다 띄우면 느린 컴퓨터에서 브라우저가 시간을 넘긴다)
N=${NUMBER_OF_PROCESSORS:-$(getconf _NPROCESSORS_ONLN)}; i=0; turn() { i=$((i + 1)); [ $((i % N)) = 0 ] && wait; }
for f in "$K"/examples/*.fig.js "$T/ok-data.fig.js" "$T/ok-code.fig.js"; do expect "$(basename "$f" .fig.js)" OK "$f" & turn; done
for n in bad-hangul bad-title bad-katex bad-badge bad-image bad-command bad-number bad-outside bad-code bad-lang.en bad-norepo bad-nosrc bad-wide; do expect "$n" "FIX NEEDED" "$T/$n.fig.js" & turn; done
wait
[ -n "${SHOTS:-}" ] && mkdir -p "$SHOTS" && for f in "$K"/examples/*.fig.js; do cp "$T/$(basename "$f" .fig.js).png" "$SHOTS/"; done
$PY "$K/scripts/build.py" --zoom 300,200,500,400 "$T/toy-dual.png" | grep -q "(500×400)" && ok "--zoom" || bad "--zoom"

# 4) paper2ko: 지어낸 짧은 논문(tests/ko-sample)과, 그 번역을 한 군데씩 망가뜨린 것
KO=plugins/paper2ko/skills/paper2ko/scripts
$PY - tests/ko-sample "$T/ko" <<'P'
import shutil, sys
src, out = sys.argv[1:]
s = open(f'{src}/translation.md', encoding='utf-8').read()
paper = open(f'{src}/extracted/paper.md', encoding='utf-8').read()
def make(name, a='', b='', more='', at='## 2. Method'):   # more: 원문의 at 앞에 더 넣을 글
    assert a in s and at in paper, (name, a)
    shutil.copytree(src, f'{out}/{name}')
    open(f'{out}/{name}/translation.md', 'w', encoding='utf-8').write(s.replace(a, b, 1) if a else s)
    open(f'{out}/{name}/extracted/paper.md', 'w', encoding='utf-8').write(paper.replace(at, more + at, 1))
make('ko-ok')
make('ko-partial', s[s.index('## 2. 방법'):])
make('ko-no-tag', ' \\tag{1}')
make('ko-no-caption', '**그림 1.** ')
make('ko-no-cite', ' [1, 2]', ' [1]')
make('ko-no-image', 'images/fig1.png', 'images/none.png')
make('ko-bad-math', '$i$', '$\\nosuch{i}$')
make('ko-other-pdf')
intro = s[s.index('클립과 문장이 서로'):s.index('## 2. 방법')]
make('ko-empty-section', intro, '\n')                                          # 제목만 있고 비어 있는 절
make('ko-code-block', more='```python\n# not a heading\nx = y[0]\n```\n\nFigure 2. After the code.\n\n')
make('ko-after-refs', more='![](images/fig1.png)\n\nFigure 3. An appendix figure without a heading.\n\n', at='[1] A made-up')
make('ko-same-titles', '## 2. 방법', '## A. 자료 (Data)\n\n자료를 모은다.\n\n## 2. 방법', more='## A. Data\n\nWe collect.\n\n## A. Data\n\nWe collect more.\n\n')
make('ko-not-heading', '## 초록', '<!-- 제목 아님: Chart label -->\n\n## 초록', more='## Chart label\n\n')
make('ko-glued-math', '온도를 0.07로', '온도를 0.07$\\pm$0.01로')
make('ko-bad-table', '| EchoMatch | 71.5 |', '| EchoMatch | 71.5 | 3 |')
make('ko-no-title', s[:s.index('<!-- 용어표')], '')
body = s[s.index('클립 $i$와'):s.index('[^1]:')]
table = s[s.index('| 방법 | 점수 |'):s.index('[^1]:')]
make('ko-notes-only', body, '\n')                                                 # 본문은 없고 역주만 남은 마지막 절
make('ko-commented', intro, '<!--\n' + intro + '-->\n\n')                        # 주석 속에만 있는 본문
make('ko-no-table', table)
make('ko-table-cite', '3.2점 높다 [1]', '3.2점 높다', more='')                        # 본문에서 빠진 인용이 표에 늘어남
f = f'{out}/ko-table-cite/translation.md'; t = open(f, encoding='utf-8').read(); open(f, 'w', encoding='utf-8').write(t.replace('| Baseline |', '| Baseline [1] |'))
make('ko-long-title', more='## Overview of the whole EchoMatch training and inference pipeline (left to right)\n\n')
make('ko-not-heading-line', '## 초록', '<!-- 제목 아님: Chart label  (paper.md L17–18) -->\n\n## 초록', more='## Chart label\n\n')
make('ko-english', '우리는 둘을 한 공간에 놓고 직접 비교한다.', 'We place both in one space and compare them directly. ' * 8)
make('ko-open-table', table, '<table><tr><td>71.5</td></tr>\n\n')
open(f'{out}/ko-other-pdf/another.pdf', 'w').close()
P
# 수식까지 보는 두 건만 진짜 브라우저를 띄운다. 나머지는 브라우저가 없을 때(none)와 바로 죽을 때(dead)로 본다
# expect_ko <이름> <출력에 있어야 하는 글> [real | dead]
expect_ko() {
  local b=/none
  [ "${3:-}" = real ] && b=${PAPER2ME_BROWSER:-}
  [ "${3:-}" = dead ] && b=$PY   # 모르는 옵션을 받고 바로 끝난다
  PAPER2ME_BROWSER=$b $PY "$KO/translate.py" "$T/ko/$1" --check > "$T/$1.log" 2>&1
  if grep -q "$2" "$T/$1.log"; then ok "$1 → $2"; else bad "$1 (expected: $2)"; sed 's/^/      /' "$T/$1.log"; fi
}
expect_ko ko-ok "^result OK" real &
expect_ko ko-bad-math "KaTeX 오류 1개" real &
expect_ko ko-partial "^result PARTIAL" &
expect_ko ko-no-tag "없는 원문 식 번호: 1" &
expect_ko ko-no-caption "없는 원문 그림: 1" &
expect_ko ko-no-cite "모자란 인용 번호 1종" &
expect_ko ko-no-image "이미지 없음: " &
expect_ko ko-empty-section "^result PARTIAL" &
expect_ko ko-code-block "없는 원문 그림: 2" &
expect_ko ko-after-refs "없는 원문 그림: 3" &
expect_ko ko-same-titles "  - A. Data " &
expect_ko ko-not-heading "아직 번역하지 않은 절: 0건" &
expect_ko ko-glued-math "글자로 남음: " &
expect_ko ko-bad-table "표의 칸 수가 머리글과 다름" &
expect_ko ko-no-title "제목이 비어 있음" &
expect_ko ko-other-pdf "논문마다 폴더를 따로" &
expect_ko ko-notes-only "^result PARTIAL" &
expect_ko ko-commented "^result PARTIAL" &
expect_ko ko-no-table "표 수: 원문 1 / 번역 0" &
expect_ko ko-table-cite "인용 번호 1종 (표·코드 블록" &
expect_ko ko-long-title "pipeline (left to right)  (paper.md L17" &
expect_ko ko-not-heading-line "아직 번역하지 않은 절: 0건" &
expect_ko ko-english "번역하지 않은 영어 글이 남음" &
expect_ko ko-open-table "표가 닫히지 않아" &
wait
# HTML과 PDF 만들기: 필기한 HTML과 PDF가 있으면 남긴다. 이 폴더에 생긴 번역본 PDF를 논문으로 잘못 세면 아래 검사들이 실패한다
# macOS 미리보기 쪽(PDFKit)처럼 Producer는 그대로 두고 다시 저장한 PDF. 파일 머리만 다르다
printf '%%PDF-1.3\n%%%%\n1 0 obj <</Producer (Skia/PDF m159)>> endobj\n%%%%EOF\n' > "$T/ko/ko-ok/translation_EchoMatch.pdf"
echo '<script type="application/json" id="anno-data">{}</script>' >> "$T/ko/ko-ok/translation.html"
cp "$T/ko/ko-ok/translation.md" "$T/ok.md"   # 종이보다 넓은 표를 잠깐 넣는다
printf '\n<table><tr>%s</tr></table>\n\n**표 9. 넓은 표.**\n' "$(printf '<td>12345678</td>%.0s' {1..20})" >> "$T/ko/ko-ok/translation.md"
for _ in 1 2; do $PY "$KO/translate.py" "$T/ko/ko-ok" --no-open; done > "$T/pdf.log" 2>&1   # 두 번 만들어도 필기 없는 것은 쌓이지 않는다
mv "$T/ok.md" "$T/ko/ko-ok/translation.md"
grep -q "줄인 표·식 1개" "$T/pdf.log" && ok "ko PDF 넓은 표" || { bad "ko PDF 넓은 표"; cat "$T/pdf.log"; }
$PY - "$T/ko/ko-ok" <<'P' && ok "ko PDF" || { bad "ko PDF"; cat "$T/pdf.log"; }
import re, sys
from pathlib import Path
names = sorted(p.name for p in Path(sys.argv[1]).glob('translation*')); d = Path(sys.argv[1], 'translation_EchoMatch.pdf').read_bytes()
None if len(names) == 5 and sum('필기' in n for n in names) == 2 and d[:4] == b'%PDF' and re.search(rb'/Type\s*/Page\b', d) and b'/Outlines' in d and b'IBMPlexSansKR' in d else sys.exit(ascii(names) + repr(d[:20]))
P
expect_ko ko-ok "^result UNCHECKED"
expect_ko ko-ok "^result UNCHECKED" dead
$PY -c "import sys; from pathlib import Path; sys.path.insert(0, '$KO'); import extract; extract.build_index(Path('$T/ko/ko-ok/extracted'))"
$PY "$KO/translate.py" "$T/ko/ko-ok" --plan > "$T/plan.log" 2>&1 && grep -q "그림 1 .*extracted/images/fig1.png" "$T/plan.log" && ok "ko --plan" || { bad "ko --plan"; cat "$T/plan.log"; }

# 5) paper2ppt: 예시 덱과, 짧은 덱을 한 군데씩 망가뜨린 것. 한글과 빈칸이 든 폴더에서 돌린다
PP=plugins/paper2ppt/skills/paper2ppt; S="$T/논문 폴더"; mkdir -p "$S"; cp -r "$PP/examples/DETR" "$S/DETR"; rm -f "$S"/DETR/*.pptx "$S/DETR/.paper2ppt.json"
PYV=$($PY -c 'import sys; print(sys.executable)')
$PY - "$S" <<'P'
import os, sys
s = r"""from paper2ppt import *
D = Deck('T'); D.cover('A made-up paper'); D.contents([('Method', '방법'), ('Experiments', '결과')]); D.divider('Method', ['구조'])
s = D.slide('Model Architecture'); d = s.draw('left')
a = d.layer('A'); d.block(80, 100, 120, 60, 'encoder'); d.t(80, 180, '64×256', align='c')
b = d.layer('B'); d.eq(300, 100, r'S_{ij}=\frac{x^2}{\sqrt{d}}'); d.icon('trained', 300, 200); d.cells(400, 60, 2, 2, 40, texts=[[1, 2], [3, 4]])
t = s.text([(0, '비교'), (1, '점수가 높은 짝을 고름')]); s.clicks([b, t.p(1)]); s.notes('(10초) 설명 (클릭) 설명\n출처: p.1')
s = D.slide('Comparison with Baseline'); s.bars(['A', 'B'], {'Baseline': [68.3, 60], 'EchoMatch': [71.5, 63.2]}); s.caption('점수', 'left'); s.notes('출처: p.2')
D.end(); D.save()
"""
def make(name, a='', b=''):
    assert a in s, (name, a)
    os.makedirs(f'{sys.argv[1]}/{name}'); open(f'{sys.argv[1]}/{name}/deck.py', 'w', encoding='utf-8').write(s.replace(a, b, 1))
make('ppt-ok')
make('ppt-long-title', 'Model Architecture', 'Model Architecture with an Encoder, a Decoder and a Similarity Head for Clips and Text')
make('ppt-title-sentence', 'Comparison with Baseline', '제안한 방법이 3.2점 높음')
make('ppt-overflow', "(1, '점수가 높은 짝을 고름')", "*[(1, '점수가 높은 짝을 고름')] * 20")
make('ppt-small', "'64×256', align", "'64×256', 9, align")
make('ppt-overlap', "d.t(80, 180, '64×256'", "d.t(80, 100, '64×256'")
make('ppt-touch', "d.t(80, 180, '64×256', align='c')", "d.t(80, 180, 'B<s>t</s>', align='c'); d.t(80, 198, '칸마다 c차원', align='c')")
make('ppt-number', '점수가 높은 짝을 고름', 'Driving Score 61.71, TCP 59.90')
make('ppt-outside', "d.t(80, 180, '64×256'", "d.t(-200, 180, '64×256'")
make('ppt-box', "120, 60, 'encoder'", "40, 60, 'encoder'")
make('ppt-card', "b = d.layer('B');", "d.box(480, 220, 100, 80); d.t(530, 260, 'attention map', align='c'); b = d.layer('B');")
make('ppt-eq-wide', r"d.eq(300, 100, r'S_{ij}=\frac{x^2}{\sqrt{d}}')", r"d.eq(392, 100, r'S_{ij}=" + 'x_1+' * 24 + r"\frac{x^2}{\sqrt{d}}', 20, 'c'); s.caption('구조', 'left')")
make('ppt-arrow', "b = d.layer('B');", "d.block(300, 240, 120, 50, 'decoder'); d.arrow(300, 240, 420, 240); b = d.layer('B');")
make('ppt-clicks', '설명 (클릭) 설명', '설명')
make('ppt-source', '출처: p.2', '끝')
make('ppt-circled', '점수가 높은', '① 점수가 높은')
make('ppt-latex', r'\sqrt', r'\nosuch')
make('ppt-inside', 's.clicks([b', 's.clicks([b.shapes[1]')
P
# expect_ppt <이름> <출력에 있어야 하는 글> [build에 더할 것]
expect_ppt() {
  uv run -q --python "$PYV" "$PP/scripts/ppt.py" build "$S/$1/deck.py" "${@:3}" > "$T/$1.log" 2>&1
  if grep -q "$2" "$T/$1.log"; then ok "$1 → $2"; else bad "$1 (expected: $2)"; tail -20 "$T/$1.log" | sed 's/^/      /'; fi
}
if command -v uv > /dev/null; then
  uv run -q --python "$PYV" "$PP/scripts/ppt.py" setup > "$T/setup.log" 2>&1   # 패키지를 먼저 받아 둔다
  if grep -q "^ok .*LibreOffice" "$T/setup.log"; then expect_ppt DETR "^result OK" --shot "$T/DETR-shots"; else echo "skip  LibreOffice가 없어 덱의 화면은 만들지 않음"; expect_ppt DETR "^result OK"; fi
  [ -n "${SHOTS:-}" ] && [ -e "$T/DETR-shots/sheet.png" ] && mkdir -p "$SHOTS" && cp "$T/DETR-shots/sheet.png" "$SHOTS/DETR-deck.png"
  expect_ppt ppt-ok "^result OK" & turn
  while read -r n want; do expect_ppt "$n" "$want" & turn; done <<'L'
ppt-long-title 제목이 두 줄
ppt-title-sentence 제목이 문장임
ppt-overflow 글이 자리보다 큼
ppt-small 그림 속 글자가 9pt
ppt-overlap 글이 겹침
ppt-touch 글이 겹침
ppt-number 마지막 줄에
ppt-outside 슬라이드 밖으로 나감
ppt-box 글이 상자보다 큼
ppt-card 글이 테두리에 닿거나 넘음
ppt-eq-wide 식이 그림 자리보다 넓음
ppt-arrow 화살표 끝이 상자 안
ppt-clicks 노트의 (클릭)은 0번
ppt-source 노트에 출처
ppt-circled 원기호 번호
ppt-latex 지원하지 않는 명령
ppt-inside 묶음 안의 도형은 따로
L
  wait
  echo x >> "$S/ppt-ok/T.pptx"; expect_ppt ppt-ok "^덮어쓰지 않음"   # 사용자가 고친 덱
else bad "uv가 없어 paper2ppt를 검사하지 못함"; fi

# 6) 공개하면 안 되는 것: 개인 경로, 이메일, 내 공부 폴더 참조
priv() { grep -rnE "$@" -i --exclude-dir=.git --exclude-dir=__pycache__ --exclude=smoke.sh . >> "$T/priv.log"; }
priv '[/\\]Users[/\\][^/\\ <]|/home/[^/ <]'   # 이미지 속까지 본다. Windows의 역슬래시와 한글 이름도
priv '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}|papers/20[0-9]{2}_|zotero\.py|paper-(read|render|wrap|translate|arch|ppt|code)' -I   # 글 파일만: 이미지의 바이트가 우연히 이메일처럼 보인다
if [ -s "$T/priv.log" ]; then
  bad "personal paths or addresses"; cut -c1-200 "$T/priv.log"
else ok "no personal paths or addresses"; fi

# 7) 플러그인 안의 LICENSE 사본과 README 링크
for d in plugins/*/; do cmp -s LICENSE "${d}LICENSE" && ok "LICENSE copy $d" || bad "${d}LICENSE differs from LICENSE"; done
for f in README.md plugins/*/README*.md; do
  for l in $(grep -oE '\]\([^)#]+|(src|href)="[^"#]+' "$f" | sed -E 's/^(\]\(|src="|href=")//' | grep -v '^http'); do [ -e "$(dirname "$f")/$l" ] || bad "$f: broken link $l"; done
done

[ -e "$T/failed" ] && { echo "result FAIL"; exit 1; }
echo "result OK"
