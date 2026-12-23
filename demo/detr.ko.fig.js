// DETR 구조 + 식 대응 시트 (paper2arch, 한국어).
// 원작: Carion et al., "End-to-End Object Detection with Transformers", https://arxiv.org/abs/2005.12872 (v3).
//       CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). 논문의 Figure 2를 바탕으로 다시 그리고
//       Fig. 10(transformer 내부) · Fig. 8(mask head) · Sec 3.1 / A.1 / A.2의 식을 끼워 넣었다.
// 사진: Fig. 5(p.12)의 일부. 논문은 바탕 사진의 출처로 piqsels.com 주소만 적었다 (각주 3, p.14, NOTICE 참고).
// 근거 쪽수는 arXiv v3 기준: p.5–7 Sec 3, p.8–10 Sec 4, p.15 Sec 4.4, p.20–23 A.1–A.4, p.26 Listing 1.
// 색: 패널은 역할별 색 표. 주황 글자·확대 칸 = 그림 원본(Fig. 2)에 없던 내용.
PaperFig.render({
  title: 'DETR Architecture',
  subtitle: 'End-to-End Object Detection with Transformers (arXiv 2005.12872v3) · Figure 2 바탕 · 텐서 shape는 배치 제외 · 이미지·특징 지도 = 채널×H×W (논문 표기 순서), 토큰 = 개수×채널 · 숫자 = 논문 값 (d=256, N=100, M=8 head, C=2048, encoder 6층 · decoder 6층), 옆의 작은 회색 = 논문 기호 · 파랑 굵게 = 논문에 적힌 값, 회색 기울임 = 계산·추정 · 쪽수는 arXiv v3 · 주황 글자·확대 칸 = 그림 원본(Fig. 2)에 없던 내용 · 수식은 PDF를 보고 옮긴 LaTeX',
  W: 1100, H: 1500,
  draw(F) {
    const { mk, G, addText, TONE } = F;
    const OC = '#c06a2e', GR = '#777';
    const QC = ['#e05a5a', '#5aa05a', '#f2d65a', '#5b8fd6'];   // Fig. 2의 object query 색 (빨강·초록·노랑·파랑)

    // 지역 helper: 세로 사다리꼴 CNN (위 = 입력 쪽 넓음). Fig. 2의 사다리꼴을 세로 흐름에 맞춰 세움.
    const vtrap = ({ x, y, wt, wb, h, label, sub }) => {
      const c = TONE.blue;
      mk('polygon', { points: `${x - wt / 2},${y} ${x + wt / 2},${y} ${x + wb / 2},${y + h} ${x - wb / 2},${y + h}`, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, G.box);
      addText(G.box, x, y + h / 2 - 5, label, { size: 12 });
      if (sub) addText(G.box, x, y + h / 2 + 9, sub, { size: 9.5, color: GR });
      return { top: [x, y], bottom: [x, y + h] };
    };
    // 지역 helper: positional encoding 그림 (Fig. 2의 겹친 흑백 그라데이션 칸)
    const defs = F.svg.querySelector('defs');
    const gr = mk('linearGradient', { id: 'posg', x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    mk('stop', { offset: 0, 'stop-color': '#f4f4f4' }, gr); mk('stop', { offset: 1, 'stop-color': '#3a3a3a' }, gr);
    const posStack = ({ x, y, s = 40, n = 3, d = 5 }) => {
      for (let k = n - 1; k >= 0; k--) mk('rect', { x: x + k * d, y: y + k * d, width: s, height: s, fill: 'url(#posg)', stroke: '#555', 'stroke-width': 0.8 }, G.box);
      return { r: x + (n - 1) * d + s, cy: y + ((n - 1) * d + s) / 2, b: y + (n - 1) * d + s };
    };

    // ───────── backbone ─────────
    F.panel({ x: 10, y: 40, w: 250, h: 430, title: 'backbone', tone: 'blue' });
    F.thumb({ x: 98, y: 50, w: 44, h: 60, href: 'img/detr-fig5-input.jpg' });
    F.text({ x: 90, y: 74, text: '입력 이미지', size: 10.5, anchor: 'end' });
    F.text({ x: 90, y: 88, text: 'Fig. 5 일부', size: 9.5, color: GR, anchor: 'end' });
    F.chip({ x: 200, y: 83, tex: 'x_{\\rm img}' });
    const cnn = vtrap({ x: 120, y: 136, wt: 110, wb: 56, h: 50, label: 'CNN', sub: 'ResNet-50' });
    F.arrow([[120, 110], cnn.top]); F.shape({ x: 126, y: 123, text: '3×H₀×W₀' });
    F.pill({ x: 180, y: 161, text: 'lr 10⁻⁵', tone: 'tunable' });
    const conv = F.box({ x: 120, y: 228, w: 100, h: 26, label: '1×1 conv', sub: '2048 → 256', tone: 'blue', size: 11 });
    F.arrow([cnn.bottom, conv.top]); F.shape({ x: 126, y: 200, text: '2048×H×W', note: 'C×H×W' });
    F.chip({ x: 234, y: 200, tex: 'f' });
    const flat = F.box({ x: 120, y: 280, w: 80, h: 22, label: 'flatten', tone: 'white', size: 10.5 });
    F.arrow([conv.bottom, flat.top]); F.shape({ x: 126, y: 254, text: '256×H×W', note: 'd×H×W' });
    F.chip({ x: 232, y: 254, tex: 'z_0' });
    F.text({ x: 120, y: 303, text: 'H×W 격자 → HW개 토큰', size: 9.5, color: GR });
    F.text({ x: 120, y: 318, text: 'H = H₀/32, W = W₀/32 (p.6)', size: 9.5, color: GR });
    F.text({ x: 120, y: 333, text: '예: 800×1200 → 25×38 = 950칸', size: 9.5, color: GR, italic: true });
    const ps = posStack({ x: 72, y: 350 });
    F.text({ x: 100, y: 412, text: 'positional encoding', size: 10.5 });
    F.text({ x: 100, y: 426, text: '고정 sine · d=256 (p.23)', size: 9.5, color: GR });
    F.chip({ x: 168, y: 362, tex: 'P' });
    F.shape({ x: 140, y: 384, text: 'HW×256' });
    F.arrow([[ps.r + 2, 372], [252, 372], [252, 144], [303, 144]], { color: OC });
    F.text({ x: 135, y: 450, text: '위치 인코딩은 입력에 한 번이 아니라\n매 attention 층의 Q·K에 더한다 (Fig. 10)', size: 9.5, color: OC });

    // ───────── encoder ─────────
    F.panel({ x: 270, y: 40, w: 230, h: 430, title: 'encoder', tone: 'orange' });
    const eIn = F.tokens({ x: 385, y: 66, n: 8, color: '#5b8fd6', anchor: 'center' });
    F.arrow([flat.right, [262, 280], [262, 66], [eIn.l - 2, 66]]); F.shape({ x: 210, y: 271, text: 'HW×256', anchor: 'middle' });
    F.text({ x: 385, y: 82, text: 'set of image features', size: 9.5, color: GR });
    const enc = F.transformer({
      cx: 385, y: 92, kind: 'encoder', rep: '×6', badge: '3,4',
      self: { sub: 'attention map HW×HW · 8 head' }, ffn: { label: 'FFN (1×1 conv 2층 · ReLU)' },
    });
    F.text({ x: 333, y: 144, text: '+P', size: 9.5, weight: 700, color: OC, anchor: 'end' });
    F.text({ x: 381, y: 144, text: '+P', size: 9.5, weight: 700, color: OC, anchor: 'end' });
    F.mark({ x: 290, y: 200, text: '가' });
    const mem = F.tokens({ x: 385, y: 306, n: 8, color: '#f2d65a', anchor: 'center' });
    F.arrow([enc.bottom, mem.top]); F.shape({ x: mem.r + 4, y: 292, text: 'HW×256' });
    F.text({ x: 385, y: 323, text: 'encoder memory', size: 10.5 });
    F.note({
      x: 280, y: 342, w: 210, tone: 'purple',
      html: '<span class="ttl">계산량 (그림 원본엔 없음, p.22)</span><br>encoder self-attn 한 층 $\\mathcal O(d^2HW+d(HW)^2)$<br>decoder cross-attn $\\mathcal O(d^2(N+HW)+dNHW)$ → $N\\ll HW$라 훨씬 작다',
    });

    // ───────── decoder ─────────
    F.panel({ x: 510, y: 40, w: 270, h: 430, title: 'decoder', tone: 'blue' });
    F.tokens({ x: 660, y: 66, n: 4, color: '#ffffff', anchor: 'center' });
    F.text({ x: 690, y: 66, text: '0으로 시작 (p.22)', size: 9.5, color: GR, anchor: 'start' });
    QC.forEach((c, i) => F.tokens({ x: 530 + i * 12, y: 62, n: 1, color: c }));
    F.text({ x: 554, y: 80, text: 'object queries', size: 10.5 });
    F.shape({ x: 548, y: 93, text: '100×256', anchor: 'middle' });
    F.arrow([[540, 100], [540, 144], [588, 144]], { color: OC });
    const dec = F.transformer({
      cx: 660, y: 92, kind: 'decoder', rep: '×6', badge: '3,4',
      self: { sub: 'attention map 100×100 · 8 head' },
      cross: { sub: 'attention map 100×HW', q: 'Q 100×256 +q', kv: 'K+P, V' }, ffn: { label: 'FFN (1×1 conv 2층 · ReLU)' },
    });
    F.text({ x: 608, y: 144, text: '+q', size: 9.5, weight: 700, color: OC, anchor: 'end' });
    F.text({ x: 656, y: 144, text: '+q', size: 9.5, weight: 700, color: OC, anchor: 'end' });
    F.arrow([mem.right, [525, 306], [525, dec.kvIn[1]], dec.kvIn]);
    const dOut = QC.map((c, i) => F.tokens({ x: 636 + i * 12, y: 392, n: 1, color: c }));
    F.arrow([dec.bottom, [660, 386]]);
    F.mark({ x: 612, y: 392, text: '다' });
    F.text({ x: 645, y: 418, text: '첫 decoder 층의 self-attn은 생략 가능 (p.22)', size: 9.5, color: GR });
    F.text({ x: 645, y: 438, text: '6층 출력 모두 → 공유 LayerNorm · FFN', size: 9.5, color: '#c0392b', weight: 700 });
    F.text({ x: 645, y: 452, text: '학습 때 층마다 loss (aux, p.7–8)', size: 9.5, color: '#c0392b' });

    // ───────── prediction heads ─────────
    F.panel({ x: 790, y: 40, w: 300, h: 430, title: 'prediction heads', tone: 'green' });
    F.thumb({ x: 888, y: 50, w: 188, h: 61, href: 'img/detr-fig5-row.jpg' });
    F.text({ x: 840, y: 72, text: '출력:\n박스 + class', size: 10.5 });
    F.text({ x: 840, y: 98, text: 'Fig. 5 일부', size: 9.5, color: GR });
    const ln = F.box({ x: 845, y: 392, w: 90, h: 32, label: 'LayerNorm', sub: '공유', tone: 'white', size: 10.5 });
    F.arrow([[dOut[3].r, 392], ln.left]); F.shape({ x: 742, y: 381, text: '100×256', anchor: 'middle' });
    F.group({ x: 862, y: 132, w: 220, h: 205 });
    F.text({ x: 972, y: 123, text: '공유 FFN — slot 100개 병렬', size: 10.5, weight: 600 });
    const rows = [[150, 'class, box', 'yellow', 0], [205, 'no object', 'gray', 1], [260, 'class, box', 'yellow', 2], [315, 'no object', 'gray', 3]];
    F.line([ln.top, [845, 150]]);
    F.shape({ x: 840, y: 228, text: '256', anchor: 'end', note: 'd' });
    rows.forEach(([y, lab, tone, i]) => {
      F.arrow([[845, y], [872, y]]);
      const f = F.box({ x: 900, y, w: 56, h: 24, label: 'FFN', tone: 'green', size: 10.5 });
      const o = F.box({ x: 985, y, w: 90, h: 28, label: lab, tone, size: 10.5 });
      mk('rect', { x: o.l - 3, y: o.t - 3, width: o.w + 6, height: o.h + 6, rx: 9, fill: 'none', stroke: QC[i], 'stroke-width': 1.6 }, G.box);
      F.arrow([f.right, [o.l - 4, y]]);
    });
    F.chip({ x: 1058, y: 150, tex: '\\hat p,\\hat b' });
    F.text({ x: 1058, y: 222, text: '∅', size: 12, weight: 700, color: GR });
    F.mark({ x: 1066, y: 290, text: '나' });
    F.text({ x: 905, y: 360, text: 'class: Linear d → 91+1 (softmax, ∅ 포함)', size: 9.5, anchor: 'start' });
    F.shape({ x: 905, y: 376, text: '100×92', kind: 'est', note: 'N×(91+1) · Listing 1' });
    F.text({ x: 905, y: 398, text: 'box: 3층 MLP (ReLU, hidden d) → sigmoid', size: 9.5, anchor: 'start' });
    F.shape({ x: 905, y: 414, text: '100×4', note: '(cx, cy, h, w) ∈ [0,1]' });
    F.text({ x: 800, y: 440, text: 'N은 이미지 속 물체 수보다 훨씬 크게 잡고, 남는 slot은 ∅ (p.7)', size: 9.5, color: GR, anchor: 'start' });
    F.text({ x: 800, y: 455, text: '추론: NMS 없음. ∅ slot은 AP 잴 때 2등 class로 바꿔 씀 (p.8–9)', size: 9.5, color: '#0e7c86', weight: 700, anchor: 'start' });

    // ───────── 가 Multi-head attention 한 층 ─────────
    F.frame({ x: 10, y: 495, w: 530, h: 392, title: 'Multi-head attention 한 층 (Fig. 10의 attention + Add & Norm 속)', mark: '가', src: 'p.20 A.1', tone: 'zoom' });
    F.badge({ x: 512, y: 545, n: 3 });
    const xq = F.box({ x: 60, y: 575, w: 56, h: 24, label: 'X_q', tone: 'white' });
    const xkv = F.box({ x: 60, y: 650, w: 56, h: 24, label: 'X_{kv}', tone: 'white' });
    F.shape({ x: 60, y: 597, text: 'N_q×256', anchor: 'middle' });
    F.shape({ x: 60, y: 672, text: 'N_{kv}×256', anchor: 'middle' });
    const pq = F.plus({ x: 125, y: 575, r: 9 }), pk = F.plus({ x: 125, y: 635, r: 9 });
    F.chip({ x: 125, y: 547, tex: 'P_{\\rm q}' }); F.arrow([[125, 557], pq.top], { color: OC });
    F.chip({ x: 152, y: 610, tex: 'P_{\\rm kv}' }); F.arrow([[140, 616], [125, 616], pk.top], { color: OC });
    F.arrow([xq.right, pq.left]);
    F.arrow([xkv.right, [100, 650], [100, 635], pk.left]);
    const t1 = F.box({ x: 195, y: 575, w: 56, h: 22, label: "T'_1", tone: 'purple', size: 11 });
    const t2 = F.box({ x: 195, y: 635, w: 56, h: 22, label: "T'_2", tone: 'purple', size: 11 });
    const t3 = F.box({ x: 195, y: 690, w: 56, h: 22, label: "T'_3", tone: 'purple', size: 11 });
    F.arrow([pq.right, t1.left]); F.arrow([pk.right, t2.left]);
    F.arrow([[100, 650], [100, 690], t3.left]);
    F.badge({ x: 195, y: 550, n: 7 });
    const al = F.box({ x: 330, y: 610, w: 130, h: 38, label: "softmax(QKᵀ/√d′)", sub: 'α: N_q×N_{kv}', tone: 'purple', size: 11 });
    F.arrow([t1.right, [300, 575], [300, al.t]]); F.shape({ x: 230, y: 565, text: 'Q N_q×32', kind: 'est' });
    F.arrow([t2.right, [300, 635], [300, al.b]]); F.shape({ x: 230, y: 645, text: 'K N_{kv}×32', kind: 'est' });
    F.badge({ x: 372, y: 578, n: 8 });
    const av = F.box({ x: 450, y: 655, w: 104, h: 38, label: 'Σ α·V', sub: 'head 하나 N_q×32', tone: 'purple', size: 11, kind: 'est' });
    F.arrow([al.right, [450, 610], [450, av.t]]);
    F.arrow([t3.right, [450, 690], [450, av.b]]); F.shape({ x: 230, y: 700, text: 'V N_{kv}×32', kind: 'est' });
    const cat = F.box({ x: 110, y: 760, w: 130, h: 34, label: 'concat M=8 head', sub: '[ ; ] 채널 축 → N_q×256', tone: 'white', size: 10.5 });
    F.arrow([av.right, [522, 655], [522, 725], [110, 725], cat.top]);
    F.text({ x: 300, y: 716, text: 'M=8 head가 각자 T′를 갖고 병렬로 계산', size: 9.5, color: GR });
    const lp = F.box({ x: 235, y: 760, w: 70, h: 34, label: 'L', sub: 'd×d 투영', tone: 'blue', size: 11 });
    const dr = F.box({ x: 325, y: 760, w: 70, h: 34, label: 'dropout', sub: '0.1', tone: 'white', size: 10.5 });
    const pr = F.plus({ x: 395, y: 760, r: 9 });
    const lnm = F.box({ x: 470, y: 760, w: 90, h: 34, label: 'layernorm', tone: 'white', size: 10.5 });
    F.arrow([cat.right, lp.left]); F.arrow([lp.right, dr.left]); F.arrow([dr.right, pr.left]); F.arrow([pr.right, lnm.left]);
    F.arrow([xq.left, [20, 575], [20, 812], [395, 812], pr.bottom]);
    F.text({ x: 200, y: 803, text: 'residual (X_q 그대로)', size: 9.5, color: GR });
    F.badge({ x: 110, y: 792, n: 5 }); F.badge({ x: 470, y: 733, n: 6 });
    F.arrow([lnm.bottom, [470, 806]]);
    F.chip({ x: 470, y: 820, tex: '\\tilde X_{\\rm q}' }); F.shape({ x: 490, y: 820, text: 'N_q×256' });
    F.note({
      x: 22, y: 836, w: 508,
      html: F.bdg(4) + ' self-attention = $X_{\\rm q}=X_{\\rm kv}$. P = 위치 인코딩: encoder self는 sine P (Q·K), decoder self는 object query (Q·K), cross는 Q ← query, K ← sine P (Fig. 10). M=8, $d\'=d/M=32$ (p.10, p.20)',
    });

    // ───────── 나 학습 때만: bipartite matching + Hungarian loss ─────────
    F.frame({ x: 550, y: 495, w: 540, h: 392, title: '학습 때만: bipartite matching + Hungarian loss', mark: '나', src: 'p.5–6 Sec 3.1 · A.2', tone: 'zoom' });
    F.text({ x: 600, y: 553, text: '예측 ŷ (N=100)', size: 10.5 });
    F.cells({ x: 600, y: 580, w: 50, h: 24, labels: ['ŷ_1', 'ŷ_2', 'ŷ_3', 'ŷ_4'], dir: 'col' });
    F.text({ x: 600, y: 680, text: '⋮\nŷ_{100}', size: 10.5 });
    F.text({ x: 1040, y: 553, text: '정답 y', size: 10.5 });
    F.cells({ x: 1040, y: 580, w: 50, h: 24, labels: ['y_1', 'y_2', '∅', '∅'], dir: 'col', tone: 'gray' });
    F.text({ x: 1040, y: 680, text: '⋮\n∅로 N개까지', size: 9.5, color: GR });
    F.chip({ x: 925, y: 580, tex: 'y_i=(c_i,b_i)' });
    F.text({ x: 925, y: 602, text: 'b_i ∈ [0,1]⁴ (cx, cy, h, w)', size: 9.5, color: GR });
    F.text({ x: 925, y: 618, text: 'c_i = class (∅ 가능)', size: 9.5, color: GR });
    F.text({ x: 762, y: 552, text: '가상 숫자: 매칭 비용 L_{match}', size: 9.5, weight: 700, color: OC });
    ['ŷ_3', 'ŷ_1', 'ŷ_2'].forEach((s, j) => F.text({ x: 714 + j * 48, y: 576, text: s, size: 10 }));
    ['y_1', 'y_2', '∅'].forEach((s, i) => F.text({ x: 684, y: 601 + i * 26, text: s, size: 10, anchor: 'end' }));
    F.numTable({ x: 690, y: 588, cw: 48, ch: 26, rows: [['0.2', '1.4', '1.1'], ['1.3', '0.3', '0.9'], ['0', '0', '0']], hitSize: 11.5 });
    F.badge({ x: 700, y: 685, n: 1 });
    F.text({ x: 718, y: 685, text: 'Hungarian algorithm → 합이 최소인 σ̂ (파랑 대각)', size: 9.5, anchor: 'start' });
    F.text({ x: 762, y: 703, text: '∅ 행은 예측과 무관한 상수 → 0으로 둠 (p.6)', size: 9.5, color: GR });
    F.line([[762, 712], [762, 730], [680, 730]]); F.arrow([[680, 730], [680, 741]]);
    F.line([[762, 730], [900, 730]]); F.arrow([[900, 730], [900, 741]]);
    const lc = F.box({ x: 680, y: 760, w: 170, h: 38, label: '−log p̂_{σ̂(i)}(c_i)', sub: 'class · c_i = ∅이면 가중치 1/10', tone: 'yellow', size: 10.5 });
    const lb = F.box({ x: 900, y: 760, w: 200, h: 38, label: 'L_{box}  (c_i ≠ ∅인 쌍만)', sub: 'λ_{iou}·GIoU + λ_{L1}·L1', tone: 'yellow', size: 10.5 });
    F.badge({ x: 1024, y: 760, n: '9,10' });
    F.text({ x: 1000, y: 790, text: 'λ_{L1} = 5, λ_{iou} = 2 (p.23)', size: 9.5, color: GR });
    F.arrow([lc.bottom, [680, 815], [742, 815]]); F.arrow([lb.bottom, [900, 815], [842, 815]]);
    F.chip({ x: 792, y: 815, tex: '\\mathcal L_{\\rm Hungarian}' });
    F.badge({ x: 870, y: 795, n: 2 });
    F.text({ x: 820, y: 845, text: 'decoder 6층 출력마다 같은 FFN으로 예측 → 층마다 matching + loss (aux loss, p.7–8)', size: 9.5, color: '#c0392b' });
    F.text({ x: 820, y: 861, text: 'loss는 batch 전체 물체 수로 정규화 (GPU 여럿이면 모든 sub-batch 합, p.21)', size: 9.5, color: GR });

    // ───────── 다 panoptic 확장: mask head ─────────
    F.frame({ x: 10, y: 895, w: 620, h: 230, title: 'panoptic 확장: mask head (Fig. 8, Fig. 2엔 없음)', mark: '다', src: 'p.15 Sec 4.4', tone: 'zoom' });
    const be = F.box({ x: 80, y: 955, w: 120, h: 30, label: 'box embeddings', sub: 'decoder 출력 N×256', tone: 'white', size: 10.5 });
    const ei = F.box({ x: 220, y: 955, w: 140, h: 30, label: 'encoded image', sub: 'encoder 출력 256×H×W', tone: 'white', size: 10.5 });
    const mha = F.box({ x: 150, y: 1010, w: 150, h: 30, label: 'Multi-head attention', sub: 'M head', tone: 'purple', size: 11 });
    F.text({ x: 150, y: 1037, text: 'Fig. 8의 H, W는 입력 크기 → 여기서는 H₀, W₀', size: 9, color: GR });
    F.arrow([be.bottom, [80, mha.t]]); F.arrow([ei.bottom, [220, mha.t]]);
    const fpn = F.box({ x: 400, y: 1010, w: 150, h: 36, label: 'FPN-style CNN', sub: 'Conv 3×3 · GN · ReLU · 2× up', tone: 'blue', size: 11 });
    F.arrow([mha.right, fpn.left]); F.shape({ x: 282, y: 997, text: 'N×M×H×W', anchor: 'middle', size: 9.5 });
    const rs = F.box({ x: 400, y: 955, w: 150, h: 30, label: 'Res5 · Res4 · Res3 · Res2', sub: 'backbone 중간 특징', tone: 'blue', size: 10.5 });
    F.arrow([rs.bottom, fpn.top]);
    const mlg = F.box({ x: 545, y: 1010, w: 90, h: 30, label: 'mask logits', tone: 'yellow', size: 10.5 });
    F.arrow([fpn.right, mlg.left]); F.shape({ x: 545, y: 986, text: 'N×H₀/4×W₀/4', anchor: 'middle' });
    const gm = F.box({ x: 400, y: 1075, w: 90, h: 26, label: 'mask 정답 m', tone: 'gray', size: 10.5 });
    F.arrow([mlg.bottom, [545, 1075], gm.right], { head: 'both' });
    F.chip({ x: 520, y: 1095, tex: '\\mathcal L_{\\rm DICE}' }); F.badge({ x: 572, y: 1095, n: 11 });
    F.text({ x: 470, y: 1112, text: '+ Focal loss · 물체마다 따로', size: 9.5, color: GR });
    F.note({ x: 22, y: 1058, w: 300, html: '<b>추론</b>: 물체 mask들을 pixel-wise argmax로 합쳐 panoptic 결과.<br><b>학습</b>: box용 DETR을 먼저 학습 → 고정 → mask head만 25 epoch (p.15)' });

    // ───────── 학습 때 vs 추론 때 ─────────
    F.frame({ x: 640, y: 895, w: 450, h: 230, title: '학습 때 vs 추론 때', src: 'p.7–9' });
    const TD = 'padding:2px 5px;border-bottom:1px solid #dfe2ea;vertical-align:top;';
    const row = (a, b, c) => `<tr><td style="${TD}font-weight:700;white-space:nowrap">${a}</td><td style="${TD}">${b}</td><td style="${TD}">${c}</td></tr>`;
    F.html({
      x: 650, y: 926, w: 430, anchor: 'tl', cls: 'cmp',
      html: '<table style="border-collapse:collapse;width:100%;font-size:10px;line-height:1.35;color:#333">' +
        `<tr><th style="${TD}text-align:left">단계</th><th style="${TD}text-align:left;color:#c0392b">학습 때</th><th style="${TD}text-align:left;color:#0e7c86">추론 때</th></tr>` +
        row('decoder 출력', '6층 모두 → 공유 LN · FFN (aux)', '마지막 층 출력 [해석]') +
        row('짝짓기', 'Hungarian matching ' + F.bdg(1), '없음') +
        row('loss', F.bdg(2) + ' = class + box ' + F.bdg('9,10') + ', ∅ class 가중 1/10', '없음') +
        row('∅ slot', '"no object"를 맞히도록 학습', '버림. AP 잴 때는 두 번째 점수 class로 바꿔 씀 (+2 AP, p.9)') +
        row('후처리', '—', 'NMS 없음, anchor 없음 (p.1–2)') +
        row('그 밖', 'scale + random crop 증강, dropout 0.1, AdamW (p.8)', '같은 구조, 한 번의 forward로 100개') +
        '</table>',
    });

    // ───────── 범례 ─────────
    F.legend({
      x: 10, y: 1140, w: 1080, pills: false,
      tensor: [
        ['H<sub>0</sub>, W<sub>0</sub>', '입력 크기 (짧은 변 480–800, 긴 변 ≤ 1333, p.8)'],
        ['H, W', 'backbone 출력 격자 = H₀/32, W₀/32 (p.6)'],
        ['C', 'backbone 채널 (2048)'],
        ['d', 'transformer 폭 (256, p.10)'],
        ['N', 'object query · 예측 slot 수 (100, p.23)'],
        ['M', 'attention head 수 (8). Fig. 10의 N×·M×는 층 반복 수'],
        ["d′", 'head 하나의 폭 = d/M = 32'],
        ['91+1', 'class 수 + ∅ (num_classes+1, Listing 1)'],
        ['P, q', 'P = sine 위치 인코딩, q = object query (학습되는 위치 임베딩, p.7). 이 시트의 약칭이고 논문 기호는 P<sub>q</sub> · P<sub>kv</sub>'],
        ['lr 10⁻⁵', 'backbone도 학습 (BN만 고정, p.23)'],
      ],
      extras: [
        '<b>256×H×W</b> <small>d×H×W</small> = 값 + 논문 기호', '<span class="est">회색 기울임 = 계산·추정</span>',
        '<b style="color:#c06a2e">주황 +P · +q</b> = 위치 인코딩을 더하는 자리 (Fig. 10)', '<b>×6</b> 같은 층 6번 반복',
        '<b style="color:#c0392b">빨강 글자</b> = 학습 때만', '<b style="color:#0e7c86">청록 글자</b> = 추론 때만',
        '<b>↔</b> loss (학습 때만)', '<span class="mk">가</span> 확대 표식: 위 그림 자리 ↔ 아래 칸',
      ],
      chips: [
        ['x_{\\rm img}', '입력 이미지'], ['f', 'backbone 출력'], ['z_0', '1×1 conv 뒤 특징'],
        ['P_{\\rm q},P_{\\rm kv}', 'Q · K 쪽 위치 인코딩 (식 7)'], ['\\hat p,\\hat b', '예측 class 확률 · 박스'],
        ['y_i=(c_i,b_i)', '정답 class · 박스'], ['\\hat\\sigma', '최적 짝 (식 1)'], ['\\mathcal L_{\\rm Hungarian}', '전체 loss (식 2)'],
        ['\\tilde X_{\\rm q}', 'attention 층 출력 (식 6)'], ['\\mathcal L_{\\rm DICE}', 'mask loss (식 11)'],
      ],
    });
  },

  eqs: [
    { n: 1, title: 'Bipartite matching', src: 'arXiv v3 p.5 Sec 3.1',
      tex: '\\hat\\sigma=\\mathop{\\arg\\min}_{\\sigma\\in\\mathfrak S_N}\\sum_i^N\\mathcal L_{\\rm match}(y_i,\\hat y_{\\sigma(i)})',
      where: '나 매칭 비용 표 → Hungarian algorithm', desc: 'N개 예측과 (∅로 N개까지 채운) 정답을 일대일로 짝짓는 순열 중 비용 합이 최소인 것. 비용은 $-{1\\kern-0.25em\\mathrm{l}}_{\\{c_i\\neq\\varnothing\\}}\\hat p_{\\sigma(i)}(c_i)+{1\\kern-0.25em\\mathrm{l}}_{\\{c_i\\neq\\varnothing\\}}\\mathcal L_{\\rm box}(b_i,\\hat b_{\\sigma(i)})$ (p.5, 번호 없음). 여기선 log가 아닌 확률을 쓴다 (p.6). $1\\kern-0.25em\\mathrm{l}$ = 조건이 참이면 1, 아니면 0.' },
    { n: 2, title: 'Hungarian loss', src: 'arXiv v3 p.5 Sec 3.1',
      tex: '\\mathcal L_{\\rm Hungarian}(y,\\hat y)=\\sum_{i=1}^N\\Big[-\\log\\hat p_{\\hat\\sigma(i)}(c_i)+{1\\kern-0.25em\\mathrm{l}}_{\\{c_i\\neq\\varnothing\\}}\\mathcal L_{\\rm box}(b_i,\\hat b_{\\hat\\sigma}(i))\\Big]',
      where: '나 class loss + box loss → L_Hungarian', desc: '식 (1)로 고른 짝마다 class 음의 log-likelihood + (물체일 때만) box loss. $c_i=\\varnothing$이면 log 항을 1/10로 낮춘다 (class 불균형, p.6). 아래첨자는 PDF 표기 그대로.' },
    { n: 3, title: 'Multi-head attention 서명', src: 'arXiv v3 p.20 A.1',
      tex: '\\text{mh-attn}:\\underbrace{X_{\\rm q}}_{d\\times N_{\\rm q}},\\underbrace{X_{\\rm kv}}_{d\\times N_{\\rm kv}},\\underbrace{T}_{M\\times 3\\times d\'\\times d},\\underbrace{L}_{d\\times d}\\mapsto\\underbrace{\\tilde X_{\\rm q}}_{d\\times N_{\\rm q}}',
      where: 'encoder · decoder의 attention 상자, 가 칸 전체', desc: '입력 query 열 길이 $N_q$, key-value 열 길이 $N_{kv}$. 출력은 query와 같은 크기. 논문은 채널 먼저(d×N) 표기.' },
    { n: 4, title: 'Self-attention', src: 'arXiv v3 p.20 A.1',
      tex: '\\text{mh-s-attn}(X,T,L)=\\text{mh-attn}(X,X,T,L)',
      where: 'encoder self-attn, decoder self-attn (가 칸 아래 메모)', desc: 'query와 key-value가 같은 열인 경우.' },
    { n: 5, title: 'Head 이어 붙이기', src: 'arXiv v3 p.20 A.1',
      tex: "X'_{\\rm q}=[\\mathrm{attn}(X_{\\rm q},X_{\\rm kv},T_1);\\dots;\\mathrm{attn}(X_{\\rm q},X_{\\rm kv},T_M)]",
      where: '가 concat M=8 head', desc: 'M개 head 출력을 채널 축으로 이어 붙인다 ([;]).' },
    { n: 6, title: '투영 + residual + layernorm', src: 'arXiv v3 p.20 A.1',
      tex: "\\tilde X_{\\rm q}=\\mathrm{layernorm}\\big(X_{\\rm q}+\\mathrm{dropout}(LX'_{\\rm q})\\big)",
      where: '가 L → dropout → ⊕ → layernorm', desc: '= Fig. 10의 Add & Norm. FFN 뒤에도 같은 residual · dropout · layernorm (p.21).' },
    { n: 7, title: 'Q, K, V (위치 인코딩 포함)', src: 'arXiv v3 p.20 A.1',
      tex: "[Q;K;V]=[T'_1(X_{\\rm q}+P_{\\rm q});T'_2(X_{\\rm kv}+P_{\\rm kv});T'_3X_{\\rm kv}]",
      where: "가 P_q · P_kv ⊕ → T'_1 · T'_2 · T'_3", desc: '위치 인코딩은 Q와 K에만 더하고 V에는 더하지 않는다. 모든 층이 같은 P를 공유 (p.21).' },
    { n: 8, title: 'Attention weight', src: 'arXiv v3 p.20 A.1',
      tex: "\\alpha_{i,j}=\\frac{e^{\\frac{1}{\\sqrt{d'}}Q_i^TK_j}}{Z_i}\\quad\\text{where }Z_i=\\sum_{j=1}^{N_{\\rm kv}}e^{\\frac{1}{\\sqrt{d'}}Q_i^TK_j}",
      where: '가 softmax(QKᵀ/√d′) 상자', desc: 'query i가 key j를 보는 비율. 출력 i번째 행 = $\\sum_j\\alpha_{i,j}V_j$ (p.21).' },
    { n: 9, title: 'Box loss', src: 'arXiv v3 p.21 A.2',
      tex: '\\mathcal L_{\\rm box}(b_{\\sigma(i)},\\hat b_i)=\\lambda_{\\rm iou}\\mathcal L_{\\rm iou}(b_{\\sigma(i)},\\hat b_i)+\\lambda_{\\rm L1}\\|b_{\\sigma(i)}-\\hat b_i\\|_1',
      where: '나 L_box 상자', desc: 'L1만 쓰면 큰 박스와 작은 박스의 loss 크기가 달라서 크기 불변인 GIoU를 섞는다 (p.6). $\\lambda_{L1}=5,\\ \\lambda_{iou}=2$ (p.23).' },
    { n: 10, title: 'Generalized IoU loss', src: 'arXiv v3 p.21 A.2',
      tex: '\\mathcal L_{\\rm iou}(b_{\\sigma(i)},\\hat b_i)=1-\\left(\\frac{|b_{\\sigma(i)}\\cap\\hat b_i|}{|b_{\\sigma(i)}\\cup\\hat b_i|}-\\frac{|B(b_{\\sigma(i)},\\hat b_i)\\setminus b_{\\sigma(i)}\\cup\\hat b_i|}{|B(b_{\\sigma(i)},\\hat b_i)|}\\right)',
      where: '나 L_box 상자 (GIoU 항)', desc: '|·| = 넓이, B = 두 박스를 함께 감싸는 박스. 논문 문구는 "largest box containing"이지만 GIoU 정의로는 가장 작은 박스다 [보충 설명]. 겹치지 않아도 기울기가 있다 [보충 설명].' },
    { n: 11, title: 'DICE / F-1 loss', src: 'arXiv v3 p.21 A.2',
      tex: '\\mathcal L_{\\rm DICE}(m,\\hat m)=1-\\frac{2m\\sigma(\\hat m)+1}{\\sigma(\\hat m)+m+1}',
      where: '다 mask logits ↔ mask 정답', desc: '$\\hat m$ = mask logit, $m$ = 정답 이진 mask, σ = sigmoid. 물체 수로 정규화. Focal loss와 함께 쓴다 (p.15).' },
  ],
});
