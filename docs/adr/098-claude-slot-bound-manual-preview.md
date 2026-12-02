# ADR-098: Slot-bound Claude baseline preview

Status: accepted after exact-head review and one installed trusted-click preview on 2026-12-02.

## Decision

The private Snapshot Catalog page can compare its newly built manifest-only report with the observed Claude targets for **one existing local slot**. Loading the page only lists display labels/opaque IDs. The user chooses a slot, attests that the chosen archive root belongs to it, then clicks Preview. Changing the catalog or slot clears the attestation and invalidates late replies. Nothing remembers a choice, persists a seed, or initiates an operation.

Cancelling the native folder picker with no selection preserves the current report. Any nonempty replacement attempt revokes the prior archive/report/download/preview state before the new folder is admitted. A rejected replacement therefore cannot silently re-arm the hidden prior root; the user must explicitly select and build it again.

Two dedicated messages are admitted before ordinary transport-generation stripping: `listClaudeSnapshotPreviewSlots` (only the action) and `previewClaudeSlotBaseline` (action, slot ID, literal `manual-same-slot-archive-root`, canonical catalog UTF-8 text). Chrome JSON transport does not preserve a typed array. There is no caller owner, provider, collection, scope, destination or execution option. The worker admits only the exact same-extension Snapshot Catalog document, rejecting other pages, URLs, frames, origins or non-active documents. Errors contain fixed codes, never native prose.

The adapter wraps the existing `openAccountCatalog` open request so that **any** upgrade is aborted before schema initialization, including a concurrent deletion/open race. An absent store is unavailable, not created. Inventory uses `listSlots()`; preview uses `listOwners(selectedSlotId)`, requires exactly one decoded owner, and closes the handle in either case. The existing picker facade re-exports its pure field/row/inventory helpers from a read-only module so its legacy adoption request parser is not bundled into this page.

## Evidence and identities

The worker enforces 1 MiB UTF-8, JSON depth 8, 4,096 selected files and 128 manifest occurrences, then runs exact canonical catalog admission and SHA-256. Every admitted provider/ID routing key is independently recomputed. No raw files, bodies, absolute/relative paths or manifest bytes enter this message. Owner admission remains bounded at 30 targets. No provider requests, storage writes, downloads or export dispatches belong to this comparison.

The private, ephemeral `liska-claude-slot-target-seed/1` retains the exact owner tuple (provider, slot, observed scope and immutable collection ID), SHA-256 of canonical owner bytes, canonical observed inventory/order/markers, catalog digest, attestation and target dispositions with provider-aware conversation keys. Its seed digest hashes the fixed-field UTF-8 JSON body excluding the digest itself. Identical evidence and owner reproduce identical digests; identical conversation keys across slots are routing identities, not authority to share a hold.

- A valid manifest identity is a **preserved-manual-hold** only for a matching member under this manual same-slot attestation. It is not a completed historical owner operation or confirmation of completeness, destination bytes, freshness, or unchanged attachments.
- All other owner targets are **unresolved**, never ready/eligible to capture. Invalid and unsupported occurrences are skipped, distinct valid nonmembers are counted outside, repeat valid occurrences are duplicates. “Captures” here counts valid manifest occurrences in the supplied archive, not new work.

Only `liska-claude-slot-preview/1` leaves the worker on preview: fixed status/code/evidence, targets, holds, unresolved, outside, skipped, duplicates, captures, and `executionAuthorized:false`, `providerRequests:0`, `exportDispatches:0`. The selected slot is already visible in the picker; no owner, target ID, digest or path is returned. The original optional “Save private JSON” button still saves only the original manifest catalog, never this comparison.

## Consequences

Old account-catalog-owner/1, snapshot plan/1, provider owner/2, DB schemas and stored bytes are untouched. This adds no provider execution, automatic retry, journal operations, coordinator, scheduler, data migration or persisted progress. Reopen and rebuild to reproduce a preview with a fresh explicit selection and attestation. A false user attestation cannot be detected from capture/1 manifests: they record no account binding. A durable execution protocol would require separate design and review; it must not silently turn these dispositions into dispatch or historical completion.

## Installed acceptance

PR #172 exact head `4ca5983` passed CI, Code Review and Security Review without findings and merged as `dca0fbe`; reviewed-head ancestry was verified. The hash-matched 70-file build was installed through a preserved rollback, retaining all 11 observed Drive upload hardlinks, and the unpacked extension reloaded successfully.

The user selected the existing Claude archive root. Its page selection aggregates exactly matched an independent filesystem read: 72 files / 10,249,438 bytes and 12 manifests / 29,299 bytes. Building the manifest-only catalog returned 12 valid unique entries and 39 unassociated files without changing selected files. One explicit slot selection, checked attestation and trusted Preview click returned: 12 targets, 12 manual holds, 0 unresolved, 0 outside, 0 skipped, 0 duplicates and 12 valid manifest occurrences.

This receipt accepts only installed page/route/native-IndexedDB liveness and the aggregate privacy boundary. It does not upgrade any hold to completion, verify canonical or asset bytes, prove the manual account association, authorize a reservation or establish update freshness. No provider request, export dispatch or preview persistence followed.
