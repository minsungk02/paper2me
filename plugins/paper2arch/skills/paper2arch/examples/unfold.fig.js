// 가상 모델 Unfold. 실제 논문이 아니라, 이름만으로는 이해되지 않는 연산을 펼쳐 그리는 법을 보여 주려고 만든 예시다 (paper2arch 예시, 한국어).
// 펼칠 연산: 2×2 묶기 → 줄어든 칸의 값은 버려지나? → 확대 가
// 펼칠 연산: 좁은 옆길 → 무엇이 얼고 무엇이 학습되나, 왜 숫자가 적나? → 확대 나
// 펼칠 연산: top-2 고르기 → 안 고른 블록도 계산하나? → 확대 다
PaperFig.render({
  title: 'Unfold Architecture',
  subtitle: '가상 모델 (예시 시트, 실제 논문이 아님) · 어려운 연산을 펼쳐 그리는 세 가지 방법 · 숫자는 모두 가상',
  eqTitle: '식 (번호는 이 시트용)',
  W: 1100, H: 318, badgePrefix: '식 ',
  draw(F) {
    const GRAY = '#666', Y = 10, H = 268;
    const T = (x, y, text, o = {}) => F.text({ x, y, text, size: 10.5, anchor: 'start', ...o });
    // 따라갈 원소: 글자와 색을 연산 앞뒤에서 똑같이 쓴다
    const Q = [['a', 'figPurple'], ['b', 'figGreen'], ['c', 'figOrange'], ['d', 'figBlue']];
    // n×n 격자. x,y = 왼쪽 위, s = 한 변
    const grid = (x, y, s, n) => { const c = s / n; for (let i = 0; i < n * n; i++) F.cell({ x: x + (i % n) * c + c / 2, y: y + Math.floor(i / n) * c + c / 2, w: c, h: c }); };

    // ───── 가. 다시 묶기: 왼쪽 = 칸 수, 오른쪽 = 채널 수 (두 축을 따로 그린다) ─────
    F.frame({ x: 10, y: Y, w: 400, h: H, tone: 'zoom', mark: '가', title: '2×2 묶기: 칸은 1/4, 채널은 4배' });
    grid(26, Y + 62, 80, 4); Q.forEach(([k, t], i) => F.cell({ x: 36 + (i % 2) * 20, y: Y + 72 + (i >> 1) * 20, w: 20, h: 20, label: k, tone: t, size: 10 }));
    F.arrow([[110, Y + 102], [140, Y + 102]]);
    grid(144, Y + 62, 80, 2); Q.forEach(([, t], i) => F.cell({ x: 149 + i * 10, y: Y + 82, w: 10, h: 40, tone: t }));
    T(66, Y + 158, '16칸', { anchor: 'middle', weight: 700 }); T(184, Y + 158, '4칸', { anchor: 'middle', weight: 700 });
    F.line([[238, Y + 44], [238, Y + 214]], { color: 'gray', dash: true });
    const u = 36, bx = 252; // 막대 한 도막 = 채널 C
    T(bx, Y + 50, '색칠한 칸의 채널 (길이 = 채널 수)', { size: 10, weight: 700 });
    Q.forEach(([k, t], i) => F.cell({ x: bx + u / 2, y: Y + 70 + i * 16, w: u, h: 14, label: k, tone: t, size: 10 }));
    T(bx + u + 10, Y + 94, '칸 4개, 각각 C채널', { size: 10, color: GRAY });
    F.arrow([[bx + u / 2, Y + 129], [bx + u / 2, Y + 151]]); T(bx + u / 2 + 10, Y + 140, '이어 붙이기', { size: 10 });
    Q.forEach(([k, t], i) => F.cell({ x: bx + u / 2 + i * u, y: Y + 162, w: u, h: 16, label: k, tone: t, size: 10 }));
    T(bx, Y + 186, '칸 1개, 4C채널', { size: 10, weight: 700 });
    F.html({ x: 26, y: Y + 226, anchor: 'tl', w: 370, html: '<b>버리는 값 없음.</b> 자리만 옮긴다: 16 × C = 4 × 4C<br><span style="color:#666">논문에 C의 값이 없으면 이렇게 기호와 길이 비율로만 그린다</span>' });

    // ───── 나. 옆에 붙여 그것만 학습: 두 갈래 길, 폭 = 사다리꼴의 변 ─────
    F.frame({ x: 420, y: Y, w: 330, h: H, tone: 'zoom', mark: '나', title: '좁은 옆길: 새 길만 학습', src: '[보충 설명]' }); F.badge({ x: 664, y: Y + 22, n: 1 });
    const y1 = Y + 76, y2 = Y + 152, ym = Y + 114;
    F.cell({ x: 440, y: ym, w: 9, h: 48, tone: 'figBlue' }); T(440, ym + 38, 'x: 512', { anchor: 'middle', size: 10 });
    F.line([[445, ym], [460, ym]]); F.arrow([[460, ym], [460, y1], [474, y1]]); F.arrow([[460, ym], [460, y2], [474, y2]]);
    F.box({ x: 560, y: y1, w: 168, h: 46, label: '', tone: 'blue', r: 3 }); T(486, y1, '가중치 W  512×512', { weight: 700 }); F.pill({ x: 590, y: y1, tone: 'frozen' });
    F.trap({ x: 502, y: y2, w: 52, hl: 46, hr: 14, label: 'A', tone: 'figOrange' }); F.cell({ x: 560, y: y2, w: 7, h: 12, tone: 'figOrange' }); F.trap({ x: 618, y: y2, w: 52, hl: 14, hr: 46, label: 'B', tone: 'figOrange' });
    F.arrow([[528, y2], [555, y2]]); F.arrow([[565, y2], [592, y2]]); T(560, y2 - 16, '8', { anchor: 'middle', weight: 700 });
    T(502, y2 + 34, '512 → 8', { anchor: 'middle', size: 10 }); T(618, y2 + 34, '8 → 512', { anchor: 'middle', size: 10 }); F.pill({ x: 536, y: y2 + 34, tone: 'tunable' });
    const p = F.plus({ x: 684, y: ym }); F.arrow([[644, y1], [684, y1], p.top]); F.arrow([[644, y2], [684, y2], p.bottom]); F.arrow([p.right, [716, ym]]); T(728, ym - 12, '512', { anchor: 'middle', size: 10 });
    F.html({ x: 436, y: Y + 210, anchor: 'tl', w: 304, html: '학습하는 숫자: 8×512 + 512×8 = <b>8,192개</b> (W는 262,144개)<br>W는 추론 때도 그대로 쓴다. <b>계산이 주는 것은 아니다</b><br><span style="color:#666">8은 너무 좁아 실제 비율보다 넓게 그렸다</span>' });

    // ───── 다. 고르기: 고르지 않은 것은 지우지 않고 점선 유령으로 ─────
    F.frame({ x: 760, y: Y, w: 330, h: H, tone: 'zoom', mark: '다', title: 'top-2 고르기: 고른 둘만 계산' }); F.badge({ x: 1056, y: Y + 22, n: 2 });
    const pick = [['B_1', '0.1', 0], ['B_2', '0.7', 1], ['B_3', '0.0', 0], ['B_4', '0.2', 1]], row = (i) => Y + 74 + i * 38;
    T(776, Y + 51, '점수 (가상 숫자)', { size: 10, color: GRAY });
    const out = F.plus({ x: 1054, y: row(2) });
    pick.forEach(([k, s, on], i) => {
      const y = row(i);
      F.cell({ x: 800, y, w: 44, h: 22, label: s, tone: on ? 'figBlue' : 'plain', strong: !!on });
      F.step({ x: 906, y, w: 84, h: 24, label: 'Block ' + k, tone: on ? 'figGreen' : 'ghost', ghost: !on });
      if (on) {
        // 점수를 같은 색 칸으로 다시 그려 × 노드에 넣는다 (선 위에 '× 0.7'이라고 글자로 적지 않는다)
        const m = F.plus({ x: 1020, y, r: 8, label: '×', tone: 'plain' });
        F.cell({ x: 1020, y: y - 25, w: 30, h: 14, label: s, tone: 'figBlue', size: 10 }); F.arrow([[1020, y - 18], m.top]);
        F.arrow([[822, y], [864, y]]); F.arrow([[948, y], m.left]); F.arrow([m.right, [1054, y], i < 2 ? out.top : out.bottom]);
      }
      else T(956, y, '계산 안 함', { size: 9.5, color: GRAY });
    });
    F.arrow([out.right, [1082, row(2)]]);
    F.html({ x: 776, y: Y + 226, anchor: 'tl', w: 304, html: '블록 4개를 모두 저장하지만 토큰마다 <b>2개만 계산</b>한다<br><span style="color:#666">토큰이 바뀌면 점수도 바뀌어 다른 둘을 고를 수 있다</span>' });

    F.legendRow({ x: 14, y: Y + H + 10, w: 1070, items: [F.swatch('figOrange') + '학습하는 새 길', F.swatch('blue') + '얼린 가중치', F.swatch('ghost', true) + '이번에 계산하지 않음', '<span class="mk">가</span> 어려운 연산을 펼친 칸', '<span class="bdg">식 n</span>아래 식 카드'] });
  },
  eqs: [
    { n: 1, title: '좁은 옆길 (설명용)', tex: 'y = Wx + BAx', where: '확대 나', desc: '$W$는 얼리고 $A \\in \\mathbb{R}^{8\\times512}$, $B \\in \\mathbb{R}^{512\\times8}$만 학습한다.' },
    { n: 2, title: '고른 둘만 더하기 (설명용)', tex: 'y = \\sum_{i \\in \\mathrm{top2}} g_i\\, B_i(x)', where: '확대 다', desc: '$g_i$는 점수. 고르지 않은 블록은 계산하지 않는다.' },
  ],
});
