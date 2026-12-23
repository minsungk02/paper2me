// WoTE 구조 + 식 대응 시트 (paper2arch 예시, 한국어).
// 원작: Li et al., "End-to-End Driving with Online Trajectory Evaluation via BEV World Model", https://arxiv.org/abs/2504.01941
//       CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). 논문의 Figure 2를 바탕으로 다시 그리고 shape·내부 구조·한국어 설명을 더했다.
// 근거: PDF p.3–5 Fig.2 · Eq.1–10, p.6 Sec 4.2. 그림 shape = 숫자 값 + 옆에 작은 회색 논문 기호.
// 값의 출처: 논문(파랑) 256×1024, 64 m, N=256, h=w=8 (p.4), world model 2층, reward 1+5 · 코드(초록) T=8, c=256, K=1, L=8, FFN 폭 · 그 값으로 계산(회색) (K+1)c, 2c
// 공개 코드: 논문 p.1에 적힌 주소. src의 파일은 navsim/agents/WoTE/ 아래 (config = configs/default.py)
PaperFig.render({
  lang: 'ko',
  title: 'WoTE Architecture',
  subtitle: 'End-to-End Driving with Online Trajectory Evaluation via BEV World Model (arXiv 2504.01941) · Figure 2 바탕 · 텐서 shape는 배치 제외, H×W×C (또는 개수×C) · 코드 값은 기본 설정 기준 · 옆의 작은 회색 = 논문 기호 · 파랑 선 = 추론 때만, 빨강 선 = 학습 때만, 검정 = 공통 · 기호 뜻은 왼쪽 아래 범례 · 수식은 PDF를 보고 옮긴 LaTeX · 보라 점선 상자 = 그림 원본에 없던 내용',
  W: 1100, H: 1386,
  code: { url: 'https://github.com/liyingyanUCAS/WoTE', commit: '298957c' },
  draw(F) {
    const YEL = '#f2d65a', ORG = '#f0a070', PUR = '#5b3fc4', BLU = '#2f5fb3', RED = '#c0392b', OC = '#c06a2e';
    const code = (src) => ({ kind: 'code', src });                                        // 코드에서 확인한 값 (그림)
    const C = (v, src) => `<span class="code" title="${src}">${v}</span>`;               // 코드에서 확인한 값 (글)
    const POS = 'default.py:13 · WoTE_model.py:655', DIM = 'WoTE_model.py:41', BEV = 'default.py:24 · default.py:73';

    // ───────── (a) Trajectory Prediction ─────────
    // TE·Refinement 내부는 공개 코드 기준 (WoTE_model.py:74-98, 187-205, 362-415). 논문 식 (1)은 TE = MLP, CrossAttention 1번.
    F.panel({ x: 10, y: 40, w: 320, h: 1336, title: '(a) Trajectory Prediction', tone: 'orange' });
    // 배포용 예시라 논문 Figure 2의 주행 사진을 뺐다(사진은 주행 데이터셋의 것이라 논문의 CC BY와 권리가 다를 수 있다). 실제 시트에서는 cams의 hrefs와 thumb의 href로 논문의 이미지를 넣는다.
    const cam = F.cams({ x: 18, y: 55, w: 150, caption: 'Multiview images' });
    F.thumb({ x: 230, y: 55, w: 50, h: 40, kind: 'lidar' });
    F.text({ x: 255, y: 106, text: 'LiDAR (64 m×64 m)', size: 10.5 });
    const enc = F.box({ x: 165, y: 150, w: 190, h: 34, label: 'BEV Encoder', sub: 'TransFuser · ResNet34', tone: 'blue', size: 11.5 });
    F.arrow([cam.cap, [93, enc.t]]); F.shape({ x: 99, y: 122, text: '256×1024×3', note: 'H×W×3' });
    F.arrow([[255, 114], [255, enc.t]]); F.shape({ x: 261, y: 124, text: '256×256×1', ...code('default.py:34 · default.py:38') });
    const bev = F.tokens({ x: 100, y: 200, n: 6, color: YEL, anchor: 'center' });
    F.arrow([[100, enc.b], bev.top]); F.shape({ x: 106, y: 181, text: '8×8×256', note: 'h×w×c', ...code(BEV) });
    F.chip({ x: bev.r + 6, y: 200, tex: '\\mathbf B_t', anchor: 'l' });
    F.text({ x: 252, y: 188, text: 'BEV state @T', size: 10.5 });

    F.vocab({ x: 205, y: 222, w: 85, h: 44, n: 40 });
    F.text({ x: 238, y: 277, text: 'Trajectory anchors', size: 11 });
    F.chip({ x: 304, y: 277, tex: '\\tau' });

    // Trajectory Encoder TE (코드 기준 내부)
    F.group({ x: 84, y: 304, w: 236, h: 164, color: '#d9824a' });
    F.text({ x: 314, y: 325, text: 'Trajectory\nEncoder TE\n(코드 기준)', size: 9.5, weight: 700, color: OC, anchor: 'end' });
    const m1 = F.box({ x: 175, y: 322, w: 80, h: 22, label: 'MLP', tone: 'orange', size: 11 });
    F.arrow([[238, 286], [238, 297], [175, 297], m1.top]);
    F.shape({ x: 92, y: 288, text: '256×8×3', note: '→ 256×24 (flatten)', ...code(POS) });
    const sa = F.box({ x: 175, y: 366, w: 170, h: 30, label: 'Self-attention  ×2', sub: 'attention map 256×256 · 후보끼리', tone: 'purple', size: 11 });
    F.arrow([m1.bottom, sa.top]); F.shape({ x: 181, y: 342, text: '256×256', note: 'N×c', ...code('WoTE_model.py:77') });
    const cat = F.box({ x: 175, y: 412, w: 60, h: 22, label: 'concat', tone: 'white', size: 10.5 });
    F.arrow([sa.bottom, cat.top]); F.shape({ x: 181, y: 391, text: '256×256', ...code('WoTE_model.py:401') });
    const ego = F.box({ x: 268, y: 412, w: 96, h: 30, label: 'Ego status', sub: 'command · 속도 · 가속도', tone: 'orange', size: 10.5 });
    F.arrow([ego.left, cat.right]);
    F.shape({ x: 268, y: 437, text: '8 → Linear → 256', size: 8.5, anchor: 'middle', ...code('WoTE_model.py:40 · WoTE_model.py:58') });
    const m2 = F.box({ x: 175, y: 452, w: 80, h: 22, label: 'MLP', tone: 'orange', size: 11 });
    F.arrow([cat.bottom, m2.top]); F.shape({ x: 169, y: 432, text: '256×512', anchor: 'end', kind: 'est' });

    // Trajectory Refinement = TransformerDecoder ×3 (코드) → MLP head → ⊕
    const DY = 494;
    F.line([m2.bottom, [175, DY]]);
    F.shape({ x: 169, y: 482, text: '256×256', note: 'TE(τ)', anchor: 'end', ...code('WoTE_model.py:97') });
    const rf = F.transformer({
      cx: 175, y: DY, kind: 'decoder', title: 'Trajectory\nRefinement', rep: '', badge: 1,
      self: { sub: 'attention map 256×256 · 후보끼리' },
      cross: { sub: 'map 256×64 (N×hw)', q: 'Q 256×256', ...code(BEV) }, ffn: { label: 'FFN 256 → 1024 → 256', ...code('default.py:74 · WoTE_model.py:190') },
    });
    F.shape({ x: rf.r - 7, y: rf.t + 10, anchor: 'end', text: '×3', ...code('default.py:75') });
    F.arrow([bev.bottom, [100, 216], [24, 216], [24, rf.kvIn[1]], rf.kvIn]);                 // B_t → K,V
    F.shape({ x: 30, y: 228, text: '64×256', note: 'hw×c', ...code(BEV) });
    F.shape({ x: 30, y: rf.kvIn[1] - 10, text: '64×256', ...code(BEV) });
    const hd = F.box({ x: 175, y: rf.bottom[1] + 30, w: 110, h: 22, label: 'MLP head', tone: 'green', size: 11 });
    F.arrow([rf.bottom, hd.top]); F.shape({ x: 181, y: rf.bottom[1] + 10, text: '256×256', ...code(DIM) });
    const plus = F.plus({ x: 175, y: hd.b + 25 });
    F.arrow([hd.bottom, plus.top]); F.shape({ x: 181, y: hd.b + 10, text: 'offset 256×8×3', note: 'N×T×3', ...code('WoTE_model.py:884') });
    F.chip({ x: 236, y: plus.cy, tex: '\\tau' });
    F.arrow([[224, plus.cy], plus.right]); F.shape({ x: 250, y: plus.cy, text: '256×8×3', ...code(POS) });
    const RY = plus.b + 30;                                                                   // Refined trajectories 줄
    F.arrow([plus.bottom, [175, RY - 10]]); F.shape({ x: 169, y: RY - 20, text: '256×8×3', anchor: 'end', ...code(POS) });
    F.text({ x: 140, y: RY, text: 'Refined trajectories', size: 11 });
    F.chip({ x: 206, y: RY, tex: '\\hat\\tau' });
    F.arrow([[220, RY], [262, RY]], { head: 'both' });
    F.chip({ x: 278, y: RY, tex: '\\tau^*' });
    F.chip({ x: 232, y: RY + 19, tex: '\\mathcal L_{traj}' });
    F.badge({ x: 270, y: RY + 19, n: 9 });
    F.text({ x: 252, y: RY + 36, text: 'L1 · winner-take-all', size: 8.5, color: '#777' });

    // 추론: τ̂ → TE(한 번 더) → action embedding / 학습: TE(τ)를 그대로 action embedding
    const te2 = F.box({ x: 175, y: RY + 64, w: 190, h: 30, label: 'Trajectory Encoder TE', sub: '좌표 → 벡터 · 위 TE와 같은 parameter', tone: 'orange', size: 11 });
    F.arrow([[175, RY + 11], te2.top], { color: 'blue', w: 1.8 });
    F.text({ x: 168, y: RY + 23, text: '추론 때만: 다듬은 τ̂\n좌표를 TE에 넣음', size: 8.5, weight: 700, color: BLU, anchor: 'end' });
    const act = F.tokens({ x: 175, y: te2.b + 25, n: 7, color: ORG, anchor: 'center' });
    F.arrow([te2.bottom, act.top], { color: 'blue', w: 1.8 });
    F.shape({ x: 169, y: te2.b + 10, text: '256×256', anchor: 'end', ...code('WoTE_model.py:97') });
    F.arrow([[175, 475], [322, 475], [322, act.t - 10], [205, act.t - 10], [205, act.t]], { color: 'red', w: 1.8 });
    F.text({ x: 297, y: 560, text: '학습 때만\nanchor τ\n벡터를\n재사용해\n(b)로 보냄', size: 8.5, weight: 700, color: RED });
    F.text({ x: 175, y: act.b + 12, text: 'Action embedding', size: 10.5 });
    F.chip({ x: 175, y: act.b + 33, tex: '\\mathbf A_t=\\{\\mathbf a^i_t\\}' });

    F.legend({
      x: 18, y: act.b + 52, w: 304, pills: false,
      tensor: [
        ['H, W', '입력 이미지 (256×1024)'],
        ['N', '궤적 후보 수 (256)'],
        ['h, w', 'BEV state 격자 (8×8, p.4)'],
        ['T', `궤적 시점 수 (${C('8', 'default.py:13')})`],
        ['c', `채널 (${C('256', DIM)})`],
        ['K', `미래 step 수 (${C('1', 'default.py:144')})`],
        ['m', 'reward 수 (im 1 + sim 5)'],
        ['L', `semantic class 수 (${C('8', 'default.py:107')})`],
        ['H<sub>s</sub>, W<sub>s</sub>', `semantic map (${C('128×256', 'default.py:103 · default.py:104')})`],
        ['c<sub>ff</sub>', `FFN 은닉 (WM ${C('512', 'WoTE_model.py:45')}, Refinement ${C('1024', 'default.py:74')})`],
      ],
      extras: [
        `${C('8×8×256', BEV)} <small>h×w×c</small> = 값 + 논문 기호`, '초록 값에 마우스 = 코드 위치',
        '<b style="color:#2f5fb3">━ 파랑 선</b> = 추론 때만', '<b style="color:#c0392b">━ 빨강 선</b> = 학습 때만',
        '검정 선 = 학습·추론 공통', '회색 점선 = 정답(teacher) 쪽',
        '<b>×2 ×3</b> 같은 층 반복', '<b>↕ ↔</b> loss (학습 때만)',
      ],
      notes: [
        '주황 점선 TE · 초록 점선 Refinement의 내부는 공개 코드 기준. 논문 식 (1)은 TE = MLP, CrossAttention 1번으로만 적는다',
        'TE = 궤적 좌표 → 벡터 변환기 (BEV를 보지 않는다). Action embedding = world model에 넣는 궤적 벡터',
        'Refinement: Q = TE(τ) 256개, K·V = BEV state 64칸',
        'World model: 토큰 = action 1개 + BEV 64칸, self-attention만',
        '256×8×3 = 후보 256개 × 시점 8 × (x, y, heading)',
        '입력 = 앞 3캠 이어붙인 한 장 + LiDAR (p.6, Sec 4.2)',
      ],
    });

    // ───────── (b) Trajectory Evaluation ─────────
    F.panel({ x: 342, y: 40, w: 400, h: 960, title: '(b) Trajectory Evaluation — BEV World Model → Reward Model', tone: 'purple' });
    const cx = 482;
    const aIn = F.tokens({ x: 428, y: 74, n: 1, color: ORG });
    const bIn = F.tokens({ x: 446, y: 74, n: 6, color: YEL });
    F.arrow([[174, 200], [336, 200], [336, 52], [bIn.cx, 52], bIn.top]);          // B_t
    F.arrow([act.right, [336, act.cy], [336, 240], [352, 240], [352, 100], [aIn.cx, 100], aIn.bottom]);     // a_t^i
    F.shape({ x: 262, y: act.cy + 11, text: '256×256', note: 'N×c', anchor: 'middle', ...code(DIM) });
    F.text({ x: 633, y: 126, text: '[코드] WM 앞뒤로 action\nfeature를 BEV의 ego 위치\n칸에 더한다 (본문·원본\n그림에 없음)', size: 8.5, color: OC, anchor: 'start' });
    F.chip({ x: 572, y: 53, tex: '(\\mathbf B_t,\\mathbf a^i_t)' });
    F.text({ x: 686, y: 56, text: 'state–action pair', size: 10 });
    F.text({ x: 686, y: 70, text: '후보마다 한 쌍, 256쌍 병렬', size: 8.5, color: '#888' });
    F.arrow([bIn.bottom, [cx, 118]]); F.shape({ x: cx + 6, y: 100, text: '65×256', note: '(hw+1)×c', ...code('WoTE_model.py:91 · WoTE_model.py:92') });
    F.chip({ x: 594, y: 100, tex: '\\mathbf F_i' });
    const wm = F.transformer({
      cx, y: 118, kind: 'encoder', title: 'BEV World\nModel', rep: '×2', badge: 2,
      self: { sub: 'map 65×65 = (hw+1)²', ...code('WoTE_model.py:91') }, ffn: { label: 'FFN 256 → 512 → 256', ...code('WoTE_model.py:45 · WoTE_model.py:103') },
    });
    const aOut = F.tokens({ x: 428, y: 345, n: 1, color: ORG });
    const bOut = F.tokens({ x: 446, y: 345, n: 6, color: YEL });
    F.arrow([wm.bottom, [cx, 339]]); F.shape({ x: cx + 6, y: 325, text: '65×256', note: '(hw+1)×c', ...code('WoTE_model.py:91 · WoTE_model.py:92') });
    F.chip({ x: 526, y: 365, tex: '(\\mathbf B^i_{t+1},\\mathbf a^i_{t+1})', anchor: 'l' });
    F.arrow([bOut.right, [625, 345], [625, 74], [bIn.r + 2, 74]], { color: 'purple' });  // recurrent
    F.text({ x: 633, y: 196, text: '예측을 다시 입력\n(recurrent, K step)', size: 9, color: PUR, anchor: 'start' });
    F.badge({ x: 650, y: 226, n: 3 });

    // Reward Model
    F.group({ x: 362, y: 398, w: 370, h: 232 });
    F.text({ x: 688, y: 414, text: 'Reward Model', size: 12, weight: 600 });
    F.arrow([aOut.bottom, [434, 380], [410, 380], [410, 404]]);
    F.arrow([bOut.bottom, [cx, 386], [560, 386], [560, 404]]);
    F.text({ x: 640, y: 386, text: '현재 + 미래 state 전부', size: 8.5, color: '#888', anchor: 'start' });
    const catA = F.box({ x: 410, y: 419, w: 80, h: 30, label: 'concat', sub: 'a_t … a_{t+K}', tone: 'white', size: 10.5 });
    const catB = F.box({ x: 560, y: 419, w: 130, h: 30, label: 'concat (channel)', sub: 'B_t … B_{t+K}', tone: 'white', size: 10.5 });
    const mlpA = F.box({ x: 410, y: 468, w: 60, h: 24, label: 'MLP', tone: 'green', size: 11 });
    F.arrow([catA.bottom, mlpA.top]); F.shape({ x: 416, y: 445, text: '512', note: '(K+1)c', kind: 'est' });
    const conv = F.box({ x: 560, y: 468, w: 96, h: 24, label: 'Conv2D', tone: 'blue', size: 11 });
    F.arrow([catB.bottom, conv.top]); F.shape({ x: 566, y: 445, text: '8×8×512', note: 'h×w×(K+1)c', kind: 'est' });
    const gap = F.box({ x: 560, y: 514, w: 120, h: 24, label: 'Global avg pool', tone: 'blue', size: 11 });
    F.arrow([conv.bottom, gap.top]); F.shape({ x: 566, y: 491, text: '8×8×256', note: 'h×w×c', ...code('WoTE_model.py:111 · WoTE_model.py:844') });
    const catS = F.box({ x: 485, y: 566, w: 80, h: 24, label: 'concat', tone: 'white', size: 10.5 });
    F.arrow([mlpA.bottom, [410, 566], catS.left]);
    F.chip({ x: 404, y: 522, tex: '\\mathbf a^i_{all}', anchor: 'r' }); F.shape({ x: 416, y: 550, text: '256', kind: 'est' });
    F.arrow([gap.bottom, [560, 566], catS.right]);
    F.chip({ x: 566, y: 546, tex: '\\mathbf B_{pool}', anchor: 'l' }); F.shape({ x: 554, y: 546, text: '256', anchor: 'end', ...code('WoTE_model.py:111 · WoTE_model.py:852') });
    const head = F.box({ x: 485, y: 609, w: 110, h: 24, label: 'MLP head', tone: 'yellow', size: 11 });
    F.arrow([catS.bottom, head.top]); F.shape({ x: 491, y: 588, text: '512', note: '2c', kind: 'est' });
    F.chip({ x: 552, y: 588, tex: '\\mathbf S^i' });
    F.badge({ x: 406, y: 609, n: 5 });
    F.arrow([head.bottom, [485, 650]]); F.shape({ x: 491, y: 640, text: '6', note: 'm = im 1 + sim 5' });
    F.text({ x: 452, y: 660, text: 'Predicted rewards', size: 11 });
    F.chip({ x: 562, y: 660, tex: '\\mathbf r_i=(r_{im},r_{sim})' });
    F.arrow([[452, 669], [452, 690]], { color: 'blue', w: 1.8 });
    F.text({ x: 460, y: 680, text: '추론 때만', size: 8.5, weight: 700, color: BLU, anchor: 'start' });
    F.html({
      x: 352, y: 692, w: 380, anchor: 'tl', cls: 'note', style: 'border-color:#2f5fb3;',
      html: '<span class="bdg">(4)</span><span class="ttl">추론 때만: 후보마다 최종 reward → 가장 높은 후보 1개 → 8×3 궤적 출력</span><br>' +
        '$i^*=\\arg\\max_i\\, r_{final,i}$ → $\\hat\\tau_{i^*}$ 출력. $r_{final}$ = imitation 1개 + simulation 5개의 가중 log 합<br>' +
        '논문 식에는 앞에 −가 있지만 공개 코드는 − 없이 더한 뒤 argmax (WoTE_model.py:653, 730)',
    });
    F.note({
      x: 352, y: 800, w: 380, tone: 'purple',
      html: '<span class="ttl">(b)에서 공개 코드로 확인한 것</span><br>' +
        '· $c=256$, world model = TransformerEncoder 2층 (본문 Sec 4.2는 "decoder layers")<br>' +
        '· 기본 설정은 world model 1번 (0 s → 4 s). Table 5의 최고는 2번 (0 → 2 → 4 s)<br>' +
        '· Reward: 코드는 $a_t$, $a_{t+1}$, $B_{pool}$을 한 번에 concat (768) → MLP → 256 → head 6개 (각 256 → 1)<br>' +
        '· 미래 map 정답 = 로그의 4 s 뒤 다른 차량 + 후보 위치에 그린 ego box. 장면마다 무작위 anchor 1개, 마지막 step만<br>' +
        '· Refinement 출력에 점수 head가 하나 더 있고 imitation loss (가중치 0.1)를 받는다',
    });

    // ───────── Training only ─────────
    F.panel({ x: 754, y: 40, w: 336, h: 960, title: 'Training only — Supervision in BEV Space', tone: 'gray' });
    F.thumb({ x: 768, y: 58, w: 64, h: 56, kind: 'bev', seed: 5 });
    F.text({ x: 800, y: 124, text: 'GT map @T', size: 10 });
    F.text({ x: 806, y: 137, text: '+ anchor τ (privileged)', size: 8.5, color: '#888' });
    const sim = F.box({ x: 920, y: 86, w: 90, h: 30, label: 'Simulator', sub: 'nuPlan', tone: 'yellow', size: 11.5 });
    F.arrow([[832, 86], sim.left]);
    F.thumb({ x: 1008, y: 58, w: 64, h: 56, kind: 'bev', seed: 9 });
    F.arrow([sim.right, [1008, 86]]);
    F.text({ x: 1030, y: 124, text: 'Simulated map @T+k', size: 10 });
    F.chip({ x: 1040, y: 144, tex: '\\mathbb B^*_{t+k}' });

    const dec = F.box({ x: 840, y: 345, w: 124, h: 30, label: 'decode', sub: 'upsample + transposed conv', tone: 'blue', size: 11 });
    F.arrow([[625, 345], dec.left], { color: 'red', dash: true }); F.shape({ x: 700, y: 336, text: '64×256', anchor: 'middle', ...code(BEV) });
    const pm = F.box({ x: 960, y: 345, w: 76, h: 26, label: 'map 예측', tone: 'yellow', size: 10.5 });
    F.arrow([dec.right, pm.left], { color: 'red' });
    F.shape({ x: 934, y: 317, text: '128×256×8', note: 'H_s×W_s×L', anchor: 'end', ...code('default.py:107 · default.py:114') });
    F.chip({ x: 966, y: 317, tex: '\\mathbb B_{t+k}' });
    const gm = F.box({ x: 1050, y: 345, w: 66, h: 26, label: 'map 정답', tone: 'gray', size: 10.5 });
    F.arrow([pm.right, gm.left], { head: 'both' });
    F.arrow([[1045, 158], [1045, gm.t]], { color: 'gray', dash: true });
    F.chip({ x: 960, y: 377, tex: '\\mathcal L_{BEV}' });
    F.text({ x: 960, y: 394, text: 'Focal Loss', size: 8.5, color: '#777' });
    F.badge({ x: 1006, y: 377, n: 6 });
    F.text({ x: 840, y: 374, text: '@T의 BEV state도 decode해', size: 8.5, color: '#888' });
    F.text({ x: 840, y: 386, text: 'GT map @T로 supervise (Fig. 2)', size: 8.5, color: '#888' });

    const ev = F.box({ x: 985, y: 470, w: 150, h: 30, label: 'Rule-based Evaluator', sub: 'NC · DAC · TTC · Comf · EP', tone: 'yellow', size: 11 });
    F.arrow([[1045, gm.b], [1045, ev.t]], { color: 'gray', dash: true });

    F.arrow([[612, 660], [790, 660]], { color: 'red' }); F.shape({ x: 690, y: 651, text: '256×6', note: 'N×m', anchor: 'middle' });
    F.line([[790, 630], [790, 700]], { color: 'red' });
    const ps = F.box({ x: 848, y: 630, w: 84, h: 26, label: 'r_{sim} 예측', tone: 'yellow', size: 10.5 });
    const gs = F.box({ x: 1000, y: 630, w: 84, h: 26, label: 'r*_{sim} 정답', tone: 'gray', size: 10.5 });
    F.arrow([[790, 630], ps.left], { color: 'red' }); F.arrow([ps.right, gs.left], { head: 'both' });
    F.chip({ x: 924, y: 609, tex: '\\mathcal L^{sim}_{reward}' });
    F.text({ x: 924, y: 644, text: 'BCE', size: 8.5, color: '#777' });
    F.badge({ x: 972, y: 603, n: 7 });
    F.arrow([[1000, ev.b], gs.top], { color: 'gray', dash: true }); F.shape({ x: 1006, y: 550, text: '256×5', note: 'N×5' });
    const pi = F.box({ x: 848, y: 700, w: 84, h: 26, label: 'r_{im} 예측', tone: 'yellow', size: 10.5 });
    const gi = F.box({ x: 1000, y: 700, w: 84, h: 26, label: 'r*_{im} 정답', tone: 'gray', size: 10.5 });
    F.arrow([[790, 700], pi.left], { color: 'red' }); F.arrow([pi.right, gi.left], { head: 'both' });
    F.chip({ x: 924, y: 679, tex: '\\mathcal L^{im}_{reward}' });
    F.text({ x: 924, y: 714, text: 'CE', size: 8.5, color: '#777' });
    F.badge({ x: 972, y: 673, n: 8 });
    F.arrow([[1000, 762], gi.bottom], { color: 'gray', dash: true });
    F.text({ x: 992, y: 738, text: 'softmax(−d_i)\nd_i = anchor τ_i 와 τ* 의 L2 거리', size: 8.5, color: '#777', anchor: 'end' });
    F.text({ x: 985, y: 772, text: 'Expert trajectory', size: 11 });
    F.chip({ x: 1052, y: 772, tex: '\\tau^*' });
    F.text({ x: 848, y: 600, text: '예측 (student)', size: 9, color: '#777' });
    F.text({ x: 1040, y: 600, text: '정답 (teacher)', size: 9, color: '#777' });

    F.note({
      x: 765, y: 806, w: 314,
      html: '<span class="bdg">(10)</span><b>전체 loss</b><br>' +
        '$\\mathcal L_{total}=\\mathcal L_{BEV}+\\mathcal L^{sim}_{reward}+\\mathcal L^{im}_{reward}+\\mathcal L_{traj}$<br>' +
        '항 사이 가중치는 논문에 없다 (코드: map 10, 미래 map 0.1, 나머지 1)',
    });
    // ───────── 학습 때 vs 추론 때 ─────────
    F.panel({ x: 342, y: 1028, w: 748, h: 348, title: '학습 때 vs 추론 때 — 같은 블록, 다른 흐름', tone: 'blue' });
    const TD = 'padding:3px 6px;border-bottom:1px solid #cfd5e6;vertical-align:top;';
    const row = (a, b, c) => `<tr><td style="${TD}font-weight:700;white-space:nowrap">${a}</td><td style="${TD}">${b}</td><td style="${TD}">${c}</td></tr>`;
    F.html({
      x: 352, y: 1036, w: 446, anchor: 'tl', cls: 'cmp',
      html: '<table style="border-collapse:collapse;width:100%;font-size:10px;line-height:1.4;color:#333">' +
        `<tr><th style="${TD}text-align:left">단계</th><th style="${TD}text-align:left;color:#c0392b">학습 때 (빨강)</th><th style="${TD}text-align:left;color:#2f5fb3">추론 때 (파랑)</th></tr>` +
        row('BEV state', '센서 → BEV Encoder → $\\mathbf B_t$', '같음') +
        row('Refinement', 'TE($\\tau$) → Refinement (BEV를 읽음) → $\\hat\\tau$<br>$\\hat\\tau$ ↔ $\\tau^*$ 비교 <span class="bdg">(9)</span>', '같은 계산으로 $\\hat\\tau$ 256개<br>비교 없음') +
        row('World Model에<br>묻는 궤적', '<b>anchor</b> $\\tau$. 위에서 계산해 둔 TE($\\tau$)를 재사용. 정답이 anchor 좌표 기준이라서 (p.6)', '<b>refined</b> $\\hat\\tau$. 좌표를 TE에 한 번 더 넣어 벡터로') +
        row('World Model', '후보 256개 병렬, K step', '같음') +
        row('BEV decode', '$\\mathbf B_t$와 무작위 anchor 1개(코드)의 미래 state를 map으로 decode → 정답 map과 비교 <span class="bdg">(6)</span>', '없음') +
        row('Reward Model', '$\\mathbf r$ (256×6) ↔ 정답 $\\mathbf r^*$ 비교 <span class="bdg">(7)</span><span class="bdg">(8)</span>', '$\\mathbf r$ (256×6) → 식 <span class="bdg">(4)</span>로 합침') +
        row('출력', '없음. loss 합 <span class="bdg">(10)</span>으로 전체를 한 번에 학습', 'argmax → $\\hat\\tau_{i^*}$ 1개 (8×3)') +
        row('Simulator ·<br>Evaluator', '학습 전에 anchor 256개의 점수·map을 미리 계산해 둔 것만 읽는다', '없음 (GT 장면이 필요해 쓸 수 없다)') +
        '</table>',
    });
    F.legend({
      x: 812, y: 1030, w: 270, pills: false,
      chips: [
        ['\\mathbf B_t', '현재 BEV state'], ['\\tau', 'trajectory anchors'],
        ['\\hat\\tau', 'refined 궤적 (식 1)'], ['\\mathbf{TE}', 'trajectory encoder'],
        ['\\mathbf a^i_t', '후보 i의 action embedding'], ['\\mathbf F_i', 'world model 입력 토큰'],
        ['\\mathbf B^i_{t+k}', '후보 i의 미래 state'], ['\\mathbf B^i_{all},\\mathbf a^i_{all}', 'reward 입력 (식 5)'],
        ['\\mathbf r_i', '예측 reward m개'], ['r_{im},r_{sim}', 'imitation / simulation'],
        ['r_{final}', '선택용 reward (식 4)'], ['\\tau^*', 'expert 궤적'],
        ['\\mathbb B_{t+k}', 'decode한 semantic map'], ['\\mathbb B^*_{t+k}', '시뮬레이터 map'],
      ],
    });
  },

  eqs: [
    { n: 1, title: 'Trajectory refinement', src: 'p.3',
      tex: '\\hat\\tau=\\tau+\\mathrm{MLP}\\big(\\mathrm{CrossAttention}(\\mathbf{TE}(\\tau),\\mathbf B,\\mathbf B)\\big)',
      where: '(a) Trajectory Encoder TE → Trajectory Refinement → MLP head → ⊕', desc: 'anchor가 BEV state를 읽고 offset을 내어 자기 자신에 더한다. Q = TE(τ), K·V = B. 논문 식은 TE = MLP, CrossAttention 1번이고, 그림의 내부(self-attention, ego status, decoder 3층)는 공개 코드 기준.' },
    { n: 2, title: 'World model (1 step)', src: 'p.3',
      tex: '(\\mathbf B^i_{t+1},\\mathbf a^i_{t+1})=\\mathrm{WorldModel}(\\mathbf B_t,\\mathbf a^i_t)',
      where: '(b) BEV World Model (transformer encoder)', desc: 'BEV 칸 hw개 + action 1개 토큰을 넣으면 같은 모양의 다음 시점 토큰이 나온다. 후보 i마다 따로.' },
    { n: 3, title: 'Recurrent prediction', src: 'p.3',
      tex: '(\\mathbf B^i_{t+K},\\mathbf a^i_{t+K})=\\mathrm{WorldModel}(\\mathbf B^i_{t+K-1},\\mathbf a^i_{t+K-1})',
      where: '(b) 보라색 되돌림 화살표', desc: '출력을 다시 입력으로 넣어 K step. 같은 world model을 반복해서 쓴다.' },
    { n: 4, title: 'Final reward', src: 'p.4',
      tex: '\\begin{aligned}r_{final}=-\\Big(&w_1\\log r_{im}+w_2\\log r^{NC}_{sim}+w_3\\log r^{DAC}_{sim}\\\\&+w_4\\log\\big(5r^{TTC}_{sim}+2r^{Comf}_{sim}+5r^{EP}_{sim}\\big)\\Big)\\end{aligned}',
      where: '(b) Predicted rewards 아래 추론 상자', desc: 'reward들을 log로 합쳐 후보 하나 선택. w = 0.1, 0.5, 0.5, 1.0 (p.6). 부호는 상자의 코드 메모 참고.' },
    { n: 5, title: 'Reward model', src: 'p.4',
      tex: '\\mathbf r_i=\\mathrm{RewardModel}(\\mathbf B^i_{all},\\mathbf a^i_{all})',
      where: '(b) Reward Model 점선 상자', desc: '현재 + 미래 state를 channel로 이어 Conv → pooling, action들은 MLP, 둘을 이어 MLP head.' },
    { n: 6, title: 'BEV map loss', src: 'p.5',
      tex: '\\mathcal L_{BEV}=\\mathrm{FocalLoss}(\\mathbb B_{t+k},\\mathbb B^*_{t+k})',
      where: 'Training only: map 예측 ↔ map 정답', desc: 'BEV state를 semantic map으로 decode한 것 vs 시뮬레이터 map. world model이 미래를 담게 하는 항.' },
    { n: 7, title: 'Simulation reward loss', src: 'p.5',
      tex: '\\mathcal L^{sim}_{reward}=\\mathrm{BCE}(r_{sim},r^*_{sim})',
      where: 'Training only: r_sim 예측 ↔ 정답', desc: '지표 5개 × 후보 N개 칸마다 BCE. 정답은 rule-based evaluator 점수. [보충 설명] Hydra-MDP 식 (10)과 같다.' },
    { n: 8, title: 'Imitation reward loss', src: 'p.5',
      tex: '\\mathcal L^{im}_{reward}=\\mathrm{CrossEntropy}(r_{im},r^*_{im})',
      where: 'Training only: r_im 예측 ↔ 정답', desc: '정답은 anchor와 expert 궤적 거리의 softmax. 후보끼리 경쟁. [보충 설명] Hydra-MDP 식 (8)(9)와 같다.' },
    { n: 9, title: 'Trajectory loss', src: 'p.5',
      tex: '\\mathcal L_{traj}=|\\hat\\tau_i-\\tau^*|',
      where: '(a) Refined trajectories ↔ τ*', desc: 'expert에 가장 가까운 anchor i 하나의 refined 궤적만 L1 (winner-take-all).' },
    { n: 10, title: 'Total loss', src: 'p.5',
      tex: '\\mathcal L_{total}=\\mathcal L_{BEV}+\\mathcal L^{sim}_{reward}+\\mathcal L^{im}_{reward}+\\mathcal L_{traj}',
      where: 'Training only 패널 아래 상자', desc: '네 항의 합.' },
  ],
});
