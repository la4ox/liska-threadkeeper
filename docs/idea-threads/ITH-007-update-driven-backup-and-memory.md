---
title: "ITH-007 — Update-driven backup before living memory"
type: idea-thread
permalink: ith-007-update-driven-backup-and-memory
tags: [idea-thread, backup, automation, discovery, memory]
thread_id: ITH-007
thread_state: growing
privacy: repository-safe
opened: 2026-10-31
last_turn: 2026-12-30
---

# ITH-007 — Update-driven backup before living memory

The project is moving from manual export toward a local archive ecosystem, but
daily backup discovery and living semantic memory are different systems. This
thread keeps the intended order and the trigger for reopening automation work.

## Thread

### H1 — Daily backup means reopening every chat or maintaining a fixed list

A scheduler could revisit every known conversation each day, or export only a
configured subset. Both approaches are easy to describe and reuse the existing
manual capture gesture.

### E1 — Manual archive and recovery layers now have distinct contracts

Liska can preserve append-only raw/manifest/canonical snapshots, derive readable
views, compare official and web evidence and analyze snapshot relations without
mutation. Those pieces make a future scheduler conceivable while also showing
that capture, reconciliation, presentation and cleanup have different authority.

This is architectural readiness, not proof that unattended provider discovery
or long-running recovery is implemented.

### E2 — Providers do not share one reliable change signal

Title, list order, page presence and local elapsed time cannot prove that a chat
changed. Reopening every conversation merely to find out can be expensive and
provider-hostile. Each provider needs a bounded index or history signal such as
a revision, update timestamp, cursor or equivalent evidence, plus rate limits
and honest missed/deferred states.

### E3 — The desired ecosystem was clarified as four separate layers

Project discussions converged on periodic official exports as cold external
evidence, daily Liska captures only for conversations with observed updates,
the existing readable archive/reader layer and a later separate living-memory
project. “Selected chats” was explicitly corrected to “chats where updates
appeared.”

### H2 — Canonical archive organization can precede account-wide automation

The local archive can first gain a deterministic catalog, provider/conversation
identity map and append-only snapshot layout without yet polling a provider or
opening any conversation. That separates recovery and inventory design from
network authority.

### E4 — Rapidly reopening many chats is already an observed product constraint

The user explicitly retained the concern that ChatGPT does not tolerate many
conversation pages being opened and exported in a short interval. This does not
establish an exact rate limit, but it rules out an unbounded all-chats loop as a
safe default and reinforces the need for cooldown, budgets and resumability.

### E5 — The pre-catalog audit found manifests but no baseline runtime

Source inspection before ADR-050 found one stable immutable directory shape and a
provider-neutral capture manifest, but no durable conversation inventory,
account-wide list adapter, provider cursor, daily budget or scheduler. Existing
24-hour staging/recovery records and session export controllers own transient
delivery, not multi-day backup work.

The existing snapshot analyzer reads every selected byte and intentionally
certifies only a small current-writer ChatGPT subset. Reusing it as a large
archive database would conflate declared metadata, exact-byte verification and
backup admission. A manifest-only catalog can instead inventory explicit local
evidence while saying exactly which bytes it did not read.

### E6 — The real manifest-only catalog is deterministic and leaves the archive unchanged

The installed page admitted a real 495-file archive root containing 121
manifests while binding body reads only for exact lowercase `manifest.json`.
It rendered 121 unique valid entries and four unassociated files. The saved
128,309-byte catalog matched an independent production-core rebuild byte for
byte; all 495 source hashes/counts/bytes matched their pre-run inventory.

This proves one explicit selected local root and current manifest schema. It
does not prove body integrity, account completeness, recapture admission or a
provider list/update marker.

### E7 — The inert journal survives an extension restart without gaining execution authority

The installed private page admitted the accepted catalog as 24 unique valid
conversation items, created one revision-0 paused journal with zero attempts,
and recovered the same paused journal after an extension reload closed its page.
Its 7,366-byte private export decoded and re-encoded byte for byte through the
production core.

This proves durable local bookkeeping and restart recovery for one explicit
catalog. It does not enumerate an account, contact a provider, capture a chat,
schedule work or prove that any conversation is still accessible.

### E8 — Before the list experiment, ChatGPT and Claude evidence stopped at detail

The ADR-052 source-only audit found exact single-conversation capture paths and
timestamp-shaped detail fields for ChatGPT and Claude, but no repository-safe
account-list schema, account/workspace binding, pagination checkpoint, list-level
marker semantics, archive/deletion visibility or rate-limit contract for either
provider.

This absence does not prove that a provider lacks those surfaces. It proves only
that Liska could not yet encode them as a trustworthy contract. E10 and ADR-053
later admitted only Claude's observed terminal structural subset, not a complete
discovery or marker contract.

### E9 — The current account topology has one active personal target per provider

The user described one routinely used main account and one normally dormant
backup account per provider, with personal scopes and no workspaces. The chosen
default is the visibly active main account in `personal/no-workspace`; backup
accounts remain out of scope unless explicitly selected.

This is a local operating preference, not provider account-binding evidence.
If a backup account is later used, it may own a separate sibling scope rather
than being rejected or merged into the main account.

### E10 — A bounded Claude pass established one terminal active-list shape

One authorized foreground reload emitted three actual same-route list requests,
not one. The observed organization/workspace-bound active-list request used
limit 30, offset 0 and strong consistency. Its JSON envelope contained `data`
and `has_more`; the sampled personal scope returned 12 records and
`has_more=false`. Records exposed stable identity and timestamp-shaped fields
plus status/presentation metadata.

No real values were retained. The pass did not observe pagination, archived
visibility, response equality, marker semantics, deletion behavior or rate
limits. It therefore supports only terminal structural admission and opaque
token equality.

### E11 — The post-PR #118 audit separates verification from new capture work

Exact merged main `4c3ba7e`, containing reviewed head `ee2e34a`, has the accepted
manifest catalog, transactional inert journal and pure unwired Claude terminal
contract. Journal admission collapses existing captures into one
provider/conversation/key item with the original catalog digest. A new attempt
reserves its own capture identity; settling it `confirmed` makes the item
`recorded` and ineligible for another attempt in the same run.

Verifying an existing selected snapshot through begin/settle would therefore
mark capture work done without making a new capture. Typed evidence references
do not correct that semantic mismatch. The audit establishes this boundary, not
a baseline driver, account completeness or further Claude behavior.

### E12 — ChatGPT exposed three list names, not a route or schema contract

One separately authorized observation on 2026-11-05 found exactly three Network
list-name requests with type `Fetch`, HTTP 200 and names beginning
`conversations?`. The fully visible name was
`conversations?limit=5&owned_only=false`; two partial names contained
`exclude_conversation_origin=tpp` and `conversation_origin=tpp&expand=false`.
Their unread query suffixes are not wildcard grammar. Full URL and method were
not inspected; `/backend-api/conversations` is only a candidate route-family
inference from ChatGPT context.

The pass began with an already-open chat and DevTools opened, without deliberate
reload or isolated trigger causality. Recording stopped after the third matching
request; no fourth was observed before stop. Recording stop is neither network
stop nor terminal/completeness proof. No list row/details, response body or
request headers was opened; no real IDs, titles, account data or header values
are repository evidence, and no mutation or manual retry was invoked for the pass.
HTTP 200 does not prove payload suitability. Query meanings, route relations,
scope/account binding, ordering, ownership, completeness, identity, pagination,
cursor, marker, deletion/archive visibility and response schema remain unknown.

### E13 — Source attribution identifies an observer, not the list initiator

DevTools attributed the requests to AI Exporter `inject-web.js`. Local audit of
the exact Comet-installed version 4.6.1 found a wrapper that stores original
`window.fetch`, observes `/backend-api/` requests and returns the original fetch.
Its ChatGPT callback retains `Authorization` and `chatgpt-`/`oai-` headers but
ignores URL/method/body and intercepts no response body. Those are code-level
header names, not inspected request headers or retained real values. Recursive
literal search found no candidate list-route or observed query constructors.
Separate singular detail/export fetch code does not establish list causality.

This proves neither extension-created list requests nor a page-native caller.
ADR-055 records exact byte lengths and SHA-256 for the audited script and
manifest, manifest version 3 and extension version 4.6.1, without local absolute
paths or the extension ID. The initiating caller remains unresolved.

### E14 — An isolated native sidebar trigger exposed a gizmo-container schema

The separately authorized 2026-11-06 schema pass began after the user disabled
AI Exporter and one reload removed its loaded fetch wrapper. DevTools recording
started empty and active. Reload emitted no relevant sidebar list because docked
DevTools collapsed the sidebar; opening it once was the isolated trigger.
Exactly two matching native `Fetch` requests were emitted, both `GET` 200
initiated by a ChatGPT CDN bundle. Their exact path was
`/backend-api/gizmos/snorlax/sidebar`, with query keys/values
`conversations_per_gizmo=0`, opaque `cursor`, `limit=20`, `owned_only=false`.
The two request cursors differed; neither value was retained.

Both observed responses had keys `{items, cursor}`. The first-observed items
array contained exactly 20 with a string top cursor; the second contained
exactly 1 with a null top cursor. Every visible item summary had keys
`{gizmo, conversations}`, with nested conversations `{items: [], cursor: null}`
under explicit `conversations_per_gizmo=0`. Both requests already had cursors;
the initial boundary and exact response-to-request cursor handoff equality are
unproved. These are not established initial/final account pages or 21 unique
records, and empty nested arrays do not prove gizmos lack conversations.

Recording stopped at budget 2/3. The third allowed request was deliberately
unused because scrolling Recent could emit multiple refetches and overshoot the
cap. Recording stop is not network-stop or completeness proof. No headers,
cookies, raw response body or real identity values were persisted. E14 is
distinct from E12/E13: it neither identifies the older `conversations?` names as
this route nor retroactively resolves their attribution ambiguity.

### E15 — A gizmo wrapper does not establish conversation identity or scope

One gizmo wrapper in the second-observed null-cursor response was transiently
expanded only for keys/types: `files` and `tools` arrays; nested `gizmo` object
containing `id` and `organization_id` strings; `has_tpp_conversation` and
`is_space_backing` booleans; `product_features` object;
`project_connector_scope_limits` and `project_file_limits` null. Real values
were not retained, and this sample does not prove every wrapper has this shape.

Gizmo ID is not conversation identity; `organization_id` is not authenticated
account/workspace binding. No stability, format, coverage or scope semantics
were proved. E14/E15 establish native sidebar/gizmo-container evidence, not a
conversation-bearing list, conversation record ID/type/format, actual list-level
marker or scope binding. They do not materially advance conversation discovery.

### E16 — Native ordinary pages expose a bounded conversation-list structure

In a separately authorized 2026-11-06 read-only pass, AI Exporter remained
disabled and the matching requests were initiated by a ChatGPT CDN bundle. The
ordinary route was `GET 200 /backend-api/conversations` with the observed
query constants `exclude_conversation_origin=tpp`,
`expand=false`, `hide_snorlax=false`, `is_archived=false`,
`is_starred=false`, `limit=20` and `order=updated`. Requests at
offsets 0, 20, 40 and 60 were observed. Only response bodies at offsets 20, 40
and 60 were inspected; each had exact envelope keys `{items, limit, offset, total}`,
integer `limit`/`offset` echoes, integer `total` and 20 items. Reported totals were 41, 61 and 81,
respectively. These values are uninterpreted provider metadata, not proof of
actual total, continuation, completeness or unique-record count. Offset 0 has
no admitted response shape, and no terminal ordinary page was observed.

One record was inspected for keys/types only. Its `id` was UUID-like and its
`update_time` ISO-like; the exact one-sample field/type inventory is in
ADR-057. This does not establish every record's shape. The same final burst also
emitted a TPP ordinary-family request and a per-gizmo conversations request,
but neither body was inspected; no route-family union, deduplication or scope
semantics follow. No headers, cookies, raw response or real values were
retained.

### E17 — A UI-scroll burst exceeded the self-imposed request soft cap

Two earlier ordinary-page requests at offsets 20 and 40 preceded one UI-scroll
burst of six list routes: eight actual list requests total against a
self-imposed soft cap of six. The user had authorized broader read-only research,
so this was not a breach of a user-imposed hard cap; it was still a two-request
overshoot that must remain visible. Recording stopped after the burst. One UI
gesture or Stop button cannot enforce a request budget when it may emit several
requests.

### E18 — Existing destination receipts cannot settle new-capture purpose

The accepted journal v1 has generic typed evidence references but no persisted
purpose. Its confirmed outcome makes an item recorded, so reusing it for local
verification or an under-specified receipt could suppress intended capture work.
The current ChatGPT destination receipt records destination, capture ID, a legacy
bare conversation digest, manifest digest, archive byte lengths and assets, but
not operation/attempt/provider/conversation identity, versioned provider-aware
key, catalog selection, purpose, completeness or assurance basis.

File output confirms terminal completion and exact requested relative path
without reading bytes back. Obsidian writes and then reads each artifact back for
byte-length and SHA-256 comparison. Neither evidence basis may be silently
promoted to or collapsed into the other, and no existing receipt alone proves a
new capture settled.

### E19 — A pure new-capture relation can be exact without gaining authority

The isolated `liska-new-capture-operation/1` and
`liska-new-capture-evidence/1` contracts require explicit purpose, immutable
operation/attempt/capture and provider/conversation/catalog binding, canonical
all-of destinations and a strict declared-inventory policy. Each destination
independently binds its manifest and artifacts under either File path-confirmed
delivery or Obsidian byte readback.

The pure assessor returns only `consistent`, `insufficient`, `conflict` or
`rejected` over bounded detached data. `consistent` deliberately means internal
relation consistency only: it authenticates no producer, current durability,
freshness or account completeness and performs no settlement, persistence,
execution, dispatch or retry. Journal v1, runtime, storage, UI and build wiring
remain unchanged.

### E20 — Current sinks already had exact facts that legacy receipts discarded

File archive and binary writes succeed only after terminal download and exact
requested-path confirmation; they do not read downloaded bytes back. Obsidian
writes then performs bounded binary readback, exact length comparison and
SHA-256 comparison. The legacy ChatGPT destination receipt and generic durable
write accounting retained neither assurance basis nor the exact per-artifact
observation.

The current destination builder also holds exact raw/manifest/canonical
commitments and the full destination-specific manifest inventory. Therefore the
missing evidence is a producer-result loss, not a need for another provider or
account request.

### E21 — Exact producer receipts can adapt only pre-admitted work

The additive `liska-chatgpt-producer-evidence/1` receipt now retains real File or
Obsidian sink observations, exact destination commitments, completeness and the
full asset inventory without replacing the legacy receipt. Raw facts are kept
from the early raw write; archive commitments and binary results are detached
before later awaits can mutate them.

The pure unwired adapter independently verifies the legacy routing digest and
the provider-aware catalog key, then projects only receipts carrying an explicit
pre-write operation/attempt/catalog/reserved-capture intent. Manual and legacy
receipts stay insufficient or unsupported. No journal persistence, settlement,
baseline or scheduler follows.

### E22 — Ordinary capture requested provider data before identity reservation

The existing ChatGPT capture accepted an injectable capture-ID factory but
invoked it only while building the manifest, after the provider response. This
was sufficient for manual export tests but did not establish that a future
catalog-bound operation and reserved capture identity existed before dispatch.

Catalog admission already preserved exact canonical bytes and projected stable
provider/conversation/versioned-key identity. The missing layer was a bounded
handoff from that evidence into the real capture path, not another provider
experiment.

### E23 — A frozen handoff now reaches the real capture before the request

The accepted catalog admission is now shared as a data-only core. A pure
`prepareChatGptNewCapture` operation copies and hashes exact catalog bytes,
requires full-triple ChatGPT membership, verifies the provider-aware key and
builds one deeply frozen operation/producer-intent pair with a strict reserved
capture ID.

The unwired `capturePreparedChatGpt` executor revalidates that pair before the
request and runs the real capture/normalizer/inventory with the reserved ID. The
full offline path retains the same identity through manifest, companion and
producer receipt. Real asset inventory remains `not-attempted`, so the adapter
correctly stays insufficient rather than inventing completeness.

### E24 — Journal v1 cannot safely gain purpose persistence in place

The accepted v1 database requires version 1 and exactly one index-free
`journals` store; its upgrade path accepts only an empty version-0 database.
Adding a v2 store or upgrading that database would make the v1 reader reject its
own schema. V1 also lacks purpose, operation, catalog and destination semantics,
so its dispatch token cannot be promoted into purpose authority.

A separate database and record schema are therefore required to preserve v1
bytes, imports and behavior while adding durable single-operation reservation.

### E25 — Separate v2 storage commits reservation and retains assessment without settlement

The new `liska-resumability-journal/2` store atomically reserves unique
operation/attempt/capture identity, releases session-private tokens only after
IDB commit, preserves exact producer receipts and recomputed adapter results and
recovers in-flight work to unknown without retry. `consistent` moves only to
`awaiting-resolution`; no success or settlement state exists.

One constructor-owned hash authority prevents write/read divergence. Exact
control-transition projection preserves pause/restart/abandon capacity at the
8-MiB boundary. A native Chromium smoke verified reserve, claim, fresh-handle
reopen, explicit restart recovery, evidence commit and second reopen in a unique
test database that was then removed.

### E26 — A reusable currentness check and producer defaults could start hidden effects

The committed v2 token was reusable and `checkCurrent` was a snapshot separated
from the actual ChatGPT request by identity-hash awaits. A same-operation caller
could therefore attempt multiple requests, while a pre-hash check could become
stale before the effect boundary.

The existing attachment producer also defaults missing dependencies to legacy
recapture, authenticated global fetch and runtime binary persistence. Injecting
only final archive writes would not create an offline or bounded coordinator.

### E27 — One-use inline execution now retains facts and never settles them

The v2 store now burns a token once and invokes the generic request callback in
the same synchronous continuation as its final session fence. The unwired
coordinator uses the real inline capture/normalizer and a real producer mode that
preserves asset-bearing inventory as `not-attempted` while invoking no resolver,
fetch or binary sink.

Structured outcomes retain request/capture/producer/receipt/evidence facts
independently. Cancellation prevents future effects but never claims to undo a
started request. Evidence is attempted once; failed or uncertain commit keeps
facts in memory and triggers no retry. A committed assessment is labelled
`evidence-recorded`, not successful or settled.

### E28 — Legacy stage helpers and companion-wide sinks hid ownership

The manual staged path read, created and aborted archive stages through ambient
runtime messaging. The legacy archive sink also owned every stage in a supplied
companion and removed unselected stages after a raw-only write. An unwired
coordinator could therefore neither prove stage cleanup nor safely retain an
unselected canonical stage reference.

Attachment acquisition would magnify this gap by adding resolver, fetch, binary
stage and destination effects before ownership was explicit.

### E29 — Explicit leases now preserve selected transfer and cleanup facts

The staged coordinator now accepts a complete injected stage port and
request-returned leases bound to exact execution identity and artifact
commitment. The real capture and destination builder use only that port. Selected
stages transfer synchronously to a narrow sink; unselected stages remain
execution-owned and release exactly once after started work drains.

Cleanup outcome is independent from capture and write facts, and live staged
references are removed from returned material after cleanup. Asset acquisition
remains disabled. Real staged raw above 16 MiB and injected canonical staging
paths pass offline without touching extension runtime.

### E30 — A late stop fence still needs a durable interruption attempt

First-head review found one staged cancellation race after every destination
write had completed. If cancellation arrived during the evidence pre-CAS read,
the coordinator correctly prevented the receipt CAS but returned without
attempting the separate interruption transition. Durable state could therefore
remain active and `in-flight` after execution and external writes had ended.

The fixed path keeps the no-new-effect fence and then attempts
`execution-cancelled` through the existing independent uncertainty transition.
Failure or unknown outcome remains honest and is never retried or compensated.

### E31 — Broad attachment defaults were incompatible with isolated execution

The established manual producer can use omitted dependencies to invoke legacy
raw recapture, global fetch and runtime binary staging. Enabling acquisition by
removing the coordinator's disabled flag would therefore bypass the explicit
ownership boundary from E29 rather than extend it.

### E32 — One complete ordinary direct PNG bundle closes the offline effect chain

The staged coordinator now accepts one exact `ordinary-direct-png/1` bundle with
mandatory resolver observation, browser-managed fetch, single-binary sink and
strict limits. It runs the real whole-ledger matcher and acquisition verifier,
then existing destination reconciliation and producer/evidence paths. Omitted
or partial capabilities start no attachment effect.

The policy remains unwired from production. Deny-only interpreter ownership and
normalized unknown/not-dispatched sink facts prevent ambiguous evidence from
becoming ordinary authority or fetched assurance. Attachment facts remain
best-effort runtime output; no spool, retry or settlement follows.

### E33 — Single-operation v2 records did not form a resumable baseline

After E32, Liska could prepare, persist and execute one explicit operation, but
there was no immutable multi-item plan or conservative answer to “what remains
untouched?” Journal v1 lacks new-capture purpose and destination assurance; v2
retains at most 16 immutable operations and has no settlement, retry, deletion
or plan store. Extending either schema before atomic ownership and retention are
decided would conflate separate facts.

### E34 — Explicit catalog planning now stops before authority

ADR-065 adds an unwired pure plan/checkpoint/projection core. Exact canonical
catalog bytes plus a nonempty explicit subset produce deterministic plan bytes
and a separately reverified digest. Checkpoints start and restart paused, retain
bounded immutable links/charges/time/window/cooldown observations and never
refund or retry a touched item.

Projection requires a claimed complete detached v2 snapshot and replays its
evidence. Foreign, missing or orphan operations stop conservatively. Every next
decision remains `executionAuthorized: false`; even `consistent` evidence and
`no-unattempted-items` are not completion or settlement.

### E35 — Separate databases could not make plan charge and reservation atomic

The pure checkpoint could observe an existing v2 operation, but persisting its
link/charge and independently reserving in the existing v2 database left a crash
window. Upgrading v2 could provide one transaction but would make old rollback
code fail its exact version/schema open. A second plan-only database would still
leave two commits, while a new combined owner could preserve both earlier
namespaces and own future baseline reservations atomically.

### E36 — One rollback-isolated owner now commits the first reservation atomically

ADR-066 adds a fixed two-store database containing one exact catalog/plan/
checkpoint envelope and its canonical v2-format reserved records. Every mutation
rescans and byte-CASes both complete inventories; the checkpoint link, slot
charge, observation and operation insert commit or abort together. Opening an
existing owner requires explicit paused recovery.

Timeout, close and versionchange request abort and wait for a terminal
transaction event; a refused abort may still end in an observed commit or abort,
while only a missing terminal event remains unknown. A refused or already-
committed schema-upgrade abort is separately `open-outcome-unknown`. Operation
control headroom is validated before insert and on every read. The owner exposes
no dispatch token or provider effect, so its first reserved record intentionally
blocks the next candidate until a future evidence/runner adapter exists.

### E37 — Concrete store coupling blocked owner-backed execution

The accepted coordinator used only five persistence methods but required a
concrete `PurposePersistenceStore` instance and recognized only its error type.
The durable owner could not safely borrow that store: it owns another database,
checkpoint observations and session fences. Owner lifecycle states were also
rejected by reservation-only admission, and uncertain owner commits would have
collapsed to generic write failure.

### E38 — One branded store port now preserves owner lifecycle and evidence

ADR-067 extracts exactly the five coordinator methods behind a frozen branded
port. The legacy wrapper preserves native v2 behavior; the owner-bound port
atomically updates operation bytes and the latest checkpoint observation for
claim, interruption, pause/restart and factual evidence. Tokens are minted only
after claim commit, burned before consume awaits and invalidated by stop/session
events.

Awaiting-resolution evidence may expose another untouched item, but no method
automatically reserves or executes it. Exact phase/control headroom and read
admission cover claim, mandatory interruption/recovery and late evidence through
safe-integer limits. Already-paused recovery preserves bytes without restoring
tokens or dispatch authority.

### E39 — Production closure authority would make native acceptance ambiguous

The real owner-backed coordinator import closure reaches dormant extension
messaging, export-scope defaults, a manifest permission probe and default runtime
binary persistence. None is selected by the synthetic scenario, but packaging
them unchanged would make a supposedly isolated browser test depend on ambient
extension authority and leave accidental invocation observable only after the
fact.

### E40 — One exact zero-permission harness now compiles the real execution path

ADR-068 adds a direct opt-in MV3 Options-page build with empty permissions and
host permissions, network-denying CSP and counted throwing runtime sentinels.
Four ambient seams are replaced only after exact normalized source-hash checks;
drift, missing/duplicate replacement or any sentinel call fails closed.

The compiled real owner, branded port and coordinator pass an offline browser
simulation for staged selected-byte verification, awaiting-resolution evidence,
explicit second reservation, database close/reopen semantics, paused recovery,
in-flight restart to unknown, stale-authority denial and exact test-database
cleanup. The fixed receipt contains only row statuses and capped integers.
This does not yet prove installed Comet CSP, physical IndexedDB or native timer
scheduling; that one visible run remains open.

### E41 — The isolated owner path now passes one visible installed Comet run

The exact generated directory was loaded as a separate unpacked extension after
explicit user confirmation. Comet reported no special permissions and no
additional site access. Its Options tab stayed visible through one run: overall
PASS, all 14 fixed rows PASS, 842 ms elapsed and 146 ms maximum scheduling gap.

The receipt records three refused foreign/wrong-version database operations,
four exact opens, two exact deletes, one staged transfer with independent
selected-byte verification, paused reopen recovery, in-flight restart to
unknown and zero post-recovery request/sink growth. Network and denied-ambient
counts stayed zero. This proves native CSP, IndexedDB and timer behavior only for
the synthetic harness; it does not accept provider access or real File/Obsidian
delivery.

### E42 — The accepted operation stack was provider-neutral only above the record

The baseline plan already orders and binds provider-aware identities, but its
checkpoint and progress code import journal/2 decoding and replay directly. That
record and its factual receipt are intentionally ChatGPT-only and source-pinned.
Changing only owner reservation or adding a Claude sidecar would therefore
either fail to reopen or split operation/checkpoint/evidence authority.

### E43 — Journal/3 now closes provider evidence without wiring a store

ADR-069 adds an exact 64 KiB `liska-resumability-journal/3` pure record. Its
observation is a closed ChatGPT/Claude provider, adapter-version and receipt-
schema union. Claude has a separate factual receipt and pure replay adapter;
cached assessment/evidence is rederived on validation.

The new source has no store, owner, plan/checkpoint consumer, coordinator,
browser, network, clock, UI or production entrypoint. Old v1/v2/plan/owner/
ChatGPT blobs remain unchanged. Partial Claude coverage, metadata-only assets or
missing sink observations remain insufficient rather than consistent.

### E44 — Reusing the accepted checkpoint would silently restore journal/2

The accepted plan bytes and provider-aware identities are reusable, but its
barrel reexports checkpoint/progress modules that decode journal/2 directly.
Casting journal/3 into those types or widening the pinned checkpoint would erase
the provider evidence boundary introduced by E43.

### E45 — Checkpoint/2 now reconciles journal/3 without persistence authority

ADR-070 adds a closed 64 KiB provider checkpoint/progress domain while retaining
the accepted plan schema and digest. It snapshots/replays journal/3 records,
binds provider identity and immutable operation/full-record digests, preserves
append-only charges/links/observations and returns only non-authorizing progress
or stop facts.

The caller must still supply a complete external record snapshot. Missing known
records conflict, orphan records fence as unresolved effects and consistent
awaiting-resolution facts remain touched. No store, owner, browser or production
consumer exists.

### E46 — Owner/2 now atomically persists one provider reservation without execution

ADR-071 adds a fresh `liska-baseline-owner-v2` two-store database and
`liska-baseline-owner/2` envelope. It binds exact catalog bytes, unchanged plan
bytes, checkpoint/2 and closed journal/3 reservations under complete-inventory
CAS while leaving every accepted old namespace and source pin unchanged.

Only revision-0 active/open/reserved records are admitted. Explicit create,
controls, paused restart recovery and read-only inspection remain non-
authorizing; stale hash/session continuations cannot write. No execution port,
evidence writer, provider request, retry or automatic continuation exists, and
native Chromium acceptance remains open.

### E47 — Owner/2 storage now passes an installed native Chromium acceptance

ADR-072 adds a separate exact zero-permission MV3 harness around the unchanged
real owner/2 closure. Deterministic post-read SHA gates prove one two-handle
reservation winner plus exact `revision-conflict`, and a separate Claude
lifecycle proves same-handle pause fences a stale reservation before a fresh
handle recovers and reserves.

One continuously visible installed-Comet run passed all 13 fixed rows in 249 ms
with a 21 ms maximum scheduling gap, two completed guarded database deletions and
zero network calls. This proves the synthetic storage/CSP/WebCrypto/native-IDB
boundary, not crash durability, provider scope, a request, destination write,
execution, settlement, retry or automatic continuation.

### E48 — Owner/2 now retains one journal/3 lifecycle and factual evidence atomically

ADR-073 adds a provider-closed, owner-bound five-method port without importing
the old journal/2 coordinator. Claim commits one in-flight record plus its
checkpoint observation before minting a session token; consume burns that token
before its first await and performs a final complete-inventory/session fence
immediately before the injected effect callback.

Pause, restart and explicit interruption revoke dispatch first and atomically
retain an unknown record with paused planning. Provider-selected ChatGPT or
Claude factual receipts may then revise an exact in-flight/unknown record to
awaiting-resolution with a replayed observation and matching checkpoint fact.
No assessment, settlement, retry or automatic next reservation enters the port.
Exact 5/4/3 record-revision headroom keeps late evidence and its control
projections writable or fails before effect authority is granted.

### E49 — Native lifecycle acceptance exposed and closed an observer-order gap

A third zero-permission Options harness compiled the exact owner/2 lifecycle
closure and exercised claim/consume, two-owner CAS, pause/restart/interruption,
late provider-selected evidence, native atomic abort, cleanup and network denial.
Its first installed-Comet run passed 12/13 rows and failed only atomic-abort
observation while cleanup and network denial remained green.

The failure was not discarded: native event ordering could reject the owner's
Promise before the later harness observer counted the same real abort, whereas
fake IndexedDB masked that ordering. The corrected harness waits for that exact
terminal event under the existing bound while retaining strict error, terminal
counts and independent byte equality for both stores. One visible rerun passed
all 13 rows in 1,356 ms with a 26 ms maximum gap, nine completed deletions and
zero network calls. This proves only synthetic native lifecycle/token/evidence
semantics, not provider scope, external effects or crash durability.

### E50 — A full Claude baseline needs discovery truth before capture truth

After ADR-074, the user explicitly chose a full current-personal-account Claude
backup that may proceed through multiple resumable manual iterations. Source
reconciliation exposed two hard boundaries: the accepted snapshot catalog can
name only conversations with valid existing capture manifests, and provider
owner/2 retains at most 16 operations from that snapshot-derived plan.

The first new contract therefore admits the exact detached ADR-053 terminal
active-list page plus a matching opaque manual-personal scope attestation into a
separate `liska-claude-account-baseline-catalog/1`. It retains only sorted Claude
conversation IDs and optional opaque markers. Its schema says active terminal
observed, archived unobserved and account incomplete for every result. This
creates useful first-capture targets without fabricating manifests or claiming
that the visible list is the whole account.

### E51 — A trusted bounded probe can collect list grammar without content

ADR-076 adds one user-clicked popup diagnostic for the exact selected Claude
chat document. It issues at most four serial list GETs: active and archived
offset zero, then one explicitly labelled offset-plus-30 hypothesis only after
`has_more=true`. No detail, export, storage or scheduler path is reachable.

The result retains only fixed codes, bounded counts, page/pagination flags and
candidate header names. Because exact identity-header semantics remain unknown,
scope stays unresolved and no fingerprint is produced. Document-bound sticky
navigation signalling aborts active work and prevents later requests; locks and
response bodies remain owned through late settlement. This is implementation
evidence only until one separately confirmed installed-browser click observes
the real provider behavior.

### E52 — The first live probe stopped before network on reply verification

The reviewed v1 build was installed with exact file-hash reconciliation and run
once from a clean selected Claude chat after explicit confirmation. It observed
the Anthropic verification banner and returned
`auth-verification-required` with zero dispatches, pages and records. This proved
trusted-click/source admission and a zero-request stop, not a provider failure.

ADR-053 had already observed existing-list reads while the same class of banner
blocked new replies. The corrected v2 contract therefore latches banner presence
as a boolean but leaves scope unresolved and continues only the bounded read-only
list diagnostic. Real `401`/`403` remain hard authentication stops. V1 remains
local regression provenance and is not silently reinterpreted.

### E53 — V2 passed banner admission but lacked a current route hint

The reviewed v2 build was installed through exact file reconciliation and run
once on the same clean Claude chat. It retained the verification banner as
evidence, then stopped `route-organization-unresolved` with zero requests, pages
and records. Resource timing was empty after reload; the result proved the next
missing prerequisite without spending provider budget.

V3 reconciles only the existing exact non-secret page hints: bounded list/detail
resource routes, a verification link bound to the current conversation and the
single named `ccd-sync-org` storage key. It reports only the source class, never
the raw organization ID. Conflicting, absent or query-ambiguous hints stop before
network.

### E54 — V3 resolved routing and reached both bounded list reads

The reviewed v3 build was installed through exact file-hash reconciliation and
invoked once after a new action-time confirmation. Multiple independent route
hints agreed. The probe returned `stopped / scope-unresolved`, two requests, two
pages and twelve aggregate records while retaining verification presence and
`multiple-consistent` route evidence.

This establishes live routing and bounded list-read evidence. It does not
establish authenticated account/workspace scope, active versus archived
allocation, terminal continuation proof, twelve distinct conversations, account
completeness or catalog authority. No automatic retry or content capture followed.

### E55 — V3 aggregate visibility could not distinguish archive-flag evidence

The v3 live result contained two requests, two pages and twelve aggregate
records with scope unresolved, but the popup omitted per-page counts and
candidate header names. A zero archived-mismatch count could not distinguish
valid boolean flags from missing or non-boolean flags. This is an evidence
visibility and validation gap, not evidence that the provider records were
wrong or that archive semantics were established. At this observation point, no
live v4 action had yet occurred.

### E56 — V4 exposed page evidence without resolving scope

The reviewed producer head `87310e556f1ab986c577dad2f0ce8336a304a925`, merged
as `34901bc3b52d7163212ac24755629a953e4606b9`, was installed after exact
relative-file SHA-256 reconciliation; the v3 installation remains intact as a
rollback. One confirmed click with no retry returned `stopped / scope-unresolved`,
verification true and `multiple-consistent` route evidence: two requests, two
pages and twelve records. Active offset 0 was terminal with 12 records, 12 valid
UUIDs, 12 bounded markers, 12/12 boolean archive flags and zero mismatches;
archived offset 0 was terminal with zero records/counts. Duplicates and
cross-partition overlap were both zero.

Pagination was not exercised and no continuation was observed pending. Only
candidate header names `anthropic-organization-id` and
`anthropic-workspace-id` were observed; names alone do not prove scope. The run
does not establish account completeness, general pagination, archival deletion
coverage or authenticated personal account/workspace scope. Receipt S59 is
local-only; no IDs, marker values, header values or content were retained here.

### E57 — Exact header names permit a same-run pair observation, not identity

E56 established the exact response names `anthropic-organization-id` and
`anthropic-workspace-id`, but not their values or provider semantics. The current
pinned probe already owns one route organization and one invocation token, and
its isolated world has bounded Web Crypto. Those facts permit a narrow exact-
name, exact-value equality observation across admitted pages without returning
the pair.

They do not establish that the workspace token identifies a personal workspace,
that the selected actor owns either namespace, or that a same-run digest is a
stable catalog key. The existing manual personal-scope attestation and catalog
scope remain separate authority boundaries.

### E58 — One installed v5 run observed the header pair without proving scope

The reviewed producer head `fa5ea83` was installed by exact relative-file
SHA-256 reconciliation and is an ancestor of docs base main `1719fff`, with the
v4 installation retained as rollback. One user-confirmed click with no retry
returned `stopped / scope-observed`, verification true and
`multiple-consistent` route evidence: two requests, two pages and twelve
records. Active offset 0 was terminal with 12 records, 12 valid UUIDs, 12
markers, 12/12 boolean archive flags and zero mismatches. Archived offset 0 was
terminal with zero records/counts. Duplicates and cross-partition overlap were
zero; pagination was not exercised and no continuation was observed pending.

The exact names `anthropic-organization-id` and
`anthropic-workspace-id` were observed consistently in this diagnostic. A
run-scoped fingerprint existed internally, but neither fingerprint nor raw
header values appeared in rendered output or were retained in the git-ignored,
content-free receipt; no private route or user content was included. The live
result does not prove account completeness, general pagination,
deletion/archived-history completeness, provider workspace semantics,
authenticated personal scope, stable cross-run identity, catalog admission,
baseline execution, capture/export, or scheduler authority.

### E59 — Synthetic collector projection binds targets to a stable scope key

The `/5` receipt retained neither the raw pair nor target identities. Equal
counts in a separately prepared target list cannot join those identities to
the scope seen by `/5`. Focused offline tests exercise one closed projection containing
the exact route and pair, explicit same-visible-personal context, a terminal
active page and an empty terminal archived page. A fixed new SHA-256 domain
correlates repeated exact pairs; changing either binding changes the key. The
existing `/1` catalog remains incomplete; only the companion evidence records
the caller-projected empty archived response, and nothing authorizes execution.
This is a structural synthetic proof, not provenance, an installed collector or
a provider guarantee.

### E60 — The one-shot Claude owner fits without inventing execution state

The committed shape can retain the detached catalog and its separate evidence
once, with only ID/pending rows alongside it. At 30 targets and six UTF-8 bytes
per escaped code unit, the exact 256-code-unit-marker envelope is 53,291
bytes, under 64 KiB. Synthetic IndexedDB checks exercise exact-seed idempotence,
a different-seed race, terminal commit/rollback/unknown, and nonmutation of
foreign inventory. The independent native harness is packaged; its installed
result is not yet observed. Neither proof establishes provider provenance or
performs the authorized full current-personal backup.

### E61 — The isolated Claude owner passes one native Chromium storage gate

One ephemeral Chrome for Testing profile loaded the three-file, zero-permission
harness. A single trusted click returned exact PASS rows `cancel`, `close`,
`race`, `reopen`, `cleanup`; no retry followed. The native run exercised the real
owner under extension CSP, independently observed transaction abort/complete,
reopened the committed seed, verified exact inventory and deleted only its test
database. All temporary profiles were removed. This accepts storage/event
ordering only: no Claude request, catalog collection, capture, download or
execution occurred.

### E62 — One synthetic collector joins acquisition, admission and retention

The production `/6` path binds the click to the exact tab/window/chat URL
before worker delivery. It preflights the paused owner and requires the
clicked chat to appear in the terminal active page before requesting the
archive. The two-page projection binds that gesture to the scope hash and
waits for native terminal truth before reporting retention. A fresh synthetic
store can be reopened; an occupied one stops before network. Interrupted
hashing cannot write. A confirmed commit remains retained when later verification
expires or is unavailable; neither proves that the write was late or the user navigated.
A missing focus, failed pin check or refused token arm does not prove document
replacement. Nor do missing token ownership or a hidden page during an in-flight
body read prove navigation. The token-owned cancel signal preserves its first
reason; only a valid top-frame ID contradicting the pin establishes replacement.
The emitted page function runs without worker-scope captures against two
synthetic responses. None of this is an installed or real-account receipt.

### E63 — The reviewed Claude collector commits one paused owner in the installed run

One explicit current-personal click passed the installed `/6` gate and committed
the paused owner. The content-free aggregate was 2 requests, 2 pages, 12 targets,
and 12 markers; active was terminal, archived was terminal and empty, and the
header pair matched. `accountComplete` and `executionAuthorized` remained false;
detail requests and downloads were both zero. This fulfills T33 only. No raw
identifiers, scope values, or chat content are repository evidence.

### E64 — A fresh local owner can partition slots from observed scopes

PR-1 adds the rollback-isolated `liska-account-catalog-owner-v1` storage domain
with separate slot and owner records. Its physical owner key is the tuple
`[provider, slotId, scopeKey]`; `collectionId` stays immutable seed data. The
layout supports an observed scope in multiple explicitly chosen slots and
multiple scopes in one slot. The database is unwired and `/1` accepts Claude
only. Offline/fake-IndexedDB tests cover this storage slice; no native harness or
second-account live test is claimed.

### E65 — Explicit legacy adoption copies only after a noncreating read

PR-2 adds an unwired offline operation that requires a selected slot and label,
discovers the exact legacy owner database at version 1, and validates its exact
schema, bounded inventory and canonical baseline through a read-only
transaction. Missing and empty sources remain distinct and do not open the
destination; unsupported discovery has no open fallback. A successful read
copies the original collectionId and admitted baseline through the public new
owner API, then reads back the exact Claude/slot/scope owner. Exact replay is
idempotent, conflicts do not overwrite, and the same source can be explicitly
copied to another slot without global deduplication.

The copy is cross-database and non-atomic. An explicit same-slot/label/seed
rerun converges an unknown outcome; no automatic retry or new collection ID is
used. A committed created/already-created result remains the destination truth
if read-back or close later fails. Offline/fake-IndexedDB validation passed;
native/live, second-account and KYC evidence remain absent. No production
consumer or provider effect is wired.

### X1 — Reopen every chat daily or confuse a fixed list with change discovery

This scales requests with archive size rather than actual changes and can still
miss provider edits or forks. It also turns absence of a successful visit into a
false no-change claim.

Revisit when: only as a clearly labelled manual catch-up mode with an explicit
budget, not as the default discovery contract.

### X2 — Collapse official exports, daily snapshots, readable views and memory

One mutable store would look simpler, but later inference or cleanup could
silently rewrite primary evidence. It would also make the memory index necessary
for reading or recovering the archive.

Revisit when: never for ownership; layers may integrate through references and
rebuildable indexes while retaining separate authority.

### X3 — Promote detail timestamps into discovery watermarks

Building an unwired comparator over `updated_at` would be easy, but detail-field
presence does not prove list availability, marker monotonicity, material-change
coverage or account completeness. A synthetic list parser would preserve the
same guess in a more authoritative form.

Revisit when: one bounded provider-list experiment establishes the exact source,
scope and semantics of the compared marker.

### X4 — Widen v1 in place or use the scope hash as account identity

Changing the existing singleton owner would mix new multi-scope semantics into
an accepted contract; using `scopeKey` alone would also collapse an observed
workspace boundary into an unsupported principal claim. Neither is necessary
for explicit local slots.

Revisit when: a separate versioned migration is deliberately reviewed and
stronger provider evidence justifies a distinct identity model.

### X5 — Open a missing legacy database or destructively move its owner

Opening a missing IndexedDB name can create it, so an open-on-missing fallback
would not be a harmless probe and could blur absent with empty. Moving or
deleting the legacy owner would also discard the only source copy across two
non-atomic databases. Neither action is needed for explicit adoption, and an
automatic fallback could select or overwrite the wrong local slot.

Revisit when: a future product decision explicitly authorizes a separate,
versioned migration contract; that would still not permit silent fallback.

### D1 — Keep the four layers separate and defer automation

The current direction is periodic official-export evidence, update-driven daily
Liska snapshots, derived reading views and only then a separate living-memory
layer. Backup automation stays paused until manual capture, recovery and
reconciliation are boringly reliable and a provider-specific discovery design
is explicitly opened.

Evidence: E1, E2, E3

### D2 — Sequence backup as catalog, slow baseline, then update discovery

The backup sequence starts with the now-accepted read-only local catalog of
existing snapshots and inert journal. A later opt-in baseline may enumerate and
capture accessible chats over multiple days under explicit per-provider budgets.
Only after that may a
daily service poll bounded provider index/history metadata and capture chats
with observed changes. Providers without a trustworthy marker remain deferred
or manual rather than producing a false no-change claim.

Evidence: E1, E2, E4

### D3 — Make the first catalog rebuildable, manifest-only and non-authorizing

The first active backup slice reads only explicitly selected `manifest.json`
files plus file path/size metadata. It emits a deterministic private catalog
with stable provider/capture identities, declared completeness, metadata-only
presence facts and fixed issues. It retains no source locator in the exported
JSON, performs no persistent cache write and grants no recapture authority.

Exact raw/canonical/asset verification remains a separate stronger operation.
The accepted second slice is an inert work journal, not a claim that an account
baseline already exists. Provider enumeration and update markers still require
sufficient separately evidenced provider contracts; local verification remains
outside that capture journal under D8.

Evidence: E2, E5, E6

Decision record: ADR-050

### D4 — Put an inert resumability ledger between the catalog and provider execution

Durable state is now a separate pure journal plus dedicated extension-origin
IndexedDB. Catalog selection can create only a paused run. Restarted running work
would become unknown, and no transition is retried automatically. The private
page exposes selection, paused creation, reload and export only; provider
enumeration, execution and scheduling require a later contract.

Evidence: E5, E7

Decision record: ADR-051

### D5 — Require provider-list evidence before discovery code

Enumeration observations, detail observations and update-discovery markers are
separate contracts. No executable provider discovery module is added until one
provider's list surface is observed under an explicit request cap and the proven
subset is recorded. Unknown properties remain unknown; equal markers never mean
that a conversation is fully unchanged or backed up.

Evidence: E2, E5, E8

Decision record: ADR-052

### D7 — Admit one Claude terminal list page without sync conclusions

Liska now has an accepted pure unwired Claude contract for the exact observed
terminal active-list shape. It projects only scope-qualified conversation
identity and an optional opaque `updated_at` token. Outcomes distinguish rejected,
unsupported and observed structure; marker comparison is limited to
`same_token`, `different_token` or `incomparable` and never authorizes skipping
capture.

Evidence: E8, E10

Decision record: ADR-053

### D6 — Namespace future captures by a verified provider scope

After stable provider/account/workspace binding is evidenced, a future canonical
layout may use a versioned scope key between provider and conversation. Display
names or emails do not own identity; optional human aliases stay in a separate
private registry. Existing captures without account binding remain
`unbound/legacy` and are not silently reassigned.

Evidence: E3, E8, E9

Decision record: ADR-052

### D8 — Keep selected-snapshot verification outside capture journal v1

Do not add an offline one-item journal begin/settle driver or provider wiring.
Any future pure reattachment requires the exact original catalog digest,
provider/conversation/key, exact manifest length/digest and existing capture
identity. It must separate `matched`/`mismatch` from independent
`verified`/`partial`/`unverifiable`/`unsupported` assessments and have no journal,
provider, network or archive mutation authority.

A production baseline needs separately reviewed persisted operation purpose and
capture semantics so verification cannot consume capture work, sufficient
provider evidence and explicit account-wide authority. ADR-053's opaque-token
limitations remain unchanged. The full backup goal is not complete, and semantic
memory remains a later independent layer.

Evidence: E6, E7, E10, E11

Decision record: ADR-054

### D9 — Keep ChatGPT list-name evidence non-executable

Record ADR-055 as a docs-only route-evidence checkpoint. A request-shape
classifier would encode lexical familiarity only: full URL/method/query grammar,
response envelope, record types, stable identity, pagination and marker contract
are absent, and there is no consumer. Add no classifier, parser or runtime.
Provider-specific update discovery has not functionally advanced through E12.
ADR-052/053/054 and their authority boundaries remain unchanged; the journal
stays inert, baseline authority stays gated and semantic memory remains later.

Evidence: E12, E13

Decision record: ADR-055

### D10 — Keep native sidebar container evidence docs-only without a parser

Record ADR-056 without parser, classifier or runtime. A tiny structural envelope
parser is technically possible, but without a diagnostic consumer it is unused
evidence scaffolding rather than backup progress. A future separately justified
diagnostic consumer could admit a strictly bounded gizmo-envelope parser, still
without conversation-discovery authority.

Preserve ADR-055's name-only history and unresolved caller attribution. The
catalog, inert journal, schemas and runtime remain unchanged. ADR-052/053/054
retain their authority boundaries; baseline and scheduler work stay gated and
semantic memory stays later.

Evidence: E14, E15

Decision record: ADR-056

### D11 — Admit bounded unbound ChatGPT page structure, not a change signal

The exact inspected nonterminal ordinary pages at offsets 20, 40 and 60 justify
a pure synchronous, unwired provider-local structural projector and materially
advance provider-specific conversation discovery. Its contract admits only
bounded `id` and optional opaque `update_time` marker data, identifies
the source as `chatgpt-backend-api-conversations.update_time/1`, rejects
duplicate IDs, and returns detached frozen sorted records with unresolved
`scopeBinding` and unknown termination. The conservative lowercase UUID
spelling is an acceptance policy, not a provider guarantee. Reported
`total` remains uninterpreted metadata; no continuation or completion field
is derived.

No comparator is justified while scope is unresolved. No cross-observation
equality/change, scope binding, terminal traversal, route-family union,
baseline/capture authority, scheduler or production closure follows. The
projector remains pure and unwired, with no network/browser/storage, cursor
traversal, runtime, importer, catalog, journal, capture or export integration.

Evidence: E16, E17

Decision record: ADR-057

### D12 — Isolate new-capture semantics before persistence or execution

Adopt the pure unwired operation/evidence relation in ADR-058 as the semantic
boundary for one future `new-capture` purpose. Require all requested destinations
and preserve the exact distinction between File terminal-path confirmation and
Obsidian byte readback. Missing evidence is insufficient, present contradictions
are conflicts and malformed present identity or commitments are rejected.

Do not reinterpret existing receipts as sufficient, change journal v1, add a
decoder/migration, persist the new contract or wire any producer, provider,
capture, archive, UI, baseline or scheduler. This resolves contract meaning but
not the persisted-purpose requirement from ADR-054; production authority remains
gated.

Evidence: E11, E18, E19

Decision record: ADR-058

### D13 — Retain real producer facts before adding purpose persistence

Adopt ADR-059's additive factual receipt and unwired ChatGPT adapter. Preserve
the exact distinction between File terminal path confirmation and Obsidian byte
readback, keep destination manifests independent and never reconstruct raw
delivery from later finalization.

Allow a purpose-consistent projection only when immutable intent was supplied
before the first write and both legacy-routing and provider-aware identity hashes
match their independent recipes. Ordinary manual exports may expose factual
receipts but cannot acquire operation, attempt or catalog meaning after capture.

Evidence: E18, E19, E20, E21

Decision record: ADR-059

### D14 — Separate pure admission from one unwired prepared capture

Adopt ADR-060's exact canonical catalog handoff and real single-capture executor.
The operation and producer intent share one admitted source of truth, the
reserved ID exists before the provider request and no default runtime bridge,
alternate normalizer, retry or persistence is available to this executor.

Do not use journal v1's dispatch token or derive operation meaning from
`runId`/`itemId`. This handoff proves effect ordering but not durable uniqueness
or restart-safe dispatch authority. Preserve real `not-attempted` asset
semantics and the resulting insufficient assessment.

Evidence: E19, E21, E22, E23

Decision record: ADR-060

### D15 — Keep purpose persistence separate, commit-gated and unresolved

Adopt ADR-061's separate v2 database and one-operation journal. Preserve v1
source and storage exactly. Require atomic retained identity uniqueness,
transaction-complete token issuance, exact full-snapshot CAS, session-private
currentness and explicit restart recovery.

Retain factual receipts and adapter results but never map any assessment to
settlement or retry. Use one store-owned hash authority and reserve exact space
for every required later control transition. Treat browser-local commit as
bookkeeping, not permanent archive durability or exactly-once execution.

Evidence: E19, E21, E23, E24, E25

Decision record: ADR-061

### D16 — Consume one token at the effect boundary and preserve every known fact

Adopt ADR-062's one-shot inline/no-acquisition coordinator. Require store-owned
token consumption with the final fence and request invocation in one synchronous
continuation. Derive destinations and intent only from the prepared operation,
reject staged transport before stage runtime and keep manual staged behavior
unchanged.

Return independent claim, request, capture, producer and evidence-persistence
facts. Do not discard late receipts when a later write fails, and do not retry or
compensate after an uncertain transaction. Preserve asset-bearing inventory as
not attempted rather than reaching hidden network defaults.

Evidence: E21, E23, E25, E26, E27

Decision record: ADR-062

### D17 — Make staged ownership explicit before enabling acquisition

Adopt ADR-063's staged capability/lease and selected-artifact sink contract.
Bind leases to exact execution identity and commitment, transfer only selected
stages at sink invocation and never release a possibly dispatched lease. Release
execution-owned stages once and retain deferred/unknown cleanup separately from
capture and archive facts.

Keep acquisition disabled and late facts best-effort runtime for this unwired
stage. Do not treat temporary stages or download cleanup records as a durable
purpose-evidence spool.

Evidence: E27, E28, E29

Decision record: ADR-063

### D18 — Pair every cancelled effect fence with an interruption transition

When staged cancellation wins before a new evidence effect starts, preserve the
fence and attempt the independent durable cancellation transition before
returning. Do not convert an uncertain transition into success, and do not
restart, compensate or duplicate destination writes.

Evidence: E27, E29, E30

Decision record: ADR-063

### D19 — Prove one complete attachment family offline before live wiring

Adopt ADR-064's staged-only ordinary direct PNG capability contract. Require
every effect capability before claim, one attempt, full-ledger identity denial,
real bounded byte verification and exact destination facts. Preserve manual
defaults outside the coordinator and keep all live/provider/baseline authority
behind later explicit gates.

Evidence: E29, E31, E32

Decision record: ADR-064

### D20 — Separate multi-item planning from durable operation ownership

Adopt ADR-065's exact explicit-selected plan and data-only checkpoint before any
baseline runner. The planner may explain one untouched candidate or a fixed stop
reason, but cannot reserve, dispatch, settle or retry. V2 remains the sole owner
of operation state; a future durable baseline owner must atomically bind plan
item, slot charge and reservation instead of composing two independent writes.

Evidence: E11, E24, E25, E33, E34

Decision record: ADR-065

### D21 — Keep durable baseline ownership in a rollback-isolated atomic domain

Adopt ADR-066's new fixed database rather than upgrading v2 or coordinating two
independent stores. One owner retains exact plan/checkpoint/catalog bytes and at
most 16 owned v2-format reservations. Reservation atomically binds item, charge,
observation and operation, but grants no dispatch or retry authority.

Preserve existing v1/v2 databases, reject foreign/corrupt/partial state, and
require fresh read-only reconciliation after uncertain commit. Do not add
multiple owners, deletion or automatic database rotation before retention and
operation-runner ownership are separately designed.

Evidence: E25, E33, E34, E35, E36

Decision record: ADR-066

### D22 — Reuse one coordinator through an exact execution-store port

Adopt ADR-067's five-method port rather than a second coordinator or an owner
subclass of the native v2 store. BaselineOwner remains the sole database/session
authority and binds each port to one immutable reservation plus caller clock.
Every lifecycle mutation updates operation and checkpoint evidence atomically.

Preserve the cross-handle transaction-to-provider-start race as an explicit
at-most-one-capability limitation. Keep error mapping closed so uncertain commits
never trigger compensation or retry. Do not promote awaiting-resolution to
settlement or auto-reserve the next item.

Evidence: E27, E29, E35, E36, E37, E38

Decision record: ADR-067

### D23 — Keep native owner acceptance in a separate zero-permission extension

Adopt ADR-068's direct opt-in test build rather than loading the production
extension or copying a miniature owner/coordinator. Compile the real logic, pin
and deny only exact ambient defaults, permit one guarded random test database,
and require a visible bounded fixed-content receipt with exact cleanup.

File and Obsidian observations remain explicitly in-memory simulations. The
harness adds no provider, destination, account, runner or scheduler authority;
the installed native PASS and any later manual provider binding remain separate
gates.

Evidence: E38, E39, E40, E41

Decision record: ADR-068

### D24 — Evolve provider operations through an additive journal/3 boundary

Adopt ADR-069 instead of widening journal/2, relabelling Claude as ChatGPT or
creating a sidecar receipt ledger. Keep provider evidence precise behind a
closed replay dispatch and preserve every existing namespace/source pin.

Journal/3 remains pure and unwired until a new rollback-isolated owner/checkpoint
domain can atomically own its reservation, lifecycle and evidence. Do not create
a standalone journal/3 store or dual-write old and new owners.

Evidence: E42, E43

Decision record: ADR-069

### D25 — Version checkpoint/progress separately while preserving plan bytes

Adopt ADR-070 instead of widening the frozen checkpoint or importing the old
baseline-plan barrel. Reuse only direct provider-neutral plan primitives and
bind checkpoint/2 exclusively to journal/3 records.

Preserve the accepted append-only histories, limits and stop precedence. Treat
external snapshot completeness and atomic persistence as later owner
responsibilities; every result remains non-authorizing.

Evidence: E44, E45

Decision record: ADR-070

### D26 — Persist provider reservations in a new non-executing owner

Adopt ADR-071 instead of widening the old journal/2 owner, splitting state across
databases or dual-writing two authorities. Store the exact catalog, unchanged
plan, checkpoint/2 and revision-0 journal/3 reservation in one rollback-isolated
complete-inventory CAS domain.

Keep the public surface reservation-only and every result non-authorizing. Do
not add an execution port or provider effect until the new physical owner passes
its own native storage acceptance.

Evidence: E45, E46

Decision record: ADR-071

### D27 — Accept native storage only through a separate exact harness

Adopt ADR-072 instead of loading the production extension, reusing the old
journal/2 execution harness or copying a mini-owner. Compile the exact real
owner/2 closure in its own zero-permission Options extension, require bounded
visible scheduling and retain only a content-free receipt.

Treat the native PASS as storage evidence only. A lifecycle/evidence port and
every provider effect remain later independent decisions.

Evidence: E46, E47

Decision record: ADR-072

### D28 — Give owner/2 its own closed journal/3 lifecycle port

Adopt ADR-073 instead of widening the journal/2 execution port/coordinator or
adding another store. Keep owner/2 as the sole session, token and complete-
inventory CAS authority; select receipt parsing and evidence adaptation only
from the already-bound operation provider.

Retain known-commit/revoked-dispatch, outcome-unknown and late-fact distinctions.
Awaiting-resolution remains unresolved factual evidence rather than completion,
and the lifecycle receives no production/provider consumer in this slice.

Evidence: E47, E48

Decision record: ADR-073

### D29 — Accept lifecycle semantics only through their own native gate

Adopt ADR-074 and its third isolated zero-permission harness instead of reusing
ADR-072's storage-only PASS, widening an accepted fixture or loading production
Liska. Treat the initial 12/13 run as regression provenance and require the
corrected real-terminal observation plus exact two-store rollback before PASS.

The native gate authorizes no provider request or destination. One manual
provider-bound operation remains a separate T22 decision with explicit account
scope, capabilities, request budget and stop conditions.

Evidence: E48, E49

Decision record: ADR-074

### D30 — Give first-capture account inventory its own source and owner path

Adopt ADR-075 instead of widening `liska-snapshot-catalog/1` or stretching
provider owner/2 into an account runner. Preserve the captured-snapshot catalog
as archive evidence and build a separate scope-bound Claude account inventory,
later followed by a fresh rollback-isolated enumeration/cursor owner.

The initial pure catalog remains unwired and incomplete. A trusted live list
probe must establish authenticated scope, active/archived coverage and actual
pagination grammar before durable enumeration can claim closure. Known targets
may still be captured while archive coverage remains explicitly unproven.

Evidence: E10, E49, E50

Decision record: ADR-075

### D31 — Learn current Claude enumeration through one request-counted probe

Adopt ADR-076 instead of reloading Claude, scrolling lists or inferring archive
and pagination semantics from old request parameters. Use one trusted popup
click, one pinned selected document, serial cap-four GETs and content-free
aggregate output.

Treat candidate header names and offset continuation as evidence only. Scope
resolution, catalog admission and durable cursor work remain closed until exact
live identities and terminal chains are observed. The probe performs no detail
capture or File write.

Evidence: E10, E50, E51

Decision record: ADR-076

### D32 — Separate reply-verification evidence from list authentication

Adopt ADR-077 and version the corrected probe as
`liska-claude-list-probe/2`. Treat the banner as a content-free UI observation,
never as scope identity, while preserving `401`/`403` as transport-authentication
stops.

Retain all ADR-076 request, deadline, navigation, privacy and no-output bounds.
Reject v1/mixed results rather than changing the reviewed live schema in place.

Evidence: E10, E51, E52

Decision record: ADR-077

### D33 — Resolve Claude list routing from exact reconciled page hints

Adopt ADR-078 and version the result as `liska-claude-list-probe/3`. Collect all
eligible route hints without source precedence; permit requests only when they
agree on one canonical organization ID. Return only a closed evidence enum.

Require exactly one `org`, `return_to` and `return_path` on a verification link
before it contributes authority. Preserve names-only unresolved scope and every
ADR-076/077 request and lifecycle bound.

Evidence: E51, E52, E53

Decision record: ADR-078

### D34 — Keep Claude probe v4 evidence-only and page-atomic

Adopt ADR-079 as an offline `/4` evidence contract: reconcile exact per-page and
global archive-flag counts, producer order/prefix and recomputed pagination;
admit each page atomically. Permit only stopped results with unresolved scope
and null fingerprint. The popup displays a compact text-only evidence card.
Candidate header names do not prove scope, and no catalog, owner, capture,
export or scheduler authority follows.

Evidence: E54, E55, E56

Decision record: ADR-079

### D35 — Observe the exact Claude response header pair only within one run

Adopt ADR-080 and version the diagnostic as `/5`. Read only the two exact names
from E56 after transport admission, require the organization UUID to match the
request route, and admit the workspace only through a bounded case-sensitive
project envelope. Compare raw values inside the pinned invocation and return only
a fresh owner-token-scoped SHA-256 fingerprint on each atomically admitted page.

Global `scope-observed` means only that the same pair accompanied every admitted
page in this diagnostic. The fingerprint is neither authentication,
anonymization, personal-scope attestation nor a catalog key; it is never rendered,
persisted or exported. Request budget, no-retry behavior and every catalog,
capture, destination and scheduler boundary remain unchanged.

Evidence: E56, E57

Decision record: ADR-080

### D36 — Derive the Claude account catalog only from one collector invocation

Adopt ADR-081. Do not compose independently reviewed receipts. Same-run
acquisition, not count equality or extra confirmation, supplies the link
between scope and targets. Preserve `/5` as a stopped diagnostic and keep its
ephemeral fingerprint separate from the new deliberate stable pseudonym. Use
the unchanged `/1` catalog for the admitted active targets and version separate
archived-empty evidence without claiming complete history, authentication or
execution. The user reconfirmed a full current-personal backup through normal
Liska, with provider reads and File downloads in resumable batches; live
collection and the future account owner still have their own acceptance gates.

Evidence: E58, E59

Decision record: ADR-081

### D37 — Store one immutable paused admission before introducing the live collector

Adopt ADR-082. Choose one fresh rollback-isolated domain and one insert-only
seed over a general page/cursor accumulator or the existing provider owner.
Opening/reopening never resumes work. Exact canonical bytes and the collection
label reconcile the same seed; a different seed or corrupt inventory cannot be
overwritten. Missing terminal truth requires fresh inspection, not automatic
retry. This gate grants no provider, download or execution authority.

Evidence: E59, E60

Decision record: ADR-082

### D38 — Keep one-click collection separate from both the diagnostic and execution

Adopt an exact popup-only action and a private pinned projection instead of
reinterpreting old receipts, replaying a page or accepting scope/targets from
a caller. The popup source is an ephemeral navigation constraint; active-list
membership is the positive anchor for that choice. Report commit truth even when final context checks stop publication
of normal success. Installed current-personal collection, not synthetic
coverage, is the next evidence boundary.

Evidence: E61, E62

Decision record: ADR-083

### D39 — Put explicit local slots and scope-partitioned owners before delivery

Adopt a fresh storage domain keyed by provider, local display slot, and observed
scope. Treat the slot as user-managed organization rather than authentication;
preserve the old singleton owner and generic execution owner. Do not merge,
rebind, select a latest/default slot, or use a scope hash as human identity.
Keep adoption, UI/wiring, ChatGPT scope evidence, and detail/File delivery as
separate future gates.

Evidence: E63, E64

Decision record: ADR-084

### D40 — Adopt legacy state only through explicit noncreating copy

Treat adoption as an explicit copy into the new owner, never an in-place
migration. Require a selected slot and label; discover and validate the exact
legacy v1 database without opening on absence; copy only canonical admitted
seed data through the public owner API; and verify the exact destination tuple.
Preserve the legacy source and preserve destination commit truth separately
from read-back and close status. An explicit exact rerun may reconcile an
unknown cross-database outcome; automatic retry, replacement identity, silent
fallback and global cross-slot deduplication remain rejected.

Evidence: E65

Decision record: ADR-085

### T1 — Design provider-specific update discovery

The first automation slice needs a resumable baseline inventory, then one
reviewed discovery contract per provider with request/page budgets, cooldown,
backoff, cursor, observed change evidence, pause, catch-up and honest error or
missed-run states.

Trigger: archive reliability is accepted and the user explicitly opens the
backup-discovery design.

### T2 — Open living memory as its own later project

Memory may surface themes, links, unfinished threads and semantic recall, but it
must index stable evidence and remain rebuildable.

Trigger: the first three layers have reliable recovery and reconciliation, and
the user separately defines the memory product's privacy and interaction scope.

### T3 — Design the local canonical snapshot catalog

Define stable provider/conversation keys, immutable capture identities,
directory and index rules, recovery receipts and rebuild-from-files behavior
without granting network or mutation authority.

Trigger: the current multi-format presentation checkpoint is complete, or the
user explicitly chooses backup organization as the next active slice. Fulfilled
on 2026-11-04 after the bounded PDF checkpoint merged: the manifest-only catalog
is accepted and installed-live verified, followed by the accepted inert journal.
Their non-authorizing boundaries remain in force.

### T4 — Run a resumable baseline before any daily scheduler

Inventory and export all accessible conversations slowly, with a durable cursor,
daily request/page budget, cooldown, pause, retry and honest deferred/error
states. The baseline may intentionally take several days.

Trigger: persisted operation purpose/capture semantics and one provider's
discovery/enumeration contract are reviewed, then account-wide authority is
explicitly enabled. Local verification cannot satisfy this trigger.

### T5 — Run one bounded read-only provider-list evidence pass

Inspect at most three foreground list requests for one explicitly chosen
provider, signed-in account and workspace/organization scope, or explicitly
`personal/no-workspace`. Retain only repository-safe schema aggregates, never
real titles, IDs, cursors, account identifiers or response bodies. Stop if the
visible account or scope is ambiguous or mismatched. A confirmed switch closes
the current sample; any later sample for the other scope gets its own cap and
checkpoint.

Trigger: the user explicitly names the provider, signed-in account and exact
workspace/organization or personal scope allowed for the experiment. The first
Claude pass was authorized and fulfilled on 2026-11-05 (E10); the initial ChatGPT
recommendation was not authorization. A later separately authorized ChatGPT pass
observed names only (E12), not schema. Any future pass is separate and must count
actual emitted requests, including refetches, within its own cap; reading safe
aggregate response structure requires explicit body-inspection permission.

### T6 — Implement a scope-aware canonical directory layout

Introduce `provider/scope-key/conversation-key/capture-id` only after the chosen
provider supplies a proven stable scope identity and migration/rollback rules
for legacy evidence are separately reviewed. Multiple accounts/workspaces may
live as sibling scope roots without sharing cursors or histories.

Trigger: one provider-specific scope binding is accepted and a non-destructive
layout/migration ADR is approved.

### T7 — Prove Claude pagination and marker semantics separately

Investigate `has_more=true`, nonzero offset, archived visibility, repeated-body
equality, scope switching, rate limits and marker response to controlled material
changes without expanding the terminal observation contract by analogy.

Trigger: the user explicitly authorizes a new bounded experiment whose
request-level cap can account for client/provider refetches.

### T8 — Choose further Claude evidence or a later account-wide baseline gate

Continue, if separately authorized, with bounded Claude pagination, archived
visibility, controlled marker/scope behavior or rate-behavior evidence using
actual emitted-request accounting. The alternative later branch is an explicit
account-wide baseline decision after persisted purpose/capture semantics and
sufficient provider contracts are reviewed, not an offline verification driver.

Trigger: the user chooses and authorizes one bounded evidence experiment or,
after the required reviews, explicitly grants account-wide baseline authority.
Until then the journal stays inert, the backup goal stays unfinished and living
semantic memory stays later.

### T9 — Authorize a bounded ChatGPT schema-observation pass separately

A later pass may inspect explicitly permitted request details and safe aggregate
list response structure, without retaining real values. It must choose the
provider, signed-in account and exact scope, count actual emitted requests
including refetches, and define its own cap and stop conditions. Candidate path,
method, full query, envelope/record types, identity, pagination and marker remain
unproven until observed; no meanings follow from `tpp`, `owned_only` or `expand`.

Trigger: the user explicitly authorizes that bounded scope and inspection,
including safe aggregate response structure. The completed name-only pass
excluded bodies and grants no permission to open them later. No further provider
request is authorized by this thread.

Fulfilled in a limited, separately authorized schema pass on 2026-11-06 (E14/E15):
only the exact native sidebar/gizmo-container subset was observed, not a
conversation-bearing list. This does not complete conversation discovery or
reinterpret the name-only pass. T10 is a new authorization gate, not permission
to spend the unused third request.

### T10 — Observe a native conversation-bearing list under a new bounded plan

The next ChatGPT evidence must come from a native conversation-bearing list
response with exact visible account/scope, actual request grammar, conversation
identity field/type/format, pagination fields and an actual list-level marker.
Count actual emitted requests including refetches, define stop conditions and
retain only the explicitly permitted safe schema aggregates. Unknown or absent
evidence stays unknown or absent; the observed gizmo ID and organization field
cannot fill those gaps.

Trigger: the user separately authorizes that bounded scope and response
inspection. Do not manually change `conversations_per_gizmo`, guess a route or
scroll Recent under the old cap. The completed schema pass grants no further
provider request, baseline or scheduler authority.

Fulfilled only as a limited evidence pass on 2026-11-06 (E16/E17): ordinary
conversation-bearing pages, request grammar, bounded record identity and an
optional update-time field were observed. Authenticated scope binding, terminal
traversal, marker behavior and the other T10 requirements remain open; the
unbound projector in D11 is not a discovery or sync authority. The UI-scroll
burst exceeded the self-imposed soft cap by two actual requests, so future
experiments must budget emitted requests rather than gestures.

### T11 — Establish authenticated scope, terminal traversal and marker behavior

Before using any marker to skip capture, establish authenticated scope binding,
exact terminal traversal and restart behavior, duplicate/reorder/filter
behavior, and marker behavior under controlled changes. Keep the ordinary,
TPP and per-gizmo families separate unless observed evidence proves their
relationships. A nonterminal page or provider-reported total is not
completeness evidence.

Trigger: a separately authorized bounded experiment establishes these
provider-specific facts and request-level budgeting. Until then, no comparator,
skip decision, account baseline or scheduler is authorized.

### T12 — Adapt exact producers and persistence without changing journal v1

Design a separately reviewed producer/admission adapter that derives the
provider-aware conversation key and maps current destination receipts into the
new evidence contract without overstating File assurance. Then design a new
persistence version that stores purpose and assessment evidence while keeping
journal v1 byte- and meaning-stable and preventing one purpose from consuming
another purpose's work.

Trigger: exact current producers can emit every required binding and assurance,
one provider has sufficient authenticated scope/traversal evidence, and the user
explicitly chooses the next persistence or account-wide baseline slice. No
driver or scheduler follows from the pure contract alone.

Partially fulfilled on 2026-11-06 by E20/E21 and D13: exact current ChatGPT
producer facts and an unwired adapter now exist. Purpose-aware persistence and
the pre-capture admission/execution handoff remain open; journal v1 is unchanged.

### T13 — Hand admitted identity to capture before any provider request

Design a separately reviewed handoff that starts from an exact selected catalog,
creates operation/attempt identity, reserves the capture ID and passes immutable
intent into capture before the request and first durable write. Only a later
purpose-aware persistence version may retain assessment/settlement state.

Trigger: one provider has sufficient authenticated scope/traversal evidence and
the user explicitly authorizes the admission/execution slice. This does not
authorize an account-wide baseline or scheduler.

Fulfilled as an unwired single-capture acceptance gate on 2026-11-06 by E22/E23
and D14. Durable reservation, current-token validation and settlement remain
open under T14.

### T14 — Persist purpose-aware reservation before dispatch

Design a new persistence version that atomically stores purpose, operation,
attempt, reserved capture and exact catalog identity before any dispatch. Define
pause/restart validation, crash/retry behavior and assessment retention without
mapping `consistent` directly to automatic settlement. Keep journal v1 readable
and byte/meaning stable.

Trigger: the persistence/recovery contract is separately reviewed and the user
explicitly authorizes that local storage slice. Provider scope and account-wide
baseline authority remain separate later decisions.

Fulfilled as an unwired browser-local persistence gate on 2026-11-06 by E24/E25
and D15. Actual request ownership and current-token consumption remain open under
T15; no baseline authority follows.

### T15 — Connect committed currentness to the actual request boundary

Design a single-operation execution coordinator that exclusively owns one
committed v2 reservation, consumes current session authority at the real provider
effect boundary and defines pause/cancel races plus evidence-persistence failure
handling. A pre-request snapshot check alone is not a lock across later awaits.

Trigger: coordinator ownership and crash semantics are separately reviewed and
the user explicitly authorizes local execution wiring. Provider scope and
account-wide baseline authority remain separate gates.

Fulfilled for one unwired inline/no-acquisition operation on 2026-11-06 by
E26/E27 and D16. Staged capture, attachment acquisition and crash-durable late
facts remain open under T16; no live provider or baseline authority follows.

### T16 — Own staged/acquisition effects and decide late-fact durability

Design explicit owners for staged capture handles, resolver/acquisition routes
and binary sinks without fallback to global runtime/network capabilities. Decide
whether raw/producer facts that cannot reach v2 evidence persistence require a
separate crash-durable spool or remain best-effort runtime output.

Trigger: staged/acquisition cleanup and late-fact recovery semantics are
separately reviewed and the user explicitly authorizes that local execution
slice. Provider scope and account-wide baseline authority remain later gates.

Partially fulfilled on 2026-11-07 by E28/E29/E30/E31/E32 and D17/D18/D19: staged
capture/archive ownership is explicit, stopped evidence effects retain an
independent interruption attempt, runtime-best-effort late-fact policy is
adopted for unwired work and one ordinary direct PNG family has a complete
offline capability proof. Live capability wiring remains open under T18.

### T17 — Enable one explicit attachment acquisition family

Add one named resolver family with an all-or-nothing capability bundle:
resolver, bounded acquisition and binary sink. Missing capabilities must fail
before dispatch; omission must never fall back to recapture, global fetch or
runtime messaging. Apply stop and reserved-destination guards to every effect.

Trigger: one family and its ownership/cleanup contract are separately reviewed
and the user authorizes that local offline acquisition slice. Provider scope and
account-wide baseline authority remain later gates.

Fulfilled offline on 2026-11-07 by E31/E32 and D19 for exactly one
`ordinary-direct-png/1` attempt. No live capability provider or installed byte
acceptance follows.

### T18 — Bind one live capability provider without widening the family

Provide the exact resolver/fetch/single-binary capabilities required by ADR-064
without exposing general runtime messaging or optional fallbacks. Prove useful
current-provider eligibility and one physical destination outcome separately.

Trigger: the user explicitly authorizes one bounded installed acceptance plan.
Until then no production import, UI switch, provider request, baseline or
scheduler authority is added.

### T19 — Design durable baseline-plan ownership and atomic reservation

Choose storage evolution, capacity/retention and an atomic protocol that relates
one plan item, reservation-slot charge and v2 operation before dispatch. Preserve
unknown commit outcomes without blind retry, and recover every active plan as
paused. Do not duplicate v2 phases into a second mutable ledger.

Trigger: the pure ADR-065 core is accepted and the user explicitly authorizes a
durable local planning slice. Provider traversal, live baseline execution and a
daily scheduler remain separate gates.

Fulfilled locally on 2026-11-07 by E35/E36 and D21 for one retained owner and one
atomic ChatGPT reservation path. Dispatch/evidence progression remains open.

### T20 — Connect the owned reservation to execution and evidence atomically

Provide a store adapter that can claim/consume one baseline-owned reserved
operation, run the existing coordinator and retain resulting v2 evidence plus
the matching checkpoint observation without split-brain or automatic retry.
Unknown provider/storage outcomes must fence the owner and require explicit
resolution; consistent evidence is still not settlement.

Trigger: ADR-066 is accepted and the user explicitly authorizes an unwired
runner/evidence slice. Provider enumeration, multi-day live baseline and the
daily scheduler remain later gates.

Fulfilled offline on 2026-11-07 by E37/E38 and D22 for one explicitly invoked
owner-backed operation. Native-browser and provider binding remain open.

### T21 — Accept owner-backed execution natively before a manual provider runner

Exercise the owner database, branded port and existing coordinator in a native
browser using synthetic injected request/stage/sink capabilities. Verify physical
close/reopen, paused recovery, final-effect fences and exact evidence bytes
without touching an account or production database.

Trigger: ADR-067 is accepted and the user authorizes one installed synthetic
acceptance harness. A later manual provider runner still requires explicit scope,
capabilities and request budgets; no scheduler follows.

Fulfilled on 2026-11-07 by E39/E40/E41 and D23. The exact unpacked build passed
one user-confirmed, continuously visible installed-Comet run without provider,
destination or production-database authority.

### T22 — Design one manual provider-bound baseline operation

After native synthetic acceptance, define one explicit provider page, capture
capability bundle, account/scope evidence, request budget, stop conditions and
receipt boundary for a single baseline-owned operation. Preserve manual launch,
paused recovery and no automatic continuation.

Trigger: E49/D29 have accepted the exact owner/2 lifecycle natively and the user
separately authorizes the provider, active account scope and bounded live
request.

The catalog, journal/3, owner/2 storage and lifecycle subgates are now satisfied
through E43–E49 and D24–D29. This tail remains unopened until that separate
provider/account/request decision is given; no account-wide baseline or
scheduler follows automatically.

### T23 — Add a rollback-isolated provider owner for journal/3

Define a new owner/checkpoint/progress namespace that atomically binds one
provider-aware plan item, slot charge and journal/3 reservation, then preserves
claim, restart uncertainty, late evidence and headroom under complete-inventory
CAS. Reuse transaction discipline without opening or rewriting the old owner.

Trigger: journal/3 is accepted and current-head review confirms the old source
pins and production closure are unchanged. Claude capture and UI remain later.

The pure checkpoint/progress subgate is fulfilled by E44/E45 and D25. Atomic
storage, owner admission/headroom and native reopen evidence remain open.

### T24 — Persist plan, checkpoint/2 and journal/3 in one new owner

Create a fresh fixed database/envelope namespace with two stores and complete-
inventory CAS. It may create, activate/pause, reserve one deterministic
ChatGPT/Claude item, recover paused and inspect exact reservation facts, but must
expose no execution port, evidence writer, retry, replacement, deletion or
automatic continuation.

Trigger: checkpoint/2 is accepted on current main and exact source pins for the
old owner and journal/3 remain unchanged. Live provider work remains later.

Fulfilled on 2026-11-08 by E46 and D26 for the reservation-only storage
boundary. Native Chromium acceptance, lifecycle/evidence integration and every
provider effect remain separate gates.

### T25 — Accept provider owner/2 in a native storage-only harness

Exercise the exact new database with create/reserve, close/reopen, explicit
paused recovery, two-handle CAS and cleanup while keeping network, destinations,
execution and provider capabilities absent.

Trigger: ADR-071 passes current-head review and the harness remains isolated
from the installed production extension. A later lifecycle port still requires
separate design and review.

Fulfilled on 2026-11-09 by E47 and D27. The exact separate bundle passed one
visible installed-Comet run with all 13 rows, cleanup and network denial green.

### T26 — Design owner/2 lifecycle and factual-evidence integration

Define a narrow owner-backed port that can claim/consume one reserved journal/3
operation and atomically retain factual evidence plus its matching checkpoint
observation. Preserve one owner/session/transaction authority and no automatic
next reservation, settlement or retry.

Trigger: ADR-072 is merged after current-head review. Any live Claude request
still requires a separate provider/account/capability/request-budget decision.

Fulfilled locally on 2026-11-10 by E48 and D28. The closed port and exact
fault/headroom matrix are accepted as unwired code; native lifecycle/token timing
remains a separate gate.

### T27 — Accept owner/2 lifecycle and token races natively

Build a separate zero-permission synthetic harness that exercises claim,
single-use consume, stale/revoked tokens, pause/restart/interruption, late
provider-selected evidence and exact cleanup through native IndexedDB scheduling.
Do not reuse ADR-072's storage-only PASS as lifecycle evidence.

Trigger: ADR-073 is merged after current-head review. Provider/account/network
authority remains absent; a real manual operation still requires T22's separate
decision.

Fulfilled locally on 2026-11-11 by E49 and D29. The corrected exact bundle
passed one visible installed-Comet run with all 13 rows, physical two-store
rollback, exact cleanup, bounded timing and zero network calls. Current-head
GitHub gates remain pending; provider/account authority remains absent.

### T28 — Complete a resumable current-personal Claude baseline attempt

Inventory the user's current personal Claude scope with explicit active and
archived coverage facts, persist a bounded durable target queue and then capture
raw/manifest/canonical File artifacts sequentially across manual iterations.
Preserve every confirmed capture, pause on scope/auth/rate-limit/terminal or
persistence uncertainty and never invent completeness for inaccessible chats,
message branches or attachment bytes.

Trigger: the user explicitly authorizes the full current-personal-account Claude
backup and accepts resumable bounded iterations without enabling a scheduler.
Opened on 2026-11-17. E50/D30 implement the first pure active-list catalog
boundary; the next live step is a trusted request-counted active/archived list
probe before the durable account owner is added. The former single-operation T22
becomes the acceptance phase of this wider baseline, not a separate final goal.

### T29 — Run the bounded Claude list evidence probe

Reload the reviewed unpacked extension, select the intended signed-in current
personal Claude chat and invoke `Inspect Claude lists` once. Retain only the
content-free aggregate result and use it to decide which exact scope headers,
partitions and continuation variants can enter the durable enumeration contract.

Trigger: ADR-076 passes current-head review and the user gives action-time
confirmation for the extension reload and single trusted click. Any scope-
unresolved, auth, verification, navigation, budget or schema stop remains useful
evidence but grants no catalog admission or automatic retry.

The first v1 trigger was fulfilled by E52: it stopped before network on the
reply-verification banner. Reopened for v2 after D32; a new action-time
confirmation is required, and no automatic retry follows from the code change.

The v2 trigger was fulfilled by E53: it stopped before network when resource
timing exposed no organization route. Reopened for v3 after D33; one new
action-time confirmation is required and conflicting hints still stop without a
request.

The v3 trigger was fulfilled by E54: two bounded reads returned twelve aggregate
records while scope remained unresolved. T29 is fulfilled. Any follow-up scope or
partition probe requires its own reviewed contract and authority; this result does
not admit records to T28's account baseline.

### T30 — Run one reviewed Claude list-probe v4 evidence action

After exact-head CI, Code Review and Security Review pass, obtain fresh
action-time confirmation, install the reviewed v4 build and click once. Retain
only a content-free receipt; do not auto-retry or promote the result to scope,
catalog or baseline authority.

Trigger: exact-head reviews complete and fresh action-time confirmation for this
single live action.

Fulfilled by E56 and local receipt S59: one reviewed v4 installation and one
confirmed click returned stopped / scope-unresolved. No retry followed. This
does not promote the result to scope, catalog or baseline authority. The next
scope step requires its own reviewed exact contract and must preserve the manual
personal-scope boundary.

### T31 — Run one reviewed Claude list-probe v5 header-pair observation

Fulfilled by E58 and local-only receipt S61: one exact-head installed, explicitly
confirmed click with no retry observed the header pair consistently within the
bounded run. The content-free receipt excludes the fingerprint and raw values.
This closes only the one-run observation; the semantic/personal-scope/catalog
bridge remains a separately reviewed gate, with no automatic baseline.

Trigger: a separately reviewed semantic/personal-scope/catalog bridge is ready
for its own bounded decision.

### T32 — Persist one admitted Claude catalog in an isolated paused owner

Add one rollback-isolated storage domain that atomically creates an immutable
paused seed from the admitted catalog and pending targets. It must publish facts
only after the native transaction terminal event, preserve commit/abort/unknown
outcomes, reopen read-only, reject conflicts without overwrite, and expose no
provider, execution, retry or scheduler authority. Accept storage natively before
another live list read.

Fulfilled by E61 and local-only receipt S64. ADR-082's storage-only owner passed
one exact native gate and remains paused/non-executing. T33 may now wire `/6` to
commit a real admitted catalog before reporting success.

Trigger: fulfilled on 2026-11-25; preserve the owner boundary while wiring T33.

### T33 — Collect, admit and commit identities in one reviewed Claude live invocation

Fulfilled by E63 and PR #152: the reviewed installed `/6` invocation committed
one paused owner before reporting success. The evidence is limited to the safe
aggregate and confirms neither account completeness nor execution authority.
Owner-bound detail/File execution and any scheduler remain separate gates.

Trigger: fulfilled on 2026-11-27; keep the paused-owner boundary while opening
the later multi-account storage, adoption, and explicit-wiring gates.

### T34 — Adopt a legacy singleton only through explicit read-only copy

Add a separately reviewed, noncreating read and canonical validation, then
commit into the new owner and read it back. Never mutate, delete, or move the
legacy owner, and never silently fall back. This behavior is not implemented by
PR-1.

Trigger: a dedicated PR-2 adoption contract and its offline validation are
accepted.

Fulfilled locally on 2026-11-27 by E65 and D40. The accepted evidence is
offline/fake-IndexedDB only; production wiring and current-head GitHub gates
remain separate.

### T35 — Wire explicit slots and the Claude collector only after adoption

Provide a deliberate slot choice and wire only the reviewed Claude path. Keep
the first canary on the current account; do not introduce a default/latest slot,
automatic merge, account switch, detail request, or File download.

Trigger: PR-2 adoption is accepted and PR-3 has a reviewed explicit-selection
contract for a current-account-only canary.

Fulfilled on 2026-11-27 by E66, E67, and D41. PR #155's reviewed head was
merged as `3445d1f`; exact-head ancestry was verified and current-head CI, Code
Review, and Security Review were clean. The installed current-account canary
explicitly created a local slot, copied the old catalog into it, then observed
the existing selected scope without writing or replacing it. The safe aggregate
and UI limits are recorded in E67; labels and all local/provider identifiers
remain omitted. This proves neither cross-account identity/isolation nor
account completeness, and is not a full Claude backup. The spare-account/KYC
check remains deferred and is not required here. T36's separate ChatGPT scope
and fresh installed-regression gate remains next.

### T36 — Establish ChatGPT scope separately and rerun installed regressions

Gather ChatGPT account-scope evidence and define its adapter independently of
Claude. After Claude changes, run a fresh installed regression over ordinary and
long chats, branches, images/files/attachments/tool results, selected preview,
Markdown/HTML/PDF/DOCX, File and Obsidian, and append/re-export before opening
detail/File baseline work.

Trigger: explicit ChatGPT scope evidence and the complete fresh installed
regression pass are available.

Current state: E70 closes the fresh installed attachment regression. E71 adds a
fail-closed installed scope-schema gate, but its exact historical list request
was not observed within one bounded run. T36 therefore remains open; timeout is
not scope evidence.

### E66 — PR-3 wires explicit local slots to a single-scope Claude collector

On base main `961c109` (including PR #153 slots/owners and PR #154 offline
legacy adoption), the local PR-3 implementation adds a compact Settings →
Archive Tools catalog block with an always-unselected slot picker, explicit
new-slot label, and trusted collect/copy actions. It adds no default/latest
selection, modal, new page, or Export-tab UI. Labels remain local display
organization, not provider identity. Adoption targets only a new slot, keeps
the original legacy owner and never reads the current tab.

The collector freezes the slot target before the first await, starts tab query
inside the click task, then snapshots the returned active tab/window/URL before
dispatch; the worker rechecks that bound source and never selects a substitute.
After bounded active/archive admission, a matching scope in the chosen slot is
reported as existing without a write; a different scope stops with a mismatch;
a new target atomically creates one slot and one single-scope paused owner.
Generic collection never uses the retained multi-scope storage API. Inventory
may initialize only the empty fixed schema. Closed picker responses expose
only slot IDs/labels, while adoption/collector responses remain content-free.
The popup uses dedicated exact worker routes plus original envelope and sender
validation. The shared `/5`-/`/6` lock covers probe and collection; inventory
and adoption are bounded local storage operations under their own atomic
transactions. There is no new permission, content script, scheduler, detail
request, or download. Closing the popup does not cancel. Closing and reopening
the extension popup refreshes inventory; switching Export/Settings does not,
and neither action redispatches work. Every new-slot click generates a fresh
slot ID, so exact same-target replay remains an underlying API property rather
than a popup recovery action.

Focused worker checks passed 467/467 across 22 files, and the broader run
reported 1,891 passed / 2 existing skips. Parent exact-file validation passed
358/358 across 14 files plus TypeScript/diff checks. ZIP build/emitted-runtime
checks passed; the packaged ZIP hash is recorded in S69. No visual, browser,
installed, current-account, second-account or KYC proof exists; GitHub gates
remain pending.

### E67 — The installed current-account canary confirms slot adoption and scoped observation

PR #155's reviewed head `9ba4772` was merged as `3445d1f`; exact reviewed-head
ancestry was verified and current-head CI, Code Review, and Security Review
were clean. The reviewed build was installed into the existing Comet unpacked
extension with rollback preserved. The popup was visually opened: the compact
Settings Claude catalog block, unselected picker, new-label field, and
copy/collect buttons were present; after scrolling the popup, the sticky footer
did not obscure actionable controls. This was not exhaustive visual QA.

One explicit local slot label was entered; no label, suffix, slot ID, scope
key, chat URL/title, or raw identifier is retained. Copying the old local
catalog returned a created, owner-committed, verified-and-closed equivalent
result, and retained the original. After explicit selection of that slot,
collection from the current tab returned `scoped-owner-already-present` with
requests=2, pages=2, targets=12, and markers=12. Active was terminal; archived
was terminal and empty; the header pair matched; retention was
`owner-existing`; `accountComplete=false`; `executionAuthorized=false`;
`detailRequests=0`; and `downloads=0`. The existing-owner canary performed no
write or replacement.

This accepts installed current-account slot, adoption, and scoped-collector
behavior only. It does not establish cross-account identity/isolation, account
completeness, or a full Claude backup. The spare-account/KYC test remains
deferred and is not required for this canary.

### X6 — Do not infer a slot or add a second scope during generic collection

Defaulting to the only/latest slot or silently creating another scope would
make a local display choice stand in for identity and could combine unrelated
provider contexts. Keep the picker unselected at every inventory size. Existing
scope means observation only; a scope mismatch means no write. A new slot and
its first single-scope owner are committed atomically. Multi-scope owner
creation stays reserved for a separately explicit add-workspace flow.

Revisit when: a distinct add-workspace action has its own explicit target,
confirmation, and reviewed scope semantics.

### D41 — Make slot choice explicit and generic Claude collection single-scope

Wire listing, copy-only legacy adoption, and current-tab collection through
dedicated exact popup routes. Freeze the trusted click target before tab
enumeration; do not persist a default or retry after popup closure. Adopt only
into a new slot and preserve the old owner. In the generic collector, observe
an existing matching owner without writing, stop on a scope mismatch, and
atomically create a new slot with exactly one owner for a new target. Keep
provider identity, completeness, detail/File delivery, and execution authority
outside this UI and collector.

Evidence: E66

### E68 — A bounded manual current-personal baseline completes without a completeness claim

After the exact final installed build, one bounded sequential pass covered the
12-target current-personal catalog. All 12 retained exact raw/manifest pairs;
nine nonempty targets also retained canonical/Markdown, while three truly empty
targets retained only raw/manifest, with no invented canonical or Markdown.
The assembled snapshot contains 42 files / 2,187,461 bytes. The latest capture
set was copied preserve-only outside the repository; File and Obsidian copies
matched hashes and lengths per capture. Attachments and isolated Artifact-frame
bytes remain not-attempted/omitted. `accountComplete` is false. This does not
prove branches, account completeness, cross-account identity, scheduling, or an
owner-bound resumable runner.

### D42 — Keep manual baseline evidence separate from future account automation

Retain this bounded sequential baseline as preserve-only evidence for the
selected current-personal catalog. Empty captures remain raw/manifest-only;
destination parity is exact per capture. Do not infer completeness, branch
coverage, attachment or isolated-frame bytes, another account, or scheduler
authority. The manual pass does not satisfy the future owner-bound resumable
runner. Fresh installed ChatGPT scope/regression remains the next gate; only
afterward do the runner and separate Claude binary/Artifact capture proceed.

Evidence: E68

### E69 — Fresh ChatGPT regression exposes a hidden attachment/replay coupling

One installed current-main pass covered ordinary current capture and immediate
re-export, a 6,416-node branch-heavy graph, an explicit non-current leaf, a
two-leaf all-branches export, selected reading downloads in Text, Markdown,
HTML, DOCX and PDF, Stop/reopen without a new capture, and an unchanged append
no-op. Common raw/manifest/canonical artifacts matched between File and
Obsidian; format receipts matched their physical files. This closes the tested
manual presentation paths, not authenticated account scope or the natural raw
response above 16 MiB.

The same historical image conversation provided a decisive settings
experiment. With image export enabled and experimental replay disabled, all
six asset records remained `not-attempted`. With replay temporarily enabled,
the unchanged bounded pipeline fetched four of six assets: two JPEG and two
PNG files whose lengths, signatures and SHA-256 values matched in both durable
destinations. The remaining two records stayed honestly `not-attempted`.
Source inspection showed that the explicit image setting admitted the pipeline
while the ordinary/Library resolver set was still hidden behind the unrelated
graph-replay preference.

Draft PR #159 includes code commit `cd49514`, which removes only that
manual-bootstrap coupling.
The existing exact route, verified-raw, owner-context, durable-output,
four-active-attempt, shared byte-budget and no-retry limits remain unchanged.
Focused tests, the full-suite union, TypeScript, lint, formatting, production
build and independent review pass. A post-fix installed replay-off canary and
current-head GitHub gates are still required before merge.

### E70 — Exact installed-path canary closes replay-independent acquisition

The first apparent post-fix failure was not code evidence: Comet reloaded a
separate stale installed `dist`, so the resulting 0/6 capture repeated the old
behavior. After resolving Comet's exact unpacked source, the 66-file candidate
was installed through a verified independent-byte stage with the previous
directory retained as rollback. Source and installed aggregate hashes matched.

With image export enabled, append disabled and experimental replay disabled,
the valid installed candidate entered the active resolver route and fetched
the same two JPEG and two PNG assets as the replay-on control. All four lengths,
signatures and SHA-256 values matched in File and Obsidian; all seven common
capture files matched. Resolver evidence reported selected/completed/observed
4/4 with no unknown dispatch or reported failure. Two records remained
honestly `not-attempted`. This proves the tested
manual authority no longer depends on replay; it does not prove complete asset
coverage, another account, natural raw capture above 16 MiB or automation.

The exact reviewed head passed CI, Code Review and Security Review without
findings and merged as `fb60d33`; ancestry verification proves the reviewed
commit is contained in current main.

### X7 — Do not require experimental graph replay to honor image export

Making users enable replay, or silently enabling it for them, would make an
unrelated graph-capture strategy stand in for the visible attachment-export
authority. The resolver transports re-verify the committed raw evidence and
retain their own bounded request and byte limits, so the replay preference is
not the honest authorization boundary.

Revisit when: a concrete provider transport proves that one admitted resolver
family requires replay provenance rather than verified raw and exact
conversation binding.

### D43 — Bind the established bounded resolver set to explicit image export

For trusted manual ChatGPT export, the image setting plus an admitted durable
destination and verified attachment context authorizes the already accepted
ordinary/Library/interpreter resolver set. Experimental replay continues to
control only graph-capture strategy. Do not add MIME families, retries,
fallback fan-out, wider budgets, account enumeration or scheduler authority.

Evidence: E69, E70

### T37 — Accept the replay-independent installed candidate

Fulfilled by E70 and merge `fb60d33`. Retain the installed receipt and exact
reviewed-head ancestry while authenticated ChatGPT scope remains separate.

Trigger: none; the installed and GitHub gates are complete.

### E71 — Installed scope-schema gate stops without inventing evidence

ADR-089 adds one explicit popup action that can retain only bounded response
header names from the page's own exact ordinary-list request. A synchronous
top-frame ISOLATED birth witness records only whether the document began at the
nonce marker. Chrome's returned top-frame document ID is pinned before any MAIN
reader, so a root-born replacement that restores the marker cannot forge the
receipt. No permission, host access, web-accessible resource, request-header
value, response value beyond bounded `content-type` → JSON classification,
response body, storage, scope key, catalog or retry was added.

The reviewed production build and installed Comet directory matched aggregate
SHA-256 `7204ec707e6f5749650eb1a635a2c5a110aa77a0a1b38c060549372384a50783`.
One trusted click on the authenticated ChatGPT root opened one inactive
temporary tab, entered the waiting state and stopped `timed-out`. The popup
recorded no candidate schema, retained unresolved scope, and cleanup removed
the temporary tab. The live receipt proves only installed dispatch, one tab,
terminal UI and cleanup; it does not expose whether witness/pin completed before
the deadline. Those boundaries are accepted by tests and review. The timeout
does not prove the historical exact query is current or that list/scope headers
are absent.

### D44 — Preserve timeout as non-evidence and do not broaden the run

Keep `scopeBinding: unresolved`. Do not retry, relax the query, inspect values,
fall back to session endpoints or admit a catalog from E71. Treat the missing
exact response as a separate request-grammar evidence problem.

Evidence: E71

### T38 — Observe the current ChatGPT page-owned list grammar separately

Use a separately reviewed, content-free observation to identify the current
native list path and bounded query-name/value-class grammar. It must not read
body content or secret values, synthesize provider requests, persist a receipt
or enumerate chats. Only observed current grammar may revise the exact
header-name probe.

Trigger: one explicit installed run yields bounded, source-linked request-shape
evidence with no provider dispatch added by Liska.

### E72 — PR #160 merges the bounded scope-schema gate without admitting scope

Exact reviewed head `100fe3d` passed CI, Code Review and Security Review without
findings and merged into `main` as `6b1dcf5`. A fresh fetch proved reviewed-head
ancestry; the current-head review-thread set was empty. The merge accepts the
explicit names-only gate and installed terminal timeout, not authenticated
scope or current request grammar.

### E73 — Installed fetch observer arms fully but sees no candidate invocation

ADR-090 adds a separate fetch-only request-shape gate; it does not relax the
ADR-089 response observer. The installed source/target pair matched 67 files,
6,269,045 bytes and aggregate SHA-256
`748b0f06e5fd89342b038c4c2fd20afa5cb0f39e1b540ef07676250bd26100be`.
One trusted ChatGPT-root click opened one inactive disposable tab and returned
`page-timeout` with `birthVerified=true`, `mainReaderReached=true`,
`observerReady=true` and `cleanup=closed`. The temporary tab was then absent.

The installed hook saw no page fetch whose final raw path segment was literal
`conversations` inside that marker-born document and time window. No candidate
route, method or query shape was therefore retained. This does not prove list absence: XHR,
another path/realm, worker traffic, server rendering, hydration or application
cache remain outside the evidence.

### D45 — Do not broaden one negative fetch window into all-network capture

Preserve E73 as transport-specific negative evidence. Do not rerun automatically,
add XHR, inspect DOM/hydration, collect arbitrary URLs or relax ADR-089 from this
receipt. Require a separate source-backed transport/path hypothesis first.

Evidence: E73

### T39 — Establish the next ChatGPT list transport hypothesis

Use a separately reviewed source audit or bounded observation to distinguish a
different page transport/path from worker/server-rendered or hydrated data. Any
future XHR or other observer must have its own exact lifecycle and privacy
contract; it must not become generic network capture.

Trigger: repository-safe evidence identifies one narrower current transport or
route family worth observing without reading chat content or identifiers.

### E74 — PR #161 merges the fetch-only negative evidence gate

Exact reviewed head `8c88b38` passed CI, Code Review and Security Review without
findings and merged into `main` as `ba1e69e`. A fresh fetch proved reviewed-head
ancestry and the current-head review-thread set was empty. The merge accepts the
armed fetch-only negative observation; it does not establish current transport,
request grammar or authenticated scope.

### E75 — Current source keeps the ordinary ChatGPT list on global fetch

ADR-091 audited exact installed AI Exporter 4.6.3 and capped unauthenticated
public ChatGPT startup assets. AI Exporter has only selected-conversation detail
export plus a credential/header ChatGPT fetch observer; it does not construct or
enumerate the account list. Public ChatGPT module `fHS7` constructs
`Request.safeGet("/conversations")`, and the traced request chain passes its GET
URL/init through a diagnostics wrapper to the bare global `fetch`.

Thus E73 did not miss this standard caller merely because it used XHR, beacon,
worker messaging or a native bridge. It proves only that no qualifying call
reached the armed wrapper in that one inactive root window. Hydration/cache, an
untriggered caller, later fetch replacement and authenticated drift remain open.

### D46 — Reject generic transport capture; bind the next pass to a real trigger

Do not add XHR, service-worker, native-bridge or all-network capture for the
ordinary list hypothesis, and do not repeat a passive root wait. The next
observer must be armed before one bounded page-owned action or data-layer state
transition that is expected to invoke the current list helper. It may retain
only the existing first-candidate grammar projection and must not synthesize a
provider request.

Evidence: E73, E75

### T40 — Map one ChatGPT history action to the current list helper

Use repository-safe public source and, only when its lifecycle and request cap
are explicit, one real page-owned pagination/archive/filter transition to
identify a reproducible list trigger. Preserve the distinction between caller
source, an authenticated emitted request, scope binding and response evidence.

Trigger: one bounded UI/data transition can be named and observed without
reading chat content, identifiers or arbitrary network traffic.

### E76 — PR #162 accepts the source-backed transport boundary

Exact reviewed head `b46a89e` passed CI, Code Review and Security Review without
findings and merged into `main` as `5904396`. A fresh fetch proved reviewed-head
ancestry and the current-head review-thread set was empty. The merge accepts the
global-fetch trace and rejected transport broadening, not an authenticated
request, request grammar or scope.

### E77 — Public source maps one conditional ordinary history trigger

Same-generation public modules distinguish loader-supplied offset-zero history
from the client list helper. The ordinary chain is `Show more → onLoadMore →
fetchNextConversationPage → QmkR.a7 → fHS7.c → safeGet("/conversations")`.
It retains separate Chats/Tasks infinite queries, requests offset/limit pages
only when `hasNextPage`, and can loop through up to five helper pages while
looking for enough new rows. A click may instead reveal already loaded rows.

This establishes a conditional page-owned trigger, not a universal one-click
request, total network cap, authenticated feature flag or account scope.

### E78 — The passive popup cannot retain a manual-trigger result

One installed pass started ADR-090's action and selected its owned temporary tab
to reach the visible history control. Selection closes the popup-only result
channel, while the passive worker independently treats an active owned tab as a
terminal navigation mismatch. The worker removed the temporary tab; no
candidate receipt was retained and the pass was not repeated. No live chat
title, identifier, content or request value enters repository evidence.

### D47 — Add a separate session-owned interactive action

Keep ADR-090 passive behavior unchanged. The interactive action must reserve a
strict session run before creation, prove marker birth/document/readiness while
inactive, then activate only the owned tab for one manual `Show more` action.
Liska performs no page action or provider dispatch. Safe evidence survives popup
closure only for the extension session; final observed evidence requires
confirmed owned cleanup. Interrupted ownership blocks retry and guessed cleanup.

Evidence: E73, E75, E77, E78

### T41 — Accept the interactive run and then observe one first candidate

Implement and synthetically verify session reservation, shared single-flight,
activation-after-ready, first-candidate staging, popup reopen, cleanup and
restart reconciliation without another authenticated run. After exact-head
review and installed build acceptance, one separately recorded manual canary may
retain the first current request grammar; it cannot admit scope or traversal.

Trigger: reviewed code and mock Chrome/DOM lifecycle evidence preserve the
passive boundary and expose no guessed cleanup or stale success.

### E79 — Interactive session ownership is implemented and review-repaired

Separate versioned contract, session, cleanup, orchestration, route and popup
modules now reserve before creation, activate only after pinned readiness, stage
before cleanup and expose observed evidence only after confirmed closure.
Popup reopen reads without starting; passive behavior stays unchanged.

Independent review found and closed three defects: definitive create
throws/rejections no longer leave a permanent `creating` gap; the pinned
document read is the last awaited validation before activation; and committed
same-root replacement/pending navigation can no longer be closed or activated
from stale tab-level evidence. The focused 16-file matrix passes 348/348;
build/type/lint/format/diff gates pass. One exact
type-only messaging source pin stopped the otherwise-green full run, then its
verified correction passed the isolated zero-permission harness 18/18.

Physical worker termination and cross-worker pending-write ordering remain
validation residuals. No authenticated canary has run on this implementation.

PR #163's first CI run completed the tests but stopped at global statement
coverage `94.95%` below the unchanged `95%` gate. Direct
contract/session/route/deadline/recovery tests now raise the five interactive
modules to 282/287 targeted statements (98.25%); production and the threshold
remain unchanged. Fresh exact-head gates are pending.

### E80 — The first PR #163 head exposes indirect lifecycle coverage

Exact head `083fb09` passed Code Review and Security Review without findings,
and CI completed the test body before reporting global statements `94.95%`
below the existing `95%` threshold. Production and the threshold remained
unchanged. Direct public-contract, session-record, promise-route,
deadline/source/recovery tests now exercise the fail-closed branches rather than
relying on background/popup side effects; the focused matrix is 348/348 and the
five new modules are 282/287 targeted statements. A new exact-head cycle is
required.

### E81 — PR #163 accepts the interactive lifecycle on its replacement head

Exact head `0c3fb4f` passed CI, Code Review and Security Review without
findings, then merged into `main` as `373210b`. A fresh fetch proved
reviewed-head ancestry and the review-thread set was empty. The merge accepts
the session-owned lifecycle and bounded receipt contract, not account scope or
catalog authority.

### E82 — The installed interactive canary retains one current candidate grammar

The merged production build matched its installed target at 67 files / 6,288,193
bytes with aggregate SHA-256
`5d5fcfb1c8d1ae5e31f7d9c963cba88725af60cf9798008f72cd237cf7e3f5a9`.
One trusted run proved marker birth, pinned MAIN, observer readiness and owned
cleanup, then retained one `fetch · ordinary-candidate · GET` using only eight
allowlisted query names and coarse value classes. Unknown-name,
duplicate-known-name and ambiguous-encoding flags were false.

The candidate arrived before a manual `Show more` activation. It therefore
proves one current first-candidate grammar and durable popup-independent
evidence, not click causality, raw values, current-account completeness or
scope.

### E83 — The separate response-header names gate still times out

One separately triggered names-only response-header run on the same installed
build ended `timed-out` with no candidate schema, admitted no scope and cleaned
its temporary tab. It was not retried. This is evidence only about that bounded
window; it does not prove that candidate or scope-bearing headers are absent.

### D48 — Keep request grammar accepted and owner scope separate

Accept E81 and E82 as the current request-family/lifecycle boundary. Do not
reinterpret E83 as scope evidence and do not persist or expose raw header
values. Reuse the accepted interactive ownership boundary for one separately
reviewed response-header-name observation; only later may a local
non-reversible fingerprint bind an account slot.

Evidence: E81, E82, E83

### T42 — Establish ChatGPT owner binding before catalog admission

Observe response-header names for one current candidate without reading values
or content. If a stable scope-key pair is evidenced, design a separate local
fingerprint step with explicit collision, rotation and account-switch behavior.

Trigger: an installed response-name receipt identifies a bounded candidate
scope pair without raw values or provider content.

### E84 — Session-owned response-name observation is implemented separately

ADR-093 adds a distinct marker, strict session record, pinned response observer
and owned cleanup around the accepted eight-name current request grammar. It
attaches only to the original fetch promise, retains bounded native header names
after exact response gates and confirmed cleanup, and leaves scope unresolved.
ADR-089/090/092 schemas and observers remain unchanged.

The post-review related matrix passes 31 files / 745 tests and new sources reach
95.04% statement coverage. The repaired popup integration
suite passes 89/89 and the unchanged provider-owner lifecycle harness passes
65/65 in isolation. A full coverage body reached 13,446 passing tests and one
known five-second harness timeout. A pre-final-correction full non-coverage run
passed 408 files / 13,447 tests; exact-head CI remains the final full-suite and
global-coverage gate. No installed observation has run.

### E85 — The installed response-name action stops safely without names

PR #165's reviewed head `a3b0e49` passed CI, Code Review and Security Review
without findings and merged as `ce6e241`; ancestry and zero review threads were
verified. The exact 67-file installed build matched aggregate SHA-256
`2ead7ee83912ff3eaf24cccf224c00be0ae28555d3be8d9f5fcd30092f639cf9`.

One trusted run retained `hook-unavailable`, `cleanup=closed`, no header names
and unresolved scope across popup close/reopen. The marker tab was absent and the
run was not retried. This proves durable terminal evidence and owned cleanup,
not header absence or the stage at which the hook became unavailable.

### D49 — Stop live retries and return to public source provenance

Preserve E85 as the only installed ADR-093 observation. Do not add header
values, body reads, another transport or another live run. Trace public source
for both selected-scope inputs to the current list helper and global-fetch
capture/replacement timing before proposing any new observation.

Evidence: E75, E82, E85

### T43 — Audit ChatGPT scope and hook provenance

Using only current public startup modules, identify which account/workspace
selection facts constrain the ordinary list request and whether the list stack
captures `fetch` before Liska's marker-born wrapper or later replaces the global
property.

Trigger: exact public module evidence establishes a bounded same-invocation
scope hypothesis or a specific hook-ownership conflict.

### E86 — Public source separates wrapper reachability from response ownership

ADR-094 proves two current page paths can install outer `fetch` wrappers while
forwarding through the captured inner function. ADR-093's top-level identity
check could therefore emit `hook-unavailable` even while Liska remained in the
call chain. The exact installed cause is not known because the run retained no
function stack or feature-gate state.

The same source shows that the list caller's nullable authenticated-account
snapshot is not passed as expected identity. Post-response equality gates only
local `listed` bookkeeping. Transport auth is resolved per attempt, may be
absent and is reacquired on retry. Hydration and workspace-switch guards prove
client coherence, not response ownership.

### D50 — Fix false fetch liveness without inventing owner scope

Under a new wire/marker/session version, allow a page-owned outer wrapper above
Liska. Wrapper invocation proves reachability; no invocation ends at the
existing deadline. Cleanup never unwraps or overwrites outer wrappers. Keep
scope unresolved and keep client-context agreement distinct from provider owner
proof.

Evidence: E82, E85, E86

### T44 — Accept a wrapper-tolerant names-only action

Implement and review the narrow liveness correction with synthetic nested
wrapper tests, unchanged privacy/cleanup bounds and no account-value reads. Only
after exact-head review may one separately versioned installed receipt run.

Trigger: the new action proves it can observe a candidate through one or more
forwarding outer wrappers while refusing to mutate them.

### E87 — PR #167 accepts the fetch/scope provenance boundary

Exact reviewed head `3e05229` passed CI, Code Review and Security Review without
findings and merged into `main` as `fbaef66`. Reviewed-head ancestry and zero
review threads were verified. The merge accepts only the public provenance and
v2 liveness direction; scope remains unresolved.

### E88 — Wrapper-tolerant v2 is implemented and independently reviewed

ADR-095 versions schema, wire, marker, birth and session while keeping the
visible action and receipt shape stable. A different top-level fetch no longer
stops the run; invocation proves reachability, no invocation times out, and
cleanup never mutates an outer wrapper. V1 is strict read-only admission state:
absent/final permits while active/malformed blocks all related starts.

Independent review found no material defect. The related matrix passes 28 files
/ 778 tests. Six v2 suites pass 185/185 at 95.36% statements and 91.52% branches;
build/type/runtime/lint/format/diff gates pass. Exact-head CI remains the global
gate and no installed v2 receipt exists.

### E89 — Installed v2 observes names through the outer-wrapper chain

PR #168's reviewed head `717bfd6` passed CI, Code Review and Security Review and
merged as `7ee932d`; ancestry and zero review threads were verified. The exact
67-file installed build matched aggregate SHA-256
`aa3cada599f6e8645d593eaa859434d1a4a18636f8a2aa91466fbe5a1c387ff3`.

One v2 run observed the first candidate before any manual `Show more` action,
retained 14 sorted response-header names across popup reopen and confirmed owned
cleanup. None of the names carries account/workspace scope. No values or content
were retained, scope remains unresolved and the run was not repeated.

### D51 — Close response-name observation without reading values

Accept E89 as the installed wrapper-tolerant boundary. Do not inspect response
values or run v2 again. Treat the absence of a scope-name candidate as a reason
to move to an explicit request-side partition contract, not as header absence or
permission to broaden capture.

Evidence: E86, E88, E89

### T45 — Decide request-scope pseudonym versus response-owner proof

Evaluate whether the exact per-attempt `ChatGPT-Account-ID` request header can
produce a deliberately linkable local pseudonym for archive partitioning. The
contract must keep request/client scope distinct from provider-certified
response ownership, define retry/account-switch behavior and authorize no raw
value persistence.

Trigger: an architecture decision proves a bounded same-attempt request-scope
relation that is sufficient for local partitioning without claiming response
ownership.

### E90 — PR #169 accepts the installed v2 response-name boundary

Exact reviewed head `b8fb396` passed CI, Code Review and Security Review without
findings and merged into `main` as `f53c6f6`. Reviewed-head ancestry and zero
review threads were verified. The merge closes response-name observation with
scope unresolved.

### D52 — Use a request-scope pseudonym, not an account identity claim

Adopt an intentionally linkable full SHA-256 pseudonym of one exact effective
`ChatGPT-Account-ID` value for local partitioning only. Call the guarantee
request-scope consistency. It does not establish principal, account/workspace
identity, native-wire bytes, response ownership or completeness.

Evidence: E86, E89, E90

### E91 — The offline request-scope contract is implemented

ADR-096 and one pure module define strict effective-header replacement, bounded
raw record/tuple carriers, exact value envelope, canonical domain-separated
preimage and exact-key evidence. Normalized Headers/Request objects, duplicates,
accessors and ambiguous carriers fail closed. No live/background/storage path is
wired.

The exact contract suite passes 55/55; together with fail-closed shared SHA
validation, 61/61 pass with 100% statements, branches, functions and lines.
Valid Web Crypto behavior is unchanged while malformed/non-32-byte digest output
is rejected before conversion. TypeScript, lint/build/format and diff checks
pass.

### T46 — Prove one live same-invocation request-scope receipt

After exact-head review, observe at most one first candidate. Transiently admit
the effective request header, derive the pseudonym, bind it to the same original
promise/response gates and retain only fixed evidence. Do not collect a catalog,
retry automatically or expose raw/digest values in UI/logs.

Trigger: the reviewed live adapter preserves first-candidate/retry semantics,
strict carrier provenance and the weaker request-scope guarantee.

### E92 — The offline request-scope contract passed the repository gate

PR #170 merged the exact ADR-096 carrier, value and hash contract after
current-head CI, Code Review and Security Review completed without findings.
The accepted boundary remains offline and unwired: it grants no live observer,
provider request, owner binding or catalog authority.

### E93 — One synchronous projection kernel preserves the accepted contract

The carrier selection and validation path is now a synchronous offline kernel
with explicitly supplied reflection operations. The existing async contract
still owns the unchanged preimage and SHA-256 output. Focused checks pass 67/67
with 100% coverage, and an independent differential run found no difference
across 1,344 ordinary synthetic cases. Production-build scans find no importer
or request-scope domain, so the kernel is not a live extension capability.

### D53 — Require explicit acceptance before a live request-scope adapter

Keep ADR-097 Proposed. The offline kernel may be reviewed and merged without
granting marker, wire, session, UI, browser or provider authority. A future live
adapter must state the ordinary-data and trusted-at-document-birth assumption
and may claim only a same-invocation client-side relation, never native-wire
bytes, account identity, provider owner or completeness.

Evidence: E92, E93

### T47 — Choose the live provenance boundary

Choose explicitly between ADR-097's weaker same-invocation client-side
provenance and strict manual owner slots. Only the first choice reopens T46 for
implementation; the second leaves ChatGPT owner selection manual rather than
pretending that client-side evidence proves more than it does.

Trigger: the user accepts the weaker boundary or requires the strict manual
alternative.

### E94 — The offline ChatGPT scope prerequisite passed the repository gate

PR #171 merged the reviewed projection kernel and Proposed ADR-097 after CI,
Code Review and Security Review completed without findings. No live marker,
wire, browser action or catalog authority entered production.

### E95 — Account targets and snapshot manifests are different catalog truths

Current source proves that the stored Claude account owner is keyed by local
slot and observed scope and retains one collection of list targets. Provider
owner/2 instead accepts a canonical catalog of existing capture manifests and
has no slot, scope or collection identity. Ordinary Claude export also lacks the
strict intent-bound producer receipt needed by an owner-run operation. Wiring
those pieces directly would misstate both provenance and progress.

### D54 — Preview slot-bound historical holds before any execution owner

Add a fresh private account-target seed derived only from one persisted owner,
an explicitly user-associated manifest catalog and independently recomputed
conversation keys. A valid matching manifest creates a manual preservation
hold, not historical completion. Missing evidence remains unresolved. The safe
page view exposes counts only and grants no persistence, reservation, provider,
export or retry authority.

Evidence: E68, E95

### E96 — The read-only production preview is implemented locally

ADR-098 connects the extension-owned Snapshot Catalog page to a dedicated
worker route and one existing persisted Claude owner. The private seed retains
slot/scope/collection identity while the page receives only fixed aggregates.
The 12-target-like fixture yields 9 holds and 3 unresolved targets. Focused,
extended, architecture, build and emitted-page checks pass; installed
trusted-click and native-IDB acceptance remain open.

### T48 — Accept the preview, then build one vertical owner-bound operation

After exact-head review and one installed read-only preview, design a new
slot-bound durable owner format rather than widening owner/2. Its first vertical
milestone must reserve exactly one target, pass pre-write intent into ordinary
Claude export, retain factual producer receipts, reopen paused and prove that a
preserved/touched target is never silently dispatched again.

Trigger: the reviewed preview passes one explicit installed run with zero
provider requests, exports and storage mutation.

### E97 — One installed preview accepts the slot-bound read-only boundary

PR #172 merged with clean exact-head gates and ancestry. A hash-matched build
reloaded in Comet without losing the prior rollback or Drive-linked files. The
selected archive's 72-file / 12-manifest aggregates matched the filesystem, and
one explicit slot/attestation/Preview gesture returned 12 targets, 12 manual
holds and zero unresolved, outside, invalid or duplicate identities. No
provider request, export, reservation, retry or preview persistence followed.

The 12 holds remain preservation evidence only: unknown completeness, absent
canonical artifacts and not-attempted assets are not promoted to completion.
This fulfills T48's preview-acceptance trigger, not its later durable-operation
milestone.

### D55 — Accept the preview and move to one durable vertical Claude operation

The private account-target seed and aggregate page view are now accepted as the
input boundary. The next owner must be a new slot/scope/collection-bound format,
not a widened snapshot owner/2. Its first accepted effect is exactly one future
unresolved/updated target, or one hold explicitly lifted under a separate repair
decision; default holds stay non-dispatchable. The operation needs durable
reservation, pre-write intent, ordinary Claude raw-first export, factual
destination receipts, paused reopen and zero silent redispatch of any other hold
or touched target.

Evidence: E95, E96, E97

### E98 — The installed preview evidence package passed the repository gate

PR #173 merged the installed read-only receipt with clean exact-head CI, Code
Review and Security Review and verified ancestry. No runtime code changed.

### D56 — Persist every hold before granting any operation authority

Create a new slot/scope/collection-bound paused owner from the actual persisted
account owner and canonical preview inputs. Insert only exact bytes, reconcile an
identical record and reject conflicting evidence without replacement. Preserve
all target dispositions and keep decisions and operations empty. Preview does
not authorize Save; Save is a separate trusted local-persistence gesture.

Evidence: E97, E98

### E99 — Paused owner persistence is implemented locally

ADR-099 adds a fresh database and canonical owner envelope, a strict worker-only
Save route, and a safe aggregate receipt. Twelve synthetic holds remain holds;
revision is zero, the owner is paused and decisions/operations are empty.
Focused 140/140, broader 13,592-test, build, lint, formatting, privacy-closure
and review evidence pass. Exact-head gates and installed create/reopen/reconcile
remain open.

### T49 — Accept paused persistence before update polling or repair authority

Install the reviewed build, explicitly preview and Save the 12-hold seed, reload
the extension, repeat the explicit preview and require `already-created` with
unchanged counts and zero operations. Only after this may provider-specific
update observation or one append-only repair decision be designed.

Trigger: one installed native create/reopen/reconcile receipt with no provider,
export or archive mutation.

### E100 — Native paused persistence survives a real extension reload

PR #174 merged with clean exact-head CI, Code Review and Security Review and
verified ancestry. The hash-matched build installed with every observed Drive
upload hardlink preserved. One explicit Save created a paused owner with 12
holds, 0 unresolved and 0 operations. After a genuine extension Reload and a
fresh explicit archive selection/Preview, the second Save returned
`already-created` with identical counts. No provider, export, archive or
scheduler effect followed.

### D57 — Treat the paused owner as the immutable Claude update baseline

The 12 holds are now durable comparison truth, not pending capture work and not
proof of completeness. Provider-specific update discovery must compare a fresh
scope-bound list observation against the owner's opaque markers without opening
all detail chats. It may report same, changed, new or incomparable candidates;
it may not dispatch, retry or silently lift a hold.

Evidence: E97, E100

### T50 — Admit one manual Claude update observation

Design and accept one explicit, bounded current-context observation using the
existing two-page Claude list evidence and stable owner scope derivation. Bind
it to the exact persisted slot owner and compare markers with the durable seed.
Retain only append-only observation evidence in a separate reviewed boundary;
no detail capture or automatic continuation follows.

Trigger: a reviewed manual action proves exact scope/owner binding, bounded
request counts, marker comparison and zero detail/export effects.

### E101 — The manual owner-bound update check is implemented locally

ADR-100 adds an existing-slot-only popup action and a sibling read-only worker
controller. Both owner stores are opened without initialization, the complete
selected owner set and paused execution seed are reread around one unchanged
serial `/6` active/archived observation, and the already-projected active body
passes the pure terminal-page admission without a third request. The public
receipt retains only seven comparison counts, confirmed request/page counts and
literal zero detail/export/download counts.

The final stable build passes 395/395 targeted tests across 15 files, including
both native lifecycle harnesses, popup, controller and collector suites. Its
70-file `dist` inventory stayed byte-identical across the checks. TypeScript,
build/runtime, three emitted-page closures, formatting, lint and diff checks
pass; independent review found no material defect. A separate stable committed-
head coverage run then passed 419/420 files and 13,623/13,626 tests with the
expected one-file / three-test skips and 95.02% statements. GitHub exact-head
CI and installed provider evidence remain open.

### D58 — Keep marker observation non-authorizing

Same, changed, incomparable, new and not-observed are discovery evidence only.
They do not lift a durable hold, reserve work, open a detail chat, capture,
export, retry or schedule anything. A changed marker means opaque inequality,
not recency; absence from this one observation is not deletion. Any future
candidate-to-capture transition needs its own reviewed durable decision and
ordinary producer evidence.

Evidence: E100, E101

### T51 — Accept one installed bounded Claude update receipt

After exact-head CI, Code Review and Security Review, install the hash-matched
build without losing local browser state. From the currently authenticated
personal Claude chat, choose the existing slot and click **Check updates** once.
Require either a truthful stopped receipt or one compared receipt with exactly
two confirmed requests/pages, aggregate-only marker classes and explicit zero
detail/export/download effects. Do not retry automatically or continue into
capture work.

Trigger: one installed content-free receipt bound to the persisted owner, with
confirmed cleanup and no archive/provider effects beyond the bounded list pair.

### E102 — One installed owner-bound Claude update check reports no change

PR #176 passed exact-head CI, Code Review and Security Review and merged with
reviewed-head ancestry. A deterministic 70-file build was installed with a
separate recoverable rollback, then explicitly reloaded in Comet. From one
already-open authenticated personal Claude chat, the existing main slot was
selected and **Check updates** was clicked once.

The receipt reported baseline 12, observed 12 and same marker 12, with zero
different, incomparable, newly observed and not-observed records. Transport was
exactly two confirmed requests and two pages, with zero detail, export and
download effects. The current account-verification banner did not prevent the
read-only list observation; no message was sent to Claude.

### D59 — Accept the Claude update boundary without creating work

An all-same receipt is a verified no-op against this paused seed. It neither
settles completeness nor refreshes captured snapshots. Even a future changed or
new marker remains only a candidate until a separate durable decision binds one
target to one ordinary producer request and factual destinations. No scheduler
may infer capture authority from this observation.

Evidence: E100, E101, E102

### T52 — Establish the remaining provider-specific discovery boundary

Return to ChatGPT owner binding and terminal update evidence without weakening
its still-unresolved scope contract. Keep any future Claude candidate-to-capture
transition separate from this read-only check. Only after provider-specific
manual discovery and a resumable manual baseline are both accepted may the
opt-in daily service gain budgets, backoff and scheduling authority.

Trigger: one reviewed next slice either proves ChatGPT owner-bound discovery or
defines one durable non-dispatching Claude candidate decision; neither follows
automatically from E102.

### E103 — One non-dispatching Claude candidate domain is implemented locally

ADR-101 adds a fresh append-only sibling database without changing the paused
slot owner or provider owner. The unchanged update check may issue one opaque
ephemeral offer only when exactly one fresh changed, new or comparison-
incomparable target exists. Historical seed `unresolved` is not a reason;
same/not-observed remains no-op. A separate trusted click revalidates the full
source and may append or reconcile one deterministic target-only decision with
execution authority false and no operations.

Final focused checks pass 202/202 plus 72/72 architecture tests. Targeted
coverage is 97.94% statements / 91.42% branches / 100% functions / 99.55%
lines. Stable full coverage passes 422/423 files and 13,694/13,697 tests with
the expected skips and 95.07% statements. Build/runtime, emitted-page privacy,
format, lint and independent review are clean. Positive persistence remains
synthetic-only.

### D60 — Keep candidate evidence separate from execution ownership

Candidate storage is immutable historical evidence under its own physical key.
It does not mark the paused owner consumed, create an operation, reserve a
capture ID, call the provider or schedule anything. A later operation owner
must revalidate the decision and source inside its own transaction before any
dispatch; cross-database consume-then-create is rejected.

Evidence: E102, E103

### T53 — Accept the real all-same no-op before any operation bridge

After exact-head repository gates, install the reviewed build and repeat one
current-personal **Check updates** action. Require baseline/observed/same 12,
exact two-page transport, no opaque offer, disabled **Record candidate only**,
no candidate database creation and zero downstream effects. Do not fabricate a
changed target for a positive live write.

Trigger: one installed no-op receipt proves candidate storage remains absent;
only then may a separate synthetic/native storage harness or future genuine
changed target accept positive persistence.

### E104 — The candidate-decision implementation passed repository gates

PR #178's exact reviewed head passed current-head CI, Code Review and Security
Review without findings, merged into `main`, and retained reviewed-head ancestry.
The accepted code still grants no provider, export, operation or scheduler
authority; its positive storage evidence remains synthetic.

### E105 — The installed all-same canary created no candidate domain

The reviewed 70-file build was installed with a verified tree digest and one
explicit Liska reload. One **Check updates** click against the existing personal
Claude slot returned baseline/observed/same 12, exact requests/pages `2/2`, zero
other comparison classes, zero detail/export/download effects and a disabled
**Record candidate only** action.

Chromium's read-only `indexedDB.databases()` enumeration then ran inside the
exact installed extension origin. It returned only the four pre-existing
owner/journal databases; `liska-claude-slot-candidate-decisions-v1` was absent.
This neither opened nor created the missing database and establishes the
no-create invariant more strongly than the earlier raw LevelDB byte scan.

### D61 — Accept the installed candidate build as a strict no-op

The all-same installed path is complete for its intended boundary: it offers no
candidate, persists nothing in the sibling decision domain and starts no
downstream work. Do not fabricate a provider change to exercise the positive
path. A real positive installed acceptance waits for an organic changed, new or
comparison-incomparable observation.

Evidence: E103, E104, E105

### T54 — Choose the next provider-specific bridge without unblocking scheduling

Resolve the still-explicit ChatGPT owner-binding choice before catalog
integration, or wait for one organic Claude candidate before designing the
separate operation owner and producer bridge. Neither path grants the daily
scheduler authority.

Trigger: one explicit product decision selects ChatGPT same-invocation
request-scope provenance or strict manual owner slots, or one genuine Claude
candidate appears under the accepted update check.

### E106 — A rollback-isolated ChatGPT local-slot registry is implemented

ADR-102 adds one ChatGPT-only sibling database containing only local labels,
stable random IDs and revisions. Existing-only list cannot create storage;
explicit create is add/reconcile; explicit rename is revision-CAS. The picker
starts unselected after refresh and stores no current/default account. No new
route has provider, tab, network, catalog, export, destination, operation or
scheduler authority, and the Claude owner domains remain untouched.

The implementation matrix passes 2,025 tests across 78 files with two expected
skips. Focused coverage is 99.32% statements, 95.34% branches and 100%
functions/lines. TypeScript, format, lint, platform, build/runtime and
service-worker checks pass; a separate focused parent run passes 176 tests plus
TypeScript. Independent review finds no material P0–P2 defect. Installed
native-IDB and rendered-popup acceptance remain open.

### D62 — Keep ChatGPT human intent separate from provider evidence

Use the sibling registry only for human-named local destinations. Do not widen
Claude `/1`, invent a placeholder scope, persist a default/current account or
interpret a label as identity. A future optional ADR-097 witness may guard one
explicitly selected slot, but equality must not select or merge slots and the
live-evidence guarantee still requires the user's separate acceptance.

Evidence: E95, E106

### T55 — Accept installed local-slot persistence before scope binding

After exact-head repository gates, install the reviewed build. First prove that
opening Settings with an absent sibling DB lists zero slots without creating it.
Then explicitly create `ChatGPT — основной`, reload the extension, verify the
same ID/label/revision, explicitly rename it, reload again and verify revision
one. The run must issue no provider request and leave every Claude DB unchanged.

Trigger: one installed create/reopen/rename/reopen receipt closes local storage;
scope evidence, catalog admission, persisted selection and scheduling remain
separate later decisions.

### E107 — Native local slots preserve intent without creating provider authority

PR #180 merged with clean exact-head CI, Code Review and Security Review and
verified ancestry. The hash-matched reviewed build installed with rollback.
Before any write, Settings listed zero slots while extension-origin database
enumeration proved the sibling DB absent. One explicit Create survived Reload
as `ChatGPT — основной`, stable ID suffix `0d20c8`, revision zero and an
unselected picker.

An explicit temporary Rename survived another Reload at revision one. A second
Rename restored `ChatGPT — основной`; the final Reload retained the same ID at
revision two. Every operation stayed local. No ChatGPT tab/request, conversation,
catalog, export, destination, operation or scheduler participated.

### D63 — Accept manual ChatGPT slot persistence without identity claims

The installed sibling registry is now accepted as durable local human intent.
It may name where future evidence belongs, but it is not evidence of which
ChatGPT account owns a response. Preserve the unselected default and do not let
slot equality grant scope, catalog or execution authority.

Evidence: E106, E107

### T56 — Decide whether request-scope consistency may guard a manual slot

If the user explicitly accepts ADR-097's ordinary-data/trusted-at-birth and
same-promise limitations, implement only its evidence action before any binding
or catalog admission. If not, keep ChatGPT backup manual and do not enable an
unattended scheduler that could silently cross accounts.

Trigger: an explicit user decision accepts or rejects the weaker client-side
scope witness; local slot persistence alone does not answer it.

Status: fulfilled by the explicit acceptance recorded in E111.

### E108 — Raw-first ChatGPT evidence survived a large reading-view refusal

One current-main installed export of the known ChatGPT regression conversation
persisted exact raw, manifest and canonical companions before File and the
Obsidian reading note both stopped at `inert-code-block-finalization-failed`.
Safe aggregate evidence retained 5,959 projected messages, a 5.27-million-char
live blockquote body and six tagged blocks. No partial reading artifact was
claimed and no second export was started.

### X8 — Do not raise the whole parser cap or split at marker text alone

A larger mdast allocation would weaken the work boundary, while trusted message
markers deliberately remain countable even inside an unterminated fence. Blind
per-message parsing can therefore reset syntax and expose a later tagged fence.
Cross-message reference/math semantics also prevent segmenting the upstream
active-resource policy as independent documents.

Revisit when: a separately reviewed streaming CommonMark block parser can prove
the full candidate-bearing 32 MiB envelope with equal or stronger bounds.

### E109 — Certified batches render the exact saved canonical companion locally

ADR-103 preserves only formatter-proven quote prefixes in the oversized active
fallback, then certifies bounded late cuts with exact root-level guard comments
before and after edits. A sticky aggregate ledger bounds every accepted/rejected
unit. Synthetic 5,960-message live-shape tests, adversarial seams and a near-
32 MiB multibyte case pass. Independent review found and closed a post-destination
threshold-crossing P2 plus a forged append-hint scope gap.

Read-only replay of the exact saved canonical companion produced equal File and
Obsidian reading bytes with SHA-256 `cca327…a22b`; no text content was emitted.
At this checkpoint the repaired build was not installed; E110 closes that gate.

### D64 — Accept certified batching only for fresh ordinary non-append views

Keep each parser allocation at 4 MiB, keep the 32 MiB output cap and require
composer ownership plus post-destination root-guard proof. Preserve existing
fail-closed behavior for markerless reports, the separate canonical selected-
presentation renderer, append, giant single atoms and uncertifiable seams.
Ordinary legacy current and explicitly selected branch notes share the certified
sink. Do not infer archive completeness or provider scope from reading-view
success.

Evidence: E108, E109

### T57 — Repeat the exact installed ChatGPT export once after review

After current-head CI, Code Review and Security Review, install the hash-matched
candidate with rollback. Repeat the same current-branch export once under live
`blockquote / inert=true / append=false` settings. Require existing raw-first
companions to remain valid, one new terminal File artifact, one verified
Obsidian reading note, destination byte/hash parity and no fixed failure code.

Trigger: the reviewed implementation head is merged and installed; do not retry
an unknown or partial outcome.

Status: fulfilled by E110.

### E110 — Installed current-branch destinations are byte-identical

PR #182's exact replacement head passed current-head CI, Code Review and
Security Review and merged as `8ffb299`. The matching 70-file build was
installed with rollback retained. One explicit live run selected the chooser's
`#12 / 6,391 messages / current` branch, created a new raw-first append-only
capture and published both requested destinations. Raw, manifest and canonical
sizes are 13,046,607, 16,432 and 29,340,867 bytes. File and Obsidian Markdown
are each 8,564,849 bytes and share SHA-256 `da650b84…a795a1`; the fixed failure
marker is absent. The earlier failed capture remains preserved and no second
export or chat send occurred.

### D65 — Accept the exact installed current-branch boundary without widening it

Treat E110 as installed acceptance for fresh ordinary inert-enabled append-off
current-branch File/Obsidian output. Keep ADR-103's markerless, all-branches,
append, giant-atom, uncertifiable-seam and separate canonical-presentation
surfaces fail closed. Reading-view success still grants no provider scope,
archive-completeness, baseline or scheduler authority.

Evidence: E108, E109, E110

### E111 — The request-scope action is implemented without owner authority

The user explicitly accepted ADR-097's ordinary-data/trusted-at-birth,
transparent-Proxy, hostile-MAIN, downstream-WebIDL and same-original-promise
limits. The resulting action admits only the first exact list request and only
own-data `init.headers` record/tuple carriers. It preserves the original Fetch
promise/throw, joins the ADR-096 digest with exact response gates and keeps all
identity/owner claims unresolved.

Active leases contain no digest or staged outcome. A private final digest can be
written only after exact tab absence and generation revalidation; restart is
cleanup-only. A strict public view carries no digest, nonce, carrier, route or
private receipt fields. Current/legacy grammar and header-name actions mutually
exclude the new lease without mutating it. Senior review found and closed a
same-URL replacement gap by making exact birth/document proof the final awaited
ownership check before removal; Chrome's later ID-only removal tail remains an
explicit residual limit.

The final serial all-files run passes 435 test files with one skipped and 13,982
tests with three skipped. The initial coverage-wide pass exposed one expected
LF-normalized denial-pin drift and resource-contended unrelated harness
timeouts; the corrected pin plus all affected isolated harnesses pass. Exact-
head CI coverage remains separate from this local receipt.

### D66 — Accept request-scope consistency as evidence, never identity

Use equal private pseudonyms only as equal accepted client-side inputs under
ADR-096's linkable derivation contract. Do not infer native wire bytes, account
identity, provider response owner, list completeness or cross-provider
equivalence. The action stays evidence-only until exact-head repository gates,
merge and one separately bounded installed receipt; it grants no catalog,
baseline, candidate, capture, update-discovery or scheduler authority.

Evidence: E91, E92, E93, E111

### T58 — One installed request-scope receipt accepted without retry

After the implementation passes the exact-head full suite, CI, Code Review and
Security Review and merges, install the exact hash-matched build with rollback.
Run the action at most once under the accepted weak guarantee. Require exact
cleanup, a digest-free public observed receipt and private session evidence with
all owner/identity fields unresolved. Do not retry an unknown, interrupted or
negative outcome and do not bind the result to a slot or catalog in this tail.

Trigger: the reviewed implementation head is merged and the separately bounded
installed action is still authorized; implementation success alone is not a
live receipt.

Fulfilled 2026-12-04. The exact current-main build was installed with rollback,
the action was clicked once, its temporary tab was later absent, and no retry
occurred. The exact public receipt was `Request scope observed; pseudonym
hidden; response owner unresolved.` It remains unbound to every local slot and
catalog.

### E112 — One manual Claude attempt now crosses owner, producer and sink

ADR-104 adds a separate slot/scope/collection-bound execution domain rather
than widening provider owner/2 or the immutable ADR-099/101 records. One trusted
Start can reserve one unresolved target or one exact distinct retained
observation, preserve stable operation/attempt/capture IDs before effects, issue
one structured detail request from the exact pinned foreground Claude document
and write factual raw-first artifacts to Obsidian. Current twelve holds/twelve
same remains a no-create/no-request/no-write result.

The pre-charge Arm proves popup, worker and content compatibility in both
directions. Visibility loss is sticky and a one-use JIT grant rechecks source,
document and permissions after the lazy import. The same detail response must
match immutable organization/workspace scope before body/stage/write. Large
raw/canonical artifacts use a separate manual stage authority that rejects
ordinary export tokens. Obsidian confirmation requires exact length/SHA-256
readback; exact empty confirms raw+manifest only.

Reserved resume uses the same IDs and charge after a fresh exact-source Inspect
and assertion. In-flight, partial, scope-stopped and unknown facts never become
untouched. Source/read/recovery receipt loss preserves known lower bounds and
cannot recreate a disappeared reservation. Synthetic connected producer/writer
tests, registered service-worker staging thresholds, physical browser-IDB
evidence, production build and independent review are clean. Installed MV3,
real detail headers and real vault readback remain unproved.

### D67 — Keep manual execution single-target and account-bound

Admit at most one explicit target and one outstanding attempt in its own local
authority. Historical holds block replay of their seed snapshot, while an exact
retained candidate can describe a separate later observation without proving a
version change or mutating the hold. Never reinterpret same/not-observed as
work, choose between simultaneous unresolved/candidate evidence, borrow
provider-owner/ordinary-export tokens, retry unknown effects or continue to the
next target automatically.

Evidence: E68, E97, E100, E102, E105, E112

### T59 — Installed all-held no-op accepted; positive attempt remains open

After exact-head repository gates and merge, install the hash-matched build with
rollback. On the real existing slot and current Claude context, Inspect must
report zero eligible work for the accepted twelve holds/twelve same state and
must create no operation database, reservation, detail request or Obsidian
write. This no-work path deliberately does not Arm content, so it proves only
the installed popup/worker/local-source no-op boundary. It cannot establish the
target Chromium popup/worker/content sender and context shape without an
eligible target.

A positive installed attempt waits for a naturally eligible target and its own
fresh explicit click. It may issue one detail request; scope mismatch must write
nothing, while success requires exact real-vault readback. Do not lift a hold,
fabricate a candidate or retry a negative/unknown outcome for acceptance. Its
pre-charge Arm is the first installed sender/content compatibility gate; an
unsupported Chromium shape must stop before database creation, charge or
provider/sink effects.

Trigger: the reviewed implementation head is merged and the installed no-work
action is explicitly authorized. Repository success alone does not authorize a
provider request.

The no-op portion was accepted on 2026-12-04. Inspect on the existing primary
slot reported zero eligible work, no work started, paused state, unknown account
completeness, charge `0 of 1` and zero verified artifacts. Start remained
disabled and was not clicked. The naturally eligible positive and its first
installed pre-charge sender/content compatibility gate remain open.

### E113 — One installed ChatGPT request-scope observation reached a bounded success

The exact reviewed current-main build was installed with source/target parity
and rollback. One authorized request-scope action created a temporary tab, later
cleaned it, and returned the digest-free public receipt `Request scope observed;
pseudonym hidden; response owner unresolved.` No Show-more action or retry
occurred. This is evidence for one accepted client-side request/response
observation only, not account identity, response ownership, list completeness or
slot/catalog binding.

### E114 — The real Claude all-held state is an installed Inspect no-op

On the same installed build, Inspect on the existing primary slot reported zero
eligible targets, no work, paused state, unknown account completeness, charge
`0 of 1` and zero verified artifacts. Start remained disabled. The path does not
Arm content, so this proves installed popup/worker/local-source no-op behavior,
not operation-database absence by independent enumeration, sender/content
parity, provider detail scope or Obsidian readback.

### E115 — Archive evidence survived while browser control state did not

The same browser profile and extension ID no longer exposed the previously
accepted Claude slot/owner databases, while the canonical 12-snapshot archive
remained intact. The normal workflow created a new current-account owner,
re-attested the preserved archive, saved a new 12-hold paused baseline and
reopened it after a real extension reload. Inspect again reported zero eligible
work, zero charged reads and zero verified artifacts. This proves a clean new
baseline, not reconstruction of the lost slot, collection, markers, decisions,
operations or permissions.

### D68 — Preserve control inputs outside the browser before adding another binding

Treat extension IndexedDB as a recoverable projection only for facts that have
a separate portable source. Keep chat/archive evidence independent, but export
the exact canonical slot, account owner and pristine paused seed before adding
durable ChatGPT scope association or scheduling. The portable source must not
turn historical empty candidate/attempt observations into future execution
authority.

Evidence: E68, E97, E100, E102, E105, E112, E114, E115, E116

### E116 — The pristine-owner capsule has a reviewed export-only implementation

ADR-105 now has one extension-private page that reads only existing canonical
slot, owner and paused-seed bytes, brackets them with repeated source and
selected-owner absence observations, then prepares a deterministic three-record
capsule in memory. Duplicate labels use collision-extending local suffixes;
query, fragment and non-top-frame variants cannot read inventory or reuse
prepared bytes. A separate trusted Save owns one neutral-named Blob and reports
browser completion without claiming disk-byte verification.

The local source, architecture, build and package gates are green after review
repairs. E117 records the separate installed acceptance.

### E117 — Installed export is deterministic and leaves its source unchanged

PR #188's exact reviewed head passed CI, Code Review and Security Review without
findings or threads, merged into `main` and was installed byte-identically with
rollback retained. After reloading only Liska, the popup link opened the private
page; one explicit selection and acknowledgement prepared three records and a
separate Save As retained one 18,618-byte capsule.

The chooser outlived the page's 30-second observer, so the page honestly
reported an unknown outcome. The browser later reported completion and local
inspection verified every record length/hash plus the envelope hash. A second
post-save preparation produced another 18,618-byte file that was byte-identical
to the retained capsule, proving the canonical source bytes did not change and
the installed output was deterministic. The temporary duplicate was removed.
No provider, archive-write, import, restore or execution path ran.

### D69 — Accept the portable export boundary without admitting import

The pristine Claude slot, owner and paused seed now have one verified portable
private source outside browser storage. Treat T60 as completed. This acceptance
does not make the capsule authenticated, fresh, complete or safe to restore; a
future importer still requires quarantine, conflict policy and execution fences.

Evidence: E116, E117

### T60 — Accept one private export-only pristine-owner capsule

Implement ADR-105 as a dedicated extension-private page with explicit slot
selection and acknowledgement. Prepare deterministic canonical bytes only after
matching existing-only rereads and selected-owner candidate/attempt absence;
save one neutral-named Blob with no automatic retry. Keep import, restore,
provider traffic, archive mutation, execution, ChatGPT binding and scheduling
out of this slice.

Status: completed by E117 and D69. Import and execution remain outside this
tail.

Trigger: satisfied by exact-head repository gates, installed explicit export,
independent capsule byte/hash inspection and unchanged source-record evidence.

### E118 — Durable local ChatGPT pseudonym retention is explicitly accepted

The user explicitly accepted durable local retention of ADR-096's deliberately
linkable request-scope pseudonym on 2026-12-12. The accepted wording keeps the
raw header transient, account/principal/response owner unresolved and every
catalog, capture, update-discovery and scheduler authority closed. It also
requires explicit Inspect/Forget and a later private export-only backup before
the association becomes an operational dependency.

Current code mapping rules out extending the strict five-field local-slot `/1`
record or its one-store database. ADR-097's existing public action also cannot be
reinterpreted: it explicitly forbids durable receipt storage and a worker restart
cannot reconstruct its private success evidence.

### D70 — Keep one immutable association in a sibling database

Adopt ADR-106: bind one canonical request-scope association to the immutable
ChatGPT local slot ID in a separate rollback-isolated database. Retain only from
an exact same-worker final observed-and-closed receipt through a short-lived
two-step consent handle. Exact equality is idempotent; a different key conflicts
and cannot silently rebind. Rename follows the slot ID, while Inspect/Forget
remain digest-free and affect no archive.

Evidence: E91, E111, E113, E115, E117, E118

### E119 — The local association implementation preserves the authority boundary

ADR-106 now has a separate canonical sibling registry, exact popup/worker route,
same-worker-only private receipt witness, single-use expiring consent handle and
explicit Inspect/Prepare/Retain/Forget controls. Existing ChatGPT slot bytes and
ADR-097 observation behavior remain unchanged. The final UI does not infer a
post-mutation state: every later action requires a fresh explicit Inspect.

The focused final matrix passes 95 files with one skipped and 2,382 tests with
two skipped. TypeScript, production build/package, format, Idea Threads and
zero-error lint gates pass; two independent reviews report ready. Private binding
literals occur only in the worker bundle and no manifest permission changed.
Installed storage behavior and a fresh same-worker observation remain separate
acceptance evidence.

The all-files run passed 459 files / 14,321 tests, with one unrelated lifecycle
harness later passing 65/65 in isolation after its aggregate-load receipt was
empty. Exact-head CI remains the coverage authority.

### E120 — Installed Retain, Rename and Forget preserve their exact boundaries

The exact PR #190 reviewed head was merged, and the installed Comet tree matched
reviewed `dist` across 79 files and 6,563,490 bytes by path, length and SHA-256.
Before Retain, extension-origin storage had no physical binding-database-name
match after inventory and explicit absent Inspect.

One separately authorized fresh ADR-097 observation returned only its
digest-free public success receipt and cleaned the temporary tab without Show
more or retry. The normal selected-slot sequence then reached absent Inspect,
acknowledgement, Prepare, Retain and an independent present Inspect. A real
presentation-only Rename and restoration preserved the present association.
The only provider tab belonged to the separate observation; retention and
Rename launched none. This evidence records no private label, digest, scope key
or local identifier and proves no account identity, response ownership,
wire-byte provenance, list completeness or continuity.

After action-time confirmation, Forget reported only the association removed
and explicitly left the slot and archives unchanged. A separate Inspect then
reported the association absent. The explicit re-retain path stopped at Prepare
with `evidence-unavailable` because the current worker no longer held an
eligible closed observation. It wrote nothing, retried nothing and left the
association absent. A new observation therefore remains a separate authorized
action rather than an implicit recovery fallback.

### E121 — Same-worker consent is not an installed liveness boundary

Two further separately authorized fresh observations each reached the installed
public digest-free success receipt and cleaned their temporary tab. Both later
Prepare actions stopped `evidence-unavailable` because the worker-private
witness had disappeared while control returned through the popup. Neither
attempt wrote or retried, and the association remains absent.

This does not weaken the observer or binding-storage evidence. It shows that
the consent handoff depended on a Manifest V3 worker lifetime that ordinary UI
navigation cannot reliably preserve.

### X9 — Do not accept faster popup clicking as the retention protocol

Repeating a provider observation and racing from its public receipt to Prepare
can sometimes remain inside one worker, but it does not create a reproducible
user contract and consumes new provider actions without improving evidence.

Revisit when: never as an acceptance path; a diagnostic may still exercise the
legacy same-worker route without becoming the recommended product flow.

### D71 — Give one private Backup Center document opaque transient custody

Adopt ADR-107. Open an exact private extension page from the active ChatGPT
source, require existing-slot Inspect and acknowledgement before one explicit
observation, and deliver only an opaque document-bound one-shot capsule. Keep
the capsule in page-module memory and bind it through a session-only commitment
to the exact final receipt, a nonce-salted exact-source proof, slot revision,
page tab/document and expiry. A separate trusted Retain consumes the commitment,
rereads the source and only then enters the unchanged binding transaction.
Worker replacement is allowed; source disappearance or an observable
window/URL/loading-state change, page reload/replacement, copying, generation
change, expiry and replay are not. A completed same-URL source reload may be
indistinguishable after loading ends, and the tab snapshot is not atomic with
the later IndexedDB commit.

Evidence: E118, E119, E120, E121

### E122 — Backup Center custody is implemented without widening authority

The candidate adds a CSP-closed private page, active-ChatGPT launcher, exact
sender/document route, opaque capsule/commitment custody and lifecycle
invalidation. The page never receives the digest; public observer/popup routes
stay digest-free; the obsolete popup association controller is removed; manifest
permissions and web-accessible resources are unchanged. Existing slot and
binding bytes, transaction truth, Rename exclusion and Forget isolation remain
in force.

Focused parent verification passed 8 files / 259 tests, independent final
review ran 9 files / 263 tests and reported ready, and
TypeScript/build/runtime closure, format and zero-error lint gates pass. An
earlier pre-review-fix all-files run is not current-head evidence; exact-head CI
remains the whole-repository gate. Installed page/worker acceptance remains
open.

### E123 — The installed center opened but did not list an existing slot

The PR #191 build matched the installed folder by path, size and SHA-256
across 84 files. After reload, Comet opened the new page from ChatGPT and
displayed the inventory failure. The ordinary popup listed one existing
slot. No observation or mutation followed. The live message did not identify
the failing check, so this is not evidence that ChatGPT changed or data was
lost.

The old route rejected an initial script-context URL with the launch fragment
even when the tab had already removed it. A regression now runs page startup
through the real worker route and a synthetic local registry, including a
canonical reload with no inventory request.

### D72 — Verify the launch address and the cleaned tab separately

Accept only the canonical sender or the exact launch address for the frozen
source. In the latter case require independent confirmation of the cleaned
page, keeping document, opener and slot checks intact. Separate launch,
source, reply and storage errors without showing private identifiers. Test
read-only startup before asking for another provider observation.

Evidence: E121, E122, E123

### E124 — The corrected installed page can inspect the existing slot

The same entry test failed at inventory on the #191 tree and passed on #192.
After a verified 84-file install and a Liska-only reload, the normal launcher
opened Backup Center in Comet with one existing slot and no preselection.
Explicit selection and Inspect reported an absent association. No observation
or mutation followed; restart-stable Retain remains unproved in the browser.

### E125 — Matching archive copies can still be partial or exceed replay limits

The two retained ChatGPT regression controls had equal File and Obsidian
core files: all seven for images and all three for the long conversation.
The offline analyzer from main verified both image cores as byte-identical
with a partial-capture reason: four fetched images and two unattempted records.
On the long control the JSON scanner reached value 1,000,001 while reading
the first canonical file, before canonical replay. No budget changed. File-only
HTML and Text matched their separate receipts on both controls.

### D73 — Keep physical parity, content completeness and resume eligibility separate

Do not treat matching copies or verified replay alone as a reason to skip a
baseline item. Preserve a partial result and its omission states. A limit stop
does not prove a corrupt capture and must not silently trigger another provider
read. Resume needs the exact owner, purpose and destination evidence for the
intended operation.

Evidence: E18, E27, E70, E125

### E126 — Rebuilding from raw separates producer evidence from analyzer limits

Using the normalizer from `674cd7d` on the two E125 controls, the strict
manifest and raw scan fit the existing limits. The producer verified its
inputs, including fetched assets, and rebuilt each canonical archive in
memory. Its serialized bytes matched both destinations without parsing the
stored canonical files. Traversal agreed with the branch catalog on all 18
long-control leaf paths, covering all 6,416 nodes. Current-branch HTML and
Text also matched the four previously saved File views byte for byte.

This is positive offline producer evidence, not an analyzer pass for the long
pair. It does not prove a fresh provider response, asset completeness, current
account ownership or any new destination write. No limit or journal changed.

### E127 — Preparation worked, but the same page could not prepare again

The installed center received a confirmation and the temporary tab closed.
Control returned after the one-minute deadline. The page reported expiry;
Inspect confirmed no association. A separately authorized attempt on that
page returned no confirmation and Inspect again found no association. There
was no Retain, Forget or chat export. An inactive worker seen after expiry
does not prove a successful write after worker replacement.

The earlier implementation allowed an absent Inspect to arm Observe even
when the browser no longer supplied the matching opener. Tests reproduce
that mismatch. The generic live failure did not identify its cause.

### D74 — Separate eligibility to observe from permission to finish saving

When the opener is missing or different, keep local readback available.
If the slot is absent, offer a fresh launch from ChatGPT instead of a
nonfunctional Observe action. Recheck on Observe itself. Keep document-bound
Retain independent of opener loss; do not renew or transfer expired custody.

Evidence: E124, E127

### E128 — An installed confirmation survived idle worker replacement

The #194 Comet installation showed both sides of D74. On an absent slot,
switching away and back changed Inspect from ready to acknowledge to a
reopen instruction. A fresh center from the original ChatGPT tab restored
the choice. No observation ran on the detached page.

One approved observation on the fresh page closed its temporary tab. The
worker became visibly inactive before the separate Retain click. Retain
succeeded, and explicit Inspect reported present both immediately and from
a new center after an extension reload. The operator left the record intact.
This tests local persistence, not the identity of an account or conversation.

### E129 — Two successful note writes left both archive inventories unchanged

On the installed #194 build, File and Obsidian were enabled, append and
forced replay were off, and the connection check passed. Export current
reported a local save. Both destination notes were identical, but marked
`dom-fallback` / `partial` with no manifest commitment. Neither destination
gained a capture folder. A separate branch preparation offered no choice.

The browser reported `conversation-request-timeout` on the passive path.
That code alone does not explain the final failure: this is precisely the
one condition for which normal mode also attempts replay. Offline rebuilding
from the earlier raw copies still succeeds. The test does not identify a
specific provider change, or prove that every chat is affected.

### D75 — Preserve the graph failure separately from the write outcome

Carry only an allowlisted terminal issue on the existing session operation.
Never infer success from a missing code, replace the worker's no-choice
decision, or turn a cancelled choice into an acquisition failure. Notify the
user immediately when the note came from a partial rendered view. Preserve
that note, but do not count it as a new verified snapshot or a reason to skip
the conversation in a future baseline.

Evidence: E125, E129

### E130 — The secondary path rejected the request target before dispatch

The initial diagnostic candidate reported the same fixed
`opaque-replay-source-request-target-mismatch` in the branch notification
and popup. Neither inventory changed. This identifies the secondary stop,
not the precise component of the address. It is not evidence that the full
graph endpoint refused the request. Keep the existing acceptance rules
until the actual variation is known.

### T61 — Accept installed local ChatGPT scope association

Implement ADR-107 without changing slot bytes, binding bytes or ADR-097 public
observation behavior. Require exact current-head repository gates, an installed
absent/no-create check, one explicit Backup Center observation and prepared
capsule, deliberate worker inactivity before Retain, present readback, extension
reload persistence, Rename stability, exact Forget isolation and zero provider
request from Retain itself.

Trigger: reviewed ADR-107 implementation is merged and the user explicitly
authorizes one fresh installed observation from the private Backup Center.

Status: E120 covers installed binding/Rename/Forget isolation. E124 closes
the startup failure in E123. E128 completes the installed Retain and reload
check left open in E127. Route tests, not live traffic inspection, establish
Retain does not start a provider operation. Keep the existing association.
Ordinary export regression and portable recovery remain separate checks.

### E131 — The selected ChatGPT pair can be preserved without a provider read

Synthetic existing-only reads and a deterministic envelope preserve the
original slot and binding bytes. The reader validates both bounded inventories,
including unrelated rows, before returning only the selected pair. Tests
cover stale selection, missing or altered records, delayed reads, corrupt
envelopes and busy mutation exclusion. No browser entry point, download or
live storage inspection was used.

### D76 — Preserve both originals under one explicit selection

Use the immutable slot ID to match the two records and the slot revision to
detect a rename. Reread the pair around encoding; reject a missing or changed
record. Do not equate matching reads with atomicity, integrity with identity,
or a recovery file with an operational grant.

Evidence: E115, E128, E131

### E132 — Private delivery does not require the conversation page

The extension worker and a private page now exchange a selected pair without
opening ChatGPT. The synthetic runtime test uses the real worker listener.
Listing slots reads no binding. An invalid caller, extra transport field or
stale revision yields no private payload. The page verifies canonical bytes
for the selected ID and revision. The download observer uses one browser ID
and never retries an unknown outcome.

### T62 — Export the retained ChatGPT association before depending on it

After T61, design one separately acknowledged private export-only artifact for
the exact local slot plus association. Preserve canonical bytes and integrity
checks without import, restore, catalog, update or execution authority.

Status: E131 and E132 cover synthetic preparation and delivery. A separately
acknowledged installed Save As and independent byte verification remain open.
Do not export the retained pair automatically.

Trigger: T61 is accepted and the association is about to become an input to
catalog admission or update discovery.

### E133 — A budget rollover is not journal rollover

The general provider checkpoint can describe 17 selected items but retains
only 16 operations in its lifetime. A new budget window changes the stop from
budget exhaustion to capacity exhaustion, not a fresh reservation. Even a
consistent producer observation remains awaiting resolution.

The separate Claude manual store has a 64-attempt ceiling. In a synthetic
catalog with nine holds and 17 unresolved targets, 16 independent manual
confirmations survived a module restart. Reinspecting and explicitly trying
those targets again produced no further detail handoff or destination write.
The seventeenth target did not start until explicitly requested. A separate
lost-readback case preserved one verified artifact and fenced the next target.
These are simulated provider and writer effects, not a live batch receipt.

### E134 — Old verification counts can outlive the selected destination

On the previous implementation, five synthetic checks exposed an old
confirmation after an address, folder, availability or settings-read change,
or a resumable-looking reservation for a different destination. The existing
transaction rejected a mismatched claim but the earlier display could not
be used to decide whether to skip the target.

### D77 — Match the destination before interpreting earlier work

Preserve the original attempt, charge and readback counts. When the normalized
Obsidian plan no longer matches, do not call the old write confirmation
current or offer a reserved attempt for resume. Restoring settings and
inspecting again does not issue a request. Matching settings do not prove
the files still exist.

Evidence: E133, E134

### T63 — Reconcile confirmed manual targets before choosing a batch

Bind a read-only progress view to one exact slot, catalog, paused seed,
observation and destination plan. Keep holds, confirmed attempts and
unresolved effects distinct. Do not copy records into another journal,
reset capacity, or schedule a new provider read.

Trigger: destination-aware manual readback passes repository gates. A
multi-target execution policy and any change to protective limits remain
separate decisions.

Status: #197 satisfied the prerequisite. E135 exercises the local view
with synthetic records. Installed observation remains a separate check.

### E135 — A selected-slot summary can distinguish prior copies from new work

The test with twelve historical holds returned no attempted work and
created no database. A second test mixed nine holds, three unresolved
targets and two decisions, one for a held conversation and one outside the
original list. A confirmed attempt, a verified empty response and a partial
write left two unattempted targets. None of the nine holds changed.

Missing evidence, a conflicting candidate, an unrelated outstanding
reservation and a change of destination were tested separately. The
projection never sends conversation identities or a destination to the popup.

### D78 — Show observations, never a reusable Start decision

Reconstruct decisions and source bindings using the same rules as manual
capture. Count only the selected owner's attempts. A global capacity or
occupancy stop can affect this slot without moving another slot's charges
into its totals. Clear earlier Start confirmation, and never turn viewing
the summary into a request to Claude or an automatic continuation.

Evidence: E133, E134, E135

### E136 — One new detail query can reproduce the pre-dispatch stop

Two detail requests in an ordinary chat used the same turns-first query
with a trailing `include_model_switcher_metadata=false`. Three historical
packages rejected that spelling in an offline fixture, including the build
that had successfully exported the long control earlier. The observation
was not a recording of the failed temporary tab. The same fixture now passes
for the graph, probe and both active attachment paths.

### D79 — Recognize the observed spelling, not arbitrary detail parameters

Keep both old forms and add only the exact observed third form. Apply the
same rule to the source request and the response URL. Do not copy the query
into downstream requests, change list discovery, skip the first candidate
or increase the retry budget.

Evidence: E130, E136

### E137 — A matching reading count can conceal a recovered graph

The installed candidate offered the current branch with 34 canonical
messages. One selection produced a new snapshot at each destination. Both
seven-file sets verified and matched byte for byte; rebuilding from raw
reproduced the canonical bytes. The two reading notes still counted 19
messages, as in E129, but now linked the archive and four verified images.
All four hashes and both unattempted references matched the historical
control. One leaf does not establish multi-branch behavior.

## Observations

- [hypothesis] H1: daily backup initially appeared equivalent to reopening every chat or keeping a fixed selection
- [evidence] E1: manual archive, reconciliation, presentation and analysis now have distinct authority boundaries
- [evidence] E2: reliable change discovery is provider-specific and cannot be inferred from title, order or elapsed time
- [evidence] E3: the desired ecosystem separates periodic official evidence, update-driven captures, reading views and later living memory #local-only
- [hypothesis] H2: local canonical cataloging can be designed before account-wide provider polling
- [evidence] E4: rapid bulk conversation reopening is an observed constraint, though no exact rate limit is claimed #local-only
- [evidence] E5: the pre-catalog audit found immutable provider-neutral manifests but no durable baseline cursor, list adapter or scheduler #code
- [evidence] E6: installed manifest-only catalog rebuilt 121 real entries deterministically while all 495 selected source files remained byte-identical #live
- [evidence] E7: installed inert journal recovered the same 24 paused items after an extension reload and round-tripped its physical export byte for byte #live
- [evidence] E8: the pre-experiment audit proved detail capture but no account-list contract; E10 later admitted only Claude's terminal structural subset #code
- [evidence] E9: the current default is each provider's visibly active main personal account; dormant backups stay out of scope #local-only
- [evidence] E10: one Claude reload emitted three active-list requests and proved only a 12-record terminal envelope with opaque markers #live
- [evidence] E11: exact post-PR118 main makes confirmed attempts recorded/ineligible, so verifying an existing snapshot is not new capture work #code
- [evidence] E12: three ChatGPT Fetch names/statuses exhausted the cap; method, full path and schema were uninspected, and recording stop proves no completeness #live
- [evidence] E13: exact AI Exporter 4.6.1 source is a pass-through observer, so DevTools attribution identifies neither list construction nor the initiating caller #code
- [evidence] E14: after disabling AI Exporter/reloading, one isolated sidebar opening emitted two native GET 200 gizmo-container requests at budget 2/3; 20/string and 1/null envelopes prove neither account boundaries nor 21 unique records #live
- [evidence] E15: one expanded gizmo wrapper exposed only keys/types; gizmo and organization strings establish neither conversation identity nor scope binding, while nested empty conversations under an explicit zero setting prove no absence #live
- [evidence] E16: native ordinary ChatGPT pages exposed an exact bounded nonterminal envelope and one record's field/types; reported totals are uninterpreted and scope/termination remain unknown #live
- [evidence] E17: two ordinary requests preceded a six-route UI burst, totaling eight against a self-imposed soft cap of six and showing gestures cannot enforce request budgets #live
- [evidence] E18: journal v1 and current ChatGPT destination receipts lack purpose-complete new-capture settlement evidence, and File path confirmation is not Obsidian byte readback #code
- [evidence] E19: pure versioned new-capture operation/evidence relations now classify detached supplied facts without persistence, settlement or execution authority #code
- [evidence] E20: current File and Obsidian sinks already proved distinct per-artifact facts that legacy receipts and generic accounting discarded #code
- [evidence] E21: additive exact ChatGPT producer receipts and an unwired adapter preserve real sink facts but require pre-write intent for purpose consistency #code
- [evidence] E22: ordinary ChatGPT capture allocated identity after the provider response, leaving pre-dispatch reservation unproved #code
- [evidence] E23: exact canonical catalog admission now prepares frozen identity before one real injected capture; real asset inventory remains honestly insufficient #code
- [evidence] E24: v1's exact one-store database and missing purpose semantics prohibit an in-place persistence upgrade #code
- [evidence] E25: separate v2 IndexedDB commits single-operation reservation and retained assessment without settlement; native Chromium close/reopen/recovery passed #live
- [evidence] E26: reusable currentness and hidden producer defaults left request duplication and unintended recapture/fetch/runtime effects possible #code
- [evidence] E27: store-owned one-use consumption now gates one inline request; no-acquisition producer and structured outcomes retain facts without settlement/retry #code
- [evidence] E28: ambient stage helpers and companion-wide sink cleanup left staged ownership implicit and unsafe for retained coordinator outcomes #code
- [evidence] E29: execution-bound staged leases, selected transfer and explicit cleanup now drive the real offline capture/archive path without acquisition #code
- [evidence] E30: first-head review found and closed a late cancellation race between the evidence pre-CAS read and its effect-start fence #code
- [evidence] E31: broad manual attachment omissions could recapture raw, use global fetch or invoke runtime binary staging and therefore were not isolated execution authority #code
- [evidence] E32: one complete ordinary direct PNG bundle now proves the offline resolver-to-receipt chain while production remains unwired #code
- [evidence] E33: catalog plus independent v2 records still lacked a bounded multi-item plan and conservative remaining-work projection #code
- [evidence] E34: exact explicit-catalog plan/checkpoint/decision core now explains offline progress while every result denies execution authority #code
- [evidence] E35: separate plan and v2 database writes could not atomically bind one item charge to one reservation without a crash gap #code
- [evidence] E36: one rollback-isolated two-store owner now commits exact checkpoint and reserved operation bytes atomically without dispatch authority #code
- [evidence] E37: concrete native-store and error coupling prevented the durable owner from reusing the accepted coordinator safely #code
- [evidence] E38: one branded five-method port now drives owner-backed claim/effects/evidence while atomically preserving latest checkpoint observations #code
- [evidence] E39: dormant messaging, scope, manifest and binary defaults made an unchanged production import closure too broad for isolated native acceptance #code
- [evidence] E40: an exact zero-permission MV3 harness now compiles the real owner/coordinator path and passes offline browser simulation; installed native timing remains open #synthetic
- [evidence] E41: one visible installed Comet run passed all 14 fixed rows with exact cleanup and zero network/ambient calls; provider and real destinations remain untested #live
- [evidence] E42: the accepted plan is provider-neutral but its operation/checkpoint/progress layer is source-pinned to ChatGPT-only journal/2 #code
- [evidence] E43: closed journal/3 and Claude factual replay now exist as a 64 KiB unwired pure contract while old blobs remain unchanged #code
- [evidence] E44: importing the accepted baseline-plan barrel would silently reintroduce journal/2 checkpoint/progress semantics #code
- [evidence] E45: checkpoint/2 now reconciles closed journal/3 records under unchanged plan bytes with no persistence authority #code
- [evidence] E46: owner/2 atomically commits exact catalog, unchanged plan, checkpoint/2 and one journal/3 reservation while exposing no execution authority #code
- [evidence] E47: one isolated installed-Comet owner/2 run passed all 13 storage rows with exact cleanup, bounded timing and zero network calls #live
- [evidence] E48: owner/2 now claims one journal/3 reservation, fences a single-use token and atomically retains provider-selected factual evidence without settlement or retry #code
- [evidence] E49: one isolated native run exposed a harness observer-order race; the corrected real-terminal gate then passed all 13 lifecycle rows with exact rollback, cleanup and zero network calls #live
- [evidence] E50: full-account planning proved that unseen Claude chats cannot enter a snapshot-derived plan honestly, so a separate scope-bound active-only incomplete catalog now exists #code
- [evidence] E51: an offline trusted-click Claude list probe now enforces cap-four serial evidence reads, content-free output and exact navigation/timeout ownership without baseline authority #code
- [evidence] E52: the first installed v1 probe stopped before network on Claude reply verification, motivating a versioned names-only v2 correction rather than forced account verification #live
- [evidence] E53: the installed v2 probe passed verification admission but stopped at zero requests when resource timing exposed no route organization #live
- [evidence] E54: the installed v3 probe resolved multiple consistent route hints and completed two bounded list reads with twelve aggregate records while scope stayed unresolved #live
- [evidence] E55: v3 popup omitted per-page/header-name evidence, while zero archive mismatches could not distinguish valid, missing or non-boolean flags #live
- [evidence] E56: one reviewed v4 click returned stopped/scope-unresolved with 2 requests/pages, 12 active records, 12/12 boolean flags, 0 mismatches, 0 archived records, duplicates or overlap, and two names-only candidate headers; pagination, scope and completeness remain unproved #live
- [evidence] E57: the two exact v4-observed names plus the pinned route/run boundary permit a same-run pair observation, but not identity, personal scope or a stable catalog key #code
- [evidence] E58: one installed v5 click observed the exact header pair consistently and returned stopped/scope-observed; safe aggregates are retained without values or fingerprint, while pagination, completeness, personal scope and catalog admission remain unproved #live
- [evidence] E59: one synthetic caller projection admits sorted active targets and separate archived-empty evidence using a stable exact-pair pseudonym; live provenance, independent receipts, completeness and execution are not admitted #synthetic
- [evidence] E60: one detached paused seed fits even at maximum JSON escaping and survives synthetic IndexedDB verification; native acceptance is still pending #synthetic
- [evidence] E61: one isolated zero-permission Chromium run passed cancel/close/race/reopen/cleanup and exact cleanup; provider collection and execution remain absent #live
- [evidence] E62: synthetic /6 preserves the click-bound source, requires the selected chat in the active list and distinguishes commit truth from verification; the installed/live gate is still open #synthetic
- [evidence] E63: one reviewed installed Claude click committed a paused owner with 2 requests, 2 pages, 12 targets/markers, terminal active and empty archive, matching header pair, and no detail/downloads #live
- [evidence] E64: a rollback-isolated local account owner partitions provider, display slot and observed scope; its /1 accepts Claude only and has no consumer #code
- [evidence] E65: explicit legacy source discovery/validation and public-owner copy/read-back now pass offline; the non-atomic copy stays unwired and has no native/live or second-account proof
- [evidence] E66: local PR-3 adds an explicit slot popup and single-scope Claude collector; offline checks pass, but install/current-account canary and GitHub gates remain pending #code
- [evidence] E67: PR #155 is merged with clean current-head gates; installed current-account slot adoption and same-scope observation pass with safe aggregates and no detail/download/write, while identity, isolation, completeness and exhaustive visual QA remain unproved #live
- [evidence] E68: one bounded 12-target manual baseline preserved 12 raw/manifest pairs and 9 nonempty canonical/Markdown pairs, with 3 honest empty targets, 42 files total and per-capture File/Obsidian hash-length parity; account completeness, attachments, iframe bytes and resumable automation remain unproved #live
- [evidence] E69: one installed ChatGPT matrix passed ordinary, long, selected, all-branches, preview, stop and append-no-op paths; the same image chat proved 0/6 assets with replay off versus four exact JPEG/PNG assets with replay on, while the replay-independent candidate still awaits its installed canary #live
- [evidence] E70: after replacing the actual unpacked source with a hash-matched build, the replay-off candidate fetched the same four verified JPEG/PNG assets with 7/7 common-file parity and clean 4/4 resolver evidence; exact-head GitHub gates passed and the reviewed head merged with verified ancestry #live
- [rejected] X1: a full daily reopen or fixed list is not a trustworthy default change detector
- [rejected] X2: collapsing archive evidence and living memory would give inference silent rewrite authority
- [rejected] X3: detail timestamps and synthetic list schemas are not trustworthy discovery watermarks
- [rejected] X4: widening an accepted v1 owner or treating scope hash alone as human account identity
- [rejected] X5: open-on-missing can create a database and destructive move/delete loses the source across non-atomic domains, so adoption remains explicit copy-only
- [rejected] X6: do not default to a slot or silently add a second scope; observe matching owners, stop on mismatch, and reserve multi-scope writes for explicit add-workspace #privacy
- [rejected] X7: do not require or silently enable experimental graph replay to honor the explicit image-export setting
- [decision] D1: preserve four separate layers and pause automation until explicit discovery design
- [decision] D2: sequence future backup as local catalog, slow resumable baseline and provider-specific update polling
- [decision] D3: start with a rebuildable manifest-only catalog that grants no provider, persistence or mutation authority
- [decision] D4: place a paused, restart-safe journal between catalog evidence and any future provider execution
- [decision] D5: require bounded provider-list evidence before writing provider discovery code
- [decision] D6: namespace future captures by a verified provider scope while leaving unbound legacy evidence unassigned
- [decision] D7: admit the exact Claude terminal list shape and compare opaque tokens without sync authority
- [decision] D8: keep local verification outside journal v1; future reattachment is pure and exact, while a baseline needs purpose/capture semantics and explicit authority
- [decision] D9: retain ChatGPT name evidence as docs only; lexical familiarity without grammar/schema or a consumer admits no classifier, parser or runtime
- [decision] D10: retain exact native sidebar container evidence as docs only; no unused parser/classifier/runtime, and conversation discovery plus baseline/scheduler authority remain gated
- [decision] D11: admit a pure unbound projector for exact inspected nonterminal ordinary pages only; no comparator, scope binding, terminal traversal or sync authority
- [decision] D12: adopt a pure all-of new-capture purpose/evidence relation while leaving journal v1, persistence, producers and production authority unchanged
- [decision] D13: retain exact current producer observations and adapt only explicitly pre-admitted work; manual/legacy captures remain non-authorizing
- [decision] D14: separate exact catalog-bound admission from one unwired real capture; do not treat the handoff as durable dispatch authority
- [decision] D15: keep purpose persistence in a separate commit-gated v2 store; retain evidence and uncertainty without settlement, retry or v1 mutation
- [decision] D16: consume one session token at the request boundary, run only explicit inline/no-acquisition effects and preserve every known fact independently
- [decision] D17: make staged lease ownership and selected sink transfer explicit before any attachment acquisition capability is enabled
- [decision] D18: pair every cancelled evidence effect fence with an independent durable interruption attempt before returning
- [decision] D19: prove one complete attachment family offline through mandatory capabilities before considering live wiring
- [decision] D20: keep multi-item planning separate from v2 operation ownership until an atomic durable protocol is designed
- [decision] D21: persist one baseline owner and its reservations in a new rollback-isolated atomic database domain
- [decision] D22: reuse one coordinator through an exact branded store port while keeping BaselineOwner the sole token and transaction authority
- [decision] D23: accept native owner execution only through a separate exact zero-permission harness with pinned ambient denials and content-free receipts
- [decision] D24: evolve provider operations through additive journal/3 and a later isolated owner, never by widening v2 or sidecar dual authority
- [decision] D25: version checkpoint/progress separately, reuse only direct plan primitives and leave completeness/atomicity to the later owner
- [decision] D26: persist provider reservations in a fresh rollback-isolated owner/2 domain without execution or retry authority
- [decision] D27: accept owner/2 native storage only through a separate exact zero-permission harness with content-free receipts
- [decision] D28: keep owner/2 as sole journal/3 lifecycle/token/CAS authority through a new provider-closed five-method port
- [decision] D29: accept owner/2 lifecycle semantics only through their own exact zero-permission native harness and keep every real provider effect separately gated
- [decision] D30: keep first-capture Claude account inventory separate from captured-snapshot truth and give its future cursor/progress a fresh owner
- [decision] D31: establish current Claude scope, archive and continuation facts through one pinned request-counted probe before durable enumeration
- [decision] D32: record reply-verification as boolean evidence in probe v2 while keeping scope unresolved and 401/403 as the hard list-auth boundary
- [decision] D33: resolve probe routing only from exact reconciled resource, verification-link and named-storage hints, exposing source class but never the ID
- [decision] D34: keep probe v4 evidence-only and page-atomic with exact reconciliation, unresolved scope and no catalog or execution authority
- [decision] D35: make probe v5 an exact same-run response-header-pair observation with a nonpersistent run-scoped fingerprint and no identity or catalog authority
- [decision] D36: bind catalog scope and targets through one collector invocation, keep the stable pseudonym separate from `/5`, and leave execution to later owner gates
- [decision] D37: store one exact immutable paused seed in a rollback-isolated owner before the live collector; a terminal result or fresh inspection establishes truth, never an automatic retry
- [decision] D38: bind the popup gesture to the actual source and positive active target, then report paused commit truth separately from final context verification, without detail or execution authority
- [decision] D39: use local display slots and provider/slot/scope owner keys before delivery, preserving old owners and deferring adoption, wiring and ChatGPT scope work
- [decision] D40: require explicit noncreating legacy discovery, canonical copy into the selected owner and separate commit/read-back/cleanup truth
- [decision] D41: wire exact popup list/adopt/collect routes with click-bound target freezing, new-slot-only adoption, and atomic single-scope first-owner creation
- [decision] D42: retain bounded manual baseline evidence without granting completeness or scheduler authority; keep the owner-bound runner separate
- [decision] D43: bind the existing bounded manual attachment resolver set to explicit image export while replay remains only a graph-capture preference
- [tail] T1: build resumable provider-specific update discovery after archive reliability is accepted
- [tail] T2: scope living memory independently after the archival layers have boring recovery
- [tail] T3: the catalog and subsequent inert journal are accepted and installed-live verified; preserve both non-authorizing boundaries
- [tail] T4: run a multi-day budgeted baseline before enabling a daily scheduler
- [tail] T5: first Claude schema and later ChatGPT name-only passes are fulfilled within different inspection bounds; future scope/caps and response-body inspection need explicit authority
- [tail] T6: add a scope-aware canonical directory layout only after stable binding and migration rules are reviewed
- [tail] T7: prove Claude pagination, archived visibility, marker semantics and request-level budgeting in later bounded experiments
- [tail] T8: choose separately authorized Claude evidence or a later explicitly authorized account-wide baseline after semantic/provider review; backup remains unfinished
- [tail] T9: a separately authorized schema pass was fulfilled only for native sidebar/gizmo containers on 2026-11-06; conversation-list evidence and further requests remain gated
- [tail] T10: limited separately authorized native conversation-list pass observed ordinary nonterminal pages, identity and marker field; authenticated scope and marker behavior remain open
- [tail] T11: establish authenticated scope, terminal/restart, duplicate/reorder/filter and controlled marker behavior before any skip decision or baseline/scheduler authority
- [tail] T12: separately adapt exact producers and purpose-aware persistence after evidence and user authority, without mutating journal v1
- [tail] T13: pass catalog-bound operation/attempt/reserved-capture intent into capture before requests, then design purpose-aware persistence separately
- [tail] T14: atomically persist purpose-aware reservation and define restart/retry/settlement semantics without changing journal v1
- [tail] T15: connect committed session currentness to the actual provider request under one separately reviewed execution owner
- [tail] T16: add explicit staged/acquisition ownership and decide whether unpersisted late facts need crash-durable spooling
- [tail] T17: enable one named resolver/acquisition/binary family with complete explicit capabilities and no fallback effects
- [tail] T18: bind and live-accept the exact ordinary direct PNG capabilities separately without widening provider authority
- [tail] T19: design durable baseline-plan storage and atomic charge+operation reservation before any runner
- [tail] T20: connect one baseline-owned reservation to coordinator execution and retained evidence without implicit settlement or retry
- [tail] T21: fulfilled by one visible installed native PASS without provider or destination authority
- [tail] T22: provider-bound single-operation work is now the acceptance phase inside the explicitly authorized full Claude baseline T28
- [tail] T23: build a rollback-isolated provider owner/checkpoint domain that atomically owns journal/3 before Claude live wiring
- [tail] T24: persist the unchanged plan, checkpoint/2 and journal/3 reservations atomically in one new non-executing owner
- [tail] T25: accept provider owner/2 in a native storage-only harness before designing lifecycle or provider effects
- [tail] T26: design one owner/2 lifecycle/evidence port without automatic continuation, settlement or retry
- [tail] T27: fulfilled by the corrected 13-row visible native PASS; preserve its non-provider boundary
- [tail] T28: build and run a future owner-bound resumable full-current-personal Claude baseline without enabling the daily scheduler; E68 does not satisfy this
- [tail] T29: fulfilled by one confirmed v3 invocation; retain two-request/two-page/twelve-record aggregate evidence without scope, completeness, catalog or retry authority
- [tail] T30: fulfilled by E56/S59 with one reviewed v4 click and no retry; any scope claim needs a separate exact contract and manual personal-scope boundary
- [tail] T31: fulfilled by E58/S61 for one no-retry live header-pair observation; the semantic/personal-scope/catalog bridge remains separate and no automatic baseline follows
- [tail] T32: fulfilled by E61/S64; preserve the native-accepted paused owner as the sole durable catalog destination before another live list read
- [tail] T33: fulfilled by E63/S66; retain paused-owner truth while detail/File work remains gated
- [tail] T34: fulfilled locally by E65/D40 with explicit offline copy-only adoption; production wiring and GitHub gates remain separate
- [tail] T35: fulfilled by the installed current-account canary E67; preserve its no-write and non-completeness limits, with spare-account/KYC still deferred
- [tail] T36: establish ChatGPT scope separately and pass a fresh installed regression matrix after Claude before detail/File baseline work
- [tail] T37: fulfilled by E70 and merge `fb60d33`; retain the installed receipt and reviewed-head ancestry
- [evidence] E71: the installed names-only scope-schema gate timed out without a candidate schema, retained unresolved scope and cleaned its temporary tab #local-only
- [decision] D44: preserve the timeout as non-evidence; do not retry, broaden, inspect values or admit scope from it
- [tail] T38: separately observe the current page-owned list request grammar before revising the exact header-name probe
- [evidence] E72: PR #160 merged the reviewed names-only gate cleanly while scope and current request grammar stayed unresolved
- [evidence] E73: the installed fetch observer reached birth, pinned MAIN and ready, then closed cleanly without one qualifying conversation-family fetch #local-only
- [decision] D45: keep the negative fetch window transport-specific and require a new hypothesis before any XHR or broader observation
- [tail] T39: distinguish another page transport/path from worker/server-rendered or hydrated data before adding a new observer
- [evidence] E74: PR #161 merged the reviewed fetch-only gate cleanly while transport, grammar and scope stayed unresolved
- [evidence] E75: exact AI Exporter 4.6.3 and public ChatGPT source audits traced the standard list helper to bare global fetch without admitting an authenticated request
- [decision] D46: reject generic transport capture and require one real page-owned trigger before another list observation
- [tail] T40: map one bounded pagination/archive/filter transition to the current list helper before changing runtime code
- [evidence] E76: PR #162 merged the reviewed global-fetch source boundary cleanly while authenticated grammar and scope stayed unresolved
- [evidence] E77: public source maps conditional ordinary Show more pagination to the existing list helper but gives no universal request cap
- [evidence] E78: activating the passive temporary tab closes its popup channel and violates its inactive-tab invariant, so no manual-trigger receipt survived #local-only
- [decision] D47: keep passive behavior unchanged and add one session-owned interactive action with activation only after verified readiness
- [tail] T41: fulfilled by the reviewed replacement head and one installed interactive canary
- [evidence] E79: strict interactive session ownership is implemented; review repaired create-reject liveness, minimized the pre-activation document race and made same-root replacement cleanup fail closed #code
- [evidence] E80: PR #163's first head passed both reviews but CI exposed a 94.95% statement gate; direct safety tests now cover the previously indirect lifecycle branches #code
- [evidence] E81: PR #163's replacement head passed all current-head gates and merged with reviewed-head ancestry #code
- [evidence] E82: the installed interactive canary retained one bounded current candidate grammar with confirmed owned cleanup but no click-causality or scope claim #local-only
- [evidence] E83: the separate response-header names run timed out, admitted no scope and cleaned its tab; header absence is not established #local-only
- [decision] D48: accept request grammar while keeping response names, raw values and owner scope as separate evidence boundaries
- [tail] T42: establish one bounded response-name receipt and only then design local owner fingerprinting
- [evidence] E84: ADR-093 implements a separate names-only response action with strict session ownership and cleanup; exact-head review and one installed observation remain #code
- [evidence] E85: the one installed ADR-093 run stopped hook-unavailable with confirmed cleanup, no retained names and unresolved scope #local-only
- [decision] D49: do not retry or broaden the live observer; return to public source provenance for scope inputs and fetch ownership
- [tail] T43: fulfilled by the public source audit of selected-scope provenance and fetch ownership
- [evidence] E86: page analytics and Datadog can wrap captured fetch while the list caller/transport expose only client coherence, not response ownership #code
- [decision] D50: version and fix false top-level fetch liveness while keeping scope unresolved
- [tail] T44: review the implemented wrapper-tolerant v2 before one separately versioned installed receipt
- [evidence] E87: PR #167 cleanly merged the public fetch/scope provenance while owner scope stayed unresolved #code
- [evidence] E88: v2 removes only false top-level fetch liveness, versions its protocol and adds strict read-only V1 admission #code
- [evidence] E89: the one installed v2 run retained 14 response names with confirmed cleanup, proving wrapper-chain reachability but no scope #local-only
- [decision] D51: close response-name observation without values or retry and move to a request-side partition contract
- [tail] T45: decide whether a request-account pseudonym can partition local archives without claiming response ownership
- [evidence] E90: PR #169 cleanly merged the installed v2 response-name boundary with scope unresolved #code
- [decision] D52: use a deliberately linkable request-scope pseudonym for local partitioning without claiming account identity or response owner
- [evidence] E91: the offline strict carrier/value/hash contract passes 55/55 at 100% coverage and remains unwired #code
- [tail] T46: accept one evidence-only same-invocation request-scope receipt before any catalog integration
- [evidence] E92: PR #170 cleanly merged the offline request-scope carrier/value/hash contract while live provenance and catalog authority stayed absent #code
- [decision] D53: extract and verify one synchronous offline projection kernel, but do not build or run a live adapter until the weaker ordinary-data and trusted-at-document-birth boundary is explicitly accepted
- [evidence] E93: the unwired projection kernel passes 67/67 at 100% coverage, matches the merged implementation across 1,344 ordinary synthetic cases and is absent from the production build #code
- [tail] T47: explicitly choose between the weaker same-invocation client-side provenance of ADR-097 and strict manual owner slots before implementing T46
- [evidence] E94: PR #171 cleanly merged the offline ChatGPT scope prerequisite while live and catalog authority stayed absent #code
- [evidence] E95: the account target catalog, snapshot manifest catalog and ordinary Claude producer receipts remain three distinct boundaries #code
- [decision] D54: add a slot-bound read-only historical-hold preview before any new durable execution owner
- [evidence] E96: the production preview derives one private slot/scope/collection seed and exposes only aggregate 9-hold/3-unresolved-style evidence; installed acceptance remains open #code
- [tail] T48: accept the preview, then prove one intent-bound durable Claude operation with no silent redispatch
- [evidence] E97: one installed explicit preview returned 12 manual holds and zero unresolved/outside/invalid/duplicate identities without provider or export authority #live
- [decision] D55: accept the preview boundary and require a new slot-bound owner for one intent-bound durable Claude operation
- [evidence] E98: PR #173 cleanly merged the installed preview evidence package without runtime changes #code
- [decision] D56: persist the exact slot-bound seed and every hold before granting any decision or operation authority
- [evidence] E99: fresh paused-owner persistence passes local storage, route, UI, privacy and review gates; installed acceptance remains open #code
- [tail] T49: accept installed create/reopen/already-created persistence before update polling or repair authority
- [evidence] E100: an installed created -> extension reload -> already-created sequence retained 12 holds and zero operations without provider/export effects #live
- [decision] D57: use the paused owner as immutable Claude update baseline, never as a queue of pending captures
- [tail] T50: admit one scope-bound manual Claude marker observation with no detail capture or automatic continuation
- [evidence] E101: an existing-slot-only read path compares the durable seed with one bounded `/6` observation and passes local build, lifecycle, UI, architecture and review gates #code
- [decision] D58: keep every marker class non-authorizing until a separate durable candidate-to-capture decision is reviewed
- [tail] T51: accept one installed owner-bound `2/2` Claude update receipt with zero detail/export/download effects
- [evidence] E102: one installed owner-bound Claude check returned 12/12 same markers, exact 2/2 transport and zero detail/export/download effects #live
- [decision] D59: accept the all-same Claude receipt as a no-op and create no capture work
- [tail] T52: establish ChatGPT owner-bound discovery or one separate durable Claude candidate decision before any scheduler
- [evidence] E103: one sibling decision domain persists only an explicitly offered fresh candidate and passes focused, architecture, full-coverage and review gates #code
- [decision] D60: keep immutable candidate evidence separate from operation ownership and execution authority
- [tail] T53: accept the real installed 12/12 same no-op with no offer or candidate database creation
- [evidence] E104: PR #178 merged the exact reviewed candidate-decision head with current-head CI, Code Review and Security Review clean #code
- [evidence] E105: one installed 12/12 same check retained exact 2/2 transport, zero downstream effects, a disabled record action and no candidate database in the extension-origin database enumeration #live
- [decision] D61: accept the all-same candidate build as a strict storage no-op and never manufacture a positive live change
- [tail] T54: choose the ChatGPT owner-binding path or wait for one organic Claude candidate before designing an operation bridge; keep the scheduler blocked
- [evidence] E106: one sibling ChatGPT label registry passes storage, route, popup, architecture, build and independent review gates without provider authority #code
- [decision] D62: keep human slot intent separate from provider scope evidence and persist no current/default account
- [tail] T55: accept absent-list no-create plus installed create/reopen/rename/reopen before any scope binding
- [evidence] E107: installed native storage proved absent-list no-create and stable create/reopen/rename/reopen revisions while using no provider surface #live
- [decision] D63: accept manual ChatGPT slots as durable human intent, never account identity or execution authority
- [tail] T56: fulfilled by explicit acceptance of ADR-097's weaker request-scope witness for the bounded evidence-only implementation
- [evidence] E108: current-main raw-first companions survived while the large ordinary reading view refused at one fixed inert-code boundary #live
- [rejected] X8: whole-parser cap growth and marker-only splitting cannot preserve the existing work and cross-context safety model
- [evidence] E109: certified bounded batches pass synthetic/adversarial matrices and exact-canonical read-only replay; E110 closes the later installed gate #code
- [decision] D64: admit certified batching only for fresh inert ordinary append-off views and retain every unsupported surface fail closed
- [tail] T57: fulfilled by the exact installed current-branch File/Obsidian parity receipt
- [evidence] E110: the reviewed installed build preserved raw-first companions and produced byte-identical File/Obsidian Markdown with no fixed failure marker #live
- [decision] D65: accept only the exact installed fresh ordinary current-branch boundary and preserve every ADR-103 nonclaim
- [evidence] E111: the accepted request-scope action keeps digest and success out of active leases, exposes a digest-free public view and retains owner identity as unresolved #code
- [decision] D66: treat request-scope pseudonym equality only as client-side consistency evidence, never account or response-owner identity
- [tail] T58: fulfilled by one installed request-scope receipt with cleanup, no retry and no slot/catalog binding
- [evidence] E112: one explicit Claude target now crosses a separate durable attempt, exact structured producer and Obsidian readback path without widening old owners #code
- [decision] D67: keep manual execution account-bound, batch-one, no-retry and distinct from historical holds and ordinary export authority
- [tail] T59: installed twelve-hold Inspect no-op accepted; naturally eligible positive sender/content/producer/sink evidence remains open
- [evidence] E113: one installed ChatGPT request-scope action returned the bounded observed receipt, cleaned its temporary tab and was not retried #live
- [evidence] E114: installed Claude Inspect reported zero eligible/no work/zero charge/zero artifacts; positive sender/content and sink behavior remain unproved #live
- [evidence] E115: preserved Claude archives survived loss of prior browser control state; a new owner and 12-hold paused baseline were rebuilt and survived extension reload without operations #live
- [evidence] E116: reviewed local recovery-capsule implementation preserves exactly three pristine canonical records behind exact-page, existing-only and no-import boundaries #code
- [evidence] E117: installed export retained one verified three-record capsule and a byte-identical post-save preparation proved deterministic unchanged source bytes #live
- [decision] D68: preserve exact owner/paused-seed inputs outside browser storage before adding durable ChatGPT binding or scheduling
- [decision] D69: accept the portable export boundary while keeping import, restore and execution separately gated
- [tail] T60: completed private deterministic export-only pristine-owner capsule; import and execution remain separate
- [evidence] E118: the user explicitly accepts durable local retention of the linkable ChatGPT request-scope pseudonym under unresolved-identity and no-authority limits #local-only
- [decision] D70: store one immutable slot association in a separate database through same-worker two-step consent; different scope conflicts and cannot rebind
- [evidence] E119: reviewed local association implementation keeps slot bytes and observer semantics unchanged, requires fresh Inspect after mutations and exposes no digest or wider authority #code
- [evidence] E120: installed Retain/readback, Rename preservation and Forget/absent isolation passed; re-retain stopped evidence-unavailable after the private witness disappeared #live
- [evidence] E121: two further installed observations succeeded publicly but their later same-worker Prepare lost eligibility, proving the popup handoff is not a reliable liveness boundary #live
- [rejected] X9: do not make faster popup clicking or repeated provider observations the retention protocol
- [decision] D71: use an exact private Backup Center document with opaque transient custody and restart-stable single-use commitment
- [evidence] E122: the reviewed candidate preserves digest-free public routes and existing binding semantics while making Retain survive worker replacement #code
- [evidence] E123: installed center launch reached inventory failure while the popup listed one slot; the original-context URL mismatch is reproduced synthetically #live
- [decision] D72: match the exact launch context and cleaned page separately; verify read-only startup before observing again
- [evidence] E124: the installed center listed one slot and returned absent on explicit Inspect without observing or retaining #live
- [evidence] E125: the historical image pair verifies with omissions, while the physically matching long pair exceeds the replay scanner budget #local-only
- [decision] D73: local byte parity or replay alone cannot authorize either skipping or repeating a provider capture
- [evidence] E126: producer replay from preserved inputs matched both canonical pairs, the long branch catalog and four File views without changing analyzer limits #local-only
- [evidence] E127: installed preparation reached expiry without Retain; a later same-page attempt delivered no confirmation and the live cause is unknown #local-only
- [decision] D74: a lost opener blocks a new observation, not local readback or use of a still-valid document-bound confirmation
- [evidence] E128: installed opener-loss recovery and one Retain after worker inactivity passed immediate and post-reload Inspect #local-only
- [evidence] E129: fresh File and Obsidian notes were partial, no new archive appeared and the passive timeout alone does not identify the terminal cause #local-only
- [decision] D75: show bounded graph failure separately from note delivery and keep fallback notes out of verified snapshot counts
- [evidence] E130: the installed diagnostic reported a request target mismatch before dispatch, without identifying which address component changed #local-only
- [tail] T61: installed retention and reload verified; keep the association, with binding-only Forget already verified separately
- [evidence] E131: synthetic existing-only reads and deterministic verification preserve the exact selected records #synthetic
- [decision] D76: match by immutable slot, check revision and reread both originals before private delivery
- [evidence] E132: private delivery uses the selected records and an exact download ID without starting a provider operation #synthetic
- [tail] T62: export the exact slot plus association privately before catalog or update discovery depends on it
- [evidence] E133: a separate seventeenth manual Claude target works after restart; the provider journal still stops at capacity #synthetic
- [evidence] E134: five cases reproduced earlier receipts being presented without matching the current destination #synthetic
- [decision] D77: preserve the historical facts and require destination agreement before presenting a confirmation or reservation as applicable
- [tail] T63: reconcile a selected owner's manual target progress without retrying, migrating or expanding capacity
- [evidence] E135: selected-slot progress separates holds, candidates, charges and unattempted targets without provider or destination effects #synthetic
- [decision] D78: publish only matched historical counts and stop conditions, never a reusable execution decision
- [evidence] E136: the observed three-field detail source reproduced the pre-dispatch error in three old builds #synthetic
- [decision] D79: admit one further raw query spelling without relaxing other source or destination checks
- [evidence] E137: the installed image control restored identical seven-file pairs despite unchanged Markdown counts and two unattempted references #live

## Relations

- informed_by [[ith-002-layered-archive-truth]]
- informed_by [[ith-003-imperfect-sources-stay-separate]]
- informed_by [[ith-004-attachment-acquisition-authority]]
- informed_by [[ith-005-bounded-completeness-proof]]
- informed_by [[ith-006-preserve-before-deduplicate]]

## Source receipts

- S1 — [ChatGPT follow-up plan: user-facing derived outputs](../chatgpt-todo.md#7-user-facing-derived-outputs)
- S2 — [ADR-031: Separate Capture, Canonical Archive, and Presentation](../adr/031-loss-aware-archive-pipeline.md)
- S3 — [ADR-043: Exact-byte snapshot analysis with no mutation authority](../adr/043-snapshot-analysis-only.md)
- S4 — local receipt `LISKA-CHAT-SYNTHESIS-20261031-BACKUP`; visibility: local-only; safe aggregate only
- S5 — local receipt `LISKA-BACKUP-SEQUENCING-20261103`; visibility: local-only; safe aggregate only
- S6 — [ADR-050: Rebuildable manifest catalog before baseline automation](../adr/050-read-only-snapshot-catalog.md)
- S7 — local receipt `LISKA-SNAPSHOT-CATALOG-LIVE-20261104`; visibility: local-only; safe aggregate only
- S8 — [ADR-051: Durable inert resumability journal before provider execution](../adr/051-inert-resumability-journal.md)
- S9 — local receipt `LISKA-RESUMABILITY-JOURNAL-LIVE-20261104`; visibility: local-only; safe aggregate only
- S10 — [ADR-052: Observe provider-list evidence before update-discovery code](../adr/052-provider-discovery-evidence-gate.md)
- S11 — local receipt `LISKA-PROVIDER-DISCOVERY-GATE-20261104`; visibility: local-only; safe aggregate only
- S12 — local receipt `LISKA-SCOPE-DEFAULT-20261104`; visibility: local-only; safe aggregate only
- S13 — [ADR-053: Claude terminal active-list observation without sync authority](../adr/053-claude-terminal-list-observation.md)
- S14 — local receipt `LISKA-CLAUDE-LIST-EVIDENCE-20261105`; visibility: local-only; safe aggregate only
- S15 — [ADR-054: Keep local snapshot verification outside capture journal v1](../adr/054-local-verification-outside-capture-journal.md)
- S16 — [PR #118](https://github.com/la4ox/liska-threadkeeper/pull/118), merged main `4c3ba7e`, exact reviewed head `ee2e34a`
- S17 — [ADR-055: ChatGPT list-name evidence without an executable route contract](../adr/055-chatgpt-list-route-evidence.md), base main `070e6eb0b02f526f5d957964f6daaefebb8014f3`
- S18 — local receipt `LISKA-CHATGPT-LIST-NAMES-20261105`; visibility: local-only; safe aggregate only
- S19 — local receipt `LISKA-AI-EXPORTER-461-SOURCE-AUDIT-20261105`; visibility: local-only; safe code behavior and byte provenance only
- S20 — [ADR-056: Native ChatGPT sidebar container evidence without conversation discovery](../adr/056-chatgpt-native-sidebar-evidence.md), base main `4fc0942480fa7eb35b6fcd989ac42ec684cea663`
- S21 — local receipt `LISKA-CHATGPT-NATIVE-SIDEBAR-SCHEMA-20261106`; visibility: local-only; safe trigger, request grammar and envelope aggregates only
- S22 — local receipt `LISKA-CHATGPT-GIZMO-WRAPPER-SCHEMA-20261106`; visibility: local-only; one-wrapper field/type observation and identity limits only
- S23 — [ADR-057: Bounded unbound ChatGPT conversation-list page observation](../adr/057-chatgpt-unbound-conversation-page-observation.md), base main `e09278c35c5c033bd8a02e32c88487aae1272add`
- S24 — local receipt `LISKA-CHATGPT-CONVERSATION-PAGE-EVIDENCE-20261106`; visibility: local-only; safe request grammar, field/type names and aggregate counts only
- S25 — [ADR-058: Isolate new-capture purpose and evidence before journal persistence](../adr/058-new-capture-purpose-evidence-contract.md), base main `b3ce405c74cdf03c228235fbe90350d1c9918ee4`
- S26 — [PR #123](https://github.com/la4ox/liska-threadkeeper/pull/123), merged main `9a83e6d`, exact reviewed head `ec78f36`
- S27 — [ADR-059: Retain exact ChatGPT producer evidence before purpose persistence](../adr/059-chatgpt-producer-evidence-adapter.md), base main `9a83e6d5b84df7f41dfd1fb547665f84db679a49`
- S28 — [PR #124](https://github.com/la4ox/liska-threadkeeper/pull/124), merged main `b3f6c9d`, exact reviewed head `ef3616d`
- S29 — [ADR-060: Prepare catalog-bound ChatGPT capture before the provider request](../adr/060-catalog-bound-chatgpt-capture-handoff.md), base main `b3f6c9deba1781c0ba235f48177e6ef2a7aa5b2e`
- S30 — [PR #125](https://github.com/la4ox/liska-threadkeeper/pull/125), merged main `94af6fe`, exact reviewed head `23700e0`
- S31 — [ADR-061: Persist purpose-aware single-capture state in a separate v2 journal](../adr/061-purpose-aware-persistence-v2.md), base main `94af6fe90f495cc2fee2b426a028c1da719c8b1c`
- S32 — local receipt `LISKA-PURPOSE-V2-NATIVE-IDB-20261106`; visibility: local-only; safe lifecycle/revision/assessment aggregate only
- S33 — [PR #126](https://github.com/la4ox/liska-threadkeeper/pull/126), merged main `a370036`, exact reviewed head `40eff55`
- S34 — [ADR-062: Coordinate one inline ChatGPT capture without retry or hidden effects](../adr/062-single-operation-execution-coordinator.md), base main `a370036d8e57672b968b1bd60bba0646818a7e30`
- S35 — [PR #127](https://github.com/la4ox/liska-threadkeeper/pull/127), merged main `39914cf`, exact reviewed head `a313f1a`
- S36 — [ADR-063: Make staged ChatGPT capture ownership explicit before acquisition](../adr/063-explicit-staged-capture-ownership.md), base main `39914cfe23c1752b1b3b5c7350faa603aeba8273`
- S37 — [ADR-064: Admit one ordinary direct PNG family through explicit offline capabilities](../adr/064-explicit-ordinary-direct-png-acquisition.md), base main `c22aed4cb18b1311033533cd4e1c75a9ce825be1`
- S38 — [ADR-065: Plan an explicit selected baseline without execution authority](../adr/065-explicit-baseline-plan-core.md), base main `61d644396b6f10c1c36089a355ff5240b80cc6cf`
- S39 — [ADR-066: Persist one baseline owner and reserve atomically without dispatch](../adr/066-durable-baseline-owner-atomic-reservation.md), base main `de13928e5cc097301487ad5a3cbba611fb268842`
- S40 — [ADR-067: Bind the durable baseline owner to the existing coordinator](../adr/067-baseline-owner-execution-store-port.md), base main `da517ea7c8fd089f2ed6f19e1f5e30b2021fa951`
- S41 — [ADR-068: Accept owner-backed execution through an isolated native harness](../adr/068-isolated-baseline-owner-native-harness.md), base main `ab41408fef2cd990174cf4ac56b98a04b33061c1`
- S42 — local receipt `LISKA-BASELINE-OWNER-NATIVE-20261107`; visibility: local-only; all 14 fixed rows PASS, 842 ms elapsed, 146 ms max gap, zero network/ambient calls
- S43 — [ADR-069: Add a closed multi-provider journal/3 without wiring execution](../adr/069-closed-multi-provider-journal-v3.md), base main `8e5060315ad740a8f05bb14eb50b5ecd48fd08f9`
- S44 — [ADR-070: Rebind provider baseline checkpointing to journal/3 without persistence](../adr/070-provider-checkpoint-v2-without-persistence.md), base main `84a45731a1b627826bf2670dc3a6c4139ad7b66c`
- S45 — [ADR-071: Persist provider reservations in an isolated owner v2](../adr/071-provider-baseline-owner-v2-atomic-reservation.md), base main `e6b8af1056ebc830e84c208078ce92d971750dcb`
- S46 — [ADR-072: Accept provider owner/2 through a native storage-only harness](../adr/072-provider-owner-v2-native-storage-harness.md), base main `e57bfb53f171b63ec8c00c3b0b4a836125fb885a`
- S47 — local receipt `LISKA-PROVIDER-OWNER-V2-NATIVE-20261109`; visibility: local-only; all 13 fixed rows PASS, 249 ms elapsed, 21 ms max gap, two completed deletes, zero network calls
- S48 — [ADR-073: Add a provider-closed journal/3 lifecycle port to owner/2](../adr/073-provider-owner-v2-lifecycle-port.md), base main `80b7efcd17c30139d76df822e0c8e59f5780d7d0`
- S49 — [ADR-074: Accept owner/2 lifecycle semantics through a native harness](../adr/074-provider-owner-v2-native-lifecycle-harness.md), base main `2d8cad804c3c1f13d2bf105df2d6f730c3a89103`
- S50 — local receipt `LISKA-PROVIDER-OWNER-V2-LIFECYCLE-NATIVE-20261111`; visibility: local-only; corrected bundle 13/13 PASS, 1,356 ms elapsed, 26 ms max gap, nine completed deletes, zero network calls
- S51 — [ADR-075: Separate Claude account inventory from captured-snapshot truth](../adr/075-claude-account-baseline-catalog.md), base main `91c4f49e45c6f08736239154c3acac7d99b53e7b`
- S52 — [ADR-076: Inspect Claude list evidence through one bounded trusted probe](../adr/076-bounded-claude-list-probe.md), base main `f6f0886ed963abef387e127fdcc44879b71ca37c`
- S53 — local receipt `LISKA-CLAUDE-LIST-PROBE-V1-VERIFICATION-20261118`; visibility: local-only; reviewed v1 stopped before network with fixed verification code and zero request/page/record counts
- S54 — [ADR-077: Treat Claude reply verification as list-probe evidence, not identity](../adr/077-claude-list-probe-verification-evidence.md), base main `e8b8de368596009222d66b31b4e7869047b0b17f`
- S55 — local receipt `LISKA-CLAUDE-LIST-PROBE-V2-ROUTE-UNRESOLVED-20261118`; visibility: local-only; reviewed v2 stopped before network with fixed route-unresolved code, zero counts, unresolved scope and verification observed
- S56 — [ADR-078: Resolve Claude list routing from exact non-secret page hints](../adr/078-claude-list-probe-route-hints.md), base main `c36c5f935f6737aaaf04e8ebb7cbe7f24cef3a76`
- S57 — local receipt `LISKA-CLAUDE-LIST-PROBE-V3-SCOPE-UNRESOLVED-20261120`; visibility: local-only; reviewed v3 resolved multiple consistent route hints and completed two bounded reads with twelve aggregate records while scope remained unresolved
- S58 — [ADR-079: Make Claude list-probe v4 evidence visible and atomic](../adr/079-claude-list-probe-v4-evidence-visibility.md), base main `4a2c29785e2e052c7f27137562ac2dad3f1b3ee3`
- S59 — local receipt `LISKA-CLAUDE-LIST-PROBE-V4-PAGE-EVIDENCE-20261120`; visibility: local-only; one confirmed click, content-free active/archived page and boolean-flag counts, names-only candidate headers, unresolved scope, no retry
- S60 — [ADR-080: Observe Claude list header-pair scope within one probe run](../adr/080-claude-list-probe-v5-header-pair-observation.md), base main `80c88e9169676a224a141fe999581ffef1a3bb4e`
- S61 — local receipt `LISKA-CLAUDE-LIST-PROBE-V5-HEADER-PAIR-20261120`; visibility: local-only; git-ignored, content-free, private-route-free; safe aggregate/header-name observation only, with no raw header values or fingerprint
- S62 — [ADR-081: Admit Claude account catalog data from one invocation](../adr/081-claude-account-catalog-admission.md), base main `dbd5d6b`; [synthetic core proof](../../test/claude-baseline/account-admission.test.ts)
- S63 — [ADR-082: Retain one admitted Claude catalog](../adr/082-claude-account-baseline-owner-v1.md), base main `93a6861`; [codec](../../test/claude-account-baseline-owner/codec.test.ts), [transaction](../../test/claude-account-baseline-owner/storage.test.ts) and [harness](../../test/scripts/claude-account-baseline-owner-browser-harness.test.ts) checks
- S64 — local receipt `LISKA-CLAUDE-ACCOUNT-OWNER-V1-NATIVE-20261125`; visibility: local-only; one zero-permission native PASS with cancel/close/race/reopen/cleanup, exact test-domain cleanup, no provider request or production-extension change
- S65 — [ADR-083](../adr/083-claude-account-collector-v6.md) and [collector tests](../../test/background/claude-account-collector.test.ts); synthetic same-run collection only, no live receipt
- S66 — [PR #152](https://github.com/la4ox/liska-threadkeeper/pull/152); installed/live `/6` acceptance, content-free aggregate only
- S67 — [ADR-084](../adr/084-local-account-slots-and-scope-partitioned-owners.md), [storage tests](../../test/account-catalog-owner/storage.test.ts), [fault tests](../../test/account-catalog-owner/faults.test.ts), and [boundary test](../../test/arch/account-catalog-owner-boundary.test.ts); local storage contract only
- S68 — [ADR-085](../adr/085-explicit-legacy-claude-catalog-adoption.md), [adoption entry point](../../src/account-catalog-adoption/index.ts), [read-only source](../../src/account-catalog-adoption/legacy-source.ts), [storage tests](../../test/account-catalog-adoption/storage.test.ts), [fault tests](../../test/account-catalog-adoption/faults.test.ts), and [boundary test](../../test/arch/account-catalog-adoption-boundary.test.ts); offline/fake-IndexedDB copy-only evidence, no production consumer or native/live claim
- S69 — [ADR-086](../adr/086-explicit-account-slot-popup-and-scoped-collector.md), [slot route tests](../../test/background/account-slot-actions.test.ts), [collector tests](../../test/background/claude-account-collector.test.ts), [popup tests](../../test/popup/index.test.ts), and [slot contract tests](../../test/lib/account-slot-contract.test.ts); local PR-3 checks only, final ZIP SHA-256 `f11126da0d5f4554dd23f87af62a1725487f6c7f459b920229d3cfd9f189d5f7`, no installed/live acceptance
- S70 — [PR #155](https://github.com/la4ox/liska-threadkeeper/pull/155); reviewed head `9ba4772`, merged main `3445d1f`, exact-head ancestry verified, current-head CI/Code/Security Review clean; content-free installed current-account adoption and scoped-owner aggregate only, with no raw identifiers or content retained
- S71 — [ADR-087: Admit Claude Artifact archives from an exact selected route](../adr/087-claude-artifact-archive-route-admission.md)
- S72 — local receipt `CLAUDE-MANUAL-BASELINE-20261127`; visibility: local-only; 12-target aggregate, preserve-only File/Obsidian hash-length reconciliation, no raw content or identifiers
- S73 — [Claude manual baseline and Artifact route acceptance](../../STATUS.md#claude-manual-baseline-and-artifact-route-acceptance)
- S74 — local receipt `LISKA-CHATGPT-REGRESSION-20261201`; visibility: local-only; safe aggregate counts, hashes and terminal states only
- S75 — [PR #159](https://github.com/la4ox/liska-threadkeeper/pull/159), exact reviewed head `65414c6`, merged main `fb60d33`; current-head CI/Code/Security Review clean and ancestry verified
- S76 — local receipt `LISKA-CHATGPT-REPLAY-INDEPENDENT-20261201`; visibility: local-only; exact installed inventory aggregate, rollback fact, 4/6 asset states, physical hashes and terminal cleanup only
- S77 — [ADR-089: Observe ChatGPT list response header names without admitting scope](../adr/089-chatgpt-list-scope-schema-observation.md)
- S78 — local receipt `LISKA-CHATGPT-SCOPE-SCHEMA-20261202`; visibility: local-only; installed inventory aggregate, terminal timeout, unresolved scope and cleanup only
- S79 — [PR #160](https://github.com/la4ox/liska-threadkeeper/pull/160), exact reviewed head `100fe3d`, merged main `6b1dcf5`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S80 — [ADR-090: Observe one ChatGPT conversation-family fetch request shape](../adr/090-chatgpt-request-grammar-observation.md)
- S81 — local receipt `LISKA-CHATGPT-REQUEST-GRAMMAR-20261202`; visibility: local-only; installed aggregate, three true milestones, terminal page timeout and confirmed cleanup only
- S82 — [PR #161](https://github.com/la4ox/liska-threadkeeper/pull/161), exact reviewed head `8c88b38`, merged main `ba1e69e`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S83 — [ADR-091: Keep the ChatGPT list hypothesis on global fetch](../adr/091-chatgpt-public-list-transport-source-audit.md)
- S84 — local receipt `LISKA-AI-EXPORTER-463-SOURCE-AUDIT-20261202`; visibility: local-only; safe code behavior and exact-byte provenance only
- S85 — local receipt `LISKA-CHATGPT-PUBLIC-LIST-TRANSPORT-AUDIT-20261202`; visibility: repository-safe public code behavior and byte provenance only
- S86 — [PR #162](https://github.com/la4ox/liska-threadkeeper/pull/162), exact reviewed head `b46a89e`, merged main `5904396`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S87 — [ADR-092: Retain one interactive ChatGPT list-trigger receipt in session storage](../adr/092-interactive-chatgpt-list-trigger-session-receipt.md)
- S88 — local receipt `LISKA-CHATGPT-PUBLIC-LIST-TRIGGER-AUDIT-20261202`; visibility: repository-safe public code behavior, module anchors and byte provenance only
- S89 — local receipt `LISKA-CHATGPT-PASSIVE-MANUAL-TRIGGER-MISMATCH-20261202`; visibility: local-only; explicit action, popup-loss boundary and confirmed temporary-tab absence only
- S90 — local receipt `LISKA-CHATGPT-INTERACTIVE-GRAMMAR-IMPLEMENTATION-20261202`; visibility: local-only; safe test/build counts, lifecycle decisions and review repairs only
- S91 — [PR #163](https://github.com/la4ox/liska-threadkeeper/pull/163), first reviewed head `083fb09`; Code/Security Review clean, first CI test body complete but statement gate `94.95% < 95%`
- S92 — [PR #163](https://github.com/la4ox/liska-threadkeeper/pull/163), replacement reviewed head `0c3fb4f`, merged main `373210b`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S93 — local receipt `LISKA-CHATGPT-INTERACTIVE-GRAMMAR-INSTALLED-20261202`; visibility: local-only; installed inventory aggregate, first-candidate name/class projection, lifecycle milestones and confirmed cleanup only
- S94 — local receipt `LISKA-CHATGPT-RESPONSE-NAMES-TIMEOUT-20261202`; visibility: local-only; terminal timeout, unresolved scope and confirmed temporary-tab absence only
- S95 — [ADR-093: Observe ChatGPT list response-header names in a session-owned run](../adr/093-session-owned-chatgpt-list-response-header-names.md)
- S96 — local receipt `LISKA-CHATGPT-INTERACTIVE-HEADER-NAMES-IMPLEMENTATION-20261202`; visibility: local-only; safe test/build counts, strict lifecycle decisions and unresolved-scope limits only
- S97 — [PR #165](https://github.com/la4ox/liska-threadkeeper/pull/165), exact reviewed head `a3b0e49`, merged main `ce6e241`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S98 — local receipt `LISKA-CHATGPT-HEADER-NAMES-INSTALL-20261202`; visibility: local-only; installed/rollback inventory aggregates and preserved Drive-upload-link fact only
- S99 — local receipt `LISKA-CHATGPT-HEADER-NAMES-CANARY-20261202`; visibility: local-only; fixed hook-unavailable terminal, unresolved scope and confirmed cleanup only
- S100 — [ADR-094: Treat outer fetch wrappers as reachability, not owner proof](../adr/094-chatgpt-fetch-wrapper-and-scope-provenance.md)
- S101 — local receipt `LISKA-CHATGPT-PUBLIC-SCOPE-FETCH-PROVENANCE-20261202`; visibility: repository-safe public module behavior, bounded GET/byte totals and exact-byte provenance only
- S102 — [PR #167](https://github.com/la4ox/liska-threadkeeper/pull/167), exact reviewed head `3e05229`, merged main `fbaef66`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S103 — [ADR-095: Treat wrapper invocation as ChatGPT header-name observer reachability](../adr/095-wrapper-tolerant-chatgpt-header-names-v2.md)
- S104 — local receipt `LISKA-CHATGPT-HEADER-NAMES-V2-IMPLEMENTATION-20261202`; visibility: local-only; version pins, wrapper/lease behavior and safe test/build counts only
- S105 — [PR #168](https://github.com/la4ox/liska-threadkeeper/pull/168), exact reviewed head `717bfd6`, merged main `7ee932d`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S106 — local receipt `LISKA-CHATGPT-HEADER-NAMES-V2-INSTALL-20261202`; visibility: local-only; installed/rollback inventory aggregates and preserved Drive-upload-link fact only
- S107 — local receipt `LISKA-CHATGPT-HEADER-NAMES-V2-CANARY-20261202`; visibility: local-only; sorted response-name set, unresolved scope and confirmed cleanup only
- S108 — [PR #169](https://github.com/la4ox/liska-threadkeeper/pull/169), exact reviewed head `b8fb396`, merged main `f53c6f6`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S109 — [ADR-096: Define an offline ChatGPT request-scope pseudonym contract](../adr/096-chatgpt-request-scope-pseudonym-contract.md)
- S110 — local receipt `LISKA-CHATGPT-REQUEST-SCOPE-CONTRACT-20261202`; visibility: local-only; safe contract/test counts and zero live authority only
- S111 — [PR #170](https://github.com/la4ox/liska-threadkeeper/pull/170), exact reviewed head `86989fd`, merged main `bfa24c7`; CI/Code/Security Review clean, zero live authority
- S112 — [ADR-097: Propose a ChatGPT request-scope live evidence action](../adr/097-chatgpt-request-scope-live-evidence.md)
- S113 — [offline projection kernel](../../src/lib/chatgpt-request-scope-projection.ts) and [focused tests](../../test/lib/chatgpt-request-scope-projection.test.ts); 67/67 at 100% coverage, 1,344-case differential parity, absent from production `dist`
- S114 — [PR #171](https://github.com/la4ox/liska-threadkeeper/pull/171), exact reviewed head `a3ed125`, merged main `f125f51`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S115 — [ADR-098: Slot-bound Claude baseline preview](../adr/098-claude-slot-bound-manual-preview.md)
- S116 — local receipt `LISKA-CLAUDE-SLOT-PREVIEW-IMPLEMENTATION-20261202`; visibility: local-only; safe schema/action identities, aggregate test counts and zero live/provider/export authority only
- S117 — [PR #172](https://github.com/la4ox/liska-threadkeeper/pull/172), exact reviewed head `4ca5983`, merged main `dca0fbe`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S118 — local receipt `LISKA-CLAUDE-SLOT-PREVIEW-INSTALLED-20261202`; visibility: local-only; safe file/manifest counts, preview aggregates, install hash and zero provider/export authority only
- S119 — [PR #173](https://github.com/la4ox/liska-threadkeeper/pull/173), exact reviewed head `006090c`, merged main `c1df0da`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S120 — [ADR-099: Save one paused Claude slot baseline locally](../adr/099-claude-slot-paused-baseline-persistence.md)
- S121 — local receipt `LISKA-CLAUDE-SLOT-OWNER-IMPLEMENTATION-20261202`; visibility: local-only; safe schema/action identities, aggregate test counts and zero live/provider/export authority only
- S122 — [PR #174](https://github.com/la4ox/liska-threadkeeper/pull/174), exact reviewed head `ef77308`, merged main `9d5f987`; CI/Code/Security Review clean, zero review threads, ancestry verified
- S123 — local receipt `LISKA-CLAUDE-SLOT-OWNER-INSTALLED-20261202`; visibility: local-only; safe install/create/reload/reconcile counts and zero provider/export authority only
- S124 — [ADR-100: Owner-bound manual Claude list update check](../adr/100-claude-manual-update-check.md), base main `2b57560172607e58afb884f1bbc0f103adebe3ef`
- S125 — local receipt `LISKA-CLAUDE-MANUAL-UPDATE-CHECK-IMPLEMENTATION-20261202`; visibility: local-only; 395/395 final targeted tests, stable 70-file build inventory, 13,623-test committed-head coverage pass and zero browser/provider/export authority only
- S126 — [PR #176](https://github.com/la4ox/liska-threadkeeper/pull/176), exact reviewed head `377f5e9`, merged main `1a762be`; CI/Code/Security Review clean, zero review threads and reviewed-head ancestry verified
- S127 — local receipt `LISKA-CLAUDE-MANUAL-UPDATE-CHECK-INSTALLED-20261203`; visibility: local-only; 12 baseline / 12 observed / 12 same, exact 2/2 list transport and zero detail/export/download effects
- S128 — [ADR-101: Record one Claude update candidate, without dispatch](../adr/101-claude-candidate-decision.md), base main `88e8e7971fb9e0e1be627f7355efcedee807d70a`
- S129 — local receipt `LISKA-CLAUDE-CANDIDATE-DECISION-IMPLEMENTATION-20261203`; visibility: local-only; 202/202 focused, 72/72 architecture, 13,694-test stable coverage pass and zero provider/export/operation authority only
- S130 — [PR #178](https://github.com/la4ox/liska-threadkeeper/pull/178), exact reviewed head `2bf9140`, merged main `f44c199`; CI/Code/Security Review clean, zero review threads and reviewed-head ancestry verified
- S131 — local receipt `LISKA-CLAUDE-CANDIDATE-NOOP-INSTALLED-20261203`; visibility: local-only; 12 baseline / 12 observed / 12 same, exact 2/2 list transport, disabled record action, absent candidate database and zero detail/export/download effects
- S132 — [ADR-102: User-managed ChatGPT local slots](../adr/102-chatgpt-local-slots.md), base main `3375376292f714dafcb99ea00ab8e49c5c4777eb`
- S133 — local receipt `LISKA-CHATGPT-LOCAL-SLOTS-IMPLEMENTATION-20261203`; visibility: local-only; 2,025-test implementation matrix, 93-test focused coverage and 176-test independent focused pass, exact schema/action boundaries and zero browser/provider authority only
- S134 — [PR #180](https://github.com/la4ox/liska-threadkeeper/pull/180), exact reviewed head `687a486`, merged main `2507ddb`; CI/Code/Security Review clean, zero review threads and reviewed-head ancestry verified
- S135 — local receipt `LISKA-CHATGPT-LOCAL-SLOTS-INSTALLED-20261203`; visibility: local-only; installed inventory digest, absent-list no-create, stable ID suffix, revisions 0/1/2 and zero provider/export/scheduler authority only
- S136 — local receipt `LISKA-CHATGPT-LARGE-INERT-FAILURE-20261203`; visibility: local-only; raw/manifest/canonical byte counts, projected-message/body aggregates, fixed failure code and absent partial reading outputs only
- S137 — [ADR-103: Certified inert-code batches for ordinary reading notes](../adr/103-certified-inert-message-batches.md), base main `2d072d13e9bccffe866301e428f5a5f33791a07d`
- S138 — local receipt `LISKA-CERTIFIED-INERT-BATCHES-IMPLEMENTATION-20261203`; visibility: local-only; synthetic/adversarial test counts, focused coverage, exact-canonical output hashes and zero installed/provider authority only
- S139 — [PR #182](https://github.com/la4ox/liska-threadkeeper/pull/182), exact replacement head `4c518ff`, merged main `8ffb299`; current-head CI/Code/Security Review clean, zero unresolved threads and reviewed-head ancestry verified
- S140 — local receipt `LISKA-CERTIFIED-INERT-BATCHES-INSTALLED-20261203`; visibility: local-only; installed inventory digest, current-branch/message count, raw/manifest/canonical byte counts, equal destination length/SHA-256, absent fixed failure marker and no-retry fact only
- S141 — local receipt `LISKA-CHATGPT-REQUEST-SCOPE-V1-IMPLEMENTATION-20261203`; visibility: local-only; accepted weak provenance boundary, action identities, focused/all-files test and coverage aggregates, cleanup-order repair, reviewer verdicts and zero installed/provider/catalog/scheduler authority only
- S142 — [ADR-104: One manually admitted Claude snapshot with paused recovery](../adr/104-claude-manual-baseline-attempt.md), base main `f4ae79c99fa4e880a6a2a8bd1b4534c855e9afd6`
- S143 — local receipt `LISKA-CLAUDE-MANUAL-ATTEMPT-V1-IMPLEMENTATION-20261203`; visibility: local-only; batch-one authority, synthetic request/stage/readback aggregates, resume/recovery lower bounds, native file-origin IDB scope, reviewer verdicts and zero installed/live-provider authority only
- S144 — local receipt `LISKA-CHATGPT-REQUEST-SCOPE-INSTALLED-20261204`; visibility: local-only; exact current-main installation, one digest-free public observed receipt, temporary-tab cleanup, no retry and zero slot/catalog/identity authority only
- S145 — local receipt `LISKA-CLAUDE-MANUAL-NOOP-INSTALLED-20261204`; visibility: local-only; existing-slot Inspect with zero eligible/no work/paused/unknown completeness/charge 0 of 1/zero verified artifacts, while positive sender/content/provider/sink evidence remains open
- S146 — local receipt `LISKA-CLAUDE-CONTROL-STATE-REBASELINE-20261211`; visibility: local-only; prior control DB absent, preserved 42-file/12-manifest archive, fresh 12-target owner, new 12-hold paused seed, two extension reloads and zero eligible/charge/artifacts only
- S147 — [ADR-105: Export one pristine Claude owner recovery capsule](../adr/105-private-claude-owner-recovery-capsule.md), base main `8ea2ee16e45e2d65ec9dbd63dc3f64a33d5eddd7`
- S148 — local receipt `LISKA-CLAUDE-OWNER-RECOVERY-IMPLEMENTATION-20261211`; visibility: local-only; exact three-record boundary, safe aggregate tests/build/package evidence, reviewer repairs and zero installed/provider/import/execution authority only
- S149 — [PR #188](https://github.com/la4ox/liska-threadkeeper/pull/188), exact reviewed head `f21000d`, merged main `2716022`; CI/Code/Security Review clean, zero threads and reviewed-head ancestry verified
- S150 — local receipt `LISKA-CLAUDE-OWNER-RECOVERY-INSTALLED-20261211`; visibility: local-only; installed/rollback aggregate, explicit three-record save, independent hash booleans, byte-identical post-save preparation and zero provider/import/execution authority only
- S151 — [ADR-106: Retain one explicit local ChatGPT request-scope association](../adr/106-chatgpt-local-request-scope-association.md), base main `fb1957ce92e0f00cf3953b3f4addd332d85505ec`
- S152 — local receipt `LISKA-CHATGPT-LOCAL-SCOPE-RETENTION-CONSENT-20261212`; visibility: local-only; explicit durable-retention acceptance, linkability disclosure, raw-value prohibition and zero catalog/update/scheduler authority only
- S153 — local receipt `LISKA-CHATGPT-LOCAL-SCOPE-ASSOCIATION-IMPLEMENTATION-20261212`; visibility: local-only; canonical storage/consent boundary, safe aggregate tests/build/package evidence, reviewer repairs and zero installed/provider/catalog/update/scheduler authority only
- S154 — [PR #190](https://github.com/la4ox/liska-threadkeeper/pull/190), exact reviewed head `352e991`, merged main `79850f9`; CI completed successfully and reviewed-head ancestry is verified
- S155 — local receipt `LISKA-CHATGPT-LOCAL-SCOPE-ASSOCIATION-INSTALLED-CHECKPOINT-20261213`; visibility: local-only; exact installed parity, one digest-free fresh observation, Retain/readback, Rename preservation, Forget/absent isolation, evidence-unavailable re-retain stop and pending fresh-observation/re-retain/readback/reload gates only
- S156 — [ADR-107: Move ChatGPT scope retention to a private Backup Center](../adr/107-private-backup-center-scope-custody.md), base main `79850f988194e778c7759e9b6368c69e636eb9c4`
- S157 — local receipt `LISKA-CHATGPT-BACKUP-CENTER-CUSTODY-IMPLEMENTATION-20261213`; visibility: local-only; repeated same-worker liveness failure, opaque capsule/commitment boundary, safe aggregate tests/build/review evidence and zero installed/catalog/update/scheduler authority only
- S158 — [PR #191](https://github.com/la4ox/liska-threadkeeper/pull/191), reviewed head `27cc360`, merged main `9db76b8`; [installed launch checkpoint](../../STATUS.md#backup-priorities--2026-12-30) and [entry regression](../../test/backup-center/entry.test.ts)
- S159 — [PR #192](https://github.com/la4ox/liska-threadkeeper/pull/192), reviewed head `f376bee`, merged main `674cd7d`; [installed inventory and Inspect](../../STATUS.md#backup-priorities--2026-12-30)
- S160 — local receipt `LISKA-CHATGPT-PAIRED-CONTROLS-20261230`; visibility: local-only; selected core parity, view receipt checks, omission states and [analysis limits](../../src/archive/snapshots/contracts.ts) only; [ADR-054](../adr/054-local-verification-outside-capture-journal.md)
- S161 — E126 extends S160 with offline [normalization](../../src/archive/normalizers/chatgpt/core.ts), [branch catalog](../../src/archive/branches.ts) and [traversal](../../src/archive/traverse.ts) at `674cd7d`; no fresh capture.
- S162 — local receipt `LISKA-CENTER-EXPIRY-20261230`; visibility: local-only; preparation, expiry and absent readbacks on the #192 build; [worker route tests](../../test/background/backup-center-route.test.ts) and [page tests](../../test/popup/backup-center.test.ts) cover lost-opener recovery separately.
- S163 — [PR #194](https://github.com/la4ox/liska-threadkeeper/pull/194), reviewed head `c378779`, merged main `9f3c2e6`; [installed retention](../adr/107-private-backup-center-scope-custody.md#installed-retention); local receipt `LISKA-CENTER-RETAIN-20261230`; visibility: local-only; opener loss, worker inactivity and readbacks only.
- S164 — local receipt `LISKA-GRAPH-FALLBACK-20261230`; visibility: local-only; paired note metadata and unchanged inventory at `9f3c2e6`; [capture selection](../../src/content/extractors/chatgpt.ts) and [operation outcome](../../src/background/export-operation-controller.ts).
- S165 — local receipt `LISKA-GRAPH-OUTCOME-20261230`; visibility: local-only; fixed UI outcome on `8805e22` and unchanged inventories only; [request target check](../../src/content/capture/chatgpt-document-start.ts).
- S166 — [ADR-108: private ChatGPT scope recovery](../adr/108-private-chatgpt-scope-recovery.md), [offline preparation tests](../../test/chatgpt-scope-recovery/prepare.test.ts).
- S167 — [private transport](../../test/chatgpt-scope-recovery/route.test.ts), [download](../../test/chatgpt-scope-recovery/download.test.ts) and [runtime dependency boundary](../../test/arch/chatgpt-scope-recovery-boundary.test.ts); no installed save.
- S168 — [PR #196](https://github.com/la4ox/liska-threadkeeper/pull/196), reviewed head `8c75536`, merged main `10b8dad`; synthetic recovery only.
- S169 — [general checkpoint capacity](../../test/resumability-journal/provider-baseline/progress.test.ts), [manual restart](../../test/claude-manual-attempt/resume-window.test.ts) and [destination drift](../../test/claude-manual-attempt/operation.test.ts); [ADR-104](../adr/104-claude-manual-baseline-attempt.md#destination-aware-readback).
- S170 — [PR #197](https://github.com/la4ox/liska-threadkeeper/pull/197), reviewed head `c4d1ebb`, merged main `e435726`; destination-aware manual readback.
- S171 — [ADR-109: Claude slot progress](../adr/109-claude-local-slot-progress.md), [mixed records](../../test/claude-manual-attempt/slot-progress.test.ts), [panel tests](../../test/popup/claude-slot-progress.test.ts).
- S172 — [Detail source predicate](../../src/content/capture/chatgpt-document-start.ts), [source and response tests](../../test/content/chatgpt-plain-headers.test.ts), [ADR-031](../adr/031-loss-aware-archive-pipeline.md).
- S173 — local receipt `LISKA-DETAIL-SHAPE-20261230`; visibility: local-only; query form, synthetic controls and installed aggregate readback only.
