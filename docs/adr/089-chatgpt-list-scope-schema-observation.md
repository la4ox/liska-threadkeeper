# ADR-089: Observe ChatGPT list response header names without admitting scope

Status: implemented as a candidate-evidence gate; one installed negative observation
is recorded below, with no scope admitted.

## Context

[ADR-057](057-chatgpt-unbound-conversation-page-observation.md) accepted an unwired,
pure observer for the previously inspected ordinary list pages. Those observations
do not identify authenticated account or workspace scope. Before proposing a binding,
we can ask a smaller question: which response **header names** are exposed to the
ordinary ChatGPT page at offset 0? A name is not evidence of its value, semantics,
stability, or authority.

## Decision

- The explicit Archive Tools action is popup-only, trusted-click-only and single
  flight. The popup freezes the active top-level HTTPS ChatGPT tab of the current
  window at the click, before any other asynchronous work. The worker accepts only
  the exact own-data target and immediately before creation re-queries the active
  tab in the current window. Any tab-ID, window-ID or exact URL drift stops with no
  browser mutation. A match allows one inactive temporary root tab with an exact
  nonce marker. The source URL is used only for exact internal equality, never
  echoed or parsed as a conversation identifier. The source document is never
  read or mutated.
- The production build inserts a self-contained synchronous prologue in the existing
  first ChatGPT MAIN document-start loader. Only `https://chatgpt.com/#liska-chatgpt-scope-schema=<nonce>`
  enters this branch, before any asynchronous import, and it never falls through to
  the legacy loader. Every other route retains the legacy path. The ordered MAIN
  entry and Dots classic second script, existing host access, and permissions are
  unchanged. A separate top-frame `ISOLATED` `document_start` classic script latches
  whether this document was born at the exact marker, retaining only a matching
  nonce or a negative fact in extension-owned memory. There is no page bridge or
  later initialization. The build rejects an asynchronous witness; the dev loader
  does not register one. The earlier MAIN loader race is closed for this marker only.
- The observer forwards the page's own fetch once with original arguments, receiver,
  and promise. It ignores unrelated bootstrap routes and claims the first request to
  the same-origin `/backend-api/conversations` endpoint. It stops on a mismatched
  method or query instead of looking for a more convenient response. Accepted is
  `GET` with exactly `offset=0`, `limit=20`, `order=updated`, `is_archived=false`,
  `is_starred=false`, `hide_snorlax=false`, `exclude_conversation_origin=tpp`,
  and `expand=false`, in any order, without duplicates or extras. The nonredirected
  response URL must match the same route and query. HTTP status must be 200 and
  `content-type` must classify as JSON; the classifier may inspect only that one
  value, retains only the boolean, and never verifies JSON against the body.
- Captured native `Headers.keys()` supplies names visible to the page, not a
  wire-level header list. Names are lower-case ASCII HTTP tokens, sorted and unique.
  The iterator accepts at most 64 names, each at most 128 code units, with no
  partial schema on invalid or oversized input. The versioned receipt contains
  only names and bounded transport facts, always with `scopeBinding: unresolved`
  and `probeDispatchCount: 0`. It is visible only in the popup; closing it may lose
  the result. The synchronous prologue reserves an immutable reader that returns
  only a capped, nonce-bound string; no page object or thenable crosses MAIN.
  It uses the captured serializer on individual string primitives only, so late
  reflection, JSON or inherited serialization hooks cannot rewrite the observed
  names. Parsing and hostile-shape validation happen in the extension realm.
  Before any MAIN read, the worker asks the isolated top frame for its birth
  witness and requires the exact nonce and Chrome's `frameId: 0` and `documentId`.
  All MAIN reads, even an immediately terminal read, target only that pinned
  document ID and verify the returned ID. Missing or invalid witness evidence
  stops; no CURRENT URL restores a negative birth witness. The same document may
  strip its marker before the first poll. A replacement between the witness and
  a MAIN read cannot be repinned, even if it looks like the same URL. This proves
  the observed document was born at the exact marker, not that it was the first
  commit from `tabs.create`: a replacement independently born at that marker
  before the witness may qualify. The worker removes only the created tab even
  if creation settles after the worker deadline. Neither timeout nor an invalid
  result retries creation or tries another endpoint.

## Installed observation — 2026-12-02

The 67-file production build was installed into Comet's exact unpacked Liska
directory through an independently verified stream-copy stage. Source and
installed inventories matched aggregate SHA-256
`7204ec707e6f5749650eb1a635a2c5a110aa77a0a1b38c060549372384a50783`;
the previous installed directory remains in a unique rollback.

After reloading only Liska, one trusted click on the ChatGPT root tab opened one
inactive disposable tab. The popup entered its bounded waiting state, then
stopped with `timed-out`, displayed “No candidate schema recorded” and retained
`scopeBinding: unresolved`. The disposable tab closed. No retry, alternate
endpoint, request broadening, header value beyond the bounded `content-type` →
JSON boolean classifier, response body, persistence or scope admission followed.

The installed receipt proves only the explicit action, one disposable tab,
terminal UI and cleanup. It does not expose whether the isolated birth witness
or pinned MAIN read completed before the deadline; those boundaries are
accepted by build tests and independent review, not by this live timeout. The
receipt also does **not** show that ChatGPT made no list request, that the
historical exact query is still current, or that candidate scope headers are
absent. The next evidence slice must identify the current page-owned
list-request grammar without reading values or content and without synthesizing
provider requests.

## Non-goals

The observer reads no request headers, other response header values, body bytes,
dynamic body structure, cookies, storage, DOM content, conversation identifiers,
titles, or marker data. It sends no list, detail, or session request itself. The
temporary page still makes its normal requests; zero probe dispatch means the
extension does not synthesize requests, not that the page has zero network activity.

No scope key, account picker, catalog record, slot, owner, journal, or persisted
receipt is created. There is no body import, pagination or termination assertion,
marker comparison, cross-session discovery, baseline, skip decision, scheduler or
backup authority. The pure production-unwired ADR-057 observer and all attachment
owner paths are unchanged. A positive result says only that a candidate schema was
observed; absence or a stopped observation establishes no negative scope finding.
