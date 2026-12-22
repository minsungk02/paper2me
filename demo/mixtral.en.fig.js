// Mixtral architecture + equation sheet (paper2arch, English).
// Source: Jiang et al., "Mixtral of Experts", https://arxiv.org/abs/2401.04088 (v1, 8 Jan 2024).
//   License: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changes: Figure 1 redrawn, shapes, zooms, made-up numbers and explanations added.
//   Band 1 = decoder stack (Sec 2 text + Table 1, not drawn in the paper) | Figure 1 MoE layer redrawn for one token
//   Band 2 = zoom B (inside one expert, SwiGLU) · zoom C (router with made-up numbers)
//   Band 3 = row comparison Mistral 7B vs Mixtral 8x7B (FFN sub-block only)
// The paper has no numbered equations, so badges are "Eq. n" and the numbering is for this sheet only.
// Colours: orange = router / experts (colour of Figure 1), purple = attention, green = linear layers inside an expert,
// white = RMSNorm (added, not described in this paper), blue fill = expert picked by the router.
PaperFig.render({
  lang: 'en',
  title: 'Mixtral 8x7B Architecture',
  subtitle: 'Mixtral of Experts (arXiv 2401.04088v1) · based on Figure 1 · bold blue = tensor shape read from the parameters in Table 1 (p.2), grey italics = estimated · batch axis omitted, T = number of tokens in the sequence (≤ 32768; T is used only in this sheet, n in the paper is the number of experts)',
  eqTitle: 'Every equation in the paper (unnumbered in the paper; numbering is for this sheet only), matched to the black "Eq. n" badges',
  W: 1100, H: 1018, badgePrefix: 'Eq. ',
  draw(F) {
    const { mk, G, addText } = F;
    // local helper: multiply node (×), same look as F.plus
    const times = (x, y) => {
      mk('circle', { cx: x, cy: y, r: 9, fill: '#fff', stroke: '#555', 'stroke-width': 1.2 }, G.box);
      addText(G.box, x, y, '×', { size: 13, color: '#333' });
      return F.anchors(x, y, 18, 18);
    };

    // ───────── Band 1 left: decoder stack (not drawn in the paper) ─────────
    F.frame({ x: 10, y: 10, w: 370, h: 540, title: 'Decoder stack', src: 'not in the original figure · Sec 2, Table 1' });
    const cx = 160, rail = 262;
    const inp = F.box({ x: cx, y: 62, w: 120, h: 26, label: 'Token ids', tone: 'plain', size: 11 });
    F.shape({ x: cx + 68, y: 62, text: 'T ids', note: 'T ≤ 32768 (context length)' });
    const emb = F.box({ x: cx, y: 110, w: 120, h: 30, label: 'Embedding', tone: 'blue', size: 11.5 });
    F.arrow([inp.bottom, emb.top]);
    F.shape({ x: cx + 68, y: 110, text: '32000×4096', note: 'vocab × dim' });
    // one decoder layer, repeated 32 times
    const LT = 146, LB = 428;
    mk('rect', { x: 42, y: LT, width: 248, height: LB - LT, rx: 8, fill: 'none', stroke: '#5a9a4a', 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, G.back);
    F.text({ x: 50, y: LT + 14, text: 'Decoder layer', size: 10, weight: 700, color: '#5a9a4a', anchor: 'start' });
    F.text({ x: 282, y: LT + 14, text: '×32', size: 10.5, weight: 700, color: '#5a9a4a', anchor: 'end' });
    F.arrow([emb.bottom, [cx, 194 - 13]]); F.shape({ x: cx + 8, y: 138, text: 'T×4096', note: 'T × dim' });
    const rn1 = F.box({ x: cx, y: 194, w: 110, h: 24, label: 'RMSNorm', tone: 'white', size: 10.5 });
    const att = F.box({ x: cx, y: 244, w: 170, h: 42, label: 'Causal self-attention', sub: 'Q 32×128 · K,V 8×128 per token', tone: 'purple', size: 11.5 });
    F.arrow([rn1.bottom, att.top]);
    const p1 = F.plus({ x: cx, y: 304 });
    F.arrow([att.bottom, p1.top]);
    F.arrow([[cx, 178], [rail, 178], [rail, 304], [p1.r, 304]]);
    F.shape({ x: cx + 8, y: 279, text: 'T×4096' });
    const rn2 = F.box({ x: cx, y: 336, w: 110, h: 24, label: 'RMSNorm', tone: 'white', size: 10.5 });
    F.arrow([p1.bottom, rn2.top]);
    const moe = F.box({ x: cx, y: 380, w: 160, h: 34, label: 'MoE layer', sub: '', tone: 'orange', size: 12 });
    F.arrow([rn2.bottom, moe.top]);
    F.mark({ x: moe.l - 14, y: 380, text: 'A' }); F.badge({ x: cx + 74, y: 354, n: 4 });
    const p2 = F.plus({ x: cx, y: 414 });
    F.arrow([moe.bottom, p2.top]);
    F.arrow([[cx, 320], [rail, 320], [rail, 414], [p2.r, 414]]);
    F.text({ x: rail - 5, y: 194, text: 'residual', size: 9.5, color: '#777', anchor: 'end' });
    const rn3 = F.box({ x: cx, y: 460, w: 110, h: 24, label: 'RMSNorm', tone: 'white', size: 10.5 });
    F.arrow([p2.bottom, rn3.top]); F.shape({ x: cx + 8, y: 437, text: 'T×4096' });
    const head = F.box({ x: cx, y: 500, w: 160, h: 28, label: 'Linear 4096 → 32000', tone: 'yellow', size: 11 });
    F.arrow([rn3.bottom, head.top]);
    F.text({ x: cx, y: 526, text: 'next-token logits', size: 10, color: '#555' }); F.shape({ x: cx + 48, y: 526, text: 'T×32000', kind: 'est' });
    F.text({ x: 22, y: 542, text: '[Added] Causal mask, residuals, RMSNorm, output layer: not described in Sec 2.', size: 9.5, color: '#8a8a8a', anchor: 'start', italic: true });

    // ───────── Band 1 right: Figure 1, Mixture of Experts layer, one token ─────────
    F.frame({ x: 392, y: 10, w: 698, h: 540, title: 'Mixture of Experts Layer (Figure 1, p.2) — one token x', mark: 'A', src: '[Added] × nodes, example pick E_3 and E_6' });
    const Y = 280;
    F.text({ x: 430, y: Y - 22, text: 'inputs', size: 10, color: '#555' });
    const xin = F.cell({ x: 430, y: Y, w: 30, h: 30, label: 'x', tone: 'plain', strong: true });
    F.shape({ x: 430, y: Y + 26, text: '4096', anchor: 'middle' });
    const rt = F.box({ x: 540, y: Y, w: 92, h: 40, label: 'router', tone: 'orange', size: 13 });
    F.arrow([xin.right, rt.left]);
    F.chip({ x: 540, y: Y + 42, tex: 'W_g' }); F.shape({ x: 540, y: Y + 64, text: '4096×8', anchor: 'middle', kind: 'est' });
    F.text({ x: 540, y: Y + 80, text: 'one linear layer → 8 logits', size: 9.5, color: '#777' });
    F.badge({ x: 540, y: Y - 34, n: '2,3' }); F.mark({ x: rt.r + 2, y: Y - 22, text: 'C' });
    // 8 experts; router picks 2 (here E_3, E_6 to match zoom C)
    const EX = 760, sel = [3, 6], ey = (i) => 148 + i * 34;
    const exs = [];
    for (let i = 0; i < 8; i++) {
      const on = sel.includes(i);
      exs.push(F.box({ x: EX, y: ey(i), w: 110, h: 26, label: on ? `expert E_${i}` : `E_${i}`, tone: on ? 'orange' : 'ghost', dash: !on, size: on ? 11.5 : 10.5 }));
    }
    F.text({ x: EX, y: 124, text: '8 experts', size: 10, weight: 700, color: '#555' });
    F.text({ x: EX + 64, y: ey(1), text: 'gate = 0:', size: 9.5, color: '#8a8a8a', anchor: 'start', italic: true });
    F.text({ x: EX + 64, y: ey(1) + 13, text: 'not computed', size: 9.5, color: '#8a8a8a', anchor: 'start', italic: true });
    F.mark({ x: exs[3].l - 2, y: ey(3) - 16, text: 'B' });
    // route x to the two picked experts
    F.line([rt.right, [660, Y]]);
    sel.forEach((i) => F.arrow([[660, Y], [660, ey(i)], exs[i].left]));
    F.text({ x: 664, y: Y - 36, text: 'Top-2', size: 10, weight: 700, color: '#a8551c', anchor: 'start' });
    F.shape({ x: 664, y: Y + 34, text: 'x 4096', size: 9.5 });
    // gating weights: dashed line over the top, as in Figure 1
    F.arrow([[rt.cx, rt.t], [rt.cx, 92], [905, 92], [905, ey(3) - 9]], { dash: true, color: 'gray' });
    F.line([[905, 92], [925, 92], [925, ey(6) - 9]], { dash: true, color: 'gray' });
    F.arrow([[925, ey(6) - 22], [925, ey(6) - 9]], { dash: true, color: 'gray' });
    F.text({ x: 640, y: 80, text: 'gating weights', size: 10, color: '#555' });
    F.chip({ x: 726, y: 80, tex: 'G(x)\\in\\mathbb R^{8}' }); F.text({ x: 810, y: 80, text: 'only 2 non-zero', size: 9.5, color: '#777', anchor: 'start' });
    const m3 = times(905, ey(3)), m6 = times(925, ey(6));
    F.arrow([exs[3].right, m3.left]); F.arrow([exs[6].right, m6.left]);
    F.shape({ x: 838, y: ey(3) - 12, text: '4096', size: 9.5 }); F.shape({ x: 838, y: ey(6) - 12, text: '4096', size: 9.5 });
    F.chip({ x: 862, y: ey(3) + 18, tex: 'E_i(x)' });
    const ps = F.plus({ x: 990, y: Y });
    F.arrow([m3.right, [990, ey(3)], ps.top]); F.arrow([m6.right, [990, ey(6)], ps.bottom]);
    F.badge({ x: 960, y: Y - 20, n: 1 });
    const yout = F.cell({ x: 1050, y: Y, w: 30, h: 30, label: 'y', tone: 'plain', strong: true });
    F.arrow([ps.right, yout.left]); F.shape({ x: 1050, y: Y + 26, text: '4096', anchor: 'middle' });
    F.text({ x: 1050, y: Y - 22, text: 'outputs', size: 10, color: '#555' });
    F.badge({ x: 1050, y: Y + 46, n: 4 });
    F.note({ x: 408, y: 438, w: 666, html:
      '<b>Reading the figure.</b> The router scores all 8 experts for this token and keeps the top 2 (K = top_k_experts = 2); y is their weighted sum ' + F.bdg(1) + '. ' +
      'This happens independently for every token and in every one of the 32 layers, so neighbouring tokens may use different experts (p.1, p.3). ' +
      'Parameters: 47B in total (sparse count, all experts), 13B active per token (abstract, p.1). Each expert is a SwiGLU FFN with hidden_dim 14336 (p.3, Table 1).' });

    // ───────── Band 2: zooms ─────────
    F.frame({ x: 10, y: 562, w: 530, h: 226, tone: 'zoom', mark: 'B', title: 'Inside one expert E_i: SwiGLU FFN', src: 'not in the original figure' });
    const ZA = 646, ZB = 716, ZM = 681;
    const xe = F.cell({ x: 44, y: ZM, w: 30, h: 30, label: 'x', tone: 'plain' }); F.shape({ x: 44, y: ZM + 26, text: '4096', anchor: 'middle' });
    const w1 = F.box({ x: 160, y: ZA, w: 92, h: 28, label: 'Linear W1', tone: 'green', size: 11 });
    const w3 = F.box({ x: 160, y: ZB, w: 92, h: 28, label: 'Linear W3', tone: 'green', size: 11 });
    F.line([xe.right, [84, ZM]]); F.arrow([[84, ZM], [84, ZA], w1.left]); F.arrow([[84, ZM], [84, ZB], w3.left]);
    const si = F.box({ x: 280, y: ZA, w: 62, h: 26, label: 'SiLU', tone: 'white', size: 11 });
    F.arrow([w1.right, si.left]); F.shape({ x: 210, y: ZA - 22, text: '14336', size: 9.5, note: 'hidden dim' });
    const hm = times(350, ZM); F.text({ x: 336, y: ZM, text: 'element-wise', size: 9.5, color: '#777', anchor: 'end' });
    F.arrow([si.right, [350, ZA], hm.top]); F.arrow([w3.right, [350, ZB], hm.bottom]); F.shape({ x: 210, y: ZB + 24, text: '14336', size: 9.5 });
    const w2 = F.box({ x: 436, y: ZM, w: 92, h: 28, label: 'Linear W2', tone: 'green', size: 11 });
    F.arrow([hm.right, w2.left]); F.shape({ x: 362, y: ZM + 18, text: '14336', size: 9.5 });
    const eo = F.cell({ x: 512, y: ZM, w: 30, h: 30, label: 'E', tone: 'orange' }); F.arrow([w2.right, eo.left]);
    F.shape({ x: 512, y: ZM + 26, text: '4096', anchor: 'middle' });
    F.text({ x: 26, y: 752, text: 'Each of the 8 experts has its own W1, W2, W3. The paper only says "SwiGLU" (p.3) and hidden dim 14336 (Table 1).', size: 9.5, color: '#555', anchor: 'start' });
    F.text({ x: 26, y: 770, text: '[Added] The SiLU gate and the names W1/W2/W3 are the usual SwiGLU layout, not stated in this paper.', size: 9.5, color: '#8a8a8a', anchor: 'start', italic: true });

    F.frame({ x: 552, y: 562, w: 538, h: 226, tone: 'zoom', mark: 'C', title: 'The router with made-up numbers (n = 8, K = 2)', src: 'not in the original figure' });
    const CX0 = 690, CW = 46, rowsY = [636, 676, 716];
    for (let i = 0; i < 8; i++) F.text({ x: CX0 + CW * i, y: 610, text: 'E_' + i, size: 10, color: '#555' });
    const vals = [
      ['0.3', '-1.2', '0.8', '2.1', '-0.4', '0.1', '1.6', '-0.9'],
      ['−∞', '−∞', '−∞', '2.1', '−∞', '−∞', '1.6', '−∞'],
      ['0', '0', '0', '0.62', '0', '0', '0.38', '0'],
    ];
    const names = ['logits x·W_g', 'Top2(logits)', 'Softmax = G(x)'];
    vals.forEach((r, k) => {
      F.text({ x: 566, y: rowsY[k], text: names[k], size: 10.5, anchor: 'start', weight: 600 });
      r.forEach((v, i) => F.cell({ x: CX0 + CW * i, y: rowsY[k], w: CW, h: 28, label: v, size: 10.5, tone: sel.includes(i) ? 'figBlue' : (k > 0 ? 'ghost' : 'plain') }));
    });
    F.badge({ x: 1060, y: rowsY[0], n: 2 }); F.badge({ x: 1060, y: rowsY[1], n: 3 }); F.badge({ x: 1060, y: rowsY[2], n: 2 });
    F.html({ x: 566, y: 744, anchor: 'l', html: '$y = 0.62\\,E_3(x) + 0.38\\,E_6(x)$ ' + F.bdg(1) + ' &nbsp;— the other 6 experts are skipped.' });
    F.text({ x: 566, y: 772, text: 'Made-up numbers. Softmax over two logits: exp(2.1) / (exp(2.1) + exp(1.6)) = 0.62.', size: 9.5, color: '#8a8a8a', anchor: 'start', italic: true });

    // ───────── Band 3: row comparison ─────────
    F.frame({ x: 10, y: 800, w: 1080, h: 168, title: 'Mistral 7B vs Mixtral 8x7B: MoE layers replace the FFN; Mixtral also has a fully dense 32k context (p.2)', src: 'FFN sub-block only · same step = same column' });
    const C = { inp: 250, norm: 360, rt: 480, ffn: 660, out: 820 };
    const row = (y, name, sub, o) => {
      F.text({ x: 28, y: y - 6, text: name, size: 12, weight: 700, anchor: 'start' });
      F.text({ x: 28, y: y + 10, text: sub, size: 9.5, color: '#777', anchor: 'start' });
      const i = F.cell({ x: C.inp, y, w: 30, h: 28, label: 'x', tone: 'plain' });
      const n = F.box({ x: C.norm, y, w: 86, h: 26, label: 'RMSNorm', tone: 'white', size: 10.5 });
      F.arrow([i.right, n.left]);
      const r = F.box({ x: C.rt, y, w: 86, h: 28, label: 'router', tone: o.ghost ? 'ghost' : 'orange', dash: o.ghost, size: 11 });
      const f = F.box({ x: C.ffn, y, w: 190, h: 30, label: o.ffn, tone: o.tone, size: 11 });
      if (o.ghost) { F.arrow([n.right, [r.l - 8, y], [r.l - 8, y - 22], [r.r + 8, y - 22], [r.r + 8, y], f.left]); }
      else { F.arrow([n.right, r.left]); F.arrow([r.right, f.left]); F.badge({ x: C.rt, y: y - 26, n: 2 }); }
      const out = F.cell({ x: C.out, y, w: 30, h: 28, label: 'y', tone: 'plain' }); F.arrow([f.right, out.left]);
      F.text({ x: 870, y, text: o.params, size: 10.5, anchor: 'start', weight: 600 });
    };
    row(866, 'Mistral 7B', 'dense: every token uses all FFN weights', { ghost: true, ffn: 'one SwiGLU FFN', tone: 'green', params: '7B params, all active (Table 2)' });
    row(930, 'Mixtral 8x7B', 'sparse: 2 of 8 experts per token', { ffn: '8 SwiGLU experts, run 2', tone: 'orange', params: '47B total, 13B active (p.1)' });
    F.badge({ x: C.ffn + 112, y: 910, n: 4 });

    F.legendRow({ x: 14, y: 978, w: 1072, items: [
      F.swatch('orange') + 'router / expert (Figure 1 colour)', F.swatch('figBlue') + 'expert picked for this token', F.swatch('ghost', true) + 'not computed / not used',
      F.swatch('purple') + 'attention', F.swatch('white') + 'RMSNorm ([Added])',
      '<b style="color:#2f5fb3">T×4096</b> tensor shape', '<span class="mk">A</span> zoomed', '<span class="bdg">Eq. n</span> card below'] });
  },
  eqs: [
    { n: 1, title: 'MoE layer output', src: 'p.2 Sec 2.1', tex: '\\sum_{i=0}^{n-1} G(x)_i\\cdot E_i(x)', where: 'Figure 1 ⊕ before outputs · zoom C, last line', desc: 'Weighted sum of expert outputs. n = 8 experts; experts whose gate is zero are not computed.' },
    { n: 2, title: 'Gating network', src: 'p.2 Sec 2.1', tex: 'G(x) := \\mathrm{Softmax}(\\mathrm{TopK}(x\\cdot W_g))', where: 'router in Figure 1 · zoom C rows 1 and 3 · router in the Mixtral row', desc: 'A linear layer gives one logit per expert; softmax is taken only over the top-K logits. G(x) is an 8-dim vector.' },
    { n: 3, title: 'Top-K masking', src: 'p.2 Sec 2.1', tex: '(\\mathrm{TopK}(\\ell))_i := \\begin{cases}\\ell_i & \\text{if } \\ell_i \\text{ is among the top-}K \\text{ coordinates of } \\ell\\in\\mathbb R^{n}\\\\ -\\infty & \\text{otherwise}\\end{cases}', where: 'router · zoom C row 2', desc: 'Setting the other logits to −∞ makes their softmax weight exactly 0. K = 2 in Mixtral; K sets the active parameter count.' },
    { n: 4, title: 'Mixtral MoE block (K = 2, SwiGLU experts)', src: 'p.3 Sec 2.1', tex: 'y = \\sum_{i=0}^{n-1} \\mathrm{Softmax}(\\mathrm{Top2}(x\\cdot W_g))_i\\cdot \\mathrm{SwiGLU}_i(x)', where: 'MoE layer in the decoder stack · outputs in Figure 1 · Mixtral row', desc: 'Replaces every FFN sub-block of the transformer, applied independently per token. Each token goes through two SwiGLU sub-blocks with different weights.' },
    { n: 5, title: 'Repetition rate if experts were random', src: 'p.8 Table 5 caption', tex: '\\tfrac{1}{8}=12.5\\%\\ \\text{(first choice)},\\qquad 1-\\tfrac{6}{8}\\cdot\\tfrac{5}{7}\\approx 46\\%\\ \\text{(first or second choice)}', where: 'Not in the figure — routing-analysis baseline (Sec 5), not part of the model', desc: 'Baseline for how often token i and i+1 share an expert. Measured rates at layers 15 and 31 are above it, except DM Mathematics at layer 31, first or second choice (44.5%, Table 5).' },
  ],
});
