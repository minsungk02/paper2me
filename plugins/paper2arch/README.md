# paper2arch

A Claude Code skill that reads a paper PDF and produces **a one-page architecture diagram plus a card for every equation**, as a single HTML file. [한국어](README.ko.md)

- Starts from the paper's main figure and fills in the **tensor shapes** between blocks and the **inside of blocks** such as Transformer layers.
- Every equation has a numbered badge, so you can see **where in the diagram it is computed**. If an equation is not part of the diagram, its card says so.
- Input and output slots show **real images from the same paper**, not empty boxes.
- Every value shows **where it came from**. Claude looks in the paper first, then in the authors' public code, and only then computes or estimates. If a value still cannot be determined, it stays a symbol such as `N×d` instead of a guess.

<table>
  <tr><th width="300">Style</th><th width="700">Where the value came from</th></tr>
  <tr><td><b>Bold blue</b></td><td>stated in the paper</td></tr>
  <tr><td><b>Green monospace</b></td><td>read from the authors' public code; hover to see the file and line</td></tr>
  <tr><td><b>Grey italics</b></td><td>computed or estimated</td></tr>
</table>

[![DETR architecture sheet](../../demo/detr.en.png)](../../demo/detr.en.png)

DETR, made with `/paper2arch ./detr en`, then checked against the paper once more, corrected, and given photos from the paper.

[![Mixtral architecture sheet](../../demo/mixtral.en.png)](../../demo/mixtral.en.png)

Mixtral 8x7B, made with one command and corrected the same way. In the HTML you get, the equation cards come below the diagram. Sources and licenses: [demo/NOTICE](../../demo/NOTICE).

## Requirements

You only need [Claude Code](https://claude.com/claude-code) and [Git](https://git-scm.com/downloads) up front. On the first run Claude checks for the rest and offers to install what is missing. If a command needs an administrator password (for example, installing [Homebrew](https://brew.sh) on a Mac that does not have it), Claude gives it to you to run.

<table>
  <tr><th width="250">Program</th><th width="375">Used for</th><th width="375">Without it</th></tr>
  <tr><td>Python 3.9+</td><td>building the HTML</td><td>does not work</td></tr>
  <tr><td>poppler</td><td>reading PDF pages as images</td><td>does not work</td></tr>
  <tr><td>Chrome or Edge</td><td>checking the finished sheet</td><td>you still get the HTML, unchecked</td></tr>
</table>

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

<table>
  <tr><th width="500">Input</th><th width="500">Result</th></tr>
  <tr><td><code>/paper2arch ./my-paper</code></td><td>in the language you are writing in</td></tr>
  <tr><td><code>/paper2arch ./my-paper en</code></td><td>in English</td></tr>
  <tr><td><code>/paper2arch ./my-paper ko 2</code></td><td>in Korean, based on Figure 2</td></tr>
  <tr><td><code>/paper2arch ./my-paper https://github.com/…</code></td><td>values missing from the paper come from this code</td></tr>
</table>

`./my-paper` is a folder with the PDF in it, or the PDF itself. The results go into its `figures/` folder.

<table>
  <tr><th width="450">File</th><th width="550">What it is</th></tr>
  <tr><td><code>arch-sheet.en.html</code> / <code>arch-sheet.html</code></td><td>the finished sheet (English / Korean), open it in a browser</td></tr>
  <tr><td><code>arch-sheet.en.fig.js</code> / <code>arch-sheet.fig.js</code></td><td>the source of the diagram. To change something, ask Claude</td></tr>
</table>

## Good to know

- If the paper leaves values out, the skill downloads only the source files of the authors' GitHub repository to a temporary folder and **reads them**. It never installs or runs them, and it does not use a repository it cannot confirm is the authors'. An address you pass yourself is used without that check. To skip this, add `don't look at the code`.
- Claude copies equations and numbers from the PDF by reading it, and it can get them wrong. The automatic check only looks at rendering and badges. The content is compared with the paper once more by a second AI that did not make the sheet, but it can still miss things. Check anything important against the page number on the card.
- A full run, including that second look, took 10 minutes and about 5 million tokens (mostly cache reads) for a 13-page paper, and 18 minutes and about 9 million for a 26-page one (Claude Opus 5.5, one run each). Run `/usage` afterwards to see what you used.
- Before you send a sheet to others or publish it, check the paper's license. A sheet contains a drawing based on the paper's figure, and its equations. It may also contain original figures or photos from the paper, and photos can belong to someone other than the authors.
