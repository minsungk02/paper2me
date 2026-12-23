# paper2arch

A Claude Code skill that reads a paper PDF and produces **a one-page architecture diagram plus a card for every equation**, as a single HTML file. [한국어](README.ko.md)

- Starts from the paper's main figure and fills in the **tensor shapes** between blocks and the **inside of blocks** such as Transformer layers.
- Every equation has a numbered badge, so you can see **where in the diagram it is computed**. If an equation is not part of the diagram, its card says so.
- Input and output slots show **real images from the same paper**, not empty boxes.
- Shapes stated in the paper, or computed from its numbers, are blue. Estimated shapes are grey italics. If a sheet takes numbers from the public code, it says so.

[![DETR architecture sheet](../../demo/detr.en.png)](../../demo/detr.en.png)

DETR, made with `/paper2arch ./detr en`, then checked against the paper once more, corrected, and given photos from the paper.

[![Mixtral architecture sheet](../../demo/mixtral.en.png)](../../demo/mixtral.en.png)

Mixtral 8x7B, made with one command and corrected the same way. In the HTML you get, the equation cards come below the diagram. Sources and licenses: [demo/NOTICE](../../demo/NOTICE).

## Requirements

You only need [Claude Code](https://claude.com/claude-code) and [Git](https://git-scm.com/downloads) up front. On the first run Claude checks for the rest and offers to install what is missing. If a command needs an administrator password (for example, installing [Homebrew](https://brew.sh) on a Mac that does not have it), Claude gives it to you to run.

| Program | Used for | Without it |
|---|---|---|
| Python 3.9+ | building the HTML | does not work |
| poppler | reading PDF pages as images | does not work |
| Chrome or Edge | checking the finished sheet | you still get the HTML, unchecked |

Works on macOS, Windows and Linux. On macOS it has been used on real papers from start to finish. On Windows and Linux the scripts pass automated tests on GitHub's machines (Windows Server 2025, Ubuntu 24.04), but a full run with Claude Code on a personal PC has not been tested yet. The HTML needs an internet connection to render equations (KaTeX CDN).

## Install

Run these two commands inside Claude Code, one at a time.

```
/plugin marketplace add minsungk02/paper2me
```
```
/plugin install paper2arch@paper2me
```

To get a new version later, run `claude plugin update paper2arch@paper2me` in a terminal and restart Claude Code.

## Use

| Input | Result |
|---|---|
| `/paper2arch ./my-paper` | in the language you are writing in |
| `/paper2arch ./my-paper en` | in English |
| `/paper2arch ./my-paper ko 2` | in Korean, based on Figure 2 |

`./my-paper` is a folder with the PDF in it, or the PDF itself. The results go into its `figures/` folder.

| File | What it is |
|---|---|
| `arch-sheet.en.html` / `arch-sheet.html` | the finished sheet (English / Korean), open it in a browser |
| `arch-sheet.en.fig.js` / `arch-sheet.fig.js` | the source of the diagram. To change something, ask Claude |

## Good to know

- Claude copies equations and numbers from the PDF by reading it, and it can get them wrong. The automatic check only looks at rendering and badges. The content is compared with the paper once more by a second AI that did not make the sheet, but it can still miss things. Check anything important against the page number on the card.
- A full run, including that second look, took 7 minutes and about 2.5 US dollars at API list price for a 13-page paper, and 14 minutes and about 4.1 dollars for a 26-page one (Claude Opus 5.5, one run each). On a subscription it counts toward your usage limit instead. Run `/usage` afterwards to see what you used.
- Before publishing a sheet you made, check the paper's license. A sheet contains a drawing based on the paper's figure, and its equations. It may also contain original figures or photos from the paper, and photos can belong to someone other than the authors.
