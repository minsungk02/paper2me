"""DETR 발표 덱. 다시 만들기: uv run <스킬 폴더>/scripts/ppt.py build deck.py --shot shots
논문: Carion et al., End-to-End Object Detection with Transformers, arXiv 2005.12872v3 (CC0 1.0). 쪽 번호는 arXiv v3 기준."""
from paper2ppt import *

D = Deck('DETR')
QUERY = ['E05A5A', '5AA05A', 'F2D65A', '5B8FD6']                  # Figure 2의 object query 색
BOX = (.21, .02, .49, .95)                                        # giraffe.jpg에서 기린의 자리 (왼쪽, 위, 폭, 높이)


def giraffe(d, x, y, w, boxes=()):
    """기린 사진과 그 위의 박스. boxes = [(색, 가로 어긋남, 세로 어긋남), ...]"""
    h = w * 172 / 150; d.photo('img/giraffe.jpg', x, y, w, h, alt='물가에 선 기린 한 마리')
    for col, dx, dy in boxes: d.mark(x + (BOX[0] + dx) * w, y + (BOX[1] + dy) * h, BOX[2] * w, BOX[3] * h * .97, col, r=2, pt=2.25, name='박스')
    return h


D.cover('End-to-End Object Detection with Transformers', 'arXiv 2020, Facebook AI', authors='Nicolas Carion 외 5명', photo='img/fig5.jpg')
D.contents([('Introduction', '겹친 박스를 지우는 후처리'), ('Method', '집합 예측과 1:1 매칭'), ('Experiments', 'Faster R-CNN 비교, 구성 요소 실험'), ('Conclusion', '요약, 한계, 더 확인할 점')])

# ---------------------------------------------------------------- Introduction
D.divider('Introduction', ['기존 object detection의 후처리', 'DETR의 접근'])

s = D.slide('Background'); d = s.draw('left')
a = d.layer('기존 detector'); d.head(0, 14, '기존 detector'); y = 128
giraffe(d, 0, 40, 150); d.arrow(156, y, 186, y); d.block(236, y, 92, 64, 'CNN', 'blue', size=16, bold=True); d.arrow(288, y, 318, y)
giraffe(d, 324, 40, 150, [('D92D20', -.09, -.0), ('E08A1E', .1, .02), ('D92D20', .04, .05), ('E08A1E', -.04, .03), ('D92D20', 0, 0)]); d.arrow(480, y, 510, y)
d.block(556, y, 84, 64, 'NMS', 'red', size=16, bold=True); d.arrow(604, y, 632, y); giraffe(d, 635, 40, 150, [(KEY, 0, 0)])
d.t(75, 230, '입력 이미지', align='c'); d.t(399, 230, '물체 하나에 박스 여러 개', color=BAD, align='c'); d.t(710, 230, '최종 결과', align='c')
b = d.layer('DETR'); d.head(0, 284, 'DETR', color=KEY); y = 398
giraffe(d, 0, 310, 150); d.arrow(156, y, 186, y); d.block(236, y, 92, 64, 'CNN', 'blue', size=16, bold=True); d.arrow(288, y, 318, y)
d.block(431, y, 218, 64, 'Transformer\nencoder-decoder', 'orange', size=16, bold=True); d.arrow(546, y, 632, y); giraffe(d, 635, 310, 150, [(KEY, 0, 0)])
d.t(75, 500, '입력 이미지', align='c'); d.t(710, 500, '최종 결과', align='c'); d.t(589, 376, 'NMS 없음', 14, KEY, True, 'c')
t = s.text([(0, '겹친 박스 문제'), (1, '물체 하나에 박스 여러 개'), (1, '박스끼리 서로 모른 채 예측'), (1, 'NMS로 하나만 남김'), (2, 'Non-Maximum Suppression'), (0, '<b>DETR의 접근</b>'), (1, '박스의 <b>집합</b>을 바로 예측'), (1, '<b>겹친 박스</b>를 내지 않게 학습')])
s.clicks([b, t.p(5, 7)])
s.notes('''(50초) 기존 detector 대부분은 proposal이나 anchor 같은 초기 후보를 기준으로 답을 냅니다. 후보마다 따로 예측하니 기린 한 마리에 겹친 박스가 여러 개 나오고, 이것을 NMS로 지웁니다.
(클릭) DETR은 최종 박스의 집합을 바로 예측합니다. 처음부터 겹친 박스를 내지 않도록 학습해서 NMS가 빠집니다. 어떻게 그렇게 되는지가 오늘의 내용입니다.
조심: 박스를 많이 내는 것이 문제라고 말하지 않는다. DETR도 100개를 낸다. 다른 점은 100개가 서로를 보고 예측한다는 것이다. 박스끼리 모른 채 예측해서 겹친다는 말은 p.3 Sec 2.1과 p.12 Figure 4의 설명을 묶은 발표자의 정리다.
출처: p.1 Introduction, p.3 Sec 2.1("model interactions between all predicted elements to avoid redundancy"), p.4 Sec 2.3''')

# ---------------------------------------------------------------- Method
D.divider('Method', ['Model Architecture', 'Object Query', 'Bipartite Matching', 'Training Loss'])

s = D.slide('Model Architecture'); d = s.draw('under'); y = 170
a = d.layer('backbone'); giraffe(d, 0, y - 69, 120); d.t(60, y + 90, '입력 이미지', align='c'); d.t(60, y + 110, '3×H<s>0</s>×W<s>0</s>', 13, KEY, align='c')
d.arrow(125, y, 148, y); d.block(200, y, 106, 84, 'CNN\nResNet-50', 'blue', bold=True); d.arrow(255, y, 271, y)
for i in (2, 1, 0): d.box(272 + i * 7, y - 34 - i * 7, 56, 68, fill='DDE7F6', line='3D5A80', shape='rect', name='특징 지도')
d.t(307, y + 56, '256×H×W', 13, KEY, align='c'); d.t(307, y + 76, '1×1 conv로 줄임', 13, SUB, align='c'); d.arrow(345, y, 372, y)
b = d.layer('encoder'); d.op(390, y); d.block(390, y + 116, 104, 50, 'positional\nencoding', 'gray', size=13); d.arrow(390, y + 90, 390, y + 18); d.arrow(406, y, 434, y)
d.layers(502, y, 132, 118, 'Transformer\nencoder', 'orange', size=15, bold=True); d.t(500, y + 82, '× 6층', bold=True, align='c'); d.t(500, y + 104, 'HW×256', 13, KEY, align='c')
c = d.layer('decoder'); d.arrow(586, y, 616, y); d.layers(686, y, 132, 118, 'Transformer\ndecoder', 'sky', size=15, bold=True); d.t(738, y + 82, '× 6층', bold=True, align='c')
d.toks(686, y + 128, 4, s=22, g=6, fills=QUERY); d.arrow(686, y + 112, 686, y + 62); d.t(686, y + 156, 'object query 100개', bold=True, align='c'); d.t(686, y + 178, '100×256, 학습하는 값', 13, KEY, align='c')
e = d.layer('prediction'); d.arrow(770, y, 796, y)
for i, (txt, tone) in enumerate((('기린, 박스', 'yellow'), ('물체 없음 ∅', 'gray'), ('물체 없음 ∅', 'gray'), ('물체 없음 ∅', 'gray'))):
    q = y - 105 + i * 70; d.line(800, y, 818, q, 'B5BCC8'); d.box(822, q - 11, 22, 22, fill=QUERY[i], line='FFFFFF', shape='rect', name='출력'); d.arrow(848, q, 866, q); d.block(896, q, 56, 36, 'FFN', 'green', size=14, bold=True); d.arrow(926, q, 944, q); d.block(998, q, 104, 36, txt, tone, size=13)
d.t(896, y + 146, '모두 같은 FFN', 13, SUB, align='c'); d.arrow(1054, y - 105, 1070, y - 60); giraffe(d, 1060, y - 55, 124, [('E05A5A', 0, 0)]); d.t(1122, y + 104, '최종 결과', align='c')
s.caption('DETR 전체 구조 (Figure 2를 다시 그림)')
t = s.text([(0, '<b>encoder</b>: 이미지 전체를 서로 비교'), (1, '물체끼리 미리 구분하는 것으로 보임')], 'top-left'); u = s.text([(0, '<b>decoder</b>: query마다 답 하나'), (1, '100개를 순서 없이 동시에 계산')], 'top-right')
s.clicks([b, t.p(0, 1)], [c, u.p(0, 1)], e)
s.notes('''(80초) 이미지를 ResNet-50에 넣어 특징 지도를 얻고, 1×1 conv로 채널을 2048에서 256으로 줄입니다. H와 W는 원본의 32분의 1입니다.
(클릭) 특징 지도를 한 줄로 펴고 위치 정보를 더해 encoder 6층에 넣습니다. 모든 칸이 서로를 봅니다. 그림은 Figure 2처럼 위치 정보를 한 번만 그렸지만, 실제로는 attention 층마다 더합니다.
(클릭) decoder에는 답을 하나씩 맡을 자리 100개를 넣습니다. 이것을 object query라고 부릅니다. 100개를 동시에 계산합니다.
(클릭) 출력마다 같은 FFN을 써서 class와 박스를 냅니다. 물체보다 자리가 많으므로 나머지는 물체 없음으로 답합니다. NMS가 없으니 이 100개에 겹친 박스가 없어야 합니다. 그 일을 하는 두 부분을 차례로 보겠습니다.
질문 대비 (물체가 100개보다 많으면): 예측할 수 없다. 저자도 부록에 한계로 적었다(p.24 A.5).
출처: p.6-7 Sec 3.2, Figure 2, p.8 Technical details(ResNet-50), p.10 Sec 4.1-4.2(256차원, 6층, encoder의 역할), p.22 A.3. query 100개는 p.14 Figure 7''')

s = D.slide('Object Query'); d = s.draw('left'); y = 226
a = d.layer('입력'); d.toks(34, y, 4, s=30, g=10, vertical=True, fills=['D5DAE1'] * 4); d.t(34, y + 104, 'decoder\n입력', bold=True, align='c'); d.t(34, y + 142, '처음에는 0', 13, SUB, align='c'); d.t(34, y + 162, '100×256', 13, KEY, align='c'); d.arrow(60, y, 96, y)
d.toks(337, 446, 4, s=24, g=8, fills=QUERY); d.t(337, 474, 'object query (학습하는 값)', bold=True, align='c'); d.t(337, 496, '100×256', 13, KEY, align='c')
b = d.layer('self-attention'); d.box(100, 52, 218, 342, '', 'FFFFFF', 'D9824A', pt=1.5, r=12, name='self-attention 칸'); d.head(209, 76, 'self-attention', align='c')
heat = [['F0A03C', 'FCE7CC', 'FFFFFF', 'FCE7CC'], ['FCE7CC', 'F0A03C', 'FCE7CC', 'FFFFFF'], ['FFFFFF', 'FCE7CC', 'F0A03C', 'F7C98D'], ['FCE7CC', 'FFFFFF', 'F7C98D', 'F0A03C']]
d.cells(153, 142, 4, 4, 32, fills=heat, line='FFFFFF'); d.toks(217, 122, 4, s=20, g=12, fills=QUERY); d.toks(133, 206, 4, s=20, g=12, vertical=True, fills=QUERY)
d.t(209, 296, 'query끼리 비교', 13, align='c'); d.t(209, 317, 'attention map 100×100', 13, KEY, align='c'); d.t(209, 360, '다른 query가 맡은\n물체를 확인', bold=True, color='B4621F', align='c')
d.path([(268, 446), (209, 446), (209, 398)], head=True, color=SUB); d.t(200, 446, 'Q, K에 더함', 13, SUB, align='r')
c = d.layer('cross-attention'); d.arrow(322, y, 352, y); d.box(356, 52, 218, 342, '', 'FFFFFF', '4A9CC7', pt=1.5, r=12, name='cross-attention 칸'); d.head(465, 76, 'cross-attention', align='c')
giraffe(d, 389, 102, 152)
for px, py, r in ((.565, .1, 17), (.33, .86, 14), (.55, .86, 13), (.655, .86, 13)): d.box(389 + px * 152 - r, 102 + py * 174 - r, 2 * r, 2 * r, fill=None, line='E05A5A', pt=2.5, shape='oval', name='보는 곳')
d.t(465, 296, 'K와 V는 encoder의 출력', 13, align='c'); d.t(465, 317, 'attention map 100×HW', 13, KEY, align='c'); d.t(465, 360, '맡은 물체의 끝부분\n(머리, 다리)을 봄', bold=True, color='2B7BA8', align='c')
d.path([(406, 446), (465, 446), (465, 398)], head=True, color=SUB); d.t(474, 446, 'Q에 더함', 13, SUB)
e = d.layer('FFN'); d.arrow(578, y, 606, y); d.block(642, y, 66, 90, 'FFN', 'green', size=16, bold=True); d.arrow(678, y, 706, y); d.toks(728, y, 4, s=30, g=10, vertical=True, fills=QUERY); d.t(728, y + 104, '출력', bold=True, align='c'); d.t(728, y + 126, '100×256', 13, KEY, align='c')
d.path([(728, 138), (728, 22), (34, 22), (34, 138)], head=True, dash=True, color=SUB); d.box(320, 6, 142, 32, '6층 반복', 'FFFFFF', None, 16, bold=True)
s.caption('decoder 한 층의 계산 순서 (attention의 색과 동그라미는 예시)', 'left')
t = s.text([(0, 'object query'), (1, '답을 하나씩 맡는 자리'), (1, '학습한 값을 층마다 더함'), (0, 'self-attention'), (1, 'query끼리 정보를 주고받음'), (1, '<b>겹친 박스를 줄임</b>'), (0, 'cross-attention'), (1, '이미지에서 필요한 곳을 읽음')])
s.clicks([b, t.p(3, 5)], [c, t.p(6, 7)], e)
s.notes('''(70초) decoder의 입력은 처음에 모두 0입니다. 여기에 더하는 object query가 답을 하나씩 맡는 자리이고, 값은 학습으로 정해집니다. 층마다 다시 더합니다.
(클릭) 먼저 query끼리 self-attention을 합니다. 다른 query가 맡은 물체를 알 수 있어서 겹친 박스를 줄입니다. 첫 층은 입력이 0이라 아직 볼 것이 없고, 두 번째 층부터 효과가 있습니다.
(클릭) 다음으로 이미지 특징을 봅니다. 논문은 decoder가 머리나 다리 같은 끝부분을 주로 본다고 설명합니다. 사진의 동그라미는 그 설명을 기린에 옮겨 그린 것입니다.
(클릭) FFN을 지나면 한 층이 끝나고, 출력이 다음 층의 입력이 됩니다. 이것을 6번 반복합니다.
조심: 그림에서 Add와 Norm은 뺐다. 끝부분을 보는 이유는 논문도 추측으로 적었다(hypothesise, p.11).
출처: p.7 Transformer decoder, p.11 Sec 4.2, p.13 Figure 6, p.22 A.3 Figure 10''')

s = D.slide('Bipartite Matching'); d = s.draw('left')
a = d.layer('cost'); cost = [['-0.7', '0.9', '0', '0'], ['0.5', '0.6', '0', '0'], ['0.8', '-0.8', '0', '0'], ['-0.5', '0.7', '0', '0']]; X, Y, CW, CH = 178, 92, 96, 62
d.head(370, 14, '정답 (남는 자리는 ∅로 채움)', align='c'); d.head(60, 62, '예측', align='c')
for j, n in enumerate(('기린 A', '기린 B', '∅', '∅')): d.t(X + (j + .5) * CW, 62, n, 16, align='c')
for i, n in enumerate(('기린, 박스 1', '물체 없음', '기린, 박스 3', '기린, 박스 4')): d.box(0, Y + i * CH + 8, 24, CH - 16, fill=QUERY[i], line=None, shape='rect', name='query'); d.t(34, Y + (i + .5) * CH, n, 16)
d.cells(X, Y, 4, 4, CW, CH, cost, size=18)
b = d.layer('matching')
for i, j in ((0, 0), (1, 2), (2, 1), (3, 3)): d.box(X + j * CW + 3, Y + i * CH + 3, CW - 6, CH - 6, cost[i][j], TINT, KEY, 18, KEY, True, 2.5, name='짝')
d.t(590, Y + .5 * CH, '← 기린 A의 짝', 15, KEY, True); d.t(590, Y + 2.5 * CH, '← 기린 B의 짝', 15, KEY, True); d.t(590, Y + 3.5 * CH, '← 겹친 박스는 ∅의 짝', 15, BAD, True)
c = d.layer('식'); d.eq(392, 398, r'\hat{\sigma}=\underset{\sigma\in\mathfrak{S}_N}{\arg\min}\sum_{i}^{N}\mathcal{L}_{\text{match}}(y_i,\hat{y}_{\sigma(i)})', 24, 'c'); d.t(392, 470, '<i>y</i>: 정답,  <i>ŷ</i>: 예측,  <i>σ</i>: 짝짓는 순서,  <i>N</i> = 100', 14, SUB, align='c')
s.caption('matching cost의 합이 가장 작은 짝 (숫자는 예시)', 'left')
t = s.text([(0, 'matching cost'), (1, 'class가 맞을수록 작아짐'), (1, '박스가 가까울수록 작아짐'), (0, '<b>1:1 매칭</b>'), (1, '합이 가장 작은 짝을 고름'), (2, 'Hungarian algorithm 사용'), (1, '<r>겹친 박스는 ∅로 학습</r>'), (1, 'NMS가 하던 일을 학습이 대신함')])
s.clicks([b, t.p(3, 7)], c)
s.notes('''(80초) 겹친 박스를 막는 두 번째 부분입니다. 예측 100개와 정답을 모두 비교해서 cost를 계산합니다. class가 맞고 박스가 가까울수록 작습니다. 표의 숫자는 설명하려고 만든 예시입니다.
(클릭) 합이 가장 작아지도록 1:1로 짝짓습니다. 박스 1과 박스 4가 모두 기린 A를 가리키지만 박스 1만 짝이 됩니다. 박스 4는 물체 없음이 정답이 되어, 다음부터 겹친 박스를 내지 않도록 학습됩니다.
(클릭) 식으로 쓰면 이렇습니다. 가능한 순서 가운데 cost의 합이 가장 작은 것을 고릅니다.
출처: p.5 Sec 3.1, Eq. (1)''')

s = D.slide('Training Loss'); d = s.draw('left')
a = d.layer('loss'); d.eq(392, 60, r'\mathcal{L}_{\text{Hungarian}}(y,\hat{y})=\sum_{i=1}^{N}\left[\textcolor{#B4621F}{-\log\hat{p}_{\hat{\sigma}(i)}(c_i)}+\mathbb{1}_{\{c_i\neq\varnothing\}}\textcolor{#2A59C5}{\mathcal{L}_{\text{box}}(b_i,\hat{b}_{\hat{\sigma}(i)})}\right]', 20, 'c')
b = d.layer('class'); d.box(0, 136, 372, 366, '', 'FFFFFF', 'D9824A', pt=1.5, r=12, name='class 칸'); d.head(186, 164, 'class loss', color='B4621F', align='c')
for i, (n, v) in enumerate((('기린', .97), ('얼룩말', .02), ('∅', .01))): q = 220 + i * 46; d.t(100, q, n, 16, align='r', bold=i == 0); d.box(112, q - 13, 190 * v + 3, 26, fill='F0A03C' if i == 0 else 'D5DAE1', line=None, shape='rect', name='확률'); d.t(122 + 190 * v, q, f'{v:.2f}', 15, bold=i == 0)
d.t(186, 386, '정답 class의 확률을 1에 가깝게', 16, align='c'); d.t(186, 420, '100개 중 대부분이 ∅라서', align='c'); d.t(186, 442, '∅의 loss는 <B>1/10</B>로 줄임', align='c')
c = d.layer('box'); d.box(412, 136, 372, 366, '', 'FFFFFF', '3D5A80', pt=1.5, r=12, name='박스 칸'); d.head(598, 164, 'box loss', color=KEY, align='c')
giraffe(d, 436, 192, 150, [('2F9E44', 0, 0), (KEY, .12, .02)]); d.line(604, 222, 626, 222, '2F9E44', 3); d.t(634, 222, '정답 박스'); d.line(604, 250, 626, 250, KEY, 3); d.t(634, 250, '예측 박스')
d.t(604, 298, '<B>ℓ<s>1</s></B>: 좌표의 차이', 16); d.t(604, 330, '<B>GIoU</B>: 겹친 정도', 16); d.eq(598, 412, r'\lambda_{\text{iou}}\mathcal{L}_{\text{iou}}(b_i,\hat{b}_{\sigma(i)})+\lambda_{\text{L1}}\lVert b_i-\hat{b}_{\sigma(i)}\rVert_1', 16, 'c'); d.t(598, 462, '짝이 ∅이면 계산하지 않음', align='c')
s.caption('Hungarian loss의 두 부분 (확률은 예시)', 'left')
t = s.text([(0, '<c=B4621F>class loss</c>'), (1, '짝지은 정답의 class를 맞힘'), (0, '<b>box loss</b>'), (1, 'ℓ<s>1</s>은 큰 박스에서 더 커짐'), (1, 'GIoU는 크기와 상관없음'), (2, 'Generalized IoU'), (1, '그래서 두 값을 더해 씀')])
s.clicks([b, t.p(0, 1)], [c, t.p(2, 6)])
s.notes('''(60초) 짝이 정해지면 그 짝을 정답으로 보고 loss를 계산합니다. 식의 왼쪽은 class, 오른쪽은 박스입니다.
(클릭) class loss는 짝지은 정답 class의 확률을 높입니다. 앞 장의 박스 4처럼 겹친 박스는 정답이 물체 없음이라, 기린이라고 답하면 loss가 커집니다. 그래서 겹친 박스가 줄어듭니다. 대부분의 자리가 물체 없음이라, 그 항은 10분의 1로 줄여 균형을 맞춥니다.
(클릭) box loss는 두 가지를 더합니다. ℓ1만 쓰면 상대 오차가 비슷해도 큰 박스의 loss가 더 커지므로, 크기에 영향받지 않는 GIoU를 함께 씁니다.
조심: 겹친 박스의 loss가 커진다는 설명은 식 (2)를 풀어 말한 발표자의 정리다. 논문은 set 기반 loss 덕분에 NMS가 필요 없다고만 적었다(p.11).
출처: p.5-6 Sec 3.1, Eq. (2), Bounding box loss''')

# ---------------------------------------------------------------- Experiments
D.divider('Experiments', ['Faster R-CNN과 비교', 'encoder 층 수', 'decoder 층과 NMS', '학습에 없던 개수의 물체'])

s = D.slide('Comparison with Faster R-CNN')
c = s.bars(['전체 AP', '작은 물체 AP', '중간 물체 AP', '큰 물체 AP'], {'Faster R-CNN-FPN+': [42.0, 26.6, 45.4, 53.4], 'DETR': [42.0, 20.5, 45.8, 61.1]}); m = c.mark(3); n = c.mark(1, BAD)
s.caption('COCO validation AP (둘 다 ResNet-50)', 'left')
t = s.text([(0, '비슷한 크기와 속도'), (1, '파라미터 42M과 41M'), (1, '속도 26 FPS와 28 FPS'), (0, '<b>큰 물체 +7.7</b>'), (1, '전체를 보는 attention (추측)'), (0, '<r>작은 물체 -6.1</r>'), (1, '특징 지도를 2배로 하면 22.5')])
s.clicks([m, t.p(3, 4)], [n, t.p(5, 6)])
s.notes('''(60초) 파라미터 수가 비슷한 두 모델을 비교했습니다. 전체 AP는 42.0으로 같습니다. 이름 뒤의 +는 GIoU, random crop, 긴 학습을 더해 강하게 만든 baseline이라는 뜻입니다. 학습 기간은 다릅니다. DETR이 500 epoch, Faster R-CNN+가 109 epoch입니다.
(클릭) 큰 물체에서는 53.4에서 61.1로 높습니다. 논문은 이미지 전체를 보는 attention 덕분일 것으로 봅니다.
(클릭) 작은 물체에서는 26.6에서 20.5로 낮습니다. 특징 지도의 해상도를 두 배로 올린 DETR-DC5는 22.5로 조금 낫습니다. 1/32로 줄인 특징 지도만 쓰는 것이 원인으로 보이지만, 논문이 직접 밝힌 이유는 아닙니다.
조심: Faster R-CNN보다 좋다고 말하지 않는다. 전체 AP는 같고 학습 기간이 다르다. 본문은 차이를 +7.8과 -5.5로 적었지만, 이 장은 Table 1의 값으로 계산했다.
질문 대비 (backbone을 키우면): 둘 다 ResNet-101이면 44.0과 43.5다. Appendix의 Detailed Comparison with Faster R-CNN을 연다.
출처: p.9 Table 1, p.2, p.8 Technical details, p.10 Sec 4.1''')

s = D.slide('Encoder Layers')
c = s.lines(['0층', '3층', '6층 (기본)', '12층'], {'큰 물체 AP': [54.2, 58.6, 60.2, 61.9], '전체 AP': [36.7, 40.1, 40.6, 41.6]}, lo=30, hi=65); m = c.mark(0, BAD)
s.caption('encoder 층 수에 따른 AP (300 epoch 학습)', 'left')
t = s.text([(0, 'encoder가 없을 때'), (1, '전체 AP 40.6 → 36.7'), (1, '큰 물체 AP 60.2 → 54.2'), (0, '<b>encoder의 역할 (추측)</b>'), (1, '전체를 보고 물체를 구분'), (1, '층을 늘릴수록 조금씩 높아짐')])
s.clicks([m, t.p(0, 2)], t.p(3, 5))
s.notes('''(40초) encoder 층 수만 바꾼 실험입니다. 기본은 6층입니다. 앞 장의 42.0은 500 epoch, 이 실험은 300 epoch을 학습해서 기본 모델의 AP가 40.6입니다.
(클릭) encoder를 모두 빼면 전체 AP가 3.9 떨어지고, 큰 물체에서는 6.0 떨어집니다.
(클릭) 논문은 encoder가 이미지 전체를 보면서 물체를 서로 구분해 두는 것으로 추측합니다.
출처: p.10 Table 2, Sec 4.2''')

s = D.slide('Decoder Layers and NMS')
f = s.figure('img/fig4.png', alt='decoder 층마다 잰 AP. AP는 NMS를 쓴 점선과 쓰지 않은 실선이 뒤쪽 층에서 거의 만나고, AP50은 점선이 계속 조금 높다'); m = f.mark(78, 60, 96, 132, BAD); n = f.mark(188, 50, 208, 64)
s.caption('decoder 층별 AP와 AP50 (Figure 4)', 'left')
t = s.text([(0, '점선 = NMS를 쓴 결과'), (0, '<r>1층</r>'), (1, 'NMS를 쓰면 AP가 오름'), (1, 'query끼리 비교하기 전이라 겹친 박스가 남음'), (0, '<b>6층</b>'), (1, 'NMS를 쓰면 AP가 조금 떨어짐'), (1, '1층보다 AP 8.2 상승')])
s.clicks([m, t.p(1, 3)], [n, t.p(4, 6)])
s.notes('''(50초) 정말 겹친 박스를 내지 않는지 확인한 실험입니다. decoder 층마다 출력을 꺼내 AP를 쟀습니다. 파란 선이 AP, 주황 선이 AP50입니다. 실선은 NMS 없이, 점선은 NMS를 쓴 결과입니다.
(클릭) 첫 층에서는 NMS를 쓰면 AP가 오릅니다. 한 층만으로는 query끼리 정보를 주고받지 못해 겹친 박스가 남기 때문입니다.
(클릭) 뒤로 가면 차이가 줄고, 마지막 층에서는 NMS가 맞는 답까지 지워 AP가 조금 떨어집니다. AP50은 마지막 층에서도 NMS를 쓴 쪽이 조금 높습니다.
출처: p.11 Sec 4.2, p.12 Figure 4''')

s = D.slide('Generalization to Unseen Numbers of Instances')
f = s.figure('img/fig5.jpg', alt='기린 24마리와 DETR이 예측한 박스'); s.caption('기린 24마리를 붙여 만든 이미지와 DETR의 예측 (Figure 5)', 'left')
t = s.text([(0, '실험'), (1, '학습 이미지에는 13마리까지'), (1, '24마리를 붙인 이미지로 시험'), (0, '<b>24마리를 모두 찾음</b>'), (1, '한 class만 맡는 query는 없음')])
s.clicks(t.p(3, 4))
s.notes('''(30초) 학습 데이터에는 기린이 13마리보다 많이 나오는 이미지가 없습니다. 그래서 24마리를 붙인 이미지를 만들어 시험했습니다.
(클릭) 24마리를 모두 찾았습니다. 한 class에 강하게 치우친 query는 없다는 것을 보여 줍니다.
출처: p.12 Figure 5, p.14 Sec 4.3''')

# ---------------------------------------------------------------- Conclusion
D.divider('Conclusion', ['Summary', 'Limitations', '더 확인할 점'])

s = D.slide('Conclusion')
t = s.text([(0, 'Summary'), (1, 'NMS 없이도 <b>Faster R-CNN과 전체 AP가 같음</b> <g>(COCO, 둘 다 42.0)</g>'), (1, '<b>큰 물체의 AP가 7.7 높음</b> <g>(COCO, 53.4 → 61.1)</g>'),
            (0, 'Limitations'), (1, '<r>작은 물체의 AP가 6.1 낮음</r> <g>(COCO, 26.6 → 20.5)</g>'), (1, '<r>학습 기간이 매우 김</r> <g>(500 epoch)</g>'), (1, '<r>물체를 100개까지만 예측</r> <g>(object query가 100개)</g>'),
            (0, '더 확인할 점'), (1, '학습 기간을 똑같이 맞춰도 전체 AP가 같은지'), (1, '특징 지도를 더 키우면 작은 물체의 AP도 따라잡는지')], 'full', gap=26)
s.clicks(t.p(3, 6), t.p(7, 9))
s.notes('''(40초) 정리하면, DETR은 박스의 집합을 바로 예측해서 NMS 없이도 Faster R-CNN-FPN+와 전체 AP가 같았습니다. 큰 물체에서는 더 높았습니다.
(클릭) 저자가 밝힌 한계는 세 가지입니다. 작은 물체의 AP가 낮고, 학습을 매우 오래 해야 하고, object query보다 많은 물체는 예측할 수 없습니다.
(클릭) 더 확인할 점은 발표자의 의견입니다. Faster R-CNN-FPN+는 109 epoch, DETR은 500 epoch을 학습해서, 학습 기간이 같을 때의 비교는 이 논문에 없습니다. 특징 지도를 두 배로 키운 DETR-DC5도 작은 물체에서는 22.5로 아직 낮았습니다.
출처: p.9 Table 1, 한계는 p.2 Introduction, p.17 Sec 5, p.24 A.5, 학습 기간은 p.9 Technical details와 p.10 Sec 4.1''')

D.end()

s = D.appendix('Detailed Comparison with Faster R-CNN')
s.table([['모델', 'GFLOPS / FPS', '파라미터', 'AP', '작은 물체', '중간 물체', '큰 물체'], ['Faster R-CNN-FPN+', '180 / 26', '42M', '42.0', '26.6', '45.4', '53.4'], ['Faster R-CNN-R101-FPN+', '246 / 20', '60M', '44.0', '27.2', '48.1', '56.0'], ['DETR', '86 / 28', '41M', '42.0', '20.5', '45.8', '61.1'], ['DETR-DC5', '187 / 12', '41M', '43.3', '22.5', '47.3', '61.1'], ['DETR-R101', '152 / 20', '60M', '43.5', '21.9', '48.0', '61.8'], ['DETR-DC5-R101', '253 / 10', '60M', '44.9', '23.7', '49.5', '62.3']], 'full', [2.6, 1.5, 1.1, 1, 1.1, 1.1, 1.1], hi=(3,))
s.notes('''질문이 나오면 씁니다. 굵은 줄이 본문에서 Faster R-CNN-FPN+와 비교한 DETR입니다. DC5는 특징 지도의 해상도를 두 배로 올린 모델이고, R101은 backbone이 ResNet-101입니다.
출처: p.9 Table 1, p.8 Technical details''')
D.save()
