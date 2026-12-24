# deck.py에서 쓰는 부품

`from paper2ppt import *` 하나로 모두 들어온다. 실제로 쓴 모습은 [examples/DETR/deck.py](../examples/DETR/deck.py).
슬라이드는 13.33 × 7.5인치. 자리는 인치, **그림판 안은 100px = 1인치**, 글자는 pt.

## 1. 덱
| 부품 | 설명 |
|---|---|
| `D = Deck('DETR')` | 약칭. 파일 이름이 된다 |
| `D.cover(논문 제목, 학회, 발표자, authors=, date=, photo=)` | 표지. `photo`는 오른쪽에 세로로 잘려 들어간다. 모르는 칸은 비운다 |
| `D.contents([(부분, 한 줄 설명), ...])` | 목차. 2~6개 |
| `D.divider(부분, [소주제, ...])` | 구분 장. 이름은 목차와 같아야 한다. 뒤의 장이 이 부분의 이름표를 단다 |
| `s = D.slide(제목)` | 본문 장. 제목은 짧은 영어 명사구(`Model Architecture`) |
| `s = D.appendix(제목)` | Appendix 장. 끝 장 뒤에 둔다 |
| `D.end()` | 끝 장. `Q & A`만 나온다. 결론은 그 앞의 `Conclusion` 장에 쓴다(style.md 7절) |
| `D.save()` | 마지막 줄에 반드시 |

## 2. 장
| 부품 | 설명 |
|---|---|
| `t = s.text([(단계, 글), ...], 자리)` | 본문. 한 장에 두 번까지. 자리: `right`(기본) `left` `full` `top` `top-left` `top-right` 또는 `(x, y, 폭, 높이)` |
| `t.p(3, 5)` | 4~6번째 문단. `clicks`에 넘긴다(0부터 센다) |
| `d = s.draw(자리)` | 그림판. `left` 785×510px(기본), `right` 785×510, `full` 1184×510, `under` 1184×405. `d.W`, `d.H`가 크기 |
| `f = s.figure('img/fig4.png', 자리, alt=)` | 논문 그림. `f.mark(x0, y0, x1, y1, 색)`과 `f.num(x, y, '(1)')`은 `crop`할 때의 PDF 좌표를 그대로 쓴다 |
| `s.caption(글, 자리)` | 그림 아래 띠. 자리는 그림과 같게 |
| `s.clicks([a, t.p(1)], [b, t.p(2, 4)], c)` | 클릭마다 나올 것. 여기에 없으면 처음부터 보인다 |
| `s.notes(글)` | 발표자 노트. `(초)`, `(클릭)`, `조심:`, `질문 대비 (질문):`, `출처:` (style.md 8절) |

글 속 표시(본문과 그림 공통): `<b>강조 파랑</b>` `<r>문제 빨강</r>` `<g>작은 회색</g>` `<B>굵게</B>` `<i>기울임</i>` `H<s>0</s>` 아래 첨자 `R<p>2</p>` 위 첨자 `<c=2F9E44>정한 색</c>`
토큰 이름 `<s>`, `<p>`처럼 표시와 같은 글자를 그대로 보이게 하려면 `&lt;s>`로 쓴다.

**한 줄의 길이**: 옆 단(`right`, `left`)은 세 단계 모두 한글 12자(빈칸은 빼고 센다) 또는 영문 24자 안쪽이다. 처음 쓸 때 여기에 맞추면 고칠 일이 거의 없다. `top-left`와 `top-right`는 그 1.5배, `full`과 `top`은 3배.

## 3. 숫자
| 부품 | 설명 |
|---|---|
| `c = s.bars([항목], {'비교 대상': [값], '제안한 방법': [값]}, 자리, fmt='0.0', lo=0, hi=)` | 막대. 마지막 것이 파랑 |
| `c = s.lines([항목], {'이름': [값], ...}, 자리, fmt='0', lo=, hi=)` | 꺾은선. 첫 것이 파랑 |
| `s.ranges([(이름, 평균, 편차), ...], lo, hi, [눈금], 자리)` | 평균 ± 편차. 첫 줄의 범위를 옅게 깐다 |
| `s.table([[머리글], [줄], ...], 자리, widths=[...], hi=(강조할 줄,))` | 표. 머리글이 0번 줄 |
| `c.mark(i, 색)` | i번째 항목에 강조 상자 |

세 그래프에서 여러 계열의 범례는 저절로 위에 붙는다.

## 4. 그림판 `d`
**묶음**: `a = d.layer('encoder')`를 부른 뒤에 그린 것은 다음 `layer`까지 모두 한 묶음이다. 클릭으로 나올 단위마다 하나씩 만든다. 묶음 안의 도형은 따로 나오게 할 수 없다. 같이 옮길 작은 덩어리는 `with d.sub('이름'):`.

| 부품 | 설명 |
|---|---|
| `d.t(x, y, 글, 크기=14, 색, bold, align)` | 글. y는 세로 가운데. `align`은 `l` `c` `r`이고 x가 그 기준점. 줄은 `\n`으로 나눈다. 이름 아래에 shape를 따로 놓을 때는 20px, 윗줄에 아래 첨자가 있으면 24px 띄운다 |
| `d.head(x, y, 글)` | 16pt 굵은 소제목 |
| `d.block(가운데 x, 가운데 y, w, h, 글, 색 이름)` | 모듈 상자 |
| `d.box(왼쪽 x, 위 y, w, h, 글, fill, line, 크기, ..., shape)` | 자유로운 상자. `shape`: `round` `rect` `trap` `oval`. `fill=None`이면 투명 |
| `d.layers(cx, cy, w, h, 글, 색 이름, n=3)` | 같은 층이 겹친 모듈 |
| `d.op(cx, cy, '+')` | 동그라미 연산 |
| `d.toks(cx, cy, 개수, 색 이름, s=16, vertical=, fills=[...])` | token 줄 |
| `d.cells(x, y, 줄, 칸, w, h, texts, fills, size=)` | 행렬. `texts`와 `fills`는 `[줄][칸]` |
| `d.mark(x, y, w, h, 색)` | 강조 테두리 |
| `d.bubble(x, y, w, h, 글, 색 이름, tail=(x, y))` | 말풍선 |
| `d.arrow(x0, y0, x1, y1)`, `d.line(...)` | 화살표, 선. `dash=True`, `color=`, `pt=` |
| `d.path([(x, y), ...], head=True)` | 꺾은선과 곡선. 곡선 구간은 `(x1, y1, x2, y2, x, y)` |
| `d.fat(x, cy)` | 단계와 단계 사이의 큰 화살표 |
| `d.photo(파일, x, y, w, h, zoom=(cx, cy, 폭), alt=)` | 사진. 칸의 비율로 자른다. `zoom`은 원본 px |
| `d.stack([파일, ...], x, y, w, h)` | 겹친 사진. 마지막이 맨 앞 |
| `d.icon(이름, cx, cy, 폭, deg)` | `ok` `no` `trained` `frozen`, 주행 그림 `car` `car_brake` `car_dark` `car_gray` `cone` `barrier` `wheel` `pedal` |
| `d.road(x, y, w, h, vertical=)`, `d.dots([(x, y)], 색)` | 위에서 본 도로, 점(waypoint) |
| `d.eq(x, y, LaTeX, 크기=20, align)` | PowerPoint 수식. y는 세로 가운데 |

이름을 써서 넘기는 인자(여기에 없는 것은 없다):
```python
d.t(x, y, text, size=14, color=INK, bold=False, align='l', name=None)
d.box(x, y, w, h, text='', fill='FFFFFF', line='8B95A7', size=14, color=INK, bold=False, pt=1.25, shape='round', r=8, align='c', name=None)
d.block(cx, cy, w, h, text, tone='blue', ...)      # ... = box의 size, color, bold, pt, shape, r, align, name
d.layers(cx, cy, w, h, text, tone='blue', n=3, gap=7, ...)
d.toks(cx, cy, n, tone='blue', s=16, g=3, vertical=False, fills=None)
d.cells(x, y, rows, cols, w, h=None, texts=None, fills=None, line='B5BCC8', size=13, colors=None)
d.line(x0, y0, x1, y1, color='4A4A4A', pt=1.5, head=False, dash=None)      # arrow는 head=True
d.path(pts, color='4A4A4A', pt=1.5, head=False, dash=None, name='선')
d.photo(path, x, y, w, h, line='FFFFFF', pt=1.5, zoom=None, oval=False, alt='')
d.eq(x, y, tex, size=20, align='l', color=INK)
```
상자 안에 글이 들어가려면 폭이 글보다 10px 이상 커야 한다. 14pt 한글 한 자는 약 18px, 영문 한 자는 약 11px.

색 이름: `blue` `sky` `yellow` `orange` `red` `green` `purple` `gray` `key` `white`. 논문의 색을 쓰려면 `TONE.update(enc=('옅은 채우기', '테두리', '진한 채우기'))`. 낱개 색은 `INK` `SUB`(회색) `KEY`(파랑) `BAD`(빨강) `MUTE`(비교 대상) `TINT`(옅은 파랑) 또는 `'2F9E44'`.

**수식**에 되는 것: 첨자, `\frac` `\sqrt` `\sum` `\prod` `\int`, `\hat` `\bar` `\tilde` `\vec`, `\mathbf` `\boldsymbol` `\mathrm` `\text` `\mathcal` `\mathbb` `\mathfrak`, `\underset` `\overset`, `\left( \right)`, 그리스 글자, 흔한 기호, `\textcolor{#2A59C5}{...}`. 안 되는 명령은 오류로 멈춘다. `cases`나 `aligned`는 식을 나누어 두 번 부르고, 행렬은 `cells`로 그린다.

**곡선 위의 점**: `even(fn, n, a, b)`는 `fn(u) → (x, y)`인 곡선 위에 같은 간격으로 점 n개를 준다. `ease(u)`는 부드러운 가감속.

## 5. 움직이는 장면
`make_gif('img/drive.gif', (600, 340), draw)`에서 `draw(d, u)`가 한 프레임을 그린다(u는 0~1). 만든 파일은 `s.figure`나 `d.photo`로 넣는다. 멈춘 화면으로 보일 수도 있으니 첫 프레임도 뜻이 통해야 한다. 이미 있으면 다시 만들지 않으므로, 고쳤으면 그 파일을 지운다.

## 6. 저장된 덱 고치기
```python
from paper2ppt import *
D = Deck.open('DETR.pptx'); s = D.at(6)
retext(named(s, '제목'), '새 제목')                         # 문단 수가 같아야 한다. 클릭이 문단 번호를 쓰기 때문이다
drop(s, named(s, 'encoder'))                               # 도형 지우기
new = D.at(6).draw('under'); g = new.layer('encoder')      # 새로 그려서
...; replace(s, named(s, 'encoder'), g)                    # 같은 자리와 클릭 순서로 바꾸기
D.save('DETR_v2.pptx')
```
`named(s, 이름)`의 이름은 `d.layer`와 도형에 붙은 이름(글은 `제목`, `이름표`, `글 1`, `글 2`)이고, PowerPoint의 선택 창에 나오는 것과 같다. 없는 이름을 쓰면 그 장의 이름을 모두 알려 준다. 색만 바꿀 때는 `named(...)`가 준 도형을 python-pptx로 고친다.
