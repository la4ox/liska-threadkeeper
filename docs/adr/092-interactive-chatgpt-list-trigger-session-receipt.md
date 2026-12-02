# ADR-092: Retain one interactive ChatGPT list-trigger receipt in session storage

- Status: Accepted; installed canary observed
- Date: 2026-12-02
- Base main: `5904396f6a0b0a01739d33ae0074b450aa5ac1c7`
- Scope: one separately authorized interactive request-shape observation; no provider request synthesized by Liska, DOM action, response read, scope admission, catalog, baseline or scheduler

## Context

[ADR-090](090-chatgpt-request-grammar-observation.md) accepted one passive
marker-born fetch observer. Its installed run armed successfully but saw no
conversation-family invocation in an inactive root window. [ADR-091](091-chatgpt-public-list-transport-source-audit.md)
then traced the current ordinary list helper to the global `fetch` seam, so a
generic transport observer is not justified.

The same-generation public startup code explains the negative passive window.
The initial authenticated layout can supply `sidebarHistory`; the ordinary
query consumes that first page without calling the client list helper. A later
page-owned pagination path is explicit:

`Show more → onLoadMore → fetchNextConversationPage → QmkR.a7 → fHS7.c → Request.safeGet("/conversations")`

The ordinary Chats query uses `limit=20`, `order="updated"`,
`is_archived=false`, `is_starred=false`, a non-TPP filter and its next offset.
Its next-page predicate depends on the returned offset, limit and total. The UI
may first reveal already loaded rows; when a next page is required, one manual
activation can enter an internal loop of up to five list-helper fetches while
trying to obtain enough new visible rows. That audited branch is not a universal
network-request ceiling.

Exact public assets used for the trigger trace:

| Asset                  | SHA-256                                                            |
| ---------------------- | ------------------------------------------------------------------ |
| `337882.38be049a4e.js` | `66a8aff870bf4425773f70bd4c727a4e948de7eeaf380fb14989ffc38a8fbb33` |
| `955979.b828781341.js` | `7af1e84e9af9ca95ece51a68bcbf78c8b7bffb3b8430b508ee31d79991d5aef0` |
| `155568.084306ebdb.js` | `a0153a5b84080d5f7264899f5cee3f2ddbebaafd4e7732d6856f502096c4556c` |
| `807489.470d7769f5.js` | `12ef7479453a453195f8b92b7c26effbf83c6676b74aedb98c69eed5a2d51f91` |
| `447351.2d5c41ea44.js` | `7b737ba8433934ec6010b1c8741dbe31c34e217ea50fb44c46668d67a48baeb9` |

The source proves conditional causality, not that every authenticated feature
configuration exposes the same control or that one click always makes a fresh
request.

## Why the passive popup cannot host the manual trigger

One installed UI pass started ADR-090's action, then selected its owned
temporary tab to reach the visible history control. That selection closes the
browser popup, so the popup-only result channel disappears. More decisively,
ADR-090's passive worker requires the owned tab to remain inactive: activation
is a terminal navigation mismatch. The worker safely removed the temporary tab,
and no candidate receipt was retained. The run was not repeated.

This is a product/lifecycle mismatch, not evidence that the list helper failed
or that a request was absent. The passive action must remain unchanged as its
accepted negative-evidence tool.

## Decision

Add a separate trusted-click **interactive** action that reuses the exact
marker-born document-start observer and bounded grammar projection but owns a
session-scoped orchestration record.

1. The click freezes and revalidates the selected HTTPS ChatGPT source as the
   passive action does. Before any tab creation, the worker reserves a unique
   versioned run in `chrome.storage.session`. A failed reservation creates
   nothing.
2. The worker creates one inactive marker-born tab and immediately binds its
   exact returned tab/window ID to that run. It proves birth, pins the document
   and waits for the existing observer's `ready` wire.
3. Only after verified readiness may it activate that exact owned tab. This
   intentional activation is valid only for the interactive mode; it does not
   restart the 20-second page or 25-second worker deadlines.
4. The page invites one manual `Show more` activation. Liska neither scrolls nor
   clicks the DOM, reads rendered history, or dispatches a provider request. A
   startup candidate can win before activation, so the result is always the
   **first candidate in this run**, never proof that `Show more` caused it.
5. The unchanged wrapper forwards page calls and freezes at most one bounded
   candidate. It does not block or count later page-owned requests. The honest
   promise is one temporary page, one instructed manual click, zero
   Liska-generated provider requests and at most one retained candidate—not one
   total network request.
6. The worker stages validated terminal evidence, cleans only its owned tab and
   then commits the final session receipt. An observed result is exposed only
   with `cleanup=closed`. Popup destruction cannot erase the committed record.
7. Reopening the popup only reads/reconciles the current run by its exact run ID;
   it never starts, retries, repins or creates. The record remains readable even
   when the currently selected tab is not ChatGPT.

The record has explicit
`reserved → creating → bound → pinned → ready → staged → final` phases plus a
fail-closed `blocked` cleanup state, bounded timestamps and strict validation.
Temporary session-private ownership fields may include run ID, nonce, exact
tab/window ID and pinned document. It never stores source URL/title, account
identity, request headers, raw URL/query values, response data, page content or
chat identifiers. Final state retains only action kind, run identity/timing and
the existing safe request-grammar receipt.

`chrome.storage.session` survives ordinary service-worker suspension but not a
browser restart, extension reload/update/disable or the end of the extension
session. The existing `storage` permission is sufficient; there is no migration
or long-term archive of diagnostic receipts.

## Interruption and ownership

Passive and interactive actions share one single-flight boundary. A module
guard covers the live worker; an unresolved interactive session lease also
blocks starts after worker restart. A completed final record can be replaced
only by another explicit trusted click.

On the next relevant worker wake or popup access, an unfinished run is
reconciled without retry. The worker may remove a tab only when the exact stored
ownership and current safe tab state still agree. It never infers ownership
from an ordinary ChatGPT URL, repins a replacement document or closes the source
tab. A worker death between successful creation and recording the returned ID
is an honest ownership gap: the lease remains blocked until safe absence can be
proved or the extension session ends.

Cleanup after abnormal termination is therefore on the next relevant wake, not
guaranteed exactly at the original deadline. Alarms, persistent restart recovery
and another wake mechanism are outside this slice.

## Non-goals

- no response/header/body inspection and no authenticated scope binding;
- no list dispatch, automatic pagination, DOM action or conversation export;
- no claim that an emitted request is complete, terminal, account-wide or caused
  by the instructed click;
- no catalog, baseline owner, update-discovery adapter, daily scheduler or
  semantic memory;
- no permission, host-access, passive observer or provider-contract expansion.

## Acceptance

- Existing passive behavior and privacy/pass-through tests remain unchanged.
- Reservation failure creates no tab; activation occurs only after verified
  readiness; popup destruction cannot erase a final receipt.
- Candidate-before-activation, timeout/no-click, multiple page-owned calls with
  one retained candidate, navigation/replacement, user tab close, late creation
  and cleanup failure are explicit.
- Invalid/stale session data and stale completions cannot appear as current
  success; reopening never starts or retries.
- Restart reconciliation covers every ownership phase without guessed cleanup,
  repinning or recreation; passive/interactive overlap remains single-flight.
- Mock Chrome/DOM lifecycle tests verify popup response-channel loss, explicit
  read/reopen behavior and seeded restart phases. A native worker-termination
  harness remains open. No authenticated provider run is required for code
  acceptance; one separately recorded installed canary may follow review.

Validate with focused contract/background/popup/architecture tests, service
worker/build gates, TypeScript, lint, formatting, documentation links and the
full suite before an installed canary.

## Implementation evidence

The production slice uses separate strict contract, session, cleanup,
orchestration, route and popup modules. The passive action keeps its marker,
inactive-tab semantics, deadlines and receipt projection; both modes share the
live flight lock, while a persisted unresolved interactive lease also blocks a
passive start after worker restart. Popup initialization performs one read only;
refresh is explicit and neither path polls, creates or retries.

Independent review found and closed three lifecycle defects before commit:

- a synchronous or rejected `tabs.create` is definitive no-tab evidence and now
  finalizes `tab-unavailable` with `cleanup=not-created`; only a never-settled or
  resolved-unusable create retains the honest ownership gap; and
- the pinned MAIN/document read is now the last awaited validation before tab
  activation, followed by the ordinary post-activation pinned poll.
- live cleanup now re-proves the marker birth for every committed target and the
  exact document once pinned; interactive poll/activation/cleanup also reject a
  pending replacement on an already committed root while preserving the initial
  `about:blank → marker` load and passive semantics.

The focused 16-file contract/background/popup/architecture/parity matrix passes
348/348. Production build, TypeScript, platform lint, Prettier and diff checks
pass; repository lint has zero errors and 54 pre-existing warnings. The full
local suite reached 398 passing files / 13,246 passing tests and stopped only on
the baseline-owner harness's exact LF source pin for the intentionally extended
type-only `src/lib/messaging.ts` map. Updating only that verified pin made the
exact harness pass 18/18. Exact-head CI remains the full clean gate.

Residual validation is explicit: restart tests seed every stored phase rather
than terminating a real service worker, and no cross-worker pending storage
write race is physically reproduced. No authenticated provider run followed
implementation; the installed manual canary remains separate.

PR #163's first exact-head CI run completed the tests but reported global
statement coverage `94.95%` below the existing `95%` gate. Production code and
the threshold stayed unchanged. Direct public-contract, session-record,
promise-route and deadline/recovery tests now exercise the previously indirect
fail-closed branches. The five new interactive modules reach 98.25% targeted
statement coverage (282/287); a fresh exact-head CI/review cycle remains
required.

## Installed acceptance

PR #163's replacement exact head `0c3fb4f` passed CI, Code Review and Security
Review without findings and merged into `main` as `373210b`; reviewed-head
ancestry and an empty review-thread set were verified.

The exact merged production build was installed with source/target parity: 67
files, 6,288,193 bytes and aggregate SHA-256
`5d5fcfb1c8d1ae5e31f7d9c963cba88725af60cf9798008f72cd237cf7e3f5a9`.
One trusted interactive run reached marker birth, pinned MAIN, observer ready
and `cleanup=closed`, then preserved one `fetch · ordinary-candidate · GET`
receipt across popup closure/reopen. It retained only the eight allowlisted
query names, occurrence/value-class projections and three false ambiguity
flags; it retained no raw values, content, headers, URL or provider identity.

The candidate preceded any manual `Show more` activation. Acceptance therefore
establishes the installed session-owned lifecycle and one current
first-candidate request grammar, not click causality, response semantics,
account scope or list completeness. The separate names-only response-header
action ended `timed-out`, admitted no scope and cleaned its tab. That result does
not weaken this acceptance and does not prove candidate headers are absent.

Native worker termination and cross-worker pending-write ordering remain test
residuals. The next owner-bound slice must observe scope evidence separately;
this ADR grants no catalog, baseline, update-discovery or scheduler authority.
