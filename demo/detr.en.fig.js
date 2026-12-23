// DETR architecture + equation sheet (paper2arch, English).
// Source: Carion et al., "End-to-End Object Detection with Transformers", https://arxiv.org/abs/2005.12872 (v3, 28 May 2020).
//   License: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/). Changes: figures redrawn, shapes, block internals and explanations added.
//   Photos: crops of Fig. 5 (p.12); for the base picture the paper gives only a piqsels.com address (footnote 3, p.14; see NOTICE).
//   Fig. 2 (p.7) redrawn, plus Fig. 10 / A.1 (p.20-22) attention internals, Sec 3.1 + A.2 losses, Fig. 8 (p.15) panoptic head.
// Shapes: channels x count as in the paper (d x HW, d x N). Numbers = Listing 1 example input 800x1200 (p.26), d=256, N=100, M=8, 6+6 layers (p.10, A.4).
// Colours: band 1 follows Fig. 2 (queries red/green/yellow/blue); blocks use role colours; orange = not in Fig. 2.
PaperFig.render({
  lang: 'en',
  title: 'DETR Architecture',
  subtitle: 'End-to-End Object Detection with Transformers (arXiv 2005.12872v3) · based on Figure 2 · shapes are channels × count, as in the paper (d×HW, d×N), batch dropped · numbers = the 800×1200 example input of Listing 1 (p.26) with d = 256, H×W = 800/32 × 1200/32 = 25×37.5, rounded up to 25×38 [Added], N = 100 object queries, M = 8 heads, 6 encoder + 6 decoder layers (p.10, A.4) · orange box = not in the original figure · A, B = zoomed below · black (n) = equation card below',
  code: { url: 'https://github.com/facebookresearch/detr', commit: '29901c5' },
  W: 1100, H: 1092,
  draw(F) {
    const { mk, G } = F;
    const QC = ['#e8556b', '#6cc07a', '#e0b020', '#3a7be0'];   // object-query colours of Fig. 2
    const GREY = '#555';
    // local helper: 4 coloured query/slot squares + "…". x = centre.
    const qrow = (x, y) => {
      QC.forEach((c, i) => F.tokens({ x: x - 34 + i * 18, y, n: 1, color: c }));
      F.text({ x: x + 40, y, text: '…', size: 12 });
      return F.anchors(x, y, 80, 12);
    };

    // ───────── Band 1: Fig. 2 redrawn ─────────
    F.frame({ x: 10, y: 10, w: 240, h: 460, title: 'backbone' });
    F.frame({ x: 258, y: 10, w: 262, h: 460, title: 'encoder' });
    F.frame({ x: 528, y: 10, w: 262, h: 460, title: 'decoder' });
    F.frame({ x: 798, y: 10, w: 292, h: 460, title: 'prediction heads' });

    // backbone column
    const img = F.thumb({ x: 62, y: 47, w: 36, h: 49, href: 'img/detr-fig5-input.jpg' });
    F.text({ x: 106, y: 62, text: 'input image', size: 10.5, anchor: 'start' });
    F.text({ x: 106, y: 75, text: 'part of Fig. 5', size: 9.5, color: GREY, anchor: 'start' });
    const cnn = F.trap({ x: 80, y: 152, w: 80, hl: 50, hr: 30, label: 'CNN', tone: 'blue', size: 11.5 });
    F.arrow([img.bottom, cnn.top]); F.shape({ x: 86, y: 112, text: '3×800×1200', note: 'x_{img}', size: 10 });
    F.text({ x: 126, y: 146, text: 'ResNet-50', size: 9.5, color: GREY, anchor: 'start' });
    F.text({ x: 126, y: 159, text: 'BN frozen, lr 10^{-5}', size: 9.5, color: GREY, anchor: 'start' });
    const c11 = F.box({ x: 80, y: 222, w: 112, h: 34, label: '1×1 conv', sub: '2048 → 256', tone: 'figOrange', size: 11 });
    F.arrow([[80, 177], c11.top]); F.shape({ x: 86, y: 192, text: '2048×25×38', kind: 'est', note: 'f: C×H×W', size: 10 });
    const flt = F.box({ x: 80, y: 290, w: 124, h: 34, label: 'flatten', sub: '25×38 grid → 950 tokens', tone: 'figOrange', size: 11 });
    F.arrow([c11.bottom, flt.top]); F.shape({ x: 86, y: 254, text: '256×25×38', kind: 'est', note: 'z_0: d×H×W', size: 10 });
    const pl = F.plus({ x: 80, y: 360 });
    F.arrow([flt.bottom, pl.top]); F.shape({ x: 86, y: 332, text: '256×950', kind: 'est', note: 'd×HW', size: 10 });
    F.badge({ x: 46, y: 342, n: 7 });
    F.thumb({ x: 20, y: 396, w: 50, h: 40, kind: 'sine' });
    F.arrow([[45, 396], [45, 360], pl.left]);
    F.text({ x: 80, y: 404, text: 'positional encoding', size: 10.5, anchor: 'start' });
    F.text({ x: 80, y: 419, text: 'fixed 2D sine, d/2 per axis', size: 9.5, color: GREY, anchor: 'start' });
    F.shape({ x: 80, y: 435, text: '256×950', kind: 'est', size: 10 });
    F.text({ x: 20, y: 455, text: 'encoder: Q, K · cross-attention: K (A.3, Fig. 10)', size: 9.5, color: GREY, anchor: 'start' });

    // encoder
    const ein = F.tokens({ x: 389, y: 96, n: 9, color: '#cfcfcf', anchor: 'center' });
    F.arrow([pl.right, [238, 360], [238, 70], [389, 70], ein.top]); F.shape({ x: 268, y: 60, text: '256×950', kind: 'est', size: 10 });
    const enc = F.transformer({
      cx: 389, y: 104, kind: 'encoder', rep: '×6', badge: 4,
      self: { sub: 'attention map 950×950 · 8 heads' }, ffn: { label: 'FFN 256 → 2048 → 256', kind: 'code', src: 'main.py:47' },
    });
    const eout = F.tokens({ x: 389, y: 312, n: 9, color: '#cfcfcf', anchor: 'center' });
    F.arrow([enc.bottom, eout.top]);
    F.text({ x: 389, y: 332, text: 'encoder memory', size: 10.5 });
    F.mark({ x: 505, y: 190, text: 'A' });

    // decoder
    F.text({ x: 659, y: 72, text: 'object queries (learned)', size: 10.5 });
    const qin = qrow(659, 92); F.shape({ x: 712, y: 92, text: '256×100', size: 10 });
    const dec = F.transformer({
      cx: 669, y: 104, kind: 'decoder', rep: '×6', badge: 3,
      self: { sub: 'attention map 100×100 · 8 heads' },
      cross: { sub: 'attention map 100×950', q: 'Q 256×100', kv: 'K,V' }, ffn: { label: 'FFN 256 → 2048 → 256', kind: 'code', src: 'main.py:47' },
    });
    F.arrow([[eout.r, 312], [560, 312], [560, dec.kvIn[1]], dec.kvIn]); F.shape({ x: 448, y: 324, text: '256×950', kind: 'est', size: 10 });
    const qout = qrow(659, 398); F.arrow([dec.bottom, [669, 392]]);
    F.text({ x: 659, y: 422, text: 'the decoder input starts at zero;', size: 9.5, color: GREY });
    F.text({ x: 659, y: 436, text: 'queries added: self-attn Q, K · cross-attn Q (Fig. 10)', size: 9.5, color: GREY });
    F.text({ x: 659, y: 452, text: 'all 100 slots decoded in parallel', size: 9.5, color: GREY });

    // prediction heads: one shared FFN per slot
    F.line([[qout.r + 4, 398], [812, 398], [812, 80]]); F.shape({ x: 722, y: 386, text: '256×100', size: 10 });
    const lab = ['class,\nbox', 'no\nobject', 'class,\nbox', 'no\nobject'];
    [80, 136, 192, 248].forEach((y, i) => {
      const f = F.box({ x: 862, y, w: 52, h: 26, label: 'FFN', tone: 'green', size: 11 });
      F.arrow([[812, y], f.left]);
      const o = F.box({ x: 952, y, w: 70, h: 34, label: lab[i], tone: 'yellow', size: 10 });
      mk('rect', { x: o.l, y: o.t, width: o.w, height: o.h, rx: 8, fill: 'none', stroke: QC[i], 'stroke-width': 2.4 }, G.top);
      F.arrow([f.right, o.left]);
    });
    F.thumb({ x: 999, y: 58, w: 84, h: 109, href: 'img/detr-fig5-grid.jpg' });
    F.text({ x: 1041, y: 178, text: 'predicted boxes', size: 9.5, color: GREY });
    F.text({ x: 1041, y: 190, text: '(part of Fig. 5)', size: 9.5, color: GREY });
    F.text({ x: 1040, y: 228, text: '∅ =\n"no object"', size: 9.5, color: GREY });
    F.text({ x: 826, y: 296, text: 'One FFN, shared by all 100 slots', size: 10.5, weight: 700, anchor: 'start' });
    F.text({ x: 826, y: 314, text: 'box: 3-layer MLP, ReLU, hidden 256 → 4, sigmoid', size: 9.5, color: GREY, anchor: 'start' });
    F.shape({ x: 826, y: 330, text: '4×100', note: '(cx, cy, h, w) relative to the image', size: 10 });
    F.text({ x: 826, y: 350, text: 'class: Linear 256 → 92, softmax', size: 9.5, color: GREY, anchor: 'start' });
    F.shape({ x: 826, y: 366, text: '92×100', kind: 'est', note: '91 class ids + ∅ (Listing 1)', size: 10 });
    F.text({ x: 826, y: 440, text: 'training: matched to ground truth', size: 10, anchor: 'start' });
    F.mark({ x: 1030, y: 440, text: 'B' });

    // ───────── Band 2, zoom A: one multi-head attention layer ─────────
    F.frame({ x: 10, y: 482, w: 530, h: 300, tone: 'zoom', mark: 'A', title: 'One multi-head attention layer', src: 'A.1 p.20–21 · Fig. 10' });
    const yQ = 560, yK = 620, yV = 680;
    const xq = F.box({ x: 50, y: yQ, w: 48, h: 26, label: 'X_q', tone: 'plain', size: 11 });
    const xk = F.box({ x: 50, y: yK, w: 48, h: 26, label: 'X_{kv}', tone: 'plain', size: 11 });
    const xv = F.box({ x: 50, y: yV, w: 48, h: 26, label: 'X_{kv}', tone: 'plain', size: 11 });
    const pq = F.plus({ x: 110, y: yQ, r: 9 }), pk = F.plus({ x: 110, y: yK, r: 9 });
    F.arrow([xq.right, pq.left]); F.arrow([xk.right, pk.left]);
    F.arrow([[110, yQ - 26], pq.top]); F.text({ x: 118, y: yQ - 21, text: 'P_q', size: 10, anchor: 'start' });
    F.arrow([[110, yK - 26], pk.top]); F.text({ x: 118, y: yK - 30, text: 'P_{kv}', size: 10, anchor: 'start' });
    const t1 = F.box({ x: 155, y: yQ, w: 34, h: 26, label: "T'_1", tone: 'blue', size: 11 });
    const t2 = F.box({ x: 155, y: yK, w: 34, h: 26, label: "T'_2", tone: 'blue', size: 11 });
    const t3 = F.box({ x: 155, y: yV, w: 34, h: 26, label: "T'_3", tone: 'blue', size: 11 });
    F.arrow([pq.right, t1.left]); F.arrow([pk.right, t2.left]); F.arrow([xv.right, t3.left]);
    F.text({ x: 110, y: yV - 20, text: 'no position', size: 9, color: GREY });
    F.badge({ x: 155, y: 650, n: 7 });
    const att = F.box({ x: 305, y: 590, w: 104, h: 74, label: 'softmax(QᵀK / √d′)', sub: 'α: N_q×N_{kv}', tone: 'purple', size: 10.5 });
    F.arrow([t1.right, [att.l, yQ]]); F.shape({ x: 178, y: yQ - 12, text: 'Q 32×N_q', kind: 'est', size: 9.5 });
    F.arrow([t2.right, [att.l, yK]]); F.shape({ x: 178, y: yK - 12, text: 'K 32×N_{kv}', kind: 'est', size: 9.5 });
    F.badge({ x: 380, y: 590, n: 8 });
    const ws = F.box({ x: 305, y: yV, w: 104, h: 30, label: 'Σ_j α_{ij} V_j', tone: 'purple', size: 11 });
    F.arrow([att.bottom, ws.top]); F.arrow([t3.right, ws.left]); F.shape({ x: 178, y: yV - 12, text: 'V 32×N_{kv}', kind: 'est', size: 9.5 });
    const cat = F.box({ x: 400, y: yV, w: 76, h: 34, label: 'concat\nM = 8 heads', tone: 'white', size: 10 });
    F.arrow([ws.right, cat.left]); F.shape({ x: 290, y: yV + 25, text: '32×N_q', kind: 'est', note: 'per head', anchor: 'middle', size: 9.5 });
    F.badge({ x: 400, y: yV - 30, n: 5 });
    const ln = F.box({ x: 485, y: yV, w: 76, h: 40, label: 'L, dropout\n+ X_q, LayerNorm', tone: 'white', size: 9.5 });
    F.arrow([cat.right, ln.left]); F.badge({ x: 485, y: yV - 34, n: 6 });
    F.arrow([xq.top, [50, 528], [520, 528], [520, yV - 50], [ln.cx + 20, yV - 50], [ln.cx + 20, ln.t]]);
    F.text({ x: 470, y: 520, text: 'residual', size: 9, color: GREY });
    F.arrow([ln.bottom, [485, 728]]); F.shape({ x: 478, y: 718, text: 'X̃_q 256×N_q', anchor: 'end', size: 10 });
    F.text({ x: 24, y: 742, text: 'd = 256, M = 8 heads, d′ = d / M = 32 (p.10, p.20). Each head has its own T′; the other 7 run in parallel.', size: 9.5, color: GREY, anchor: 'start' });
    F.text({ x: 24, y: 758, text: 'Encoder self-attention: N_q = N_{kv} = 950 (Eq. 4, X_q = X_{kv}). Decoder self-attention: 100 and 100.', size: 9.5, color: GREY, anchor: 'start' });
    F.text({ x: 24, y: 772, text: 'Decoder cross-attention: X_q = 100 slots, X_{kv} = 950 memory tokens. Cost per layer: A.3 p.22.', size: 9.5, color: GREY, anchor: 'start' });

    // ───────── Band 2, zoom B: matching and loss with made-up numbers ─────────
    F.frame({ x: 552, y: 482, w: 538, h: 300, tone: 'zoom', mark: 'B', title: 'Training: matching and loss (made-up numbers)', src: 'Sec 3.1 p.5 · A.2 p.21' });
    F.text({ x: 738, y: 528, text: 'matching cost L_{match}(y_i, ŷ_j), N = 3 slots', size: 10.5 });
    ['ŷ_1', 'ŷ_2', 'ŷ_3'].forEach((s, j) => F.text({ x: 686 + 52 * j, y: 546, text: s, size: 10.5, weight: 700 }));
    ['y_1 giraffe', 'y_2 giraffe', '∅ (padding)'].forEach((s, i) => F.text({ x: 652, y: 570 + 28 * i, text: s, size: 10, anchor: 'end' }));
    const ct = F.numTable({ x: 660, y: 556, cw: 52, ch: 28, rows: [['−0.70', '1.30', '1.70'], ['1.05', '−0.50', '0.80'], ['0', '0', '0']] });
    F.text({ x: 572, y: 652, text: 'cost = −p̂(c_i) + L_{box};  rows of ∅ cost 0 (constant)', size: 9.5, color: GREY, anchor: 'start' });
    const hu = F.step({ x: 900, y: 598, w: 110, h: 40, label: 'Hungarian\nalgorithm', size: 10.5 });
    F.arrow([ct.right, hu.left]); F.badge({ x: 900, y: 566, n: 1 });
    ['ŷ_1 → y_1', 'ŷ_2 → y_2', 'ŷ_3 → ∅'].forEach((s, i) => F.text({ x: 968, y: 584 + 15 * i, text: s, size: 10, anchor: 'start' }));
    F.text({ x: 968, y: 630, text: 'blue diagonal, −1.20', size: 9.5, color: GREY, anchor: 'start' });
    const hl = F.box({ x: 1010, y: 700, w: 140, h: 38, label: 'Hungarian loss', sub: '0.844 ÷ 2 objects = 0.422', tone: 'yellow', size: 11 });
    F.arrow([hu.bottom, [900, 700], hl.left]); F.badge({ x: 922, y: 648, n: 2 });
    F.text({ x: 572, y: 672, text: 'class: −log 0.9 = 0.105,  −log 0.8 = 0.223', size: 9.5, anchor: 'start' });
    F.text({ x: 572, y: 687, text: '∅ slot: 0.1 × (−log 0.85) = 0.016  (down-weighted ×10)', size: 9.5, anchor: 'start' });
    F.text({ x: 572, y: 702, text: 'box, matched objects only: 0.20 + 0.30', size: 9.5, anchor: 'start' });
    F.text({ x: 572, y: 717, text: 'sum 0.844, divided by the number of objects (A.2)', size: 9.5, anchor: 'start' });
    F.box({ x: 662, y: 752, w: 180, h: 28, label: 'L_{box} = 2·L_{iou} + 5·ℓ_1', tone: 'yellow', size: 10.5 });
    F.badge({ x: 784, y: 752, n: '9,10' });
    F.text({ x: 824, y: 745, text: 'λ_{iou} = 2, λ_{L1} = 5 (A.4)', size: 9.5, color: GREY, anchor: 'start' });
    F.text({ x: 824, y: 760, text: 'L_{iou} = generalized IoU (scale-invariant)', size: 9.5, color: GREY, anchor: 'start' });

    // ───────── Band 3: panoptic head + training vs inference ─────────
    F.frame({ x: 10, y: 794, w: 680, h: 250, title: 'Extension: panoptic mask head', src: 'Fig. 8 p.15 · Sec 4.4 · not in Fig. 2' });
    const PY = 900;
    const be = qrow(60, PY); F.text({ x: 58, y: PY + 20, text: 'box embeddings', size: 10 }); F.text({ x: 58, y: PY + 34, text: '(decoder output)', size: 9, color: GREY });
    const mha = F.box({ x: 185, y: PY, w: 110, h: 40, label: 'Multi-head\nattention', tone: 'purple', size: 10.5 });
    F.arrow([[be.r + 2, PY], mha.left]); F.shape({ x: 113, y: PY - 14, text: '256×N', anchor: 'middle', size: 9.5 });
    F.text({ x: 185, y: 836, text: 'encoded image', size: 10 });
    F.arrow([[185, 856], mha.top]); F.shape({ x: 191, y: 849, text: '256×25×38', kind: 'est', note: 'K only', size: 9.5 });
    const fpn = F.box({ x: 385, y: PY, w: 124, h: 40, label: 'FPN-style CNN', sub: 'conv 3×3 + GN + ReLU, 2× up', tone: 'blue', size: 10.5 });
    F.arrow([mha.right, fpn.left]); F.shape({ x: 282, y: PY - 14, text: 'N×M×25×38', kind: 'est', anchor: 'middle', size: 9.5 });
    F.text({ x: 282, y: PY + 16, text: 'attention maps', size: 9, color: GREY });
    F.text({ x: 385, y: 836, text: 'ResNet features Res5 · Res4 · Res3 · Res2', size: 10 });
    F.arrow([[385, 846], fpn.top]);
    const am = F.box({ x: 600, y: PY, w: 92, h: 34, label: 'pixel-wise\nargmax', tone: 'yellow', size: 10.5 });
    F.arrow([fpn.right, am.left]); F.shape({ x: 500, y: PY - 14, text: 'N×200×300', kind: 'est', anchor: 'middle', size: 9.5 });
    F.text({ x: 506, y: PY + 24, text: 'mask logits\n(stride 4)', size: 9, color: GREY, anchor: 'start' });
    F.text({ x: 600, y: PY + 32, text: 'panoptic map', size: 10 });
    const dl = F.box({ x: 500, y: 980, w: 132, h: 30, label: 'DICE + focal loss', sub: 'each mask separately', tone: 'yellow', size: 10.5 });
    F.arrow([[500, PY], dl.top], { color: 'red' });
    const gm = F.box({ x: 630, y: 980, w: 72, h: 30, label: 'GT masks', tone: 'gray', size: 10.5 });
    F.arrow([dl.right, gm.left], { head: 'both' }); F.badge({ x: 412, y: 980, n: 11 });
    F.text({ x: 492, y: 948, text: 'training only', size: 9, weight: 700, color: '#c0392b', anchor: 'end' });
    F.text({ x: 24, y: 1010, text: 'M = number of heads (value not given for this head). 200×300 = 800/4 × 1200/4.', size: 9.5, color: GREY, anchor: 'start' });
    F.text({ x: 24, y: 1026, text: 'Reported results: box model frozen, then mask head only for 25 epochs; joint training is similar (p.15). Boxes are still needed for matching.', size: 9.5, color: GREY, anchor: 'start' });

    F.frame({ x: 702, y: 794, w: 388, h: 250, title: 'Training vs inference' });
    const TD = 'padding:3px 5px;border-bottom:1px solid #d8dae2;vertical-align:top;';
    const row = (a, b, c) => `<tr><td style="${TD}font-weight:700">${a}</td><td style="${TD}">${b}</td><td style="${TD}">${c}</td></tr>`;
    F.html({
      x: 712, y: 828, w: 368, anchor: 'tl', cls: 'cmp',
      html: '<table style="border-collapse:collapse;width:100%;font-size:10px;line-height:1.35;color:#333">' +
        `<tr><th style="${TD}text-align:left">step</th><th style="${TD}text-align:left;color:#c0392b">training</th><th style="${TD}text-align:left;color:#2f5fb3">inference</th></tr>` +
        row('heads', 'shared FFN + shared LayerNorm after <b>each</b> of the 6 decoder layers (auxiliary loss, p.7–8)', 'last decoder layer [Added]') +
        row('matching', 'Hungarian, per image ' + F.bdg(1), 'none') +
        row('loss', F.bdg(2) + ' with box loss ' + F.bdg(9) + F.bdg(10) + ' at every decoder layer', 'none') +
        row('after the heads', '—', 'no NMS, no anchors (p.1–2); for AP, ∅ slots output their 2nd-best class (p.8–9)') +
        '</table>',
    });

    F.legendRow({ x: 14, y: 1054, w: 1072, items: [
      F.swatch('blue') + 'feature extraction', F.swatch('purple') + 'attention', F.swatch('green') + 'FFN', F.swatch('yellow') + 'prediction / loss',
      F.swatch('gray') + 'ground truth', F.swatch('figOrange') + 'box not in the original figure',
      '<b style="color:#2f5fb3">256×100</b> shape (channels × count)', '<span class="mk">A</span> zoomed below', F.bdg(4) + ' equation card'] });
  },
  eqs: [
    { n: 1, title: 'Optimal bipartite matching', src: 'p.5 Sec 3.1',
      tex: '\\hat\\sigma=\\underset{\\sigma\\in\\mathfrak S_N}{\\arg\\min}\\sum_{i}^{N}\\mathcal L_{\\rm match}(y_i,\\hat y_{\\sigma(i)})',
      where: 'zoom B, Hungarian algorithm',
      desc: 'Ground truth y is padded with ∅ to N = 100. Matching cost (inline, p.5): $\\mathcal L_{\\rm match}=-{1\\kern-0.25em\\mathrm{l}}_{\\{c_i\\neq\\varnothing\\}}\\hat p_{\\sigma(i)}(c_i)+{1\\kern-0.25em\\mathrm{l}}_{\\{c_i\\neq\\varnothing\\}}\\mathcal L_{\\rm box}(b_i,\\hat b_{\\sigma(i)})$. Probabilities, not log-probabilities, are used here.' },
    { n: 2, title: 'Hungarian loss', src: 'p.5 Sec 3.1',
      tex: '\\mathcal L_{\\rm Hungarian}(y,\\hat y)=\\sum_{i=1}^{N}\\Big[-\\log\\hat p_{\\hat\\sigma(i)}(c_i)+{1\\kern-0.25em\\mathrm{l}}_{\\{c_i\\neq\\varnothing\\}}\\mathcal L_{\\rm box}(b_i,\\hat b_{\\hat\\sigma}(i))\\Big]',
      where: 'zoom B, Hungarian loss · training vs inference table',
      desc: 'Computed on the pairs found by (1). The log-probability term is down-weighted by 10 when $c_i=\\varnothing$ (p.5–6). Applied after every decoder layer (auxiliary losses).' },
    { n: 3, title: 'Multi-head attention (signature)', src: 'p.20 A.1',
      tex: '\\mathrm{mh\\text{-}attn}:\\underbrace{X_q}_{d\\times N_q},\\underbrace{X_{kv}}_{d\\times N_{kv}},\\underbrace{T}_{M\\times3\\times d\'\\times d},\\underbrace{L}_{d\\times d}\\mapsto\\underbrace{\\tilde X_q}_{d\\times N_q}',
      where: 'decoder (cross-attention) · zoom A as a whole',
      desc: 'd′ = d / M. The output has the size of the query sequence: 256×100 in the decoder.' },
    { n: 4, title: 'Multi-head self-attention', src: 'p.20 A.1',
      tex: '\\mathrm{mh\\text{-}s\\text{-}attn}(X,T,L)=\\mathrm{mh\\text{-}attn}(X,X,T,L)',
      where: 'encoder (and the first block of each decoder layer)',
      desc: 'Self-attention is the special case $X_q=X_{kv}$: 950 image tokens attend to each other in the encoder.' },
    { n: 5, title: 'Concatenating the heads', src: 'p.20 A.1',
      tex: "X'_q=[\\mathrm{attn}(X_q,X_{kv},T_1);\\dots;\\mathrm{attn}(X_q,X_{kv},T_M)]",
      where: 'zoom A, concat M = 8 heads',
      desc: '[;] is concatenation on the channel axis: 8 heads × 32 channels = 256.' },
    { n: 6, title: 'Projection, residual, LayerNorm', src: 'p.20 A.1',
      tex: "\\tilde X_q=\\mathrm{layernorm}\\big(X_q+\\mathrm{dropout}(LX'_q)\\big)",
      where: 'zoom A, last box (= "Add & Norm" in band 1)',
      desc: 'Dropout 0.1 (A.4). The FFN block has the same residual / dropout / LayerNorm.' },
    { n: 7, title: 'Query, key, value with positional encodings', src: 'p.20 A.1',
      tex: "[Q;K;V]=[T'_1(X_q+P_q);\\,T'_2(X_{kv}+P_{kv});\\,T'_3X_{kv}]",
      where: 'zoom A, T′₁ T′₂ T′₃ · backbone ⊕',
      desc: 'Positions are added to queries and keys only, not to values. In the encoder P = fixed sine encoding; in the decoder $P_q$ = object queries (A.3). Listing 1 adds them once at the input for simplicity (p.25).' },
    { n: 8, title: 'Attention weights', src: 'p.20 A.1',
      tex: "\\alpha_{i,j}=\\frac{e^{\\frac{1}{\\sqrt{d'}}Q_i^{T}K_j}}{Z_i}\\quad\\text{where}\\quad Z_i=\\sum_{j=1}^{N_{kv}}e^{\\frac{1}{\\sqrt{d'}}Q_i^{T}K_j}",
      where: 'zoom A, softmax(QᵀK / √d′)',
      desc: 'Row i is a softmax over all keys. Head output row $i$ = $\\sum_j\\alpha_{i,j}V_j$ (p.21, unnumbered).' },
    { n: 9, title: 'Box loss', src: 'p.21 A.2',
      tex: '\\mathcal L_{\\rm box}(b_{\\sigma(i)},\\hat b_i)=\\lambda_{\\rm iou}\\mathcal L_{\\rm iou}(b_{\\sigma(i)},\\hat b_i)+\\lambda_{\\rm L1}\\lVert b_{\\sigma(i)}-\\hat b_i\\rVert_1',
      where: 'zoom B, L_box box',
      desc: '$\\lambda_{\\rm iou}=2,\\ \\lambda_{\\rm L1}=5$ (A.4). ℓ1 alone would scale with box size; GIoU does not (p.6). Normalised by the number of objects in the whole batch, across GPUs.' },
    { n: 10, title: 'Generalized IoU loss', src: 'p.21 A.2',
      tex: '\\mathcal L_{\\rm iou}(b_{\\sigma(i)},\\hat b_i)=1-\\left(\\frac{|b_{\\sigma(i)}\\cap\\hat b_i|}{|b_{\\sigma(i)}\\cup\\hat b_i|}-\\frac{|B(b_{\\sigma(i)},\\hat b_i)\\setminus b_{\\sigma(i)}\\cup\\hat b_i|}{|B(b_{\\sigma(i)},\\hat b_i)|}\\right)',
      where: 'zoom B, L_box box',
      desc: '|·| = area. B(·,·) = the smallest box containing both [Added: p.21 prints “largest box containing”, but GIoU uses the smallest enclosing box]. Areas use min / max of the box coordinates.' },
    { n: 11, title: 'DICE / F-1 loss (panoptic masks)', src: 'p.21 A.2',
      tex: '\\mathcal L_{\\rm DICE}(m,\\hat m)=1-\\frac{2m\\sigma(\\hat m)+1}{\\sigma(\\hat m)+m+1}',
      where: 'panoptic head, DICE + focal loss',
      desc: 'm̂ = mask logits, m = binary target mask, σ = sigmoid. Normalised by the number of objects. Used only by the panoptic extension.' },
  ],
});
