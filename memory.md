# .NET Field Guide — Change Memory

Running log of changes made in this project, grouped by page/area.

Format:
- Each page/area (chapter) is a `##` header.
- Each change is a bullet: short summary. Personal project, so no Jira ticket number.

---

<!-- New entries go below. Example:

## Async
- Added SemaphoreSlim live model.

-->

## Site setup
- Split the single-file artifact into index.html, css/styles.css, js/app.js; added tools/build-artifact.js to rebuild the artifact.
- Build script inlines every local js/ script in page order (quizzes.js before app.js).

## Core chapters (Language, LINQ, Async, Plumbing, Performance, Generators, Channels, EF Core, Build, CLI, Debugging, VB)
- First 12 chapters, each tip with a plain-language Why; fact-checked by subagent.

## Money & dates / SQL safety / Resilience
- Added 3 chapters with 7 live models (double vs decimal, rounding modes, time zones, SQL injection, plan cache, retry jitter, circuit breaker).

## Concurrency
- Added Concurrency & thread safety chapter (4 tips: Interlocked, lock/Lock, ConcurrentDictionary + Lazy, shared state/FrozenDictionary) with race-counter live model.

## Data access
- Added Data access & transactions chapter after SQL safety (5 tips: Dapper procs, transactions/TransactionScope, isolation levels, deadlock retry, rowversion) with isolation-level and rowversion live models.

## LINQ
- Expanded from 3 to 10 tips: deferred execution, IQueryable vs IEnumerable, Select/SelectMany, First/Single, lookup vs nested loop, ThenBy, Contains in EF Core.

## Reliability
- Added Exceptions, Memory & GC, Testing chapters with 4 live models.
- Added Messaging & the outbox chapter (dual-write vs outbox model, dead-letter queue).

## Web APIs
- Added Middleware pipeline, Caching, Configuration layers, Observability chapters with 5 live models.
- Added Security & auth (CSRF/antiforgery model) and API design (offset vs keyset paging model) chapters.
- Added Background jobs chapter (crash/restart model, persisted jobs with leases).

## Your stack
- Added Framework → modern .NET, JSON & XML, Regex safety chapters; moved VB.NET notes into this nav group.
- Added WebForms survival (lifecycle + ViewState model) and COM & classic ASP interop (RCW release model) chapters; added VB.NET highlighter (`code.vb`).

## Learning tools
- Glossary tooltips (TERMS) and Ctrl+K / "/" search.
- Quiz per chapter (3 questions with why), Mark learned + progress, level filter, hide learned, copy-link and deep links per tip.
- Study tools: review quiz from studied chapters, glossary page, printable cheat sheet, JSON progress backup/restore.
- Learning extras: Start-here path, spaced review (dfg.due), glossary flashcards, New badges (dfg.seen), nav ✓ per finished chapter, j/k/l keys.

## Generics & reflection
- Added Generics & reflection chapter (5 tips: constraints, boxing, variance, reflection caching/trimming, default(T)) with reflection cost-bars live model.

## Strings & streams
- Added Strings & text (+= vs StringBuilder model) and Streams & files (ReadAllText vs ReadLines memory model) chapters.

## Validation & analyzers
- Added Validation & mapping (first-error vs all-errors model) and Analyzers & code quality (severity ladder model) chapters.
