# ADR-097: Propose a ChatGPT request-scope live evidence action

- Status: Proposed; design checkpoint only; no live action or installed receipt
- Date: 2026-12-02
- Base main: `bfa24c7898549f98bee9c1dd376bdb27f2d74a9f`
- Scope: a proposed, separately versioned interactive request-scope evidence action after [ADR-096](096-chatgpt-request-scope-pseudonym-contract.md); no production adapter, provider observation, catalog, baseline, update-discovery or scheduler authority

## Context

[ADR-095](095-wrapper-tolerant-chatgpt-header-names-v2.md) accepts one
installed response-header-name observation while leaving scope unresolved.
[ADR-096](096-chatgpt-request-scope-pseudonym-contract.md) defines an offline,
unwired projection and linkable pseudonym for a caller-projected effective
request header. Neither decision establishes that a browser request was made,
that a response belongs to that request, or that its owner is known.

The narrow next question is whether one interactive observation can report
that the first admitted list-request invocation reaching Liska's captured
`fetch` wrapper carried a supported `init.headers` projection, that MAIN
derived the ADR-096 pseudonym from it, and that the response on that same
original promise passed the existing exact response gates. Such a receipt
would join client-side request and response evidence for one invocation. It
would remain weaker than native-wire evidence or provider-certified identity.

This ADR records a proposed design checkpoint, not an implementation request
or live authorization. The page MAIN world is not a confidential or
tamper-proof environment. The design cannot unconditionally attest that the
observed JavaScript objects are ordinary data, that the caller realm was
honest at document start, or that Fetch/WebIDL later dispatches the same header
on the network. The user has not accepted this weaker guarantee. Therefore no
live adapter, marker, birth witness, wire, session key, popup action or
worker/UI route is authorized or claimed to exist here; T46 remains open.

## Proposed decision

### Claim and evidence boundary

If a future implementation is separately accepted and reviewed, its strongest
success claim is:

> The first admitted list-request candidate that invoked Liska's captured
> wrapper carried a supported `init.headers` projection containing exactly
> one accepted `ChatGPT-Account-ID` occurrence; MAIN derived the ADR-096
> pseudonym from that value; the exact original Fetch promise resolved to a
> response that passed the existing response URL, redirect, status and
> boolean-only JSON gates; and the exact owned temporary tab was safely closed
> before the final receipt was exposed.

“Supported projection” is deliberate: this is evidence about data presented
to Liska's wrapper under the ordinary-data/trusted-at-birth assumption. It is
not proof of native wire bytes or of the browser's final effective headers.
The receipt must keep `scopeBinding: unresolved`, `responseOwner: unresolved`
and `principal: unresolved`. It must not claim an account, workspace,
principal, authenticated identity, provider owner, or list completeness.
Equal pseudonyms mean only equal accepted client-side input under ADR-096's
linkable derivation contract.

### Candidate, supported carrier and first-stop rule

The future observer considers only the first same-origin invocation of the
exact `GET https://chatgpt.com/backend-api/conversations` route. Its query must
pass the existing ADR-093 single-occurrence grammar for `offset`, `limit`,
`order`, `is_archived`, `is_starred`, `hide_snorlax`,
`exclude_conversation_origin` and `expand`, with no unknown, duplicate,
ambiguous or unsupported values. A request to another endpoint is not a
candidate. Once the exact route is encountered, a method, grammar, scope,
hash or response-gate failure stops the run; no later request, endpoint,
physical retry, fallback or page may rescue it.

For this live action, inspect only the own `headers` data property of a
supported ordinary `init` record and accept only the two raw carriers from
ADR-096:

- a plain record with `Object.prototype` or `null` prototype and own data
  properties only (`init-record`); or
- an exact dense array of two-element tuples with own data properties
  (`init-tuples`).

The target name is compared case-insensitively and must occur exactly once.
Apply ADR-096's value envelope and limits unchanged: at most 32 record keys or
header pairs, at most 128 UTF-16 code units per name, and an accepted target
value of 1–256 UTF-16 code units in visible ASCII `0x21..0x7e` excluding
comma. These are project admission limits, not provider rules. Read no
accessors, inherited properties, iterators, coercions or unrelated header
values. Do not use `Request.headers` as fallback when `init.headers` is absent
or `undefined`; do not accept native `Headers`, a `Request`'s normalized
headers, arbitrary iterables, or a supplied `null`/unsupported carrier. An
unsupported or absent live carrier stops the first candidate.

This intentionally narrows the live adapter relative to ADR-096's offline
projection: the live path has no `request-record` or `request-tuples`
fallback. Do not change ADR-096's offline contract, its domain-separated
SHA-256 preimage, output format, or cross-run/cross-install linkability.

### Realm assumptions and pass-through

The future observer may capture the needed `Object`, `Reflect`, `Array`,
`Promise`, `URL`, `Request`, `Response`, `Headers` and Web Crypto entry points
at marker-born document start. Capturing those intrinsics can reduce exposure
to later page monkeypatching; it does not prove that they were pristine when
captured. Reflection on a transparent `Proxy` can invoke its traps, and
standard JavaScript has no reliable general-purpose test that distinguishes a
Proxy from its target. A hostile MAIN script can tamper with page state,
interfere with the marker/wire or falsify the observer's premises. The design
must state an ordinary-data, trusted-at-birth assumption rather than promise
unconditional provenance or safe introspection of arbitrary page objects.

At each wrapper invocation, call the captured original `fetch` exactly once
with the original receiver and arguments, return its identical promise, and
preserve the identical synchronous exception. Observation, hashing, wire
publication and cleanup failures must not replace the page-visible result.
Attach observation only to that returned promise; do not wrap the promise or
read a body or clone. A later outer wrapper that forwards to Liska remains
observable when it invokes Liska's captured wrapper. Do not traverse, unwrap,
replace or instrument outer wrappers. A changed top-level `window.fetch`
identity alone is not a stop; without a Liska-wrapper invocation before the
fixed page deadline, report timeout, not header absence. As with ADR-093/095,
attaching a rejection handler may affect native `unhandledrejection`
reporting even though promise identity and caller-visible result/reason are
preserved.

### Same-promise response join

Derive the pseudonym in MAIN from the first candidate's accepted raw value,
using ADR-096's exact ordered JSON serialization and SHA-256 domain. The
original fetch promise must continue to the page without awaiting the hash.
The observer may produce `observed` only after both the asynchronous digest and
the response on that exact promise have completed successfully. Apply the
existing response gates unchanged: response URL must equal the exact admitted
request URL and remain on the allowed same-origin route, `redirected` must be
false, status must be 200, and the existing [ADR-089 JSON classifier](089-chatgpt-list-scope-schema-observation.md) must
accept it as JSON using only its boolean result. That existing bounded gate may
transiently classify `Content-Type`; it retains and publishes only the boolean
result. No body, clone, other response-header value, content or storage state is
read. A response that fails any gate cannot be paired with a later request or
digest.

If hashing fails, the promise rejects, any response gate fails, the page or
worker deadline expires, navigation changes, or cleanup cannot be safely
confirmed, the operation stops without a success receipt or retained
pseudonym. Fixed stop codes must be an action-owned finite allowlist composed
of the ADR-096 admission codes (`invalid-init`, `carrier-unavailable`,
`unsupported-carrier`, `invalid-carrier`, `header-absent`,
`duplicate-header`, `invalid-header-value`, `hash-unavailable`), the existing
response stops (`fetch-rejected`, `response-url-mismatch`,
`response-redirected`, `response-non-200`, `response-non-json`) and bounded
lifecycle stops (`hook-unavailable`, `page-timeout`, `worker-timeout`,
`navigation-changed`, `cleanup-uncertain`, `tab-unavailable`,
`session-unavailable`, `operation-in-progress`). Never serialize exception
text, raw objects or provider-controlled error details as a stop reason.

### Proposed action identities and private receipt

To prevent reinterpretation as names-v2 or another action, a future
implementation should reserve these distinct identities. They are design
targets only; none is asserted to exist at the base revision above.

| Boundary              | Proposed identity                                                            |
| --------------------- | ---------------------------------------------------------------------------- |
| Action kind           | `interactive-request-scope`                                                  |
| Action schema         | `liska-chatgpt-interactive-request-scope/1`                                  |
| Primitive wire prefix | `liska-chatgpt-interactive-request-scope-wire/1:`                            |
| Marker prefix         | `#liska-chatgpt-interactive-request-scope-v1=`                               |
| Birth witness prefix  | `liska-chatgpt-interactive-request-scope-birth/1:`                           |
| Session key           | `chatGptInteractiveRequestScopeV1`                                           |
| Start/read messages   | `startChatGptInteractiveRequestScope` / `readChatGptInteractiveRequestScope` |

The marker, birth witness, session record, start/read action and `kind` must
all be version-specific. Use a fresh nonce matching `[a-z0-9-]{16,128}`; cap
the complete primitive wire at 320 UTF-16 code units and parse it only against
the exact nonce and protocol prefix. The wire carries only the fixed status,
allowlisted stop code, supported carrier label when applicable, and the
derived digest needed for the extension-session receipt. It never carries the
raw selected value or serialized preimage. The raw value and preimage remain
transient in MAIN; JavaScript cannot promise physical erasure or prevent
runtime copies.

Retain the pseudonym only in the exact action's private extension
`storage.session` receipt after the response/hash join and owned-tab cleanup
succeed. Do not write it to `storage.local`, synced storage, IndexedDB, logs,
analytics, telemetry or any catalog. Do not pass it to popup/UI messages,
clipboard, or another worker action. The popup may report only fixed wording
such as “Request scope observed; pseudonym hidden; response owner unresolved”
and the bounded lifecycle outcome. It must not display, export, copy, log or
derive account/workspace labels from the pseudonym. Reopen reads or reconciles
the exact session record only; it never restarts or retries the action.

### Lifecycle, leases and cleanup

If separately authorized for implementation, reuse the narrow interactive
lifecycle and ownership rules of ADR-092/093: trusted-click admission,
selected-source freeze and revalidation, reserve-before-create, exact
created-tab ownership, a marker-born `document_start` observer, birth proof,
pinned MAIN document identity, readiness before activation, and deadlines
anchored to run start (20 seconds in the page and 25 seconds in the worker;
activation does not reset either). The user, not the extension, initiates the
page's ordinary history/list action. Liska does not click, scroll, synthesize
provider requests or cause pagination.

The proposed action must participate in mutual admission with the existing
interactive ChatGPT observation leases, including names-v2: do not run two
competing probes at once, and do not reinterpret, migrate, delete or reconcile
another action's record. A worker restart must validate the exact current
lease before continuing. Cleanup may close only the exact still-owned
temporary tab after safe tab, marker and document revalidation. Never close or
modify the selected source tab, a replacement document, or a tab whose exact
ownership is uncertain. If cleanup cannot be proven, keep the run blocked and
report `cleanup-uncertain`; do not guess.

## Non-goals

- No change to ADR-095/names-v2 behavior, wire, marker, birth, session,
  outcome, UI, or accepted receipt.
- No fallback to `Request.headers`, no native-wire capture or assertion, no
  attempt to identify or reject every transparent Proxy, and no promise of
  confidentiality or tamper-proof provenance in page MAIN.
- No body, clone, content, cookie, DOM, local/synced storage, unrelated header
  value, native response-header value other than the existing bounded
  `Content-Type`-to-boolean JSON gate, or provider-controlled error text. The
  admitted gate retains and publishes no header value.
- No catalog admission, storage-local partition, baseline, merge, account
  slot, principal, account/workspace identity, owner, completeness, update
  discovery, scheduler, or execution authority.
- No second candidate, retry, fallback endpoint, XHR, service worker, generic
  transport traversal, top-level wrapper watcher or automatic page action.
- No installed/provider run as part of this proposed design checkpoint.

## Stage plan and authorization gates

1. **Proposed design only (current state).** T46 remains open. No live action,
   marker, wire, birth witness, session key, popup control or worker route is
   implemented or authorized by this ADR. The ADR-096 offline contract remains
   the only accepted request-scope derivation contract.
2. **Offline prerequisite.** A separately scoped injectable kernel may be
   implemented and tested without a page, browser, provider request, live
   marker or session/UI route. It must exercise the ADR-096 projection and
   digest with synthetic inputs; success in that kernel proves no live
   invocation or response relation.
3. **User acceptance before any live adapter.** Do not build or install the
   production live adapter until the user explicitly accepts the weaker
   ordinary-data/trusted-at-birth guarantee and the stated Proxy, hostile-MAIN
   and downstream-WebIDL limitations. Acceptance of code, a successful build,
   or a green review is not this decision.
4. **Code and live gates remain separate.** Any accepted implementation must
   pass exact-head code, privacy, lifecycle and cleanup review and merge before
   a live action. At most one installed evidence run may follow, and only after
   explicit user acceptance of that weaker guarantee. Code acceptance or
   merge alone does not authorize a live run. Do not retry or repeat the run;
   another observation requires a new decision.

## Acceptance criteria for a future implementation

- Offline tests preserve ADR-096's exact preimage, value envelope, linkability
  and failure behavior. Live projection tests accept only `init-record` and
  `init-tuples`; missing `init.headers`, `Request.headers`, native `Headers`,
  accessors, inherited fields, malformed or unsupported data, absent/duplicate
  target occurrences and every value boundary stop without fallback. Tests
  document rather than overclaim behavior for Proxy traps.
- Tests show the first exact-route candidate alone can be admitted; invalid
  method/query/scope, hashing, response, deadline or cleanup stops the run and
  no later request or retry can rescue it. Response inspection uses only the
  existing exact URL, no-redirect, status-200 and boolean JSON gates; no body
  or clone is read.
- Tests prove exact receiver/arguments, one original fetch call, identical
  promise return and synchronous throw preservation. The original promise and
  async digest are joined without delaying or replacing the page-visible
  result. Observer, hash, wire and cleanup failures do not alter that result.
- Nested forwarding wrappers still reach the captured observer even when
  top-level `window.fetch` changes. Non-forwarding replacements produce no
  Liska invocation and end only at the fixed deadline; wrapper traversal or
  repair is absent.
- The full wire is bounded to 320 UTF-16 code units, uses the exact nonce
  (maximum 128 characters) and action protocol, and accepts only the finite
  stop-code set. Raw value/preimage never cross the wire or worker boundary;
  digest is retained only in the action's private session record after all
  gates and confirmed cleanup. No digest appears in UI, logs or other storage.
- Compiled action identifiers are disjoint from names-v2 and all other
  actions. Marker-birth, pinned MAIN, exact run leases, worker restart,
  popup reopen, deadline anchoring, source revalidation and own-only cleanup
  are tested. Existing actions and receipts remain unchanged.
- TypeScript, focused contract/background/popup/architecture tests, build,
  lint, formatting, documentation-link/public-parity tests, Idea-Threads
  validation and the exact-head full suite/review pass before any future live
  gate. Changed-document Prettier and `git diff --check` apply to this ADR.

## Residual limits

Even if the user accepts this design and a future implementation passes code
review, its receipt is not unconditional provenance. A transparent Proxy can
execute traps during reflection and can lie about its target's apparent
properties. Captured intrinsics reduce only later monkeypatch exposure; they
cannot attest that the realm was trustworthy at capture time. Hostile page
code in MAIN can race, mutate or falsify the marker, input, wire or observer.
After Liska's wrapper calls the captured Fetch implementation, downstream
wrappers, WebIDL conversion, browser normalization, service workers or the
network may change what is actually dispatched. The action cannot prove those
later stages or native wire bytes.

The joined promise establishes only a JavaScript-side association between
Liska's observed invocation and the response delivered to that invocation. It
does not independently authenticate a user, account, workspace, principal or
provider response owner; it says nothing about unobserved pages or list
completeness. ADR-096's unkeyed SHA-256 remains deliberately cross-run and
cross-install linkable and may be vulnerable to guessing over its accepted
input domain. A private session receipt limits exposure but does not promise
physical erasure or protect against a compromised extension context.

## Current implementation state

No live adapter or action-specific protocol/UI/session route is implemented
or authorized by this checkpoint. No installed evidence receipt exists.
Only the offline request-scope contract of ADR-096 is accepted; T46 remains
open pending explicit user acceptance of the weaker live-evidence guarantee.
