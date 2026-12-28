"""그림을 PowerPoint 도형, 글상자, 수식으로 그린다. 이미지가 아니라서 받은 사람이 PowerPoint에서 고칠 수 있다.
좌표: 100px = 1인치, 판의 왼쪽 위가 (0, 0). 글자 크기는 pt. 클릭마다 나올 것은 d.layer('이름')으로 묶음을 나눈다."""
import copy
import math
import os
from lxml import etree
from PIL import Image
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt
from . import texmath
from .template import DEEP, INK, KEY, NS, SUB, TINT
from .text import rgb, write

ICONS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/icons')
A, MM = 'http://schemas.openxmlformats.org/drawingml/2006/main', 'http://schemas.openxmlformats.org/officeDocument/2006/math'
A14, MC = 'http://schemas.microsoft.com/office/drawing/2010/main', 'http://schemas.openxmlformats.org/markup-compatibility/2006'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
# 색 이름: (옅은 채우기, 테두리, 진한 채우기). 같은 뜻에는 덱 전체에서 같은 이름을 쓴다. 논문 Figure의 색이 있으면 TONE.update(enc=(..., ..., ...))로 넣는다
TONE = dict(blue=('DDE7F6', '3D5A80', '5B8FD6'), sky=('D9EFFB', '4A9CC7', '9FD3F2'), yellow=('FDEFC0', 'B8963A', 'E9C65A'), orange=('FFE3C2', 'D9824A', 'F0A03C'), red=('FBDCDC', 'C0392B', 'E03131'),
            green=('DCF1DF', '2F7D3F', '2F9E44'), purple=('E7DDF3', '7A5AA6', '9673C9'), gray=('ECECEC', '8A8A8A', '9A9A9A'), key=(TINT, KEY, KEY), white=('FFFFFF', '8B95A7', 'FFFFFF'))
SHAPE = dict(round=MSO_SHAPE.ROUNDED_RECTANGLE, rect=MSO_SHAPE.RECTANGLE, trap=MSO_SHAPE.TRAPEZOID, oval=MSO_SHAPE.OVAL, fat=MSO_SHAPE.RIGHT_ARROW, bubble=MSO_SHAPE.ROUNDED_RECTANGULAR_CALLOUT)
EQS = []      # 저장할 때 감쌀 수식


def no_effect(shape):
    """테마가 도형과 선에 붙이는 그림자를 없앤다."""
    if hasattr(shape, 'shadow'): shape.shadow.inherit = False
    for e in shape._element.iter(qn('a:effectRef')): e.set('idx', '0')


# ---------- 직접 그린 표시. 100 x 100 칸 안의 길 ----------
def _snow():
    o = []
    for k in range(6):
        a = math.radians(60 * k); rot = lambda x, y: (50 + x * math.cos(a) - y * math.sin(a), 50 + x * math.sin(a) + y * math.cos(a)); o.append([rot(*p) for p in ((-3.2, 0), (3.2, 0), (3.2, -48), (-3.2, -48))])
        for d in (-1, 1): o.append([rot(*p) for p in ((0, -24), (0, -31), (d * 15, -44), (d * 18, -39))])
    return o


SIGN = dict(ok=[('2F9E44', [[(16, 4), (84, 4), (90, 4, 96, 10, 96, 16), (96, 84), (96, 90, 90, 96, 84, 96), (16, 96), (10, 96, 4, 90, 4, 84), (4, 16), (4, 10, 10, 4, 16, 4)]]), ('FFFFFF', [[(22, 53), (32, 43), (44, 55), (69, 28), (79, 38), (44, 75)]])],
            no=[('D92D20', [[(50, 36), (76, 10), (90, 24), (64, 50), (90, 76), (76, 90), (50, 64), (24, 90), (10, 76), (36, 50), (10, 24), (24, 10)]])],
            frozen=[('3E8ED0', _snow())],
            trained=[('F0641E', [[(50, 100), (25, 100, 12, 82, 12, 62), (12, 44, 24, 34, 30, 20), (34, 28, 38, 32, 42, 34), (42, 20, 46, 8, 58, 0), (58, 16, 66, 24, 76, 36), (84, 46, 88, 54, 88, 64), (88, 84, 74, 100, 50, 100)]]),
                     ('FFC94D', [[(50, 95), (36, 95, 28, 85, 28, 73), (28, 61, 38, 55, 44, 43), (52, 51, 54, 57, 56, 63), (60, 61, 62, 57, 63, 53), (70, 61, 72, 67, 72, 75), (72, 87, 64, 95, 50, 95)]])])


def _geom(sp, w, h, body, fill='none'):
    """도형의 모양을 직접 정한 길로 바꾼다."""
    g = sp._element.spPr.find(qn('a:prstGeom'))
    g.addprevious(etree.fromstring(f'<a:custGeom xmlns:a="{A}"><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="{w}" h="{h}"' + (' fill="none"' if fill == 'none' else '') + f'>{body}</a:path></a:pathLst></a:custGeom>')); g.getparent().remove(g)


def _way(pts, f, close=False):
    """(x, y) = 직선, (x1, y1, x2, y2, x, y) = 곡선."""
    e = lambda x, y: '<a:pt x="{}" y="{}"/>'.format(*f(x, y))
    return ''.join(f'<a:moveTo>{e(*c)}</a:moveTo>' if i == 0 else f'<a:lnTo>{e(*c)}</a:lnTo>' if len(c) == 2 else f'<a:cubicBezTo>{e(*c[:2])}{e(*c[2:4])}{e(*c[4:])}</a:cubicBezTo>' for i, c in enumerate(pts)) + ('<a:close/>' if close else '')


class Draw:
    def __init__(self, slide, x, y, w, h, font):
        """w, h는 판의 크기(인치). d.W, d.H는 px."""
        self.s, self.x, self.y, self.W, self.H, self.font, self.g = slide, x, y, w * 100, h * 100, font, slide.shapes

    # ----- 묶음 -----
    def layer(self, name):
        """새 묶음을 시작한다. 이 뒤에 그리는 것은 모두 여기에 들어간다. 돌려준 것을 clicks에 넘긴다."""
        self.top = self.s.shapes.add_group_shape(); self.top.name = name; self.g = self.top.shapes; return self.top

    def sub(self, name):
        """묶음 안의 작은 묶음(같이 옮길 것). with d.sub('이름'): ..."""
        d = self
        class W:
            def __enter__(w): w.old = d.g; g = d.g.add_group_shape(); g.name = name; d.g = g.shapes; return g
            def __exit__(w, *a): d.g = w.old
        return W()

    def bx(self, x, y, w, h): return [Inches(self.x + x / 100), Inches(self.y + y / 100), Inches(w / 100), Inches(h / 100)]

    # ----- 글 -----
    def _write(self, tf, text, size, color, bold, align):
        wide = 0
        for i, ln in enumerate(text.split('\n')):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = PP_ALIGN.CENTER if align == 'c' else PP_ALIGN.RIGHT if align == 'r' else PP_ALIGN.LEFT; p.line_spacing = .95; wide = max(wide, write(p, ln, size, color, bold, self.font, size))
        return wide

    def t(self, x, y, text, size=14, color=INK, bold=False, align='l', name=None):
        """글. x = 왼쪽 끝('l'), 가운데('c'), 오른쪽 끝('r'). y = 세로 가운데. '\\n'으로 줄을 나눈다. 저절로 줄이 바뀌지 않는다."""
        b = self.g.add_textbox(0, 0, 0, 0); tf = b.text_frame; tf.word_wrap = False; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        w = self._write(tf, text, size, color, bold, align) / .72 * 1.02 + 2; h = (text.count('\n') + 1) * size * 1.2 / .72; b.left, b.top, b.width, b.height = self.bx(x - (0 if align == 'l' else w / 2 if align == 'c' else w), y - h / 2, w, h)
        self._fit(); b.name = name or tf.text.split('\n')[0][:30]; return b

    def _fit(self):
        if hasattr(self.g, '_recalculate_extents'): self.g._recalculate_extents()

    def head(self, x, y, text, **o): return self.t(x, y, text, **{'size': 16, 'bold': True, **o})      # 그림 안 소제목

    # ----- 상자 -----
    def box(self, x, y, w, h, text='', fill='FFFFFF', line='8B95A7', size=14, color=INK, bold=False, pt=1.25, shape='round', r=8, align='c', name=None):
        """왼쪽 위 (x, y)에서 w x h. fill이나 line에 None을 주면 없앤다. shape = round rect trap oval fat."""
        s = self.g.add_shape(SHAPE[shape], *self.bx(x, y, w, h)); no_effect(s)
        if shape == 'round': s.adjustments[0] = min(.5, r / min(w, h))
        if shape == 'trap': s.adjustments[0] = w * .17 / min(w, h)
        if fill: s.fill.solid(); s.fill.fore_color.rgb = rgb(fill)
        else: s.fill.background()
        if line: s.line.color.rgb = rgb(line); s.line.width = Pt(pt)
        else: s.line.fill.background()
        tf = s.text_frame; tf.word_wrap = False; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = Inches(.05); tf.margin_top = tf.margin_bottom = 0
        if text: self._write(tf, text, size, color, bold, align)
        s.name = name or (tf.text.split('\n')[0][:30] if text else s.name); return s

    def block(self, cx, cy, w, h, text, tone='blue', **o): return self.box(cx - w / 2, cy - h / 2, w, h, text, *TONE[tone][:2], **o)      # 가운데로 놓는 모듈 상자
    def mark(self, x, y, w, h, color=KEY, **o): return self.box(x, y, w, h, fill=None, line=color, **{'pt': 2.5, 'name': '강조', **o})      # 강조 테두리
    def fat(self, x, cy, w=46, h=34): return self.box(x, cy - h / 2, w, h, fill='C9D3E0', line=None, shape='fat', name='큰 화살표')
    def op(self, cx, cy, text='+', r=15): return self.box(cx - r, cy - r, 2 * r, 2 * r, text, 'FFFFFF', INK, 16, bold=True, shape='oval')      # 더하기, 곱하기

    def layers(self, cx, cy, w, h, text, tone='blue', n=3, gap=7, **o):
        """같은 층이 여러 개 쌓인 모듈(N x 층). 맨 앞 상자의 가운데가 (cx, cy)."""
        with self.sub(f'{text.splitlines()[0][:20]} 층'):
            for i in range(n - 1, 0, -1): self.box(cx - w / 2 + i * gap, cy - h / 2 - i * gap, w, h, '', *TONE[tone][:2], name='뒤쪽 층')
            self.block(cx, cy, w, h, text, tone, **o)

    def bubble(self, x, y, w, h, text, tone='sky', tail=None, **o):
        """말풍선. tail = 꼬리 끝 (x, y)."""
        s = self.box(x, y, w, h, text, *TONE[tone][:2], shape='bubble' if tail else 'round', **{'r': 12, **o})
        if tail:
            for i, v in enumerate(((tail[0] - x - w / 2) / w, (tail[1] - y - h / 2) / h, .12)): s.adjustments[i] = v
        return s

    # ----- 텐서 -----
    def toks(self, cx, cy, n, tone='blue', s=16, g=3, vertical=False, fills=None):
        """token이나 벡터 한 줄. fills = 칸마다 다른 색 이름이나 hex."""
        L = n * (s + g) - g
        with self.sub(f'token {n}개'):
            for i in range(n):
                f = (fills or [tone])[i % len(fills or [tone])]; col, ln = (TONE[f][2], TONE[f][1]) if f in TONE else (f, TONE[tone][1]); a = -L / 2 + i * (s + g); self.box(*((cx - s / 2, cy + a) if vertical else (cx + a, cy - s / 2)), s, s, fill=col, line=ln, pt=.75, shape='rect', name='token')

    def cells(self, x, y, rows, cols, w, h=None, texts=None, fills=None, line='B5BCC8', size=13, colors=None):
        """행렬. texts, fills, colors는 [줄][칸]. fills에는 색 이름이나 hex, None은 흰색."""
        h = h or w; pick = lambda q, i, j: q[i][j] if q and q[i][j] is not None else None
        with self.sub(f'{rows}x{cols} 행렬'):
            for i in range(rows):
                for j in range(cols):
                    f = pick(fills, i, j); f = TONE[f][0] if f in TONE else f or 'FFFFFF'; v = pick(texts, i, j); self.box(x + j * w, y + i * h, w, h, '' if v is None else str(v), f, line, size, pick(colors, i, j) or INK, pt=.75, shape='rect', name='칸')

    # ----- 선 -----
    def _ln(self, s, color, pt, head, dash):
        s.line.color.rgb = rgb(color); s.line.width = Pt(pt); ln = s._element.spPr.find(qn('a:ln'))
        if dash: etree.SubElement(ln, qn('a:prstDash')).set('val', 'dash' if dash is True else dash)
        if head: e = etree.SubElement(ln, qn('a:tailEnd')); e.set('type', 'triangle'); e.set('w', 'med'); e.set('len', 'med')

    def line(self, x0, y0, x1, y1, color='4A4A4A', pt=1.5, head=False, dash=None):
        c = self.g.add_connector(MSO_CONNECTOR.STRAIGHT, *self.bx(x0, y0, 0, 0)[:2], *self.bx(x1, y1, 0, 0)[:2]); no_effect(c); self._ln(c, color, pt, head, dash); c.name = '화살표' if head else '선'; return c

    def arrow(self, x0, y0, x1, y1, **o): return self.line(x0, y0, x1, y1, **{'head': True, **o})

    def path(self, pts, color='4A4A4A', pt=1.5, head=False, dash=None, name='선'):
        """꺾은선과 곡선. pts = [(x, y), ...] 또는 곡선 구간 (x1, y1, x2, y2, x, y). 첫 항목은 시작점."""
        q = [(c[i], c[i + 1]) for c in pts for i in range(0, len(c), 2)]; x0, y0 = min(a for a, _ in q), min(b for _, b in q); w, h = max(max(a for a, _ in q) - x0, .01), max(max(b for _, b in q) - y0, .01)
        s = self.g.add_shape(MSO_SHAPE.RECTANGLE, *self.bx(x0, y0, w, h)); no_effect(s); s.fill.background(); s.name = name; _geom(s, s.width, s.height, _way(pts, lambda a, b: (int(Inches((a - x0) / 100)), int(Inches((b - y0) / 100))))); self._ln(s, color, pt, head, dash); return s

    # ----- 표시와 사진 -----
    def icon(self, name, cx, cy, w=24, deg=0):
        """직접 그린 표시 ok, no, trained(불꽃: 학습함), frozen(눈송이: 고정). 주행 그림 car, car_brake, car_dark, car_gray, cone, barrier, wheel, pedal(deg=0이면 오른쪽을 본다)."""
        if name in SIGN:
            with self.sub(name) as g:
                for col, ways in SIGN[name]:
                    s = self.g.add_shape(MSO_SHAPE.RECTANGLE, *self.bx(cx - w / 2, cy - w / 2, w, w)); no_effect(s); s.fill.solid(); s.fill.fore_color.rgb = rgb(col); s.line.fill.background(); s.name = name; _geom(s, 100000, 100000, ''.join(_way(q, lambda a, b: (int(a * 1000), int(b * 1000)), True) for q in ways), 'norm')
            return g
        f = f'{ICONS}/{name}.png'; iw, ih = Image.open(f).size; h = w * ih / iw; p = self.g.add_picture(f, *self.bx(cx - w / 2, cy - h / 2, w, h)); p.rotation = deg % 360; p.name = name; return p

    def photo(self, path, x, y, w, h, line='FFFFFF', pt=1.5, zoom=None, oval=False, alt=''):
        """사진. 칸의 비율에 맞춰 가운데를 자른다. zoom = (원본에서 볼 가운데 x, y, 가로 px)이면 그 부분만 크게 보인다."""
        iw, ih = Image.open(path).size; sw = zoom[2] if zoom else min(iw, ih * w / h); sh = sw * h / w; cx, cy = zoom[:2] if zoom else (iw / 2, ih / 2)
        p = self.g.add_picture(path, *self.bx(x, y, w, h)); p.crop_left, p.crop_right, p.crop_top, p.crop_bottom = (cx - sw / 2) / iw, 1 - (cx + sw / 2) / iw, (cy - sh / 2) / ih, 1 - (cy + sh / 2) / ih
        p.line.color.rgb = rgb(line); p.line.width = Pt(pt); p.auto_shape_type = SHAPE['oval' if oval else 'round']; p.name = '사진'; p._element.find('.//' + qn('p:cNvPr')).set('descr', alt)
        if not oval: p._element.spPr.find('.//' + qn('a:avLst')).append(etree.fromstring(f'<a:gd xmlns:a="{A}" name="adj" fmla="val 6000"/>'))
        return p

    def stack(self, paths, x, y, w, h, dx=9, dy=9, last='FFFFFF', alt=''):
        """여러 장을 겹쳐 연속된 frame이나 batch로 보인다. 마지막이 맨 앞이고 (x, y)는 그 장의 자리."""
        for i, f in enumerate(paths): b = len(paths) - 1 - i; self.photo(f, x + b * dx, y - b * dy, w, h, line='FFFFFF' if b else last, pt=1.5 if b else 2.25, alt=alt)

    # ----- 주행 장면 (위에서 본 모습) -----
    def dots(self, pts, color, r=3.6, hollow=False):
        for x, y in pts: self.box(x - r, y - r, 2 * r, 2 * r, fill='FFFFFF' if hollow else color, line=color if hollow else 'FFFFFF', pt=1.25 if hollow else .6, shape='oval', name='점')

    def road(self, x, y, w, h, vertical=False, center='E0A800'):
        """2차로 도로. center = 가운데 점선 색(노랑 = 반대 방향, 흰색 = 같은 방향)."""
        self.box(x, y, w, h, fill='E6E9EE', line=None, r=6, name='도로')
        for a in (4, (w if vertical else h) - 4): self.line(*((x + a, y + 4, x + a, y + h - 4) if vertical else (x + 4, y + a, x + w - 4, y + a)), 'FFFFFF', 1.75)
        self.line(*((x + w / 2, y + 6, x + w / 2, y + h - 6) if vertical else (x + 6, y + h / 2, x + w - 6, y + h / 2)), center, 1.5, dash=True)

    # ----- 수식 -----
    def eq(self, x, y, tex, size=20, align='l', color=INK):
        """PowerPoint 수식(더블클릭해 고칠 수 있다). tex = LaTeX. x = 왼쪽 끝 또는 가운데, y = 세로 가운데. 색은 \\textcolor{#2A59C5}{...}."""
        w, h = 330, size * 2.6 / .72; b = self.g.add_textbox(*self.bx(x - (w / 2 if align == 'c' else 0), y - h / 2, w, h)); tf = b.text_frame; tf.word_wrap = False; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; b.name = '수식'
        p = b._element.find('.//' + qn('a:p')); tf.paragraphs[0].alignment = PP_ALIGN.CENTER if align == 'c' else PP_ALIGN.LEFT
        p.append(etree.fromstring(f'<a14:m xmlns:a14="{A14}" xmlns:m="{MM}" xmlns:a="{A}"><m:oMath>{texmath.omml(tex, size, color)}</m:oMath></a14:m>'))
        EQS.append((b._element, self.s, tex, size, align, self.x + x / 100, self.y + y / 100)); return b


def wrap_equations(folder):
    """수식을 PowerPoint가 저장하는 모양(mc:AlternateContent)으로 감싼다. 수식을 못 그리는 프로그램(Keynote, LibreOffice)에는 folder에 만든 그림이 보인다.
    감싼 수식은 python-pptx에서 안 보이므로 clicks와 묶기는 그 전에 끝낸다."""
    drawn = texmath.render([q[2] for q in EQS], folder)
    for sp, slide, tex, size, align, x, y in EQS:
        ac = etree.fromstring(f'<mc:AlternateContent xmlns:mc="{MC}"><mc:Choice xmlns:a14="{A14}" Requires="a14"/><mc:Fallback/></mc:AlternateContent>'); fb = copy.deepcopy(sp); sp.addprevious(ac); ac[0].append(sp); ac[1].append(fb)
        tx = fb.find(qn('p:txBody')); [tx.remove(q) for q in tx.findall(qn('a:p'))]
        if not drawn: tx.append(etree.fromstring(f'<a:p xmlns:a="{A}"><a:r><a:rPr lang="en-US" sz="1000"/><a:t></a:t></a:r></a:p>')); tx.find('.//' + qn('a:t')).text = tex; continue
        w, h = texmath.size_in(tex, folder, size); _, rid = slide.part.get_or_add_image_part(texmath.png(tex, folder)); tx.append(etree.fromstring(f'<a:p xmlns:a="{A}"><a:r><a:rPr lang="ko-KR" altLang="en-US"><a:noFill/></a:rPr><a:t> </a:t></a:r></a:p>'))
        c = fb.find('.//' + qn('p:cNvSpPr')); [c.remove(e) for e in list(c)]; etree.SubElement(c, qn('a:spLocks')).set('noTextEdit', '1'); pr = fb.find(qn('p:spPr')); o, e = pr.find('.//' + qn('a:off')), pr.find('.//' + qn('a:ext'))
        for el, k, v in ((o, 'x', x - (w / 2 if align == 'c' else 0)), (o, 'y', y - h / 2), (e, 'cx', w), (e, 'cy', h)): el.set(k, str(int(Inches(v))))
        pr.remove(pr.find(qn('a:noFill'))); pr.append(etree.fromstring(f'<a:blipFill xmlns:a="{A}" xmlns:r="{R}"><a:blip r:embed="{rid}"/><a:stretch><a:fillRect/></a:stretch></a:blipFill>'))
    EQS.clear()


# ---------- 곡선 위의 점 ----------
def ease(u): u = max(0, min(1, u)); return u * u * (3 - 2 * u)
def even(fn, n, a=0, b=1):
    """곡선 fn(u), u = 0~1 위에 같은 간격으로 n개. a~b = 길이의 어느 구간."""
    q = [fn(i / 200) for i in range(201)]; L = [0]
    for i in range(1, 201): L.append(L[-1] + math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]))
    return [q[next((j for j, v in enumerate(L) if v >= L[-1] * (a + (b - a) * i / (n - 1))), 200)] for i in range(n)]
