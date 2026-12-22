(function () {
  'use strict';
  if (window.__annoLoaded) return;
  window.__annoLoaded = true;

  var KEY = 'html-anno:v1:' + document.title;
  var SEL = 'h1,h2,h3,h4,p,li,figure,tr,.eq,.eqbox,.box,.block,.abstract,.tablewrap,.authors,.affil,.subtitle,.fn,.note,header,section';
  var COLORS = ['#e5484d', '#3b82f6', '#22a35a', '#f5c518'];
  var SVGNS = 'http://www.w3.org/2000/svg';

  var anchors = Array.prototype.slice.call(document.querySelectorAll(SEL));
  var anchorIndex = new Map();
  anchors.forEach(function (el, i) { anchorIndex.set(el, i); });

  var state = { updated: 0, items: [] };
  var undoStack = [], redoStack = [];
  var mode = 'view', color = COLORS[0], size = 3, seq = 0;
  var savedHandle = null;

  function fingerprint(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24); }
  function newId() { seq += 1; return Date.now().toString(36) + '-' + seq; }
  function safeColor(c) { return /^#[0-9a-f]{6}$/i.test(c) ? c : COLORS[0]; }

  function readJSON(text) { try { return JSON.parse(text); } catch (e) { return null; } }
  function load() {
    var candidates = [];
    var tag = document.getElementById('anno-data');
    if (tag) candidates.push(readJSON(tag.textContent));
    try { candidates.push(readJSON(localStorage.getItem(KEY))); } catch (e) {}
    candidates.forEach(function (c) {
      if (c && Array.isArray(c.items) && (c.updated || 0) >= state.updated) state = c;
    });
  }
  function persist() {
    state.updated = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ---- DOM ------------------------------------------------------------
  var style = document.createElement('style');
  style.id = 'anno-style';
  style.textContent = [
    '#anno-root{position:absolute;left:0;top:0;width:100%;height:0;z-index:40}',
    '#anno-svg{position:absolute;left:0;top:0;width:100%;overflow:visible;pointer-events:none;touch-action:auto}',
    '#anno-root[data-mode=pen] #anno-svg,#anno-root[data-mode=hl] #anno-svg,#anno-root[data-mode=erase] #anno-svg,#anno-root[data-mode=text] #anno-svg{pointer-events:auto;touch-action:none;cursor:crosshair}',
    '#anno-root[data-mode=erase] #anno-svg{cursor:cell}',
    '#anno-root[data-mode=text] #anno-svg{cursor:text}',
    '#anno-svg path{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}',
    '#anno-root[data-mode=erase] #anno-svg path{pointer-events:stroke}',
    '.anno-note{position:absolute;min-width:150px;max-width:300px;background:#fff8c9;color:#23211a;border:1px solid #d9c56a;border-top:4px solid var(--anno-c,#e5484d);border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.25);font:14px/1.5 "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;word-break:keep-all}',
    '.anno-grip{display:flex;justify-content:space-between;align-items:center;height:20px;padding:0 3px 0 8px;cursor:move;color:#8a7d3c;font-size:11px;user-select:none;touch-action:none}',
    '.anno-grip button{all:unset;cursor:pointer;width:18px;height:18px;line-height:18px;text-align:center;border-radius:4px;font-size:14px}',
    '.anno-grip button:hover{background:rgba(0,0,0,.1)}',
    '.anno-txt{padding:0 9px 8px;min-height:30px;outline:none;white-space:pre-wrap;cursor:text}',
    '#anno-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:60;width:max-content;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px;max-width:calc(100vw - 16px);padding:6px 8px;border-radius:12px;background:#ffffff;color:#1e2126;border:1px solid #cfccc3;box-shadow:0 4px 18px rgba(0,0,0,.28);font:13px/1.2 "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}',
    '#anno-bar button{all:unset;box-sizing:border-box;padding:6px 9px;border-radius:7px;cursor:pointer;white-space:nowrap}',
    '#anno-bar button:hover{background:#ece9e1}',
    '#anno-bar button:focus-visible{outline:2px solid #3b82f6}',
    '#anno-bar button[aria-pressed=true]{background:#2c5c8f;color:#fff}',
    '#anno-bar button.anno-dot{width:22px;height:22px;padding:0;border-radius:50%;border:2px solid transparent}',
    '#anno-bar button.anno-dot[aria-pressed=true]{border-color:#1e2126;outline:1px solid #fff;outline-offset:-4px}',
    '#anno-bar i{width:1px;height:20px;background:#cfccc3;margin:0 3px}',
    '#anno-bar input{width:62px;accent-color:#2c5c8f}',
    '#anno-bar[data-closed=true]>*:not(.anno-toggle){display:none}',
    '#anno-bar[data-closed=true]{left:auto;right:14px;transform:none}',
    '#anno-toast{position:fixed;left:50%;bottom:72px;transform:translateX(-50%);z-index:61;padding:7px 12px;border-radius:8px;background:#1e2126;color:#fff;font:13px "Malgun Gothic",system-ui,sans-serif;opacity:0;transition:opacity .2s;pointer-events:none}',
    '@media (prefers-color-scheme: dark){#anno-bar{background:#26292e;color:#e4e4e0;border-color:#44484f}#anno-bar button:hover{background:#363a41}#anno-bar i{background:#44484f}#anno-bar button.anno-dot[aria-pressed=true]{border-color:#fff;outline-color:#26292e}}',
    '@media print{#anno-bar,#anno-toast,.anno-grip{display:none!important}.anno-note{box-shadow:none}}'
  ].join('\n');
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = 'anno-root';
  root.setAttribute('data-mode', 'view');
  var svg = document.createElementNS(SVGNS, 'svg');
  svg.id = 'anno-svg';
  root.appendChild(svg);
  document.body.appendChild(root);

  var toast = document.createElement('div');
  toast.id = 'anno-toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  var toastTimer = 0;
  function say(msg) {
    toast.textContent = msg;
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.style.opacity = '0'; }, 2400);
  }

  // ---- geometry -------------------------------------------------------
  function makeAnchor(px, py) {
    var cx = px - window.scrollX, cy = py - window.scrollY, found = null;
    var stack = document.elementsFromPoint(cx, cy);
    for (var i = 0; i < stack.length; i++) {
      if (root.contains(stack[i])) continue;
      var c = stack[i].closest(SEL);
      if (c && anchorIndex.has(c)) { found = c; break; }
    }
    if (!found) return { i: -1, f: '', w: 1, ax: 0, ay: 0 };
    var r = found.getBoundingClientRect();
    return { i: anchorIndex.get(found), f: fingerprint(found), w: r.width, ax: r.left + window.scrollX, ay: r.top + window.scrollY };
  }
  function resolve(a) {
    if (a.i < 0) return { x: 0, y: 0, s: 1 };
    var el = anchors[a.i];
    if (!el || fingerprint(el) !== a.f) {
      el = null;
      for (var i = 0; i < anchors.length; i++) { if (fingerprint(anchors[i]) === a.f) { el = anchors[i]; break; } }
    }
    if (!el) return { x: a.ax, y: a.ay, s: 1 };
    var r = el.getBoundingClientRect();
    var scales = el.tagName === 'FIGURE' || el.classList.contains('eq') || el.classList.contains('eqbox');
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, s: scales && a.w ? r.width / a.w : 1 };
  }
  function pathData(pts) {
    if (pts.length < 2) return 'M' + pts[0][0] + ' ' + pts[0][1] + 'l.01 0';
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += 'Q' + pts[i][0] + ' ' + pts[i][1] + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
    }
    var last = pts[pts.length - 1];
    return d + 'L' + last[0] + ' ' + last[1];
  }

  // ---- rendering ------------------------------------------------------
  var views = new Map();
  function strokeView(it) {
    var p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('data-id', it.id);
    p.setAttribute('stroke', safeColor(it.color));
    p.setAttribute('stroke-width', it.width);
    if (it.tool === 'hl') p.setAttribute('stroke-opacity', '0.38');
    p.setAttribute('d', pathData(it.pts));
    svg.appendChild(p);
    return p;
  }
  function noteView(it) {
    var n = document.createElement('div');
    n.className = 'anno-note';
    n.setAttribute('data-id', it.id);
    n.style.setProperty('--anno-c', safeColor(it.color));
    var grip = document.createElement('div');
    grip.className = 'anno-grip';
    grip.textContent = '메모';
    var del = document.createElement('button');
    del.type = 'button';
    del.textContent = '×';
    del.title = '메모 삭제';
    del.setAttribute('aria-label', '메모 삭제');
    grip.appendChild(del);
    var txt = document.createElement('div');
    txt.className = 'anno-txt';
    txt.contentEditable = 'true';
    txt.textContent = it.text || '';
    n.appendChild(grip);
    n.appendChild(txt);
    root.appendChild(n);

    del.addEventListener('click', function () { removeItems([it], true); });
    txt.addEventListener('input', function () { it.text = txt.innerText; persist(); });
    txt.addEventListener('blur', function () {
      it.text = txt.innerText;
      if (!it.text.trim()) {
        removeItems([it], false);
        undoStack = undoStack.filter(function (u) { return !(u.op === 'add' && u.items[0] === it); });
      }
      persist();
    });
    var drag = null;
    grip.addEventListener('pointerdown', function (e) {
      if (e.target === del) return;
      drag = { sx: e.pageX, sy: e.pageY, x: it.x, y: it.y };
      grip.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    grip.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var s = resolve(it.a).s || 1;
      it.x = drag.x + (e.pageX - drag.sx) / s;
      it.y = drag.y + (e.pageY - drag.sy) / s;
      place(it);
    });
    function end() { if (drag) { drag = null; persist(); } }
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
    return n;
  }
  function place(it) {
    var v = views.get(it.id);
    if (!v) return;
    var o = resolve(it.a);
    if (it.type === 'stroke') {
      v.setAttribute('transform', 'translate(' + o.x + ' ' + o.y + ') scale(' + o.s + ')');
    } else {
      v.style.left = (o.x + it.x * o.s) + 'px';
      v.style.top = (o.y + it.y * o.s) + 'px';
    }
  }
  function mount(it) {
    views.set(it.id, it.type === 'stroke' ? strokeView(it) : noteView(it));
    place(it);
  }
  function unmount(it) {
    var v = views.get(it.id);
    if (v && v.parentNode) v.parentNode.removeChild(v);
    views.delete(it.id);
  }
  function layout() {
    svg.style.height = '0';
    svg.style.height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) + 'px';
    state.items.forEach(place);
  }
  var layoutQueued = false;
  function queueLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(function () { layoutQueued = false; layout(); });
  }

  // ---- edits ----------------------------------------------------------
  function record(op, items) {
    undoStack.push({ op: op, items: items });
    if (undoStack.length > 200) undoStack.shift();
    redoStack = [];
    refreshButtons();
  }
  function addItems(items) { items.forEach(function (it) { state.items.push(it); mount(it); }); persist(); }
  function dropItems(items) {
    items.forEach(function (it) {
      var i = state.items.indexOf(it);
      if (i >= 0) state.items.splice(i, 1);
      unmount(it);
    });
    persist();
  }
  function removeItems(items, undoable) {
    dropItems(items);
    if (undoable) record('del', items);
  }
  function applyEntry(entry, invert) {
    var add = (entry.op === 'add') !== invert;
    if (add) addItems(entry.items); else dropItems(entry.items);
  }
  function undo() {
    var e = undoStack.pop();
    if (!e) return;
    applyEntry(e, true);
    redoStack.push(e);
    refreshButtons();
  }
  function redo() {
    var e = redoStack.pop();
    if (!e) return;
    applyEntry(e, false);
    undoStack.push(e);
    refreshButtons();
  }

  // ---- pointer input --------------------------------------------------
  var current = null, erased = null;
  function addPoint(e) {
    var o = current.origin;
    var x = +((e.pageX - o.x) / o.s).toFixed(1), y = +((e.pageY - o.y) / o.s).toFixed(1);
    var pts = current.item.pts, last = pts[pts.length - 1];
    if (!last || Math.hypot(x - last[0], y - last[1]) > 0.7) pts.push([x, y]);
  }
  function eraseAt(e) {
    var cx = e.clientX, cy = e.clientY;
    [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].forEach(function (d) {
      document.elementsFromPoint(cx + d[0], cy + d[1]).forEach(function (el) {
        if (el.tagName && el.tagName.toLowerCase() === 'path' && svg.contains(el)) {
          var id = el.getAttribute('data-id');
          var it = state.items.filter(function (x) { return x.id === id; })[0];
          if (it) { dropItems([it]); erased.push(it); }
        }
      });
    });
  }
  function createNote(px, py) {
    var a = makeAnchor(px, py);
    var o = resolve(a);
    var it = { id: newId(), type: 'note', a: a, x: (px - o.x) / o.s, y: (py - o.y) / o.s, text: '', color: color };
    addItems([it]);
    record('add', [it]);
    setMode('view');
    setTimeout(function () { var v = views.get(it.id); if (v) v.querySelector('.anno-txt').focus(); }, 0);
  }
  svg.addEventListener('pointerdown', function (e) {
    if (mode === 'view' || e.button !== 0) return;
    e.preventDefault();
    if (mode === 'text') { createNote(e.pageX, e.pageY); return; }
    svg.setPointerCapture(e.pointerId);
    if (mode === 'erase') { erased = []; eraseAt(e); return; }
    var a = makeAnchor(e.pageX, e.pageY);
    var item = {
      id: newId(), type: 'stroke', tool: mode, color: color,
      width: mode === 'hl' ? Math.max(10, size * 5) : size, a: a, pts: []
    };
    current = { item: item, origin: resolve(a), view: null };
    addPoint(e);
    current.view = strokeView(item);
    current.view.setAttribute('transform', 'translate(' + current.origin.x + ' ' + current.origin.y + ') scale(' + current.origin.s + ')');
  });
  svg.addEventListener('pointermove', function (e) {
    if (erased) { eraseAt(e); return; }
    if (!current) return;
    var list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    if (list.length) list.forEach(addPoint); else addPoint(e);
    current.view.setAttribute('d', pathData(current.item.pts));
  });
  function finish() {
    if (erased) {
      if (erased.length) record('del', erased);
      erased = null;
      return;
    }
    if (!current) return;
    var c = current;
    current = null;
    svg.removeChild(c.view);
    addItems([c.item]);
    record('add', [c.item]);
  }
  svg.addEventListener('pointerup', finish);
  svg.addEventListener('pointercancel', finish);

  // ---- toolbar --------------------------------------------------------
  var bar = document.createElement('div');
  bar.id = 'anno-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', '필기 도구');
  var modeButtons = {}, colorButtons = {};
  function button(label, title, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', fn);
    bar.appendChild(b);
    return b;
  }
  function sep() { bar.appendChild(document.createElement('i')); }
  function setMode(m) {
    mode = m;
    root.setAttribute('data-mode', m);
    Object.keys(modeButtons).forEach(function (k) { modeButtons[k].setAttribute('aria-pressed', String(k === m)); });
  }
  [['view', '읽기', '링크를 누르고 글자를 선택하는 일반 상태 (Esc)'], ['pen', '펜', '자유롭게 그리기'], ['hl', '형광펜', '반투명하게 칠하기'], ['text', '메모', '누른 자리에 글 상자 만들기'], ['erase', '지우개', '그린 선 지우기']].forEach(function (d) {
    modeButtons[d[0]] = button(d[1], d[2], function () { setMode(d[0]); });
  });
  sep();
  function setColor(c) {
    color = c;
    Object.keys(colorButtons).forEach(function (k) { colorButtons[k].setAttribute('aria-pressed', String(k === c)); });
  }
  COLORS.forEach(function (c, i) {
    var names = ['빨강', '파랑', '초록', '노랑'];
    var b = button('', names[i], function () { setColor(c); });
    b.className = 'anno-dot';
    b.style.background = c;
    b.setAttribute('aria-label', names[i]);
    colorButtons[c] = b;
  });
  var range = document.createElement('input');
  range.type = 'range'; range.min = '1'; range.max = '10'; range.value = String(size);
  range.title = '굵기'; range.setAttribute('aria-label', '굵기');
  range.addEventListener('input', function () { size = +range.value; });
  bar.appendChild(range);
  sep();
  var undoBtn = button('되돌리기', '되돌리기 (Ctrl+Z)', undo);
  var redoBtn = button('다시', '다시 실행 (Ctrl+Y)', redo);
  button('전체 삭제', '이 문서의 필기를 모두 지우기', function () {
    if (!state.items.length) return;
    if (!window.confirm('이 문서의 필기를 모두 지울까요?')) return;
    var all = state.items.slice();
    dropItems(all);
    record('del', all);
    say('모두 지웠습니다. 되돌리기로 복구할 수 있습니다.');
  });
  button('HTML 저장', '필기를 포함한 HTML 파일로 저장', save);
  var toggle = button('접기', '도구 모음 접기/펴기', function () {
    var closed = bar.getAttribute('data-closed') !== 'true';
    bar.setAttribute('data-closed', String(closed));
    toggle.textContent = closed ? '필기' : '접기';
    if (closed) setMode('view');
  });
  toggle.classList.add('anno-toggle');
  function refreshButtons() {
    undoBtn.style.opacity = undoStack.length ? '1' : '.4';
    redoBtn.style.opacity = redoStack.length ? '1' : '.4';
  }
  document.body.appendChild(bar);

  // ---- saving ---------------------------------------------------------
  function serialize() {
    var copy = document.documentElement.cloneNode(true);
    ['#anno-root', '#anno-style', '#anno-bar', '#anno-toast', '#anno-data'].forEach(function (s) {
      var n = copy.querySelector(s);
      if (n && n.parentNode) n.parentNode.removeChild(n);
    });
    var data = document.createElement('script');
    data.type = 'application/json';
    data.id = 'anno-data';
    data.textContent = JSON.stringify(state).replace(/</g, '\\u003c');
    var me = copy.querySelector('#anno-script');
    me.parentNode.insertBefore(data, me);
    return '<!DOCTYPE html>\n' + copy.outerHTML;
  }
  window.__annoSerialize = serialize;
  function fileName() {
    var name = decodeURIComponent(location.pathname.split('/').pop() || '');
    return /\.html?$/i.test(name) ? name : document.title + '.html';
  }
  function save() {
    persist();
    var html = serialize();
    if (window.showSaveFilePicker) {
      var pick = savedHandle ? Promise.resolve(savedHandle) : window.showSaveFilePicker({
        suggestedName: fileName(),
        types: [{ description: 'HTML', accept: { 'text/html': ['.html'] } }]
      });
      pick.then(function (h) {
        savedHandle = h;
        return h.createWritable().then(function (w) {
          return w.write(html).then(function () { return w.close(); });
        });
      }).then(function () { say('저장했습니다.'); }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        savedHandle = null;
        download(html);
      });
    } else {
      download(html);
    }
  }
  function download(html) {
    var url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    say('필기를 포함한 HTML을 내려받았습니다.');
  }

  // ---- startup --------------------------------------------------------
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === 'Escape' && !typing) { setMode('view'); return; }
    if (typing || !(e.ctrlKey || e.metaKey)) return;
    var k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
  });
  load();
  state.items = state.items.filter(function (it) { return it.type !== 'note' || (it.text || '').trim(); });
  state.items.forEach(mount);
  setMode('view');
  setColor(COLORS[0]);
  refreshButtons();
  layout();
  window.addEventListener('resize', queueLayout);
  window.addEventListener('beforeprint', layout);
  window.addEventListener('afterprint', layout);
  window.addEventListener('load', layout);
  if (window.ResizeObserver) new ResizeObserver(queueLayout).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();
