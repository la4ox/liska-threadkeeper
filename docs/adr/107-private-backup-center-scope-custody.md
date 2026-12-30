# ADR-107: Move ChatGPT scope retention to a private Backup Center

- Status: Installed retention and reload persistence verified on PR #194
- Date: 2026-12-13
- Base main: `79850f988194e778c7759e9b6368c69e636eb9c4`
- Scope: replace ADR-106's worker-lifetime-dependent consent handoff with one
  explicit private extension page and restart-stable, document-bound transient
  custody; keep the existing observer, local-slot bytes, binding database and
  every catalog, capture, update, export and scheduler authority unchanged

## Context

ADR-106 deliberately allowed one durable request-scope association only from an
exact same-worker final `observed + closed` receipt. The installed Retain,
readback, Rename and Forget boundaries passed, but the consent transport did not
survive ordinary Manifest V3 worker lifetime. Two later separately authorized
fresh observations each reached the public digest-free success receipt and
cleaned their temporary tab, yet Prepare found no eligible witness after the
worker had been replaced while the user returned through the popup. Repeating
the observation faster is not a reliable product contract.

A long-lived extension page alone does not make a service worker immortal.
Chrome may terminate an idle extension service worker, and the implementation
must tolerate that boundary instead of trying to keep the worker alive. The
page therefore becomes a narrow transient custodian, while the worker keeps
storage mutation and provider observation authority.

The accepted privacy and semantic limits do not change. The observed value is a
stable, linkable pseudonym input, not account identity, response ownership,
wire-byte proof or anonymization. Raw header input remains transient. Retention
still creates no catalog, capture, update-discovery, export, sync or scheduling
authority.

## Decision

### Use one exact private extension document

Add `src/backup-center/index.html` as an explicit build entry. It is not a
manifest page, web-accessible resource or network client. Its page CSP denies
all connections, frames, objects, forms and non-extension scripts/styles.

The popup exposes one trusted `Open Backup Center` action. It accepts only the
currently active supported ChatGPT tab, freezes only its numeric tab/window
IDs, opens the private page in the same window and immediately removes those
launch IDs from the page URL and history. Direct opens, malformed launches,
discarded restores and pages without the exact opener start inert.

The older popup Inspect/Prepare/Retain/Forget panel and controller are removed;
local-slot create/rename and the standalone digest-free observer remain. The
strict old worker route stays only as non-UI compatibility code, not a second
recommended workflow.

Every worker request requires the exact extension ID and origin, canonical
Backup Center URL, active top-level frame, browser-supplied tab ID and document
ID. The sender document must remain in the source window. A popup, content
script, iframe, second page, reload or replacement document cannot inherit the
custody.

### Launch URL compatibility

The installed launcher opened the page on 2026-12-30, but its first inventory
failed while the popup could still list a slot. The original error grouped
several rejection paths; no live sender fields were collected.

The current tab and a message's script context may report different addresses.
Chromium [copies the context URL into the message](https://github.com/chromium/chromium/blob/main/extensions/renderer/ipc_message_sender.cc)
and [notes that history changes can leave this URL stale](https://github.com/chromium/chromium/blob/main/extensions/renderer/script_context.h).
The page still removes the launch fragment before messaging. The worker now
accepts either the canonical sender URL or the exact launch URL reconstructed
from the validated source. A launch URL needs independent evidence of the
clean page: the browser's canonical tab URL or, if omitted, a fresh check of
the current page. Conflicting tab URLs and unrelated fragments are rejected.
The source/opener, origin, frame, lifecycle, document and custody checks still
apply. No launch parameter becomes a substitute for consent.

The [entry regression](../../test/backup-center/entry.test.ts) connects the
real page and worker route with synthetic tab metadata and IndexedDB. It
exercises a read-only launch and a subsequent inert reload, not a live
provider or a native worker restart.

### Keep the user sequence explicit

The page reads only existing ChatGPT local slots and never creates or renames
one. The user must:

1. choose an existing slot;
2. Inspect its digest-free association state;
3. acknowledge transient custody, durable cross-run/install linkability,
   offline guessing, unresolved identity/owner and the absence of backup/update
   authority;
4. invoke one trusted `Observe & prepare` action; and
5. after the temporary tab is confirmed closed, invoke a separate trusted
   `Retain locally` action before expiry.

Observe rechecks the exact absent slot/revision and source, activates the frozen
ChatGPT source, reuses the bounded ADR-097 observer and returns focus to the
Backup Center best-effort. It never silently starts from page load, Inspect or
Retain. Retain never launches a provider request.

### Recover from a lost opener

After switching tabs, the browser may no longer report the original ChatGPT
tab as this page's opener. Inspect can still read local state. Only a verified
absent result with that opener missing or mismatched gets the private
reopen instruction instead of arming Observe. A present result stays present;
a failed read never becomes absence. If the link is lost between Inspect and
Observe, the worker returns the same fixed instruction before starting the
observer. The page clears consent and tells the user to reopen Backup Center
from the original ChatGPT tab. No tab is reopened automatically.

Do not extend this opener requirement to Retain: its existing document-bound
confirmation remains usable until expiry, including after switching tabs to
check worker inactivity. Reopening the center cannot transfer that confirmation.

### Give the page an opaque single-use capsule, not the pseudonym

After one exact final `observed + closed` generation, the worker creates a
random opaque capsule bound to:

- the browser-provided Backup Center tab and document IDs;
- the frozen ChatGPT source tab/window;
- the exact local slot ID and revision;
- the observation run and finish time;
- the fixed acknowledgement; and
- a one-minute expiry.

The page strictly snapshots and freezes this capsule in a private class field.
It never receives the digest, scope key, raw value or full receipt; never
renders or logs capsule fields; and never writes them to DOM, URL, history,
local/sync/session Web Storage, IndexedDB, clipboard or export. Selection,
acknowledgement, source navigation/removal, page navigation/freeze/discard,
reload, document replacement and expiry discard custody.

The worker stores one session-only SHA-256 commitment over the exact capsule,
exact final receipt and a nonce-salted commitment to the exact observed source
URL. Neither the raw URL nor a second copy of the receipt/capsule is stored.
This is replay-prevention metadata, not a second scope key or durable
association. The existing final request-scope session record remains the only
session evidence and the public observer view remains digest-free. No generic
rehydration or latest-evidence API is added.

### Consume before mutation and survive worker replacement

Retain synchronously removes the capsule from page memory before awaiting a
reply. A restarted worker accepts it only from the same browser document and
tab, validates every capsule field and expiry, rereads the exact final session
generation and recomputes the commitment. It removes the commitment before the
binding mutation is enqueued, then rereads the frozen ChatGPT source and matches
its current tab, window, supported exact URL and non-discarded/non-loading
state against the salted source commitment. A source already closed, moved,
discarded, loading, unsupported or at a different URL when Retain checks it
therefore spends the capsule but cannot create a binding. A second request, copied capsule, newer equal
observation, changed digest, changed target/revision, expired capsule or
replacement document likewise cannot spend the same authority.

After consumption, the existing ADR-106 grammar/local-mutation flights, slot
revision check, canonical encoding, isolated binding transaction and terminal
truth remain authoritative. Exact equality is `unchanged`; a different
association is `conflict`; no replacement is possible. A lost or unknown reply
requires explicit Inspect and never retries automatically. Closing the page
after an accepted write dispatch cannot promise rollback of a transaction that
may already be committing.

Inspect and Forget are also admitted from the exact page but stay digest-free.
Forget removes only the selected binding and leaves the slot, label/revision,
archives and provider data unchanged. The dormant compatibility popup route
remains separately exact and is not broadened.

The source reread is a browser tab snapshot, not an atomic lock through the
later IndexedDB transaction. A completed same-URL reload that is no longer
reported as loading cannot be distinguished from the earlier document, and a
tab can still change after the final check. This residual does not strengthen
the observed scope into account or document identity and cannot roll back a
write already dispatched.

## Privacy and nonclaims

The capsule is a capability and may appear in the exact private page-to-worker
message. It is not a pseudonym and cannot reconstruct one without the protected
session evidence. The commitment is in `chrome.storage.session`, contains no
raw source URL, expires with the browser/extension session and grants no action
without the exact page-held capsule. Reloading or updating the extension clears
it.

This boundary is not encryption or protection against a compromised extension.
It does not establish account, principal, workspace or response-owner identity;
detect passive account switching; bind a conversation; prove list completeness;
authorize capture; discover updates; admit a baseline; export or restore the
association; or enable automatic backup.

## Local implementation evidence

The implementation adds the private page, strict launcher, page-owned lifecycle
controller, exact worker route, opaque capsule/commitment contract and focused
architecture/runtime tests without changing manifest permissions or exposing a
web-accessible resource. The page bundle has a strict CSP and no direct network
path.

Focused parent verification passed 8 files / 259 tests. Independent final
review ran 9 files / 263 tests and reported `ready`. TypeScript, production build,
service-worker runtime closure, formatting and `git diff --check` pass. Lint has
zero errors and the repository's existing 55 warning-level notices.

An earlier pre-review-fix all-files run is not reused as current-head evidence.
Exact-head CI remains the authoritative whole-repository gate.

On 2026-12-30 the same entry test reproduced the inventory failure on the
PR #191 tree and passed on PR #192. The corrected installed Comet page listed
one local slot and reported an absent association on explicit Inspect. This
accepts startup and readback only, not the subsequent observation or write.

In a subsequent installed check, preparation succeeded and the temporary
tab closed. The confirmation expired before Retain. A separately approved
attempt from the original center returned no confirmation after an absent
Inspect. The original error did not identify which check failed; the popup's
public status does not distinguish an earlier observation. See ITH-007 E127.

### Installed retention

The #194 build matched the installed folder and local package. A fresh
Inspect offered acknowledgement. After switching to the extensions tab and
back, Inspect on the same absent slot instead reported the missing link and
disabled acknowledgement and Observe. A new launch from the same ChatGPT
tab restored eligibility. This reproduces the lost-opener condition in Comet;
it does not identify the exact cause of the earlier generic error.

One explicitly approved observation on the new page delivered a confirmation
and closed the temporary tab. The browser showed Liska's worker active, then
inactive. One Retain on that original page succeeded before expiry. Explicit
Inspect found the association. After a confirmed Liska-only reload, opening
a new center and selecting the same sole slot again returned present.

The retained association was left in place. Earlier installed binding-only
Forget and Rename evidence belongs to ADR-106. Current route tests cover
Forget, absent readback and the lack of provider actions during Retain;
the browser check did not independently trace network traffic.

## Acceptance

- The private page is exact-origin, exact-URL, top-frame, tab/document-bound,
  non-web-accessible and CSP-closed, with no new manifest permission.
- The launcher carries only numeric source IDs and removes them from page
  history before runtime operations.
- Existing slots are read-only; Inspect and explicit acknowledgement precede
  Observe, and a distinct trusted Retain click is required.
- Backup Center is the only visible association workflow; the old popup route
  is retained only as exact non-UI compatibility code.
- Only one exact final observed-and-closed generation can mint one opaque
  capsule and session commitment; the page never receives the pseudonym.
- Worker replacement after delivery preserves Retain, while page reload,
  replacement, copied custody, generation/evidence change, expiry and replay
  fail closed.
- Commitment consumption precedes mutation; uncertain writes require Inspect
  and never retry automatically.
- Retain spends and then rechecks the exact frozen source; a source already
  closed, moved, discarded, loading, unsupported or at a different URL creates
  no binding. The documented same-URL/post-check race remains.
- Existing binding bytes, database, equality/conflict behavior, transaction
  truth, Rename exclusion and Forget isolation remain unchanged.
- Public observer/popup replies contain no digest/private receipt, and no new
  catalog, capture, update, export, sync or scheduler consumer exists.
- Installed acceptance proves one explicit page flow, forced worker inactivity
  without extension/page reload, successful Retain/readback, binding-only
  Forget/absent readback and zero provider request from Retain itself.

## Sources

- [ADR-096](096-chatgpt-request-scope-pseudonym-contract.md)
- [ADR-097](097-chatgpt-request-scope-live-evidence.md)
- [ADR-106](106-chatgpt-local-request-scope-association.md)
- [Chrome extension service-worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
- [Chrome runtime message sender](https://developer.chrome.com/docs/extensions/reference/api/runtime#type-MessageSender)
