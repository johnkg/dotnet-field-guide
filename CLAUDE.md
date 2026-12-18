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
| `index.html` | All content: hero, sticky chapter nav (search button + 6 groups: Intermediate, Advanced, Reliability, Web APIs, Your stack, Toolbox), 40 `<section class="sec">` chapters, each tip an `<article class="tip">` |
| `css/styles.css` | Base reset, theme tokens (light + dark), layout, one CSS block per live model, search overlay, glossary tooltip, study bar, quiz |
| `js/quizzes.js` | `QUIZ['<section id>'] = [{ q, options[4], answer, why }]`, 3 questions per chapter. Loaded before `app.js` |
| `js/app.js` | One IIFE: C#/VB/XML/SQL highlighters, copy buttons, `seg()` toggle helper, one block per live model, learning tools (tip ids, learned, level filter, links, quizzes), glossary (`TERMS`, exposed as `window.DFG_TERMS`), search, study tools (start-here path, review quiz, spaced review, flashcards, glossary page, cheat sheet, backup, what's new badges), j/k/l keys, nav highlight |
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
- Learner state lives in `localStorage` keys `dfg.learned`, `dfg.quiz`, `dfg.level`, `dfg.hideLearned`, `dfg.due` (spaced review: `{"sec:i": {step, at}}`), `dfg.seen` (chapter ids already seen, for New badges) (per browser only).
  Backup covers `learned` + `quiz` only. Quiz answers fire `dfg:answer` (`{key, ok}`), which spaced review listens to.
  The Backup tool exports/imports `learned` + `quiz` as JSON (`app: 'dotnet-field-guide'`), then fires `dfg:restore` so the page repaints.
- New chapters get a New badge automatically once `dfg.seen` exists. `LATEST` in the study-tools block only seeds browsers that predate the badges; leave it alone.
- Study tools read the page itself: the cheat sheet takes each tip's `<h3>` and the first sentence of its Why,
  and the review quiz uses `QUIZ`. New chapters need no extra wiring.
- Prefix ids and CSS classes of a new live model with the chapter's short prefix (e.g. `ex-`, `mw-`) to avoid clashes.
- Add a version tag `<span class="ver">C# 12</span>` where a feature arrived.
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
