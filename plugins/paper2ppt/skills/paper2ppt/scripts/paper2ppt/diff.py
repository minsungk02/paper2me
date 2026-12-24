"""두 덱의 차이를 쪽별로 적는다. 사용자가 PowerPoint에서 직접 고친 곳을 찾거나, 말한 곳만 바뀌었는지 확인할 때 쓴다.
보는 것: 글, 글자 모양(색, 크기, 굵기), 위치와 크기, 도형 추가와 삭제, 이미지, 수식, 애니메이션, 전환, 노트, 장의 추가, 삭제, 순서."""
import difflib
import hashlib
from lxml import etree
from pptx import Presentation
from pptx.oxml.ns import qn

M = '{http://schemas.openxmlformats.org/officeDocument/2006/math}'; SHAPES = [qn(f'p:{t}') for t in ('sp', 'pic', 'grpSp', 'graphicFrame', 'cxnSp')]


def looks(sp):
    """글자마다 (글자, 색, 크기, 굵기, 기울임)."""
    out = []
    for p in sp.iter(qn('a:p')):
        for r in p.iter(qn('a:r')):
            q = r.find(qn('a:rPr')); f = q.find(qn('a:solidFill')) if q is not None else None; c = f[0].get('val') if f is not None and len(f) else None
            out += [(ch, c, *((q.get(k) for k in ('sz', 'b', 'i')) if q is not None else (None,) * 3)) for ch in r.findtext(qn('a:t')) or '']
        out.append(('\n',) + (None,) * 4)
    return out


def shapes(slide):
    out = {}
    for e in slide.shapes._spTree.iter(*SHAPES):
        if any(a.tag.endswith('}Fallback') for a in e.iterancestors()): continue
        nv = e.find('.//' + qn('p:cNvPr')); x = next((v for v in (e.find(qn('p:spPr') + '/' + qn('a:xfrm')), e.find(qn('p:grpSpPr') + '/' + qn('a:xfrm')), e.find(qn('p:xfrm'))) if v is not None), None)
        own = e.tag != qn('p:grpSp'); b = e.find('.//' + qn('a:blip')) if own else None
        out[nv.get('id')] = dict(이름=nv.get('name'), 글자=looks(e) if own else [], 위치=tuple(round(int(v) / 914400, 2) for q in x[:2] for v in q.attrib.values()) if x is not None and len(x) > 1 else None,
                                 이미지=hashlib.sha1(slide.part.related_part(b.get(qn('r:embed'))).blob).hexdigest()[:8] if b is not None and b.get(qn('r:embed')) else None, 수식=''.join(t.text or '' for t in e.iter(M + 't')) if own else '')
    return out


def xml(slide, tag): return [etree.tostring(e, method='c14n') for e in slide._element.iter(qn(tag))]
def text(ch): return ''.join(c[0] for c in ch).strip()


def near(p, q): return bool(p and q) and all(abs(u - v) < .015 for u, v in zip(p, q))      # 다시 만들 때 반올림으로 생기는 0.01인치는 같은 자리로 본다


def slide_diff(a, b):
    out, X, Y = [], shapes(a), shapes(b)
    for i in X.keys() - Y.keys(): out.append(f'삭제: {X[i]["이름"]} {text(X[i]["글자"])[:40]!r}')
    for i in Y.keys() - X.keys(): out.append(f'추가: {Y[i]["이름"]} {text(Y[i]["글자"])[:40]!r}')
    for i in X.keys() & Y.keys():
        x, y = X[i], Y[i]; s, t = text(x['글자']), text(y['글자'])
        if s != t: out.append(f'글 [{y["이름"]}]: ' + ' / '.join(f'{s[p:q]!r} → {t[u:v]!r}' for k, p, q, u, v in difflib.SequenceMatcher(None, s, t, False).get_opcodes() if k != 'equal')[:300])
        elif x['글자'] != y['글자']: out.append(f'글자 모양 [{y["이름"]}]: {"".join(q[0] for p, q in zip(x["글자"], y["글자"]) if p != q)[:80]!r} {sorted({(p[1:], q[1:]) for p, q in zip(x["글자"], y["글자"]) if p != q}, key=str)[:3]}')
        for k in ('위치', '이미지', '수식'):
            if x[k] != y[k] and not (k == '위치' and near(x[k], y[k])): out.append(f'{k} [{y["이름"]}]: {x[k]} → {y[k]}')
    for t, n in (('p:timing', '애니메이션'), ('p:transition', '전환')):
        if xml(a, t) != xml(b, t): out.append(f'{n}이 다름')
    n = lambda s: s.notes_slide.notes_text_frame.text if s.has_notes_slide else ''
    if n(a) != n(b): out += ['노트 ' + l for l in difflib.unified_diff(n(a).split('\n'), n(b).split('\n'), lineterm='', n=0) if l[:1] in '+-' and l[:3] not in ('+++', '---')]
    return out


def diff(old, new):
    a, b = Presentation(old), Presentation(new); A, B = ({s.slide_id: (n, s) for n, s in enumerate(p.slides, 1)} for p in (a, b)); same = True
    for i in A.keys() - B.keys(): print(f'빠진 장: 원래 {A[i][0]}쪽'); same = False
    for i, (n, s) in B.items():
        if i not in A: print(f'새 장: {n}쪽'); same = False; continue
        d = slide_diff(A[i][1], s) + ([f'순서: {A[i][0]}쪽 → {n}쪽'] if A[i][0] != n and len(A) == len(B) else [])
        if d: print(f'== {n}쪽', *d, sep='\n   '); same = False
    if same: print('차이 없음')
