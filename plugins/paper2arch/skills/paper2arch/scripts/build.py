#!/usr/bin/env python3
"""paper2arch: <slug>.fig.js 하나를 공용 라이브러리와 합쳐 단독 HTML로 만들고, 원하면 headless Chrome으로 점검한다.

사용:
  python3 build.py <폴더>/figures/arch-sheet.fig.js                    # → arch-sheet.html
  python3 build.py <fig.js> --check [--shot out.png]                  # + 점검·스크린샷
  python3 build.py --zoom <x,y,너비,높이> <스크린샷.png>               # 스크린샷의 한 부분만 <이름>.zoom.png로
점검 결과는 그림 아래 점검 줄과 같다: 제목 형식, KaTeX 오류, 배지 없는 식, 카드 없는 배지, 그림 밖으로 나간 것, 카드보다 긴 식,
내장되지 않은 이미지, 영어 시트에 남은 한글, 저장소나 출처(파일:줄)가 빠진 코드 값.
마지막 줄: result OK(0) | FIX NEEDED(1, 시트를 고친다) | UNCHECKED(2, 브라우저나 인터넷이 없어 점검하지 못함).
브라우저는 Chrome, Edge, Chromium 순서로 찾는다. 다른 것을 쓰려면 환경변수 PAPER2ME_BROWSER에 실행 파일 경로를 넣는다(옵션이 더 필요하면 그 옵션을 넣은 셸 스크립트의 경로).
"""
from __future__ import annotations

import argparse
import base64
import html
import mimetypes
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent


def find_browser() -> str | None:   # paper2ko의 translate.py에도 같은 함수가 있다 (플러그인을 따로 설치하므로)
    if os.environ.get("PAPER2ME_BROWSER"):   # 정해 줬으면 그것만 쓴다
        return shutil.which(os.environ["PAPER2ME_BROWSER"])
    if sys.platform == "darwin":
        places = [f"/Applications/{a}.app/Contents/MacOS/{a}" for a in ("Google Chrome", "Microsoft Edge")]
    elif sys.platform == "win32":
        roots = [os.environ[k] for k in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA") if os.environ.get(k)]
        places = [rf"{r}\{e}" for e in (r"Google\Chrome\Application\chrome.exe", r"Microsoft\Edge\Application\msedge.exe") for r in roots]
    else:
        places = [shutil.which(n) for n in ("google-chrome", "google-chrome-stable", "microsoft-edge", "chromium", "chromium-browser")]
    return next((p for p in places if p and os.path.isfile(p)), None)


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
    out.write_bytes(page.encode("utf-8"))   # write_text는 Windows에서 줄바꿈을 바꾼다
    print(f"built  {out}")
    for name in missing:
        print(f"image  not found: {name}  (path is relative to {fig.parent})")


def crop(src: Path, dst: Path, x: int, y: int, cw: int, ch: int) -> tuple[int, int]:
    """PNG에서 네모 하나를 잘라 저장한다. 8비트 RGB(A)만 다룬다(브라우저 스크린샷이 그렇다). 반환: 실제로 자른 크기"""
    b, pos, idat = src.read_bytes(), 8, b""
    while pos < len(b):
        n, kind = struct.unpack(">I4s", b[pos:pos + 8])
        if kind == b"IHDR":
            w, h, bits, color = struct.unpack(">IIBB", b[pos + 8:pos + 18])
        elif kind == b"IDAT":
            idat += b[pos + 8:pos + 8 + n]
        pos += 12 + n
    if bits != 8 or color not in (2, 6):
        sys.exit(f"{src}: only 8-bit RGB(A) PNG screenshots can be cropped")
    bpp = 3 if color == 2 else 4
    x, y = min(max(x, 0), w - 1), min(max(y, 0), h - 1)
    cw, ch, stride = min(cw, w - x), min(ch, h - y), w * bpp + 1
    raw = zlib.decompress(idat)
    if x == 0 and y == 0 and cw == w:   # 아래만 버린다. 각 줄은 윗줄만 보고 풀리므로 그대로 써도 된다
        rows = raw[:ch * stride]
    else:
        prev, rows = bytearray(w * bpp), bytearray()
        for r in range(y + ch):
            f, row = raw[r * stride], bytearray(raw[r * stride + 1:(r + 1) * stride])
            for i in range(len(row)) if f else ():   # PNG 필터 풀기: 1 왼쪽, 2 위, 3 평균, 4 Paeth
                a, u, c = (row[i - bpp], prev[i], prev[i - bpp]) if i >= bpp else (0, prev[i], 0)
                p = a + u - c
                paeth = min((abs(p - a), 0, a), (abs(p - u), 1, u), (abs(p - c), 2, c))[2] if f == 4 else 0
                row[i] = (row[i] + (0, a, u, (a + u) // 2, paeth)[f]) & 255
            if r >= y:
                rows += b"\0" + row[x * bpp:(x + cw) * bpp]
            prev = row

    def chunk(kind: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    dst.write_bytes(b[:8] + chunk(b"IHDR", struct.pack(">IIBBBBB", cw, ch, 8, color, 0, 0, 0))
                    + chunk(b"IDAT", zlib.compress(bytes(rows))) + chunk(b"IEND", b""))
    return cw, ch


def chrome(browser: str, url: str, w: int, h: int, shot: Path) -> subprocess.CompletedProcess:
    """DOM과 스크린샷을 한 번에 얻는다. macOS에서는 띄울 때마다 Dock 아이콘이 깜빡이므로 여러 번 띄우지 않는다."""
    return subprocess.run([browser, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--enable-logging=stderr",
                           "--virtual-time-budget=9000", f"--window-size={w},{h}", "--dump-dom", f"--screenshot={shot}", url],
                          capture_output=True, encoding="utf-8", errors="replace", timeout=50)


def check(browser: str, fig: Path, out: Path, shot: Path | None) -> str:
    """점검 줄을 읽고 스크린샷을 찍는다. 반환: OK | FIX NEEDED | UNCHECKED"""
    url = out.resolve().as_uri()
    shot = Path(os.path.abspath(shot or Path(tempfile.gettempdir()) / "paper2arch" / (out.stem + ".png")))   # Windows Chrome은 상대 경로를 제 폴더에서 찾는다
    shot.parent.mkdir(parents=True, exist_ok=True)
    shot.unlink(missing_ok=True)   # 전에 찍은 그림을 새 그림으로 착각하지 않게
    raw = Path(os.path.abspath(out.with_name(out.stem + ".raw.png")))   # snap Chromium은 /tmp에 쓰지 못하므로 HTML 옆에 찍고 옮긴다
    try:
        return read_check(browser, fig, url, raw, shot)
    finally:
        raw.unlink(missing_ok=True)


def read_check(browser: str, fig: Path, url: str, raw: Path, shot: Path) -> str:
    m = re.search(r"\bW:\s*(\d+)", fig.read_text(encoding="utf-8"))
    win_w, win_h = (int(m.group(1)) if m else 1100) + 60, 6000   # 넉넉히 찍고 아래 빈 곳을 자른다
    for _ in range(3):   # 보통 한 번. 폭을 잘못 짐작했거나 아주 긴 시트면 맞는 크기로 다시 찍는다
        raw.unlink(missing_ok=True)
        r = chrome(browser, url, win_w, win_h, raw)
        if not r.stdout.strip():
            print(f"check  FAIL: the browser printed nothing (exit {r.returncode})  {browser}")
            print(*("       " + line[:300] for line in r.stderr.strip().splitlines()[-3:]), sep="\n")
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
    if raw.is_file():
        w, h = crop(raw, shot, 0, 0, w, h)
    else:
        print(f"shot   FAIL: the browser did not write {raw}")
        print(*("       " + line[:300] for line in r.stderr.strip().splitlines()[-3:]), sep="\n")
        return "UNCHECKED"
    print(f"shot   {shot}  ({w}×{h})  <- open it and look for overlaps and clipping")
    return "OK" if ok else "FIX NEEDED"


def main() -> None:
    for f in (sys.stdout, sys.stderr):   # Windows의 기본 출력은 한글이나 ×를 만나면 멈춘다
        f.reconfigure(encoding="utf-8", errors="replace", newline="\n")
    ap = argparse.ArgumentParser()
    ap.add_argument("fig", type=Path, help="<slug>.fig.js (with --zoom: a screenshot PNG)")
    ap.add_argument("-o", "--out", type=Path, help="output HTML (default: <slug>.html next to fig.js)")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--shot", type=Path)
    ap.add_argument("--zoom", metavar="X,Y,W,H", help="crop a part of a screenshot")
    a = ap.parse_args()
    if a.zoom:
        part = a.fig.with_suffix(".zoom.png")
        w, h = crop(a.fig, part, *map(int, a.zoom.split(",")))
        print(f"zoom   {part}  ({w}×{h})")
        return
    out = a.out or a.fig.with_name(a.fig.name.removesuffix(".fig.js") + ".html")
    build(a.fig, out)
    if not a.check:
        return
    browser = find_browser()
    if not browser:
        env = os.environ.get("PAPER2ME_BROWSER")
        print((f"check  cannot run PAPER2ME_BROWSER={env}" if env else "check  no Chrome, Edge or Chromium found") + ": open the HTML in a browser and read the check line at the bottom")
        result = "UNCHECKED"
    else:
        try:
            result = check(browser, a.fig, out, a.shot)
        except subprocess.TimeoutExpired:
            print("check  FAIL: the browser timed out (an endless loop in fig.js, or a stalled network)")
            result = "UNCHECKED"
    print("result", result)
    sys.exit({"OK": 0, "FIX NEEDED": 1, "UNCHECKED": 2}[result])


if __name__ == "__main__":
    main()
