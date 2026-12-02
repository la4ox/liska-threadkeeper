# ADR-093: Observe ChatGPT list response-header names in a session-owned run

- Status: Accepted; installed observation stopped safely
- Date: 2026-12-02
- Base main: `57756a81208ca66cfbce01b123360536c11cc302`
- Scope: one separately authorized interactive observation of response-header names; no scope admission, catalog, baseline, update-discovery or scheduler authority

## Context

[ADR-090](090-chatgpt-request-grammar-observation.md) observes one page-owned
conversation-family `fetch` shape without reading its response. [ADR-092](092-interactive-chatgpt-list-trigger-session-receipt.md)
adds a trusted-click interactive lifecycle whose result survives popup closure.
Its installed canary retained one current first-candidate grammar, while the
separate ADR-089 names-only response gate still timed out. That timeout is not
evidence that response headers are absent. This slice asks only which
response-header **names** are exposed for one narrowly admitted current list
response.

This is a separate sibling action. It does not change the accepted behavior,
receipts, markers or authority of ADR-089, ADR-090 or ADR-092. Header names are
not header values, and neither names nor a matching response establish
authenticated account scope or owner binding.

## Decision

1. Add a separate popup trusted-click action with its own versioned session
   record, wire schema and marker. Reuse ADR-092's selected-source freeze and
   trusted source revalidation, reserve-before-create, exact created-tab
   ownership, marker-birth proof, pinned MAIN document, and activation only
   after observer readiness. The page deadline remains 20 seconds and the
   worker deadline 25 seconds; activation does not restart either deadline.
   Only selected-tab metadata is revalidated; the source page is not scripted
   or mutated.
2. After ready, the temporary page may receive the same explicitly instructed
   manual history action as ADR-092. Liska does not click the DOM, scroll,
   synthesize a provider request or otherwise cause pagination. The first
   eligible response in the run is not proof that the manual action caused it.
3. The marker-born observer forwards the original page `fetch` exactly once,
   with its original receiver and arguments. It returns the identical promise
   (and preserves the original synchronous throw); observation is attached to
   that original promise only after the call returns normally. Observer,
   promise-registration and projection errors cannot replace the promise or its
   caller-visible fulfillment/rejection. The observer neither wraps nor replaces
   the promise returned to the page. Attaching the native rejection handler may,
   however, mark an otherwise unhandled rejection as handled; exact
   `unhandledrejection` reporting is not preserved.
4. Only the first same-origin request to the exact
   `/backend-api/conversations` route is eligible. It must be `GET` and pass
   the already-installed coarse eight-name query grammar: `offset`, `limit`,
   `order`, `is_archived`, `is_starred`, `hide_snorlax`,
   `exclude_conversation_origin` and `expand`, each occurring once, with the
   currently installed value-class projections and no unknown, duplicate or
   ambiguous flags. This action does not invent value classes or retain query
   values. A rejected first route candidate does not authorize trying another
   request or endpoint.
5. Header-name projection is considered only for the response bound to that
   original promise when its exact response URL equals the admitted request URL
   and remains on the same-origin route, `redirected` is false, status is 200,
   and the existing ADR-089 JSON classifier accepts it. The classifier remains
   boolean-only; no value is included in the receipt. No body or clone is read.
   Enumerate only the captured native `Headers.keys()` iterator. Validate at
   most 64 names and at most 128 code units per name; accept only lowercase
   ASCII HTTP-token names, then sort and deduplicate them. Invalid or oversized
   input fails atomically and produces no partial name list.
6. The final session receipt retains only the fixed lifecycle/stage facts,
   bounded terminal status, cleanup result, and validated sorted names when
   available. It has `scopeBinding: unresolved` and
   `probeDispatchCount: 0`. It does not retain source or response URLs, query
   values, raw URLs, header values, body/content, account or conversation IDs,
   DOM, storage contents, or logs. The existing JSON classifier is the only
   permitted value-based response gate; it retains only its boolean outcome.
7. Keep one in-worker flight across the related actions and check unresolved
   action leases before a new action, including after worker restart. Popup
   closure cannot erase a committed receipt. Reopening reads or reconciles the
   exact current run only; it never starts, retries, repins or recreates. Use
   action-specific schemas, markers and cleanup checks. Cleanup may remove
   only the exact still-owned temporary tab after safe state revalidation.
   Restart reconciliation follows ADR-092's ownership rules and never guesses
   ownership from a ChatGPT URL. This shared flight covers ADR-090 passive
   grammar, ADR-092 interactive grammar and this action. ADR-089 retains its
   separate sessionless exact-historical action and module flight unchanged;
   coupling that diagnostic is outside this slice.

## Non-goals

- No changes to ADR-089, ADR-090 or ADR-092 semantics or receipts.
- No request/response body, clone, cookie, storage, DOM, content, raw URL,
  query-value or header-value collection; no header values are emitted or
  retained.
- No identity or owner inference from header names, scope binding, transient
  correlation or pseudonymization. Any future same-invocation correlation or
  pseudonym decision is a separate slice.
- No XHR, worker, service-worker, generic transport or endpoint discovery;
  no retries, fallback, broader catalog, owner, baseline, update-discovery or
  scheduler work.

## Acceptance

- Existing ADR-089/090/092 behavior and privacy/pass-through tests remain
  unchanged; the new action has its own contract and marker tests.
- Reservation failure creates no tab; marker birth and pinned MAIN identity
  are required; activation happens only after valid `ready` and only while no
  startup candidate is already pending or terminal; both deadlines remain
  anchored to the run start.
- Only the exact route, `GET`, and the eight-name single-occurrence grammar
  reach response inspection. Unknown names, duplicates, ambiguity, unsupported
  value classes, a mismatched response URL, redirect, non-200 status, or a
  failed JSON classification retain no names and cannot be rescued by a later
  request.
- Tests prove original fetch arguments/receiver and promise identity, original
  synchronous exception identity, caller-visible fulfillment/rejection and
  isolation of observer failures. They do not claim identical
  `unhandledrejection` reporting. The response projection uses only native
  `Headers.keys()` for names; it never reads the body or clone and never captures
  header values beyond the existing boolean JSON classifier.
- Name output is lowercase, token-validated, unique and sorted; limits of 64
  names and 128 code units per name are enforced atomically, without partial
  schemas.
- Popup destruction/reopen, every seeded restart phase, stale state,
  navigation/replacement, user close, late create, cleanup failure and
  passive/interactive overlap are covered. No reopened view starts or retries
  an action, and no success receipt is exposed before owned cleanup is
  confirmed.
- If one reviewed installed observation yields no usable scope-name evidence,
  the next step is a public-source provenance audit—not value/body inspection,
  transport broadening or a retry.
- At most one installed observation follows code review under this ADR; another
  run requires a separate decision.

Validate with focused contract/background/popup/architecture tests, production
build, TypeScript, lint, formatting, documentation links and the full suite
before any separately reviewed installed observation. No provider canary is
required for code acceptance.

## Residual limits

Seeded restart tests do not physically reproduce native service-worker
termination, and cross-worker pending session-storage write ordering is not
fully eliminated by one in-worker flight or unresolved-lease checks. Cleanup
after abrupt termination occurs on the next relevant wake, not necessarily at
the original deadline. The receipt is diagnostic evidence only: header names
still do not prove identity or owner binding. Any future same-invocation
transient correlation or pseudonym decision remains separate and requires its
own review. A run interrupted in `creating` before the returned tab ID is bound
has no safe manual-cleanup target and remains blocked until the extension
session ends. Attaching a rejection handler to the original fetch promise may
also suppress a page `unhandledrejection` event; promise identity and the
caller-visible result/reason remain unchanged.

## Implementation evidence

The implementation uses action-specific observer, evidence/contract, probe,
session, cleanup, orchestration, route and popup modules. It deliberately keeps
the accepted ADR-092 lifecycle as a sibling rather than extracting a generic
engine while adding response access. Only genuinely neutral browser helpers,
one live-flight lock and read-only foreign-lease admission are shared. Strict
codecs reject cross-action terminals and receipts; neither action may reconcile
or close the other's tab.

A startup candidate publishes only a private `pending` wire and suppresses the
otherwise permitted activation. The original promise must settle within the
unchanged deadlines; no later request can overtake the claim. Terminal evidence
is staged before cleanup, and observed names become public only after exact
owned-tab closure is confirmed.

After senior review corrected the candidate boundary, the final related matrix
passes 31 files / 745 tests, including unchanged ADR-089/090/092 suites, popup
integration and exact owner harnesses. The six new suites pass 156/156;
instrumented new sources reach 95.04% statements and 91.19% branches. Production
build, TypeScript, service-worker runtime, platform lint, Prettier and diff
checks pass.

The full local coverage run exposed a missing popup integration fixture, which
was repaired with the new controls and the same module-mock boundary used by the
existing interactive tool; its exact suite now passes 89/89. The unchanged
provider-owner lifecycle harness passes 65/65 in isolation but produced one
five-second `missing-observer` timeout in the second full coverage body. That
body otherwise reached 407 passing files / 13,446 passing tests. Exact-head CI
remains the authoritative global-coverage gate before any installed
observation. Before the final same-origin candidate correction, a full
non-coverage run passed 408 files / 13,447 tests with only the expected skips;
the post-correction related matrix is green.

## Installed outcome

PR #165's exact reviewed head `a3b0e49` passed CI, Code Review and Security
Review without findings and merged into `main` as `ce6e241`; reviewed-head
ancestry and an empty review-thread set were verified.

The exact merged build was installed with source/target parity: 67 files,
6,324,086 bytes and aggregate SHA-256
`2ead7ee83912ff3eaf24cccf224c00be0ae28555d3be8d9f5fcd30092f639cf9`.
One trusted action produced a durable final receipt after popup reopen:
`hook-unavailable`, `cleanup=closed`, no retained header names and unresolved
scope. The owned temporary tab was absent afterwards. The run was not retried.

This accepts the installed failure/cleanup/session boundary only. It does not
establish header absence, the stage at which the hook became unavailable, or an
account identity. In accordance with this ADR, another live run and broader
observation remain unauthorized. Continue with a public-source provenance audit
of selected-scope inputs and global-fetch capture/replacement before proposing
any new observer or owner-binding contract.
