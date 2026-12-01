# .NET Field Guide

Static explainer site: 25 chapters of intermediate and advanced C# / .NET tips. Every tip has a
plain-language "Why", and the chapters include interactive models of what happens at runtime.

Features: live models, a 3-question quiz per chapter, glossary tooltips (dotted words),
search (`Ctrl K` or `/`), "Mark learned" progress, a level filter and copy-link per tip.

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
