#!/usr/bin/env python3
"""paper2arch: <slug>.fig.js 하나를 공용 라이브러리와 합쳐 단독 HTML로 만들고, 원하면 headless Chrome으로 점검한다.

사용:
  python3 build.py <폴더>/figures/arch-sheet.fig.js                    # → arch-sheet.html
  python3 build.py <fig.js> --check [--shot /path/out.png]            # + 점검·스크린샷
점검 결과는 그림 아래 점검 줄과 같다: 제목 형식, KaTeX 오류, 배지 없는 식, 카드 없는 배지, 그림 밖으로 나간 것, 내장되지 않은 이미지, 영어 시트에 남은 한글.
마지막 줄: result OK(0) | FIX NEEDED(1, 시트를 고친다) | UNCHECKED(2, Chrome이나 인터넷이 없어 점검하지 못함).
"""
from __future__ import annotations

import argparse
import base64
import html
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def inline_images(js: str, base: Path) -> tuple[str, list[str]]:
    """fig.js 안의 상대 경로 이미지('fig1/a.png')를 data URI로 바꾼다. HTML을 다른 폴더로 복사해도 그림이 깨지지 않는다. 없는 파일은 목록으로 돌려준다."""
    missing: list[str] = []

    def rep(m: re.Match) -> str:
        p = base / m.group(2)
        if not p.is_file():
            missing.append(m.group(2))
            return m.group(0)
        mime = mimetypes.guess_type(p.name)[0] or "image/png"
        return f"{m.group(1)}data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}{m.group(1)}"
    return re.sub(r"""(['"])((?!data:|https?:)[^'"\n]+\.(?:png|jpe?g|webp|gif|svg))\1""", rep, js, flags=re.I), missing


def build(fig: Path, out: Path) -> None:
    js, missing = inline_images(fig.read_text(encoding="utf-8"), fig.parent)
    tpl = (SKILL / "assets/template.html").read_text(encoding="utf-8")
    page = (tpl.replace("/*__CSS__*/", (SKILL / "assets/paperfig.css").read_text(encoding="utf-8"))
               .replace("/*__LIB__*/", (SKILL / "assets/paperfig.js").read_text(encoding="utf-8"))
               .replace("/*__FIG__*/", js))
    out.write_text(page, encoding="utf-8")
    print(f"built  {out}")
    for name in missing:
        print(f"image  not found: {name}  (path is relative to {fig.parent})")


def chrome(url: str, w: int, h: int, shot: Path) -> subprocess.CompletedProcess:
    """DOM과 스크린샷을 한 번에 얻는다. Chrome을 띄울 때마다 Dock 아이콘이 깜빡이므로 여러 번 띄우지 않는다."""
    return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--enable-logging=stderr",
                           "--virtual-time-budget=9000", f"--window-size={w},{h}", "--dump-dom", f"--screenshot={shot}", url],
                          capture_output=True, text=True, timeout=50)


def check(fig: Path, out: Path, shot: Path | None) -> str:
    """점검 줄을 읽고 스크린샷을 찍는다. 반환: OK | FIX NEEDED | UNCHECKED"""
    url = out.resolve().as_uri()
    shot = shot or Path(tempfile.gettempdir()) / "paper2arch" / (out.stem + ".png")
    shot.parent.mkdir(parents=True, exist_ok=True)
    m = re.search(r"\bW:\s*(\d+)", fig.read_text(encoding="utf-8"))
    win_w, win_h = (int(m.group(1)) if m else 1100) + 60, 6000   # 넉넉히 찍고 아래 빈 곳을 자른다
    for _ in range(3):   # 보통 한 번. 폭을 잘못 짐작했거나 아주 긴 시트면 맞는 크기로 다시 찍는다
        shot.unlink(missing_ok=True)   # 전에 찍은 그림을 새 그림으로 착각하지 않게
        r = chrome(url, win_w, win_h, shot)
        if not r.stdout.strip():
            print(f"check  FAIL: Chrome printed nothing (exit {r.returncode})")
            return "UNCHECKED"
        m = re.search(r'<div class="status[^"]*" id="pf-status"([^>]*data-ok=[^>]*)>(.*?)</div>', r.stdout, re.S)
        if not m:   # 라이브러리 소스에도 pf-status 글자가 있어 data-ok까지 본다
            print("check  FAIL: the drawing code stopped with an error")
            for e in re.findall(r'CONSOLE[^"]*"(Uncaught.*?)", source', r.stderr, re.S)[:3]:
                print("      ", e)
            return "FIX NEEDED"
        attrs = dict(re.findall(r'data-([\w-]+)="([^"]*)"', m.group(1)))
        w, h = int(float(attrs["page-w"])) + 60, int(attrs["page-h"]) + 20
        if w == win_w and h <= win_h:
            break
        win_w, win_h = w, max(h, win_h)
    if attrs["katex"] != "true":
        print("check  FAIL: KaTeX did not load from the CDN (no internet?). The equations are not the problem.")
        return "UNCHECKED"
    print("check ", html.unescape(m.group(2)).strip())
    ok = attrs["ok"] == "true"
    if fig.name.endswith(".en.fig.js") and attrs["lang"] != "en":
        print("lang   FAIL: the file name ends with .en.fig.js but render() has no lang: 'en'")
        ok = False
    if shot.is_file():
        subprocess.run(["sips", "-c", str(h), str(w), "--cropOffset", "1", "0", str(shot)], capture_output=True)
    if not shot.is_file():
        print(f"shot   FAIL: Chrome did not write {shot} (use a .png path in a writable folder)")
        return "UNCHECKED"
    print(f"shot   {shot}  ({w}×{h})  <- open it and look for overlaps and clipping")
    return "OK" if ok else "FIX NEEDED"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("fig", type=Path, help="<slug>.fig.js")
    ap.add_argument("-o", "--out", type=Path, help="output HTML (default: <slug>.html next to fig.js)")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--shot", type=Path)
    a = ap.parse_args()
    out = a.out or a.fig.with_name(a.fig.name.removesuffix(".fig.js") + ".html")
    build(a.fig, out)
    if not a.check:
        return
    if not os.path.exists(CHROME):
        print("check  Google Chrome not found: open the HTML in a browser and read the check line at the bottom")
        result = "UNCHECKED"
    else:
        try:
            result = check(a.fig, out, a.shot)
        except subprocess.TimeoutExpired:
            print("check  FAIL: Chrome timed out (an endless loop in fig.js, or a stalled network)")
            result = "UNCHECKED"
    print("result", result)
    sys.exit({"OK": 0, "FIX NEEDED": 1, "UNCHECKED": 2}[result])


if __name__ == "__main__":
    main()
