"""덱에 쓸 글꼴을 고르고, 그 글꼴 파일로 글의 실제 폭을 잰다. LibreOffice 화면은 PowerPoint와 폭이 조금 달라 줄 넘침 판단에 쓰지 않는다."""
import os
import sys
from functools import lru_cache
from PIL import ImageFont

MAC_OFFICE = '/Applications/Microsoft PowerPoint.app/Contents/Resources/DFonts'      # Mac의 PowerPoint가 들고 있는 맑은 고딕
FACES = {'Pretendard': ('pretendard-regular', 'pretendard-bold'), '맑은 고딕': ('malgun', 'malgunbd')}      # 글꼴 이름: (보통, 굵게) 파일
WIDE = [[int(n) for n in q.split()] for q in (      # 맑은 고딕의 글자 폭(글자 크기의 %), 빈칸부터 ~까지. 보통, 굵게. 글꼴 파일이 없는 컴퓨터에서 쓴다
    '35 29 40 61 55 84 82 23 30 30 42 70 22 41 22 40 55 55 55 55 55 55 55 55 55 55 22 22 70 70 70 46 98 66 58 63 72 52 50 70 72 27 36 59 48 92 77 77 57 77 61 54 53 70 63 95 60 56 58 30 76 30 70 43 27 52 60 47 60 54 32 60 58 25 25 51 25 88 58 60 60 60 35 43 34 58 49 74 46 49 46 30 24 30 70',
    '35 32 48 61 58 88 86 28 36 36 46 72 26 41 26 44 58 58 58 58 58 58 58 58 58 58 26 26 72 72 72 45 98 70 64 64 75 54 52 72 77 31 43 64 51 96 80 78 61 78 65 57 58 73 67 101 65 61 61 36 76 36 72 43 31 54 63 49 63 55 37 63 61 27 28 56 27 92 61 62 63 63 39 46 38 61 54 80 54 54 48 36 31 36 72')]


@lru_cache(None)
def installed():
    """{확장자를 뺀 소문자 파일 이름: 경로}"""
    home = os.path.expanduser('~')
    if sys.platform == 'darwin': dirs = [f'{home}/Library/Fonts', '/Library/Fonts', '/System/Library/Fonts', MAC_OFFICE]
    elif sys.platform == 'win32': dirs = [os.path.join(os.environ.get('LOCALAPPDATA', home), 'Microsoft', 'Windows', 'Fonts'), os.path.join(os.environ.get('WINDIR', r'C:\Windows'), 'Fonts')]
    else: dirs = [f'{home}/.local/share/fonts', f'{home}/.fonts', '/usr/local/share/fonts', '/usr/share/fonts']
    out = {}
    for d in dirs:
        for r, _, fs in os.walk(d):
            for f in fs:
                stem, ext = os.path.splitext(f)
                if ext.lower() in ('.ttf', '.otf', '.ttc'): out.setdefault(stem.lower(), os.path.join(r, f))
    return out


def deck_font():
    """Pretendard가 깔려 있으면 그것, 없으면 맑은 고딕(Windows와 Mac용 PowerPoint에 모두 들어 있다)."""
    return 'Pretendard' if all(f in installed() for f in FACES['Pretendard']) else '맑은 고딕'


def exact(font):
    """이 글꼴의 파일이 있어 폭을 정확히 잴 수 있나."""
    return font in FACES and all(f in installed() for f in FACES[font])


@lru_cache(None)
def _face(font, bold):
    if exact(font): return ImageFont.truetype(installed()[FACES[font][bold]], 200)
    return None


@lru_cache(None)
def _em(font, bold, c):
    f = _face(font, bold)
    if f: return f.getlength(c) / 200
    return WIDE[bold][ord(c) - 32] / 100 if 32 <= ord(c) < 127 else 1 if ord(c) >= 0x3000 else .7      # 한글은 글자 크기와 같은 폭, 기호는 그 0.7배쯤


def width_pt(text, size, bold=False, font='맑은 고딕'):
    """글 한 줄의 폭(pt)."""
    return sum(_em(font, bool(bold), c) for c in text) * size
