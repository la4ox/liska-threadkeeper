# ADR-090: Observe one ChatGPT conversation-family fetch request shape

Status: implemented; one installed fetch-only negative observation is recorded
below, with no candidate request shape or scope admitted.

## Context

[ADR-089](089-chatgpt-list-scope-schema-observation.md) asks about header names
on the response to a narrow, prespecified ordinary-list request. It cannot say
whether the page issued any fetch to the known conversation family when that
response was not observed. This action asks the smaller, different question without
weakening the response gate or trying to discover renamed endpoints.

## Decision

- A separate trusted-click Archive Tools action snapshots the active HTTPS
  ChatGPT tab and sends an exact own-data envelope to the extension worker.
  The worker rechecks tab ID, window ID and exact URL before creating one inactive
  disposable root tab. It does not read or mutate the source document.
- The root marker is `#liska-chatgpt-request-grammar=<nonce>`. The production
  classic MAIN loader arms that observer synchronously, and returns before the
  legacy import. The existing Dots ordering, host access and permissions do not
  change. The existing top-frame ISOLATED classic document-start witness also
  seals a distinct grammar latch; the scope-schema latch is not authorization
  for grammar. A later hash at a bare-root-born document is not birth proof.
  The async development entry neither arms grammar nor issues that proof.
- The worker reads MAIN only in the browser document ID from that single birth
  verification. It never repins and never transfers a page object. A read returns
  a bounded primitive which the extension validates; the page cannot supply
  worker milestones. These observations are not a defense against every
  preexisting modification of MAIN by other page code.
- The wrapper uses the captured original fetch exactly once with the original
  receiver and arguments. It returns the identical promise or rethrows the
  identical synchronous exception. It installs no handlers on the returned
  value, reads no response, and never creates a request. It restores the exact
  prior fetch property only if the current own data property still holds that
  wrapper. The page deadline is 20 seconds; the worker deadline is 25 seconds.
- A candidate is same-origin HTTPS, with no credentials or literal fragment,
  at most 4,096 input URL characters and at most eight raw path segments. The
  last raw path segment must be the literal `conversations`. Strings, native
  URL and native Request are supported without coercion; relative strings are
  interpreted against the disposable root. URL/Request objects already carry
  browser-serialized URLs. Exact `/backend-api/conversations` projects to
  `ordinary-candidate`; exact `/backend-api/gizmos/{opaque}/conversations`
  projects to `gizmo-candidate`; the other qualifying paths all project to
  `masked-conversations-candidate`. No raw paths or opaque parts cross the
  boundary. This is the first candidate, including non-GET or inconvenient
  query shapes, and is observed only after the original invocation returns
  normally. Method is only `GET`, `other` or `unavailable`.
- Raw search is bounded to 4,096 characters and 16 pairs. The independent
  allowlist is `offset`, `limit`, `order`, `is_archived`, `is_starred`,
  `hide_snorlax`, `exclude_conversation_origin`, `expand`,
  `conversation_origin`, `owned_only`. A bare allowed name counts as an empty
  value; empty name/pair, unsupported input, or an applicable cap stops
  atomically. Known names are sorted and project `one` or `multiple` with
  deduplicated, sorted classes: `empty`, `boolean-token` (raw `true` or
  `false`), `unsigned-decimal` (ASCII digits) or `other`. A literal `%` or
  `+` in a raw name or known value sets the ambiguity flag without decoding.
  Unknown-name values are skipped, not classified, and unknown names only
  contribute one aggregate Boolean. No raw values, lengths, excerpts or
  hashes are returned. Request headers, credentials, bodies, DOM, storage and
  response objects are not inspected.

## Receipt and limits

Every terminal worker receipt contains `birthVerified`, `mainReaderReached`,
and `observerReady`. The middle flag requires one valid Chrome top-frame
entry from the pinned document; the final flag requires a valid ready wire or
terminal result from an armed observer. An early missing MAIN reader is polled
within the existing deadline because ISOLATED can run first. A reader still
missing at the worker deadline is distinct from a worker timeout, invalid
wire, unavailable hook, navigation change, or document replacement. An
observer's page timeout means only that this hook in this document and time
window saw no qualifying invocation.

Cleanup is `not-created` before any creation attempt, `closed` only after
confirmed removal, `failed` when cleanup cannot be confirmed, and
`late-pending` when the create promise has not settled at the worker deadline.
The latter keeps single-flight ownership until the one late creation (and its
owned removal, if a safe ID arrives) settles. There is no retry, alternate
endpoint or alternate tab. A cleanup failure is not shown as an observed result.

The popup result is transient, with `transport: 'fetch'`,
`scopeBinding: 'unresolved'` and `probeDispatchCount: 0`. It is candidate
request-shape evidence, not a confirmed list, response-schema observation or
scope admission. It does not persist data, traverse pages or enter catalog,
update discovery or scheduled work.

## Installed observation — 2026-12-02

The 67-file candidate was installed into Comet's exact unpacked Liska directory
through a no-link stream stage. Source and installed inventories matched
6,269,045 bytes and aggregate SHA-256
`748b0f06e5fd89342b038c4c2fd20afa5cb0f39e1b540ef07676250bd26100be`.
The previous installed aggregate
`7204ec707e6f5749650eb1a635a2c5a110aa77a0a1b38c060549372384a50783`
remains in rollback
`liska-rollback-manual-20261201T204405902Z-754b4032b93f4ab8be0d5f4a4d2777f6`.
Only Liska was reloaded.

One trusted click from the authenticated ChatGPT root opened one inactive
disposable tab. The terminal receipt was `page-timeout` with
`birthVerified=true`, `mainReaderReached=true`, `observerReady=true` and
`cleanup=closed`. No candidate shape was returned and the temporary tab was
absent afterwards. The run was not retried and no other observer was started.

This proves that the installed fetch observer was armed in a marker-born
document opened from the authenticated source-tab context and saw no qualifying
same-origin fetch whose final raw path segment was literal `conversations`
during that one window. It does not
prove that ChatGPT made no list request or that the route is absent: XHR,
another path or realm, worker traffic, server-rendered/hydrated data and other
cache/application behavior remain unobserved. No query grammar was established,
so ADR-089's exact response gate must not be relaxed from this receipt.
