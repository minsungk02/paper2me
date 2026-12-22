// 가상 모델 EchoMatch (소리 ↔ 문장 이중 encoder). 실제 논문이 아니라 부품 사용법을 보여 주려고 만든 예시다 (paper2arch 예시, 영어).
//   띠 1 = 학습 (양쪽 encoder → 유사도 행렬 → loss)   띠 2 = 확대 A(encoder 안쪽) · B(loss를 숫자로)   띠 3 = 같은 encoder를 쓰는 두 방식의 줄 정렬 비교
// Figure가 이미 (1)(2)를 쓴다고 보고 식 배지는 "Eq. n"으로 구분한다 (badgePrefix). 색: 보라 = sentence, 초록 = sound, 파랑 = 정답 쌍, 주황 = 원본 Figure에 없던 단계.
PaperFig.render({
  lang: 'en',
  title: 'EchoMatch Architecture',
  subtitle: 'A made-up dual-encoder model (example sheet, not a real paper) · read from top to bottom: training → zoom A and B → two ways to use the encoders · Bold blue = tensor shape, batch size n is shown because the n×n matrix is the point of the model',
  eqTitle: 'Every equation, matched to the black "Eq. n" badges in the figure',
  W: 1100, H: 934, badgePrefix: 'Eq. ',
  draw(F) {
    const { mk, G } = F;
    const TXT = 'figPurple', SND = 'figGreen';
    // 지역 helper: 소리 스펙트로그램 그림 (라이브러리에 없는 모양은 이렇게 fig.js 안에서 만든다). x,y = 왼쪽 위.
    const spec = (x, y, w, h, n = 1) => {
      for (let k = n - 1; k >= 0; k--) mk('rect', { x: x + k * 5, y: y + k * 5, width: w, height: h, fill: '#fff', stroke: '#555', 'stroke-width': 1 }, G.box);
      const m = Math.floor((w - 8) / 6);
      for (let i = 0; i < m; i++) {
        const bh = (h - 10) * (0.25 + 0.7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)));
        mk('rect', { x: x + 5 + i * 6, y: y + h - 5 - bh, width: 4, height: bh, fill: F.TONE[SND].stroke }, G.box);
      }
      return F.anchors(x + w / 2, y + h / 2, w, h);
    };

    // ───────── 띠 1: 학습 ─────────
    F.frame({ x: 10, y: 10, w: 1080, h: 352, title: '(1) Training: match n sound clips with n sentences' });
    const Y = 186;
    const clip = spec(28, Y - 28, 70, 56, 4);
    F.text({ x: 70, y: Y + 58, text: 'n sound clips', size: 10.5 });
    const ae = F.trap({ x: 222, y: Y, w: 80, hl: 112, hr: 68, label: 'Audio\nencoder', tone: SND });
    F.arrow([[clip.r + 16, Y], ae.left]); F.shape({ x: 148, y: Y - 12, text: 'n×64×100', anchor: 'middle', size: 9.5 });
    F.mark({ x: ae.l + 6, y: Y - 62, text: 'A' }); F.badge({ x: ae.cx + 14, y: Y - 62, n: 1 });
    const al = F.step({ x: 336, y: Y, w: 62, label: 'Linear', sub: '768 → 512' });
    F.arrow([ae.right, al.left]); F.shape({ x: 284, y: Y - 12, text: 'n×768', anchor: 'middle', size: 9.5 });
    const an = F.step({ x: 414, y: Y, w: 62, label: 'L2 norm', sub: 'length 1' });
    F.arrow([al.right, an.left]); F.badge({ x: 375, y: Y - 30, n: 2 });
    const MX = 520, MY = 116, CW = 56, CH = 35, n4 = ['_1', '_2', '_3', '_n'];
    const rows = F.cells({ x: 492, y: MY + CH / 2, w: 40, h: CH, labels: n4.map((i) => 'a' + i), dir: 'col', tone: SND });
    F.arrow([an.right, [rows.l, Y]]);
    const cols = F.cells({ x: MX + CW / 2, y: 90, w: CW, h: 32, labels: n4.map((i) => 's' + i), tone: TXT });
    const mat = F.matrix({ x: MX, y: MY, cw: CW, ch: CH, labels: n4.map((i) => n4.map((j) => `a${i}·s${j}`)) });
    F.chip({ x: rows.cx, y: MY - 16, tex: '\\mathbf a' }); F.shape({ x: rows.cx, y: rows.b + 12, text: 'n×512', anchor: 'middle', size: 9.5 });
    F.text({ x: mat.cx, y: 62, text: 'similarity of every clip with every sentence', size: 10.5 });

    const card = F.cards({ x: 982, y: Y - 22, w: 84, h: 44, text: 'rain on a\ntin roof', n: 4 });
    F.text({ x: 1030, y: Y + 58, text: 'n sentences', size: 10.5 });
    const te = F.trap({ x: 880, y: Y, w: 80, hl: 68, hr: 112, label: 'Text\nencoder', tone: TXT });
    F.arrow([card.left, te.right]); F.shape({ x: 951, y: Y - 12, text: 'n×(≤32 ids)', anchor: 'middle', size: 9.5 });
    F.badge({ x: te.cx - 14, y: Y - 62, n: 1 });
    const tl = F.step({ x: 794, y: Y, w: 62, label: 'Linear', sub: '512 → 512' });
    F.arrow([te.left, tl.right]);
    const tn = F.step({ x: 794, y: 90, w: 62, label: 'L2 norm' });
    F.arrow([tl.top, tn.bottom]); F.badge({ x: 822, y: 132, n: 2 });
    F.arrow([tn.left, cols.right]); F.chip({ x: 754, y: 72, tex: '\\mathbf s' }); F.shape({ x: 830, y: 90, text: 'n×512' });

    const loss = F.box({ x: mat.cx, y: 318, w: 196, h: 34, label: 'Symmetric cross-entropy', sub: 'rows and columns of the matrix', tone: 'yellow', size: 11.5 });
    F.arrow([mat.bottom, loss.top]); F.shape({ x: mat.cx + 6, y: 279, text: 'n×n', note: '× 1/τ, learned scale' });
    F.badge({ x: mat.cx - 26, y: 279, n: 3 }); F.badge({ x: loss.l - 28, y: 318, n: 4 }); F.mark({ x: mat.r + 16, y: mat.b - 14, text: 'B' });
    const gt = F.box({ x: 880, y: 318, w: 176, h: 34, label: 'Correct pairs', sub: 'the diagonal: clip i ↔ sentence i', tone: 'gray', size: 11.5 });
    F.arrow([loss.right, gt.left], { head: 'both' });
    F.pill({ x: 28, y: 318, tone: 'tunable' }); F.text({ x: 90, y: 318, text: 'both encoders, both Linear layers and τ', size: 10.5, anchor: 'start' });

    // ───────── 띠 2: 확대 ─────────
    F.frame({ x: 10, y: 374, w: 530, h: 226, tone: 'zoom', mark: 'A', title: 'Inside the audio encoder', src: 'not in the original figure' });
    const Z = 486;
    const s1 = spec(26, Z - 28, 70, 56); F.text({ x: 61, y: Z + 42, text: 'one clip', size: 10.5 }); F.shape({ x: 61, y: Z - 40, text: '64×100', anchor: 'middle' });
    const pt = F.step({ x: 152, y: Z, w: 66, h: 34, label: 'Patches\n8×10', size: 10.5 }); F.arrow([s1.right, pt.left]);
    const tk = F.tokens({ x: 210, y: Z, n: 5, color: '#7cc06a' }); F.arrow([pt.right, tk.left]); F.shape({ x: tk.cx, y: Z - 18, text: '80×768', anchor: 'middle' });
    F.text({ x: tk.cx, y: Z + 18, text: '80 tokens', size: 9.5, color: '#777' });
    const tr = F.box({ x: 340, y: Z, w: 96, h: 44, label: 'Transformer', sub: '6 layers · 12 heads', tone: 'purple', size: 11.5 }); F.arrow([tk.right, tr.left]);
    F.shape({ x: tr.cx, y: Z + 34, text: 'attention map 80×80', kind: 'est', anchor: 'middle', size: 9.5 });
    const mp = F.step({ x: 440, y: Z, w: 56, h: 34, label: 'Mean\npool', size: 10.5 }); F.arrow([tr.right, mp.left]);
    const hv = F.cell({ x: 508, y: Z, w: 28, h: 30, label: 'h', tone: SND, strong: true }); F.arrow([mp.right, hv.left]); F.shape({ x: 508, y: Z + 27, text: '768', anchor: 'middle' });
    F.text({ x: 26, y: 562, text: '80 tokens = (64 ÷ 8) × (100 ÷ 10). The clip becomes one vector h only at the mean pool.', size: 10, color: '#555', anchor: 'start' });
    F.text({ x: 26, y: 580, text: 'Grey italics = estimated, not stated in the paper.', size: 9.5, color: '#8a8a8a', anchor: 'start', italic: true });

    F.frame({ x: 552, y: 374, w: 538, h: 226, tone: 'zoom', mark: 'B', title: 'The loss with made-up numbers (n = 3, 1/τ = 4)' });
    const T = 446, cw = 44, ch = 30;
    F.text({ x: 636, y: T - 16, text: 'similarity', size: 10.5 }); const n1 = F.numTable({ x: 570, y: T, cw, ch, rows: [['0.8', '0.2', '0.0'], ['0.1', '0.7', '0.3'], ['0.2', '0.1', '0.9']] });
    F.text({ x: 834, y: T - 16, text: 'softmax over each row', size: 10.5 }); const n2 = F.numTable({ x: 768, y: T, cw, ch, rows: [['0.884', '0.080', '0.036'], ['0.070', '0.774', '0.156'], ['0.055', '0.037', '0.908']], size: 10 });
    F.arrow([n1.right, n2.left]); F.text({ x: 735, y: n1.cy - 11, text: '×4, softmax', size: 9.5, color: '#555' }); F.badge({ x: 735, y: n1.cy + 15, n: 3 });
    F.text({ x: 938, y: T - 16, text: '−log', size: 10.5 }); ['0.124', '0.257', '0.097'].forEach((v, i) => F.text({ x: 938, y: T + ch * i + ch / 2, text: v, size: 10.5, weight: 600 }));
    const ls = F.box({ x: 1028, y: n1.cy, w: 98, h: 50, label: '(0.159 + 0.152) / 2\n= 0.156', tone: 'yellow', size: 10 }); F.arrow([[958, n1.cy], ls.left]); F.badge({ x: 1028, y: n1.cy - 38, n: 4 });
    F.text({ x: 570, y: 562, text: 'Row mean 0.159. The same steps over columns give 0.152. The loss is their average.', size: 10, color: '#555', anchor: 'start' });
    F.text({ x: 570, y: 580, text: 'Training pushes the blue diagonal up and everything else in its row and column down.', size: 10, color: '#555', anchor: 'start' });

    // ───────── 띠 3: 줄 정렬 비교 (같은 단계 = 같은 열, 안 쓰는 단계 = 점선) ─────────
    F.frame({ x: 10, y: 612, w: 1080, h: 268, title: '(2) Two ways to use the trained encoders', src: 'same step = same column' });
    const C = { inp: 74, enc: 210, vec: 322, lin: 430, emb: 548, w: 742, out: 968 };
    const row = (y, name, sub, o) => {
      F.text({ x: 28, y: y - 48, text: name, size: 12, weight: 700, anchor: 'start', color: F.TONE[o.tone].ink }); F.text({ x: 28 + name.length * 7.2, y: y - 48, text: sub, size: 10, color: '#777', anchor: 'start' });
      const i = o.input(y); const e = F.trap({ x: C.enc, y, w: 74, hl: 70, hr: 46, label: o.enc, tone: o.tone, size: 11 });
      F.arrow([i.right, e.left]); F.pill({ x: C.enc - 22, y: y + 46, tone: 'frozen' });
      const v = F.cell({ x: C.vec, y, w: 44, h: 32, label: 'h', tone: o.tone }); F.arrow([e.right, v.left]); F.shape({ x: C.vec, y: y + 27, text: o.hdim, anchor: 'middle' });
      const l = F.step({ x: C.lin, y, w: 92, label: 'Linear + L2', ghost: o.ghost }); const m = F.cell({ x: C.emb, y, w: 44, h: 32, label: o.ghost ? '' : 's', tone: o.ghost ? 'ghost' : o.tone });
      if (o.ghost) { F.arrow([v.top, [C.vec, y - 30], [632, y - 30], [632, y], [C.w - 88, y]]); F.text({ x: C.lin, y: y + 26, text: 'not used here', size: 9.5, color: '#8a8a8a' }); }
      else { F.arrow([v.right, l.left]); F.arrow([l.right, m.left]); F.arrow([m.right, [C.w - 88, y]]); F.shape({ x: C.emb, y: y + 27, text: '512', anchor: 'middle' }); }
    };
    const y1 = 704, y2 = 818;
    row(y1, 'Search by sentence', 'no labels, nothing is trained', { tone: TXT, enc: 'Text\nencoder', hdim: '512', input: (y) => F.box({ x: C.inp, y, w: 96, h: 32, label: '“a dog barking”', tone: 'plain', size: 10.5 }) });
    const bank = F.cells({ x: C.w - 66, y: y1, w: 44, h: 32, labels: ['a_1', 'a_2', '…', 'a_M'], tone: SND, hit: 1 });
    F.text({ x: C.w, y: y1 - 27, text: 'stored clip vectors', size: 10 }); F.shape({ x: C.w, y: y1 + 27, text: 'M×512', anchor: 'middle' });
    const o1 = F.box({ x: C.out, y: y1, w: 130, h: 34, label: 'Most similar clip', sub: 'argmax of the dot products', tone: 'yellow', size: 11 }); F.arrow([bank.right, o1.left]); F.badge({ x: 866, y: y1 - 14, n: 5 });
    row(y2, 'Linear probe', 'labels needed, only W is trained', { tone: SND, enc: 'Audio\nencoder', hdim: '768', ghost: true, input: (y) => spec(C.inp - 35, y - 22, 70, 44) });
    const wts = F.cells({ x: C.w - 66, y: y2, w: 44, h: 32, labels: ['w_1', 'w_2', '…', 'w_K'], tone: 'figOrange' });
    F.pill({ x: wts.r - 45, y: y2 - 27, tone: 'tunable' }); F.text({ x: wts.l + 4, y: y2 - 27, text: 'class weights W', size: 10, anchor: 'start' }); F.shape({ x: C.w, y: y2 + 27, text: 'K×768', anchor: 'middle' });
    const o2 = F.box({ x: C.out, y: y2, w: 130, h: 34, label: 'Class probabilities', sub: 'softmax over K classes', tone: 'yellow', size: 11 }); F.arrow([wts.right, o2.left]); F.badge({ x: 866, y: y2 - 14, n: 6 });

    F.legendRow({ x: 14, y: 890, w: 1072, items: [F.swatch(SND) + 'sound', F.swatch(TXT) + 'sentence', F.swatch('figBlue') + 'correct pair / best match', F.swatch('figOrange') + 'not in the original figure or added layer', F.swatch('ghost', true) + 'not used in this row',
      '<b style="color:#2f5fb3">n×512</b> tensor shape', '<span class="mk">A</span> zoomed below', '<span class="bdg">Eq. n</span> card below'] });
  },
  eqs: [
    { n: 1, title: 'Encoders', src: 'made up', tex: '\\mathbf h^a_i=f_a(x_i),\\qquad \\mathbf h^s_j=f_s(t_j)', where: '(1) both encoders', desc: 'A clip becomes a 768-d vector and a sentence a 512-d vector.' },
    { n: 2, title: 'Shared space', src: 'made up', tex: '\\mathbf a_i=\\frac{W_a\\mathbf h^a_i}{\\lVert W_a\\mathbf h^a_i\\rVert_2},\\qquad \\mathbf s_j=\\frac{W_s\\mathbf h^s_j}{\\lVert W_s\\mathbf h^s_j\\rVert_2}', where: '(1) Linear → L2 norm', desc: 'Both vectors end up with 512 numbers and length 1, so their dot product is the cosine similarity.' },
    { n: 3, title: 'Scaled similarity', src: 'made up', tex: 'S_{ij}=\\mathbf a_i^{\\top}\\mathbf s_j/\\tau', where: '(1) n×n matrix · zoom B, ×4', desc: 'A smaller τ makes the softmax sharper.' },
    { n: 4, title: 'Symmetric loss', src: 'made up', tex: '\\mathcal L=-\\frac{1}{2n}\\sum_{i=1}^{n}\\Big(\\log\\frac{e^{S_{ii}}}{\\sum_j e^{S_{ij}}}+\\log\\frac{e^{S_{ii}}}{\\sum_j e^{S_{ji}}}\\Big)', where: '(1) Symmetric cross-entropy · zoom B', desc: 'First term: pick the right sentence for a clip. Second term: pick the right clip for a sentence.' },
    { n: 5, title: 'Search', src: 'made up', tex: 'm^{*}=\\arg\\max_{m\\in\\{1..M\\}}\\ \\mathbf a_m^{\\top}\\mathbf s', where: '(2) first row, last step', desc: 'Clip vectors are computed once and stored. Each query only needs the text encoder.' },
    { n: 6, title: 'Linear probe', src: 'made up', tex: 'p=\\mathrm{softmax}(W\\mathbf h^a+\\mathbf b),\\qquad W\\in\\mathbb R^{K\\times 768}', where: '(2) second row, last step', desc: 'Uses h before the Linear layer, so the shared space is skipped.' },
  ],
});
