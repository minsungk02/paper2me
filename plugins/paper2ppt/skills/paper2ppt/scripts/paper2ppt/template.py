"""기본 양식을 빈 파일에서 만든다. 양식 파일을 따로 두지 않는다. 색과 배치는 style() 한 곳에만 있다.
레이아웃과 개체 틀 번호 (deck.py가 이 이름과 번호로 글을 넣는다)
  cover     제목, 12 = 약칭, 10 = 학회, 13 = 논문 이미지, 14 발표자, 15 저자, 16 날짜
  contents  제목, 10과 11 = 부분 목록의 왼쪽 단과 오른쪽 단
  divider   제목, 12 = 이름표, 11 = 번호, 10 = 소주제
  body      제목, 12 = 이름표, 1과 2 = 글        appendix = 위에 회색 띠가 있는 body
  end       제목, 13~16은 cover와 같음"""
from lxml import etree
from pptx import Presentation
from pptx.oxml.ns import qn
from pptx.util import Inches

INK, SUB, KEY, BAD, DEEP, TINT, FACE, MUTE = '282828', '66758B', '2A59C5', 'D92D20', '1F3F8C', 'CDD6FF', 'E9E9E9', 'A9B2C1'      # 본문, 보조, 강조, 문제, 짙은 강조, 옅은 강조, 회색 면, 비교 대상
W, H = 13.3334, 7.5
NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
E = lambda v: int(Inches(v))
solid = lambda c: f'<a:solidFill><a:srgbClr val="{c}"/></a:solidFill>' if c else '<a:noFill/>'


def lvl(n, sz, color, bold=0, indent=0, hang=0, bullet=None, before=0, line=100, spc=0):
    """글 단계 하나. bullet = 글머리 기호, indent = 글이 시작하는 곳, hang = 기호가 나올 자리(인치)."""
    b = f'<a:buClr><a:srgbClr val="{color}"/></a:buClr><a:buFont typeface="Arial"/><a:buChar char="{bullet}"/>' if bullet else '<a:buNone/>'
    return (f'<a:lvl{n}pPr marL="{E(indent)}" indent="{-E(hang)}" algn="l" defTabSz="914400" eaLnBrk="0" latinLnBrk="0"><a:lnSpc><a:spcPct val="{line * 1000}"/></a:lnSpc><a:spcBef><a:spcPts val="{before * 100}"/></a:spcBef>{b}'
            f'<a:defRPr sz="{int(sz * 100)}" b="{bold}" kern="1200" spc="{spc}">{solid(color)}<a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl{n}pPr>')


class Layout:
    def __init__(self, name): self.name, self.x, self.i = name, [], 1
    def nid(self): self.i += 1; return self.i

    def rect(self, x, y, w, h, color, name):
        self.x.append(f'<p:sp><p:nvSpPr><p:cNvPr id="{self.nid()}" name="{name}"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>{solid(color)}<a:ln><a:noFill/></a:ln></p:spPr>'
                      '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR"/></a:p></p:txBody></p:sp>'); return self

    def ph(self, idx, x, y, w, h, levels='', kind='body', anchor='t', name='글', prompt='글'):
        t = f'type="{kind}"' + (f' idx="{idx}"' if idx else '') + (' sz="quarter"' if idx and idx > 2 else '')
        self.x.append(f'<p:sp><p:nvSpPr><p:cNvPr id="{self.nid()}" name="{name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph {t}/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm></p:spPr>'
                      f'<p:txBody><a:bodyPr lIns="0" tIns="0" rIns="0" bIns="0" anchor="{anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle>{levels}</a:lstStyle><a:p><a:pPr lvl="0"/><a:r><a:rPr lang="ko-KR"/><a:t>{prompt}</a:t></a:r></a:p></p:txBody></p:sp>'); return self

    def label(self, x, y, w, h, inner, algn='l', name='이름표'):
        """양식에 박힌 글(발표자, 날짜 같은 이름표와 쪽 번호)."""
        self.x.append(f'<p:sp><p:nvSpPr><p:cNvPr id="{self.nid()}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>'
                      f'<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="{algn}"/>{inner}</a:p></p:txBody></p:sp>'); return self

    def page(self):
        return self.label(6.17, 7.16, 1.0, .24, f'<a:fld id="{{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}}" type="slidenum"><a:rPr lang="en-US" sz="1200">{solid(INK)}</a:rPr><a:t>‹#›</a:t></a:fld>', 'ctr', '쪽 번호')

    def write(self, el):
        """레이아웃이나 마스터의 내용을 통째로 바꾼다."""
        c = el.find(qn('p:cSld')); [c.remove(k) for k in list(c)]
        if self.name: c.set('name', self.name)
        else: c.append(etree.fromstring(f'<p:bg {NS}><p:bgPr>{solid("FFFFFF")}<a:effectLst/></p:bgPr></p:bg>'))
        c.append(etree.fromstring(f'<p:spTree {NS}><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>{"".join(self.x)}</p:spTree>'))
        if self.name:
            for k in ('type', 'preserve', 'userDrawn'): el.attrib.pop(k, None)
            el.set('preserve', '1'); el.set('userDrawn', '1')


def style():
    """파랑과 회색 면, 제목 왼쪽 막대, 제목 위 작은 이름표. (레이아웃 목록, 제목의 글 단계, 본문의 글 단계)를 돌려준다."""
    def ends(name):
        c = Layout(name).rect(10.96, 0, W - 10.96, 5.16, FACE, '우측 면').rect(0, 5.16, W, 2.34, KEY, '하단 띠').rect(.747, 5.75, .014, 1.0, 'F6F6F6', '구분선')
        for i, n in enumerate(('발표자', '저자', '날짜')):
            c.label(1.08, 5.73 + i * .38, .8, .28, f'<a:r><a:rPr lang="ko-KR" sz="1300">{solid("E4EAFB")}</a:rPr><a:t>{n}</a:t></a:r>').ph(14 + i, 1.95, 5.73 + i * .38, 8.5, .28, lvl(1, 13, 'FFFFFF', 1), anchor='ctr', name=n)
        return c.ph(13, 10.96, 0, W - 10.96, 5.16, kind='pic', name='논문 이미지', prompt='논문 이미지')
    def side(name): return Layout(name).rect(0, 1.79, 4.36, 5.71, KEY, '좌측 면').rect(0, 0, 4.36, 2.07, FACE, '좌측 상단 면').rect(.747, 1.03, .09, .6, KEY, '제목 막대')
    cover = ends('cover').ph(12, .747, 1.05, 9.8, 1.1, lvl(1, 62, KEY, 1), anchor='b', name='약칭')
    cover.ph(None, .747, 2.35, 9.8, 1.1, lvl(1, 28, INK, 1, line=108), 'ctrTitle', 't', '제목', '논문 제목').ph(10, .747, 3.65, 9.8, .4, lvl(1, 16, SUB), name='학회')
    contents = side('contents').ph(None, 1.013, .97, 3.2, .7, lvl(1, 36, INK, 1), 'title', 'ctr', '제목', 'Contents').page()
    for i, x in ((10, 5.57), (11, 9.2)): contents.ph(i, x, 2.45, 3.6, 4.2, lvl(1, 18, KEY, 1, before=20) + lvl(2, 22, INK, 1, before=2) + lvl(3, 14, SUB, before=3))
    divider = side('divider').ph(12, 1.013, .97, 3.2, .7, lvl(1, 36, INK, 1), anchor='ctr', name='이름표').ph(11, 5.57, 1.75, 3, 1.05, lvl(1, 62, KEY, 1), anchor='b', name='번호')
    divider.ph(None, 5.57, 2.95, 7, .7, lvl(1, 38, INK, 1), 'title', 'ctr', '제목', '부분 이름').ph(10, 5.57, 3.95, 7, 3.0, lvl(1, 19, INK, before=7), name='소주제').page()
    pages = []
    for n in ('body', 'appendix'):
        c = Layout(n)
        if n == 'appendix': c.rect(0, 0, W, 1.14, FACE, '상단 띠')
        c.rect(.747, .36, .088, .68, KEY, '제목 막대').ph(12, 1.013, .34, 9, .2, lvl(1, 11, KEY, 1, spc=120), anchor='ctr', name='이름표').ph(None, 1.013, .545, 11.6, .52, lvl(1, 28, INK, 1), 'title', 'ctr', '제목', '제목').page()
        for i, x in ((1, .747), (2, 6.79)): c.ph(i, x, 1.36, 5.8, .9, name=f'글 {i}')
        pages.append(c)
    end = ends('end').ph(None, .747, 2.03, 9.8, 1.1, lvl(1, 62, KEY, 1), 'title', 'ctr', '제목', '끝')
    return [cover, contents, divider, *pages, end], lvl(1, 28, INK, 1), lvl(1, 20, INK, 1) + lvl(2, 18, INK, 0, .33, .2, '•', 4) + lvl(3, 16, SUB, 0, .62, .18, '-', 3)


def new(font):
    """양식만 있고 장은 없는 덱."""
    prs = Presentation(); prs.slide_width, prs.slide_height = 12192000, 6858000; m = prs.slide_masters[0]; layouts, title, text = style(); old = list(m.slide_layouts)
    for x in old[len(layouts):]: m.slide_layouts.remove(x)
    for x, l in zip(old, layouts): l.write(x._element)
    Layout(None).ph(None, 1.013, .545, 11.6, .52, '', 'title', 'ctr', '제목', '제목').ph(1, .747, 1.36, 11.84, 5.4, '', name='글').write(m._element)
    t = m._element.find(qn('p:txStyles')); other = etree.tostring(t.find(qn('p:otherStyle'))).decode()
    t.getparent().replace(t, etree.fromstring(f'<p:txStyles {NS}><p:titleStyle>{title}</p:titleStyle><p:bodyStyle>{text}</p:bodyStyle>{other}</p:txStyles>'))
    th = next(r.target_part for r in m.part.rels.values() if r.reltype.endswith('/theme')); x = etree.fromstring(th.blob); x.set('name', 'paper2ppt'); find = lambda n: x.find('.//' + qn('a:' + n))
    for tag, v in dict(dk1=INK, lt1='FFFFFF', dk2=DEEP, lt2=FACE, accent1=KEY, accent2=BAD, accent3='2F9E44', accent4='E9A23B', accent5='6A4C93', accent6=SUB, hlink=KEY, folHlink=SUB).items():
        e = find(tag); [e.remove(k) for k in list(e)]; etree.SubElement(e, qn('a:srgbClr')).set('val', v)
    find('clrScheme').set('name', 'paper2ppt'); find('fontScheme').set('name', 'paper2ppt')
    for f in ('majorFont', 'minorFont'):
        e = find(f); e.find(qn('a:latin')).set('typeface', font); e.find(qn('a:ea')).set('typeface', font); [e.remove(k) for k in e.findall(qn('a:font'))]
    th._blob = etree.tostring(x, xml_declaration=True, encoding='UTF-8', standalone=True)
    for r in [k for k, v in prs.part.rels.items() if v.reltype.endswith('/printerSettings')]: prs.part.drop_rel(r)      # python-pptx의 빈 파일에 딸려 온 프린터 설정
    c = prs.core_properties; c.author = c.last_modified_by = c.title = c.keywords = c.comments = c.subject = ''
    return prs
