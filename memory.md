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
- Re-checked 44 older chapters against .NET 10/11 (Dec 2026): 24 fixes, incl. net8.0 → net10.0 after .NET 8 end of support.

## Core chapters (Language, LINQ, Async, Plumbing, Performance, Generators, Channels, EF Core, Build, CLI, Debugging, VB)
- First 12 chapters, each tip with a plain-language Why; fact-checked by subagent.
- Added TryAdd vs Add tip to App plumbing (registration order model); plumbing quiz now has 4 questions.

## Money & dates / SQL safety / Resilience
- Added 3 chapters with 7 live models (double vs decimal, rounding modes, time zones, SQL injection, plan cache, retry jitter, circuit breaker).

## Concurrency
- Added Concurrency & thread safety chapter (4 tips: Interlocked, lock/Lock, ConcurrentDictionary + Lazy, shared state/FrozenDictionary) with race-counter live model.

## Data access
- Added Data access & transactions chapter after SQL safety (5 tips: Dapper procs, transactions/TransactionScope, isolation levels, deadlock retry, rowversion) with isolation-level and rowversion live models.
- Added Audit trails chapter (temporal tables, SaveChanges interceptor, triggers for proc/classic ASP writes) with as-of history model.
- Added Bulk data: SqlBulkCopy & TVPs chapter (TVPs vs comma strings, column mappings, FireTriggers, staging + set-based upsert) with load-race model.

## LINQ
- Expanded from 3 to 10 tips: deferred execution, IQueryable vs IEnumerable, Select/SelectMany, First/Single, lookup vs nested loop, ThenBy, Contains in EF Core.

## Reliability
- Added Exceptions, Memory & GC, Testing chapters with 4 live models.
- Added Messaging & the outbox chapter (dual-write vs outbox model, dead-letter queue).
- Added Calling 3rd-party APIs chapter (typed clients, timeouts, redacted logging, SOAP) with DNS-move model.

## Web APIs
- Added Middleware pipeline, Caching, Configuration layers, Observability chapters with 5 live models.
- Added Security & auth (CSRF/antiforgery model) and API design (offset vs keyset paging model) chapters.
- Added Background jobs chapter (crash/restart model, persisted jobs with leases).
- Added Feature flags (rollout + kill switch model) and API contracts (breaking-change diff model) chapters.
- Added Rate limiting chapter (four-algorithm burst/steady model, 429 + Retry-After, per-instance limits).
- Added Duplicate submits & idempotency chapter (PRG, one-time token, unique constraint + 2601/2627, double-click race model).

## Your stack
- Added Framework → modern .NET, JSON & XML, Regex safety chapters; moved VB.NET notes into this nav group.
- Added WebForms survival (lifecycle + ViewState model) and COM & classic ASP interop (RCW release model) chapters; added VB.NET highlighter (`code.vb`).
- Added Sign-in & session across old and new chapter (classic ASP / Web Forms / Core bridge model, shared keys, remote session).
- Added Refactoring legacy code safely chapter (big change vs small steps model, characterisation tests, seams, shadow mode).
- Added XSLT & XML transforms (default-namespace model, cached transforms, XXE) and Windows services → Worker Service (start/stop timeline model, sc.exe install) chapters.

## Learning tools
- Glossary tooltips (TERMS) and Ctrl+K / "/" search.
- Quiz per chapter (3 questions with why), Mark learned + progress, level filter, hide learned, copy-link and deep links per tip.
- Study tools: review quiz from studied chapters, glossary page, printable cheat sheet, JSON progress backup/restore.
- Learning extras: Start-here path, spaced review (dfg.due), glossary flashcards, New badges (dfg.seen), nav ✓ per finished chapter, j/k/l keys.
- Predict the output drills (js/drills.js, dfg.drills), ☆ Save + Saved tips (dfg.stars, s key, in backup), version timeline from .ver tags.
- Spot the bug (js/bugs.js, dfg.bugs), Old vs new pairs (js/compare.js), progress map, role routes in Start here.
- Notes per tip (dfg.notes, n key, in backup), My mistakes (dfg.miss), Mixed challenge (dfg.best), Fill the blank (js/blanks.js, dfg.blanks), Term match.
- Added 9 blanks + 9 Spot the bug snippets for the v14/v15 chapters; link/anchor audit (scratchpad audit-links.js) came back clean.
- Added Chapter exam (80% pass, map ✓), Daily challenge + streak, Recently read + Continue pill, notes Markdown export, Interview mode, Which is cheaper? (js/fast.js, 9 pairs).
- Added Code lab (js/labs.js): edit code until regex checks pass; Fix it + Make it faster tracks, 10 labs, drafts saved.
- Added 8 more Fix it labs (13 total): race, shared cache, open redirect, record list, semaphore, VB handler, SQL month range, XACT_ABORT.
- Added 8 more Make it faster labs (13 total): one dict lookup, span field, narrow lock, memory cache, ExecuteUpdate, sargable SQL, set-based UPDATE, VB ReDim.
- Code lab: language filter (C#/SQL/VB) and line diff of your code vs the model answer after pass or Show answer.

## Generics & reflection
- Added Generics & reflection chapter (5 tips: constraints, boxing, variance, reflection caching/trimming, default(T)) with reflection cost-bars live model.

## Dependency injection
- Added DI advanced chapter, id `diadv` (keyed services, decorators, factories, captive dependency model, open generics).

## Build & dependencies
- Added Dependencies & supply chain chapter (NuGet Audit, CPM, lock files, source mapping) with dependency-tree audit model.

## Strings & streams
- Added Strings & text (+= vs StringBuilder model) and Streams & files (ReadAllText vs ReadLines memory model) chapters.
- Added Documents & exports chapter (streamed CSV, RFC 4180, CSV injection model, Open XML, zip to response).

## Validation & analyzers
- Added Validation & mapping (first-error vs all-errors model) and Analyzers & code quality (severity ladder model) chapters.
- Added Domain modelling chapter after Validation (swapped-ids model, value objects, Result<T> mapped to ProblemDetails).
