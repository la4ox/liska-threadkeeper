# ADR-105: Export one pristine Claude owner recovery capsule

- Status: Accepted; installed export verified
- Date: 2026-12-11
- Base main: `8ea2ee16e45e2d65ec9dbd63dc3f64a33d5eddd7`
- Scope: deterministic private export of one validated, quiescent paused Claude owner; no import, restore, provider, archive, execution or scheduler authority

## Context

The canonical Claude archives survived while the extension-owned control state
did not. The same browser profile and extension ID were present, but no prior
account-catalog IndexedDB remained. That observation does not establish why the
storage disappeared or prove continuous profile state.

The installed workflow then created a **new** current-account slot and owner,
rebuilt a manifest-only catalog from the preserved archive, re-attested that
archive to the new slot and saved a new revision-zero paused seed. After a real
extension reload, local Inspect again reported zero eligible work, zero charged
reads and zero verified artifacts. This is a new baseline, not recovery of the
old slot ID, collection, markers, decisions, operations or permissions.

Archive manifests do not contain the account binding or the control ledger.
IndexedDB can be treated as a rebuildable projection only for facts that have a
separate portable source. The next slice therefore preserves the new pristine
control inputs before adding another durable ChatGPT association.

## Decision

### Export exactly three canonical records

One explicit private-page action may prepare a capsule for one explicitly
selected Claude slot only when the worker independently observes:

1. the selected canonical account slot and exactly one canonical account owner;
2. the exact matching canonical revision-zero paused execution-owner record;
3. no retained candidate decision for that physical owner; and
4. no manual-attempt record in any phase for that physical owner, across all
   seeds and targets.

The capsule contains the original validated canonical bytes for exactly the
slot, account owner and paused execution owner, in that fixed order. It does not
contain opaque browser database files or a second authoritative decoded copy.
Each descriptor binds a fixed logical role and storage schema, its strict
physical key, byte length, SHA-256 and canonical base64 payload.

The fixed envelope declares export-only purpose,
`accountComplete:false` and `executionAuthorized:false`. It records only the
bounded fact that the candidate and attempt checks completed with no matching
row and that the bracketing source reads matched. A canonical UTF-8 body is
hashed once; the final envelope adds that SHA-256. There is no timestamp,
machine/profile/build identity, random export ID or source identifier in the
filename. Identical accepted state yields identical capsule bytes.

Hashes detect accidental corruption and bind the envelope. They are not
authentication, provider identity proof or protection against an attacker who
can rewrite both payload and hashes.

### Existing-only, byte-exact observation

All four databases are opened existing-only. Missing optional candidate or
attempt storage is accepted as absence without initializing it. Missing source
storage, malformed or unsupported schemas, unreadable transactions, limits,
timeouts and unknown terminal outcomes stop the export.

The selected slot plus its complete owner set are read in one catalog
transaction. The matching paused owner is read by its physical key. Original
bytes are detached only after their existing codecs reconstruct and prove exact
canonical equality. The worker performs two matching source reads and two
matching candidate/attempt absence observations around validation and hashing.
Any drift, extra selected owner, nonempty embedded history or selected-owner
candidate/attempt row stops.

A short existing Claude local-operation exclusion blocks the already-gated
collector/list, candidate-save, update and manual-run routes during preparation.
Paired reads remain the drift defense against other local source changes. The
exclusion does not create an atomic cross-database snapshot and cannot exclude
DevTools edits, storage clearing, older extension contexts or invisible ABA
changes. It ends before a file dialog.

Unrelated owners may exist but are neither included nor exposed. The v1
candidate/attempt gate is physical-owner-wide: a retained row for another seed
or target of the selected owner still stops. Supporting operational history
requires a wider future capsule and omission/fence policy.

### Private page and download

A new extension-private page starts with no selected slot and no prepared
payload. The trusted Prepare click sends only the action, explicit slot ID and a
fixed acknowledgement. The page cannot supply owner, scope, collection, key,
digest, record bytes, options or authority. The worker admits only that exact
top-frame extension page before ordinary transport-generation stripping.

The acknowledgement states that the file is unencrypted, contains the local
slot label plus stable conversation identifiers, markers and archive
fingerprints, contains no chat messages and cannot restore or execute anything
in this version. Selection, acknowledgement or page-lifecycle changes invalidate
prepared bytes.

Prepared private bytes return only to the exact page. Public receipts contain
fixed status/code and bounded aggregate counts/bytes, never labels, IDs, scope,
collection, conversation identifiers, markers, catalog digests, hashes or raw
bytes. The page owns a Blob URL and uses the neutral filename
`liska-owner-recovery-capsule.json` with Save As and uniquification. A data URL
is forbidden.

Download state distinguishes prepared, requested, browser-complete,
failed/interrupted and unknown. A numeric download ID is not completion;
browser-complete is not independent disk-byte verification. Listeners precede
dispatch, Blob URLs are revoked safely and no unknown or failed outcome is
retried automatically.

## Installed acceptance

PR #188's exact reviewed head passed CI, Code Review and Security Review without
findings or review threads and merged into `main`. The reviewed 79-file build was
installed byte-identically with rollback retained, then only Liska was reloaded.

One explicit installed selection and acknowledgement prepared exactly three
records. A separate Save As retained one 18,618-byte capsule. The chooser lasted
past the page's 30-second observation window, so the page correctly reported an
unknown outcome; the browser later reported completion and independent disk
inspection verified the fixed schema/purpose/role order, envelope hash and all
three record lengths and hashes.

A second installed preparation after that save produced an 18,618-byte
verification file that was byte-identical to the retained capsule. This proves
the three canonical source records remained unchanged across export and the
installed encoder was deterministic for that state. The temporary duplicate was
removed after comparison. No provider request, archive write, import, restore or
execution occurred.

## Nonclaims and rollback

The capsule does not contain chat/archive bytes, credentials, destination
settings, current browser context, scheduler state or unrelated slots. It does
not re-attest the old archive association or prove freshness, completeness,
identity, atomicity or disk durability.

There is no import, restore, migration, deletion, patch or execution consumer in
this decision. Future import must be quarantined and execution-fenced. It must
not infer that an old capsule remains safe merely because candidate/attempt
stores were empty when exported; later lifetime charges and fences may exist.
Rollback ignores the new private page and code and does not erase an already
downloaded file.

## Acceptance

- Exact synthetic canonical bytes round-trip through fixed base64, record hashes
  and envelope hash without changing the source stores.
- Wrong schema/key/binding/hash/length/base64/UTF-8, unknown fields, oversize,
  missing records, zero/multiple selected owners and noncanonical bytes stop.
- Missing optional candidate/attempt databases leave no database; every retained
  candidate and every manual-attempt phase for the selected physical owner stop;
  unrelated owners do not enter the capsule.
- Matching rereads pass; source/cardinality/absence drift, timeout, abort,
  unknown completion and late callbacks produce no stale prepared payload.
- Foreign senders, URL/query variants and extra/accessor/generation fields stop
  before storage access.
- Opening and preparing never download. Only a fresh trusted Save dispatches one
  page-owned Blob; terminal-before-ID, wrong-ID, interruption, callback loss,
  timeout and page closure retain honest download state without retry.
- Runtime closure imports no provider, content-Arm, archive mutation,
  destination, manual-run/writer, scheduler or ChatGPT authority.
- Installed acceptance includes one explicit retained export, independent
  capsule byte/hash inspection and a byte-identical second preparation proving
  the source records remained unchanged. It did not require or authorize an
  import test.
