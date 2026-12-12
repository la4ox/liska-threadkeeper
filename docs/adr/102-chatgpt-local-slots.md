# ADR-102: User-managed ChatGPT local slots

Status: accepted through installed native no-create/create/reopen/rename evidence.

## Decision

Settings provides a separate **ChatGPT local slots** block. A slot is a manually named local organizer, not an account. Each popup inventory starts unselected, including a singleton inventory. New and existing slots have separate explicit Create and Rename paths. Identical display labels are allowed and shown with distinguishable ID suffixes.

- Physical storage: independent IndexedDB `liska-chatgpt-local-slots-v1`, version 1, one out-of-line-key store `slots`. Its only record is canonical UTF-8 JSON of `{schema: 'liska-chatgpt-local-slot/1', provider: 'chatgpt', slotId, label, revision}`. The key equals the ID, `chatgpt-local-slot/1:` followed by 32 lowercase hex digits. The existing strict NFC/display-label envelope applies; revision is a nonnegative safe integer. Bounds: 16 slots, 512 canonical bytes per slot.
- List is existing-only, and returns an empty inventory if the DB is absent. It cannot initialize storage. Incorrect versions, store shape, or noncanonical rows are explicit failures and are not reset or silently hidden.
- Create is a trusted popup click, with the random ID and label fixed synchronously before dispatch. A strict read-write transaction adds the record at revision 0 or reports an already-created exact same record. A different state at that ID is a conflict, even for a formerly identical record whose revision has since advanced.
- Rename is a trusted popup click with an exact ID, expected revision, and a new valid label. One strict transaction compares the revision and writes the new label with an increment of one. A matching label and revision reconcile without writing. Stale revisions are conflicts; no fallback target is selected.
- A request success is not a commit. A lost or unconfirmed mutation result is not automatically retried. A later explicit Refresh reads back the registry; while the same popup lives it can compare the result against the exact requested ID, label and revision. Observation of matching bytes does not prove which request wrote them.
- There is no delete or archive operation, and no persisted selection. No new extension permissions.

## Nonclaims and rollback

No conversation collection, provider request, ChatGPT account discovery, identity verification, authorization, live observation, export, scheduler, or execution authority is introduced. This registry does not read or open Claude storage, and does not replace or extend any Claude owner, route, or schema. A failed or slow list does not gate other Settings or Claude catalog initialization.

Rollback removes the Settings block and the three dedicated routes, ignoring the sibling database. It does not delete, migrate, or reinterpret the stored records. Re-enabling this version can read those records again.

This decision neither accepts nor implements the separate ADR-097
live-observation work. [ADR-106](106-chatgpt-local-request-scope-association.md)
later supplies its own reviewed, explicitly authorized sibling storage contract
without changing these slot bytes or treating a local label/ID as provider
evidence.

## Installed evidence

PR #180's reviewed head `687a486` passed current-head CI, Code Review and
Security Review and merged as `2507ddb`; reviewed-head ancestry was verified.
The exact 70-file installed inventory matched its source at SHA-256
`f88f5f7bdaaa3d9b29d909d2449cf2435a53450d7744c36809a0faaa94c26426`,
with the previous tree retained separately.

Opening Settings first returned an empty unselected inventory. Extension-origin
`indexedDB.databases()` still omitted the sibling domain, proving list did not
create it. An explicit Create then retained `ChatGPT — основной`, ID suffix
`0d20c8`, revision zero across Reload. Explicit revision-CAS Renames produced
revision one with a temporary label and revision two after restoring the final
label, preserving the same ID across both Reloads. No provider tab/request,
conversation, catalog, export, destination, operation or scheduler participated.
