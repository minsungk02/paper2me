# paper2arch 시각 문법

그림 한 장으로 "논문 Figure + 텐서 shape + 블록 내부 + 논문 기호 + 식 위치"를 동시에 읽게 하는 것이 목표다. 분야를 가리지 않는다.
예시: `examples/wote.fig.js`(WoTE · Transformer·query 계열, 자율주행), `examples/toy-dual.fig.js`(가상 이중 encoder · 확대 띠 + 숫자 예시 + 줄 정렬 비교).
새 논문은 가까운 쪽을 복사해 고쳐 쓴다. 라벨은 한국어로 적었다. 영어 시트의 표현은 15절.

## 0. 출발점은 논문의 메인 Figure
- 그 Figure의 **모양 어휘**(블록 모양 · 색 · 배치 · 칸 번호)를 먼저 그대로 재현한다. 원본에서 본 인상이 남아 있어야 한다
  (예: 사다리꼴 encoder, `s_1 … s_n` 칸 줄, 대각이 파란 n×n 행렬, 겹친 입력 카드).
- 그 위에 shape · 블록 내부 · chip · 식 배지를 끼워 넣는다. **원본에 없던 단계는 주황**(`step()`, `box({tone:'orange'})`).
- Figure가 고유한 색 규칙을 가지면 3절의 역할별 색 표 대신 **그 색을 따르고 범례에 밝힌다**
  (toy-dual: 보라 = sentence, 초록 = sound → `figPurple` · `figGreen`). 고유한 색 규칙이 없으면 3절 표를 쓴다.

**배치 유형** (하나를 고르거나 띠로 쌓는다. toy-dual은 위에서 아래로 세 띠)
| 유형 | 언제 | 예시 |
|---|---|---|
| 다시 그리기 | Figure의 블록을 부품으로 다시 그리고 그 사이에 shape · 내부를 넣을 때 (기본) | `examples/wote.fig.js`, `examples/toy-dual.fig.js` 띠 1 |
| 원본 Figure + 둘레 확대 | 다시 그리면 원본의 인상이 사라질 때. 원본 이미지를 가운데 두고 같은 글자 표식의 패널 · 설명 카드를 둘레에 | 원본 이미지는 `F.html`의 `<img>`(13절), 둘레는 `frame`·`note`·`mark` |
| 확대 띠 | Figure에 없는 내부(입력 처리, 한 블록의 속). 원본 자리에 `mark()`, 아래 띠에 같은 글자의 `frame({tone:'zoom', mark})` | `examples/toy-dual.fig.js` 띠 2 |
| 줄 정렬 비교 | 학습 · 추론 · 평가 방식이 여럿일 때. 방식마다 한 줄, 같은 단계는 같은 열, 안 쓰는 단계는 점선 유령 | `examples/toy-dual.fig.js` 띠 3 |

## 1. 페이지 구성 (위에서 아래로)
1. 제목: **`<모델 이름> Architecture`** 이 형식 하나만 쓴다(한국어 시트도 같다. 예: `DETR Architecture`). 모델 이름은 논문이 붙인 이름, 없으면 논문 제목 전체. 뒤에 아무것도 붙이지 않는다. 자동 점검이 확인한다.
   부제: `<논문 제목 전체> (arXiv 번호 또는 학회 연도) · Figure N 바탕 · shape 표기 규칙`.
2. 그림 (SVG, 가로 1100px 기준): 논문 메인 Figure의 큰 칸을 **같은 이름·같은 순서**의 패널로.
3. 수식 카드: 논문의 **모든 번호 식**을 번호 순으로 2열. 카드 = 배지 + 제목 + KaTeX + `그림 위치 · …` + 한 줄 설명 + 쪽.
4. 자동 점검 줄 (라이브러리가 생성).

## 2. 패널 (큰 단계)
| tone | 쓰는 곳 (예) |
|---|---|
| `orange` | 인지·인코더 (Perception Network, image/BEV encoder) |
| `blue` | 디코더·planner (Trajectory Decoder) |
| `gray` | 학습 신호·teacher·loss (Distillation, supervision) |
| `green`, `purple` | 그 밖의 단계 (예: 생성 모델, world model) |
- 점선 테두리, 제목은 칸 위 가운데. 범례는 가장 빈 패널의 아래쪽 빈 공간에 넣는다(WoTE는 왼쪽 패널 아래).

## 3. 블록 색 (역할로 고른다, 논문마다 같은 의미 유지)
| tone | 의미 | 예 |
|---|---|---|
| `blue` | feature 추출 | backbone, Temporal SE, Conv, BEV encoder |
| `orange` | 임베딩·추가 입력·**그림 원본에 없던 단계** | MLP(embedding), Ego status, latent queries 토큰 |
| `purple` | attention | Self-/Cross-/Deformable attention |
| `green` | FFN·MLP head | FFN D→D_ff→D, imitation MLP |
| `yellow` | 예측 head·시뮬레이터 | 지표 head MLP, "NC 예측", Simulation |
| `gray` | 정답·teacher | "NC 정답", GT |
| `white` | Add & Norm | |
- Figure의 색을 따를 때(0절): `figPurple` · `figGreen` · `figBlue`(정답 쌍 · 고른 칸) · `figOrange`(원본에 없던 단계) · `plain`(빈 칸) · `ghost`(쓰지 않음).
  역할은 fig.js 맨 위에 적는다. 표에 없는 색은 만들지 않고 가장 가까운 이름을 쓴다.

## 4. 화살표와 shape 라벨
- 블록 사이 **모든 화살표에 shape**를 단다. 배치 차원 없음. 이미지·격자는 `H×W×C`, 토큰 집합은 `개수×채널`(`N×D`, `k×D`), 궤적은 `k×T×3`.
- 그림에는 **숫자 값을 크게, 논문 기호는 옆에 작게**: `shape({text:'256×256', note:'N×c'})` (숫자를 보는 게 가장 빠르다).
  기호 뜻은 범례 "텐서 기호"에(`k 후보 궤적 수 (8192)`).
  값을 찾는 순서는 SKILL.md 1절 5번(논문 → 공개 코드 → 일반 지식). 끝내 확인하지 못한 축만 기호로 남긴다. 자리가 좁아 겹치면 note(기호)를 뺀다.
- **값의 출처는 글자 모양으로 구분한다.** 셋을 섞지 않는다.
  | 표시 | 뜻 | 그림 | 글 속 |
  |---|---|---|---|
  | 파랑 굵게 | 논문에 적힌 값 | `shape({text})` (`kind:'paper'`) | `<b>` 또는 그대로 |
  | 초록 고정폭 | 공개 코드에서 확인한 값 | `kind:'code', src:'파일:줄'` + `render({code:{url, commit}})` | `<span class="code" title="파일:줄">…</span>` |
  | 회색 기울임 | 계산하거나 추정한 값 | `kind:'est'` | `<span class="est">…</span>` |
  계산한 크기(예시 입력에서 나온 `25×38`, 256에서 나온 `16×16`, 코드의 `c`로 구한 `2c = 512`)는 바탕이 된 값이 논문이나 코드에 있어도 회색이다. 코드 값의 세부 규칙은 [public-code.md](public-code.md).
- 모양이 바뀌는 곳은 `note`로 작게: `k×T×3  → flatten k×3T`, `E → D`(투영), `h×w 격자 → N개 토큰`.
- 채널과 개수의 순서(`개수×채널` / `채널×개수`)는 한 시트에서 하나로 통일한다.
- 화살표 색은 `dark · purple · gray · red · blue` 다섯 이름만. 다른 값은 화살촉이 없거나 선이 보이지 않는다.
- 꺾은선은 직각으로만. loss(학습 때만)는 `head:'both'` 양쪽 화살표(↔ ↕). 학습 정답 흐름은 `color:'gray', dash:true`.

## 5. 입력 그리기 (구체적으로)
| 입력 | 부품 | 규칙 |
|---|---|---|
| 입력 이미지 한 장 | `thumb({href})` | 논문에 있는 실제 이미지(13절). 회색 상자에 `입력 이미지`라고만 쓰지 않는다. 출력 예시(검출 상자, 분할 결과)도 같다. |
| 카메라 | `cams({views, hrefs, caption})` | `hrefs` = 시점 순서대로 실제 사진(13절). 논문에 없으면 빼고, 부품이 길 그림을 그린다. 실제 view 이름(front-left/front/front-right, 6캠이면 6칸). 프레임이 여럿이면 프레임마다 한 줄, 캡션 `Image at frame t−1`. |
| 후보 궤적 vocabulary | `vocab()` | 한 점에서 퍼지는 여러 색 궤적 부채꼴 + `Planning vocabulary` + chip. 아래 화살표 `k×T×3 → flatten k×3T`. |
| ego / 명령 | `box({tone:'orange', sub:'speed · accel · command'})` + `plus()` | 더해지면 ⊕ 노드, 이어 붙이면 concat 라벨. 원본 Figure에 있는 ⊕이고 주황이 '원본에 없던 단계'면 `plus({tone:'plain'})`. |
| 지도·GT 장면·LiDAR·위치 인코딩 | `thumb({kind:'bev'|'lanes'|'grid'|'lidar'|'sine'})` | privileged 입력은 회색 캡션 `GT 박스·지도 (privileged)`. |
| 토큰 | `tokens({color})` | 출처별 색 고정: 과거=파랑 `#5b8fd6`, 현재=초록 `#7cc06a`, 환경=노랑 `#f2d65a`, query=주황 `#f0a070`. |
| 학습 가중 여부 | `pill({tone:'frozen'|'tunable'})` | backbone 옆. |
| 텍스트 · 이미지 쌍 (배치) | `cards({text})` · `photos({hrefs})` | 겹친 카드 = 문자열 n개, 겹친 사진 = 이미지 n장(PDF에서 꺼낸 실제 사진, 13절). 아래에 `캡션 n개 (문자열)`. |

## 6. Transformer는 내부까지
`transformer({cx, y, kind:'encoder'|'decoder', rep, badge, self:{sub}, cross:{sub,q,kv}, ffn:{label}})`
- 안 적으면 `k×k` · `k×N` · `Q k×D` · `D → D_ff → D` · `×L`이 기본으로 찍힌다. 논문 값으로 적고, 모르면 `sub`는 `''`, `q`는 `false`로 뺀다.
- encoder = Self-attn → Add&Norm → FFN → Add&Norm, decoder = Self → Cross → FFN (각각 Add&Norm). 다른 순서면 `layers`로.
- Self-attn 위에서 Q·K·V 세 갈래, 오른쪽 residual 선이 Add & Norm으로 들어간다. 오른쪽 위 `×L`.
- attention 상자 sub에 **attention map shape**: self `k×k`, cross `k×N` (Q 개수 × K 개수).
- Cross-attn은 K,V를 **왼쪽**에서 받는다: `arrow([출발, ..., t.kvIn])`. Q shape는 위쪽 `Q k×D`.
- Deformable attention 등 다른 연산은 `self.label`/`cross.label`로 이름과 sub(`sampling points 4×…`)를 바꾼다.

## 7. 논문 기호 chip과 식 배지
- 논문에 나오는 텐서·점수·loss 기호는 **해당 위치 옆에 chip**(`chip({tex})`, 보라 테두리 KaTeX)으로. 같은 기호는 범례 "논문 기호 ↔ 그림"에 `[LaTeX, 뜻 (식 N)]`.
- 식 배지 `badge({n})` (검정 `(N)`)는 **그 식이 계산되는 자리**에. 한 자리에 여러 식이면 나란히.
- 그림 원본에 없는 단계(추론 cost, latent query 등)는 `note({tone:'purple'})` 점선 상자 + 제목에 "(그림 원본엔 없음)".
- 그림에 자리가 없는 식은 카드 `where`에 `그림에 없음 — 이유`를 쓴다(자동 점검이 통과시킴).
- 식 번호는 논문 그대로 쓴다(`3a`, `A.1`도 된다).
- Figure가 이미 (1)(2)(3) 같은 칸 번호를 쓰면 `render({badgePrefix:'식 '})`로 배지를 `식 n`으로 바꾼다(그림 배지 · 카드 배지 · `bdg()` 모두).
  번호 식이 없는 논문은 의사코드 · 본문을 식으로 옮기고, eqTitle에 "번호는 이 시트용", 카드 제목에 "(설명용)"이라고 밝힌다.

## 8. 학습 신호 / 여러 head
- head 묶음은 `group()` 점선 상자 + 캡션. 행마다 `MLP → 예측(yellow) ↔ 정답(gray) → scoreFan(빨강 = 점수 높은 후보)`.
- 행이 많으면 2~3개만 그리고 `⋮`, 아래에 `m ∈ M (전체 목록)`.
- 열 캡션: `예측 (student)` · `정답 (teacher)`.

## 9. 범례 (`legend`)
순서: frozen/tunable → 텐서 기호(2열, 값) + 표시 규칙(회색 기울임=계산·추정, 주황=원본에 없던 단계, ×L, ↔↕=loss. 코드 값을 쓴 시트는 값 표시의 뜻이 부제 아래에 저절로 나오니 뺀다) →
attention 규칙 4줄(Self/Cross/Add&Norm/FFN) + 입력 규칙 → 논문 기호 ↔ 그림(chip 2열).
띠를 쌓는 그림은 큰 범례 대신 맨 아래 `legendRow()` 한 줄(색 견본 · pill · shape 규칙 · 배지 · 표식)로 끝낸다.

## 10. 좌표 요령
- 패널 x 범위를 먼저 정하고(예: 10–345 / 358–655 / 668–1090), 각 패널의 중심 열 x를 정한다.
- 세로는 반환값으로 이어 간다: `const t = F.transformer(...); const p = F.plus({y: t.bottom[1] + 24})`.
- 블록 반환값: `top/bottom/left/right`(점), `l/r/t/b/cx/cy`(숫자). 화살표는 이 점들로만 잇는다.
- 글자가 패널 밖으로 나가면 `anchor:'end'`나 짧은 표현으로. HTML이 그림 밖으로 나가면 자동 점검이 잡는다.

## 11. 부품 목록 (블록 부품은 인자 객체 하나 + anchors 반환. 예외: arrow·line = (pts, opts) → path / shape·text → SVG text / html·chip·note·legend·legendRow → div / bdg·swatch = 위치 인자 → HTML 문자열. x,y 기준은 부품마다 JSDoc에)
- `box`에 `sub`를 쓰면 `h`는 30 이상(`sub`에 첨자가 있으면 38). 더 낮으면 작은 글씨가 테두리에 닿는다.
- 글자 속 `_x` · `_{..}` · `^x`는 아래·위첨자가 된다(`cards`는 예외, 원문 그대로). 밑줄을 그대로 보이려면 `html`을 쓴다.
- **공통**: `panel` `frame` `box` `step` `arrow` `line` `shape` `text` `html` `chip` `note` `badge` `mark` `pill` `plus` `group` `legend` `legendRow`
- **Transformer · query 계열** (5 · 6 · 8절): `transformer` `tokens` `cams` `vocab` `scoreFan` `thumb`
- **이중 encoder · 대조학습 · 행렬 계열** (아래 표): `trap` `cell` `cells` `matrix` `numTable` `cards` `photos`

| 부품 | 한 줄 설명 |
|---|---|
| `frame({x,y,w,h,title,mark,src,tone})` | 실선 큰 칸. 제목은 칸 안 왼쪽 위(원본 Figure처럼). `tone:'zoom'` + `mark` + `src` = 확대 칸 |
| `trap({x,y,w,hl,hr,label,tone,size})` | 사다리꼴 encoder. `hl` / `hr` = 왼쪽 / 오른쪽 변 높이 |
| `step({x,y,w,h,label,sub,tone,size,ghost})` | 원본에 없던 단계(주황). `sub`는 상자 아래라 아래로 화살표가 나가면 겹친다. 그때는 `box({tone:'orange', sub})`. `ghost:true` = 이 줄에서 쓰지 않음(흐린 점선) |
| `cell({x,y,w,h,label,tone,size,strong})` | 임베딩 칸 하나(각진 사각형 + serif). `strong` = 고른 벡터 |
| `cells({x,y,w,h,labels,dir,tone,size,hit,strong})` | 칸 줄 `T_1 … T_N`. x,y = 첫 칸 가운데, `dir:'col'` = 세로줄, `hit` = 정답 색 칸 번호. 반환 `.cells[k]` |
| `matrix({x,y,cw,ch,labels,size})` | 유사도 행렬. `labels` = 2차원 배열, 대각 = 정답 쌍(파랑) |
| `numTable({x,y,cw,ch,rows,size,hitSize})` | 가상 숫자 예시 표. 대각 = 정답(파랑 굵게) |
| `cards({x,y,w,h,text,n,d,size})` | 겹친 글 카드 (문자열 배치) |
| `photos({x,y,size,hrefs,d})` | 겹친 실제 사진 (이미지 배치, 13절) |
| `mark({x,y,text})` · `<span class="mk">가</span>` | 확대 표식(주황 원 글자): 원본 자리 ↔ 확대 칸. 뒤쪽은 문장 · 범례 안에서 |
| `bdg(n)` · `swatch(tone, dash)` | 문장 · 범례에 넣는 HTML 문자열: 식 배지(그림 배지로 센다) · 색 견본. 범례의 배지 견본은 `<span class="bdg">(n)</span>`처럼 직접 쓰고 실제 번호를 넣지 않는다 |
| `legendRow({x,y,w,items})` | 맨 아래 한 줄 범례. `items` = HTML 문자열 목록 |

## 12. 라이브러리에 없는 모양이 필요할 때
1. 먼저 fig.js 안에 지역 helper로 만든다: `const { mk, G, addText, anchors } = F` → `mk('rect', {...}, G.box)`.
   층은 panel < back < line < box < top, 색은 `F.TONE` · `F.PANEL`, 글꼴은 `F.SERIF` · `F.MONO`.
2. 스킬 폴더의 `assets/`에는 넣지 않는다. 설치본은 업데이트 때 새 파일로 바뀌어, 거기에 넣은 부품을 쓰는 fig.js가 깨진다.
   예: `examples/toy-dual.fig.js`의 `spec`(소리 그림).

## 13. 이미지 (원본 Figure · 실제 사진)
- **이미지가 들어갈 자리(입력 사진, 카메라, 출력 예시)는 비워 두지 않는다.** 위에서부터 되는 것을 쓴다.
  1. 메인 Figure의 그 자리에 있는 이미지
  2. 같은 논문의 다른 Figure에 있는 같은 종류의 이미지. 옆에 어느 Figure인지 적는다(`Fig. 5 일부`)
  3. 논문에 없으면 부품의 그림(`cams`의 길, `thumb`의 `kind`). 맞는 것이 없으면 그 입력을 fig.js 안에서 단순하게 그린다(12절). 주행 논문이 아닌데 `thumb`의 기본값 `bev`(도로 지도)를 쓰지 않는다. `photos`는 실제 사진이 있을 때만 쓴다
  다른 곳에서 사진을 가져오거나 만들어 내지 않는다. 글만 다루는 모델이면 이미지 자리를 만들지 않는다.
- fig.js 기준 **상대 경로를 따옴표 문자열로** 쓰면(`'img/train-1.jpg'`, `<img src="img/fig2-full.jpg" style="width:480px">`) 빌드가 data URI로 내장한다. HTML 하나만 옮겨도 그림이 남는다.
  백틱 문자열은 내장되지 않는다. `<img>`는 폭을 꼭 적는다.
- 꺼내기: `pdfimages -list -f <쪽> -l <쪽> <PDF>`로 목록을 보고(`smask` 줄은 투명도라 버린다) `pdfimages -png -j -f <쪽> -l <쪽> "<PDF>" "<임시 폴더>/img"`로 꺼낸 뒤, Read로 열어 어느 사진인지 확인하고 고른다. Windows의 `pdfimages`는 결과 경로에 한글이 있으면 저장하지 못하니, 먼저 임시 폴더로 `cd` 하고 결과 이름을 `img`로만 준다(PDF는 전체 경로로). PDF 원본은 고치지 않는다.
  Figure 전체가 이미지 하나이거나 조각나 있거나 꺼낸 사진의 긴 변이 1000px보다 크면 `pdftoppm -r 200 -f <쪽> -l <쪽> -x <왼쪽> -y <위> -W <폭> -H <높이> -jpeg -singlefile "<PDF>" "<임시 폴더>/crop"`으로 그 자리만 잘라 낸다(좌표는 그 해상도의 픽셀). 큰 이미지를 그대로 넣으면 HTML이 수십 MB가 될 수 있다. `-r`을 낮추면 작아진다.
- 두기: `<논문 폴더>/figures/img/` 폴더를 먼저 만들고, 고른 파일을 뜻이 있는 이름으로 복사한다(`train-1.jpg`).
- 칸의 가로세로 비율을 사진에 맞춘다. 다르면 가운데만 남고 잘린다. 사진 위 검출 상자가 원본 Figure에서 따로 그려진 것이면 `F.mk('rect', …, F.G.top)`로 다시 그린다.

## 14. 읽히는 그림 점검표 (빌드 뒤 스크린샷을 보며)
- 이미지가 들어갈 자리에 글자만 든 빈 상자가 남아 있지 않나(13절).
- fig.js 맨 위에 적은 **펼칠 연산**마다, 그 칸의 설명 글을 손으로 가리고 도형만 봐도 질문에 답할 수 있나(16절).
- 그림만 보고 **핵심 질문에 답할 수 있나** (예: "text encoder에 무엇이 들어가나", "zero-shot과 linear probe는 무엇이 다른가").
- 파랑으로 적은 값이 정말 논문에 적혀 있나. 코드에서 왔거나 계산한 값이 파랑으로 남아 있지 않나(4절).
- 정수 id 열 · 문자열을 벡터 shape처럼 적지 않았나: `n × (id ≤ 76개)` (`n×76`이라고 쓰면 "캡션 하나가 76차원 벡터"로 잘못 읽힌다).
- 번호 체계는 종류마다 하나씩, 서로 충돌하지 않나: Figure의 칸 번호 (1)(2)(3) / 식 배지 `식 n` / 확대 표식 가 · 나 · 다.
- 방식이 여럿이면 같은 단계가 같은 열에 정렬돼 있나. 안 쓰는 블록은 지우지 않고 점선 유령(`ghost`)으로 남겼나.
- loss · 점수는 작은 **가상 숫자 예시**(`numTable`, n = 3 정도)로 따라갈 수 있나. "가상"이라고 적었나.
- 범례는 한 줄인가(그림 면적을 차지하지 않게). 새로 넣는 글자는 전부 9.5px 이상인가(부품이 정한 작은 글씨는 예외).
- 지시함수 `\mathbb 1`은 보통 1로 보인다. `{1\kern-0.25em\mathrm{l}}`로 쓰고 뜻을 한 줄 적는다.
- 출처에 판본을 적었나 (학회판과 arXiv판은 쪽 · 절 번호가 다르다: `arXiv판 p.5 Sec 2.4`).

## 15. 영어 시트 (`lang: 'en'`)
`render({ lang: 'en' })`이면 범례 제목 · 식 카드 · 점검 줄이 영어로 나온다. fig.js에 쓰는 글은 직접 영어로 쓴다. 한글이 한 글자라도 남으면 점검에서 걸린다.
| 한국어 시트 | 영어 시트 |
|---|---|
| 파랑 굵게 = 논문에 적힌 값, 회색 기울임 = 계산·추정 | Bold blue = stated in the paper, grey italics = computed or estimated |
| 그림 원본에 없던 단계 | Not in the original figure |
| 그림에 없음 — 이유 | Not in the figure — reason |
| 배지 `식 n` (`badgePrefix: '식 '`) | `Eq. n` (`badgePrefix: 'Eq. '`) |
| 확대 표식 가 · 나 · 다 | A · B · C |
| 번호는 이 시트용 / (설명용) | Numbering is for this sheet only / (for explanation) |
| 학습 때만 / 추론 때만 | Training only / Inference only |
| 가상 숫자 | Made-up numbers |
| 같은 층 L번 반복 | Same layer repeated L times |
| `[보충 설명]` / `[해석]` / `[코드]` | `[Added]` / `[Interpretation]` / `[Code]` |
| (코드 기준) | (from the code) |

## 16. 어려운 연산 펼쳐 그리기 (`examples/unfold.fig.js`)
상자에 이름과 앞뒤 shape만 적으면 이미 아는 사람만 이해한다. SKILL.md 1절에서 고른 **펼칠 연산**은 확대 칸에서 아래 다섯 질문 가운데 해당하는 것에 도형으로 답한다. Conv·MLP·softmax처럼 다들 아는 것은 상자로 둔다.

| 처음 보는 사람이 묻는 것 | 그리는 법 |
|---|---|
| 그 값은 어디로 갔나 | 원소 2~4개에 **글자와 색**을 주고, 연산 앞과 뒤에 **같은 글자·같은 색**으로 다시 그린다. 나머지는 흰 칸으로 둔다. |
| 늘었나, 줄었나 | 바뀌는 축을 **길이로** 그린다. 막대 길이 = 채널 수, 칸 수 = 토큰 수, 사다리꼴의 변 = 들어가고 나오는 폭. 두 축이 함께 바뀌면 축마다 그림을 따로 둔다. |
| 무엇이 먼저이고, 무엇을 곱하고 더하나 | 차례가 있으면 단계마다 한 줄씩 ① ②를 붙인다. 곱하기·더하기는 선 위의 글자가 아니라 **노드**로 그리고(`plus({label:'×'})`, `plus()`), 곱해지는 값이 그 노드로 들어가게 한다. |
| 이 숫자는 무엇의 크기이고 어떻게 나왔나 | 숫자 옆에 이름을 붙인다(`가중치 W 512×512`, `토큰끼리 점수 L×L`). 합계는 더한 것을 풀어 적는다(`8×512 + 512×8 = 8,192`). |
| 그대로인 것은 무엇인가 | 오해하기 쉬운 것을 한 줄로 막는다(`버리는 값 없음`, `W는 추론 때도 그대로 쓴다`). 논문이나 계산으로 확인되는 것만 쓴다. |

- 칸 제목은 연산 이름만 쓰지 말고 **답을 한마디로** 붙인다: `다시 묶기: 칸은 1/4, 채널은 4배`. 칸 폭의 2/3를 넘기지 않는다.
- 종류별 시작점: 다시 묶기·펴기 → 격자 + 막대 / 옆에 붙여 그것만 학습 → 두 갈래 길 + `pill` / 고르기 → 안 고른 것은 `ghost` / 짝짓기 → 작은 표에서 고른 칸 강조 / 일부만 샘플링 → 격자 위의 점 몇 개 / 누적·차분 → 숫자 세 줄을 앞뒤로.
- **값이 논문에도 코드에도 없고 이름만으로 정해지지도 않으면(SKILL.md 1절 5번의 ④) 만들어 내지 않는다.** 모르는 축은 기호로 쓰고 비율만 맞춘다(`C → 4C`, 막대 길이 1 : 4). 숫자로 보여야 이해되면 아주 작은 예시(3~4개)를 쓰고 "가상 숫자"라고 적는다. 어느 쪽도 파랑(논문 근거)으로 쓰지 않는다. 논문마다 다르게 정하는 값은 다른 논문이나 코드에서 본 기억이 있어도 쓰지 않는다.
- 도형 길이가 실제 비율과 다르면(너무 좁아 넓혀 그렸거나 격자를 줄여 그렸으면) 그렇다고 작게 적는다.
- 본 그림에는 표식만 두고, 확대 칸에 그린 것을 메모로 되풀이하지 않는다. 구조를 이해하는 데 필요 없는 학습 설정(lr, dropout 등)과 긴 계산 과정은 식 카드의 설명으로 보낸다.
- 칸 하나에 연산 하나. 설명 글은 두 줄까지. 더 길어지면 그림이 부족한 것이니 도형을 고친다.
