# ADR-106: Retain one explicit local ChatGPT request-scope association

- Status: Implemented and reviewed; binding/storage boundary retained, same-worker consent transport superseded by ADR-107 after installed liveness failure
- Date: 2026-12-12
- Base main: `fb1957ce92e0f00cf3953b3f4addd332d85505ec`
- Scope: durable local retention of one accepted ADR-096 request-scope pseudonym beside one explicitly selected existing ChatGPT local slot; no account identity, catalog, capture, update-discovery, export, execution or scheduler authority

## Context

[ADR-096](096-chatgpt-request-scope-pseudonym-contract.md) defines a full
domain-separated SHA-256 pseudonym of one exact accepted
`ChatGPT-Account-ID` input. It is intentionally stable and linkable across runs
and installations. It is not anonymization: low-entropy inputs may be guessed,
provider value reuse may conflate distinct real accounts, changed values may
split one account and a cryptographic collision remains possible.

[ADR-097](097-chatgpt-request-scope-live-evidence.md) accepted one installed
evidence-only observation. Its private final receipt proves only that Liska's
trusted-at-birth JavaScript wrapper accepted a caller-side header projection and
the exact original Fetch promise reached the bounded response gates. It does not
prove browser-native wire bytes, account/principal identity, response ownership,
list completeness or account continuity. The pseudonym currently remains in
worker-private session evidence and is prohibited from durable storage.

[ADR-102](102-chatgpt-local-slots.md) separately retains user-managed local slot
labels. Its canonical `/1` record is exactly `{schema, provider, slotId, label,
revision}` in a one-store database. Extending that record or database would
break existing strict readers, couple presentation renames to identity-adjacent
state and expose the pseudonym through ordinary slot inventory.

The user explicitly accepted durable local pseudonym retention with these
limits on 2026-12-12. This decision creates a narrow association, not an account
owner.

## Decision

### Keep the association in a sibling database

Create `liska-chatgpt-local-slot-scope-bindings-v1`, version 1, with exactly one
out-of-line-key store named `bindings`. The full immutable ChatGPT local
`slotId` is the physical key. Existing slot bytes, revision semantics and
database shape remain unchanged.

One canonical binding record uses schema
`liska-chatgpt-local-slot-scope-binding/1` and contains only:

- provider `chatgpt` and the exact slot ID;
- the versioned ADR-096 scope key;
- fixed ADR-096 derivation-schema and ADR-097 evidence-schema attribution;
- relation `accepted-client-request-input`;
- `crossRunLinkable: true`; and
- `scopeBinding`, `responseOwner` and `principal` fixed to `unresolved`.

It contains no label, slot revision, raw header value, preimage, route, carrier,
nonce, run/timestamp, tab/document identity, conversation data, catalog,
baseline, archive reference or full session receipt. Canonical UTF-8 bytes are
capped at the exact 515-byte v1 envelope and the complete physical inventory is
capped at 16 records. The unrelated local-slot record keeps its existing
512-byte limit unchanged.

Only explicit Retain may initialize the database. Inspect, Prepare, a discarded
popup consent flow and Forget use existing-only access and never create missing storage. An absent
record may be retained, exact canonical equality is idempotent `unchanged`, and
a different record for the same slot is `conflict`. V1 has no replace, rebind,
history, alias, migration or merge operation. Equal pseudonyms may exist under
different user-selected slots but grant no deduplication or shared authority.

### Retain only same-worker final evidence through two explicit actions

The existing ADR-097 observer and public digest-free view remain unchanged. A
private same-worker witness becomes eligible only after the worker itself
successfully commits an exact final `observed + closed` session receipt. A
worker restart never reconstructs that witness from `storage.session`, even when
the old public final view remains readable.

With an existing slot explicitly selected, the user first invokes digest-free
Inspect. Only an observed `absent` result can proceed toward retention; an
observed `present` result permits Forget instead. An unchecked acknowledgement
explains durable local linkability, possible guessing, transient raw input,
unresolved identity/ownership and the absence of update or backup authority.
The user must check it before a trusted Prepare click.

Prepare acquires the shared ChatGPT grammar flight, snapshots the exact private
final receipt generation and verifies the selected slot and revision. It does
not reopen binding storage; the explicit preceding Inspect is a UI prerequisite,
not an authority claim. Prepare returns only a short-lived opaque random handle
and fixed digest-free status. The handle is memory-only, single-use, bound to the
exact slot/revision and popup document when available, expires, and disappears
on worker restart.

A separate trusted Retain click sends only that handle, the frozen slot and
revision and a fixed acknowledgement. The worker consumes the handle before
awaiting, reacquires the grammar and local-mutation flights, revalidates the
exact same private receipt generation and slot revision, and only then commits.
It also re-reads the current binding state before mutation, so an Inspect/Retain
race still becomes unchanged or conflict. It never substitutes the latest receipt. Selection, acknowledgement, refresh,
rename, popup lifecycle, evidence replacement, expiry or restart invalidates the
prepared consent.

Selection, acknowledgement and lifecycle changes discard the handle from the
popup; there is no cancellation route that sends it back to the worker. The
unreachable worker entry simply expires. This creates no retention authority
without the separate exact Retain request.

This slice never launches a ChatGPT observation. If no eligible same-worker
receipt exists after installation, a separate explicit authorization is needed
for one fresh ADR-097 observation before retention can be prepared.

### Serialize local mutation and preserve transaction truth

Rename and Retain/Forget share one worker-local exclusion. Binding mutation
revalidates the selected slot revision immediately before its separate-database
write. This closes current-worker Rename/association races but is not an atomic
cross-database transaction and cannot exclude older contexts, DevTools, external
storage clearing or invisible ABA changes.

Strict-durability transaction completion, not request success, determines a
confirmed mutation. Timeouts, aborts, quota errors, version changes, callback
loss and unknown terminal outcomes never retry automatically or report success.
After a write was enqueued, an unknown terminal outcome keeps the local mutation
exclusion held until a late terminal event or replacement of the current worker.
The user must Inspect for readback; Inspect itself remains available.

### Inspect and forget without widening authority

An explicit selected-slot Inspect returns only `present`, `absent` or fixed error
status. Those words describe a local record, not an account binding. It never
exposes the pseudonym or private receipt. A trusted Forget
action removes only that slot's binding, verifies terminal outcome and leaves
the local slot, label/revision, archives and provider data untouched. Forgetting
local state cannot erase separately exported copies or rotate a deterministic
pseudonym.

Rename changes only presentation and follows the immutable slot ID. A later
explicit observation may compare equal, differ or be unavailable; equality still
means only equal accepted client-side input. A different scope key cannot
silently replace the retained association.

## Privacy, recovery and nonclaims

Public requests, replies, UI, logs, filenames, telemetry, clipboard, synced
storage and ordinary exports contain no raw value, preimage, digest, scope key or
private receipt. Database separation is an authority boundary, not encryption
or protection against a compromised extension.

Retention is not backup. Browser control storage may disappear, as the Claude
control-state incident demonstrated. This slice deliberately has no export,
import or restore. Before a retained association becomes a dependency of
catalog admission or update discovery, a separately acknowledged private
export-only artifact must preserve the exact slot and binding with integrity
checks and no restore/execution authority.

The association does not identify an account, principal, workspace or response
owner; detect passive account switching; establish list completeness; bind any
conversation; authorize capture; admit a baseline; discover updates; or enable
automatic backup. Update discovery and scheduling remain blocked behind later
reviewed gates.

## Local implementation evidence

The implementation adds the isolated canonical registry, strict original-envelope
worker route, same-worker witness, short-lived consent handle, local mutation
flight and selected-slot Settings controls without changing the existing slot
record or ADR-097 public view. A final repair makes every Retain/Forget result
clear the last Inspect state: only a new explicit Inspect may enable the next
`present → Forget` or `absent → Prepare` branch.

The final relevant matrix passes 95 test files with one skipped and 2,382 tests
with two skipped. TypeScript, formatting, Idea Threads validation, production
build and package checks pass. Lint has zero errors and only the repository's 55
pre-existing warning-level notices. Two independent reviews report `ready`
after the Inspect-state repair and its retained/unchanged/conflict regressions.

The serial all-files run passed 459 files / 14,321 tests with one file and three
tests skipped. One unrelated synthetic provider lifecycle harness produced an
empty receipt under aggregate load, then passed its exact 65/65 isolated rerun.
Exact-head CI remains the authoritative coverage gate.

The final production tree contains 79 files / 6,563,490 bytes. The private
binding schema and database-name literals occur only in the worker bundle;
manifest permissions are unchanged. The 2,921,549-byte ZIP has SHA-256
`5a470f9a4b4dc480c740decd453da6707bea59f153b4d42f4384249af4363199`
and all 79 entries match `dist` by path, length and SHA-256. No installed/native
storage or fresh provider observation is claimed yet.

## Installed checkpoint — partial acceptance

PR #190 merged the exact reviewed head `352e991` as `79850f9`. On 2026-12-13
the installed Comet tree matched reviewed `dist` across all 79 files and
6,563,490 bytes by path, length and SHA-256. Extension-origin storage had no
physical binding-database-name match after slot inventory and an explicit
absent Inspect.

One separately authorized fresh ADR-097 observation reached the public
digest-free `observed` receipt and cleaned its temporary tab without Show more
or retry. The normal selected-slot sequence then reached absent Inspect,
acknowledgement, Prepare, Retain and an independent present Inspect. A real
presentation-only Rename and restoration preserved present Inspect state. The
only provider tab belonged to the separate observation; association and Rename
actions launched none. These facts do not strengthen the unresolved identity,
response-owner, wire-byte, list-completeness or continuity claims.

Action-time-confirmed Forget then reported that only the association was
removed, leaving the slot and archives unchanged. A separate Inspect reported
the association absent. The immediately attempted explicit re-retain path
stopped at Prepare with `evidence-unavailable`: the current worker no longer
held an eligible closed observation, and no write or automatic retry occurred.
The association is currently absent.

Final installed acceptance is still open. It requires a separately authorized
fresh observation, re-retain/readback and extension reload persistence. The
partial local receipt is
`LISKA-CHATGPT-LOCAL-SCOPE-ASSOCIATION-INSTALLED-CHECKPOINT-20261213`; it stores
only safe aggregates and no label, digest, scope key or local identifier.

Two further separately authorized fresh observations each reached the public
digest-free success receipt and cleaned the temporary tab. In both attempts the
worker-private witness disappeared before the later popup Prepare action, which
stopped `evidence-unavailable` without a write or retry. This repeated installed
failure rejects faster clicking as an acceptance strategy. ADR-107 supersedes
only this same-worker consent transport; the sibling binding database, canonical
record, Inspect/Forget behavior and every nonclaim in this ADR remain in force.

## Superseded consent transport

[ADR-107](107-private-backup-center-scope-custody.md) moves explicit observation
and Retain into one exact private extension document. The page holds only an
opaque, document-bound, single-use capsule; a session commitment allows a
replacement worker to validate that capsule against the exact final generation.
No pseudonym is exposed to page code, and reload/navigation/expiry still fail
closed. Installed acceptance now follows ADR-107 rather than requiring an
impractically same-worker popup sequence.

The old popup association panel/controller is no longer shipped. Its exact
worker route remains only as dormant compatibility code; Backup Center is the
single user-facing retention path.

## Acceptance

- Existing local-slot canonical bytes, create/rename/revision behavior and
  inventory remain byte-compatible.
- Binding codec/storage enforce exact schema, key, canonical bytes, bounds and
  complete inventory; nonmutating paths do not create the database.
- Retain-only initialization, exact idempotence, different-value conflict,
  transaction-terminal truth and fail-closed corruption/fault behavior pass.
- The historical popup implementation permits only a same-worker exact final
  observed-and-closed receipt to mint its handle; restart, replacement,
  stopped/interrupted/blocked/malformed evidence, expiry and handle reuse stop.
  ADR-107 supersedes that liveness requirement with an exact private-document
  capsule and restart-stable single-use commitment.
- Both consent contracts freeze selection and revision before awaits; ADR-107
  additionally binds the page document and source. Rename, selection,
  acknowledgement and lifecycle races cannot silently retarget.
- Inspect and Forget are digest-free, existing-only and affect no slot/archive;
  uncertain outcomes require readback without retry.
- Public/runtime closure contains no pseudonym consumer in catalog, capture,
  update, scheduler, export or generic execution paths and adds no permission.
- Installed acceptance now follows ADR-107: absent Inspect/Observe without
  Retain creates no binding database, one explicit page-held capsule survives
  worker replacement and Retain survives extension reload, Rename preserves the
  association, Forget removes only it, and Retain itself creates no provider
  request or tab.

The required fresh observation, private association export and any later
catalog/update use are separate explicit tails.
