# ADR-100: Owner-bound manual Claude list update check

Status: accepted for the explicit popup action; no background schedule or baseline execution.

## Decision

“Check updates” is an informed click asserting the visible personal Claude context. It is enabled only for an existing local slot. The request contains exactly the action, click-bound tab/window/exact chat URL, and slot ID. The worker accepts only the extension popup, before transport-generation stripping. Caller-supplied identity, scope, tokens, digests, options or authority are not accepted.

The check uses the existing global Claude list exclusion and the /6 session and page transport unchanged. Before list traffic it opens both databases existing-only. The catalog snapshot reads the selected slot and its complete owner set in one readonly transaction. Exactly one canonical paused owner must match the full source owner of a canonical paused revision-zero execution record, read using a newly constructed provider/slot/scope/collection key. A missing database or record is a stop, not an initialization opportunity.

Only the clicked, pinned top-frame document may run the active-then-archived offset-zero observation: one serial pair, at most 30 active rows and an empty terminal archive. No pagination, detail, retry, download, export or retention. Account admission derives the same scoped header-pair key as /6; the pure terminal list admission consumes the already-projected active body without a third request. Only the saved execution seed targets are compared. Both handles are reread before publication: changed slot, owner set, tuple, revision or canonical serialization stops the action. Store cleanup and a final document/source/deadline check precede success. A sticky session stop wins even over an ordinary concurrent failure, and the shared lock covers outstanding late work.

## What the receipt means

The intersection partitions into equal opaque markers, unequal opaque markers, and incomparable markers (e.g. absent on either side). “Changed” means inequality only, never recency. “New” means present only in this observation; “not observed” means present only in the saved sample, not deleted. Baseline = intersection + not observed; observed = intersection + new. Each side is at most 30; union can be 60. No identities, tokens, headers, digests, raw exceptions or content leave the worker. Success requires two confirmed dispatches and two admitted transport pages. Any stop clears comparison counts; confirmed partial transport stages remain visible. Counters describe validated scripting evidence, not an independent network audit when a scripting reply is lost.

## Limits and non-goals

This is a bounded observation at the existing /6 assurance level. Visible context is a manual assertion; route hints do not prove identity. The session checks the clicked tab, window and top-frame document and latches observable navigation/focus loss; unobservable transitions cannot be ruled out. Two independent local databases and the provider do not provide a distributed transaction. Re-reading detects observable drift, not a change reverted to identical bytes between reads. No persistent lock, migration, mutation, decision, reservation, capture or scheduler is introduced. The old collector, manual export and explicit save remain separate. Tests use synthetic data, fake IndexedDB and simulated Chrome; they are not live provider evidence.
