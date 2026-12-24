"""넘기기 전 자동 점검. 파일 구조, 글 넘침과 겹침, 작은 글자, 클릭과 노트, 쓰지 않는 표기를 본다. 내용이 논문과 맞는지는 보지 못한다."""
import re
import zipfile
from lxml import etree
from pptx import Presentation
from pptx.oxml.ns import qn
from . import fonts
from .deck import ph, theme_font
from .render import clicks
from .text import width_pt

IN, W, H = 914400, 13.3334, 7.5
SMALL = 12      # 그림 속 글자의 하한(pt). 첨자는 빼고 본다
BANNED = [('원기호 번호', re.compile('[\u2460-\u24ff\u2776-\u2793]')), ('이모지', re.compile('[\U0001F000-\U0001FAFF\u2705\u274c\u2744\u2B50\uFE0F]')), ('긴 줄표', re.compile('\u2014')), ('공부 노트 표기', re.compile(r'\[(보충|내 해석|해석|질문|확인|코드|Added|Appendix)[^\]]*\]|\(개념도\)|\(가상')), ('가운뎃점 나열', re.compile(r'[가-힣A-Za-z]\s*·\s*[가-힣]'))]


def _fallback(e): return any(a.tag.endswith('}Fallback') for a in e.iterancestors())
def _choice(e): return any(a.tag.endswith('}Choice') for a in e.iterancestors())


def _xf(e):
    x = e.find(qn('p:grpSpPr') + '/' + qn('a:xfrm')) if e.tag == qn('p:grpSp') else e.find(qn('p:xfrm')) if e.tag == qn('p:graphicFrame') else e.find(qn('p:spPr') + '/' + qn('a:xfrm'))
    return x


def leaves(slide):
    """묶음을 풀어 (도형 XML, x, y, 폭, 높이 인치)를 쌓인 순서대로. 수식은 대신 넣은 그림의 크기로 본다."""
    def go(tree, fx, fy, kx, ky):
        for e in tree:
            if e.tag.endswith('}AlternateContent'): yield from go([c for b in e if b.tag.endswith('}Fallback') for c in b], fx, fy, kx, ky); continue
            if e.tag not in (qn('p:sp'), qn('p:pic'), qn('p:cxnSp'), qn('p:graphicFrame'), qn('p:grpSp')): continue
            x = _xf(e); o, s = (x.find(qn('a:off')), x.find(qn('a:ext'))) if x is not None else (None, None)
            if o is None: yield e, None, None, None, None; continue
            X, Y, w, h = (int(v) for v in (o.get('x'), o.get('y'), s.get('cx'), s.get('cy')))
            if e.tag != qn('p:grpSp'): yield e, (fx + X * kx) / IN, (fy + Y * ky) / IN, w * kx / IN, h * ky / IN; continue
            co, ce = x.find(qn('a:chOff')), x.find(qn('a:chExt')); cx, cy, cw, ch = (int(v) for v in (co.get('x'), co.get('y'), ce.get('cx'), ce.get('cy'))); sx, sy = kx * (w / cw if cw else 1), ky * (h / ch if ch else 1); yield from go(e, fx + X * kx - cx * sx, fy + Y * ky - cy * sy, sx, sy)
    yield from go(slide.shapes._spTree, 0, 0, 1, 1)


def _name(e): return e.find('.//' + qn('p:cNvPr')).get('name')


class Look:
    """개체 틀이 레이아웃과 마스터에서 물려받는 글자 크기, 굵기, 들여쓰기."""
    def __init__(self, slide):
        self.lay = {}
        for s in slide.slide_layout.placeholders: self.lay[s.placeholder_format.idx] = s
        self.tx = slide.slide_layout.slide_master._element.find(qn('p:txStyles'))

    def level(self, e, n):
        q = e.find('.//' + qn('p:ph')); tag = qn(f'a:lvl{n + 1}pPr'); size, bold, left, before = 18, False, 0, 0
        if q is not None:
            title = q.get('type') in ('title', 'ctrTitle'); own = self.lay.get(int(q.get('idx', 0)))
            for src in (self.tx.find(qn('p:titleStyle' if title else 'p:bodyStyle')), own._element.find('.//' + qn('a:lstStyle')) if own is not None else None):
                p = src.find(tag) if src is not None else None
                if p is None: continue
                d = p.find(qn('a:defRPr')); size, bold, left = int(d.get('sz', size * 100)) / 100, d.get('b', '0') == '1', int(p.get('marL', 0)) / IN; b = p.find(qn('a:spcBef') + '/' + qn('a:spcPts')); before = int(b.get('val')) / 100 if b is not None else 0
        return size, bold, left, before


def lines(e, look, font):
    """문단마다 (줄 글, 폭 pt, 글자 크기, 낱말별 폭, 들여쓰기, 위 간격, 가장 작은 글자)."""
    out = []
    for p in e.iter(qn('a:p')):
        pr = p.find(qn('a:pPr')); size, bold, left, before = look.level(e, int(pr.get('lvl', 0)) if pr is not None else 0); b = pr.find(qn('a:spcBef') + '/' + qn('a:spcPts')) if pr is not None else None; before = int(b.get('val')) / 100 if b is not None else before
        text, wide, words, big, low = '', 0, [0], 0, 99
        for r in p.findall(qn('a:r')):
            q = r.find(qn('a:rPr')); sz = int(q.get('sz', size * 100)) / 100 if q is not None else size; bd = (q.get('b') == '1') if q is not None and q.get('b') else bold; sub = q is not None and q.get('baseline') not in (None, '0'); k = .67 if sub else 1
            for c in r.findtext(qn('a:t')) or '':
                v = width_pt(c, sz * k, bd, font); wide += v; words[-1] += v
                if c == ' ': words.append(0)
            text += r.findtext(qn('a:t')) or ''; big = max(big, sz); low = min(low, 99 if sub or not (r.findtext(qn('a:t')) or '').strip() else sz)
        out.append((text, wide, big or size, words, left, before, low))
    return out


def wrap(words, width):
    """낱말 단위로 줄을 바꿨을 때의 (줄 수, 마지막 줄의 폭)."""
    n, at = 1, 0
    for w in words:
        if at and at + w > width: n += 1; at = 0
        at += w
    return n, at


def _arrows(slide):
    """글이 든 상자 안에서 시작하거나 끝나는 화살표. 상자의 글을 지나간다."""
    L = [q for q in leaves(slide) if q[1] is not None]; boxes = []; msg = []
    for e, x, y, w, h in L:
        if e.tag != qn('p:sp') or e.find(qn('p:spPr') + '/' + qn('a:solidFill')) is None: continue
        g = e.find(qn('p:spPr') + '/' + qn('a:prstGeom')); t = ''.join(r.text or '' for r in e.iter(qn('a:t'))).strip()
        if t and g is not None and g.get('prst') in ('rect', 'roundRect', 'ellipse'): boxes.append((x, y, x + w, y + h, t))
    for e, x, y, w, h in L:
        if e.tag != qn('p:cxnSp'): continue
        f = e.find(qn('p:spPr') + '/' + qn('a:xfrm')); fx, fy = f.get('flipH') == '1', f.get('flipV') == '1'
        for px, py in ((x + w * fx, y + h * fy), (x + w * (not fx), y + h * (not fy))):
            msg += [f'화살표 끝이 상자 안으로 들어감: {t[:24]!r}' for a, b, c, d, t in boxes if min(px - a, c - px, py - b, d - py) > .06]
    return msg


def check_slide(n, slide, font):
    msg = []; look = Look(slide); boxes = []; cards = []; tree = slide.shapes._spTree
    ids = [e.get('id') for e in tree.iter(qn('p:cNvPr')) if not _fallback(e)]; dup = {i for i in ids if ids.count(i) > 1}
    if dup: msg.append(f'도형 id가 겹침: {sorted(dup)}')
    for g in tree.iter(qn('p:grpSp')):
        if not any(c.tag in (qn('p:sp'), qn('p:pic'), qn('p:cxnSp'), qn('p:grpSp'), qn('p:graphicFrame')) or c.tag.endswith('}AlternateContent') for c in g): msg.append(f'빈 묶음: {_name(g)}')
    try: c = clicks(slide)
    except ValueError as e: c = []; msg.append(str(e))
    note = slide.notes_slide.notes_text_frame.text if slide.has_notes_slide else ''; body = slide.slide_layout.name in ('body', 'appendix'); title = ph(slide, 'title')
    if len(c) != note.count('(클릭)'): msg.append(f'클릭은 {len(c)}번인데 노트의 (클릭)은 {note.count("(클릭)")}번')
    if body and '출처' not in note: msg.append('노트에 출처(논문 쪽)가 없음')
    if title is None or not title.text_frame.text.strip(): msg.append('제목이 없음')
    elif body and (len((t := title.text_frame.text.strip()).split()) > (4 if re.search('[가-힣]', t) else 8) or re.search('[함됨음?]$', t)): msg.append(f'제목이 문장임, 짧은 명사구로: {t[:50]!r}')
    bars = [(x, x + w) for e, x, y, w, h in leaves(slide) if x is not None and _name(e) == '캡션 띠']      # 그림 자리의 왼쪽 끝과 오른쪽 끝
    for e, x, y, w, h in leaves(slide):
        if x is None: x, y, w, h = _inherit(slide, e)
        name = _name(e)
        if e.tag != qn('p:cxnSp') and (x < -.02 or y < -.02 or x + w > W + .02 or y + h > H + .02): msg.append(f'슬라이드 밖으로 나감: {name}')
        if _fallback(e) and e.find(qn('p:spPr') + '/' + qn('a:blipFill')) is not None:
            boxes.append((x, y, x + w, y + h, '수식', name))
            if any(a < x + w / 2 < b and (x < a - .05 or x + w > b + .05) for a, b in bars): msg.append(f'식이 그림 자리보다 넓음 ({w:.1f}인치), 크기를 줄이거나 두 줄로 나눔')
            continue
        if e.tag == qn('p:graphicFrame'): msg += _table(e, look, font); continue
        if e.tag == qn('p:sp') and e.find('.//' + qn('p:ph')) is None and (g := e.find(qn('p:spPr') + '/' + qn('a:prstGeom'))) is not None and g.get('prst') in ('rect', 'roundRect') and (e.find(qn('p:spPr') + '/' + qn('a:ln') + '/' + qn('a:solidFill')) is not None): cards.append((x, y, x + w, y + h))
        if e.tag != qn('p:sp') or e.find(qn('p:txBody')) is None: continue
        L = lines(e, look, font); text = '\n'.join(q[0] for q in L)
        if not text.strip(): continue
        for k, rx in BANNED:
            if rx.search(text): msg.append(f'{k}: {text[:50]!r}')
        bp = e.find(qn('p:txBody') + '/' + qn('a:bodyPr')); hold = e.find('.//' + qn('p:ph')) is not None; ins = 0 if hold else sum(int(bp.get(k, 91440)) for k in ('lIns', 'rIns')) / IN; room = (w - ins) * 72
        if hold or bp.get('wrap') != 'none':
            tall = 0
            for q in L:
                k, last = wrap(q[3], room - q[4] * 72); tall += k * q[2] * 1.2 + q[5]
                if hold and title is not None and e is title._element and k > 1 and body: msg.append(f'제목이 두 줄: {q[0][:50]!r}')
                elif k > 2 and body: msg.append(f'{k}줄로 넘어감, 짧게: {q[0][:50]!r}')
                elif k > 1 and last < 2.6 * q[2] and body: msg.append(f'마지막 줄에 한두 글자만 남음: {q[0][:50]!r}')
                elif k > 1 and body and last <= q[3][-1] and re.fullmatch(r'[\d.,%+×-]+', q[0].split()[-1]): msg.append(f'마지막 줄에 숫자만 남음: {q[0][:50]!r}')
            if tall > h * 72 * 1.03 + 2: msg.append(f'글이 자리보다 큼 ({tall / 72:.1f}인치, 자리 {h:.1f}인치): {text[:40]!r}')
            th = tall / 72; wide = min(max(wrap_w(q[3], room - q[4] * 72) + q[4] * 72 for q in L) / 72, w)
        else:
            wide, th = max(q[1] for q in L) / 72, sum(q[2] * 1.14 for q in L) / 72; geom = e.find(qn('p:spPr') + '/' + qn('a:prstGeom')); filled = e.find('.//' + qn('p:cNvSpPr')).get('txBox') != '1'
            if filled and geom is not None and (wide > w * 1.0 or th > h * 1.05): msg.append(f'글이 상자보다 큼: {text[:40]!r}')
            if body and min(q[6] for q in L) < SMALL: msg.append(f'그림 속 글자가 {min(q[6] for q in L):g}pt (하한 {SMALL}pt): {text[:40]!r}')
        a = (e.find('.//' + qn('a:pPr')).get('algn') if e.find('.//' + qn('a:pPr')) is not None else None) or 'l'; anchor = bp.get('anchor', 't' if not hold else ('ctr' if title is not None and e is title._element else 't'))
        x0 = x + (w - wide) / 2 if a == 'ctr' else x + w - wide if a == 'r' else x; y0 = y + (h - th) / 2 if anchor == 'ctr' else y + h - th if anchor == 'b' else y; low = .04 if any(int(q.get('baseline', 0)) < 0 for q in list(e.iter(qn('a:p')))[-1].iter(qn('a:rPr'))) else 0      # 마지막 줄의 아래 첨자가 내려오는 만큼
        boxes.append((x0, y0, x0 + wide, y0 + th + low, text.split('\n')[0][:24], name, len(cards)))
    for x0, y0, x1, y1, t, _, *k in boxes:      # 카드 안에 놓은 글이 옆 테두리에 닿거나 넘는 것. 글 바로 아래의 카드 하나만 본다
        under = [q for q in cards[:k[0] if k else 0] if q[0] < (x0 + x1) / 2 < q[2] and q[1] < (y0 + y1) / 2 < q[3]]
        if under and (q := under[-1])[3] - q[1] > 2 * (y1 - y0) and (x0 < q[0] + .02 or x1 > q[2] - .02) and x1 - x0 < 1.3 * (q[2] - q[0]): msg.append(f'글이 테두리에 닿거나 넘음: {t!r}')
    msg += _arrows(slide)
    for i, p in enumerate(boxes):
        for q in boxes[i + 1:]:
            ox, oy = min(p[2], q[2]) - max(p[0], q[0]), min(p[3], q[3]) - max(p[1], q[1])
            if p[4] == q[4] and abs(p[0] - q[0]) + abs(p[1] - q[1]) < .1: continue      # 강조하려고 같은 글을 그대로 덮어 그린 것
            if ox > .04 and oy > .03: msg.append(f'글이 겹침: {p[4]!r} / {q[4]!r}')
    return msg, len(c)


def wrap_w(words, width):
    """줄을 바꾼 뒤 가장 긴 줄의 폭."""
    best = at = 0
    for w in words:
        if at and at + w > width: at = 0
        at += w; best = max(best, at)
    return best


def _inherit(slide, e):
    s = next(s for s in slide.placeholders if s._element is e); return s.left / IN, s.top / IN, s.width / IN, s.height / IN


def _table(e, look, font):
    out = []; cols = [int(c.get('w')) / IN for c in e.iter(qn('a:gridCol'))]
    for r in e.iter(qn('a:tr')):
        for c, w in zip(r.findall(qn('a:tc')), cols):
            for q in lines(c, look, font):
                if q[1] > (w - .16) * 72: out.append(f'표의 칸보다 긴 글: {q[0][:40]!r}')
    return out


def check(path, pages=None):
    """점검 결과를 찍고 'OK'나 'FIX NEEDED'를 돌려준다."""
    bad = 0
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        for f in names:
            if f.endswith(('.xml', '.rels')):
                try: x = etree.fromstring(z.read(f))
                except etree.XMLSyntaxError as e: print(f'!! 깨진 XML: {f} {e}'); bad += 1; continue
                if f.endswith('.rels'):
                    base = f.replace('_rels/', '').rsplit('/', 1)[0] if '/' in f.replace('_rels/', '') else ''
                    for r in x:
                        if r.get('TargetMode') == 'External': continue
                        t = r.get('Target'); t = t[1:] if t.startswith('/') else _norm(base, t)
                        if t not in names: print(f'!! 없는 파일을 가리킴: {f} → {t}'); bad += 1
    prs = Presentation(path); font = theme_font(prs); total = 0
    if not fonts.exact(font): print(f'확인  {font} 글꼴 파일이 없어 글의 폭을 어림으로 쟀다')
    for n, s in enumerate(prs.slides, 1):
        if pages and n not in pages: continue
        msg, c = check_slide(n, s, font); total += c; t = ph(s, 'title'); print(f'{n:>3}  클릭 {c}  {t.text_frame.text if t is not None else ""}')
        for m in msg: print(f'       !! {m}')
        bad += len(msg)
    print(f'장 {len(prs.slides)}개, 클릭 {total}번, 고칠 곳 {bad}개'); return 'FIX NEEDED' if bad else 'OK'


def _norm(base, t):
    out = base.split('/') if base else []
    for q in t.split('/'):
        if q == '..': out.pop()
        elif q != '.': out.append(q)
    return '/'.join(out)
