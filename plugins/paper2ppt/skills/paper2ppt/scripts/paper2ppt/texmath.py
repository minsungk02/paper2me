"""LaTeX 식 하나로 PowerPoint 수식(OMML)과 대신 보일 그림(PNG)을 같이 만든다.
되는 것: 글자, 숫자, _ ^, \\mathbf \\boldsymbol \\mathrm \\text \\mathcal \\mathbb \\mathfrak, \\underset \\overset, \\hat \\bar \\tilde \\dot \\vec, \\frac \\sqrt, \\sum \\prod \\int(\\limits),
\\left( \\right), 그리스 글자, 아래 SYM의 기호, \\textcolor{#RRGGBB}{...}. 없는 명령을 쓰면 멈춘다(조용히 빠뜨리지 않는다)."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from html import escape
from pathlib import Path
from PIL import Image

KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min'
GREEK = dict(zip('alpha beta gamma delta epsilon varepsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi varphi chi psi omega '
                 'Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega'.split(), 'αβγδϵεζηθικλμνξπρστυϕφχψωΓΔΘΛΞΠΣΦΨΩ'))
SYM = {'in': '∈', 'notin': '∉', 'times': '×', 'cdot': '⋅', 'le': '≤', 'leq': '≤', 'ge': '≥', 'geq': '≥', 'neq': '≠', 'approx': '≈', 'sim': '∼', 'propto': '∝', 'pm': '±',
       'to': '→', 'rightarrow': '→', 'leftarrow': '←', 'mapsto': '↦', 'odot': '⊙', 'oplus': '⊕', 'otimes': '⊗', 'circ': '∘', 'infty': '∞', 'partial': '∂', 'nabla': '∇', 'ell': 'ℓ',
       'cdots': '⋯', 'ldots': '…', 'dots': '…', 'vdots': '⋮', 'mid': '∣', 'Vert': '‖', 'lVert': '‖', 'rVert': '‖', '|': '‖', 'langle': '⟨', 'rangle': '⟩', 'top': '⊤', 'cup': '∪', 'cap': '∩',
       'forall': '∀', 'lvert': '|', 'rvert': '|', 'vert': '|', 'star': '⋆', 'ast': '∗', 'dagger': '†', 'setminus': '∖', 'emptyset': '∅', 'varnothing': '∅', 'equiv': '≡', 'll': '≪', 'gg': '≫', 'Rightarrow': '⇒', 'leftrightarrow': '↔', 'lfloor': '⌊', 'rfloor': '⌋', 'lceil': '⌈', 'rceil': '⌉', 'prime': '′', 'hbar': 'ℏ', 'colon': ':', 'exists': '∃', 'subset': '⊂', '{': '{', '}': '}', '%': '%', '_': '_', '#': '#', '&': '&'}
FUNC = 'log ln exp sin cos tan max min arg argmax argmin softmax det dim lim sup inf Pr'.split()
SPACE = {',': ' ', ';': ' ', ':': ' ', ' ': ' ', 'quad': '\u2003', 'qquad': '\u2003\u2003', '!': ''}
ACC = dict(hat='&#x302;', widehat='&#x302;', bar='&#x305;', tilde='&#x303;', widetilde='&#x303;', dot='&#x307;', vec='&#x20D7;')
NARY = dict(sum='&#x2211;', prod='&#x220F;', int='&#x222B;')
CAL = {**{c: chr(0x1D49C + i) for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZ')}, **dict(zip('BEFHILMR', 'ℬℰℱℋℐℒℳℛ'))}
BB = {**{c: chr(0x1D538 + i) for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZ')}, **{c: chr(0x1D7D8 + i) for i, c in enumerate('0123456789')}, **dict(zip('CHNPQRZ', 'ℂℍℕℙℚℝℤ'))}
FRAK = {**{c: chr(0x1D504 + i) for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZ')}, **dict(zip('CHIRZ', 'ℭℌℑℜℨ'))}


class _Tex:
    def __init__(self, tex, pt, color):
        self.src, self.t, self.i, self.pt, self.col = tex, re.findall(r'\\[a-zA-Z]+|\\.|[0-9.]+|\s+|.', tex), 0, pt, [color]

    def peek(self):
        while self.i < len(self.t) and self.t[self.i].isspace(): self.i += 1
        return self.t[self.i] if self.i < len(self.t) else None

    def next(self):
        v = self.peek(); self.i += 1
        if v is None: raise ValueError(f'식이 끝나지 않았다: {self.src}')
        return v

    def raw(self):                                   # {...} 안의 글자 그대로
        assert self.next() == '{', self.src; out, dep = '', 1
        while dep:
            v = self.t[self.i]; self.i += 1; dep += (v == '{') - (v == '}')
            if dep: out += v[1:] if re.match(r'\\[^a-zA-Z]', v) else v
        return out

    def run(self, text, sty): return ('run', text, sty, self.col[-1])
    def arg(self): return self.xml(self.seq('}')) if self.peek() == '{' and self.next() else self.xml([self.atom()])

    def seq(self, *stop, operand=False):
        out, dep = [], 0
        while self.peek() is not None and self.peek() not in stop:
            if operand and dep == 0 and self.peek() in ('=', '+', '-', ',', '}', '\\right'): return out
            v = self.peek(); dep += (v in '([') - (v in ')]') if len(v) == 1 else 0
            if operand and dep < 0: return out
            out.append(self.scripts(self.atom()))
        if stop: self.next()
        return out

    def scripts(self, a):
        s = {}
        while self.peek() in ('_', '^'): k = self.next(); s[k] = self.arg()
        if not s: return a
        e = f'<m:e>{self.xml([a])}</m:e>'
        if len(s) == 2: return ('xml', f'<m:sSubSup>{e}<m:sub>{s["_"]}</m:sub><m:sup>{s["^"]}</m:sup></m:sSubSup>')
        return ('xml', f'<m:sSub>{e}<m:sub>{s["_"]}</m:sub></m:sSub>' if '_' in s else f'<m:sSup>{e}<m:sup>{s["^"]}</m:sup></m:sSup>')

    def atom(self):
        v = self.next()
        if v == '{': return ('xml', self.xml(self.seq('}')))
        if v[0] != '\\': return self.run({'-': '−', "'": '′', '*': '∗'}.get(v, v), 'i' if v.isalpha() else 'p')
        c = v[1:]
        if c in ('big', 'Big', 'bigg', 'Bigg', 'bigl', 'bigr', 'Bigl', 'Bigr', 'displaystyle', 'nolimits'): return self.run('', 'p')
        if c in SPACE: return self.run(SPACE[c], 'p')
        if c in GREEK: return self.run(GREEK[c], 'i' if c.islower() else 'p')
        if c in SYM: return self.run(SYM[c], 'p')
        if c in FUNC: return self.run(c, 'p')
        if c in ('mathrm', 'text', 'operatorname', 'mathsf'): return self.run(self.raw(), 'p')
        if c == 'mathbf': return self.run(self.raw(), 'b')
        if c == 'boldsymbol': s = self.raw(); return self.run(GREEK.get(s.strip('\\'), s), 'bi')
        if c in ('mathcal', 'mathbb', 'mathfrak'): return self.run(''.join(dict(mathcal=CAL, mathbb=BB, mathfrak=FRAK)[c][x] for x in self.raw()), 'p')
        if c in ACC: return ('xml', f'<m:acc><m:accPr><m:chr m:val="{ACC[c]}"/></m:accPr><m:e>{self.arg()}</m:e></m:acc>')
        if c == 'frac': return ('xml', f'<m:f><m:num>{self.arg()}</m:num><m:den>{self.arg()}</m:den></m:f>')
        if c == 'sqrt': return ('xml', f'<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>{self.arg()}</m:e></m:rad>')
        if c in ('underset', 'overset'): lim, t = self.arg(), 'limLow' if c == 'underset' else 'limUpp'; return ('xml', f'<m:{t}><m:e>{self.arg()}</m:e><m:lim>{lim}</m:lim></m:{t}>')
        if c == 'textcolor':
            self.col.append(self.raw().lstrip('#').upper()); x = self.arg(); self.col.pop(); return ('xml', x)
        if c == 'left':
            a = self.next().lstrip('\\'); inner = self.xml(self.seq('\\right')); b = self.next().lstrip('\\'); f = lambda q: '' if q == '.' else SYM.get(q, q)
            return ('xml', f'<m:d><m:dPr><m:begChr m:val="{f(a)}"/><m:endChr m:val="{f(b)}"/></m:dPr><m:e>{inner}</m:e></m:d>')
        if c in NARY:
            loc = 'subSup'; s = {'_': '', '^': ''}
            if self.peek() == '\\limits': self.next(); loc = 'undOvr'
            while self.peek() in ('_', '^'): k = self.next(); s[k] = self.arg()
            hide = ('' if s['_'] else '<m:subHide m:val="1"/>') + ('' if s['^'] else '<m:supHide m:val="1"/>')
            return ('xml', f'<m:nary><m:naryPr><m:chr m:val="{NARY[c]}"/><m:limLoc m:val="{loc}"/>{hide}</m:naryPr><m:sub>{s["_"]}</m:sub><m:sup>{s["^"]}</m:sup><m:e>{self.xml(self.seq(operand=True))}</m:e></m:nary>')
        raise ValueError(f'지원하지 않는 명령 {v}: {self.src}')

    def xml(self, atoms):
        out, prev = [], None
        for a in atoms:                              # 모양이 같은 글자는 한 덩어리로 묶어야 PowerPoint에서 고치기 쉽다
            if a[0] == 'run' and prev and prev[2:] == a[2:]: prev = ('run', prev[1] + a[1], *a[2:]); out[-1] = prev
            else: out.append(a); prev = a if a[0] == 'run' else None
        return ''.join(a[1] if a[0] == 'xml' else self._r(*a[1:]) for a in out)

    def _r(self, t, sty, color):
        return (f'<m:r><m:rPr><m:sty m:val="{sty}"/></m:rPr><a:rPr lang="en-US" altLang="ko-KR" sz="{round(self.pt * 100)}" b="{int("b" in sty)}" i="{int("i" in sty)}"><a:solidFill><a:srgbClr val="{color}"/></a:solidFill>'
                f'<a:latin typeface="Cambria Math" panose="02040503050406030204" pitchFamily="18" charset="0"/></a:rPr><m:t>{escape(t)}</m:t></m:r>') if t else ''


def omml(tex, pt=20, color='000000'):
    p = _Tex(tex, pt, color); return p.xml(p.seq())


def png(tex, folder): return os.path.join(folder, hashlib.sha1(tex.encode()).hexdigest()[:12] + '.png')


def find_browser():
    """Chrome, Edge, Chromium 순서. 환경변수 PAPER2ME_BROWSER가 있으면 그것만 쓴다. paper2arch의 build.py에도 같은 함수가 있다(플러그인을 따로 설치하므로)."""
    if os.environ.get('PAPER2ME_BROWSER'): return shutil.which(os.environ['PAPER2ME_BROWSER'])
    if sys.platform == 'darwin': places = [f'/Applications/{a}.app/Contents/MacOS/{a}' for a in ('Google Chrome', 'Microsoft Edge')]
    elif sys.platform == 'win32':
        roots = [os.environ[k] for k in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA') if os.environ.get(k)]; places = [os.path.join(r, *e) for e in (('Google', 'Chrome', 'Application', 'chrome.exe'), ('Microsoft', 'Edge', 'Application', 'msedge.exe')) for r in roots]
    else: places = [shutil.which(n) for n in ('google-chrome', 'google-chrome-stable', 'microsoft-edge', 'chromium', 'chromium-browser')]
    return next((p for p in places if p and os.path.isfile(p)), None)


def render(texs, folder):
    """식 그림을 20pt, 4배 크기로 만든다. 이미 있는 것은 건너뛴다. 브라우저나 인터넷(KaTeX)이 없으면 False: PowerPoint의 수식은 그대로고, 다른 프로그램에서만 LaTeX 글자로 보인다."""
    todo = [t for t in dict.fromkeys(texs) if not os.path.exists(png(t, folder))]; H, W, Z = 130, 1100, 4
    if not todo: return True
    exe = find_browser()
    if not exe: print('!! 브라우저가 없어 식 그림을 만들지 못했다. PowerPoint에서는 식이 제대로 보인다.'); return False
    os.makedirs(folder, exist_ok=True)
    html = (f'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="{KATEX}.css"><script src="{KATEX}.js"></script><style>html,body{{margin:0;background:transparent}}.katex{{font-size:1em}}div{{position:absolute;left:20px;height:{H}px;display:flex;align-items:center;font-size:26.67px}}</style>'
            f'<body><script>{json.dumps(todo)}.forEach((t,i)=>{{const d=document.createElement("div");d.style.top=i*{H}+"px";document.body.append(d);katex.render(t,d,{{throwOnError:false,errorColor:"#ff00ff"}})}})</script>')
    with tempfile.TemporaryDirectory(dir=folder, ignore_cleanup_errors=True) if sys.version_info >= (3, 10) else tempfile.TemporaryDirectory(dir=folder) as tmp:      # snap Chromium은 /tmp에 쓰지 못해 여기에 둔다
        page, shot = Path(tmp, 'e.html').resolve(), Path(tmp, 'e.png').resolve(); page.write_text(html, encoding='utf-8')
        try:
            subprocess.run([exe, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', f'--user-data-dir={Path(tmp, "p").resolve()}', f'--force-device-scale-factor={Z}',
                            f'--window-size={W},{H * len(todo)}', '--virtual-time-budget=9000', f'--screenshot={shot}', page.as_uri()], capture_output=True, timeout=60)
            im = Image.open(shot).convert('RGBA')
        except (OSError, subprocess.TimeoutExpired) as e: print(f'!! 식 그림을 만들지 못했다: {type(e).__name__}. PowerPoint에서는 식이 제대로 보인다.'); return False
        for i, t in enumerate(todo):
            r = im.crop((0, i * H * Z, W * Z, (i + 1) * H * Z)); b = r.getbbox()
            if not b: print('!! 식 그림이 비었다(인터넷 연결 확인). PowerPoint에서는 식이 제대로 보인다.'); return False
            r.crop(b).save(png(t, folder))
    return True


def size_in(tex, folder, pt=20):
    """그림의 크기(인치)."""
    w, h = Image.open(png(tex, folder)).size; k = pt / 20 / 4 / 96; return w * k, h * k
