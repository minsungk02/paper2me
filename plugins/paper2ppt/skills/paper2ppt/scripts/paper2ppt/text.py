"""글 속의 표시를 풀어 PowerPoint 글자로 쓴다. 본문과 그림이 같은 표시를 쓴다.
<b>강조(파랑)</b> <r>문제(빨강)</r> <g>약자 풀이(작은 회색)</g> <B>굵게</B> <i>기울임</i> <s>아래 첨자</s> <p>위 첨자</p> <c=2F9E44>정한 색</c>. 겹쳐 써도 된다."""
import re
from pptx.dml.color import RGBColor
from pptx.util import Pt
from .fonts import width_pt
from .template import BAD, KEY, SUB

TAG = re.compile(r'<(/?)(c=[0-9A-Fa-f]{6}|[bBrgispc])>')


def rgb(c): return RGBColor.from_string(c.lstrip('#').upper())


def rich(text):
    """[(글, {표시, ...}), ...]. 닫지 않은 표시가 있으면 멈춘다."""
    out, on, pos = [], [], 0
    for m in TAG.finditer(text):
        if m.start() > pos: out.append((text[pos:m.start()], set(on)))
        pos = m.end()
        if not m.group(1): on.append(m.group(2)); continue
        if not on or on[-1][0] != m.group(2)[0]: raise ValueError(f'표시가 짝이 맞지 않는다: {text!r}')
        on.pop()
    if on: raise ValueError(f'닫지 않은 표시 <{on[-1]}>: {text!r}. 글자 그대로 보이게 하려면 &lt;{on[-1]}>')
    if pos < len(text): out.append((text[pos:], set(on)))
    return [(t.replace('&lt;', '<'), k) for t, k in out]


def write(par, text, size=None, color=None, bold=None, font='맑은 고딕', small=12):
    """문단에 글을 쓰고 폭(pt)을 돌려준다. size가 없으면 양식의 크기를 물려받는다. small = 약자 풀이의 크기."""
    wide = 0
    for s, on in rich(text):
        r = par.add_run(); r.text = s; f = r.font; q = r._r.get_or_add_rPr(); q.set('lang', 'ko-KR'); q.set('altLang', 'en-US')
        sz = min(small, size or small) if 'g' in on else size; bd = False if 'g' in on else True if 'B' in on else bold
        col = next((c[2:] for c in on if c.startswith('c=')), None) or (KEY if 'b' in on else BAD if 'r' in on else SUB if 'g' in on else color)
        if sz: f.size = Pt(sz)
        if bd is not None: f.bold = bd
        if col: f.color.rgb = rgb(col)
        if 'i' in on: f.italic = True
        if on & {'s', 'p'}: q.set('baseline', '-25000' if 's' in on else '30000')
        wide += width_pt(s, (sz or 18) * (.67 if on & {'s', 'p'} else 1), bool(bd), font)
    return wide
