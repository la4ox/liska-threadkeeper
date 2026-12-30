# ADR-104: One manually admitted Claude snapshot with paused recovery

Status: implemented; installed all-held Inspect no-op accepted 2026-12-04. Synthetic positive acceptance is not an installed or live-provider result.

## Decision and authority

One informed Start click may reserve and dispatch **one** structured detail request for the exact open foreground personal Claude chat. There is no list request, automatic navigation, next-target selection, retry, scheduler, DOM transcript fallback, scroll, attachment acquisition, isolated Artifact capture, Markdown, semantic memory or account-complete result. The existing manual export is unchanged.

The selected slot must have exactly one canonical catalog owner and the exact corresponding [paused seed](099-claude-slot-paused-baseline-persistence.md). The worker independently selects the physical tuple, reads its immutable bytes, derives the provider-qualified conversation key, and checks the clicked target. It can use:

- One seed target marked unresolved, without a candidate for that same target.
- One exactly reconstructed, byte-identical [retained decision](101-claude-candidate-decision.md) for the target, including its reason, source owner/slot/scope/collection, seed, baseline disposition and observed marker. A held seed target can have a **distinct retained observation**, including an incomparable pair with a missing marker. Capturing under that observation does not prove that a provider version changed and does not lift, alter, or reprocess the historical hold.

Unresolved plus candidate is ambiguous and stops. Hold alone, same/not observed alone or no matching target does nothing, creates no operation database, and dispatches nothing. Bad/missing required source evidence is not a reason to manufacture work. Another slot's record for the same conversation cannot supply authority. The source is reread before reservation and again before issue. The user's installed twelve holds/twelve same are still preservation evidence, not twelve confirmed captures.

Provider owner/2 lacks this account-slot and retained-observation admission. Its coordinator, ports and journal remain unwired; sharing a similar CAS discipline is not a license to adopt that domain. ADR-099's paused revision-zero seed and ADR-101's retained bytes are inputs, not queues. There is no candidate consumption, cross-database transaction, schema migration, overwrite of the historical inputs or operation appended to the old records.

## Local authority and crash cuts

The separate physical database `liska-claude-manual-attempts-v1`, version 1, has one unindexed out-of-line store, `attempts`. The key is provider, slot ID, scope key, collection ID, seed digest, conversation key. The bounded private record commits to the exact target and observation, source owner, selected snapshot, paused record and (if present) candidate digests, archive catalog digest, destination plan and stable operation/attempt/capture IDs. No secrets or raw provider bodies are stored here. Destination settings are checked and frozen in memory; the durable plan digest binds the normalized loopback origin and vault folder template. Once the detail is admitted, captured time, routing digest, ordered artifact paths, lengths and SHA-256s are also persisted **before** writing.

One strict-durability IDB transaction checks the bounded inventory and reserves one lifetime charge. A duplicate new click cannot adopt even a newly created reservation it did not previously observe. One outstanding reservation/active attempt globally, at most 64 lifetime records, no eviction. One capture ID minted at first reserve and never reused for another operation. A complete event confirms a local mutation; a request success, timeout or abort request does not. Existing-only opens abort would-be creation inside the actual upgrade event.

| Durable state                                                   | What reopen can do                                                                                                                                                                                            |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reserved                                                        | Inspect; only a fresh explicit Start for that same target, source and destination plan can claim it.                                                                                                          |
| Issued                                                          | A detail may have been delivered. On worker loss, show unknown; no second request.                                                                                                                            |
| Prepared / writing                                              | Exact response scope and artifact plan were committed. Each write has its own pre-write CAS, then a CAS recording the exact verified readback. Loss before that last commit is **not** proof of non-delivery. |
| Confirmed / confirmed-empty / partial / scope-stopped / unknown | Inspect existing facts only. No retry or promotion by inspection. Scope-stopped and unknown also fence the physical owner against another target.                                                             |

Every reopen starts paused. Read-only inspection does not rewrite an orphan; an explicit Recover can mark it unknown, retaining IDs, charge and the confirmed artifact prefix. CAS compares the complete prior record, including revision and attempt identity. Stale tokens, late sink responses, double consumes and duplicate clicks cannot advance a different operation. A lost admission receipt can report zero **confirmed** charges while the real count remains unknown until inspection.

Once preflight has observed an exact reserved attempt, a refused resume reports its known charge even if the foreground, destination, permission or Arm check fails before CAS. Observation confers no authority to release, mutate or replace that reservation. If its row subsequently cannot be found at CAS, the worker reports uncertainty and never recreates it under new IDs.

If the Recover fence aborts or loses its terminal receipt, the reply remains unknown but retains the charge and verified artifact prefix already read. No second fence is attempted. A later Inspect may observe the original in-flight row or the committed unknown phase with the same IDs and evidence.

## Destination-aware readback

The original path verified the destination plan when claiming a reservation
but could display a previous confirmation or offer a reservation after the
address or folder changed. On reopen, compare the stored plan digest with
the same normalized Obsidian origin and vault-path template used at admission.
A matching result describes the earlier verified writes, not a fresh check
of files or the identity of the vault behind that address.

If the destination is disabled, unavailable or different, inspection of a
reserved, confirmed or confirmed-empty attempt reports
`destination-unverified`. Preserve its charge and verified count. No start
is offered. A Start for a reserved attempt also compares the frozen plan
before arming content, and the original transaction still enforces exact
equality. Returning to the original configuration permits a fresh inspection,
not automatic execution. In-flight, unknown, partial and scope-stopped
outcomes retain their existing handling.

The [synthetic restart test](../../test/claude-manual-attempt/resume-window.test.ts)
uses real local execution control with simulated provider and writer responses.
Sixteen separately confirmed targets remain unchanged across worker restart.
An independent seventeenth Start can process one untouched target without
replaying those sixteen. A lost manifest readback instead retains the raw
confirmation and blocks the next target for that owner. This proves neither
automatic traversal nor permission to reuse a receipt for a newer observation.
It does not alter the separate provider checkpoint or its lifetime capacity.

## What is verified

Before charging, the selected popup document must still be present. The worker sends a generation-specific, ephemeral Arm to the exact foreground document. The visible content listener verifies the real extension-worker sender; its reverse metadata echo must identify the original tab, window, top frame, active document, exact URL and origin. The worker rechecks its host/scripting permissions, the configured loopback destination, the source pin and the popup. Echo has **no** provider or staging capability. Missing sender metadata, unsupported Chromium context inspection, lost echo, popup loss or a replaced/hidden document stops before the reservation. Every exit retires its own arm. Read-only Inspect never arms. Closing an already-submitted popup cannot undo a committed operation or external effects.

After issue and the content module load, a separate one-use foreground grant rechecks the pin and permissions immediately before the provider call. Local visibility loss, navigation and pagehide invalidate the Arm even when visibility later returns. An open popup can own focus while its tab is visible; this is why document focus alone is neither necessary nor sufficient. These are observations, not a transaction with the browser.

An exact trusted popup, selected slot, explicit same-visible-context assertion and pinned top document authorize one request, **not** an assertion about the current server-side workspace. The worker checks active tab/window/URL, permission and the pinned top document and latches observable navigation/focus loss. The content script admits only the extension worker, one pre-bound intent and one detail for that document. Before body acceptance or any write, the actual response's organization must match the route and its organization/workspace header hash must equal the immutable owner scope. Missing/mismatch: one charged attempt, no sink, no retry. A same-URL live workspace change cannot always be excluded _before_ the request. Browser transitions that leave no observable evidence cannot be ruled out.

Obsidian-only, already enabled and configured, is deliberate: an ordinary File completion plus the observed path is not an independent byte readback. The ordinary bounded inline/staged archive writers keep the raw → manifest → canonical order and existing-path preflight. The only accepted success is a terminal Obsidian length and SHA-256 readback equal to the precommitted descriptor for every required artifact. Archive metadata and messages are never presented as a whole-account or whole-conversation completeness guarantee.

Raw artifacts over 16 MiB and canonical artifacts over 32 MiB use a dedicated manual staging route; the ordinary export-token route is unchanged. Only the currently requested precommitted artifact may stage bytes, under its exact operation, attempt, capture, generation, tab and document. The worker owns the random stage ID. It admits sequential canonical base64 chunks of 512 KiB (final chunk may be shorter), with an idempotent acknowledgment for an identical immediately preceding chunk and no second append. Sealing checks the declared size and SHA-256 in the existing OPFS stage store. The writer accepts only that sealed ID and descriptor. A foreign generation, forged descriptor, expired worker or ordinary exporter cannot claim it. Uncertain acknowledgments do not authorize another destination write; cleanup waits for outstanding stage/writer work and releases only owned stages. Browser/process loss can leave temporary stage data pending existing housekeeping, never a confirmed destination receipt.

- **Confirmed:** a nonempty admitted detail, complete requested artifact set, no pending attachment acquisition and verified raw, manifest and canonical bytes.
- **Confirmed empty:** the exact admitted detail explicitly has an empty message array and null current leaf; the manifest records that limited observation, and both raw and manifest are verified. No invented canonical or reading note.
- **Partial:** verified preservation may exist without a usable canonical or full requested asset coverage, or a required sink explicitly did not dispatch. Keep the verified prefix; never infer later artifacts.
- **Unknown:** unconfirmed provider, transport, storage, lifecycle or sink outcome. A write may have reached its destination without a corresponding local receipt. Actual external delivery and IndexedDB are not one atomic transaction.

The popup exposes only fixed states, confirmed charge/artifact counts and false account completeness. If the source DB cannot be read, a separate existing-only slot/exact-target lookup can show known charges and verified-prefix counts with neutral unknown status, never grant a start. Only the exact selected binding can show a resumable reservation; other outstanding targets stop without revealing identities. It neither receives nor renders titles, URLs, IDs, digests, paths, provider text, raw errors or credentials in receipts. Public requests carry only the click-bound selection and assertion, never execution IDs or destination settings. Closing/reopening does not dispatch. Rollback to an older build ignores the separate operation DB; uninstalling or clearing storage is not rollback.

## Acceptance

Exercise [the local operation suite](../../test/claude-manual-attempt/operation.test.ts), [crash cuts](../../test/claude-manual-attempt/storage.test.ts), [real transaction receipt loss](../../test/claude-manual-attempt/faults.test.ts), [the connected producer/writer and reserved restart](../../test/claude-manual-attempt/connected.test.ts), the [registered staging route](../../test/claude-manual-attempt/transport.test.ts), and source/popup boundaries. The isolated native Chromium harness runs at a **file origin**, under a disposable profile: it proves physical IndexedDB lifecycle/CAS only, not an extension origin, installed sender metadata, live headers, vault or positive provider flow. Synthetic Chrome/HTTP and OPFS tests do not change those limits.

The exact reviewed current-main build and recoverable installation receipt are
recorded in [STATUS.md](../../STATUS.md). On 2026-12-04, the existing primary
Claude slot and visible personal chat were selected and **Inspect only** was
clicked. The fixed receipt reported zero eligible targets, no work started,
paused state, unknown account completeness, `0 of 1` request budget charged and
zero verified artifacts. Start remained disabled and was not clicked. This
accepts the installed popup/worker/local-source all-held no-op only. It is not
an independent enumeration proving operation-database absence, and because the
no-op does not Arm content it does not prove installed sender/content parity,
provider response scope or real-vault producer/sink behavior.

A live positive still requires a genuinely eligible target, the user's separate
explicit click and the configured destination; never perturb real data or lift
a hold to obtain it.
