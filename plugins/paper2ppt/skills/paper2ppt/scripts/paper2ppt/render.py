"""덱을 LibreOffice로 그려 화면으로 확인한다. PowerPoint는 건드리지 않는다. 수식은 대신 넣은 그림으로 보인다."""
import glob
import os
import plistlib
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from lxml import etree
from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.oxml.ns import qn
from .fonts import MAC_OFFICE


def find_office():
    """LibreOffice 실행 파일. 없으면 None."""
    if sys.platform == 'darwin': places = [f'{d}/LibreOffice.app/Contents/MacOS/soffice' for d in ('/Applications', os.path.expanduser('~/Applications'))]
    elif sys.platform == 'win32': places = [os.path.join(os.environ[k], 'LibreOffice', 'program', 'soffice.com') for k in ('ProgramFiles', 'ProgramFiles(x86)') if os.environ.get(k)]
    else: places = []
    return next((p for p in [*places, shutil.which('soffice'), shutil.which('libreoffice')] if p and os.path.isfile(p)), None)


def _quiet_mac(exe):
    """Mac에서는 LibreOffice를 임시 폴더에 복제해(APFS 복제라 디스크를 거의 쓰지 않는다) PowerPoint의 맑은 고딕을 넣고 Dock에 안 뜨게 한다. 원래 프로그램은 그대로다. 안 되면 원래 것을 쓴다."""
    app = exe.split('/Contents/')[0]; cache = os.path.join(tempfile.gettempdir(), 'paper2ppt'); new = f'{cache}/LibreOffice.app'; done = f'{cache}/ready'
    if os.path.exists(done) and os.path.getmtime(done) >= os.path.getmtime(app): return f'{new}/Contents/MacOS/soffice'
    try:
        shutil.rmtree(cache, ignore_errors=True); os.makedirs(cache); subprocess.run(['cp', '-Rc', app, new], check=True, capture_output=True)
        for f in glob.glob(f'{MAC_OFFICE}/malgun*.ttf'): shutil.copy(f, f'{new}/Contents/Resources/fonts/truetype/')
        p = f'{new}/Contents/Info.plist'; d = plistlib.load(open(p, 'rb')); d['LSUIElement'] = True; plistlib.dump(d, open(p, 'wb'))
        subprocess.run(['codesign', '--force', '--sign', '-', '--preserve-metadata=entitlements,flags,runtime', new], check=True, capture_output=True); open(done, 'w').close(); return f'{new}/Contents/MacOS/soffice'
    except (OSError, subprocess.CalledProcessError): return exe


def to_png(deck, prefix, dpi):
    """덱의 모든 장을 그림으로. 장 순서대로 경로 목록을 돌려준다."""
    exe = find_office()
    if not exe: raise SystemExit('LibreOffice가 없어 화면을 만들 수 없다. `ppt.py setup`을 본다.')
    if sys.platform == 'darwin' and '.app/' in exe: exe = _quiet_mac(exe)
    with tempfile.TemporaryDirectory() as t:
        shutil.copy(deck, f'{t}/k.pptx'); r = subprocess.run([exe, f'-env:UserInstallation={Path(t, "prof").resolve().as_uri()}', '--headless', '--convert-to', 'pdf', '--outdir', t, f'{t}/k.pptx'], capture_output=True, text=True, errors='replace', timeout=240)
        if not os.path.exists(f'{t}/k.pdf'): raise SystemExit(f'LibreOffice가 덱을 그리지 못했다 (코드 {r.returncode}): {r.stderr[-300:]}')
        subprocess.run(['pdftoppm', '-r', str(dpi), '-png', f'{t}/k.pdf', prefix], check=True)
    return sorted(glob.glob(f'{glob.escape(prefix)}-*.png'))


def pages_of(text):      # '4,9-13' → [4, 9, 10, 11, 12, 13]
    return sorted({n for r in text.split(',') for n in range(int(r.split('-')[0]), int(r.split('-')[-1]) + 1)})


def tops(slide): return {e.find('.//' + qn('p:cNvPr')).get('id'): e for e in slide.shapes._spTree if e.find('.//' + qn('p:cNvPr')) is not None}


def clicks(slide):
    """클릭마다 나타나는 대상 [(도형 id, 문단 번호 또는 None), ...]. 없는 도형이나 문단을 가리키면 ValueError."""
    t, res, top = slide._element.find(qn('p:timing')), [], tops(slide)
    for c in t.iter(qn('p:cTn')) if t is not None else ():
        if c.get('presetClass') != 'entr': continue
        if c.get('nodeType') == 'clickEffect' or not res: res.append([])
        g = c.find('.//' + qn('p:spTgt')); r = g.find('.//' + qn('p:pRg')); i = g.get('spid')
        if i not in top: raise ValueError(f'클릭이 없는 도형을 가리킨다: {i}')
        if r is not None and int(r.get('end')) >= len(top[i].findall('.//' + qn('a:p'))): raise ValueError(f'클릭이 없는 문단을 가리킨다: {i}')
        res[-1].append((i, None if r is None else int(r.get('st'))))
    return res


def _state(src, k, C, pages, out):
    """클릭 k번 뒤의 덱. 아직 안 나온 것을 지우고, 보지 않을 쪽은 뺀다."""
    p = Presentation(src); lst = p.slides._sldIdLst; keep = [n for n in pages if len(C[n]) >= k]
    for n, s in enumerate(p.slides, 1):
        if n not in keep: continue
        top = tops(s)
        for sid, par in [x for c in C[n][k:] for x in c]:
            if par is None: top[sid].getparent().remove(top[sid]); continue
            q = top[sid].findall('.//' + qn('a:p'))[par]
            for r in q.findall(qn('a:r')):
                rp = r.get_or_add_rPr(); [rp.remove(f) for f in rp.findall(qn('a:solidFill'))]; f = etree.Element(qn('a:solidFill')); etree.SubElement(f, qn('a:srgbClr')).set('val', 'FFFFFF'); rp.insert(0, f)
            pp = q.get_or_add_pPr(); [pp.remove(b) for b in list(pp) if b.tag in (qn('a:buChar'), qn('a:buNone'), qn('a:buFont'), qn('a:buClr'))]; etree.SubElement(pp, qn('a:buNone'))
        for t in s._element.findall(qn('p:timing')): s._element.remove(t)
    for n, e in enumerate(list(lst), 1):
        if n not in keep: p.part.drop_rel(e.rId); lst.remove(e)
    p.save(out); return keep


def shot(deck, folder, pages=None, dpi=110, steps=False):
    """folder에 p<쪽>.png(모든 클릭이 끝난 화면)와 한눈에 보는 sheet.png를 만든다. steps면 클릭 단계마다 p<쪽>_<클릭 수>.png를 만든다."""
    os.makedirs(folder, exist_ok=True); p = Presentation(deck); C = {n: clicks(s) for n, s in enumerate(p.slides, 1)}; pages = [n for n in (pages or C) if n in C]
    if not steps: C = {n: [] for n in C}
    for f in [*glob.glob(f'{glob.escape(folder)}/p[0-9][0-9]*.png'), f'{folder}/sheet.png']: os.path.exists(f) and os.remove(f)      # 전에 찍은 화면을 새 화면으로 착각하지 않게
    find_office() and sys.platform == 'darwin' and _quiet_mac(find_office())
    def one(k):
        with tempfile.TemporaryDirectory() as t:
            keep = _state(deck, k, C, pages, f'{t}/k.pptx'); made = to_png(f'{t}/k.pptx', f'{t}/p', dpi)
            if len(made) != len(keep): raise SystemExit(f'장 수가 다르다: {len(keep)}장인데 {len(made)}장이 그려졌다')
            for n, f in zip(keep, made): shutil.move(f, f'{folder}/p{n:02d}' + (f'_{k}' if steps else '') + '.png')
    with ThreadPoolExecutor(2) as ex: list(ex.map(one, range(max(len(C[n]) for n in pages) + 1)))      # LibreOffice는 두 개까지만 같이 띄운다
    fs = sorted(glob.glob(f'{glob.escape(folder)}/p[0-9][0-9]*.png')); cols, w, h = min(3, len(fs)), 640, 360; o = Image.new('RGB', (cols * (w + 8), -(-len(fs) // cols) * (h + 8)), '#777'); D = ImageDraw.Draw(o)
    for i, f in enumerate(fs):
        x, y = i % cols * (w + 8), i // cols * (h + 8); im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS); o.paste(im, (x, y)); D.rectangle((x + w - 58, y + 2, x + w - 2, y + 18), fill='#C62828'); D.text((x + w - 54, y + 4), Path(f).stem, fill='white')
    o.save(f'{folder}/sheet.png'); print(f'shot   {folder}/sheet.png  (장마다 p<쪽>.png, 화면 {len(fs)}개)')
