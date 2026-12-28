"""논문 PDF에서 Figure와 표를 자른다(poppler의 pdftoppm). 원본은 읽기만 한다. 좌표는 PDF pt이고 왼쪽 위가 (0, 0)이다."""
import os
import subprocess
import tempfile
from PIL import Image, ImageDraw, PngImagePlugin


def _page(pdf, page, dpi, box=None):
    k = dpi / 72; a = [str(v) for f, v in zip(('-x', '-y', '-W', '-H'), (round(box[0] * k), round(box[1] * k), round((box[2] - box[0]) * k), round((box[3] - box[1]) * k))) for v in (f, v)] if box else []
    with tempfile.TemporaryDirectory() as t: subprocess.run(['pdftoppm', '-r', str(dpi), '-f', str(page), '-l', str(page), *a, '-png', '-singlefile', pdf, f'{t}/p'], check=True); return Image.open(f'{t}/p.png').convert('RGB')


def grid(pdf, page, out):
    """쪽 위에 50pt마다 눈금을 그린다. 자를 좌표를 읽을 때 쓴다."""
    im = _page(pdf, page, 130); d = ImageDraw.Draw(im); k = 130 / 72
    for v in range(0, int(max(im.size) / k), 50): d.line((v * k, 0, v * k, im.height), 'red'); d.line((0, v * k, im.width, v * k), 'red'); d.text((v * k + 2, 1), str(v), 'red'); d.text((2, v * k + 1), str(v), 'red')
    im.save(out); print(f'{out}  ({round(im.width / k)} x {round(im.height / k)} pt)')


def crop(pdf, folder, specs):
    """specs = ['fig2=3:127,68,486,269', 'photo=9:60,80,200,180@300']. 이름=쪽:x0,y0,x1,y1[@dpi, 기본 400]. 자른 좌표를 PNG에 적어 두어, 그 위에 상자를 얹을 때 같은 좌표를 쓴다."""
    os.makedirs(folder, exist_ok=True)
    for a in specs:
        name, r = a.split('='); page, r = r.split(':'); box, _, dpi = r.partition('@'); f = os.path.join(folder, name + '.png'); im = _page(pdf, int(page), int(dpi or 400), [float(v) for v in box.split(',')]); q = PngImagePlugin.PngInfo(); q.add_text('paper2ppt', box); im.save(f, pnginfo=q); print(f, im.size)
