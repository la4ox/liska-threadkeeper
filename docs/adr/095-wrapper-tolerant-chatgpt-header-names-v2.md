# ADR-095: Treat wrapper invocation as ChatGPT header-name observer reachability

- Status: Accepted; installed v2 receipt observed
- Date: 2026-12-02
- Base main: `fbaef6682ca8edc57d0262abf52ae3ec6849a01c`
- Scope: one separately reviewed v2 interactive header-name run; scope remains unresolved, with no catalog, baseline, update-discovery or scheduler authority

## Context

[ADR-093](093-session-owned-chatgpt-list-response-header-names.md) accepted one
installed names-only observation. Its exact terminal receipt was
`hook-unavailable`, cleanup was confirmed, no names were retained, and scope
remained unresolved. That v1 observation was not repeated.

[ADR-094](094-chatgpt-fetch-wrapper-and-scope-provenance.md) then established
from public startup source that ordinary analytics and resource-instrumentation
wrappers can replace the top-level `fetch` while forwarding through the
function they captured. That is proof of a possible forwarding path, not proof
which wrapper ran in the installed observation, that any particular wrapper
was active, or that a response belongs to an account.

The v1 observer treated a later difference in top-level `window.fetch`
identity as `hook-unavailable`. This can report false loss of liveness when a
new outer wrapper forwards into Liska's already-installed wrapper. The next
slice changes only that liveness inference. It does not reinterpret the v1
receipt or broaden what the observer may inspect.

## Decision

1. Add a separately versioned v2 of the same interactive action. Keep the
   marker-born document-start installation, safe global `fetch` descriptor
   checks, readiness and pinned-MAIN lifecycle, candidate rules, deadlines,
   cleanup ownership, action/UI, action `kind`, outcome codes and messaging
   slots unchanged. Only the protocol/schema identities and session key are
   v2.
2. After successful installation, a later top-level `window.fetch` identity
   difference is not by itself a liveness failure. An invocation of Liska's
   captured v2 wrapper is the reachability proof, including when one or more
   outer functions forward to it. If no invocation reaches that wrapper before
   the existing page deadline, finish as a timeout; do not infer that headers
   or the list request are absent.
3. Preserve exact pass-through: call the captured original `fetch` once with
   the original receiver and arguments, return its identical promise, and
   rethrow the identical synchronous exception. Observation failures cannot
   replace the page-visible result. On settlement, restore the original
   property only if the current top-level property is still exactly Liska's
   v2 wrapper. If another function has replaced it, leave that function and
   descriptor untouched. Never unwrap, traverse, inspect, replace or mutate
   outer page wrappers.
4. Give the new action its own version identities: schema
   `liska-chatgpt-interactive-header-names/2`, wire
   `liska-chatgpt-interactive-header-names-wire/2:`, marker prefix
   `#liska-chatgpt-interactive-header-names-v2=`, birth
   `liska-chatgpt-interactive-header-names-birth/2:`, and session key
   `chatGptInteractiveHeaderNamesV2`. The existing popup action starts v2 after
   update; v1 is not co-shipped as another runnable action. Its literal
   identities and accepted receipt remain reserved historical evidence and are
   never reinterpreted as v2.
5. Admit a v2 start only after a read-only legacy v1 storage check. An absent
   v1 record or a strictly validated final v1 receipt permits admission. Any
   active v1 lease or malformed/unknown v1 record blocks it. This compatibility
   read does not migrate, delete, reconcile or display v1 data; only the v2
   session key owns the new action's record. The same read-only guard also
   protects passive and interactive grammar starts from overlapping a legacy
   unresolved header-names lease.
6. Keep `scopeBinding: unresolved`. Preserve ADR-093's sole ephemeral value
   gate: read bounded `Content-Type` only to classify JSON as a boolean, without
   emitting or retaining the value. Inspect no other header values, body/content,
   account values, fingerprints or additional page state. Keep the existing
   caveat that attaching a rejection handler may affect native
   `unhandledrejection` reporting even though promise identity and the
   caller-visible result/reason are preserved.
7. The v2 installed observation is a new, separately reviewed run after
   implementation review and merge, not a retry of the v1 `hook-unavailable`
   result. Permit at most one installed v2 receipt; another run requires a new
   decision.

## Non-goals

- No changes to ADR-089, ADR-090 or ADR-092 behavior, schemas, storage, UI or
  receipts. No migration, deletion or reinterpretation of the accepted v1
  ADR-093 receipt; the visible header-names action keeps the same UI while its
  runtime protocol becomes v2.
- No wrapper traversal, descriptor watcher, XHR/service-worker/native observer,
  endpoint discovery, retry, fallback or broader request grammar.
- No account/owner inference, scope admission, header values beyond the existing
  ephemeral `Content-Type → JSON` classifier, response body, cookies, storage
  contents, fingerprints, catalog, baseline, update discovery or scheduler work.
- No claim that public source identifies the outer wrapper responsible for the
  earlier v1 terminal receipt, or that invocation reachability establishes
  response ownership or completeness.

## Acceptance

- Nested forwarding wrappers installed above Liska after document start still
  reach the v2 observer when invoked; their changed top-level identity alone
  does not terminate the run. A non-forwarding replacement produces no Liska
  invocation and ends only at the unchanged timeout, with no header evidence.
- A pending replacement/navigation on the owned temporary tab still prevents
  unsafe activation or guessed cleanup; the run neither adopts a replacement
  document nor removes a tab whose exact ownership is unproven.
- Tests preserve original receiver/arguments, exact promise identity and exact
  synchronous throw identity; observer failures do not alter caller-visible
  fulfillment or rejection. Tests retain the `unhandledrejection` caveat.
- Legacy v1 admission tests show that absent and strict-final records permit,
  while active, malformed and unknown records block, without migration,
  mutation, reconciliation or v2 display of v1 data.
- The compiled document-start and worker output together carry the exact v2
  schema, wire, marker, birth and session identities: MAIN owns marker/wire,
  ISOLATED owns marker/birth, and worker/shared contracts own session/schema. No
  v1 action identity is silently accepted as v2.
- Existing ADR-089/090/092 actions remain unchanged. The header-names UI and
  outcome shape stay stable while its runtime protocol becomes v2; v1 receipt
  validation is legacy-admission-only. Existing lifecycle, cleanup,
  pending-candidate and seeded-restart coverage remains green alongside the new
  v2 wrapper cases.
- No v2 provider observation occurs before code review and merge. One installed
  run may produce at most one v2 receipt; no retry is part of acceptance.

## Validation

The implementation requires focused nested-forwarder, non-forwarding-timeout,
pending-replacement, pass-through, legacy-admission, compiled-prologue and
unchanged-old-action tests, plus the existing build, type, lint, format,
documentation-link and full-suite gates before the separately reviewed
installed run. No provider canary is required for code acceptance.

This decision record should pass changed-document Prettier and
`git diff --check`.

## Residual limits

The wrapper invocation proves only that Liska is reachable on that call path;
it does not prove why no invocation occurred when the deadline expires. A
non-forwarding outer wrapper is intentionally not inspected or repaired. The
observer remains transparent to page calls to the extent described above, but
its rejection handler may suppress an otherwise reported `unhandledrejection`.

Existing temporary-tab ownership limits remain: cleanup may remove only the
exact still-owned tab after safe state revalidation. After abrupt worker
termination, reconciliation occurs on the next relevant wake rather than
necessarily at the original deadline. A worker death before the returned tab
ID is bound leaves no safe manual-cleanup target; seeded restart tests do not
physically reproduce native termination or fully eliminate cross-worker
pending session-write ordering.

## Implementation evidence

The production diff changes only the seven bounded source files that own v2
identity, legacy admission and observer liveness. The post-install
top-level-identity stop is removed; conditional restoration still uses exact
identity. The action/UI/kind/outcome shape, permissions, manifest and unrelated
provider paths are unchanged.

Strict legacy validation accepts only an exact V1 final receipt. V1
active/expired/malformed/unknown state blocks passive grammar, interactive
grammar and v2 starts. The guard reads but never writes the V1 key; no migration,
cleanup, deletion or display path exists.

Independent review found no material defect. The final related matrix passes 28
files / 778 tests. Six v2 suites pass 185/185 with 95.36% statements, 91.52%
branches, 99.27% functions and 98.09% lines at unchanged thresholds. TypeScript,
production build, service-worker runtime (16 files / 621,623 bytes), full lint
with zero errors / 54 unrelated warnings, full Prettier and diff checks pass.

An optional full local coverage run emitted all 408 shards but remained in V8
merge at handoff; no global local result is claimed. Exact-head CI is the
authoritative full-suite/global-coverage gate. No v2 extension installation or
provider action followed implementation.

## Installed outcome

PR #168's exact reviewed head `717bfd6` passed CI, Code Review and Security
Review without findings and merged into `main` as `7ee932d`; reviewed-head
ancestry and an empty review-thread set were verified.

The exact merged build was installed with source/target parity: 67 files,
6,324,526 bytes and aggregate SHA-256
`aa3cada599f6e8645d593eaa859434d1a4a18636f8a2aa91466fbe5a1c387ff3`.
One v2 run produced a durable observed receipt before any manual `Show more`
activation. Popup reopen exposed 14 sorted response-header names, confirmed
cleanup and unresolved scope; the marker tab was absent. No values or content
were retained and the run was not repeated.

The observed names were `cf-cache-status`, `cf-ray`, `content-encoding`,
`content-type`, `cross-origin-opener-policy`, `date`, `nel`, `referrer-policy`,
`report-to`, `server`, `strict-transport-security`, `x-build`,
`x-content-type-options` and `x-oai-request-id`. They establish no account or
workspace scope. This accepts v2 reachability, first-candidate response-name
projection and owned cleanup, while leaving response ownership unresolved.

No further response-value observation follows. Any request-side account
pseudonym or archive-partition contract is a separate decision and must state
that client request scope is weaker than provider-certified response ownership.
