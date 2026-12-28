"""덱과 장. 처음부터 만들기(Deck), 저장된 덱 고치기(Deck.open). 그림은 draw.py가 그린다. 단위는 인치, 글자는 pt."""
import copy
import datetime
import hashlib
import json
import os
from lxml import etree
from PIL import Image
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt
from . import fonts, template
from .draw import Draw, no_effect, wrap_equations
from .template import BAD, INK, KEY, MUTE, SUB, TINT
from .text import rgb, write

# 자리 이름. (x, y, 폭, 높이) 인치로 직접 줘도 된다
TEXT = {'right': (8.95, 1.36, 3.64, 5.1), 'left': (.747, 1.36, 3.64, 5.1), 'full': (.747, 1.36, 11.84, 5.1), 'top': (.747, 1.36, 11.84, .9), 'top-left': (.747, 1.36, 5.75, .9), 'top-right': (6.79, 1.36, 5.75, .9)}
FIG = {'left': (.747, 1.36, 7.85, 5.1), 'right': (4.74, 1.36, 7.85, 5.1), 'full': (.747, 1.36, 11.84, 5.1), 'under': (.747, 2.42, 11.84, 4.05)}
CAPTION_Y = 6.6      # 캡션 띠의 위치. 그림 자리는 모두 그 위에서 끝난다
SERIES = (MUTE, KEY, 'E08A1E', '2F9E44')      # 그래프의 색: 비교 대상, 제안한 방법, 나머지


def ph(slide, idx):
    """idx = 'title' 또는 개체 틀 번호."""
    return next((s for s in slide.placeholders if (s.placeholder_format.type in (1, 3)) == (idx == 'title') and (idx == 'title' or s.placeholder_format.idx == idx)), None)


def place(shape, box): shape.left, shape.top, shape.width, shape.height = (Inches(v) for v in box); return shape


def fill(shape, paras, gap=14):
    """paras = 글 하나 또는 [(단계 0~2, 글), ...]. 둘째 0단계부터 위에 간격을 둔다."""
    tf = shape.text_frame; [tf._txBody.remove(p) for p in tf._txBody.findall(qn('a:p'))]
    for i, q in enumerate([paras] if isinstance(paras, str) else paras):
        level, text = q if isinstance(q, tuple) else (0, q); tf._txBody.add_p(); par = tf.paragraphs[-1]; par.level = level
        if level == 0 and i and gap: par.space_before = Pt(gap)
        write(par, text)
    return shape


class Text:
    """본문 글. t.p(1, 2)는 둘째와 셋째 문단으로, clicks에 넘긴다."""
    def __init__(self, shape): self.shape = shape
    def p(self, first, last=None): return [(self.shape, i) for i in range(first, (first if last is None else last) + 1)]


def _tall(cats, h, size, most):
    """그래프 그림 부분의 높이(전체의 비율). 항목 이름이 두 줄이면 그만큼 줄여 강조 상자의 변이 이름에 닿지 않게 한다."""
    rows = max(str(c).count('\n') for c in cats) + 1; return most if rows == 1 else .96 - (rows * size * 1.35 / 72 + .16) / h


class Chart:
    """그래프. mark(i)는 i번째 항목에 강조 상자를 두른다."""
    def __init__(self, slide, shape, box, n): self.s, self.shape, self.box, self.n = slide, shape, box, n
    def mark(self, i, color=KEY):
        x, y, w, h = self.box; r = self.s.rect((x + i * w / self.n + .03, y + .05, w / self.n - .06, h - .08), None, '강조'); r.line.color.rgb, r.line.width = rgb(color), Pt(2.5); return r


class Figure:
    """논문에서 자른 그림. mark와 num의 좌표는 crop할 때 쓴 PDF 좌표(pt)다."""
    def __init__(self, slide, shape, box, src): self.s, self.shape, self.box, self.src = slide, shape, box, src
    def _at(self, x, y): X, Y, w, _ = self.box; k = w / (self.src[2] - self.src[0]); return X + (x - self.src[0]) * k, Y + (y - self.src[1]) * k
    def mark(self, x0, y0, x1, y1, color=KEY):
        a, b = self._at(x0, y0); c, d = self._at(x1, y1); r = self.s.rect((a, b, c - a, d - b), None, '강조'); r.line.color.rgb, r.line.width = rgb(color), Pt(2.25); return r
    def num(self, x, y, text):
        """그림 위 번호. 글에서 이 번호를 가리킬 때만 쓴다."""
        a, b = self._at(x, y); t = self.s.s.shapes.add_textbox(*(Inches(v) for v in (a - .25, b - .18, .5, .36))); tf = t.text_frame; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.paragraphs[0].alignment = PP_ALIGN.CENTER; write(tf.paragraphs[0], text, 16, KEY, True); return t


class Slide:
    def __init__(self, deck, s): self.deck, self.s, self.free = deck, s, [1, 2]

    # ----- 글 -----
    def text(self, paras, at='right', gap=14):
        """본문 글. 한 장에 두 번까지. at = 'right' 'left' 'full' 'top' 'top-left' 'top-right' 또는 (x, y, 폭, 높이)."""
        if not self.free: raise ValueError('한 장에 글은 두 덩어리까지다. 더 필요하면 장을 나눈다.')
        return Text(fill(place(ph(self.s, self.free.pop(0)), TEXT.get(at, at)), paras, gap))

    def caption(self, text, at='full'):
        """그림 아래 띠. 그림이 무엇인지 한 줄로."""
        x, _, w, _ = FIG.get(at, at); r = self.rect((x, CAPTION_Y, w, .36), TINT, '캡션 띠'); p = r.text_frame.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; write(p, text, 16, INK, True); return r

    def notes(self, text): self.s.notes_slide.notes_text_frame.text = text

    # ----- 그림 -----
    def draw(self, at='left'):
        """직접 그릴 판. 100px = 1인치, 왼쪽 위가 (0, 0)."""
        x, y, w, h = FIG.get(at, at); return Draw(self.s, x, y, w, h, self.deck.font)

    def rect(self, box, color, name='면', shape=MSO_SHAPE.RECTANGLE):
        r = self.s.shapes.add_shape(shape, *(Inches(v) for v in box)); no_effect(r); r.name = name; r.line.fill.background()
        if color: r.fill.solid(); r.fill.fore_color.rgb = rgb(color)
        else: r.fill.background()
        return r

    def figure(self, path, at='left', alt=''):
        """논문 그림이나 사진을 자리에 맞춰 가운데 놓는다."""
        x, y, w, h = FIG.get(at, at); im = Image.open(path); k = min(w / im.width, h / im.height); iw, ih = im.width * k, im.height * k; box = (x + (w - iw) / 2, y + (h - ih) / 2, iw, ih)
        p = self.s.shapes.add_picture(path, *(Inches(v) for v in box)); p.name = os.path.splitext(os.path.basename(path))[0]; p._element.find('.//' + qn('p:cNvPr')).set('descr', alt)
        src = im.info.get('paper2ppt'); return Figure(self, p, box, [float(v) for v in src.split(',')] if src else (0, 0, im.width, im.height))

    # ----- 숫자 -----
    def _legend(self, x, y, items):
        for name, color in items:
            self.rect((x, y + .08, .17, .17), color, '범례'); t = self.s.shapes.add_textbox(*(Inches(v) for v in (x + .22, y, 1, .33))); tf = t.text_frame; tf.word_wrap = False; tf.vertical_anchor = MSO_ANCHOR.MIDDLE; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
            w = write(tf.paragraphs[0], name, 14, INK, font=self.deck.font) / 72; t.width = Inches(w + .05); x += w + .55

    def _chart(self, kind, box, cats, series, fmt, colors, size):
        x, y, w, h = box; cd = CategoryChartData(number_format=fmt); cd.categories = cats
        for n, v in series.items(): cd.add_series(n, v)
        f = self.s.shapes.add_chart(kind, *(Inches(v) for v in (x, y, w, h)), cd); c = f.chart; c.has_legend = c.has_title = False; c.font.name, c.font.size = self.deck.font, Pt(size)
        a = c.category_axis; a.tick_labels.font.color.rgb = rgb(INK); a.format.line.color.rgb = rgb(MUTE); a.has_major_gridlines = False; a.major_tick_mark = a.minor_tick_mark = -4142
        if len(series) > 1: self._legend(x, y - .42, zip(series, colors))
        return f, c

    def bars(self, cats, series, at='left', fmt='0.0', lo=0, hi=None, colors=SERIES, size=14):
        """막대그래프(PowerPoint에서 숫자를 고칠 수 있다). series = {이름: [값, ...]}. 마지막이 제안한 방법이면 파랑이 된다. 값은 막대 위에 모두 적는다."""
        x, y, w, h = FIG.get(at, at); top = .45 if len(series) > 1 else 0; box = (x, y + top, w, h - top); colors = (KEY,) if len(series) == 1 else colors
        f, c = self._chart(XL_CHART_TYPE.COLUMN_CLUSTERED, box, cats, series, fmt, colors, size); f.name = '막대그래프'; v = c.value_axis; v.visible = v.has_major_gridlines = False; v.minimum_scale = lo
        v.maximum_scale = hi or max(q for s in series.values() for q in s if q is not None) * 1.08; p = c.plots[0]; p.gap_width, p.overlap = 45, -4
        for q, col in zip(p.series, colors):
            q.format.fill.solid(); q.format.fill.fore_color.rgb = rgb(col); d = q.data_labels; d.show_value, d.number_format, d.number_format_is_linked, d.position = True, fmt, False, XL_LABEL_POSITION.OUTSIDE_END; d.font.size, d.font.bold, d.font.color.rgb = Pt(size), col == KEY, rgb(INK)
        _inner(c, 0, .03, 1, _tall(cats, box[3], size, .87)); return Chart(self, f, box, len(cats))

    def lines(self, cats, series, at='left', fmt='0', lo=None, hi=None, colors=(KEY, MUTE, 'E08A1E', '2F9E44'), size=14):
        """꺾은선그래프. 층 수나 학습 시간처럼 순서가 있는 값에. 세로축과 옅은 눈금이 나온다."""
        x, y, w, h = FIG.get(at, at); top = .45 if len(series) > 1 else 0; box = (x, y + top, w, h - top); f, c = self._chart(XL_CHART_TYPE.LINE_MARKERS, box, cats, series, fmt, colors, size); f.name = '꺾은선그래프'
        v = c.value_axis; v.has_major_gridlines = True; v.major_gridlines.format.line.color.rgb = rgb('E3E6EB'); v.format.line.fill.background(); v.tick_labels.font.color.rgb = rgb(SUB); v.tick_labels.number_format, v.tick_labels.number_format_is_linked = fmt, False
        if lo is not None: v.minimum_scale = lo
        if hi is not None: v.maximum_scale = hi
        for q, col in zip(c.plots[0].series, colors):
            q.smooth = False; q.format.line.color.rgb, q.format.line.width = rgb(col), Pt(2.5); q.marker.style, q.marker.size = 8, 8; q.marker.format.fill.solid(); q.marker.format.fill.fore_color.rgb = rgb(col); q.marker.format.line.color.rgb = rgb(col)
        _inner(c, .07, .04, .92, _tall(cats, box[3], size, .84)); x, y, w, h = box; return Chart(self, f, (x + .07 * w, y, .92 * w, h), len(cats))

    def ranges(self, rows, lo, hi, ticks, at='left', fmt='{:.2f}'):
        """평균 ± 편차의 비교. rows = [(이름, 평균, 편차), ...], 마지막 줄이 제안한 방법. 첫 줄의 편차 범위를 옅게 깔아 겹치는지 보인다."""
        x, y, w, h = FIG.get(at, at); d = Draw(self.s, x, y, w, h, self.deck.font); x0, x1, H = w * 40, w * 80, h * 100 - 40; px = lambda v: x0 + (v - lo) / (hi - lo) * (x1 - x0); _, m0, d0 = rows[0]
        d.box(px(m0 - d0), 0, px(m0 + d0) - px(m0 - d0), H, fill='E8EDFB', line=None, shape='rect', name='첫 줄의 편차 범위'); d.line(x0, H, x1, H, MUTE)
        for v in ticks: d.t(px(v), H + 20, f'{v:g}', 14, SUB, align='c')
        for i, (n, m, e) in enumerate(rows):
            q = (i + .5) * H / len(rows); last = i == len(rows) - 1; col = KEY if last else '7C879A'; d.t(0, q, n, 16, bold=last); d.box(px(m - e), q - 2.5, px(m + e) - px(m - e), 5, fill=col, line=None, shape='rect', name='편차'); d.box(px(m) - 10, q - 10, 20, 20, fill=col, line=None, shape='oval', name='평균'); d.t(x1 + 12, q, f'{fmt.format(m)} ±{fmt.format(e)}', 15, bold=last)

    def table(self, rows, at='left', widths=None, size=16, hi=(), row_h=None):
        """표(PowerPoint에서 고칠 수 있다). 첫 줄이 머리글. hi = 강조할 줄 번호(머리글이 0). 정확한 숫자를 다 보여야 할 때만 쓰고, 6줄 4칸을 넘기지 않는다."""
        x, y, w, h = FIG.get(at, at); widths = widths or [1] * len(rows[0]); k = w / sum(widths); row_h = row_h or min(.62, h / len(rows))
        g = self.s.shapes.add_table(len(rows), len(widths), *(Inches(v) for v in (x, y, w, row_h * len(rows)))); g.name = '표'; t = g.table; q = t._tbl.tblPr; q.set('bandRow', '0'); q.set('firstRow', '0'); q.find(qn('a:tableStyleId')).text = '{5940675A-B579-460E-94D1-54222C63F5DA}'
        for c, v in zip(t.columns, widths): c.width = Inches(v * k)
        for i, row in enumerate(rows):
            t.rows[i].height = Inches(row_h)
            for j, s in enumerate(row):
                c = t.cell(i, j); c.vertical_anchor = MSO_ANCHOR.MIDDLE; c.margin_left = c.margin_right = Inches(.08); c.margin_top = c.margin_bottom = Inches(.03); c.fill.solid(); c.fill.fore_color.rgb = rgb(TINT if i == 0 else 'EEF2FF' if i in hi else 'FFFFFF')
                for n, line in enumerate(str(s).split('\n')): p = c.text_frame.paragraphs[0] if n == 0 else c.text_frame.add_paragraph(); p.alignment = PP_ALIGN.CENTER if j or i == 0 else PP_ALIGN.LEFT; write(p, line, size, INK, i == 0 or i in hi)
                pr = c._tc.get_or_add_tcPr(); [pr.insert(q, etree.fromstring(f'<a:{e} xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" w="9525"><a:solidFill><a:srgbClr val="C3CAD6"/></a:solidFill></a:{e}>')) for q, e in enumerate(('lnL', 'lnR', 'lnT', 'lnB'))]
        return g

    # ----- 클릭 -----
    def clicks(self, *steps):
        """클릭 한 번에 나올 것들의 목록을 차례로. 예: s.clicks([t.p(1), a], [t.p(2, 3), b]). 여기에 없는 것은 처음부터 보인다."""
        flat = lambda q: [y for x in q for y in (x if isinstance(x, list) else [x])]; animate(self.s, [flat(q if isinstance(q, list) else [q]) for q in steps])


def _inner(c, x, y, w, h):
    """그래프 안쪽 자리를 고정한다. 강조 상자를 정확히 얹기 위해서다."""
    C = 'http://schemas.openxmlformats.org/drawingml/2006/chart'; p = c._chartSpace.chart.plotArea; [p.remove(e) for e in p.findall(f'{{{C}}}layout')]
    p.insert(0, etree.fromstring(f'<c:layout xmlns:c="{C}"><c:manualLayout><c:layoutTarget val="inner"/><c:xMode val="edge"/><c:yMode val="edge"/><c:x val="{x}"/><c:y val="{y}"/><c:w val="{w}"/><c:h val="{h}"/></c:manualLayout></c:layout>'))


class Deck:
    def __init__(self, short):
        """short = 논문 약칭. 파일 이름과 표지에 쓴다."""
        self.short, self.font = short, fonts.deck_font(); self.prs = template.new(self.font); self.layouts = {l.name: l for l in self.prs.slide_layouts}; self.parts, self.part = [], ''

    @classmethod
    def open(cls, path):
        """저장된 덱을 고치려고 연다. 장은 d.at(쪽)으로 꺼낸다."""
        d = cls.__new__(cls); d.prs = Presentation(path); d.short, d.parts, d.part = os.path.splitext(os.path.basename(path))[0], [], ''; d.layouts = {l.name: l for l in d.prs.slide_layouts}; d.font = theme_font(d.prs); return d

    def at(self, page): s = Slide(self, self.prs.slides[page - 1]); s.free = []; return s

    def _new(self, layout, title, put, photo=None):
        s = self.prs.slides.add_slide(self.layouts[layout]); names = {p.placeholder_format.idx: p.name for p in s.slide_layout.placeholders}
        for p in s.placeholders: p.name = names[p.placeholder_format.idx]      # 고칠 때 named(s, '제목')으로 찾는다
        fill(ph(s, 'title'), title, 0)
        for k, v in put.items():
            if v: fill(ph(s, k), v, 0)
        if photo: ph(s, 13).insert_picture(photo)
        return s

    def cover(self, title, venue='', presenter='', authors='', date='', photo=None):
        """표지. photo = 논문에 나온 이미지 한 장(세로로 잘려 들어간다). 발표자를 모르면 비워 둔다."""
        self.who = {14: presenter or '발표자 이름', 15: authors, 16: date or '발표 날짜'}; self.photo = photo; return Slide(self, self._new('cover', title, {12: self.short, 10: venue, **self.who}, photo))

    def contents(self, parts):
        """parts = [(부분 이름, 한 줄 설명), ...] 2~6개. 구분 장의 번호가 여기서 나온다."""
        self.parts = [n for n, _ in parts]; rows = [[(0, f'{i:02d}'), (1, n), (2, x)] for i, (n, x) in enumerate(parts, 1)]; half = (len(rows) + 1) // 2; col = lambda q: [y for r in q for y in r]
        return Slide(self, self._new('contents', 'Contents', {10: col(rows[:half]), 11: col(rows[half:])}))

    def divider(self, name, topics):
        """구분 장. name은 contents에 있는 이름. 이 뒤의 장은 모두 이 부분의 이름표를 단다."""
        self.part = name; return Slide(self, self._new('divider', name, {12: 'Section', 11: f'{self.parts.index(name) + 1:02d}', 10: list(topics)}))

    def slide(self, title):
        """본문 장. title = 이 장의 주제를 적은 짧은 명사구(예: Model Architecture). 이름표에는 부분 이름이 들어간다."""
        return Slide(self, self._new('body', title, {12: self.part.upper()}))

    def appendix(self, title): return Slide(self, self._new('appendix', title, {12: 'APPENDIX'}))

    def end(self):
        """끝 장. Q & A만 있다. 결론은 Conclusion 장에 쓴다."""
        return Slide(self, self._new('end', 'Q & A', self.who, self.photo))

    def save(self, path=None):
        """slides/<약칭>.pptx로 저장한다. PowerPoint에서 직접 고친 덱이면 덮어쓰지 않고 멈춘다."""
        path = path or f'{self.short}.pptx'; folder, name = os.path.split(os.path.abspath(path)); log = os.path.join(folder, '.paper2ppt.json'); made = json.load(open(log, encoding='utf-8')) if os.path.exists(log) else {}
        if os.path.exists(os.path.join(folder, '~$' + name)): raise SystemExit(f'PowerPoint에 열려 있음: {name}\n닫은 뒤에 다시 만든다.')
        if os.path.exists(path) and made.get(name) != sha(path): raise SystemExit(f'덮어쓰지 않음: {name}\n이 도구가 마지막으로 만든 뒤에 바뀌었다. 직접 고친 덱이면 저장본을 고치고(SKILL.md 6절), 새로 만들려면 다른 이름으로 저장한다.')
        for s in self.prs.slides:                         # 쓰지 않은 개체 틀은 지운다
            for x in list(s.placeholders):
                if x._element.tag == qn('p:sp') and not x.text_frame.text.strip(): x._element.getparent().remove(x._element)
        info = self.prs.core_properties; now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None); info.modified = now
        if not info.title: info.title, info.created = self.short, now      # 새로 만든 덱
        wrap_equations(os.path.join(folder, 'eq')); self.prs.save(path); made[name] = sha(path); json.dump(made, open(log, 'w', encoding='utf-8'), ensure_ascii=False); print(f'saved  {path}  ({len(self.prs.slides)}장, 글꼴 {self.font})'); return path


def sha(path): return hashlib.sha256(open(path, 'rb').read()).hexdigest()


def theme_font(prs):
    th = next(r.target_part for r in prs.slide_masters[0].part.rels.values() if r.reltype.endswith('/theme')); f = etree.fromstring(th.blob).find('.//' + qn('a:minorFont')); return (f.find(qn('a:ea')).get('typeface') or f.find(qn('a:latin')).get('typeface'))


# ---------- 저장된 덱 고치기 ----------
def walk(shapes):
    """묶음 안까지 모든 도형."""
    for x in shapes:
        yield x
        if x.shape_type == 6: yield from walk(x.shapes)


def named(slide, name, k=0):
    """이름이 같은 k번째 도형. 이름은 d.layer와 도형에 붙은 것이고 PowerPoint의 선택 창에 나온다."""
    x = [x for x in walk(slide.s.shapes) if x.name == name]
    if len(x) <= k: raise ValueError(f'{name!r} 없음. 이 장의 이름: {[x.name for x in slide.s.shapes]}')
    return x[k]


def retext(shape, paras):
    """문단 수와 문단 사이의 간격을 그대로 두고 글만 바꾼다. 클릭이 문단 번호를 쓰기 때문이다. paras는 text()와 같은 모양."""
    n, gaps = 1 if isinstance(paras, str) else len(paras), [p.space_before for p in shape.text_frame.paragraphs]
    if n != len(gaps): raise ValueError(f'문단 수가 다르다: {shape.name} {len(gaps)}개인데 {n}개를 줬다')
    fill(shape, paras, 0)
    for p, g in zip(shape.text_frame.paragraphs, gaps): p.space_before = g
    return shape


def replace(slide, old, new):
    """old 자리에 new를 넣는다. 쌓인 순서와 도형 id를 물려받아 클릭 순서가 그대로 남는다. 같은 종류끼리만(그림과 그림, 묶음과 묶음)."""
    i = old.shape_id; old._element.addprevious(new._element); drop(slide, old); new._element.find('.//' + qn('p:cNvPr')).set('id', str(i)); return new


def drop(slide, shape):
    """도형을 지운다. 그 도형만 쓰던 이미지도 함께 뺀다."""
    s = slide.s
    for b in shape._element.iter(qn('a:blip')):
        r = b.get(qn('r:embed'))
        if sum(1 for i in s._element.iter(qn('a:blip')) if i.get(qn('r:embed')) == r) == 1: s.part.drop_rel(r)
    shape._element.getparent().remove(shape._element)


# ---------- 애니메이션: '나타내기'만 쓴다 ----------
def animate(slide, clicks):
    """clicks = [[대상, ...], ...]. 대상은 도형, 묶음, 또는 (글 상자, 문단 번호)."""
    n, bld, pars = [2], {}, []
    def nid(): n[0] += 1; return n[0]
    for click in clicks:
        a, b, eff = nid(), nid(), []
        for k, t in enumerate(click):
            sh, par = t if isinstance(t, tuple) else (getattr(t, 'shape', t), None)
            if sh._element.getparent() is not slide.shapes._spTree: raise ValueError(f'묶음 안의 도형은 따로 나타나게 할 수 없다: {sh.name}. d.layer()로 묶음을 나눈다.')
            grp = inner = ''
            if par is None:
                if sh._element.tag == qn('p:sp'): grp = ' grpId="0"'; bld[sh.shape_id] = f'<p:bldP spid="{sh.shape_id}" grpId="0"' + ('/>' if sh.shape_type == 17 else ' animBg="1"/>')
            else:
                if par >= len(sh.text_frame.paragraphs): raise ValueError(f'없는 문단: {sh.name} {par}')
                inner = f'<p:txEl><p:pRg st="{par}" end="{par}"/></p:txEl>'
            eff.append(f'<p:par><p:cTn id="{nid()}" presetID="1" presetClass="entr" presetSubtype="0" fill="hold"{grp} nodeType="{"withEffect" if k else "clickEffect"}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr>'
                       f'<p:cTn id="{nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl>' + (f'<p:spTgt spid="{sh.shape_id}">{inner}</p:spTgt>' if inner else f'<p:spTgt spid="{sh.shape_id}"/>') +
                       '</p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set></p:childTnLst></p:cTn></p:par>')
        pars.append(f'<p:par><p:cTn id="{a}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="{b}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{"".join(eff)}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')
    cond = lambda e: f'<p:cond evt="{e}" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>'
    xml = (f'<p:timing {template.NS}><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{"".join(pars)}</p:childTnLst></p:cTn>'
           f'<p:prevCondLst>{cond("onPrev")}</p:prevCondLst><p:nextCondLst>{cond("onNext")}</p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>' + (f'<p:bldLst>{"".join(bld.values())}</p:bldLst>' if bld else '') + '</p:timing>')
    e = slide._element; [e.remove(o) for o in e.findall(qn('p:timing'))]; next(q for q in (e.find(qn(f'p:{t}')) for t in ('transition', 'clrMapOvr', 'cSld')) if q is not None).addnext(etree.fromstring(xml))
