// Mixtral 8x7B 구조 + 식 대응 시트 (paper2arch, 한국어).
// 원작: Jiang et al., "Mixtral of Experts", https://arxiv.org/abs/2401.04088 (v1, 2024-01-08).
//       CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Figure 1을 바탕으로 다시 그리고 shape · 확대 · 한국어 설명을 더했다.
// 근거: arXiv v1 p.2 Fig.1 · Sec 2 · Sec 2.1 · Table 1, p.3 Sec 2.1 끝 식. 논문에 번호 식이 없어 "식 n"은 이 시트용 번호다.
//   띠 1 = Figure 1 (MoE layer, 토큰 하나)   띠 2 = 확대 가(router 안쪽, 가상 숫자) · 나(expert 하나 = SwiGLU)   띠 3 = 전체 모델에서 MoE layer의 자리
// 색: 원본 Figure 1은 router · expert 모두 주황이다. 이 시트는 주황을 "원본에 없던 단계"에 쓰므로 역할 색으로 바꿨다 (노랑 = router, 초록 = expert, 회색 점선 = gating weights, 파랑 = 고른 2개).
PaperFig.render({
  title: 'Mixtral 8x7B Architecture',
  subtitle: 'Mixtral of Experts (arXiv 2401.04088v1) · Figure 1 바탕 · shape는 배치 제외 · 토큰 하나 = 4096 (dim), 문장 전체 = N×4096 (N ≤ 32768) · 숫자는 Table 1 (p.2) 값 · 파랑 굵게 = 논문 근거, 회색 기울임 = 추정 · 주황 = 그림 원본에 없던 단계 · 논문에 번호 식이 없어 검정 배지 "식 n"은 이 시트용 번호',
  eqTitle: '논문 본문의 모든 식 (번호는 이 시트용) — 그림 속 검정 "식 n" 배지와 대응',
  W: 1100, H: 1040, badgePrefix: '식 ',
  draw(F) {
    const { mk, G, addText } = F;
    const GR = '#8a8a8a';
    // 지역 helper: 곱하기 노드 (가중치 × expert 출력). 라이브러리에는 ⊕만 있다.
    const mul = (x, y, sym = '×', r = 9) => {
      mk('circle', { cx: x, cy: y, r, fill: '#fff', stroke: '#333', 'stroke-width': 1.3 }, G.box);
      addText(G.box, x, y, sym, { size: 12, weight: 700 });
      return F.anchors(x, y, 2 * r, 2 * r);
    };

    // ───────── 띠 1: Figure 1 다시 그리기 (토큰 하나) ─────────
    F.frame({ x: 10, y: 10, w: 1080, h: 300, title: 'Mixture of Experts Layer — Figure 1 다시 그리기 (토큰 하나 기준)', src: 'arXiv v1 p.2 Fig.1 · Sec 2.1' });
    const Y = 170;
    F.text({ x: 70, y: Y - 34, text: 'inputs', size: 10.5, color: '#555' }).setAttribute('font-family', F.MONO);
    const xin = F.cell({ x: 70, y: Y, w: 30, h: 30, label: 'x', tone: 'plain', strong: true });
    F.shape({ x: 70, y: Y + 28, text: '4096', note: 'dim', anchor: 'middle' });
    const rt = F.box({ x: 210, y: Y, w: 104, h: 42, label: 'router', sub: 'x·W_g → Top2 → Softmax', tone: 'yellow', size: 12.5 });
    F.arrow([xin.right, rt.left]); F.shape({ x: 122, y: Y - 11, text: '4096', anchor: 'middle' });
    F.mark({ x: rt.l + 4, y: rt.t - 4, text: '가' }); F.badge({ x: rt.cx + 30, y: rt.t - 12, n: '2,3' });
    F.chip({ x: 210, y: Y + 44, tex: 'W_g\\in\\mathbb R^{4096\\times 8}' });

    // expert 8개 (원본의 겹친 카드를 한 줄로 펼침). 고른 2개 = 초록, 나머지 = 점선 유령
    const EX = 470, E0 = 92, EP = 25, pick = [2, 5];
    F.html({ x: EX, y: 72, html: 'expert 8개 (num_experts) · 각각 SwiGLU FFN', style: 'font-size:10px;color:#555' });
    const ex = [];
    for (let i = 0; i < 8; i++) {
      const y = E0 + EP * i;
      ex[i] = pick.includes(i)
        ? F.box({ x: EX, y, w: 124, h: 21, label: `expert E_${i}`, tone: 'green', size: 11, r: 5 })
        : F.step({ x: EX, y, w: 124, h: 21, label: `expert E_${i}`, size: 10.5, ghost: true });
    }
    F.mark({ x: EX + 76, y: E0 + EP * 5, text: '나' });
    F.text({ x: 300, y: 112, text: '나머지 6개 expert는\n계산하지 않는다 (gate = 0)', size: 9.5, color: GR });

    // router → 고른 2개에만 x 전달
    const BX = 384;
    F.line([rt.right, [BX, Y]]); F.shape({ x: 320, y: Y - 11, text: '4096', note: 'x 그대로', anchor: 'middle' });
    F.line([[BX, ex[2].cy], [BX, ex[5].cy]]);
    F.arrow([[BX, ex[2].cy], ex[2].left]); F.arrow([[BX, ex[5].cy], ex[5].left]);

    // gating weights (원본은 검은 점선, 여기서는 회색 점선): 위로 E_2 가중치, 아래로 E_5 가중치
    const MX = 650, ma = mul(MX, ex[2].cy), mb = mul(MX, ex[5].cy);
    F.arrow([rt.top, [210, 50], [MX, 50], ma.top], { color: 'gray', dash: true });
    F.arrow([rt.bottom, [210, 292], [MX, 292], mb.bottom], { color: 'gray', dash: true });
    F.text({ x: 476, y: 41, text: 'gating weights', size: 10, color: '#555', anchor: 'start' }).setAttribute('font-family', F.MONO);
    F.shape({ x: 574, y: 41, text: '8', note: 'G(x): 6칸이 0, 2칸만 남음' });
    F.chip({ x: MX + 8, y: 90, tex: 'G(x)_2=0.62', anchor: 'l' });
    F.chip({ x: MX + 8, y: 272, tex: 'G(x)_5=0.38', anchor: 'l' });
    F.text({ x: MX + 60, y: 108, text: '(가상 숫자, 아래 가)', size: 9.5, color: GR });

    F.arrow([ex[2].right, ma.left]); F.shape({ x: 591, y: ex[2].cy - 10, text: '4096', anchor: 'middle' });
    F.arrow([ex[5].right, mb.left]); F.shape({ x: 591, y: ex[5].cy - 10, text: '4096', anchor: 'middle' });
    F.chip({ x: 591, y: ex[2].cy + 14, tex: 'E_2(x)' }); F.chip({ x: 591, y: ex[5].cy + 14, tex: 'E_5(x)' });
    const sum = mul(770, Y, '+', 10);
    F.arrow([ma.right, [770, ma.cy], sum.top]); F.arrow([mb.right, [770, mb.cy], sum.bottom]);
    F.badge({ x: 812, y: Y - 18, n: '1,4' });
    const out = F.cell({ x: 880, y: Y, w: 30, h: 30, label: 'y', tone: 'plain', strong: true });
    F.arrow([sum.right, out.left]); F.shape({ x: 822, y: Y + 14, text: '4096', anchor: 'middle' });
    F.text({ x: 880, y: Y - 34, text: 'outputs', size: 10.5, color: '#555' }).setAttribute('font-family', F.MONO);
    F.note({
      x: 920, y: 58, w: 158,
      html: '<span class="ttl">원본과 같은 것</span><br>router · expert 더미 · 점선 gating weights · ⊕<br>' +
        '<span class="ttl">더한 것</span><br>shape, 8개를 펼친 줄, 가중치 곱 ×, 아래로 도는 점선 (원본은 위쪽 한 줄이 둘로 갈라짐). 고른 $E_2$·$E_5$는 예시 (토큰마다·층마다 새로 고름, p.1)',
    });

    // ───────── 띠 2: 확대 가 · 나 ─────────
    F.frame({ x: 10, y: 322, w: 600, h: 270, tone: 'zoom', mark: '가', title: 'router 안쪽 — 가상 숫자 (n = 8, K = 2)', src: 'p.2 Sec 2.1' });
    const CX0 = 172, CW = 50, CH = 26, R1 = 396, R2 = 446, R3 = 496;
    for (let i = 0; i < 8; i++) F.text({ x: CX0 + CW * i, y: 370, text: `i=${i}`, size: 9.5, color: GR });
    const rowCells = (y, vals, toneOf) => vals.forEach((v, i) => F.cell({ x: CX0 + CW * i, y, w: CW, h: CH, label: v, tone: toneOf(i), size: 10.5, strong: pick.includes(i) && toneOf(i) !== 'plain' }));
    const isPick = (i) => (pick.includes(i) ? 'figBlue' : 'plain');
    rowCells(R1, ['0.3', '−1.2', '2.1', '0.5', '−0.4', '1.6', '−0.9', '0.2'], () => 'plain');
    rowCells(R2, ['−∞', '−∞', '2.1', '−∞', '−∞', '1.6', '−∞', '−∞'], isPick);
    rowCells(R3, ['0', '0', '0.62', '0', '0', '0.38', '0', '0'], isPick);
    const lab = (y, a, b) => { F.text({ x: 24, y: y - 6, text: a, size: 10.5, weight: 700, anchor: 'start' }); F.text({ x: 24, y: y + 8, text: b, size: 9.5, color: '#666', anchor: 'start' }); };
    lab(R1, 'ℓ = x·W_g', '로짓 8개'); lab(R2, 'TopK(ℓ)', '큰 2개 외 −∞'); lab(R3, 'Softmax', '= G(x)');
    const RX = CX0 + CW * 7 + CW / 2 + 14;
    F.arrow([[RX, R1 + 13], [RX, R2 - 13]]); F.arrow([[RX, R2 + 13], [RX, R3 - 13]]);
    F.badge({ x: RX + 26, y: R1 + 25, n: 3 }); F.badge({ x: RX + 26, y: R2 + 25, n: 2 });
    F.shape({ x: RX + 8, y: R1, text: '8' }); F.shape({ x: RX + 8, y: R3, text: '8' });
    F.text({ x: 24, y: 534, text: '0.62 = e^{2.1} / (e^{2.1} + e^{1.6}),  −∞ 칸은 softmax 뒤 정확히 0', size: 10, color: '#555', anchor: 'start' });
    F.html({ x: 24, y: 548, anchor: 'tl', w: 500, html: '$y=0.62\\,E_2(x)+0.38\\,E_5(x)$ → expert 8개 중 2개만 계산 ' + F.bdg('1,4') });
    F.text({ x: 24, y: 580, text: '가중치 0인 expert는 계산을 건너뛸 수 있다 (p.2). K를 고정하고 n을 늘리면 계산량은 그대로, parameter만 는다 (p.3)', size: 9.5, color: GR, anchor: 'start' });

    F.frame({ x: 622, y: 322, w: 468, h: 270, tone: 'zoom', mark: '나', title: 'expert 하나 = SwiGLU FFN', src: 'p.3 Sec 2.1 · Table 1' });
    const ZY = 452;
    const xe = F.cell({ x: 650, y: ZY, w: 26, h: 28, label: 'x', tone: 'plain' }); F.shape({ x: 650, y: ZY + 26, text: '4096', anchor: 'middle' });
    const w1 = F.step({ x: 752, y: ZY - 42, w: 64, h: 28, label: 'W_1' }), w3 = F.step({ x: 752, y: ZY + 42, w: 64, h: 28, label: 'W_3' });
    F.line([xe.right, [690, ZY]]); F.line([[690, w1.cy], [690, w3.cy]]); F.arrow([[690, w1.cy], w1.left]); F.arrow([[690, w3.cy], w3.left]);
    const si = F.step({ x: 850, y: w1.cy, w: 56, h: 28, label: 'SiLU' }); F.arrow([w1.right, si.left]);
    F.shape({ x: 801, y: w1.cy - 24, text: '14336', note: 'Table 1', anchor: 'middle' });
    const od = mul(920, ZY, '⊙'); F.text({ x: 906, y: ZY, text: '원소곱', size: 9.5, color: '#555', anchor: 'end' });
    F.arrow([si.right, [920, si.cy], od.top]); F.arrow([w3.right, [920, w3.cy], od.bottom]);
    F.shape({ x: 836, y: w3.cy - 12, text: '14336', anchor: 'middle' });
    const w2 = F.step({ x: 1000, y: ZY, w: 64, h: 28, label: 'W_2' }); F.arrow([od.right, w2.left]); F.shape({ x: 948, y: ZY - 13, text: '14336', anchor: 'middle', size: 9.5 });
    F.arrow([w2.bottom, [1000, 512]]); F.shape({ x: 1006, y: 506, text: '4096', note: 'E_i(x)' });
    F.badge({ x: 1046, y: ZY - 30, n: 4 });
    F.html({ x: 636, y: 540, anchor: 'tl', w: 440, style: 'font-size:9.5px;color:#555;line-height:1.5', html: '논문: expert = SwiGLU, hidden_dim 14336 (Table 1). 행렬 3개 · SiLU 구조는<br>SwiGLU의 일반 정의 [보충 설명] (주황 = 이 논문에 없음)' });
    F.text({ x: 636, y: 578, text: '[보충 설명] expert 하나 ≈ 3 × 4096 × 14336 ≈ 1.76억 parameter', size: 9.5, color: GR, anchor: 'start', italic: true });

    // ───────── 띠 3: 전체 모델 속 자리 ─────────
    F.frame({ x: 10, y: 604, w: 1080, h: 236, title: 'Mixtral 전체에서 MoE layer의 자리 (그림 원본에 없던 단계)', src: 'p.1 Sec 1 · p.2 Sec 2 · Table 1 · p.3' });
    const S = 772;
    const tok = F.cards({ x: 26, y: S - 18, w: 80, h: 34, text: 'def forw', n: 3 });
    F.shape({ x: 72, y: S + 36, text: 'N개 id (각 < 32000)', anchor: 'middle', size: 9.5 });
    const emb = F.step({ x: 190, y: S, w: 84, h: 32, label: 'Embedding', sub: '32000 → 4096' });
    F.arrow([tok.right.map((v, k) => (k ? v : v + 10)), emb.left]);
    F.group({ x: 280, y: 640, w: 594, h: 170, color: '#5a9a4a' });
    F.html({ x: 292, y: 656, anchor: 'l', html: 'decoder layer ×32 (n_layers)', style: 'font-size:10.5px;font-weight:700;color:#3f7030' });
    F.line([emb.right, [292, S]]); F.shape({ x: 254, y: S + 14, text: 'N×4096', anchor: 'middle', size: 9.5 });
    const at = F.box({ x: 420, y: 700, w: 190, h: 42, label: 'Self-attention (causal)', sub: 'query head 32 · kv head 8 · head 차원 128', tone: 'purple', size: 11.5 });
    const p1 = F.plus({ x: 560, y: S });
    F.line([[292, S], p1.left]); F.arrow([[308, S], [308, at.cy], at.left]); F.arrow([at.right, [560, at.cy], p1.top]);
    F.text({ x: 420, y: 734, text: '앞 토큰 최대 32768개까지 (fully dense, p.2)', size: 9.5, color: '#555' });
    F.shape({ x: 420, y: 748, text: '[해석] kv head 1개를 query head 4개가 같이 씀', kind: 'est', anchor: 'middle', size: 9.5 });
    const moe = F.box({ x: 712, y: 700, w: 170, h: 42, label: 'MoE layer (위 Figure 1)', sub: 'FFN 자리를 대신함 · 토큰마다 따로', tone: 'green', size: 11.5 });
    const p2 = F.plus({ x: 848, y: S });
    F.line([p1.right, p2.left]); F.arrow([[596, S], [596, moe.cy], moe.left]); F.arrow([moe.right, [848, moe.cy], p2.top]);
    F.shape({ x: 610, y: S - 12, text: 'N×4096', size: 9.5 }); F.badge({ x: 812, y: 668, n: 4 });
    F.text({ x: 712, y: 736, text: '모든 층의 FFN을 바꿈 (GShard는 한 층 걸러, p.3)', size: 9.5, color: '#555' });
    F.shape({ x: 490, y: S + 22, text: 'residual (+) · causal = 일반 Transformer decoder 구성 [31], 이 논문에 직접 적혀 있지 않음', kind: 'est', size: 9.5, anchor: 'middle' });
    const lm = F.step({ x: 960, y: S, w: 84, h: 32, label: '출력 Linear', sub: '4096 → 32000' });
    F.arrow([p2.right, lm.left]); F.shape({ x: 896, y: S - 12, text: 'N×4096', anchor: 'middle', size: 9.5 });
    F.arrow([lm.right, [1076, S]]); F.shape({ x: 1040, y: S - 30, text: 'N×32000', anchor: 'middle', size: 9.5 });
    F.text({ x: 1040, y: S - 16, text: '다음 토큰', size: 9.5, color: '#555' });
    F.note({
      x: 26, y: 652, w: 232,
      html: 'Mixtral = Mistral 7B [18]와 같은 구조 + 두 가지 차이 (p.2 Sec 2):<br>① 32k 토큰 문맥을 fully dense로 지원<br>② FFN → MoE layer. 정규화 · 위치 인코딩 등은 이 논문에 적혀 있지 않다',
    });

    // ───────── 띠 4: parameter 수 ─────────
    F.frame({ x: 10, y: 852, w: 1080, h: 128, title: '왜 47B인데 13B만 쓰나 — Table 1로 세어 보기', src: '[보충 설명] 계산 · 논문 값은 p.1 Abstract' });
    const TD = 'padding:2px 8px;border-bottom:1px solid #e3d7c8;text-align:right;';
    const tr = (a, b, c) => `<tr><td style="${TD}text-align:left">${a}</td><td style="${TD}">${b}</td><td style="${TD}">${c}</td></tr>`;
    F.html({
      x: 26, y: 884, anchor: 'tl', w: 640, cls: 'cmp',
      html: '<table style="border-collapse:collapse;width:100%;font-size:10px;line-height:1.35;color:#333">' +
        `<tr><th style="${TD}text-align:left">부분 (32층 합)</th><th style="${TD}">전체 (sparse)</th><th style="${TD}">토큰 하나가 쓰는 양 (active)</th></tr>` +
        tr('expert: 3×4096×14336 × 32층', '× 8개 = 45.1B', '× 2개 = 11.3B') +
        tr('attention: 4096×(4096+1024+1024) + 4096×4096, × 32층', '1.34B', '1.34B') +
        tr('Embedding + 출력 Linear: 2 × 32000×4096', '0.26B', '0.26B') +
        tr('<b>합</b> (논문: 47B / 13B)', '<b>≈ 46.7B</b>', '<b>≈ 12.9B</b>') + '</table>',
    });
    F.note({
      x: 690, y: 884, w: 384,
      html: '<span class="ttl">[해석]</span> 메모리에는 47B가 모두 올라가야 하지만 (p.4), 토큰마다 계산은 13B 분량. ' +
        'expert 계산이 전체의 대부분이라 "8개 중 2개" 선택이 계산량을 약 1/4로 줄인다. router 자체는 4096×8×32 ≈ 1M으로 무시할 만하다',
    });

    F.legendRow({ x: 14, y: 990, w: 1072, items: [
      F.swatch('yellow') + 'router', F.swatch('green') + 'expert (SwiGLU FFN)', F.swatch('ghost', true) + '계산 안 하는 expert',
      F.swatch('figBlue') + 'Top2로 고른 칸', F.swatch('purple') + 'attention', F.swatch('figOrange') + '그림 원본 · 이 논문에 없던 단계',
      '<span style="color:#8a8a8a">┅</span> gating weights', '<b style="color:#2f5fb3">4096</b> 논문 근거 shape', '<i style="color:#8a8a8a">회색 기울임</i> 추정',
      '<span class="mk">가</span> 아래 확대', F.bdg(1).replace('1', 'n') + ' 아래 식 카드'] });
  },

  eqs: [
    { n: 1, title: 'MoE layer 출력 (설명용 번호)', src: 'arXiv v1 p.2 Sec 2.1',
      tex: '\\sum_{i=0}^{n-1} G(x)_i\\cdot E_i(x)',
      where: 'Figure 1의 ⊕ · 확대 가 맨 아래', desc: 'expert $n$개의 출력을 gating 가중치로 더한다. Mixtral은 $n=8$. $G(x)_i=0$인 expert는 계산하지 않아도 된다.' },
    { n: 2, title: 'Gating (router)', src: 'arXiv v1 p.2 Sec 2.1',
      tex: 'G(x):=\\mathrm{Softmax}\\big(\\mathrm{TopK}(x\\cdot W_g)\\big)',
      where: 'Figure 1의 router · 확대 가 2→3번째 줄', desc: '선형 층 하나로 로짓 8개를 만들고, 큰 K개만 남겨 softmax. 결과 $G(x)$는 8칸 중 K칸만 0이 아니다. [보충 설명] $W_g$는 4096×8.' },
    { n: 3, title: 'TopK 정의', src: 'arXiv v1 p.2 Sec 2.1',
      tex: '\\big(\\mathrm{TopK}(\\ell)\\big)_i:=\\begin{cases}\\ell_i & \\ell_i\\text{ 가 }\\ell\\in\\mathbb R^n\\text{ 의 상위 K개}\\\\-\\infty & \\text{그 밖}\\end{cases}',
      where: 'Figure 1의 router · 확대 가 1→2번째 줄', desc: '본문 문장을 식으로 옮김. −∞는 softmax 뒤 0이 되어 나머지 expert를 끈다. K = 토큰마다 쓰는 expert 수 (Mixtral K = 2, top_k_experts).' },
    { n: 4, title: 'Mixtral의 MoE 출력', src: 'arXiv v1 p.3 Sec 2.1',
      tex: 'y=\\sum_{i=0}^{n-1}\\mathrm{Softmax}\\big(\\mathrm{Top2}(x\\cdot W_g)\\big)_i\\cdot \\mathrm{SwiGLU}_i(x)',
      where: 'Figure 1의 ⊕ · 확대 가 맨 아래 · 확대 나 · 전체 그림의 MoE layer', desc: '식 1에 K = 2, $E_i$ = SwiGLU를 넣은 것. 토큰마다 따로 계산하며 transformer 블록의 FFN 자리를 대신한다.' },
  ],
});
