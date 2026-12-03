# ADR-101: Record one Claude update candidate, without dispatch

Status: implemented; positive persistence is synthetic evidence only.

The ADR-100 observation still opens the two source databases existing-only, reads and rereads the same selected owner and paused execution record, and makes exactly the original serial active/archived list requests. Its public comparison receipt is unchanged. No observation opens a decision database.

Only a fresh changed, new, or incomparable observed target is eligible. The seed disposition is separate historical context: unresolved alone does nothing, and is not a permanent veto of a later change. Same and not observed are not candidates. Zero or multiple eligible targets expose no offer. With exactly one, an authenticated popup can receive an opaque random token in a closed private wrapper, not the target, marker, digest or reason.

The worker holds at most one outstanding offer for at most two minutes, bound to the popup document, selected slot, tab/window/URL and the verified top document. Private memory contains the detached target observation and bounded canonical source snapshots. A new check supersedes the old offer. Observable navigation/focus loss latches even if the old selection returns. A different popup, worker restart, expiry or one use invalidates the token. The popup clears its own selection on a new action, slot change, source change or disposal. Neither layer stores the token. No action follows a lost response automatically.

“Record candidate only” is a separate trusted click. It checks the active pinned document without calling the provider, rereads the exact canonical slot/sole owner/paused bytes, reconstructs reason and identity, freezes and hashes canonical decision bytes, and checks the source and pin again before opening storage. This is not re-observation of provider state. Late cancelled reads/hashes cannot append; their shared operation lock is held until they settle.

The fresh IndexedDB domain `liska-claude-slot-candidate-decisions-v1`, physical version 1, contains only the unindexed out-of-line `decisions` store. No existing database version, bytes or schema change. Physical key:

    [provider, slotId, scopeKey, collectionId, seedDigest, conversationKey]

The fixed-order UTF-8 JSON envelope `liska-claude-slot-candidate-decision/1` binds source owner ref/digest, seed digest and SHA-256 of the canonical paused record; target ID and provider-qualified conversation key; decision retain-candidate and fresh reason. Only that target's baseline disposition/marker and observed marker/admission/provenance are included. Marker absence and absence from seed are explicit. The revision is zero, phase recorded, accountComplete and executionAuthorized false, operations empty. There is no timestamp, random durable identity, full inventory, content, headers or URL.

One strict-durability readwrite transaction looks up the exact key: identical canonical bytes reconcile, different bytes conflict. Only an absent key checks capacity and appends. Limits: 64 records globally, 16 KiB per record. No eviction, replacement, deletion, migration, adoption, repair or supersession. A terminal complete event confirms an append; a lost terminal event yields unknown and closes/fences the single-use connection. A later **new explicit observation and click** can reconcile identical bytes. Distinct observations of the same key with different evidence intentionally conflict.

There is no distributed transaction across the source databases, candidate database, browser document and provider. A post-write source check reports context validity separately, without rewriting the storage result. Drift restored to identical bytes between reads and unobservable browser transitions are not ruled out. Popup loss after dispatch may mean the decision was recorded.

Acceptance: installed no-op is the real 12 baseline / 12 observed / 12 same shape, exactly two list pages, disabled record action and no new decision DB. Do not perturb the user's conversations to obtain a positive. Synthetic tests cover positive persistence, concurrency, faults, stale context and recovery. No decision consumer, producer intent, reservation, execution, capture, retry, scheduler or destination dispatch is introduced.
