# CLAUDE.md — .NET Field Guide

## Scope note

This is a **personal learning project**, unrelated to `los-web` / `los-db`.

The conventions in `Claude/Code/CLAUDE.md` (ticket numbers like `[7139]`, the
`JKG DD/MM/YYYY - AFG-xxxx` changelog format, "always ask for the Jira ticket number")
are for the work codebase and **do not apply here**. There is no Jira ticket behind
these changes. Write normal comments and don't ask for ticket numbers in this folder.

## What it is

A static explainer site of intermediate and advanced C# / .NET tips, with interactive
"Live model" panels (switch arms, async timeline, DI lifetimes, Span vs Substring,
channels, EF Core SQL log, terminal playback, etc.).

Published copy: https://claude.ai/artifact/18eZoTTXh1uZUREK398YQG (private artifact).

## Structure

| File | Holds |
|---|---|
| `index.html` | All content: hero, sticky chapter nav (search button + 6 groups: Intermediate, Advanced, Reliability, Web APIs, Your stack, Toolbox), 53 `<section class="sec">` chapters, each tip an `<article class="tip">` |
| `css/styles.css` | Base reset, theme tokens (light + dark), layout, one CSS block per live model, search overlay, glossary tooltip, study bar, quiz |
| `js/quizzes.js` | `QUIZ['<section id>'] = [{ q, options[4], answer, why }]`, 3 questions per chapter. Loaded before `app.js` |
| `js/drills.js` | `DRILLS = [{ id, sec, lang, code, q?, options[4], answer, why }]` for "Predict the output". Run every snippet (`dotnet run file.cs`) before adding it, in a scratch folder whose `NuGet.config` clears all sources (the user-level config points at a private feed); keep ids stable |
| `js/bugs.js` | `BUGS = [{ id, sec, lang, title, code, bug (1-based line), fix, why }]` for "Spot the bug". Exactly one wrong line per snippet; no second line that also looks guilty. Verify the same way as drills; keep ids stable |
| `js/compare.js` | `PAIRS = [{ id, sec, title, old: {lang, label, code}, neu: {lang, label, code}, why }]` for "Old vs new": Web Forms / classic ASP vs ASP.NET Core. Must agree with the linked chapter |
| `js/blanks.js` | `BLANKS = window.BLANKS = [{ id, sec, lang, title, code (one `___`), answers[], hint, why }]` for "Fill the blank". List every correct spelling in `answers` (C# matched exactly, VB/SQL case-insensitively). Verify the same way as drills; keep ids stable |
| `js/fast.js` | `FAST = window.FAST = [{ id, sec, lang, title, a, b, answer ('a'\|'b'), why }]` for "Which is cheaper?". Both snippets must give the same result; vary which letter is right; keep ids stable |
| `js/labs.js` | `LABS = window.LABS = [{ id, track ('fix'\|'speed'), sec, lang, title, task, code, must[{re, flags, msg}], mustNot[], hints[], solution, alts[], why }]` for "Code lab". Checks are regexes run in the browser, so make them tolerant of names and spacing; the starting code must fail one, `solution` and every `alts` entry must pass all. Run start and solution as file-based apps; keep ids stable |
| `js/app.js` | One IIFE: C#/VB/XML/SQL highlighters, copy buttons, `seg()` toggle helper, one block per live model, learning tools (tip ids, learned, level filter, links, quizzes), glossary (`TERMS`, exposed as `window.DFG_TERMS`), search, study tools (start-here paths by level or role (`ROLES`: chapter ids per route), progress map, review quiz, spaced review, predict-the-output drills, spot the bug, fill the blank, mixed challenge (shared round engine for quiz/drill/bug/blank items), my mistakes, term match, chapter exam, daily challenge, recently read + Continue pill, interview mode, which is cheaper, code lab (fix it / make it faster, language filter, line diff of yours vs the model answer), old vs new, flashcards, saved tips and notes (with Markdown export), glossary page, version timeline, cheat sheet, backup, what's new badges), j/k/l/s/n keys, nav highlight |
| `tools/build-artifact.js` | Inlines css + js into one file for the claude.ai artifact |

No build step, no dependencies. Only external resource is Google Fonts (with system fallbacks).
Open `index.html` directly in a browser.

## Content rules (staple)

- **Every tip, command and trick gets a plain-language "Why".** Use `<p class="why"><b>Why</b>…</p>`
  after the tip's lead paragraph, or `<span class="wy"><b>Why</b>…</span>` inside a list item.
  CLI commands get theirs in the `WHY` map in `js/app.js` (keyed by the exact command string).
  Explain the concrete consequence (crash, slow, leak, extra round trip) in beginner terms.
- New jargon in prose? Add it to the `TERMS` array in `js/app.js` (`[label, regex, plain definition]`).
  The first use per chapter gets a dotted underline + tooltip automatically.
- Every tip needs an `<h3>`: search, "Mark learned" and copy-link use it to build the tip id
  (`tip-<section>-<title slug>`). Renaming a tip changes its id, which resets its learned state and breaks shared links.
- Every chapter gets 3 quiz questions in `js/quizzes.js`, each with a `why`. Vary the correct index. Exception: `plumbing` has 4 (TryAdd). Add new questions at the end of an array: spaced review keys are `sec:index`.
- Chapter badge (`lvl int` / `lvl adv` / `lvl tool`) drives the level filter; Toolbox chapters always show.
- Learner state lives in `localStorage` keys `dfg.learned`, `dfg.quiz`, `dfg.level`, `dfg.hideLearned`, `dfg.due` (spaced review: `{"sec:i": {step, at}}`), `dfg.seen` (chapter ids already seen, for New badges), `dfg.stars` (saved tip ids), `dfg.drills` (`{id: 1}` solved drills), `dfg.bugs` (`{id: 1}` solved spot-the-bug snippets), `dfg.blanks` (`{id: 1}` solved blanks), `dfg.notes` (`{tipId: text}` private notes), `dfg.miss` (`{"quiz:sec:i"|"drill:id"|"bug:id"|"blank:id": ts}` wrong and not yet right; seeded once from wrong `dfg.quiz` answers), `dfg.best` (mixed challenge best `{score, of, ms}`), `dfg.exam` (`{sec: {score, of, at}}` passed exams, ✓ on the map), `dfg.daily` (`{last: 'YYYY-MM-DD', streak, ok}`), `dfg.recent` (last 5 tip ids read), `dfg.fast` (`{id: 1}` solved which-is-cheaper pairs), `dfg.labs` (`{id: 1}` solved code labs), `dfg.labdraft` (`{id: code}` unsaved lab edits) (per browser only).
  Backup covers `learned`, `quiz`, `stars` and `notes`. Reset progress clears learned, quiz, due, drills, bugs, blanks, mistakes, exams, which-is-cheaper, code labs and lab drafts, not saved tips, notes, the daily streak, recently read or the mixed-challenge best. The progress map averages tips learned, quiz right and the chapter's drills + bugs + code labs solved. Quiz answers fire `dfg:answer` (`{key, ok}`), which spaced review and My mistakes listen to.
  The Backup tool exports/imports `learned`, `quiz`, `stars` and `notes` as JSON (`stars` and `notes` optional on import; merge keeps your own note when both have one) (`app: 'dotnet-field-guide'`), then fires `dfg:restore` so the page repaints.
- New chapters get a New badge automatically once `dfg.seen` exists. `LATEST` in the study-tools block only seeds browsers that predate the badges; leave it alone.
- Study tools read the page itself: the cheat sheet takes each tip's `<h3>` and the first sentence of its Why,
  and the review quiz uses `QUIZ`. New chapters need no extra wiring.
- Prefix ids and CSS classes of a new live model with the chapter's short prefix (e.g. `ex-`, `mw-`) to avoid clashes. Check a new chapter id against every existing `id=` too (`di` is the plumbing model, so DI advanced is `diadv`).
- Add a version tag `<span class="ver">C# 12</span>` where a feature arrived. The version timeline parses these: `C# n`, `.NET n`, `.NET Core n`, `.NET Framework n`, `EF Core n`; text before a version becomes its label, parts split on ` · `.
- Fact-check new claims and code samples before adding (a fresh-eye subagent review worked well).
- Terminal output and timings are illustrative — keep the "sample" labels.

## Code samples

- Write samples inside `<pre><code class="cs">` (C#), `class="vb"` (VB.NET), `class="sql"` (T-SQL) or `class="xml"`. The JS highlights them at load.
- Publishing refuses a literal U+FFFD (�): write `&#xFFFD;` in the HTML.
- Escape `<` as `&lt;` and `&` as `&amp;` inside the HTML (generics like `Task&lt;T&gt;`).
- Copy buttons are added automatically to every `<pre>`.

## Design

- Tokens live at the top of `css/styles.css` on `:root`, redefined in both dark blocks
  (`prefers-color-scheme` guarded by `:not([data-theme="light"])`, and `[data-theme="dark"]`).
  Never use a literal colour in a component rule. Exception: the cheat sheet's `@media print` block prints black on white.
- Fonts: Bricolage Grotesque (display), IBM Plex Sans (body), JetBrains Mono (code).
- Must work at ~400px phone width; respect `prefers-reduced-motion` (the `sleep()` helper returns instantly).

## Republishing the artifact

The folder is the master copy. The artifact is a single file built from it:

```powershell
node tools/build-artifact.js
```

Output: `dist/dotnet-field-guide.artifact.html` (or pass a path). Publish it to the URL above.

### Before starting work here

- Read this `CLAUDE.md` first for project context.
- In `memory.md`, read the `##` headers only. If the area being worked on already has a header, read its bullets; if not, don't read further.
