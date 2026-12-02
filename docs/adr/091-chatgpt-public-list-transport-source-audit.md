# ADR-091: Keep the ChatGPT list hypothesis on global fetch

- Status: Accepted evidence checkpoint; documentation only
- Date: 2026-12-02
- Base main: `ba1e69ee03bc805691b595073a0b87b9bebd9ee3`
- Scope: installed AI Exporter 4.6.3 and unauthenticated public ChatGPT source; no private page, request, response, cookie, header value, storage or provider dispatch

## Context

[ADR-090](090-chatgpt-request-grammar-observation.md) records one fully armed
20-second observer window in a marker-born ChatGPT root document. It saw no
same-origin page `fetch` whose final raw path segment was literal
`conversations`. That receipt did not distinguish a different transport from a
page that simply made no list call during the window.

This checkpoint asks only whether two current source sets justify another
transport observer:

1. the exact locally installed AI Exporter version previously associated with
   ChatGPT Network entries; and
2. the public, unauthenticated ChatGPT startup code that contains the current
   ordinary conversation-list caller.

The audit read no authenticated browser profile or private page. Public assets
were fetched without cookies, with an 8 MiB per-file and 64 MiB total cap, no
retry and no persisted response body. The root returned 30 startup JavaScript
assets totalling 20,879,376 bytes. Only bounded source excerpts, byte counts and
SHA-256 provenance were retained.

## Installed AI Exporter 4.6.3

The exact installed Manifest V3 extension does not enumerate ChatGPT account
history. Its ChatGPT export path requests the currently selected conversation
through singular `/backend-api/conversation/${id}` code. Its injected ChatGPT
hook observes matching `/backend-api/` calls to cache authorization and selected
header values and uses fetch only for that provider (`enableXHR=false`); its
ChatGPT callback constructs or dispatches no list request, and the wrapper
forwards the original call. No shipped ChatGPT source contains a
`/backend-api/conversations` constructor, a list-query constructor, Next data
reader, PerformanceObserver, service-worker list bridge or ChatGPT history
enumerator.

AI Exporter can therefore export one open conversation without proving how
ChatGPT loads its sidebar or account list. DevTools attribution to its
pass-through wrapper is not request authorship.

Safe exact-byte provenance for the local audit:

| Artifact                           |     Bytes | SHA-256                                                            |
| ---------------------------------- | --------: | ------------------------------------------------------------------ |
| `manifest.json`                    |     5,086 | `b3c182ea0bb74e6f6d4de9c4e4b35ab4cec952027e979167adef586b311449cb` |
| `inject-web.js`                    |    20,875 | `3f1d2508a745390877eba7375aae85b1ef08349c493e853206d06129f225af17` |
| `content-scripts/start.js`         |   332,467 | `014af98a38d539631eb71fb963e7ccd51e922b0bd43273a34dbd199a4317c98a` |
| `content-scripts/content.js`       | 2,337,207 | `944cacd0ef6da08cdeee9d2adbeaae75fd143ccc8423aad8fcd4f25eb9fa6114` |
| `background.js`                    |   567,889 | `e4e61e27632e3ce1a11d992552872c65207b7fc4a78e3e5d8a22ff8b8c7d02e0` |
| `chunks/dCtS7_y1.js`               |   397,795 | `52e1c88391fbbf83dba62907e2876435c1748b31da078c4f32d760f87d003f27` |
| `chunks/a6B1RFwv.js`               |     4,384 | `adfaa246d7151ba2ef1fbf002d3a858a961aa0188028ed9dbfde139de7b06f76` |
| `rules/request_modifier_rule.json` |     4,095 | `afb3752092c746cf65eba2ad33225b470444aa0eef5ce8db09bf9dfea8a118e9` |

The local absolute install path and extension identifier are intentionally not
repository evidence.

## Public ChatGPT list caller

The unauthenticated public startup asset `337882.38be049a4e.js` contains one
ordinary list helper in module `fHS7`:

- `Request.safeGet("/conversations", ...)`;
- query fields `conversation_origin`, `exclude_conversation_origin`, `expand`,
  `hide_snorlax`, `is_archived`, `is_starred`, `limit`, `order` and `offset`;
- local defaults `expand=false`, `limit=20` and `offset=0` when callers omit
  them; and
- result filtering that retains items with a string `id`.

This source establishes the helper's relative route and parameter vocabulary,
not an authenticated request instance, caller-selected values, response shape,
scope, pagination termination or permission to dispatch it.

The request chain was traced through the second exact public asset rather than
inferred from a familiar route name:

`fHS7 → Kwur.Request → kK7d → GDNt → KthI → urKg.bV → y3uJ.a → maGL.c → fetch`

At zero-based UTF-8 byte offset 1,230,651, `urKg` binds
`bv=c("y3uJ")`. Its initial and auth-retry paths call `bv.a`. Module `y3uJ`
passes the bare global `fetch` into `maGL.c`; that diagnostics wrapper calls the
supplied function as `fetch(url, init)`. Its alternate diagnostic URL branch is
POST-only, so the known GET list caller takes the ordinary dispatch. No scoped
module in this chain selects XMLHttpRequest, `sendBeacon`, worker messaging or
a native bridge.

Public exact-byte provenance:

| Artifact                           |     Bytes | SHA-256                                                            |
| ---------------------------------- | --------: | ------------------------------------------------------------------ |
| unauthenticated root HTML          |   781,299 | `a33db06fe9ea79c8de0da534dbeea4fe50946ef4225862951def9ae7f372bd06` |
| `337882.38be049a4e.js` list helper | 1,775,992 | `66a8aff870bf4425773f70bd4c727a4e948de7eeaf380fb14989ffc38a8fbb33` |
| `878089.58adc18e67.js` transport   | 1,730,545 | `4fcc603cc32e775fec6a8c3330cbe3c1cb33e3b1aae9faf6faac8e413d973145` |

## Decision

Do not add XHR, service-worker, native-bridge or generic network capture for the
ordinary current list hypothesis. The current public implementation routes that
caller through the global `fetch` seam which ADR-090 wrapped at document start.

Taken together, the source audit and installed negative observation say only
that no qualifying ordinary list invocation reached that wrapper during the one
inactive root window. They do not choose among server-rendered or hydrated
initial data, application cache, a caller that was not triggered, a later page
replacement of `window.fetch`, or authenticated-build drift. Static public code
also cannot prove that an installed service worker did not intercept the request
after `fetch` was called.

The next narrow experiment should first identify one real page-owned action or
data-layer state transition that is expected to invoke `fHS7`—for example a
bounded history pagination or explicit archive/filter transition. Arm before
that action, retain the existing first-candidate grammar projection and count
the provider request. Do not synthesize `/conversations`, scrape rendered
history, inspect arbitrary URLs or repeat a passive root wait.

No account scope, list response, catalog entry, baseline, update-discovery
adapter or scheduler authority is admitted by this checkpoint.

## Validation

- Local receipt `LISKA-AI-EXPORTER-463-SOURCE-AUDIT-20261202`; visibility:
  local-only; safe code behavior and exact-byte provenance only.
- Local receipt `LISKA-CHATGPT-PUBLIC-LIST-TRANSPORT-AUDIT-20261202`;
  visibility: repository-safe public code behavior and byte provenance only.
- [ITH-007](../idea-threads/ITH-007-update-driven-backup-and-memory.md) preserves
  the evidence, rejected transport broadening, and next trigger.

Validate this documentation-only slice with Idea-Threads validation,
documentation-link tests, changed-document Prettier and `git diff --check`. No
production source, test, package, generated artifact or extension behavior
changes here.
