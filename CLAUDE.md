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
| `index.html` | All content: hero, sticky chapter nav, 12 `<section class="sec">` chapters, each tip an `<article class="tip">` |
| `css/styles.css` | Base reset, theme tokens (light + dark), layout, one CSS block per live model |
| `js/app.js` | One IIFE: C#/XML highlighter, copy buttons, `seg()` toggle helper, one block per live model, nav highlight |

No build step, no dependencies. Only external resource is Google Fonts (with system fallbacks).
Open `index.html` directly in a browser.

## Content rules (staple)

- **Every tip, command and trick gets a plain-language "Why".** Use `<p class="why"><b>Why</b>…</p>`
  after the tip's lead paragraph, or `<span class="wy"><b>Why</b>…</span>` inside a list item.
  CLI commands get theirs in the `WHY` map in `js/app.js` (keyed by the exact command string).
  Explain the concrete consequence (crash, slow, leak, extra round trip) in beginner terms.
- Add a version tag `<span class="ver">C# 12</span>` where a feature arrived.
- Fact-check new claims and code samples before adding (a fresh-eye subagent review worked well).
- Terminal output and timings are illustrative — keep the "sample" labels.

## Code samples

- Write samples inside `<pre><code class="cs">` (C#) or `<code class="xml">`. The JS highlights them at load.
- Escape `<` as `&lt;` and `&` as `&amp;` inside the HTML (generics like `Task&lt;T&gt;`).
- Copy buttons are added automatically to every `<pre>`.

## Design

- Tokens live at the top of `css/styles.css` on `:root`, redefined in both dark blocks
  (`prefers-color-scheme` guarded by `:not([data-theme="light"])`, and `[data-theme="dark"]`).
  Never use a literal colour in a component rule.
- Fonts: Bricolage Grotesque (display), IBM Plex Sans (body), JetBrains Mono (code).
- Must work at ~400px phone width; respect `prefers-reduced-motion` (the `sleep()` helper returns instantly).

## Republishing the artifact

The artifact is a single file. To update it, inline `css/styles.css` into a `<style>` block and
`js/app.js` into a `<script>` block, drop the doctype/html/head/body wrapper, and publish to the
URL above.

### Before starting work here

- Read this `CLAUDE.md` first for project context.
- In `memory.md`, read the `##` headers only. If the area being worked on already has a header, read its bullets; if not, don't read further.
