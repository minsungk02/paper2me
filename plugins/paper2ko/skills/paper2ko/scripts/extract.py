#!/usr/bin/env python3
"""논문 PDF → 본문 마크다운·수식 LaTeX·그림·표 추출 (MinerU). PDF가 있는 폴더의 extracted/에 한 번 만들고 다시 쓴다.

  python3 extract.py --check                                  MinerU 설치 상태와 설치 방법
  python3 extract.py <논문 폴더 또는 PDF> [--tier 이름] [--force]   추출 (--tier basic|standard|advanced. 기본은 macOS standard, 그 밖 basic)

결과 (<논문 폴더>/extracted/):
  paper.md      본문 마크다운. 수식은 $$...$$ LaTeX, 표는 HTML, 그림은 ![](images/...)
  images/       그림·표 이미지
  index.json    수식·그림·표 목록 (번호, paper.md 줄 번호, 쪽, 이미지, 캡션)
  meta.json     엔진·PDF 이름·시각

원본 PDF는 임시 폴더에 복사해서 처리한다. MinerU 설정(~/.mineru/config.yaml)에 원격 서버를 적어 두지 않았다면 이 컴퓨터에서 돈다.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unicodedata
from pathlib import Path

INSTALL = """MinerU(mineru-kit)가 설치되어 있지 않다. 설치는 한 번만 하면 된다 (사용자 동의 후 진행):
  uv가 없을 때만   macOS: brew install uv | Windows: winget install --id=astral-sh.uv -e --source winget --accept-source-agreements --accept-package-agreements | Linux: https://docs.astral.sh/uv/ 의 설치 명령
  uv tool install --python 3.12 "mineru==4.1.3"      # 시험한 버전
첫 추출 때 모델을 내려받는다(macOS 약 2GB, Windows·Linux 약 1GB). Intel Mac, macOS 13 이하, Windows ARM에서는 설치되지 않는다."""


# ---------- 경로 ----------
def show(path):
    path = Path(path)
    return path.relative_to(Path.cwd()) if path.is_relative_to(Path.cwd()) else path


def find_mineru():
    """PATH → uv tool → conda 계열 환경 순서로 찾는다."""
    home = Path.home()
    places = [home / ".local/bin/mineru-kit", home / ".local/bin/mineru-kit.exe"]
    for d in ("micromamba", "miniforge3", "miniconda3", "anaconda3", ".conda"):
        places += sorted([*(home / d / "envs").glob("*/bin/mineru-kit"), *(home / d / "envs").glob("*/Scripts/mineru-kit.exe")])
    return shutil.which("mineru-kit") or next((str(p) for p in places if p.exists()), None)


def pdfs_in(folder):
    """폴더의 논문 PDF. translate.py가 만든 번역본(translation_*.pdf)은 뺀다."""
    return sorted(p for p in folder.iterdir() if p.suffix.lower() == ".pdf" and not p.name.startswith((".", "translation_")))


def paper_folder(arg):
    """인자(논문 폴더 또는 PDF 경로) → (논문 폴더, 지정한 PDF 또는 None). 이미 추출한 폴더면 같은 논문인지 본다."""
    p = Path(os.path.abspath(os.path.expanduser(arg)))   # resolve()는 심볼릭 링크를 풀어 링크 원본 폴더에 결과를 만든다
    if p.is_file() and p.suffix.lower() == ".pdf":
        folder, pdf = p.parent, p
    elif p.is_dir():
        folder, pdf = p, None
    else:
        sys.exit(f"논문 폴더나 PDF가 아님: {arg}")
    return folder, pdf


def check_same_paper(folder, pdf):
    """폴더 하나에 논문 여러 편을 두면 다른 논문의 추출본을 쓰게 된다. 그 전에 멈춘다."""
    meta = folder / "extracted" / "meta.json"
    if not meta.exists():
        return
    made_from = Path(json.loads(meta.read_text(encoding="utf-8")).get("pdf", "")).name
    names = [pdf.name] if pdf else [p.name for p in pdfs_in(folder)]
    nfc = lambda s: unicodedata.normalize("NFC", s)   # 한글 파일 이름은 같은 글자가 두 가지 코드로 저장된다
    if made_from and names and nfc(made_from) not in map(nfc, names):
        sys.exit(f"{show(folder / 'extracted')}는 '{made_from}'에서 만든 것이다. 논문마다 폴더를 따로 두고 PDF를 하나씩 넣는다."
                 " (PDF 이름만 바꾼 것이면 extract.py --force로 다시 추출한다)")


def the_pdf(folder, pdf):
    if pdf:
        return pdf
    found = pdfs_in(folder)
    if not found:
        skipped = ", ".join(p.name for p in sorted(folder.glob("translation_*.pdf")))
        sys.exit(f"{show(folder)}에 PDF가 없음. 논문 PDF를 이 폴더에 넣는다."
                 + (f" ({skipped}: 번역본으로 보고 세지 않음. 원문이면 PDF 경로로 다시 지정한다)" if skipped else ""))
    if len(found) > 1:
        sys.exit("PDF가 여러 개라 고를 수 없음. PDF 경로로 다시 지정한다: " + ", ".join(p.name for p in found))
    return found[0]


# ---------- 추출 ----------
def run_mineru(kit, pdf, out, tier):
    """mineru-kit의 zip 안에는 마크다운 하나, images/, structured_content.json이 들어 있다."""
    print("[extract] MinerU 실행 중… (첫 실행은 모델을 내려받아 오래 걸린다)", flush=True)
    r = subprocess.run([kit, "parse", str(pdf), "-o", str(out), "--format", "zip", "--tier", tier],
                       env={**os.environ, "MINERU_TELEMETRY_DISABLED": "1"})
    zips = list(out.glob("*.zip"))
    if r.returncode != 0 or not zips:
        sys.exit(f"MinerU 추출 실패 (exit {r.returncode}). 위의 오류를 본다. 메모리가 부족하면 --tier basic으로 다시 해 본다.")
    shutil.unpack_archive(str(zips[0]), str(out / "paper"))
    mds = sorted((out / "paper").rglob("*.md"), key=lambda p: p.stat().st_size)
    if not mds:
        sys.exit("MinerU 결과에 마크다운이 없음.")
    return mds[-1]


def cmd_extract(folder, pdf, tier, force):
    ext = folder / "extracted"
    if (ext / "paper.md").exists() and not force:
        check_same_paper(folder, pdf)
        print(f"[extract] 이미 있음: {show(ext)} (다시 만들려면 --force)")
        return
    pdf = the_pdf(folder, pdf)
    kit = find_mineru()
    if not kit:
        sys.exit(INSTALL)
    t0 = time.time()
    with tempfile.TemporaryDirectory(prefix="paper2ko-") as tmp:
        src, out = Path(tmp) / "paper.pdf", Path(tmp) / "out"
        shutil.copy2(pdf, src)
        out.mkdir()
        md = run_mineru(kit, src, out, tier)
        if ext.exists():
            shutil.rmtree(ext)
        ext.mkdir()
        shutil.copy2(md, ext / "paper.md")
        if (md.parent / "images").is_dir():
            shutil.copytree(md.parent / "images", ext / "images")
        if (md.parent / "structured_content.json").exists():   # 쪽 번호를 아는 데 쓴다
            shutil.copy2(md.parent / "structured_content.json", ext)
    seconds = round(time.time() - t0)
    (ext / "meta.json").write_text(json.dumps({
        "engine": "mineru", "tier": tier, "pdf": pdf.name,
        "created": time.strftime("%Y-%m-%d %H:%M"), "seconds": seconds}, ensure_ascii=False, indent=1), encoding="utf-8")
    index = build_index(ext)
    print(f"[extract] 완료: {show(ext)} ({seconds}초) · 수식 {len(index['equations'])}개, 그림 {len(index['figures'])}개, 표 {len(index['tables'])}개")


# ---------- 목록 (index.json) ----------
EQ = re.compile(r"\$\$(.+?)\$\$", re.S)
IMG = re.compile(r"!\[[^\]]*\]\(<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\)|<img[^>]+src=\"([^\"]+)\"", re.I)
CAP_NO = r"(?:[A-Z]\.?)?\d+(?:\.\d+)*[a-z]?|[IVX]+"   # 3, 3a, 4.2, S1, A.1, II
CAP = re.compile(rf"^\W{{0,4}}(Figure|Fig\.?|Table|Tab\.?)\s*({CAP_NO})\b(?!\s+(?-i:[a-z]))", re.I)   # 소문자가 이어지면(Table 1 shows …) 본문 문장이다
TAB_CAP = re.compile(rf"^\W{{0,4}}Tab(?:le|\.)?\s*({CAP_NO})\W{{0,3}}[.:|]", re.I)
TAG = re.compile(r"\\tag\*?\s*\{\s*\(?([^})]+?)\)?\s*\}")


def squeeze(s):
    return re.sub(r"\s+", "", s or "").strip("$")


def page_maps(ext):
    """structured_content.json → {이미지 이름: 쪽}, {수식: 쪽}, {표 번호: 쪽}"""
    f, imgs, eqs, tabs = ext / "structured_content.json", {}, {}, {}
    if f.exists():
        for p in json.loads(f.read_text(encoding="utf-8")).get("pages", []):
            for b in p.get("blocks", []):
                if b.get("image_source"):
                    imgs[Path(b["image_source"]).name] = p.get("page_idx", 0) + 1
                if b.get("type") == "equation" and b.get("content"):
                    eqs[squeeze(b["content"])] = p.get("page_idx", 0) + 1
                for c in [b, *(b.get("captions") or [])]:
                    if m := TAB_CAP.match(str(c.get("content") or "")):
                        tabs.setdefault(m.group(1), p.get("page_idx", 0) + 1)
    return imgs, eqs, tabs


def build_index(ext):
    md = (ext / "paper.md").read_text(encoding="utf-8")
    lines = md.splitlines()
    img_pages, eq_pages, tab_pages = page_maps(ext)
    equations = []
    for m in EQ.finditer(md):
        tag = TAG.search(m.group(1))
        equations.append({"label": tag.group(1) if tag else None, "line": md.count("\n", 0, m.start()) + 1,
                          "page": eq_pages.get(squeeze(m.group(1)))})

    def caption_near(idx):   # 아래 5줄, 위 3줄 순서로 가장 가까운 캡션
        for j in list(range(idx + 1, min(len(lines), idx + 6))) + list(range(idx - 1, max(-1, idx - 4), -1)):
            m = CAP.match(lines[j].strip())
            if m:
                return m, lines[j].strip()
        return None, ""

    figures, tables = [], []
    for idx, line in enumerate(lines):
        for m in IMG.finditer(line):
            path = m.group(1) or m.group(2)
            cap, text = caption_near(idx)
            entry = {"label": cap.group(2) if cap else None, "line": idx + 1, "page": img_pages.get(Path(path).name),
                     "image": path, "caption": text[:200]}
            (tables if cap and cap.group(1).lower().startswith("tab") else figures).append(entry)
    # 이미지 없이 글로 추출된 표. 본문 문장(Table 1 summarizes …)보다 캡션(Table 1: …)을 먼저 본다
    for idx, line in sorted(enumerate(lines), key=lambda x: not TAB_CAP.match(x[1].strip())):
        m = CAP.match(line.strip())
        if m and m.group(1).lower().startswith("tab") and all(t["label"] != m.group(2) for t in tables):
            tables.append({"label": m.group(2), "line": idx + 1, "page": tab_pages.get(m.group(2)), "image": None, "caption": line.strip()[:200]})
    tables.sort(key=lambda t: t["line"])
    index = {"equations": equations, "figures": figures, "tables": tables}
    (ext / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")
    return index


def main():
    for f in (sys.stdout, sys.stderr):   # Windows의 기본 출력은 한글이나 –를 만나면 멈춘다
        f.reconfigure(encoding="utf-8", errors="replace", newline="\n")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paper", nargs="?", help="논문 폴더 또는 PDF")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--tier", default="standard" if sys.platform == "darwin" else "basic")   # basic은 GPU 없이도 빠르다
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    if a.check:
        kit = find_mineru()
        print(f"mineru-kit: {kit}" if kit else INSTALL)
        sys.exit(0 if kit else 1)
    if not a.paper:
        ap.error("논문 폴더나 PDF 경로를 준다")
    cmd_extract(*paper_folder(a.paper), a.tier, a.force)


if __name__ == "__main__":
    main()
