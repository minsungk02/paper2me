#!/usr/bin/env python3
# /// script
# requires-python = ">=3.9"
# dependencies = ["python-pptx==1.0.2", "lxml>=5", "pillow>=10"]
# ///
"""paper2ppt의 명령. 필요한 Python 패키지는 uv가 알아서 받는다.

  uv run ppt.py setup                                       없는 프로그램과 쓸 글꼴
  uv run ppt.py grid  <논문.pdf> <쪽> <결과.png>             자를 좌표를 읽을 눈금
  uv run ppt.py crop  <논문.pdf> <폴더> fig2=3:127,68,486,269 ...   이름=쪽:x0,y0,x1,y1[@dpi]
  uv run ppt.py build <논문 폴더>/slides/deck.py [--shot <폴더>] [--pages 4,9-13]   덱 만들기 + 점검 + 화면
  uv run ppt.py check <덱.pptx> [--pages ...]
  uv run ppt.py shot  <덱.pptx> <폴더> [--pages ...] [--steps] [--dpi 110]          --steps면 클릭 단계마다
  uv run ppt.py diff  <넘긴 판.pptx> <저장본.pptx>             직접 고친 곳 찾기

마지막 줄: result OK(0) | FIX NEEDED(1, 고친다) | UNCHECKED(2, LibreOffice가 없어 화면을 보지 못함)
"""
import argparse
import os
import runpy
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True      # 스킬 폴더에 __pycache__를 남기지 않는다
from paper2ppt import fonts, pdf, render, texmath      # noqa: E402
from paper2ppt.check import check      # noqa: E402
from paper2ppt.diff import diff      # noqa: E402


def setup():
    font = fonts.deck_font(); need = {'poppler': shutil.which('pdftoppm'), 'LibreOffice': render.find_office()}
    for k, v in need.items(): print(f'{"ok   " if v else "없음 "} {k}  {v or ""}')
    b = texmath.find_browser(); print(f'{"ok   " if b else "없음 "} 브라우저(수식 그림용, 없어도 됨)  {b or ""}'); print(f'글꼴  {font}' + ('' if fonts.exact(font) else '  (이 컴퓨터에 파일이 없어 글의 폭은 어림으로 잰다)')); return 0 if all(need.values()) else 1


def run_deck(script):
    """deck.py를 그 폴더에서 돌리고, 저장된 pptx의 경로를 돌려준다."""
    from paper2ppt.deck import Deck
    made, save = [], Deck.save; Deck.save = lambda self, path=None: made.append(save(self, path)) or made[-1]; script = os.path.abspath(script); os.chdir(os.path.dirname(script)); runpy.run_path(script, run_name='__main__')
    if not made: raise SystemExit('deck.py가 덱을 저장하지 않았다. 마지막 줄에 D.save()를 넣는다.')
    return made[-1]


def main():
    for s in (sys.stdout, sys.stderr): s.reconfigure(encoding='utf-8')
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); c = p.add_subparsers(dest='cmd', required=True); c.add_parser('setup')
    for name, args in (('grid', ('pdf', 'page', 'out')), ('crop', ('pdf', 'folder')), ('build', ('script',)), ('check', ('deck',)), ('shot', ('deck', 'folder')), ('diff', ('old', 'new'))):
        q = c.add_parser(name); [q.add_argument(a) for a in args]
        if name == 'crop': q.add_argument('spec', nargs='+')
        if name in ('build', 'check', 'shot'): q.add_argument('--pages')
        if name == 'build': q.add_argument('--shot')
        if name in ('build', 'shot'): q.add_argument('--dpi', type=int, default=110)
        if name == 'shot': q.add_argument('--steps', action='store_true')
    a = p.parse_args(); pages = render.pages_of(a.pages) if getattr(a, 'pages', None) else None
    if a.cmd == 'setup': return setup()
    if a.cmd == 'grid': return pdf.grid(a.pdf, int(a.page), a.out)
    if a.cmd == 'crop': return pdf.crop(a.pdf, a.folder, a.spec)
    if a.cmd == 'diff': return diff(a.old, a.new)
    if a.cmd == 'shot': return render.shot(a.deck, a.folder, pages, a.dpi, a.steps)
    folder = os.path.abspath(a.shot) if getattr(a, 'shot', None) else None; deck = run_deck(a.script) if a.cmd == 'build' else a.deck; r = check(deck, pages)
    if folder:
        if render.find_office(): render.shot(deck, folder, pages, a.dpi)
        else: print('!! LibreOffice가 없어 화면을 만들지 못했다'); r = 'UNCHECKED' if r == 'OK' else r
    print(f'result {r}'); return {'OK': 0, 'FIX NEEDED': 1}.get(r, 2)


if __name__ == '__main__': sys.exit(main())
