# .NET Field Guide

Static explainer site: 53 chapters of intermediate and advanced C# / .NET tips. Every tip has a
plain-language "Why", and the chapters include interactive models of what happens at runtime.

Features: live models, a 3-question quiz per chapter, glossary tooltips (dotted words),
search (`Ctrl K` or `/`), "Mark learned" progress, a level filter and copy-link per tip.

Study tools (buttons under the progress bar): a review quiz of 10 shuffled questions from the
chapters you've studied, a glossary page of every term, a printable cheat sheet (titles fit one
A4 page), and a backup of your progress to copy to another browser. Also: fill the blank, a timed mixed
challenge, term match, My mistakes (everything answered wrong, to retry), a private note per tip
(export as Markdown), a chapter exam (80% passes, ✓ on the map), a daily challenge with a streak,
"Continue" to the last tip read, interview mode (explain a tip, then compare with its Why) and
"Which is cheaper?" (pick the snippet that does less work) and a Code lab: edit real code until
the checks pass, in two tracks, Fix it and Make it faster, filtered by language, then compare your
code with the model answer line by line.

Learning extras: a "Start here" learning path per level, spaced review (wrong quiz answers come
back after 1, 3, 7 and 14 days), flashcards of every glossary term, "New" badges on chapters added
since your last visit, a ✓ in the nav for finished chapters, and keys `j` / `k` (next / previous tip),
`l` (mark learned) and `s` (save). Also: "Predict the output" code drills, a ☆ Save button on every tip
with a Saved tips list, a version timeline of every feature by C# / .NET / EF Core version,
"Spot the bug" (click the wrong line), "Old vs new" (the same task in Web Forms / classic ASP and in
ASP.NET Core, side by side), a progress map of every chapter, and role routes in Start here.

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
- `js/drills.js`: "Predict the output" drills
- `js/bugs.js`: "Spot the bug" snippets
- `js/compare.js`: "Old vs new" pairs
- `js/blanks.js`: "Fill the blank" snippets
- `js/fast.js`: "Which is cheaper?" pairs
- `js/labs.js`: Code lab exercises
- `js/app.js`: highlighting, copy buttons, live models, learning tools, glossary, search
- `tools/build-artifact.js`: builds the single-file version for the claude.ai artifact
