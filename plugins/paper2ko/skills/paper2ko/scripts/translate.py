#!/usr/bin/env python3
"""논문 전체 번역본(translation.md) → 단독 HTML과 PDF, 그리고 원문 추출본과의 누락 점검. (먼저 extract.py)

  python3 translate.py <논문 폴더 또는 PDF> --plan           원문 절별 줄 범위와 분량, 그림·표·식 목록 (번역 순서 잡기)
  python3 translate.py <논문 폴더 또는 PDF> --check          원문과 대조(절·식 번호·그림·표·인용·숫자·분량). 다 번역했으면 수식 렌더링까지 점검
  python3 translate.py <논문 폴더 또는 PDF> --check --math   일부만 번역했어도 수식 렌더링까지 점검
  python3 translate.py <논문 폴더 또는 PDF>                  translation.html과 translation_<약칭>.pdf를 만들고 HTML을 브라우저로 열기 (--no-open)

translation.md 형식(표준 마크다운 + LaTeX)은 SKILL.md에 있다.
HTML은 그림을 내장한 파일 하나라 다른 곳으로 옮겨도 된다. 수식은 KaTeX(CDN)로 그리므로 인터넷이 없으면 LaTeX 원문이 보인다.
"""
from __future__ import annotations

import argparse
import base64
import html
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from collections import Counter
from pathlib import Path
from urllib.parse import unquote

sys.path.insert(0, str(Path(__file__).resolve().parent))
from extract import CAP_NO, build_index, check_same_paper, paper_folder, show  # noqa: E402

ASSETS = Path(__file__).resolve().parent.parent / "assets"
KATEX = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist"
# PDF에만 쓴다. Mac의 기본 글꼴은 PDF에 100여 조각으로 나뉘어 들어가, 미리보기 같은 프로그램에서 한글 검색과 복사가 끊긴다
PDF_FONT = "https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-sans-kr@5.2.8"

HEAD = re.compile(r"^(#{1,4})\s+(.+?)\s*#*$")
IMG_LINE = re.compile(r"^!\[([^\]]*)\]\(<?([^)>]+?)>?\)$")
FN_DEF = re.compile(r"^\[\^([^\]]+)\]:\s*(.*)$")
LIST = re.compile(r"^\s*(?:[-+*]|\d+[.)])\s+(.*)$")
CAP_KO = re.compile(rf"^\*\*(그림|표)\s*({CAP_NO})\s*[.:]?\s*\*\*")
MATH = re.compile(r"(?<![\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)")
IMG_TAG = re.compile(r'<img([^>]*?)src="([^"]+)"([^>]*)>')
# HTML로 살려 두는 태그. 나머지(<s>, <EOS> 같은 토큰 이름)는 글자로 보여 준다
NOT_TAG = re.compile(r"<(?!!--|/?(?:a|b|blockquote|br|caption|code|col|colgroup|details|div|em|figcaption|figure|h[1-6]|hr|i|img(?=[^>]*\ssrc\s*=)|kbd|li|mark|ol|p"
                     r"|pre|section|small|span|strong|sub|summary|sup|table|tbody|td|tfoot|th|thead|tr|u|ul)(?=\s*/?>|\s+[a-z][\w-]*\s*[=>]))", re.I)
NOT_INLINE = re.compile(r"<(?!!--|/?(?:a|b|br|code|em|i|img(?=[^>]*\ssrc\s*=)|kbd|mark|small|span|strong|sub|sup|u)(?=\s*/?>|\s+[a-z][\w-]*\s*[=>]))", re.I)
CODE_BLOCK = re.compile(r"^[ \t]*(```|~~~)[^`\n]*\n(.*?)^[ \t]*\1[ \t]*$", re.S | re.M)
NOT_HEAD = re.compile(r"^<!--\s*제목\s*아님:\s*(.+?)(?:\s+\(paper\.md L(\d+)[^)]*\))?\s*-->$")   # 목록의 줄을 그대로 붙여도 된다


# ---------- translation.md 읽기 ----------
def split_front(text):
    text = re.sub(r"\A\ufeff?(?:\s*<!--(?:(?!-->).)*-->)*\s*(?=---\s*\n)", "", text, flags=re.S)   # 앞에 빈 줄이나 용어표가 있어도 읽는다
    lines, meta = text.splitlines(), {}
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                return meta, lines[i + 1:]
            if ":" in lines[i]:
                k, v = lines[i].split(":", 1)
                meta[k.strip()] = v.strip()
    return {}, lines


def cells(row):
    """파이프 표의 한 줄 → 칸. 수식·코드 속의 |와 \\|는 칸을 나누지 않는다."""
    keep = []

    def hide(m):
        keep.append(m.group(0))
        return f"\x01{len(keep) - 1}\x01"

    row = re.sub(rf"`[^`\n]+`|{MATH.pattern}|\\\|", hide, row)
    return [re.sub(r"\x01(\d+)\x01", lambda m: keep[int(m.group(1))], c).strip() for c in re.sub(r"^\||\|$", "", row).split("|")]


def parse_blocks(lines):
    """줄 → 블록 목록, 역주 정의, 경고. 블록: (h, 단계, 글) (p, 글) (eq, latex) (img, alt, 경로) (table, html) (pipe, 머리글, 행) (html, html)
    (code, 글) (ul|ol, [항목], 시작 번호) (hr,)"""
    lines, blocks, notes, warn, i, n = list(lines), [], {}, [], 0, len(lines)

    def is_pipe(k):
        return lines[k].strip().startswith("|") and k + 1 < n and re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[k + 1])

    def starts_block(k):
        s = lines[k].strip()
        return (HEAD.match(s) or s.startswith(("$$", "<!--", "```", "~~~")) or IMG_LINE.match(s) or s.lower().startswith("<table")
                or FN_DEF.match(s) or is_pipe(k) or re.match(r"(?:[-+*]|1[.)])\s", s))

    while i < n:
        s = lines[i].strip()
        if not s:
            i += 1
        elif s.startswith("<!--"):  # 용어표 같은 주석은 HTML에 넣지 않는다
            start = i
            while i < n and "-->" not in lines[i]:
                i += 1
            if i == n:
                warn.append(f"주석 <!-- 가 닫히지 않아 그 뒤가 모두 빠짐: {lines[start].strip()[:50]}")
            else:   # 닫는 표시 뒤의 글을 버리지 않는다
                lines[i] = lines[i].split("-->", 1)[1]
        elif s.startswith(("```", "~~~")):
            buf, fence = [], s[:3]
            i += 1
            while i < n and lines[i].strip() != fence:
                buf.append(lines[i])
                i += 1
            if i == n:
                warn.append(f"코드 블록이 닫히지 않음: {s[:50]}")
            i += 1
            blocks.append(("code", "\n".join(buf)))
        elif m := HEAD.match(s):
            blocks.append(("h", len(m.group(1)), m.group(2)))
            i += 1
        elif s.startswith("$$"):
            buf, rest = [], s[2:]
            while "$$" not in rest and i + 1 < n:
                buf.append(rest)
                i += 1
                rest = lines[i]
            if "$$" not in rest:
                warn.append(f"$$ 가 닫히지 않음: {s[:50]}")
            tex, _, tail = rest.partition("$$")
            if re.fullmatch(r"\s*[.,;]\s*", tail):   # $$x$$, 처럼 뒤에 붙은 문장 부호는 식에 넣는다
                tex, tail = tex + tail.strip(), ""
            blocks.append(("eq", "\n".join(buf + [tex]).strip()))
            lines[i] = tail   # 닫는 $$ 뒤의 글을 버리지 않는다
        elif m := FN_DEF.match(s):
            buf = [m.group(2)]
            i += 1
            while i < n and lines[i].strip() and lines[i][:1] in " \t":
                buf.append(lines[i].strip())
                i += 1
            if m.group(1) in notes:
                warn.append(f"역주 번호 [^{m.group(1)}]가 두 번 정의됨: 앞의 내용이 사라진다")
            notes[m.group(1)] = " ".join(buf)
        elif m := IMG_LINE.match(s):
            blocks.append(("img", m.group(1), m.group(2).strip()))
            i += 1
        elif s.lower().startswith("<table"):
            buf = []
            while i < n:
                buf.append(lines[i])
                i += 1
                if "</table>" in buf[-1].lower():
                    break
            if "</table>" not in buf[-1].lower():
                warn.append(f"표가 닫히지 않아(</table> 없음) 그 뒤가 모두 표로 들어감: {buf[0].strip()[:50]}")
            blocks.append(("table", "\n".join(buf)))
        elif is_pipe(i):
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                rows.append(cells(lines[i].strip()))
                if len(rows[-1]) != len(rows[0]):
                    warn.append(f"표의 칸 수가 머리글과 다름 ({len(rows[-1])}칸 / {len(rows[0])}칸): {lines[i].strip()[:60]}")
                i += 1
            blocks.append(("pipe", rows[0], rows[2:]))
        elif re.match(r"^</?(div|details|summary|section|figure|blockquote|p|ul|ol)\b", s, re.I):
            buf = []
            while i < n and lines[i].strip():
                buf.append(lines[i])
                i += 1
            blocks.append(("html", "\n".join(buf)))
        elif re.match(r"^(-{3,}|\*{3,}|_{3,})$", s):
            blocks.append(("hr",))
            i += 1
        elif LIST.match(s):
            items, ordered = [], s[0].isdigit()
            start = int(re.match(r"\d+", s).group(0)) if ordered else 1
            while i < n and lines[i].strip() and (LIST.match(lines[i]) or not starts_block(i)):
                m = LIST.match(lines[i])
                if m and ordered and not lines[i].strip()[0].isdigit():   # 번호 항목 아래의 - 항목은 번호를 받지 않는다
                    items[-1] += "<br>• " + m.group(1)
                elif m:
                    items.append(m.group(1))
                else:
                    items[-1] += " " + lines[i].strip()
                i += 1
            blocks.append(("ol" if ordered else "ul", items, start))
        else:
            buf = [s]
            i += 1
            while i < n and lines[i].strip() and not starts_block(i):
                buf.append(lines[i].strip())
                i += 1
            blocks.append(("p", " ".join(buf)))
    return blocks, notes, warn


# ---------- HTML 만들기 ----------
class Page:
    def __init__(self, base):
        self.base, self.warn, self.fn_order = base, [], []

    def math(self, tex, display=False):
        tex = re.sub(r"\\label\{[^}]*\}", "", tex).strip()
        tag, cls = ("div", "eq") if display else ("span", "math")
        return f'<{tag} class="{cls}" data-tex="{html.escape(tex)}">{html.escape(tex)}</{tag}>'

    def fn_ref(self, key):
        if key not in self.fn_order:
            self.fn_order.append(key)
        k = self.fn_order.index(key) + 1
        return f'<sup class="tn"><a id="tnref{k}" href="#tn{k}">[역주 {k}]</a></sup>'

    def inline(self, text, markdown=True):
        keep = []

        def put(h):
            keep.append(h)
            return f"\x00{len(keep) - 1}\x00"

        if markdown:
            text = re.sub(r"`([^`\n]+)`", lambda m: put("<code>" + html.escape(m.group(1)) + "</code>"), text)
        text = IMG_TAG.sub(lambda m: put(self.img(alt.group(1) if (alt := re.search(r'alt="([^"]*)"', m.group(0))) else "", m.group(2))), text)
        text = MATH.sub(lambda m: put(self.math(m.group(1))), text)
        text = re.sub(r"\[\^([^\]]+)\]", lambda m: put(self.fn_ref(m.group(1))), text)
        text = re.sub(r"\\([*$_#`\[\]|])" if markdown else r"\\(\$)", lambda m: put(html.escape(m.group(1))), text)
        if left := re.search(r"\$|!\[|```|\|\s*:?-{3,}", text):   # 수식·이미지·표가 되지 못하고 글자로 남은 문법
            near = text[max(0, left.start() - 25):left.end() + 25]
            self.warn.append("수식·이미지·표로 읽지 못하고 글자로 남음: " + re.sub(r"\x00\d+\x00", "…", near).strip())
        if "<!--" in re.sub(r"<!--.*?-->", "", text, flags=re.S):
            self.warn.append(f"문단 안의 주석 <!-- 가 닫히지 않아 그 뒤가 보이지 않음: {text[:50]}")
        if not markdown and (left := re.search(r"\*\*[^*<\n]+\*\*|\\\|", text)):
            self.warn.append(f"<table> 안에 글자로 남은 마크다운(<b>를 쓰고 |는 그대로 쓴다): {left.group(0)[:50]}")
        text = (NOT_INLINE if markdown else NOT_TAG).sub("&lt;", text)
        if markdown:
            text = re.sub(r"&(?!#?\w+;)", "&amp;", text)
            text = re.sub(r"\[([^\]\n]+)\]\((https?://[^)\s]+)\)", lambda m: put(f'<a href="{m.group(2)}">') + m.group(1) + "</a>", text)
            text = re.sub(r"(?<![\"'=\w/\x00])https?://[^\s<>)\]가-힣]*[^\s<>)\].,;:가-힣]",
                          lambda m: put(f'<a href="{m.group(0)}">{m.group(0)}</a>'), text)
            text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
            # Safari는 word-break: keep-all에서 7.8을 "7."과 "8"로 줄을 가르므로 조사까지 묶는다. 태그 속은 건드리지 않는다
            text = re.sub(r"[(\[+~±−-]?\d+\.\d+[\w%)\],.]*(?![^<>]*>)", r'<span class="num">\g<0></span>', text)
            text = re.sub(r"(?<![*\w])\*(?!\s)([^*\n]+?)(?<!\s)\*(?![*\w])", r"<i>\1</i>", text)
        for _ in range(3):  # 자리표시자 안에 자리표시자가 들어 있을 수 있다 (굵은 글씨 안의 수식 등)
            text = re.sub(r"\x00(\d+)\x00", lambda m: keep[int(m.group(1))], text)
        return text

    def img(self, alt, path):
        if re.match(r"^(https?:|data:)", path):
            if path.startswith("http"):
                self.warn.append(f"외부 이미지: {path[:80]} (내려받아 상대 경로로 넣어야 파일 하나로 옮길 수 있다)")
            src = path
        else:
            p = self.base / unquote(path)
            if not p.is_file():
                self.warn.append(f"이미지 없음: {path}")
                return f'<p class="missing">[이미지 없음: {html.escape(path)}]</p>'
            mime = mimetypes.guess_type(p.name)[0] or "image/png"
            src = f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()
        return f'<img src="{src}" alt="{html.escape(alt)}">'

    def raw(self, text):
        return self.inline(text, markdown=False)

    def media(self, b):
        if b[0] == "img":
            return self.img(b[1], b[2])
        if b[0] == "table":
            return self.raw(b[1])
        head = "".join(f"<th>{self.inline(c)}</th>" for c in b[1])
        body = "".join("<tr>" + "".join(f"<td>{self.inline(c)}</td>" for c in r) + "</tr>" for r in b[2])
        return f"<table>\n<thead><tr>{head}</tr></thead>\n<tbody>{body}</tbody></table>"

    def heading(self, level, text):
        m = re.match(r"^(.*[가-힣].*?)\s*\(([A-Za-z][A-Za-z0-9 ,.&:;/'’–-]*)\)$", text)
        body = self.inline(m.group(1)) + f' <span class="en">({html.escape(m.group(2))})</span>' if m else self.inline(text)
        tag = "h2" if level <= 2 else f"h{level}"
        return f"<{tag}>{body}</{tag}>"

    def body(self, blocks):
        """그림·표를 캡션과 묶고, 초록·참고문헌 절을 감싼다."""
        out, i, n, open_sec = [], 0, len(blocks), None
        is_media = lambda b: b[0] in ("img", "table", "pipe")
        cap_kind = lambda b: (m.group(1) if b[0] == "p" and (m := CAP_KO.match(b[1])) else None)

        def group(media, cap, cap_first):
            table = cap_kind(cap) == "표" if cap else media[0][0] != "img"
            inner = [self.media(m) for m in media]
            if table:
                c = [f'<div class="cap">{self.inline(cap[1])}</div>'] if cap else []
                return '<div class="tablewrap">\n' + "\n".join(c + inner if cap_first else inner + c) + "\n</div>"
            c = [f"<figcaption>{self.inline(cap[1])}</figcaption>"] if cap else []
            return "<figure>\n" + "\n".join(c + inner if cap_first else inner + c) + "\n</figure>"

        while i < n:
            b = blocks[i]
            if open_sec == "abstract" and (is_media(b) or cap_kind(b)):  # 초록 상자에는 문단만 넣는다
                out.append("</section>")
                open_sec = None
            if b[0] == "h":
                if open_sec and (b[1] <= 2 or open_sec == "abstract"):
                    out.append("</section>")
                    open_sec = None
                kind = ("abstract" if re.match(r"^(초록|abstract)", b[2], re.I) else
                        "refs" if re.match(r"^(참고\s*문헌|references)", b[2], re.I) else None)
                if kind and b[1] <= 2:
                    out.append(f'<section class="{kind}">')
                    open_sec = kind
                out.append(self.heading(b[1], b[2]))
            elif cap_kind(b) and i + 1 < n and is_media(blocks[i + 1]):
                out.append(group([blocks[i + 1]], b, True))
                i += 1
            elif is_media(b):
                j = i
                while j + 1 < n and blocks[j + 1][0] == b[0] == "img":
                    j += 1
                cap = blocks[j + 1] if j + 1 < n and cap_kind(blocks[j + 1]) else None
                out.append(group(blocks[i:j + 1], cap, False))
                i = j + (1 if cap else 0)
            elif b[0] == "p":
                out.append(f"<p>{self.inline(b[1])}</p>")
            elif b[0] == "eq":
                out.append(self.math(b[1], display=True))
            elif b[0] in ("ul", "ol"):
                out.append(f"<{b[0]}" + (f' start="{b[2]}"' if b[2] != 1 else "") + ">\n" + "\n".join(f"  <li>{self.inline(x)}</li>" for x in b[1]) + f"\n</{b[0]}>")
            elif b[0] == "code":
                out.append(f"<pre><code>{html.escape(b[1])}</code></pre>")
            elif b[0] == "html":
                out.append(self.raw(b[1]))
            elif b[0] == "hr":
                out.append("<hr>")
            i += 1
        if open_sec:
            out.append("</section>")
        return "\n\n".join(out)

    def notes(self, notes, meta):
        keys = self.fn_order + [k for k in notes if k not in self.fn_order]
        for k in self.fn_order:
            if k not in notes:
                self.warn.append(f"역주 [^{k}]의 내용(정의)이 없음")
        items = "\n".join(f'    <li id="tn{n}">{self.inline(notes.get(k, "(내용 없음)"))}</li>' for n, k in enumerate(keys, 1))
        src = " · ".join(self.inline(x) for x in (meta.get("source"), meta.get("translated") and "번역 " + meta["translated"]) if x)
        out = ['<div class="note">']
        if keys:
            out += ["  <p><b>역자 주.</b></p>", "  <ol>", items, "  </ol>"]
        out += ["  <p>이 문서는 원문의 본문·표·그림 캡션을 한국어로 옮긴 번역본이다. 그림은 원문 이미지를 그대로 실었고, "
                "본문 중 [번호]는 원문 참고문헌 번호다. 수식과 표의 수치는 추출(OCR)본을 PDF와 대조해 옮겼다."
                + (f" ({src})" if src else "") + "</p>", "</div>"]
        return "\n".join(out)


PAGE = """<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
<link rel="stylesheet" href="__KATEX__/katex.min.css">
<style>
__CSS__
</style>
</head>
<body>
<main>

__HEADER__

__BODY__

__NOTES__

</main>
<script src="__KATEX__/katex.min.js"></script>
<script id="math-script">
(function () {
  if (!window.katex) return;
  document.querySelectorAll('.math, .eq').forEach(function (el) {
    try {
      katex.render(el.getAttribute('data-tex'), el, { displayMode: el.classList.contains('eq'), strict: false });
      el.classList.add('done');
    } catch (e) { el.textContent = el.getAttribute('data-tex'); el.classList.add('katex-error'); el.title = String(e); }
  });
})();
</script>
<script id="fit-script">
// 종이에서는 옆으로 밀 수 없으므로, A4 본문(670px)보다 넓은 표와 식을 얼마나 줄일지 재 둔다 (translation.css의 --fit)
document.fonts.ready.then(function () {
  document.querySelectorAll('.tablewrap, .eq').forEach(function (el) {
    el.style.width = 0;
    var need = el.scrollWidth;
    el.style.width = '';
    if (need > 670) el.style.setProperty('--fit', (670 / need).toFixed(3));
  });
});
</script>
<script id="anno-script">
__ANNO__
</script>
</body>
</html>
"""


def free_name(path, word):
    """아직 없는 이름: '이름 (word).pdf', 있으면 '이름 (word 2).pdf'…"""
    names = (path.with_name(f"{path.stem} ({word}{'' if n == 1 else f' {n}'}){path.suffix}") for n in range(1, 1000))
    return next(p for p in names if not p.exists())


def keep_annotated(path, annotated):
    """필기가 든 파일은 덮어쓰지 않고 이름을 바꿔 남긴다. 남긴 경로(없으면 None)를 돌려준다."""
    if not (path.exists() and annotated(path.read_bytes())):
        return None
    keep = free_name(path, "필기")
    path.rename(keep)
    print(f"[translate] 필기가 든 파일은 남겨 둠: {show(keep)}")
    return keep


def html_annotated(d):
    """도구 막대의 "HTML 저장"은 필기가 없어도 빈 목록을 넣는다."""
    return b'id="anno-data"' in d and not re.search(rb'id="anno-data">\{"updated":\d+,"items":\[\]\}</script>', d)


def build(folder):
    src = folder / "translation.md"
    if not src.exists():
        sys.exit(f"{show(src)} 없음. 먼저 번역한다.")
    meta, lines = split_front(src.read_text(encoding="utf-8"))
    blocks, notes, warn = parse_blocks(lines)
    page = Page(folder)
    page.warn += warn
    if not (meta.get("title_ko") or meta.get("title_en")):
        page.warn.append("front matter(맨 위 ---)에 title_ko·title_en이 없어 제목이 비어 있음")
    short = meta.get("short") or folder.name
    title_en = meta.get("title_en", "")
    header = [f"<h1>{page.inline(meta.get('title_ko') or title_en)}</h1>"]
    if meta.get("title_ko") and title_en:
        header.append(f'<div class="subtitle">{page.inline(title_en)}</div>')
    header.append('<p class="authors">비공식 한국어 번역본</p>')
    for key in ("authors", "affil"):
        if meta.get(key):
            header.append(f'<p class="{key}">{html.escape(meta[key])}</p>')
    body = page.body(blocks)
    out = folder / "translation.html"
    keep = keep_annotated(out, html_annotated)
    if keep:   # 브라우저는 필기를 제목별로 저장한다. 제목이 같으면 새 파일에서 지운 필기가 남긴 파일에서도 사라진다
        tail = html.escape(keep.stem[len(out.stem):])
        keep.write_bytes(keep.read_bytes().replace(b"</title>", f"{tail}</title>".encode("utf-8"), 1))
    text = (PAGE.replace("__TITLE__", html.escape(f"{short} 전체 번역"))
                   .replace("__KATEX__", KATEX)
                   .replace("__CSS__", (ASSETS / "translation.css").read_text(encoding="utf-8").strip())
                   .replace("__HEADER__", "\n".join(header))
                   .replace("__NOTES__", page.notes(notes, meta))
                   .replace("__ANNO__", (ASSETS / "anno.js").read_text(encoding="utf-8").strip())
                   .replace("__BODY__", body))
    out.write_bytes(text.encode("utf-8"))   # write_text는 Windows에서 줄바꿈을 바꾼다
    print(f"[translate] {show(out)} ({out.stat().st_size // 1024} KB, 블록 {len(blocks)}개, 역주 {len(notes)}개)")
    for w in page.warn:
        print(f"[translate] 경고: {w}")
    return out, page.warn


# ---------- 원문 ↔ 번역본 대조 ----------
# 절 번호는 숫자가 든 것만 쓴다. 로마 숫자(III.)와 글자(A.)는 큰 절마다 되풀이되거나 표기가 흔들려서 제목으로 짝을 찾는다
SEC_NUM = re.compile(r"^(?:Appendix\s+|부록\s+)?(\d+(?:\.\d+)*|[A-Z](?:\.\d+)+)(?:[.)](?!\d)|\s|$)")
SEC_LABEL = re.compile(r"^(?:(?:Appendix|부록)\s+)?(?:\d+(?:\.\d+)*|[A-Z](?:\.\d+)*|[IVXLC]+)(?:[.)](?!\d)\s*|\s+)(?=\S)")
CAP_SRC = re.compile(rf"^\W{{0,4}}(Figure|Fig\.?|Table|Tab\.?)\s*({CAP_NO})[*_\s]{{0,4}}[.:|](?!\d)", re.I)
# 구두점이 없는 캡션(Fig. 1 Overview, TABLE I)은 바로 옆에 이미지나 표가 있을 때만 캡션으로 본다
CAP_BARE = re.compile(rf"^\W{{0,4}}(Figure|FIGURE|Fig\.?|FIG\.?|Table|TABLE|Tab\.|TAB\.)\s*({CAP_NO})(?=\s*$|\s+(?:[A-Z(]|\d+D\b))")
MEDIA = re.compile(r"^(!\[|<img\b|<table\b|\|)", re.I)
CITE = re.compile(r"\[(\d+(?:\s*[-–,]\s*\d+)*)\]")
NUMBER = re.compile(r"(?<![A-Za-z\d.])(?:(?:19|20)\d\d[a-e]|\d+(?:\.\d+)?)(?![A-Za-z\d]|\.\d)")   # 2024a: 저자-연도 인용
REFS = re.compile(r"^(references?(\s+and\s+notes)?|bibliography|(works|literature)\s+cited|참고\s*문헌.*)\W*$", re.I)
TABLE = re.compile(r"<table.*?</table>|(?:^[ \t]*\|[^\n]*(?:\n|$)){2,}", re.S | re.I | re.M)
RATIO_MIN = 0.35  # 영어 → 한국어는 글자 수가 보통 0.45~0.65배. 이보다 짧으면 문장이 빠졌을 가능성


def strip_noise(text):
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)|<img[^>]*>", " ", text)
    text = re.sub(r"https?://\S+", " ", text)
    return re.sub(r"<[^>]+>", " ", text)


def title_keys(title, inner=True):
    """제목 비교에 쓸 꼴: 제목 전체와 끝 괄호 안의 원문 제목에서 번호·구두점·공백을 떼고 소문자로 바꾼 것."""
    parts = [title] + [title[m.end():-1] for m in re.finditer(r"\(", title) if inner and title.endswith(")")]
    return {k for p in parts if (k := re.sub(r"[\W_]+", "", SEC_LABEL.sub("", p.strip())).casefold())}


def read_doc(lines, translated, not_heads=()):
    """제목 줄로 나눈 절 목록. 절마다 문단·글자 수와 식·그림·표·인용·숫자를 센다. not_heads: 제목으로 잡혔지만 제목이 아닌 글."""
    # 코드 블록 속의 # 주석, [0] 같은 글자를 제목·인용으로 세지 않게 줄 수만 남기고 비운다
    lines = CODE_BLOCK.sub(lambda m: "\x02" + "\n" * m.group(0).count("\n"), "\n".join(lines)).split("\n")
    if translated:   # 역주와 주석은 본문이 아니다. 줄 수만 남기고 비운다
        lines = re.sub(r"<!--.*?-->|^[ \t]*\[\^[^\]\n]+\]:[^\n]*(?:\n[ \t]+\S[^\n]*)*", lambda m: "\n" * m.group(0).count("\n"),
                       "\n".join(lines), flags=re.S | re.M).split("\n")
    secs = [{"title": "(머리말)", "num": None, "level": 0, "start": 1, "front": True, "lines": []}]
    for i, line in enumerate(lines, 1):
        m = HEAD.match(line.strip())
        title = re.sub(r"[*$]", "", m.group(2)).strip() if m else ""
        if m and title not in not_heads and i not in not_heads:
            num = SEC_NUM.match(title)
            # 맨 처음 나오는 #이 논문 제목이다. 초록·서론이 먼저 나오면 논문 제목이 추출되지 않은 것이다
            first = (len(m.group(1)) == 1 and all(s["level"] == 0 for s in secs)
                     and not re.match(r"(?:1[.\s]|I\.\s|(?:abstract|introduction)\W*$)", title, re.I))
            secs.append({"title": title, "num": num.group(1) if num else None, "level": len(m.group(1)),
                         "start": i, "front": first, "lines": []})
            continue
        if not translated and secs[-1]["front"] and re.match(r"^\W*abstract\b", line, re.I):   # 제목 줄 없이 "Abstract—…"로 시작하는 초록
            secs.append({"title": "Abstract", "num": None, "level": 2, "start": i, "front": False, "lines": []})
        secs[-1]["lines"].append(line)
    for s in secs:
        text = "\n".join(s["lines"])
        s["end"] = s["start"] + len(s["lines"])
        s["refs"] = bool(REFS.match(SEC_LABEL.sub("", s["title"])))
        # 원문의 논문 제목(#)과 그 앞, 참고문헌은 번역 대조 대상이 아니다
        s["body"] = not s["refs"] and not (s["level"] == 0 if translated else s["front"])
        s["codes"] = text.count("\x02")
        text = text.replace("\x02", "")
        eqs = re.findall(r"^[ \t]*\$\$(.+?)\$\$", text, re.S | re.M)
        tables = [re.sub(r"\|[\s:|-]+\|\s*$", " ", t, flags=re.M) for t in TABLE.findall(text)]
        prose = re.sub(r"^[ \t]*\$\$.+?\$\$|<!--.*?-->", "\n\n", TABLE.sub("\n\n", text), flags=re.S | re.M)
        # OCR은 수식 안을 "0 . 1"처럼 띄어 쓴다. 숫자 대조가 흔들리지 않게 본문 속 수식의 공백을 없앤다
        prose = MATH.sub(lambda m: "$" + re.sub(r"\s+", "", re.sub(r"\\[A-Za-z]+|[<>]", "|", m.group(1))) + "$", prose)
        paras = [p for p in re.split(r"\n\s*\n", strip_noise(prose)) if p.strip()]
        s["eqs"], s["tables"], s["paras"] = len(eqs), len(tables), len(paras)
        s["imgs"] = len(re.findall(r"!\[[^\]]*\]\(|<img\b", text))
        # 캡션은 다른 절로 옮겨질 수 있고 수식은 양쪽이 같으므로 분량에서 뺀다
        cap = CAP_KO if translated else CAP_SRC
        s["chars"] = sum(len(re.sub(r"\s+", "", MATH.sub("", p))) for p in paras if not cap.match(p.strip()))
        words = MATH.sub(" ", " ".join(paras))
        s["ko"], s["en"] = len(re.findall(r"[가-힣]", words)), len(re.findall(r"[A-Za-z]", words))
        s["tags"] = {t.strip() for e in eqs for t in re.findall(r"\\tag\*?\s*\{\s*\(?([^})]+)\)?\s*\}", e)}
        s["figs"], s["tabs"], s["caps"] = set(), set(), Counter()
        filled = [line.strip() for line in s["lines"] if line.strip() and not re.match(r"\([a-z]\)\s.{0,60}$", line.strip())]
        for k, line in enumerate(filled):
            m = CAP_KO.match(line) if translated else CAP_SRC.match(line)
            if not m and not translated and any(MEDIA.match(x) for x in filled[max(0, k - 2):k + 3]):
                m = CAP_BARE.match(line)
            if m:
                table = m.group(1) == "표" if translated else m.group(1).lower().startswith("tab")
                s["tabs" if table else "figs"].add(m.group(2))
                s["caps"][("표 " if table else "그림 ") + m.group(2)] += 1
        cites = lambda x: Counter(re.sub(r"\s+", "", t).replace("–", "-") for c in CITE.findall(x) for t in c.split(","))
        s["cites"], s["table_cites"] = cites(prose), cites("\n".join(tables))
        s["sub_cites"] = cites("\n".join(re.findall(r"^\s*\([a-z]\).{0,80}$", prose, re.M)))   # (a) UniAD [12] 같은 하위 캡션
        s["numbers"] = Counter(NUMBER.findall(CITE.sub(" ", strip_noise(prose))))
        s["table_numbers"] = Counter(n for t in tables
                                     for n in NUMBER.findall(strip_noise(MATH.sub(lambda m: " " + m.group(1) + " ", t))))
    return secs


def total(secs, key):
    """절 목록의 통계를 합친다 (집합은 합집합, Counter·수는 합)."""
    vals = [s[key] for s in secs]
    if not vals:
        return set() if key in ("tags", "figs", "tabs") else Counter() if key in ("caps", "cites", "table_cites", "sub_cites", "numbers", "table_numbers") else 0
    out = vals[0].copy() if not isinstance(vals[0], int) else 0
    for v in vals[1:] if not isinstance(vals[0], int) else vals:
        out = out | v if isinstance(v, set) else out + v
    return out


def loose_text(secs):
    """논문 제목 아래, 절 제목 없이 이어지는 본문. 절이 아니라서 대조하지 못하므로 사람이 보게 알린다."""
    paras = [re.sub(r"\s+", " ", p).strip() for s in secs if s["front"] for p in re.split(r"\n\s*\n", "\n".join(s["lines"]))]
    return [p for p in paras if len(p) >= 200 and len(re.findall(r"(?:[a-z]{3}|[\])$%])[.;]\s+[A-Z]", p)) >= 2 and not CAP_SRC.match(p)]


def load_source(folder, not_heads=()):
    md = folder / "extracted" / "paper.md"
    if not md.exists():
        sys.exit(f"{show(md)} 없음. 먼저 extract.py로 추출한다.")
    return read_doc(md.read_text(encoding="utf-8").splitlines(), False, not_heads)


def cmd_plan(folder):
    secs = load_source(folder)
    print(f"{'줄 범위':>13}  문단  식 그림 표   글자  절")
    order = lambda xs: ", ".join(sorted(xs, key=lambda x: (len(x), x))) or "-"
    for s in secs:
        if s["level"] == 0 and not s["paras"]:
            continue
        note = "  [참고문헌: 넣지 않는다]" if s["refs"] else "  [제목·저자 → 머리말(front matter)]" if s["front"] else ""
        caps = " ".join(f"{name} {order(s[key])}" for name, key in (("그림", "figs"), ("표", "tabs")) if s[key])
        if note and caps:   # 제목 아래의 대표 그림, 참고문헌 뒤에 제목 없이 실린 부록 그림
            note = note[:-1] + f". 단, 여기 있는 {caps}은(는) 옮긴다]"
        print(f"L{s['start']:>5}–{s['end']:<5} {s['paras']:>4} {s['eqs']:>3} {s['imgs']:>3} {s['tables']:>3} {s['chars']:>6}  "
              f"{s['title'][:60]}{note}")
    if loose := loose_text(secs):
        print(f"  ※ 논문 제목 아래에 절 제목 없는 본문이 {len(loose)}문단 있다. 빠뜨리지 않는다: {loose[0][:70]}…")
    body = [s for s in secs if s["body"]]
    print(f"그림 번호: {order(total(secs, 'figs'))} / 표 번호: {order(total(secs, 'tabs'))} / 식 번호: {order(total(body, 'tags'))}"
          f" (식 {total(body, 'eqs')}개)")
    ext = folder / "extracted"
    index = json.loads((ext / "index.json").read_text(encoding="utf-8")) if (ext / "index.json").exists() else build_index(ext)
    print("\n그림·표·식 목록 (쪽은 PDF 쪽, 줄은 paper.md 줄. 번호 ?는 추출기가 캡션을 찾지 못한 것)")
    for name, key in (("그림", "figures"), ("표", "tables"), ("식", "equations")):
        for x in index[key]:
            print(f"  {name} {x['label'] or '?'}  p.{x['page'] or '?'}  L{x['line']}" + (f"  extracted/{x['image']}" if x.get("image") else ""))


def deficits(src, dst, limit=20):
    lack = [(k, v, dst.get(k, 0)) for k, v in src.items() if dst.get(k, 0) < v]
    lack.sort(key=lambda x: (len(x[0]), x[0]))
    shown = ", ".join(f"{k}(원문 {v}회·번역 {d}회)" for k, v, d in lack[:limit])
    return len(lack), shown + (f" … 외 {len(lack) - limit}종" if len(lack) > limit else "")


def find_browser():   # paper2arch의 build.py에도 같은 함수가 있다 (플러그인을 따로 설치하므로)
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


def katex_check(out, pdf=None):
    """수식이 다 그려졌는지 본다. pdf를 주면 그 경로에 PDF도 만든다. macOS에서는 띄울 때마다 Dock이 깜빡이므로 한 번에 한다."""
    browser = find_browser()
    if not browser:
        env = os.environ.get("PAPER2ME_BROWSER")
        return None, (f"PAPER2ME_BROWSER={env}을(를) 실행할 수 없어" if env else "Chrome·Edge·Chromium이 없어") + " 수식 렌더링 점검을 건너뜀 (브라우저로 열어 빨간 글자로 남은 수식이 없는지 확인)"
    try:
        r = subprocess.run([browser, "--headless=new", "--disable-gpu", "--virtual-time-budget=9000", "--dump-dom",
                            *([f"--print-to-pdf={pdf.resolve()}", "--no-pdf-header-footer", "--generate-pdf-document-outline"] if pdf else []),
                            out.resolve().as_uri()], capture_output=True, encoding="utf-8", errors="replace", timeout=120)
    except subprocess.TimeoutExpired:
        return None, "브라우저가 응답하지 않아 수식 렌더링을 점검하지 못함"
    dom = r.stdout
    total_n = len(re.findall(r'class="(?:math|eq)[ "]', dom))
    expected = len(re.findall(r'class="(?:math|eq)" data-tex=', out.read_text(encoding="utf-8")))
    if total_n != expected:   # 브라우저가 바로 죽으면 빈 글이 온다. 0개 중 0개를 정상으로 세지 않는다
        why = "".join(f"\n      {line[:300]}" for line in r.stderr.strip().splitlines()[-3:]) if not dom.strip() else ""
        return None, f"브라우저가 페이지를 열지 못해 수식 렌더링을 점검하지 못함 (수식 {expected}개 중 {total_n}개만 읽음){why}"
    done = len(re.findall(r'class="(?:math|eq) done"', dom))
    errors = [html.unescape(t) for t in re.findall(r'class="(?:math|eq) katex-error" data-tex="[^"]*" title="([^"]*)"', dom)]
    if total_n and not done:
        return None, f"수식 {total_n}개가 하나도 그려지지 않음 (KaTeX CDN을 받지 못함: 인터넷 연결 확인)"
    fit = len(re.findall(r'style="[^"]*--fit:', dom))
    return (not errors and done == total_n,
            f"수식 {total_n}개 중 렌더링 {done}개, KaTeX 오류 {len(errors)}개" + (f", 종이 폭에 맞춰 줄인 표·식 {fit}개" if fit and pdf else "") + "".join(f"\n      - {e[:160]}" for e in errors[:10]))


def make_pdf(folder, out):
    """translation.html → translation_<약칭>.pdf. Zotero나 Goodnotes에 넣어도 어느 논문인지 알 수 있게 이름에 약칭을 넣는다."""
    meta, _ = split_front((folder / "translation.md").read_text(encoding="utf-8"))
    name = "translation_" + re.sub(r'[\\/:*?"<>|$]+', "-", meta.get("short") or folder.name).strip()[:60]
    source = folder / "extracted" / "meta.json"
    same = lambda t: unicodedata.normalize("NFC", t).lower()
    if source.exists() and same(Path(json.loads(source.read_text(encoding="utf-8")).get("pdf", "")).stem) == same(name):
        name += "-ko"   # 원문 PDF의 이름이 같으면 원문을 덮지 않는다
    pdf = folder / f"{name}.pdf"
    with tempfile.TemporaryDirectory(prefix="translate-", dir=folder) as tmp:
        new, page = Path(tmp) / "new.pdf", Path(tmp) / "page.html"
        links = "".join(f'<link rel="stylesheet" href="{PDF_FONT}/{w}.css">' for w in (400, 700))
        page.write_bytes(out.read_text(encoding="utf-8").replace("<style>", links + "\n<style>", 1)
                         .replace('font-family: "Apple SD', 'font-family: "IBM Plex Sans KR", "Apple SD', 1).encode("utf-8"))
        ok, msg = katex_check(page, new)
        if ok is None or not new.is_file():   # 수식이 그려지지 않은 PDF는 남기지 않는다
            if ok is not None:
                msg = f"브라우저가 PDF 파일을 쓰지 못함 ({msg})"
            print(f"[translate] PDF를 만들지 못함: {msg}\n[translate] HTML을 브라우저로 열어 인쇄 → PDF로 저장하면 같은 모양으로 나온다")
            return
        head = new.read_bytes()[:15]
        try:
            # 다른 프로그램이 다시 저장하면 파일 머리가 바뀌거나 뒤에 덧붙는다. 그러면 필기한 것으로 본다
            keep_annotated(pdf, lambda d: d[:15] != head or d.count(b"%%EOF") != 1)
            os.replace(new, pdf)
        except PermissionError:   # Windows는 다른 프로그램이 열고 있는 파일을 바꾸지 못한다
            spare = free_name(pdf, "새로 만듦")
            os.replace(new, spare)
            print(f"[translate] {pdf.name}을(를) 다른 프로그램이 열고 있어 {spare.name}으로 저장함")
            pdf = spare
    print(f"[translate] {show(pdf)} ({pdf.stat().st_size // 1024} KB, {msg})")


def cmd_check(folder, math):
    tr_path = folder / "translation.md"
    if not tr_path.exists():
        sys.exit(f"{show(tr_path)} 없음.")
    text = tr_path.read_text(encoding="utf-8")
    _, lines = split_front(text)
    not_heads = [int(m.group(2)) if m.group(2) else m.group(1) for line in text.splitlines() if (m := NOT_HEAD.match(line.strip()))]
    heads = Counter(s["title"] for s in load_source(folder))
    vague = [t for t in not_heads if isinstance(t, str) and heads[t] != 1]
    src = load_source(folder, [t for t in not_heads if t not in vague])
    dst = read_doc(lines, translated=True)
    fail, warn = [], [f"제목 아님 '{t}'을(를) 쓰지 못함: 원문에 그 제목이 {heads[t]}개. 목록의 줄을 (paper.md L…)까지 그대로 적는다" for t in vague]

    # 1. 절 짝짓기: 번호와 제목이 같은 것 → 번호가 같은 것 → 제목이 같은 것(번역 제목에 병기된 원문 제목. ## 초록 (Abstract)).
    #    앞에서부터 하나씩만 쓴다. 한 번역 절이 두 절의 짝이 되면 빠진 절을 놓친다
    found, free = {}, [d for d in dst if d["body"]]
    num = lambda s, d: s["num"] and s["num"] == d["num"]
    title = lambda s, d: title_keys(s["title"], inner=False) & title_keys(d["title"])
    for same in (lambda s, d: num(s, d) and title(s, d), num, title):
        for s in src:
            if s["body"] and s["start"] not in found and (d := next((d for d in free if same(s, d)), None)):
                found[s["start"]] = d
                free.remove(d)
    owner = None
    for d in dst:   # 번역본에만 있는 하위 소제목의 글은 그 절의 분량에 합친다 (원문에서 제목으로 추출되지 않은 문단 머리)
        if d not in free:
            owner = d
        elif owner and d["level"] > owner["level"]:
            owner["chars"], owner["paras"] = owner["chars"] + d["chars"], owner["paras"] + d["paras"]
        else:
            owner = None
    pairs = [(s, found.get(s["start"])) for s in src if s["body"]]
    left = lambda s, d: not d or (s["chars"] and not d["chars"] and d["codes"] <= s["codes"] and d["tables"] <= s["tables"])   # 제목만 있고 비어 있으면 아직 번역하지 않은 절이다
    done = [s for s, d in pairs if not left(s, d)]
    todo = [s for s, d in pairs if left(s, d)]
    tr = [s for s in dst if s["body"]]
    if loose := loose_text(src):
        warn.append(f"논문 제목 아래에 절 제목 없이 이어지는 본문 {len(loose)}문단은 대조하지 못한다. 옮겼는지 확인: {loose[0][:70]}…")

    # 2. 번역한 절끼리만 대조한다 (아직 안 한 절의 식·인용·숫자는 세지 않는다)
    order = lambda xs: ", ".join(sorted(xs, key=lambda x: (len(x), x)))
    lack = total(done, "tags") - total(tr, "tags")
    if lack:
        fail.append(f"\\tag가 없는 원문 식 번호: {order(lack)}")
    if total(tr, "eqs") < total(done, "eqs"):
        warn.append(f"display 수식($$) 수: 원문 {total(done, 'eqs')} / 번역 {total(tr, 'eqs')}")
    # 논문 제목 아래(대표 그림)와 참고문헌 속(제목 없는 부록)의 그림·표는 절이 다 끝났을 때 함께 본다
    rest = "\n".join(line for s in todo for line in s["lines"])
    for name, key, word in (("그림", "figs", "Fig"), ("표", "tabs", "Tab")):
        lack = total(done if todo else src, key) - total(dst, key)
        later = {n for n in lack if re.search(rf"\b{word}[a-z]*\.?\s*(?:[\w.]+?\s*(?:,|and|&)\s*)*{re.escape(n)}\b", rest, re.I)}   # 처음 언급되는 절로 옮기는 그림
        if lack - later:
            fail.append(f"캡션(**{name} N.**)이 없는 원문 {name}: {order(lack - later)}")
        if later:
            warn.append(f"아직 번역하지 않은 절에서도 언급되는 {name}: {order(later)} (그 절을 옮길 때 넣는다)")
    again = {k: v for k, v in total(done, "caps").items() if v > total(tr, "caps")[k] > 0}
    if again:
        warn.append("같은 번호의 캡션이 원문에 더 많음 (보충 자료에서 번호가 다시 시작하는지 확인): " + ", ".join(sorted(again)))
    if total(tr, "imgs") < total(done, "imgs"):
        warn.append(f"이미지 수: 원문 {total(done, 'imgs')} / 번역 {total(tr, 'imgs')} "
                    "(조각난 그림을 한 장으로 합쳤거나 표 이미지를 표로 옮겼으면 정상)")
    if total(tr, "tables") < total(done, "tables"):
        warn.append(f"표 수: 원문 {total(done, 'tables')} / 번역 {total(tr, 'tables')} (그림으로 옮겼으면 정상)")
    if total(tr, "codes") < total(done, "codes"):
        warn.append(f"코드 블록 수: 원문 {total(done, 'codes')} / 번역 {total(tr, 'codes')} (그림으로 옮겼으면 정상)")
    # 글로 풀려 추출된 표를 표로 되살리면 인용이 표 안으로 간다. 표까지 더해도 모자랄 때만 빠진 것으로 본다
    src_cites, tr_cites = total(done, "cites"), total(tr, "cites")
    src_all, tr_all = src_cites + total(done, "table_cites"), tr_cites + total(tr, "table_cites")
    tr_all += Counter(re.sub(r"\s+", "", t).replace("–", "-")
                      for m in CODE_BLOCK.finditer("\n".join(lines)) for c in CITE.findall(m.group(2)) for t in c.split(","))
    src_all -= total(done, "sub_cites")
    for box, gone, note in ((fail, True, "그 인용이 든 문장이 빠졌는지 확인"),
                            (warn, False, "표·코드 블록·그림의 하위 캡션으로 갔으면 정상, 아니면 문장이 빠진 것")):
        n, shown = deficits(Counter({k: v for k, v in src_cites.items() if (src_all[k] > tr_all[k]) == gone}), tr_cites)
        if n:
            box.append(f"번역본에 모자란 인용 번호 {n}종 ({note}): {shown}")
    n, shown = deficits(total(done, "table_numbers"), total(tr, "table_numbers"))
    if n:
        warn.append(f"표 안 숫자 중 번역본에 모자란 것 {n}종: {shown}")
    n, shown = deficits(total(done, "numbers"), total(tr, "numbers"))
    if n:
        warn.append(f"본문 숫자 중 번역본에 모자란 것 {n}종: {shown}")

    # 3. 절별 분량
    print(f"{'절':<10} {'문단(원문/번역)':>12} {'글자(원문/번역)':>14}  비율")
    for s, d in pairs:
        if left(s, d) or not s["chars"]:
            continue
        ratio = d["chars"] / s["chars"]
        short = ratio < RATIO_MIN
        print(f"{(s['num'] or s['title'])[:10]:<10} {s['paras']:>8}/{d['paras']:<5} {s['chars']:>9}/{d['chars']:<6}  {ratio:.2f}"
              + ("  ← 짧음" if short else ""))
        if d["en"] > 200 and d["ko"] < 0.2 * d["en"]:
            warn.append(f"{s['num'] or s['title']}절에 번역하지 않은 영어 글이 남음 (한글 {d['ko']}자 / 영문자 {d['en']}자)")
        if short:
            warn.append(f"{s['num'] or s['title']}절 번역 분량이 원문의 {ratio:.0%} (글자 수 기준, 보통 {RATIO_MIN:.0%} 이상): 빠진 문장이 없는지 확인")

    # 4. HTML
    out, build_warn = build(folder)
    fail += build_warn
    ok = True
    if math or not todo:   # Chrome을 띄우면 Dock이 깜빡이므로 번역 중간 점검에서는 글자만 대조한다
        ok, msg = katex_check(out)
        if ok:
            print(f"[check] {msg}")
        else:
            (warn if ok is None else fail).append(msg)

    groups = [("누락·오류 (고친다)", fail), ("확인 필요 (PDF로 확인하고, 정상이면 이유를 말한다)", warn),
              ("아직 번역하지 않은 절", [f"{s['title']}  (paper.md L{s['start']}–{s['end']})" for s in todo])]
    for title, items in groups:
        print(f"\n## {title}: {len(items)}건")
        for x in items:
            print(f"  - {x}")
    if fail:
        print("\nresult FIX NEEDED")
        return 1
    if not pairs:
        print("\nresult UNCHECKED (원문 추출본에 절 제목이 없어 빠진 곳을 대조하지 못함. 원문과 직접 견준다)")
        return 3
    if ok is None:
        print("\nresult UNCHECKED (수식 렌더링을 점검하지 못함. 나머지는 이상 없음" + (f", 남은 절 {len(todo)}개)" if todo else ")"))
        return 3
    if todo:
        print(f"\nresult PARTIAL (번역한 절 {len(done)}개는 이상 없음, 남은 절 {len(todo)}개. 위치가 옮겨진 그림·표 때문에 경계에서 숫자 경고가 날 수 있음)")
        return 2
    print("\nresult OK")
    return 0


def main():
    for f in (sys.stdout, sys.stderr):   # Windows의 기본 출력은 한글이나 –를 만나면 멈춘다
        f.reconfigure(encoding="utf-8", errors="replace", newline="\n")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paper", help="논문 폴더 또는 PDF")
    ap.add_argument("--plan", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--math", action="store_true")
    ap.add_argument("--no-open", action="store_true")
    a = ap.parse_args()
    folder, pdf = paper_folder(a.paper)
    check_same_paper(folder, pdf)
    if a.plan:
        return cmd_plan(folder)
    if a.check:
        sys.exit(cmd_check(folder, a.math))
    out, _ = build(folder)
    make_pdf(folder, out)
    if a.no_open:
        return
    if sys.platform == "darwin":
        subprocess.run(["open", str(out)])
    elif sys.platform == "win32":
        os.startfile(out)
    else:   # Linux는 화면이 없을 수 있고 여는 명령도 제각각이라 위치만 알린다
        print(f"[translate] 브라우저로 여세요: {out.resolve()}")


if __name__ == "__main__":
    main()
