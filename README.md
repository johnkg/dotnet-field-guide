# .NET Field Guide

Static explainer site: 38 chapters of intermediate and advanced C# / .NET tips. Every tip has a
plain-language "Why", and the chapters include interactive models of what happens at runtime.

Features: live models, a 3-question quiz per chapter, glossary tooltips (dotted words),
search (`Ctrl K` or `/`), "Mark learned" progress, a level filter and copy-link per tip.

Study tools (buttons under the progress bar): a review quiz of 10 shuffled questions from the
chapters you've studied, a glossary page of every term, a printable cheat sheet (titles fit one
A4 page), and a backup of your progress to copy to another browser.

## Run

Open `index.html` in a browser. No build step, no install.

Or serve the folder locally:

```powershell
python -m http.server 8765 --directory .
```

## Files

- `index.html`: content
- `css/styles.css`: theme tokens (light/dark) and layout
- `js/quizzes.js`: quiz questions per chapter
- `js/app.js`: highlighting, copy buttons, live models, learning tools, glossary, search
- `tools/build-artifact.js`: builds the single-file version for the claude.ai artifact
