"""움직이는 장면(차가 가는 길, 벡터가 가까워지는 모습)을 GIF로 만든다. 그림은 Draw로 그대로 그린다."""
import os
import tempfile
from PIL import Image
from pptx.util import Inches
from . import fonts, template
from .draw import Draw
from .render import to_png


def make_gif(out, px, draw, n=36, fps=12, hold=1.2):
    """px = (가로, 세로), 100px = 1인치. draw(d, u)는 한 프레임을 그린다(u는 0~1). hold = 마지막 장면에서 멈추는 초.
    PowerPoint는 나타나는 순간부터 재생한다. 정지 화면으로 보일 수도 있으니 첫 프레임도 뜻이 통하게 그린다. 이미 있으면 다시 만들지 않는다."""
    if os.path.exists(out): return out
    font = fonts.deck_font(); prs = template.new(font); prs.slide_width, prs.slide_height = Inches(px[0] / 100), Inches(px[1] / 100); lay = next(l for l in prs.slide_layouts if l.name == 'body')
    for e in list(lay.shapes): e._element.getparent().remove(e._element)
    for i in range(n): draw(Draw(prs.slides.add_slide(lay), 0, 0, px[0] / 100, px[1] / 100, font), i / (n - 1))
    with tempfile.TemporaryDirectory() as t:
        prs.save(f'{t}/f.pptx'); fr = [Image.open(f).convert('RGB') for f in to_png(f'{t}/f.pptx', f'{t}/f', 150)]; w, h = fr[0].size; pal = Image.new('RGB', (w, h * 3))
        for j, i in enumerate((0, n // 2, n - 1)): pal.paste(fr[i], (0, j * h))
        pal = pal.quantize(255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); g = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in fr]; at = next(((x, y) for y in range(0, h, 4) for x in range(0, w, 4) if fr[0].getpixel((x, y)) == (255, 255, 255)), None)
        for f in g if at else ():      # 색을 줄이면 흰 바탕이 회색으로 바뀌므로 되돌린다
            v = f.getpalette(); k = 3 * g[0].getpixel(at); v[k:k + 3] = [255] * 3; f.putpalette(v)
        g[0].save(out, save_all=True, append_images=g[1:], duration=[1000 // fps] * (n - 1) + [round(hold * 1000)], loop=0, optimize=False)
    print(f'{out}  {n}프레임 {os.path.getsize(out) // 1024}KB'); return out
