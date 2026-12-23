/* paper2arch 그리기 라이브러리.
 * 논문별 그림 파일(<slug>.fig.js)은 PaperFig.render({...})만 호출한다.
 * 부품 목록·좌표 규칙은 ../reference/visual-grammar.md. 여기 색을 바꾸면 모든 논문 그림이 같이 바뀐다. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  // 라이브러리가 직접 쓰는 문구. render({ lang: 'ko' | 'en' })로 고른다 (기본 ko).
  const MSG = {
    ko: {
      frozen: '값 고정 (학습 안 함)', tunable: '학습됨', tensor: '텐서 기호', symbols: '논문 기호 ↔ 그림',
      eqTitle: '논문의 모든 식 — 그림 속 검정 번호 배지와 대응', where: '그림 위치',
      check: (cards, badges, kerr) => `자동 점검 — 식 카드 ${cards}개 · 그림 배지 ${badges} · KaTeX 오류 ${kerr}`,
      title: '제목은 "<모델 이름> Architecture"로', missing: '배지 없는 식', orphan: '카드 없는 배지', overflow: '그림 밖으로 나감', wide: '카드보다 긴 식(줄을 나눈다)', images: '내장되지 않은 이미지', hangul: '영어 시트에 남은 한글',
      paper: '파랑 굵게', paperIs: '논문에 적힌 값', code: '초록 고정폭', codeIs: '공개 코드에서 확인한 값', est: '회색 기울임', estIs: '계산·추정', noRepo: 'code: { url, commit } 없음', noSrc: '출처(파일:줄) 없는 코드 값',
    },
    en: {
      frozen: 'weights fixed', tunable: 'trained', tensor: 'Tensor symbols', symbols: 'Paper symbols ↔ figure',
      eqTitle: 'Every equation in the paper, matched to the black badges in the figure', where: 'Where',
      check: (cards, badges, kerr) => `Auto-check — ${cards} equation cards · badges ${badges} · KaTeX errors ${kerr}`,
      title: 'the title must read "<model name> Architecture"', missing: 'equations without a badge', orphan: 'badges without a card', overflow: 'outside the figure', wide: 'equations wider than the card (break the line)', images: 'images not embedded', hangul: 'Korean text left in an English sheet',
      paper: 'Bold blue', paperIs: 'stated in the paper', code: 'Green monospace', codeIs: 'read from the public code', est: 'grey italics', estIs: 'computed or estimated', noRepo: 'code: { url, commit } is missing', noSrc: 'code values without a source (file:line)',
    },
  };
  let M = MSG.ko;
  // 블록 색 (역할별). visual-grammar.md "블록 색" 표와 같다.
  const TONE = {
    blue:   { fill: '#dde7f6', stroke: '#3d5a80' },  // 인코더·backbone·conv 같은 feature 추출
    orange: { fill: '#fde3cf', stroke: '#d9824a' },  // 임베딩·ego 등 추가 입력
    purple: { fill: '#ece6fb', stroke: '#8a72d6' },  // attention
    green:  { fill: '#dff0d8', stroke: '#6aa35a' },  // FFN·MLP head
    yellow: { fill: '#fdefc0', stroke: '#b8963a' },  // 예측 head·시뮬레이터
    gray:   { fill: '#e4e4e4', stroke: '#8a8a8a' },  // 정답·teacher
    white:  { fill: '#f5f5f5', stroke: '#a8a8a8' },  // Add & Norm
    red:    { fill: '#fbe0e0', stroke: '#c0392b' },
    // 논문 Figure의 색을 그대로 따를 때 (draw.io 기본 색 계열). ink = 같은 계열 글자색. 역할은 논문마다 fig.js에서 정하고 범례에 밝힌다 (CLIP: 보라 = text, 초록 = image).
    figPurple: { fill: '#e1d5e7', stroke: '#9673a6', ink: '#6a3f8f' },
    figGreen:  { fill: '#d5e8d4', stroke: '#82b366', ink: '#3f7030' },
    figBlue:   { fill: '#dae8fc', stroke: '#6c8ebf', ink: '#1f3f7a' },  // 정답 쌍·고른 칸 (cells의 hit, matrix·numTable의 대각)
    figOrange: { fill: '#ffe6cc', stroke: '#e08a3c', ink: '#a8551c' },  // 원본 Figure에 없던 단계 (step 기본)
    plain:     { fill: '#ffffff', stroke: '#9a9a9a', ink: '#222' },     // 빈 칸
    ghost:     { fill: '#fcfcfc', stroke: '#bdbdbd', ink: '#a6a6a6' },  // 이 줄에서 쓰지 않음 (점선)
  };
  // 큰 단계 패널 (논문 Figure의 큰 칸)
  const PANEL = {
    orange: { fill: '#fdf4e3', stroke: '#e3a35f' },
    blue:   { fill: '#e9eef9', stroke: '#7083c4' },
    gray:   { fill: '#f1f1f1', stroke: '#78b26a' },
    green:  { fill: '#eef6ea', stroke: '#78b26a' },
    purple: { fill: '#f2eefb', stroke: '#9d89e0' },
    frame:  { fill: '#fcfcfd', stroke: '#d8dae2' },  // frame 기본 (원본 Figure의 칸)
    zoom:   { fill: '#fffbf6', stroke: '#efcfae' },  // 확대 칸 (원본 Figure에 없는 내부)
  };
  const OUTLINE = { encoder: '#c9875a', decoder: '#5a9a4a', other: '#8a8fb8' };
  const LINE = { dark: '#333', purple: '#5b3fc4', gray: '#8a8a8a', red: '#c0392b', blue: '#2f5fb3' };
  const FONT = '"Pretendard","Apple SD Gothic Neo","PF Sans","Noto Sans KR",sans-serif';
  const SERIF = 'Georgia,"Times New Roman",serif';                           // 논문 Figure의 기호 칸 (T_1, I_1·T_2)
  const MONO = '"SF Mono",Menlo,Consolas,"Courier New",monospace';           // 문자열 입력 (캡션, class 이름)

  // 값의 출처별 글자 모양. paper = 논문에 적힘, code = 공개 코드에서 확인, est = 계산·추정
  const KIND = {
    paper: { color: '#2f5fb3', weight: 700 },
    code: { color: '#0b7a62', weight: 700, font: MONO },
    est: { color: '#8a8a8a', italic: true },
  };

  function tex(s, display) {
    try { return katex.renderToString(s, { throwOnError: true, displayMode: !!display }); }
    catch (e) { return '<span class="katex-error">' + s + '</span>'; }
  }
  // 문자열 안의 $..$ / $$..$$ 만 KaTeX로 바꾸고 나머지 HTML은 그대로 둔다.
  function rich(s) {
    if (s == null) return '';
    return String(s).replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, (m, a, b) => (a != null ? tex(a, true) : tex(b, false)));
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function darker(hex) {
    const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.round(v * 0.72));
    return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  const GEOM = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'width', 'height', 'd', 'points']);   // 숫자인지 볼 속성 (href의 base64에는 NaN 글자가 우연히 들어갈 수 있다)

  function Fig(stage, W, H, bl) {   // bl(n) = 식 배지 글자, bl(n, true) = HTML 배지 안쪽
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('font-family', FONT);
    stage.appendChild(svg);
    const ov = document.createElement('div'); ov.className = 'ov'; stage.appendChild(ov);
    const mk = (tag, attrs, parent) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) {
        if (GEOM.has(k) && /NaN|undefined/.test(attrs[k])) throw new Error(`<${tag}> ${k}="${attrs[k]}": 좌표나 크기가 숫자가 아님 (not a number)`);
        if (attrs[k] != null) e.setAttribute(k, attrs[k]);
      }
      (parent || svg).appendChild(e); return e;
    };
    const defs = mk('defs', {});
    for (const [k, c] of Object.entries(LINE)) {
      const m = mk('marker', { id: 'ah-' + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      mk('path', { d: 'M0,1 L10,5 L0,9 z', fill: c }, m);
    }
    // 그리는 순서: 패널 → 궤적 부채꼴·점선 그룹 → 선 → 블록 → 글자·배지
    const G = { panel: mk('g', {}), back: mk('g', {}), line: mk('g', {}), box: mk('g', {}), top: mk('g', {}) };
    const badges = new Set();   // 식 번호는 문자열로 비교한다 ('3a', 'A.1', '3.10')
    const addBadges = (n) => String(n).split(',').forEach((v) => badges.add(v.trim()));

    // SVG 글자. \n 줄바꿈, _x · _{..} 아래첨자, ^x · ^{..} 위첨자 (o.raw면 _ ^ 를 글자 그대로).
    function addText(parent, x, y, str, o = {}) {
      const lines = String(str).split('\n'); const size = o.size || 11; const lh = size * 1.2;
      const t = mk('text', {
        x, y: y - ((lines.length - 1) * lh) / 2, 'font-size': size, 'font-weight': o.weight || 400,
        fill: o.color || '#222', 'text-anchor': o.anchor || 'middle', 'dominant-baseline': 'central',
        'font-style': o.italic ? 'italic' : null, 'font-family': o.font || null,
      }, parent);
      lines.forEach((ln, i) => {
        let first = true;
        (o.raw ? [ln] : ln.split(/([_^](?:\{[^}]*\}|.))/)).forEach((p) => {
          if (!p) return;
          const ts = mk('tspan', { 'dominant-baseline': 'central' }, t);   // Safari는 <text>의 값을 물려주지 않는다
          if (first) { ts.setAttribute('x', x); if (i > 0) ts.setAttribute('dy', lh); first = false; }
          if (!o.raw && /^[_^]/.test(p)) {
            ts.textContent = p.slice(1).replace(/^\{|\}$/g, '');
            ts.setAttribute('font-size', size * 0.72);
            ts.setAttribute('baseline-shift', p[0] === '_' ? 'sub' : 'super');
          } else ts.textContent = p;
        });
      });
      return t;
    }
    // 공개 코드에서 확인한 값: 출처(파일:줄)를 모아 두고, 마우스를 올리면 보이게 한다
    const codeUses = [];
    const useCode = (kind, t, text, src) => { if (kind === 'code') { codeUses.push({ text, src }); mk('title', {}, t).textContent = src || ''; } return t; };
    const badgeWidth = (n) => { const s = bl(n); return s.length * 6 + 8 + 4 * s.replace(/[\x00-\xff]/g, '').length; };   // 한글처럼 넓은 글자는 4px씩 더
    const anchors = (cx, cy, w, h) => ({
      cx, cy, w, h, l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2,
      top: [cx, cy - h / 2], bottom: [cx, cy + h / 2], left: [cx - w / 2, cy], right: [cx + w / 2, cy],
    });

    const F = {
      W, H, svg, ov, rich, tex, badges, codeUses,
      // 논문 파일에서 새 부품을 직접 만들 때 쓰는 내부 도구: mk(tag, attrs, G.box) · G = 그리는 층(panel < back < line < box < top) · addText · anchors
      mk, G, addText, anchors, TONE, PANEL, LINE, SERIF, MONO,

      /** 큰 단계 칸. x,y = 왼쪽 위. title은 칸 위에 가운데. */
      panel({ x, y, w, h, title, tone = 'gray', dash = true }) {
        const c = PANEL[tone];
        mk('rect', { x, y, width: w, height: h, rx: 8, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.6, 'stroke-dasharray': dash ? '6 4' : null }, G.panel);
        if (title) addText(G.panel, x + w / 2, y - 11, title, { size: 13.5, weight: 500 });
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** 블록. x,y = 가운데. sub = 아래 작은 회색 글씨. kind·src = 그 글씨(sub가 없으면 label)에 든 값의 출처 (shape와 같다. 단, 빼면 출처 표시가 없다. 논문 값이면 'paper'). */
      box({ x, y, w = 100, h = 30, label = '', sub, tone = 'blue', r = 8, size = 12, dash, kind, src }) {
        const c = TONE[tone];
        mk('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: r, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.3, 'stroke-dasharray': dash ? '4 3' : null }, G.box);
        if (sub) { addText(G.box, x, y - 5, label, { size }); useCode(kind, addText(G.box, x, y + 8, sub, { size: 8.5, color: '#777', ...KIND[kind] }), sub, src); }
        else useCode(kind, addText(G.box, x, y, label, { size, ...KIND[kind] }), label, src);
        return anchors(x, y, w, h);
      },

      /** frozen / tunable 표시. x = 왼쪽 끝, y = 가운데. */
      pill({ x, y, text, tone = 'frozen' }) {
        const c = tone === 'frozen' ? { f: '#d8ecfb', s: '#5aa0d8', t: '#2d6fa8' } : { f: '#fde0d2', s: '#e07a50', t: '#c0552a' };
        text = text || tone; const w = text.length * 5.6 + 14;
        mk('rect', { x, y: y - 8, width: w, height: 16, rx: 8, fill: c.f, stroke: c.s, 'stroke-width': 1.1 }, G.top);
        addText(G.top, x + w / 2, y, text, { size: 9.5, color: c.t });
        return anchors(x + w / 2, y, w, 16);
      },

      /** 카메라 입력. x,y = 왼쪽 위. hrefs = 시점마다 실제 사진 하나 (빌드가 내장). 사진이 없으면 길 그림을 그린다. 반환값 cap = 캡션 아래 (화살표 시작점). */
      cams({ x, y, w, h = 34, views = ['front-left', 'front', 'front-right'], hrefs = [], caption }) {
        const tw = w / views.length, mid = (views.length - 1) / 2;
        views.forEach((v, i) => {
          const x0 = x + i * tw;
          if (hrefs[i]) mk('image', { href: hrefs[i], x: x0, y, width: tw, height: h, preserveAspectRatio: 'xMidYMid slice' }, G.box);
          else {   // 하늘 · 풀밭 · 길 · 차선. 옆 카메라일수록 길이 비스듬하다
            const hz = y + h * 0.4, cx = x0 + tw / 2, vx = cx + ((mid - i) / Math.max(1, mid)) * tw * 0.3;
            mk('rect', { x: x0, y, width: tw, height: h * 0.4, fill: '#d3e3f1' }, G.box);
            mk('rect', { x: x0, y: hz, width: tw, height: h * 0.6, fill: '#b9cba6' }, G.box);
            mk('path', { d: `M${vx - 2},${hz} L${vx + 2},${hz} L${cx + tw * 0.42},${y + h} L${cx - tw * 0.42},${y + h} Z`, fill: '#8b9099' }, G.box);
            mk('path', { d: `M${vx},${hz + 1} L${cx},${y + h}`, stroke: '#fff', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', fill: 'none' }, G.box);
          }
          mk('rect', { x: x0, y: y + h - 11, width: tw, height: 11, fill: '#222', opacity: 0.6 }, G.box);
          addText(G.box, x0 + tw / 2, y + h - 5, v, { size: 8.5, color: '#fff' });
          mk('rect', { x: x0, y, width: tw, height: h, fill: 'none', stroke: '#fff', 'stroke-width': 1 }, G.box);
        });
        if (caption) addText(G.box, x + w / 2, y + h + 12, caption, { size: 11.5 });
        return { ...anchors(x + w / 2, y + h / 2, w, h), cap: [x + w / 2, y + h + (caption ? 21 : 0)] };
      },

      /** 토큰 줄 (정사각형 n개). anchor = x가 가리키는 쪽: left | center | right. */
      tokens({ x, y, n = 5, size = 12, color = '#5b8fd6', anchor = 'left' }) {
        const w = n * size; const x0 = anchor === 'left' ? x : anchor === 'right' ? x - w : x - w / 2; const st = darker(color);
        for (let i = 0; i < n; i++) mk('rect', { x: x0 + i * size, y: y - size / 2, width: size, height: size, fill: color, stroke: st, 'stroke-width': 1 }, G.box);
        return anchors(x0 + w / 2, y, w, size);
      },

      /** 꺾은선 화살표. pts = [[x,y],...]. color: dark|purple|gray|red|blue. head: end|both|start|none. */
      arrow(pts, { color = 'dark', dash, head = 'end', w = 1.3 } = {}) {
        const d = 'M' + pts.map((p) => p.join(',')).join(' L'); const m = 'url(#ah-' + color + ')';
        return mk('path', {
          d, fill: 'none', stroke: LINE[color] || color, 'stroke-width': w, 'stroke-dasharray': dash ? '4 3' : null,
          'marker-end': head === 'end' || head === 'both' ? m : null, 'marker-start': head === 'both' || head === 'start' ? m : null,
        }, G.line);
      },
      line(pts, o = {}) { return F.arrow(pts, { ...o, head: 'none' }); },

      /** 텐서 shape. kind: paper(논문에 적힘, 파랑 굵게) | code(공개 코드에서 확인, 초록 고정폭. src: '파일:줄' 필수) | est(계산·추정, 회색 기울임). note = 뒤에 붙는 작은 회색 설명. */
      shape({ x, y, text, kind = 'paper', src, anchor = 'start', size = 10.5, note }) {
        const t = addText(G.top, x, y, text, { ...(KIND[kind] || KIND.est), size, anchor });
        useCode(kind, t, text, src);
        if (note) {
          const bb = t.getBBox();
          addText(G.top, anchor === 'end' ? bb.x - 6 : bb.x + bb.width + 6, y, note, { size: 8.5, color: '#999', anchor: anchor === 'end' ? 'end' : 'start' });
        }
        return t;
      },

      /** 일반 SVG 글자. */
      text({ x, y, text, size = 11, weight, color, anchor = 'middle', italic }) {
        return addText(G.top, x, y, text, { size, weight, color, anchor, italic });
      },

      /** HTML 조각 (KaTeX 가능). anchor: c(가운데) | l(왼쪽 끝) | r(오른쪽 끝) | tl(왼쪽 위). */
      html({ x, y, html, anchor = 'c', cls = 'tx', w, style }) {
        const d = document.createElement('div'); d.className = cls + ' ' + anchor;
        d.style.left = x + 'px'; d.style.top = y + 'px'; if (w) d.style.width = w + 'px'; if (style) d.style.cssText += style;
        d.innerHTML = rich(html); ov.appendChild(d);
        // HTML 안의 <span class="bdg">(n)</span> 배지도 그림 배지로 센다
        for (const m of String(html).matchAll(/class="bdg">\(([^()]*\d[^()]*)\)/g)) addBadges(m[1]);
        return d;
      },
      /** 논문 기호 chip. tex = LaTeX (달러 없이). */
      chip({ x, y, tex: t, anchor = 'c' }) { return F.html({ x, y, html: '$' + t + '$', anchor, cls: 'chip' }); },
      /** 점선 메모 상자. x,y = 왼쪽 위. tone: '' | 'purple'. */
      note({ x, y, w, html, tone = '' }) { return F.html({ x, y, html, anchor: 'tl', cls: 'note ' + tone, w }); },

      /** 식 번호 배지 (검정). n = 7 또는 '12,14'처럼 여러 개를 한 배지에. */
      badge({ x, y, n }) {
        addBadges(n);
        const s = bl(n); const w = badgeWidth(n);
        mk('rect', { x: x - w / 2, y: y - 9, width: w, height: 18, rx: 5, fill: '#1f1f1f' }, G.top);
        addText(G.top, x, y, s, { size: 10, weight: 700, color: '#fff' });
        return anchors(x, y, w, 18);
      },

      /** 더하기 노드 (⊕). label: '×'면 곱하기 노드. 원본 Figure에 있는 ⊕이고 주황이 "원본에 없던 단계"인 시트에서는 tone: 'plain'. */
      plus({ x, y, r = 10, tone = 'orange', label = '+' }) {
        const c = TONE[tone];
        mk('circle', { cx: x, cy: y, r, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.3 }, G.box);
        addText(G.box, x, y, label, { size: 15, color: tone === 'orange' ? '#b5602a' : c.ink || c.stroke });
        return anchors(x, y, 2 * r, 2 * r);
      },

      /** 후보 궤적 vocabulary: 한 점에서 퍼지는 여러 색 궤적. x,y,w,h = 영역. */
      vocab({ x, y, w, h, n = 60, seed = 7 }) {
        const R = rng(seed), oy = y + h / 2;
        for (let i = 0; i < n; i++) {
          const ey = y + R() * h, ex = x + w * (0.75 + 0.25 * R());
          const cy = oy + (ey - oy) * 0.4 + (R() - 0.5) * h * 0.15; const hue = Math.floor(R() * 360);
          mk('path', { d: `M${x},${oy} Q${x + w * 0.55},${cy} ${ex},${ey}`, fill: 'none', stroke: `hsl(${hue},70%,52%)`, 'stroke-width': 1, opacity: 0.9 }, G.back);
        }
        return { ...anchors(x + w / 2, oy, w, h), origin: [x, oy] };
      },

      /** 점수 매긴 후보: 회색 점선 궤적 + 점수 높은 hi개는 빨강. */
      scoreFan({ x, y, w, h, n = 26, hi = 6, seed = 3, caption, capAnchor = 'middle' }) {
        const R = rng(seed), oy = y + h / 2; const ends = [];
        for (let i = 0; i < n; i++) ends.push([x + w * (0.8 + 0.2 * R()), y + R() * h, i < hi]);
        ends.sort((a, b) => a[2] - b[2]).forEach(([ex, ey, red]) => {
          mk('path', { d: `M${x},${oy} Q${x + w * 0.5},${oy + (ey - oy) * 0.4} ${ex},${ey}`, fill: 'none', stroke: red ? '#d62828' : '#9a9a9a', 'stroke-width': red ? 1.6 : 0.8, 'stroke-dasharray': red ? null : '3 2', opacity: red ? 1 : 0.8 }, G.back);
        });
        if (caption) addText(G.top, capAnchor === 'end' ? x + w : x + w / 2, y + h + 11, caption, { size: 9.5, anchor: capAnchor });
        return anchors(x + w / 2, oy, w, h);
      },

      /** 작은 그림 한 장. href = 실제 이미지 (칸에 맞춰 가운데를 자른다, 빌드가 내장).
       *  이미지가 없으면 kind: bev(차선+차량, 빨강=ego) | lanes(지도 선) | grid(빈 격자) | lidar(점 고리) | sine(위치 인코딩). x,y = 왼쪽 위. */
      thumb({ x, y, w, h, href, kind = 'bev', seed = 5 }) {
        if (href) mk('image', { href, x, y, width: w, height: h, preserveAspectRatio: 'xMidYMid slice' }, G.box);
        mk('rect', { x, y, width: w, height: h, fill: href ? 'none' : '#fff', stroke: '#555', 'stroke-width': 1 }, G.box); const R = rng(seed);
        if (href) return anchors(x + w / 2, y + h / 2, w, h);
        if (kind === 'lidar') {   // 가운데(차)에서 퍼지는 점 고리
          for (let r = 1; r <= 4; r++) for (let a = 0; a < 16 + r * 6; a++) {
            const t = (a / (16 + r * 6)) * 2 * Math.PI, q = (r + (R() - 0.5) * 0.5) / 4.6;
            if (R() > 0.2) mk('circle', { cx: x + w / 2 + Math.cos(t) * q * w / 2, cy: y + h / 2 + Math.sin(t) * q * h / 2, r: 0.8, fill: '#3d6fb6' }, G.box);
          }
          mk('rect', { x: x + w / 2 - 2, y: y + h / 2 - 3.5, width: 4, height: 7, fill: '#d62828' }, G.box);
        } else if (kind === 'sine') {   // 사인 위치 인코딩: 세로 = 위치, 가로 = 채널
          const nx = 14, ny = 10;
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const v = 0.5 + 0.5 * Math.sin((j + 1) / Math.pow(12, i / nx) + (i % 2) * Math.PI / 2);
            mk('rect', { x: x + (i * w) / nx, y: y + (j * h) / ny, width: w / nx + 0.3, height: h / ny + 0.3, fill: `rgb(${Math.round(245 - 190 * v)},${Math.round(248 - 130 * v)},${Math.round(252 - 60 * v)})` }, G.box);
          }
          mk('rect', { x, y, width: w, height: h, fill: 'none', stroke: '#555', 'stroke-width': 1 }, G.box);
        } else if (kind === 'bev') {
          [0.33, 0.66].forEach((f) => mk('line', { x1: x + w * f, y1: y + 2, x2: x + w * f, y2: y + h - 2, stroke: '#999', 'stroke-dasharray': '3 3' }, G.box));
          for (let i = 0; i < 8; i++) mk('rect', { x: x + 4 + R() * (w - 12), y: y + 4 + R() * (h - 14), width: 5, height: 9, fill: '#3d6fb6' }, G.box);
          mk('rect', { x: x + w * 0.55, y: y + h * 0.45, width: 6, height: 10, fill: '#d62828' }, G.box);
        } else if (kind === 'lanes') {
          for (let i = 0; i < 10; i++) { const xx = x + 4 + (i * (w - 8)) / 9; mk('path', { d: `M${xx},${y + 2} Q${xx + w * 0.15},${y + h / 2} ${xx},${y + h - 2}`, fill: 'none', stroke: '#555', 'stroke-width': 0.8 }, G.box); }
        } else if (kind !== 'grid') throw new Error(`thumb kind: '${kind}' (bev | lanes | grid | lidar | sine)`);
        else {
          for (let i = 1; i < 6; i++) { mk('line', { x1: x + (i * w) / 6, y1: y, x2: x + (i * w) / 6, y2: y + h, stroke: '#bbb' }, G.box); mk('line', { x1: x, y1: y + (i * h) / 6, x2: x + w, y2: y + (i * h) / 6, stroke: '#bbb' }, G.box); }
        }
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** 점선 묶음 상자 (head 묶음 등). x,y = 왼쪽 위. */
      group({ x, y, w, h, label, color = '#666', labelPos = 'bottom' }) {
        mk('rect', { x, y, width: w, height: h, rx: 8, fill: 'none', stroke: color, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, G.back);
        if (label) addText(G.top, x + w / 2, labelPos === 'bottom' ? y + h + 14 : y - 9, label, { size: 11.5 });
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** Transformer 블록 (내부까지). cx = 블록 열 가운데, y = 위쪽 입력점.
       *  layers: ['self','ffn'](encoder 기본) | ['self','cross','ffn'](decoder 기본).
       *  self.sub / cross.sub = attention map shape, cross.q = Q shape 글자, cross.kv = K,V 글자, ffn.label.
       *  self·cross·ffn의 kind·src = 거기 적은 값의 출처 (box와 같다. cross는 sub와 Q에 함께). 층 수의 출처는 repKind·repSrc.
       *  반환: bottom(출력점), kvIn(cross-attn 왼쪽 K,V 입력점), l/r(점선 테두리 좌우). */
      transformer({ cx, y, bw = 150, kind = 'encoder', title, rep = '×L', repKind, repSrc, badge, layers, self = {}, cross = {}, ffn = {} }) {
        const col = OUTLINE[kind] || OUTLINE.other;
        const bl = cx - bw / 2, br = cx + bw / 2, rail = br + 12, ol = bl - 10, orr = rail + 10;
        title = title || (kind === 'encoder' ? 'Transformer\nencoder' : 'Transformer\ndecoder');
        layers = layers || (kind === 'encoder' ? ['self', 'ffn'] : ['self', 'cross', 'ffn']);
        let cur = y + 34; F.line([[cx, y], [cx, cur]]);
        const out = {};
        const addNorm = (fromY, splitY) => {
          const ay = fromY + 19;
          F.arrow([[cx, fromY], [cx, ay - 9]]);
          F.box({ x: cx, y: ay, w: bw, h: 18, label: 'Add & Norm', tone: 'white', size: 10.5, r: 6 });
          F.arrow([[cx, splitY], [rail, splitY], [rail, ay], [br, ay]]);   // residual
          return ay + 9;
        };
        for (const ly of layers) {
          const s0 = cur + 3; F.line([[cx, cur], [cx, s0]]);
          if (ly === 'self') {
            const s = s0 + 8, q = cx - bw * 0.32, v = cx + bw * 0.32, bt = s + 15;
            F.line([[cx, s0], [cx, s]]); F.line([[q, s], [v, s]]);
            [[q, 'Q'], [cx, 'K'], [v, 'V']].forEach(([xx, lab]) => {
              F.arrow([[xx, s], [xx, bt]]);
              addText(G.top, xx + 3, s + 7, lab, { size: 8.5, weight: 700, color: '#5b3fc4', anchor: 'start' });
            });
            F.box({ x: cx, y: bt + 15, w: bw, h: 30, label: self.label || 'Self-attention', sub: self.sub ?? 'attention map k×k', tone: 'purple', size: 11, kind: self.kind, src: self.src });
            cur = addNorm(bt + 30, s0);
          } else if (ly === 'cross') {
            const bt = s0 + 22;
            F.arrow([[cx, s0], [cx, bt]]);
            if (cross.q !== false) F.shape({ x: cx + 5, y: s0 + 12, text: cross.q || 'Q k×D', kind: cross.kind, src: cross.src });
            F.box({ x: cx, y: bt + 15, w: bw, h: 30, label: cross.label || 'Cross-attention', sub: cross.sub ?? 'attention map k×N', tone: 'purple', size: 11, kind: cross.sub === '' ? undefined : cross.kind, src: cross.src });
            out.kvIn = [bl, bt + 15];
            addText(G.top, ol - 4, bt + 25, cross.kv || 'K,V', { size: 8.5, weight: 700, color: '#5b3fc4', anchor: 'end' });
            cur = addNorm(bt + 30, s0);
          } else if (ly === 'ffn') {
            const bt = s0 + 12;
            F.arrow([[cx, s0], [cx, bt]]);
            F.box({ x: cx, y: bt + 11, w: bw, h: 22, label: ffn.label || 'FFN D → D_{ff} → D', tone: 'green', size: 10.5, r: 6, kind: ffn.kind, src: ffn.src });
            cur = addNorm(bt + 22, s0);
          }
        }
        const yEnd = cur + 12; F.line([[cx, cur], [cx, yEnd]]);
        mk('rect', { x: ol, y, width: orr - ol, height: yEnd - 4 - y, rx: 8, fill: 'none', stroke: col, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, G.back);
        addText(G.top, ol + 7, y + 15, title, { size: 10, weight: 700, color: col, anchor: 'start' });
        const rt = rep ? useCode(repKind, addText(G.top, orr - 7, y + 10, rep, { size: 10, weight: 700, color: col, anchor: 'end', ...KIND[repKind] }), rep, repSrc) : null;
        if (badge != null) {   // 배지가 반복 횟수(×12)를 가리지 않게 왼쪽으로 민다
          const bw2 = badgeWidth(badge) / 2;
          F.badge({ x: Math.min(orr - 40, (rt ? rt.getBBox().x : orr - 7) - 4 - bw2), y: y + 11, n: badge });
        }
        return { ...anchors((ol + orr) / 2, (y + yEnd - 4) / 2, orr - ol, yEnd - 4 - y), top: [cx, y], bottom: [cx, yEnd], kvIn: out.kvIn, cx };
      },

      /** 범례 (HTML). tensor: [[기호, 뜻]], extras: 같은 격자에 붙일 HTML, notes: 회색 줄, chips: [[LaTeX, 뜻]]. */
      legend({ x, y, w, pills = true, tensor = [], extras = [], notes = [], chips = [] }) {
        let h = '<div class="legend">';
        if (pills) h += '<div class="pills"><div><span class="pill frozen">frozen</span>' + M.frozen + '</div><div><span class="pill tunable">tunable</span>' + M.tunable + '</div></div>';
        if (tensor.length) h += '<h4>' + M.tensor + '</h4><div class="grid2">' + tensor.map(([s, d]) => `<div><b>${rich(s)}</b> ${rich(d)}</div>`).join('') + extras.map((e) => `<div>${rich(e)}</div>`).join('') + '</div>';
        if (notes.length) h += '<div class="notes">' + notes.map((n) => `<div>${rich(n)}</div>`).join('') + '</div>';
        if (chips.length) h += '<h4>' + M.symbols + '</h4><div class="chips">' + chips.map(([t, d]) => `<span class="chip">${tex(t)}</span><span>${rich(d)}</span>`).join('') + '</div>';
        h += '</div>';
        const d = document.createElement('div'); d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.width = w + 'px';
        d.innerHTML = h; ov.appendChild(d); return d;
      },

      // ── 아래는 논문 Figure의 모양을 그대로 따라 그릴 때 쓰는 부품 (이중 encoder · 대조학습 · 행렬) ──

      /** 큰 칸 (연한 바탕 실선, 제목은 원본 Figure처럼 칸 안 왼쪽 위). x,y = 왼쪽 위. mark = 확대 표식 글자, src = 오른쪽 위 회색 출처. tone: frame | zoom(확대 칸). */
      frame({ x, y, w, h, title, mark, src, tone = 'frame' }) {
        const c = PANEL[tone];
        mk('rect', { x, y, width: w, height: h, rx: 10, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.2 }, G.panel);
        if (mark) F.mark({ x: x + 22, y: y + 23, text: mark });
        if (title) addText(G.top, x + (mark ? 39 : 14), y + 23, title, { size: mark ? 13 : 14, weight: 700, anchor: 'start', color: '#111' });
        if (src) addText(G.top, x + w - 14, y + 23, src, { size: 9.5, color: '#6b6b6b', anchor: 'end' });
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** 사다리꼴 encoder (넓은 쪽 = 입력). x,y = 가운데. hl / hr = 왼쪽 / 오른쪽 변 높이. */
      trap({ x, y, w = 76, hl = 124, hr = 78, label = '', tone = 'blue', size = 12.5 }) {
        const c = TONE[tone], l = x - w / 2, r = x + w / 2;
        mk('polygon', { points: `${l},${y - hl / 2} ${r},${y - hr / 2} ${r},${y + hr / 2} ${l},${y + hl / 2}`, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, G.box);
        addText(G.box, x, y, label, { size, color: '#222' });
        const q = (hl + hr) / 4;   // 가운데 x에서 윤곽까지의 높이
        return { ...anchors(x, y, w, Math.max(hl, hr)), top: [x, y - q], bottom: [x, y + q] };
      },

      /** 원본 Figure에 없던 단계 (주황 둥근 상자). x,y = 가운데. sub = 상자 아래 작은 글씨. ghost = 이 줄에서 쓰지 않음(흐린 점선). */
      step({ x, y, w, h = 30, label = '', sub, tone = 'figOrange', size = 11, ghost }) {
        const c = TONE[ghost ? 'ghost' : tone];
        mk('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 6, fill: c.fill, stroke: c.stroke, 'stroke-width': 1.3, 'stroke-dasharray': ghost ? '4 3' : null }, G.box);
        addText(G.box, x, y, label, { size, color: ghost ? c.ink : '#222' });
        if (sub) addText(G.top, x, y + h / 2 + 11, sub, { size: 9.5, color: c.ink || '#777' });
        return anchors(x, y, w, h);
      },

      /** 임베딩 · 행렬 칸 하나 (각진 사각형 + serif 글자). x,y = 가운데. strong = 굵은 테두리(고른 벡터). */
      cell({ x, y, w, h, label, tone = 'plain', size = 11.5, strong }) {
        const c = TONE[tone];
        mk('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, fill: c.fill, stroke: (strong && c.ink) || c.stroke, 'stroke-width': strong ? 1.8 : 1.2 }, G.box);
        if (label) addText(G.box, x, y, label, { size, color: '#222' }).setAttribute('font-family', SERIF);
        return anchors(x, y, w, h);
      },

      /** 라벨 칸 줄 (T_1 … T_N). x,y = 첫 칸 가운데, w,h = 칸 하나. dir: row(가로줄) | col(세로줄). hit / strong = 정답 색 / 굵은 테두리로 그릴 칸 번호. 반환값 cells = 칸마다 anchors. */
      cells({ x, y, w, h, labels, dir = 'row', tone = 'plain', size, hit, strong }) {
        const row = dir === 'row', n = labels.length;
        const cells = labels.map((s, k) => F.cell({ x: row ? x + w * k : x, y: row ? y : y + h * k, w, h, label: s, tone: k === hit ? 'figBlue' : tone, size, strong: k === strong }));
        return { ...(row ? anchors(x + (w * (n - 1)) / 2, y, w * n, h) : anchors(x, y + (h * (n - 1)) / 2, w, h * n)), cells };
      },

      /** 유사도 행렬 (대각 칸 = 정답 쌍, 파랑). x,y = 왼쪽 위, cw,ch = 칸 하나, labels = 글자 2차원 배열. */
      matrix({ x, y, cw, ch, labels, size = 10.5 }) {
        labels.forEach((r, i) => r.forEach((s, j) => F.cell({ x: x + cw * j + cw / 2, y: y + ch * i + ch / 2, w: cw, h: ch, label: s, tone: i === j ? 'figBlue' : 'plain', size })));
        const w = cw * labels[0].length, h = ch * labels.length;
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** 숫자 표 (가상 숫자 예시). x,y = 왼쪽 위, rows = 글자 2차원 배열. 대각 칸 = 정답(파랑 굵게, 글자 크기 hitSize). */
      numTable({ x, y, cw, ch, rows, size = 10.5, hitSize = size }) {
        const c = TONE.figBlue;
        rows.forEach((r, i) => r.forEach((s, j) => {
          const hit = i === j, x0 = x + cw * j, y0 = y + ch * i;
          mk('rect', { x: x0, y: y0, width: cw, height: ch, fill: hit ? c.fill : '#fff', stroke: hit ? c.stroke : '#a9a9a9', 'stroke-width': 1 }, G.box);
          addText(G.box, x0 + cw / 2, y0 + ch / 2, s, { size: hit ? hitSize : size, weight: hit ? 700 : 400, color: hit ? c.ink : '#555' });
        }));
        const w = cw * rows[0].length, h = ch * rows.length;
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** 겹친 글 카드 (텍스트 배치: 캡션 n개). x,y = 앞 카드 왼쪽 위, n = 장 수, d = 어긋난 간격. */
      cards({ x, y, w, h, text, n = 4, d = 5, size = 10.5 }) {
        for (let k = n - 1; k >= 0; k--) mk('rect', { x: x + k * d, y: y + k * d, width: w, height: h, fill: '#fff', stroke: '#555', 'stroke-width': 1 }, G.box);
        addText(G.box, x + w / 2, y + h / 2, text, { size, color: '#333', raw: true }).setAttribute('font-family', MONO);
        return anchors(x + w / 2, y + h / 2, w, h);
      },

      /** 겹친 사진 (이미지 배치, 정사각형으로 잘라 넣음). x,y = 앞 사진 왼쪽 위, size = 한 변, hrefs = fig.js 기준 상대 경로 (빌드가 내장). */
      photos({ x, y, size, hrefs, d = 6 }) {
        for (let k = hrefs.length - 1; k >= 0; k--) {
          mk('image', { href: hrefs[k], x: x + k * d, y: y + k * d, width: size, height: size, preserveAspectRatio: 'xMidYMid slice' }, G.box);
          mk('rect', { x: x + k * d, y: y + k * d, width: size, height: size, fill: 'none', stroke: '#333', 'stroke-width': 0.8 }, G.box);
        }
        return anchors(x + size / 2, y + size / 2, size, size);
      },

      /** 확대 표식 (주황 원 + 글자 하나). 원본 Figure의 자리와 그 확대 칸을 같은 글자로 잇는다. 문장 안에서는 <span class="mk">가</span>. */
      mark({ x, y, text }) {
        mk('circle', { cx: x, cy: y, r: 10, fill: '#e8842c', stroke: '#fff', 'stroke-width': 1.5 }, G.top);
        addText(G.top, x, y + 0.5, text, { size: 11, weight: 700, color: '#fff' });
        return anchors(x, y, 20, 20);
      },

      /** 문장(HTML) 안에 넣는 식 배지. 반환 = HTML 문자열. 그림 배지로 센다. */
      bdg(n) { addBadges(n); return '<span class="bdg">' + bl(n, true) + '</span>'; },
      /** 문장·범례 안에 넣는 색 견본. 반환 = HTML 문자열. tone = TONE 이름, dash = 점선 테두리. */
      swatch(tone, dash) {
        const c = TONE[tone];
        return `<span style="display:inline-block;width:12px;height:11px;background:${c.fill};border:1.2px ${dash ? 'dashed' : 'solid'} ${c.stroke};vertical-align:-1.5px;margin-right:4px"></span>`;
      },
      /** 한 줄 범례 (그림 맨 아래). x,y = 왼쪽 위. items = HTML 문자열 목록 (swatch · pill · bdg · mk + 뜻). */
      legendRow({ x, y, w, items }) { return F.html({ x, y, w, anchor: 'tl', cls: 'lgrow', html: items.map((s) => '<span>' + s + '</span>').join('') }); },
    };
    return F;
  }

  /** 페이지 전체: 제목 → 그림 → 수식 카드 → 자동 점검 줄.
   *  spec = { lang: 'ko' | 'en', title ('<모델 이름> Architecture'), subtitle, W, H, draw(F), eqTitle, eqs: [{ n, title, tex, where, desc, src }], badgePrefix, code: { url, commit } }
   *  code = 값을 확인한 공개 코드. 코드 값(kind: 'code', class="code")을 쓰면 꼭 적는다. 부제 아래에 세 가지 표시의 뜻과 저장소가 나온다.
   *  badgePrefix = 식 배지 글자 앞말. 기본은 없음 = "(n)". '식 '이면 그림 배지 · 카드 배지가 "식 n" (논문 Figure가 이미 (1)(2)(3)을 쓸 때). */
  function render(spec) {
    const lang = spec.lang == null ? 'ko' : spec.lang;
    if (!MSG[lang]) throw new Error(`lang: '${lang}'. 'ko' 또는 'en'만 쓸 수 있음 (use 'ko' or 'en')`);
    M = MSG[lang]; document.documentElement.lang = lang;
    document.title = spec.title;
    const app = document.getElementById('app');
    app.innerHTML = `<div class="page"><header><h1>${rich(spec.title)}</h1><p>${rich(spec.subtitle || '')}</p><p id="pf-src" hidden></p></header>
      <div class="scroll"><div class="stage" id="pf-stage"></div></div>
      <section class="eqs"><h2>${rich(spec.eqTitle || M.eqTitle)}</h2><div class="eqgrid" id="pf-eqs"></div></section>
      <div class="status" id="pf-status"></div></div>`;
    const stage = document.getElementById('pf-stage');
    // 식 배지 글자: 기본 "(n)". HTML 배지는 번호를 <span>으로 싸서 앞말과 따로 조판한다 (한 덩어리로 두면 "식 5"처럼 일부 숫자의 자간이 달라진다).
    const bl = (n, html) => (spec.badgePrefix == null ? '(' + n + ')' : spec.badgePrefix + (html ? '<span>' + n + '</span>' : n));
    const F = Fig(stage, spec.W, spec.H, bl);
    spec.draw(F);

    const grid = document.getElementById('pf-eqs');
    (spec.eqs || []).forEach((e) => {
      const c = document.createElement('div'); c.className = 'card';
      c.innerHTML = `<div class="hd"><span class="bdg">${bl(e.n, true)}</span> ${rich(e.title)}${e.src ? `<span class="src">${rich(e.src)}</span>` : ''}</div>
        <div class="math">${tex(e.tex, true)}</div>
        <div class="where">${M.where} · ${rich(e.where || '')}</div>
        ${e.desc ? `<div class="desc">${rich(e.desc)}</div>` : ''}`;
      grid.appendChild(c);
    });

    // 공개 코드의 값을 썼으면 부제 아래에 표시의 뜻과 저장소를 적는다
    if (F.codeUses.length || app.querySelector('.code')) {
      const p = document.getElementById('pf-src'); const { url = '', commit = '' } = spec.code || {}; p.hidden = false;
      p.innerHTML = `<b class="paper">${M.paper}</b> = ${M.paperIs} · <span class="code">${M.code}</span> = ${M.codeIs} (${/^https?:/.test(url) ? `<a href="${url}">${url.replace(/^https?:\/\//, '')}</a>` : url}, commit ${commit}) · <span class="est">${M.est}</span> = ${M.estIs}`;
    }

    // 자동 점검은 이미지와 글꼴이 다 들어온 뒤에 한다 (그 전에는 크기가 0이라 넘침을 놓친다)
    const run = () => check(spec, lang, app, stage, F);
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  }

  /** 자동 점검: KaTeX 오류, 배지 없는 식, 카드 없는 배지, 그림 밖으로 나간 것, 카드보다 긴 식, 내장되지 않은 이미지, 영어 시트에 남은 한글, 제목 형식, 코드 값의 저장소와 출처 */
  function check(spec, lang, app, stage, F) {
    const eqs = spec.eqs || [];
    const nums = new Set(eqs.map((e) => String(e.n)));
    const missing = eqs.filter((e) => !F.badges.has(String(e.n)) && !/그림에 없음|not in the figure/i.test(e.where || '')).map((e) => e.n);
    const orphan = [...F.badges].filter((n) => !nums.has(n));
    const sr = stage.getBoundingClientRect();
    const overflow = [...F.ov.children].filter((d) => { const r = d.getBoundingClientRect(); return r.left < sr.left - 1 || Math.max(r.right, r.left + d.scrollWidth) > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1; }).map((d) => d.textContent.trim().slice(0, 20) || d.innerHTML.slice(0, 20));
    const bb = F.svg.getBBox();
    if (bb.x < -1 || bb.y < -1 || bb.x + bb.width > spec.W + 1 || bb.y + bb.height > spec.H + 1) {
      overflow.push(`SVG x ${Math.round(bb.x)}–${Math.round(bb.x + bb.width)}, y ${Math.round(bb.y)}–${Math.round(bb.y + bb.height)} (W ${spec.W}, H ${spec.H})`);
    }
    const images = [...stage.querySelectorAll('img, image')].map((e) => e.getAttribute('src') || e.getAttribute('href') || '').filter((u) => !u.startsWith('data:'));
    const kerr = document.querySelectorAll('.katex-error').length;
    const title = /^\S.* Architecture$/.test(spec.title || '') ? '' : `'${spec.title}'`;
    const hangul = lang === 'en' ? [...new Set(app.textContent.match(/[ㄱ-ㆎ가-힣]+/g) || [])].slice(0, 10) : [];
    const codeUses = [...F.codeUses, ...[...app.querySelectorAll('.code')].filter((e) => !e.closest('#pf-src')).map((e) => ({ text: e.textContent, src: e.title }))];
    const noRepo = codeUses.length && !(spec.code && spec.code.url && spec.code.commit) ? `(${codeUses.length})` : '';
    const noSrc = codeUses.filter((u) => !/\S:\d+/.test(u.src || '')).map((u) => u.text);
    // 카드 폭은 창을 따라가므로, 어느 창에서 열어도 결과가 같게 그림 폭으로 맞추고 잰다
    const grid = document.getElementById('pf-eqs');
    grid.style.width = `${spec.W}px`; grid.style.gridTemplateColumns = '1fr 1fr';
    const wide = [...grid.querySelectorAll('.card .math')].flatMap((m, i) => (m.scrollWidth > m.clientWidth + 1 ? [eqs[i].n] : []));
    grid.style.width = grid.style.gridTemplateColumns = '';
    const st = document.getElementById('pf-status');
    const extra = [[M.title, title], [M.missing, missing.join(',')], [M.orphan, orphan.join(',')], [M.overflow, overflow.join(' | ')], [M.wide, wide.join(',')], [M.images, images.join(', ')], [M.hangul, hangul.join(' ')], [M.noRepo, noRepo], [M.noSrc, noSrc.join(' | ')]].filter(([, v]) => v);
    const ok = !kerr && !extra.length;
    st.className = 'status' + (ok ? '' : ' bad');
    st.dataset.ok = ok; st.dataset.katex = typeof katex !== 'undefined'; st.dataset.lang = lang;
    st.dataset.pageW = spec.W; st.dataset.pageH = Math.ceil(app.getBoundingClientRect().bottom + window.scrollY);
    st.textContent = M.check(nums.size, [...F.badges].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join(','), kerr) + extra.map(([k, v]) => ` · ${k} ${v}`).join('');
  }

  window.PaperFig = { render, rich, tex };
})();
