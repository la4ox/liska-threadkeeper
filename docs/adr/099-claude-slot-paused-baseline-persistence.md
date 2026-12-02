# ADR-099: Save one paused Claude slot baseline locally

Status: accepted after exact-head review and installed create/reload/reconcile acceptance on 2026-12-02. ADR-098 accepted only the read-only preview.

## Decision

The Snapshot Catalog keeps its read-only inventory and preview. A separate trusted **Save paused baseline** click is enabled only after a successful current preview. It consumes that preview. Slot, attestation, catalog replacement (even a rejected nonempty selection), new preview, and page disposal invalidate old receipts; reopening restores no choice or consent. No automatic save or retry. Revoking a selection discards late UI results; it does not undo an already submitted save.

The new `saveClaudeSlotPausedBaseline` action accepts exactly the same inputs as Preview: slot ID, the literal same-slot attestation, canonical catalog UTF-8 text. No page-supplied owner, scope, collection, target, digest, decision or destination. The worker admits only the exact extension-owned Snapshot Catalog sender and reopens the existing account catalog without creating/upgrading it. It requires exactly one owner for the slot and derives a fresh seed with ADR-098's canonical catalog and identity checks. A preview receipt is not a capability the worker trusts.

Only then can Save open/create `liska-claude-slot-execution-owner-v1`, physical version 1, one unindexed out-of-line `owners` store. The physical key is exactly `[provider, slotId, scopeKey, collectionId]`. A strict readwrite transaction counts records, checks that key and adds only if absent. Byte-identical canonical evidence reconciles as already created, including at capacity. Different bytes conflict. No overwrite, adoption, migration, repair, eviction or delete. Creation is confirmed only on transaction completion. Abort, quota, blocking and unsupported versions stop; missing terminal confirmation fences the handle and reports an unknown result. Another explicit preview/save can reconcile the committed bytes after reopening.

## Private record and public receipt

`liska-claude-slot-execution-owner/1` contains the canonical detached source account-catalog owner and the complete accepted `liska-claude-slot-target-seed/1`: source owner digest, full binding, inventory/markers, archive catalog digest, attestation, immutable target dispositions and conversation keys, and seed digest. Private reads decode the source against the physical tuple, reconstruct provider-aware conversation keys and seed/owner hashes, and require byte-for-byte canonical equality. The archive catalog itself, unrelated identities, paths and files are not retained. A digest is an integrity check, not proof of the user's manual association or a fresh verification of the old archive.

Phase is `paused`, revision 0, `accountComplete:false`, `executionAuthorized:false`, empty decisions and operations. Every matched target remains a manual preservation hold. An unresolved target is not pending work. Missing or unknown completeness is not promoted to complete. Fixed limits: 30 observed targets, 64 owners, 128 KiB per initial record; a 256 KiB record ceiling and 64 decisions/64 operations reserve bounded headroom, not permission to append. Any future repair or update requires a separate append-only decision design. This slice exposes no such mutation.

Only the fixed `liska-claude-slot-paused-receipt/1` leaves the worker: created, already-created or stopped, closed code, bounded target/hold/unresolved counts, zero decisions, operations, provider requests and export dispatches, and false completeness/authorization. Stopped counts are zero, not a description of the existing private record. Losing the message response is not proof a write failed.

## Boundaries and acceptance

The older account-catalog-owner/1, snapshot plan/1 and provider owner/2 schemas, records and owners are unchanged. No coordinator, scheduler, reservation, provider traffic, export, archive writes or execution. A rollback to the prior build simply ignores the separate DB. Clearing extension storage or uninstalling is not a rollback strategy.

Local tests exercise twelve holds and zero operations with synthetic data, canonical re-derivation, strict concurrent insert/reconcile/conflict, faulted transactions, read-only preview, exact sender and stale UI responses. Installed acceptance is separate: explicitly select/attest/preview, save 12 holds with zero operations, reload the worker/extension, reselect/attest/preview and repeat Save for an exact already-created receipt. Verify absence of provider/export activity. This is evidence for local persistence only, never a completed or verified backup.

## Installed acceptance

PR #174 exact head `ef77308` passed CI, Code Review and Security Review without findings and merged as `9d5f987`; reviewed-head ancestry was verified. The reviewed 70-file tree was installed with SHA-256 `2905e710d79b01e0cde525ed4317df9c3ba338f572f434de199f38d68a8e15f5`, preserving all 30 observed Drive upload hardlinks in a separate rollback, and Comet reloaded the unpacked extension.

The first explicit Build / slot / attestation / Preview / Save sequence returned `created`: 12 targets, 12 manual holds, 0 unresolved and 0 operations. After a real extension Reload, a fresh explicit archive selection and the same sequence returned `already-created` with the same counts and still zero operations. No provider request, export dispatch, archive mutation, decision, reservation, retry or scheduler action followed.

This accepts native IndexedDB persistence and canonical reconciliation across an extension restart. It does not prove account completeness, snapshot completeness, marker freshness or any execution path. The immutable holds are now a durable comparison baseline for a separately reviewed provider-specific update observation.
