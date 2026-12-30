# Project status

## Backup priorities — 2026-12-30

PR #194 merged reviewed head `c378779` into `9f3c2e6` with identical trees.
CI passed 14,353 tests (five skipped); both reviews finished with zero open
threads. All 84 installed files / 6,578,476 bytes matched the local ZIP.

The [installed Backup Center](docs/adr/107-private-backup-center-scope-custody.md#installed-retention)
reproduced opener loss on a tab switch. Inspect directed a fresh launch
instead of enabling Observe. From that launch, one approved observation
prepared a confirmation and closed the temporary tab. Comet showed the
worker switch from active to inactive before one successful Retain. Inspect
showed the association both immediately and after a Liska-only reload.
Keep this association; do not repeat Observe or Forget for that evidence.
It is a local pseudonym, not proof of account or response ownership.

**ChatGPT detail acquisition recovered on the installed image control.**
Before the fix, #194 wrote a partial note to both destinations, with no new
capture folder in either. Choose branch ended before a choice. The browser
reported a passive request timeout, but that is not the final cause: normal
mode can try its separate graph path once after that timeout. The old popup
preserved neither the reason for a partial view nor the branch failure code.

The installed diagnostic candidate `8805e22` reported
`opaque-replay-source-request-target-mismatch` on Choose branch, both in the
notification and the popup. This locates the stop before dispatch, not which
part of the source address differed. The diagnostic keeps only a fixed code
on the scoped export operation; no capture rule or archive format changed.
PR #195 merged `a63b959` into `dab6374` (14,395 passed, five skipped). All 86 installed
files / 6,582,059 bytes matched the final ZIP. The live diagnostic above was
not repeated on that final build.

Two observed detail requests included `include_model_switcher_metadata=false`.
The [exact third spelling](docs/adr/031-loss-aware-archive-pipeline.md) reproduced
the stop offline. The updated 92-file candidate matched the installed tree.
One explicit branch selection produced byte-identical verified seven-file
snapshots in File and Obsidian. Raw normalization reproduced both canonical
files (35 nodes, 34 messages, one leaf); both Markdown notes had 19 reading
messages, matched byte for byte and linked four files. HTML and Text matched
their receipts. Two JPEGs and two PNGs matched the historical control; the
same two other references remain unattempted. This is not complete asset
coverage. The long multi-branch control is a separate acceptance check.

[ADR-108](docs/adr/108-private-chatgpt-scope-recovery.md) landed in #196
(`8c75536` → `10b8dad`, identical trees, 14,477 tests passed, five skipped,
both reviews complete). Its private export page has synthetic evidence only.
The installed Save As and independent byte check require
separate acknowledgement. Do not rely on the association for resume.

For [manual Claude](docs/adr/104-claude-manual-baseline-attempt.md#destination-aware-readback),
#197 (`c4d1ebb` → `e435726`) passed both reviews and CI (14,487 tests passed,
five skipped). A matching Obsidian plan is required to present an earlier
confirmation or reservation as applicable. In the separate manual store a
synthetic 17th target needed its own Start; no earlier target was replayed.
The general journal still has a 16-record lifetime limit.

[Inspect slot progress](docs/adr/109-claude-local-slot-progress.md) merged in
#198 (`63d23de` → `72579bd`, both reviews clean, CI 14,551 passed and five
skipped; reviewed and merged trees identical). It reconciles
the selected Claude slot's original holds, retained candidates and charged
attempts locally. It cannot queue or start anything. The next installed
check is Inspect only, without creating a candidate or touching a hold.
There is no multi-item runner yet.

Offline controls: the two historical image/long snapshot pairs still match
across File and Obsidian (7/7 and 3/3 core files respectively). Replay of the
image pair verified the supplied bytes but retained a partial-capture warning.
The long pair hit the analyzer's JSON-value ceiling before replay. Separately,
the current producer rebuilt both canonical files from manifest, raw and
fetched assets. Each matched both destinations byte for byte; all 18 paths in
the long graph covered all 6,416 nodes. Current-branch HTML and Text matched
all four saved File views. This offline check changed no limits, contacted no
provider and certified no new capture; see ITH-007 E125–E126.

Prioritize recoverable conversations: recheck ordinary ChatGPT exports,
branches, files, images and destination receipts; privately export the slot
and association before depending on them; build a slow resumable baseline
with verified skips. Provider-specific change checks precede any opt-in daily
service. No automatic account-wide run or archive rewrite.

## Inert language-tagged reading blocks — reviewed local candidate

Branch `codex/inert-reading-code-blocks` addresses Security Cloud occurrence
`occ_c2c12fb6b7545bfbdde03e63` without pretending to sandbox Obsidian plugins.
The new synced `enableInertCodeBlocks` option is default-on and applies at the
shared final reading-Markdown boundary for File, Clipboard, fresh Obsidian and
all-branches measurement; exact raw/manifest/canonical companions and
canonical-derived HTML bypass it unchanged.

Actual CommonMark tagged fences are wrapped as visibly preserved source behind
one unlabelled collision-safe outer fence. A bounded physical-source invariant
then refuses any remaining run of three or more backticks/tildes with a
non-empty same-line suffix unless it is already inside a source-visible fenced
code node. This closes Obsidian reinterpretations through footnotes, block
comments, list/quote containers and multiline-inline ambiguity without copying
the proprietary parser or maintaining a language denylist. Candidate-free
notes return byte-identically before parser admission, preserving full 32 MiB
reading output compatibility.

Append never rewrites the old body: it neutralizes only the new tail, recomputes
trusted marker ranges and refuses a tagged/ambiguous old prefix or diagnostics
update. Explicit opt-out preserves legacy syntax highlighting and intended
plugin rendering. The fixed failure is
`inert-code-block-finalization-failed`; it never falls back to active Markdown.

The implementation's focused matrix passes 15 files / 672 tests; the parent's
final high-signal matrix passes 6 files / 353 tests, including the full-size
candidate-free persistence case. TypeScript/production build, lint with zero
errors, formatting and diff checks pass. Independent review found successive
Obsidian-dialect bypasses and drove the final parser-independent physical
invariant; the last reviewer recheck was blocked by the external model's policy,
so exact mechanical verification was completed locally. No live vault write or
third-party processor execution was performed. The source claim is deliberately
limited to language-specific fenced-code dispatch.

### Certified large ordinary reading batches — 2026-12-03 installed acceptance

A fresh current-main installed regression on the known ChatGPT test conversation
proved the raw-first boundary and exposed a later reading-view defect. Liska
durably wrote a 13,046,607-byte raw response, 16,432-byte manifest and
29,340,867-byte canonical companion into one separate capture. File and the
Obsidian reading note then both stopped with the exact fixed code
`inert-code-block-finalization-failed`; no File artifact or partial reading note
was published.

The repository-safe reproduction projects 5,959 renderable messages into a
5,273,350-character / 8,564,140-byte live-settings body (`blockquote`, inert on,
append off). Six sparse tagged blocks forced the old whole-document path through
the 4 Mi UTF-16 parser-unit ceiling even though the 32 MiB output boundary
admitted the view. Raising the parser cap or splitting blindly at message markers
was rejected: a marker may remain inside an unterminated fence, and document-wide
reference/math state cannot be reset per message.

[ADR-103](docs/adr/103-certified-inert-message-batches.md) keeps the conservative
whole-view active-resource fallback. For oversized fresh ordinary renders only,
the composer may preserve the first `>` that it—not provider text—emitted on a
candidate-bearing quote line. The final destination body is then packed into
bounded units around 512 KiB. A cut is accepted only when the actual following
message marker is the exact last root-level mdast HTML node before and after
edits. Hidden/forged/stale guards extend the same parser state under one sticky
view ledger or fail; every parser unit remains capped at 4 MiB and final output
at 32 MiB.

The opt-in is an out-of-band fresh-render hint emitted for every eligible
ordinary note so destination expansion cannot cross the threshold without
ownership. The sink independently requires append mode off. Markerless Deep
Research, the separate canonical selected-presentation renderer, existing-note
append, giant single atoms and uncertifiable seams keep their prior fail-closed
limits. Ordinary legacy current and explicitly selected branch notes share this
certified sink. Raw/canonical/HTML/Text outputs are unchanged.

The final focused matrix passes 435/435 tests after independent review repaired
one destination threshold-crossing P2 and added an append-forgery defense. The
implementation worker's broader matrices pass 536/536 focused and 107/107
integration tests; focused coverage is 95.97% statements, 92.10% branches, 100%
functions and 98.19% lines. TypeScript, production build/service-worker runtime,
lint with zero errors and no new warnings, formatting and diff checks pass.

A read-only replay of the exact saved canonical companion first produced
byte-identical File/Obsidian reading strings: 8,564,530 bytes, SHA-256
`cca3279090a399cd6b9d95aa90338569f59ea861c7ee22bf3eb30accdb43a22b`.
That local-only checkpoint was then reviewed as PR #182. Its exact replacement
head `4c518ffd1de171f82201f60c6aed288d03b472de` passed current-head CI, Code
Review and Security Review and merged as
`8ffb2991c4a211a925a172601dfbabdd0a6e7ebc`.

The deterministic 70-file / 6,415,159-byte production build was installed with
matching source/target aggregate SHA-256
`249a79cedbf7e83f709f1eb4fa829b9fe48cdb6db36fbd150a36795bcac91786`;
manifest SHA-256 is
`e086397e42114153a73b32be685e937bf412a7a027aea660977979475f09df7f`.
The preceding installed tree remains recoverable at
`liska-rollback-20261203T123803181Z-7b9b8a3618b346fc99da4c64ab7211ab`.

After one Liska reload, one explicit export selected the chooser's exact
`#12 / 6,391 messages / current` branch of the same real ChatGPT conversation.
It created a new append-only capture `e5e15c8a...`: raw 13,046,607 bytes,
manifest 16,432 bytes and canonical 29,340,867 bytes. The separate Obsidian
reading note and File Markdown are each 8,564,849 bytes and byte-identical at
SHA-256 `da650b8432681724234daf02ebd2898baefc4640fed7b73229ef113da7a795a1`.
Neither contains `inert-code-block-finalization-failed`. No second export was
started, no chat message was sent and the earlier failed raw-first capture was
preserved. This closes the exact installed current-branch File/Obsidian gate;
ADR-103's append, markerless, all-branches and canonical-presentation nonclaims
remain unchanged.

## ChatGPT request-scope evidence action — installed one-shot accepted

The user explicitly accepted ADR-097's weaker ordinary-data/trusted-at-birth,
transparent-Proxy, hostile-MAIN, downstream Fetch/WebIDL and same-original-
promise limits. This authorizes one separately versioned evidence-only action;
it does not identify an account, authenticate a response owner or grant catalog,
baseline, update-discovery, export or scheduler authority.

The action admits only the first exact same-origin `GET /backend-api/conversations`
candidate with the existing closed query grammar. It projects only own-data
`init.headers` records or dense tuple arrays through the unchanged ADR-096
contract, calls the captured original Fetch implementation once and returns its
identical promise or synchronous exception. The response join reads no body or
clone and retains only the existing exact-URL, no-redirect, status-200 and
boolean JSON gates. Page and worker deadlines share the action-start clock at
20 and 25 seconds and cannot be reset by readiness, activation, candidate,
digest or response.

Every active session lease contains ownership/lifecycle facts only. The digest
stays in worker memory until the exact owned tab is absent and the current
generation is revalidated; a restart can reconcile cleanup but cannot recover
success. The private final receipt keeps the digest with all owner claims
unresolved. A separate strict public view exposes neither digest, nonce,
carrier, route nor private record fields. Existing passive/interactive grammar,
current/legacy header-name and request-scope leases mutually block one another
without mutating foreign records.

Senior review found one cleanup ordering gap: a same-URL replacement could
arrive between the first document proof and a later URL-only sample. The final
navigation sample now precedes a second exact birth-nonce/pinned-document proof,
with removal dispatched immediately afterward. Two regressions failed before
that repair and now keep the replacement open, the lease blocked and every
final/digest write absent. Chrome still removes by tab ID rather than
conditionally by document ID, so the final proof-to-remove interval remains an
explicit non-atomic residual limit.

The connected implementation matrix passes 1,243 tests across 38 files. After
the cleanup repair, 350 tests across 7 suites pass and 212 focused coverage
tests report 96.17% statements, 93.81% branches, 99.27% functions and 98.55%
lines. A broader 4,064-test matrix, TypeScript, production build, 20-file worker
runtime closure, formatting and diff checks pass; lint has zero errors and the
existing 55 warnings. Independent Sol and senior Astra review both report no
remaining P0-P2 finding after the repair. At review time, no extension install,
provider action or live receipt had occurred.

The first all-files coverage attempt passed 13,954 tests but exposed one real
test-harness source pin drift plus resource-contended five-second lifecycle and
30-second autoscroll timeouts. Only the LF-normalized `messaging.ts` denial pin
was updated. The affected isolated harnesses then passed 18/18 and 65/65, and
the exact Claude case passed 1/1. A final serial all-files run on the completed
diff passed 435 test files with 1 skipped and 13,982 tests with 3 skipped in
1,945.70 seconds. Exact-head CI coverage remains the repository gate.

The reviewed implementation head `2640b7767ecff5e1a2d74014e78bd7e6bbf3a83f`
merged through PR #184 as `f4ae79c99fa4e880a6a2a8bd1b4534c855e9afd6`.
PR #185 then merged the connected Claude manual-attempt slice and PR #186
corrected its installed-gate wording. The exact current-main build
`c41c19c1fc07e2b0ec8f087d29b1cd63bf840bfc` was rebuilt and installed on
2026-12-04: source and target each contain 72 files / 6,508,342 bytes with
aggregate SHA-256
`b33d70fd1e545cf55eced7996d1dfd0a9ace6021a36011446f0249270f13a602`;
the manifest SHA-256 is
`a6ca39e7049904ff46f4ef6c0113892d2c0294fe0b41660f5eb97f765173db5b`.
Rollback `liska-rollback-20261204T014911879Z-44e0c907f3bd4f2aa64492bb86f245d9`
retains the preceding installed tree.

After reloading only Liska and refreshing the selected ChatGPT tab, the
authorized request-scope action was clicked exactly once. One temporary tab was
created and later absent from the complete tab list; no Show-more action or
retry occurred. The exact public terminal receipt was `Request scope observed;
pseudonym hidden; response owner unresolved.` No digest was read or exposed.
This accepts only the bounded evidence action. It still does not identify an
account or response owner and grants no slot, catalog, baseline,
update-discovery, capture, export or scheduler authority.

## One-target resumable Claude baseline — installed all-held no-op accepted

[ADR-104](docs/adr/104-claude-manual-baseline-attempt.md) connects the accepted
slot/catalog/paused-seed/candidate boundaries to one actual manual operation
without widening the historical provider owner or ADR-099/101 records. The new
separate execution database is the only mutable authority. Batch size is one;
one outstanding attempt is allowed; every reopen is paused. Current
`12 holds / 12 same` remains a strict zero-work no-op and does not create the
operation database.

A plain unresolved seed target is eligible only without a candidate. An exact
retained ADR-101 candidate may authorize a distinct later observation for a
held or new conversation without changing or lifting the historical hold;
`incomparable` is not claimed to prove a provider version change. Simultaneous
unresolved plus candidate evidence is ambiguous and stops. Another slot,
scope, collection, seed or conversation cannot lend authority.

Before a lifetime charge, a generation-specific Arm proves the exact popup,
worker, foreground tab and pinned content document in both message directions,
with current permissions and visible source. A separate one-use JIT grant after
lazy module loading rechecks those facts immediately before the only structured
Claude detail request. Local visibility loss is sticky. Missing Chromium sender
metadata, popup/source loss, a replaced document or a losing reservation CAS
causes zero database creation/charge/provider/sink effects.

The request is capability, not workspace proof. Its own response must contain
the exact organization/workspace pair matching the immutable scope before body
acceptance or staging. Mismatch or absence records one charged, fenced attempt
and zero destination writes. No DOM fallback, navigation, autoscroll,
pagination, attachment acquisition, isolated Artifact, retry or automatic next
target is admitted.

Obsidian is the only v1 destination. Artifacts are precommitted and written in
raw → manifest → canonical order; success requires exact readback length and
SHA-256. A proved empty detail confirms raw+manifest only and invents no
canonical/Markdown. Large raw above 16 MiB and canonical above 32 MiB use a
separate attempt/document/descriptor-bound manual stage route; ordinary export
tokens cannot authorize it. Partial, scope-stopped and unknown outcomes retain
only factual verified prefixes and are never silently eligible again.

Reserved work resumes only from a fresh exact-source Inspect, fresh assertion
and the same operation/attempt/capture IDs without a second charge. In-flight
loss becomes unknown. Source-read and Recover-CAS failures preserve already
observed charge/artifact lower bounds without adopting a lease; a vanished row
cannot be recreated. Closing or reopening the popup reads only and never
redispatches.

The final parent high-signal matrix passes 93 files with one skipped and 2,557
tests with two skipped. Core coverage is 95.94% statements, 94.10% branches,
98.68% functions and 98.49% lines; content/stage coverage is 98.35% / 98.14% /
98.11% / 99.33%; popup coverage is 98.12% / 94.59% / 100% / 98.58%.
Production build and full service-worker closure pass, preserving separate
Claude API/manual dynamic chunks. Independent Sol and senior Astra rechecks
report no remaining P0-P2 finding.

An isolated headless Chrome harness passes nine physical IndexedDB checks with
one lifetime charge, unknown recovery, six rejected mutation attempts, zero
page/scenario network API calls and zero residual rows. Its loopback DevTools
control websocket is declared separately and is not counted as a page-network
call. The harness used a network-disabled `file://` origin because headless
Chrome blocked the extension page. It proves browser IndexedDB lifecycle/CAS,
not MV3 sender parity.

On the same exact installed 72-file build, the existing primary Claude slot and
visible personal Claude chat were selected, and **Inspect only** was clicked.
Its exact fixed receipt reported `Eligible targets in this context: 0`, no work
started, paused between actions, account completeness unknown, request budget
charged `0 of 1`, and verified artifacts `0`. Start remained disabled and was
not clicked; no positive detail/readback path was invoked. This accepts the
installed popup/worker/local-source all-held no-op only. Because that path does
not Arm content, it does not establish popup/worker/content sender parity,
provider response scope, operation-database absence by independent enumeration,
or real-vault producer/sink behavior. Positive evidence still waits for a
naturally eligible target and a separate explicit click.

## Claude control-state recovery and portable-capsule boundary — 2026-12-11

The installed extension opened under the same Comet profile and extension ID,
but its prior account-catalog/control IndexedDB state was absent. The canonical
Claude archive remained intact. The observation does not establish why storage
disappeared or prove continuous browser-profile state.

The normal Liska path created a **new explicitly named** local slot and fresh
owner from the currently visible personal Claude context. The fixed receipt
reported 2 requests / 2 pages, 12 targets / 12 markers, terminal active and
terminal-empty archived lists, matching header pair, `owner-committed`, false
account completeness/authorization and zero detail requests/downloads. After a
real extension reload, the new slot remained present.

The preserved archive selection independently matched 42 files / 2,187,461
bytes and 12 manifests / 29,299 bytes. The manifest-only catalog retained 12
unique entries and 9 unassociated files without changing selected bytes. An
explicit slot selection and archive attestation previewed 12 observed targets,
12 manual holds and zero unresolved/outside/invalid/repeat entries, then saved a
new paused baseline with zero operations. A second real extension reload plus
Inspect returned zero eligible work, zero charged reads and zero verified
artifacts. This is a new baseline; lost historical slot/collection IDs, markers,
decisions, operations and permissions were not reconstructed.

[ADR-105](docs/adr/105-private-claude-owner-recovery-capsule.md) therefore
prioritizes an export-only private capsule before durable ChatGPT scope binding.
The capsule is limited to one validated pristine paused slot/owner/seed and has
no import, provider, execution, archive-write or scheduler authority. The
implementation and installed private-file acceptance are now complete; import
and every wider authority remain separate future gates.

The private page prepares exactly three original canonical records through
existing-only readonly storage, paired source/absence observations and the
existing Claude-operation exclusion. It requires an explicit collision-safe
slot selection and acknowledgement, rejects query/fragment/top-frame variants
before storage access, invalidates prepared bytes across navigation and leaves
Save as a separate trusted Blob action with no automatic retry. The final
source review found no material defect after those URL, duplicate-label and
repository-private-label repairs.

The focused final matrix passes 9 files / 70 tests plus clean TypeScript and
format checks. The broad run passed 453 files / 14,253 tests with 3 skipped;
two exact `dist`-integrity harnesses correctly rejected a concurrently running
production build, then passed 77/77 when rerun serially against a quiescent
tree. Lint has zero errors and the repository's existing warning-only notices.
The production build contains 79 files / 6,538,311 bytes; its private page keeps
`connect-src 'none'` and `form-action 'none'` and is absent from web-accessible
resources. The 2,914,544-byte ZIP has SHA-256
`34cb4282d4d79aabc5db2a91961873b7e4d9a3d00b990b841d381dd6b4343a22`;
all 79 ZIP entries match `dist` by path, length and SHA-256. No installed page,
download or source-record mutation was claimed by that pre-merge evidence.

PR #188's exact reviewed head `f21000d` then passed CI, Code Review and Security
Review without findings or review threads and merged as `2716022`. A fresh fetch
proved the reviewed head is an ancestor of the new `origin/main`. The exact
reviewed 79-file build was installed byte-identically at 6,538,311 bytes with
aggregate SHA-256
`e4af38e2ea01a7a3866bed391aeeacc6ecc6647e6ea4216b9676112997bfd173`;
manifest SHA-256 is
`b6b0974867abca20128e172b4255b1a8528ddd985bb45f4dccd2cf345753c235`.
The preceding installed tree remains in a unique rollback.

After reloading only Liska, the new private page was opened through its popup
link. One explicit slot selection and acknowledgement prepared exactly three
records and no file; a separate Save As retained one 18,618-byte capsule under
the provider-level chat-export root. The page honestly reported `unknown` after
the chooser exceeded its 30-second observation window, while the browser later
reported the completed download and independent disk inspection verified the
schema, purpose, fixed role order, envelope hash and all three payload hashes.
Account completeness and execution authorization stayed false; candidate and
manual-attempt counts stayed zero.

A second private-page preparation after the first save produced another
18,618-byte file that was byte-identical to the retained capsule. This proves
the three canonical source records remained unchanged across the export and
also exercises deterministic installed output. The temporary verification copy
was removed after the exact comparison; the retained capsule remains private.
No provider request, archive mutation, import, restore or execution occurred.

## ChatGPT local request-scope association — consented implementation

On 2026-12-12 the user explicitly accepted durable local retention of the
ADR-096 request-scope pseudonym under its linkability and guessing limits. Raw
header input remains transient; account/principal/response owner remain
unresolved; catalog, capture, update-discovery, export, execution and scheduler
authority remain closed.

[ADR-106](docs/adr/106-chatgpt-local-request-scope-association.md) keeps the
strict ChatGPT local-slot `/1` bytes and database unchanged. One immutable
association lives in a separate rollback-isolated database keyed by the stable
slot ID. Retention uses only an exact same-worker final observed-and-closed
ADR-097 receipt through a short-lived two-step consent handle; a worker restart
cannot reconstruct eligibility from the old public final view. Exact equality
is idempotent, a different key conflicts without rebind, Rename follows the slot
ID, and explicit digest-free Inspect/Forget touch no archive.

The implementation adds one canonical 515-byte/16-record sibling registry,
strict worker route, same-worker-only receipt witness, single-use expiring
consent handle and selected-slot Settings controls. Inspect and Forget do not
initialize missing storage; only exact Retain may do so. Rename and association
mutations share a worker-local exclusion through the actual transaction terminal
event. A final review repair clears every previous Inspect result after Retain or
Forget, so each later `present → Forget` or `absent → Prepare` path requires a
fresh explicit readback.

The final relevant matrix passes 95 files with one skipped and 2,382 tests with
two skipped. TypeScript, formatting, Idea Threads validation, production build
and package checks pass. Lint has zero errors and the same 55 pre-existing
warning-level notices. Two independent reviews report `ready` after the UI
readback repair and wiring-only file extraction.

The serial all-files run passed 459 files / 14,321 tests with one file and three
tests skipped. One unrelated synthetic provider lifecycle harness emitted an
empty receipt under the combined run and failed its JSON parse; the exact
harness then passed 65/65 in isolation. Exact-head CI remains the authoritative
coverage gate rather than reclassifying that resource-contention failure.

Fresh `dist` contains 79 files / 6,563,490 bytes; the private schema/database
literals occur only in the worker bundle and permissions are unchanged. The
2,921,549-byte ZIP has SHA-256
`5a470f9a4b4dc480c740decd453da6707bea59f153b4d42f4384249af4363199`;
all 79 entries match `dist` by path, length and SHA-256. No installed/native
storage or fresh provider observation is claimed yet.

### Installed checkpoint — retain/readback, Rename and Forget isolation proven

On 2026-12-13 the reviewed PR #190 head `352e991` was already merged as
`79850f9`. The installed Comet tree and reviewed `dist` each contained 79 files
and 6,563,490 bytes with zero path/length/SHA-256 differences. Before Retain,
the extension-origin IndexedDB files contained no physical match for the
binding database name after slot inventory and explicit absent Inspect.

One separately authorized fresh ADR-097 observation returned only the
digest-free public receipt `Request scope observed; pseudonym hidden; response
owner unresolved.` Its temporary tab appeared and closed without Show more or
retry. Explicit slot selection, absent Inspect, acknowledgement, Prepare and
Retain then produced `Local association retained`; the binding database name
appeared physically only after Retain, and a separate keyboard-driven Inspect
reported `A local association is retained. The pseudonym stays hidden.` The
presentation label was changed and restored through normal Rename actions;
fresh Inspect still reported the association present. No private label, digest,
scope key or slot/session identifier is recorded here.

This is a partial installed checkpoint, not final acceptance. Exact
action-time-confirmed Forget removed only the association; its mutation receipt
reported that the slot and archives were unchanged, and a separate Inspect then
reported no local association. By the time the explicit re-retain path reached
Prepare, the current worker no longer held an eligible closed observation, so it
stopped `evidence-unavailable` without writing or retrying. The association is
currently absent. One separately authorized fresh observation,
re-retain/readback and extension reload persistence remain open. The only
provider tab belonged to the earlier authorized observation; the retention,
Rename and Forget actions launched none. Local
receipt `LISKA-CHATGPT-LOCAL-SCOPE-ASSOCIATION-INSTALLED-CHECKPOINT-20261213`
stores only these safe aggregates and nonclaims.

This slice launches no observation or provider request. If installed retention
has no eligible same-worker receipt, one fresh ADR-097 observation requires its
own explicit authorization. Before the association becomes a dependency of
catalog admission or update discovery, a separate private export-only recovery
artifact remains required.

## ChatGPT private Backup Center custody — implementation ready

Two further separately authorized installed observations each reached the
public digest-free `observed` receipt and cleaned their temporary tab, but the
worker-private witness disappeared before the later popup Prepare action. Both
attempts stopped `evidence-unavailable` without retaining or retrying. Together
with the earlier post-Forget stop, this proves that faster popup navigation is
not a reliable Manifest V3 consent transport. The local association remains
absent.

[ADR-107](docs/adr/107-private-backup-center-scope-custody.md) replaces only
that transport. A trusted popup action opens an exact private extension page
from the active ChatGPT source. The page lists existing local slots read-only
and requires explicit Inspect, acknowledgement, one bounded observation and a
separate Retain click. It holds only an opaque one-shot capsule in private
module memory; no digest, scope key or raw input enters page UI, DOM, URL,
history, logs or exports. A session-only commitment binds the capsule to the
exact page document/tab, source, slot revision, observation generation and
expiry, plus a nonce-salted proof of the exact source URL without storing that
URL, so a replacement worker can validate it. The commitment is consumed
before the source is reread and before the unchanged binding transaction;
sources already closed, moved, discarded, loading, unsupported or at a
different URL, plus page reload/replacement, copying, expiry, generation change
and replay fail closed. A completed same-URL source reload may be
indistinguishable once loading ends, and the final tab snapshot cannot be held
atomically through the later IndexedDB commit.

The implementation adds no manifest permission or web-accessible resource and
does not widen the public observer or dormant compatibility worker route. The
old popup association panel/controller is removed, leaving Backup Center as the
only visible association workflow. Existing binding bytes, equality/conflict
behavior, Rename exclusion, transaction-terminal truth and binding-only Forget
remain unchanged. Retain itself still launches no provider request and grants
no catalog, capture, update, export, sync or scheduler authority.

Focused parent verification passed 8 files / 259 tests; independent final review
ran 9 files / 263 tests and reported `ready`. TypeScript, production build,
service-worker runtime closure, formatting and `git diff --check` pass. Lint has
zero errors and the repository's existing 55 warnings. The earlier pre-review-fix
all-files run is not treated as current-head evidence; exact-head CI remains the
whole-repository gate.

Installed acceptance is still separate. It requires the reviewed build, one
explicitly authorized fresh observation through Backup Center, deliberate
worker inactivity without reloading the extension/page, Retain and present
readback, exact Forget/absent isolation and proof that Retain opened no provider
tab. No such installed result is claimed yet.

## Claude/DeepSeek aggregate provider budget — merged

PR 107 merged reviewed head `dbab233` as `acccd3b` and addresses the current-main
Security Cloud finding that Claude and DeepSeek could repeatedly traverse
provider-controlled block, attachment and metadata collections without one
aggregate work boundary. The candidate adds a shared typed
`ProviderContentLimitError` and keeps public preflight, inventory and normalizer
calls safe when invoked independently.

Each exact raw artifact is limited to 32 MiB. A traversal admits at most 250,000
visited occurrences and 250,000 emitted blocks; one capture operation shares
2,000,000 auxiliary work units through repeated phases and up to two DeepSeek
destination rebuilds. Items are charged before filtering, deduplication or
copying, including malformed/nonasset entries, empty FILE fragments, Claude
tool-result evidence, nested provider metadata and privacy sanitization.
DeepSeek best-effort inventory, resolver, binding and finalization catches
rethrow the typed limit instead of degrading it into apparent success. The
existing 20,000-node graph and 50,000-asset inventory contracts remain intact,
and ordinary provider failures may still produce the existing honestly marked
DOM-partial fallback.

The affected matrix passes 16 files / 685 tests. TypeScript, Vite and generated
runtime build checks pass; lint has zero errors and only the repository's
warning-level size/complexity notices; formatting and diff checks pass. An
independent reviewer reproduced 19,999 messages across capture plus two
reconstructions at 1,139,952 shared work units, the accepted 16-level metadata
boundary, linear repeated-attachment source-ref handling and fail-closed
conflicting metadata. It reported no remaining concrete bypass or regression.

Published-head Code Review subsequently found one P2 in evidence retention. A
limit raised during normalization already had a verified raw/manifest companion,
but rethrowing the exact limit error prevented the outer provider extractor from
recovering that pair for DOM fallback or staged navigation cleanup. The narrow
follow-up stores only that exact error-to-companion association in a content-layer
WeakMap, rethrows the same typed error and leaves early limits companion-free.
Claude and DeepSeek now retain raw evidence through successful and failed DOM
fallback and abort staged evidence after navigation; Claude also reports the
stable limit code instead of `unknown-error`. The four focused suites pass 113
tests and the full production build passes. No browser or durable
destination-write acceptance is claimed yet.

The exact Security Cloud detail UI currently cannot administratively close the
older repository-scan rows: `STATUS` is read-only, `Fix with Codex` opens a chat,
and the only list action is CSV export. The connector close endpoint is limited
to versioned commit-scan findings. Nine older categories are source-remediated
on current `main`; the default-port item is an intentional compatibility policy
and must not be mislabeled `Fixed`. The other two current findings—stronger
Obsidian process identity and third-party executable code-block processors—stay
separate from this patch.

## Durable capture-loss diagnostics — installed candidate

Branch `codex/durable-loss-diagnostics` adds a privacy-bounded historical loss
contract for ordinary legacy-provider Markdown. Two always-on frontmatter keys
carry only sorted, deduplicated schema-1 codes:
`history-load-partial` and `image-capture-failed`. They mean that Liska
positively observed those conditions during an attempt associated with the
document; absence never proves completeness, and a later successful attempt
does not erase earlier evidence.

Only an explicit partial history-loader outcome qualifies. Disabled loading,
missing configuration/container, and unknown outcomes remain unclassified. An
image diagnostic requires an identified image capture attempt that failed;
intentionally disabled export, Clipboard omission, and destination write
failures are separate conditions. Existing human-facing warnings remain, but
their URL, filename, exception, response, and localized prose never enter the
durable fields.

The background boundary accepts only an own enumerable bounded array of exact
codes. Unknown schema/codes, duplicate owned keys, malformed lists, accessors,
hidden or inherited data, symbolic extras, and ambiguous future blocks fail
closed. Save-note validation now precedes JSON sizing so a hostile diagnostic
getter cannot execute during size measurement.

Append merges diagnostics as a historical set. A same-message-count run writes
only when it contributes a new code, preserves the body and line endings
byte-for-byte, and reports that metadata changed without claiming new messages.
Repeated evidence is a no-op; shorter captures cannot annotate longer notes.
Ordinary message-boundary and final-Markdown checks remain authoritative for
real appended tails.

Independent review found and closed the parser/integrity family before commit:
a metadata-only update no longer normalizes a mixed-EOL user body; only an
exact `---` line closes frontmatter; and, after masking the one canonical block,
any other literal, escaped, quoted, tagged, anchored, explicit, flow, or folded
mention of the owned key family fails closed. Focused regressions cover those
forms and the exact mixed-EOL PUT body.

Markdown safety may neutralize an unsuccessful private image placeholder before
destination resolution. File, Obsidian and stripping paths now remove the
expected line-isolated neutralized grammar and never convert it back into an
active embed, even if an image with the same ID is supplied. An anomalous
inline, code or HTML-shaped marker stays inert instead of being deleted and
joining surrounding tokens. This closes the private `g2o-image://` residue
exposed by the first exact producer canary without weakening remote-image,
fenced-code or message-boundary protections.

ADR-044 records the semantics and the deliberate boundary: schema 1 does not
cover post-Markdown File image failures, Obsidian destination image failures,
intentional Clipboard omission, derived HTML, or current-completeness
assessment. The current integrated tree passes all 234 test files: 8,002 tests
passed and one existing test skipped (8,003 total), with one worker. Coverage
remains above the repository threshold at 95.06% statements, 91.76% branches,
98.60% functions and 97.56% lines. TypeScript, the 294-module production build
and service-worker runtime check pass. Full source/platform lint has zero errors
and the same three pre-existing warnings; exact Prettier 3.7.4 and diff checks
also pass.

The exact installed candidate contains 41 files / 1,154,236 bytes. Source and
installed aggregate SHA-256 both equal `8313d728...c0b7`; manifest SHA-256 is
`a79b440e...e8db`, and rollback
`liska-rollback-20261029T024810957Z-71b407980e004e6ea7cb57d759f66cdd`
retains the previous bytes. Native CUA reloaded only Liska and the Gemini page
was then reloaded for the current content script.

One File-only ordinary Gemini canary placed a revoked, undecoded same-origin
Blob image inside the extractor's exact first-priority
`.markdown.markdown-main-panel`; the live clone contained that identified image
with `naturalWidth=0`. One trusted click emitted the fixed one-image failure
warning, retained the real 236,990-byte JPEG with SHA-256
`55ba81ea...f81f`, and wrote a 14,107-byte Markdown note (SHA-256
`a5d81e31...2557`) with exactly `image-capture-failed`. The note contains no
`g2o-image://`, `blob:`, canary ID, neutralized image opener or false local
link. A page reload removed the synthetic node and observer. Obsidian and File
output, auto-scroll and image export were restored; Clipboard and append remain
disabled. Exact-head CI and GitHub reviews remain the merge gate.

## Provider live gates — Gemini Research and Gemini Notebook

A current installed-build canary now distinguishes the two Gemini Research
surfaces instead of treating the report card as an ordinary message. With the
immersive report panel open, File and Obsidian received byte-identical
78,013-byte Markdown documents with one report message. The rendered final
paragraph was visible at the bottom of the panel and matched the saved tail.
With the panel closed, the same page produced a separate byte-identical
9,269-byte ordinary conversation note with eight role sections. The two routes
have different IDs and body hashes; the report contains no ordinary role
sentinels, while the closed view contains four user and four Gemini sections.
Both pairs have valid frontmatter and no checked credential, header, cookie, or
unsafe-URL residue. Serialized `type` is absent by the existing note-generator
contract; `message_count` is present as 1 and 8 respectively. Zero report
footnotes is valid for this source-free sample and is not by itself evidence of
loss.

One current Gemini Notebook canary also completed to File and Obsidian. The
destinations contain six unique message bodies and the same frontmatter
identity/count. File is 44,231 bytes and Obsidian is 43,815 bytes; removing
exactly 208 expected File-only blockquote prefixes makes every line identical.
The citation contract is intact: 362 `m<assistant-index>-<number>` occurrences
resolve to 226 references and 136 unique definitions, with zero duplicate
definitions, unresolved references, orphan definitions, out-of-contract labels,
or checked credential/active-scheme residue. A first verifier incorrectly
looked only for purely numeric footnote labels; the corrected contract and a
sanitized live DOM probe both confirm the existing
`button.citation-marker.chat-bidi-enabled` plus child-label shape.

Perplexity remains a browser-specific live gate, not a demonstrated extractor
regression. The authenticated Comet document is exact `www.perplexity.ai` even
though its omnibox hides `www`; adding the apex host is therefore unjustified.
The installed manifest grants the exact `www` host, but after a hard refresh and
the readiness fallback deadline the page contained no Liska launcher/styles,
and DevTools exposed the page and Comet-agent worlds without a Liska content
script context. Current source would inject after at most ten seconds once the
content script runs, regardless of selector drift. Test the same current build
in a non-Comet Chromium session before changing provider selectors, origins, or
permissions; Comet may suppress third-party content scripts on its own domain.
No provider code changed at this checkpoint.

## Gemini generated-image redirect boundary — live-verified checkpoint

Branch `codex/gemini-image-redirect-boundary` starts at `d45e450`. The
pre-change installed Liska canary twice detected one generated image at
`lh3.googleusercontent.com` but failed capture; File and Obsidian notes were
byte-identical and contained no false image link. Upstream observed the exact
redirect `lh3.googleusercontent.com -> lh3.google.com`.

The local implementation adds only exact `https://lh3.google.com/*` permission
and `https://lh3.google.com` CSP connect origin, never `*.google.com`. Direct
sources still require the original googleusercontent family. Source/final URLs
require HTTPS, no username/password, and the default HTTPS port. A separate
final-response validator admits only that family or exact `lh3.google.com`.
One authenticated fetch explicitly includes browser-managed credentials, omits
referrers, disables cache reuse, and lets the browser follow redirects, without
retry or anonymous/authenticated fallback. Rejected final URLs cancel the
available body before status, MIME, or body reads;
network/final-URL errors are fixed strings without raw URL/exception leakage.
The existing streamed 10 MiB cap and single five-second deadline remain.

Intermediate redirect hops are not observable or validated per-hop; final-host
acceptance is not a full egress proof. Packaged permission expansion may require
re-consent. README, privacy policy, Store draft, ADR-021/027, upstream audit and
security TODO now state that boundary. Prior live/retained evidence of anonymous
403 responses and session-dependent links justifies preserving browser-managed
authentication. Fetch may send eligible cookies to the permitted CDN/redirect
hosts, but Liska never reads or serializes cookie/request-header values or
exposes them to the model, content script, or durable output. URL presence is
reference evidence, not byte availability; stale/failed links never become
fetched claims.

Final authenticated-tree checks: six focused suites / 186 tests, standalone
`tsc --noEmit`, guarded 288-module production build, repository formatting and
diff checks pass. Source/platform lint passes with the same three pre-existing
advisory warnings. Built manifest/worker inspection confirms exact permission/CSP,
authenticated fetch options, and final-URL validation before status processing.
The final full suite passes all 224 files: 7,588 tests passed and one existing
test skipped (7,589 total), with one bounded worker. Only this authenticated-tree
result is the current full-suite evidence.

The exact committed build `ff4d1fa` was installed by the verified unpacked
installer: source and installed inventories both contain 40 files / 1,109,241
bytes, aggregate SHA-256 `31415014...e9d6`, and manifest SHA-256
`602c8cc3...ec80`. Rollback
`liska-rollback-20261028T164747986Z-670cd08cf30c46c880af4b4b4016d953`
retains the previous bytes. Comet reloaded only Liska; an ordinary page refresh
then removed stale connection state before one trusted export.

With auto-scroll enabled, the same small named Gemini chat mounted one decoded
`AI generated` image. The post-fix export wrote a 236,990-byte JPEG to File and
Obsidian; both physical files are byte-identical with SHA-256
`55ba81ea21fb8fad27475bdef5faf4e351772da83a4278809dc92f861869f81f`,
valid JPEG SOI/EOI and decoded dimensions 1024 by 559. Visual inspection of the
local JPEG matches the displayed Gemini image. Each destination note contains
exactly one local link to `conversation-121244f5-img-1.jpg`, the same identity
and ten alternating role sections; all ten normalized message bodies match.
Neither note contains a remote image target or checked `googleusercontent`,
`lh3`, signed-path, cookie, authorization, or request-header residue.

This closes the one-image installed File/Obsidian acquisition and persistence
gate. It does not reveal intermediate redirect hops, cookie eligibility, or
prove packaged-update re-consent/cancellation behavior. The completed static
Codex Security diff scan `088304af-c28d-4408-85ce-15c1f83f299c` found no
plausible changed-code vulnerability and intentionally retained those runtime
questions as partial coverage.

The separate loss-diagnostics gap from those two pre-fix exports is now closed
by PR 66. Schema 1 retains only sorted `history-load-partial` and
`image-capture-failed` codes, never provider URLs or arbitrary exception text;
append merges that historical evidence without rewriting body bytes. An exact
installed Gemini canary preserved the real JPEG and durable failure code while
leaving no private placeholder, `blob:`, canary ID, or false local link. This
still does not claim destination image-write failures or current completeness.

## Confirmed working

- Repository: `la4ox/liska-threadkeeper`; upstream remains `sho7650/obsidian-AI-exporter`.
- Released baseline: `v3.0.0` at `539c1ae`; cleanup work continues from that tagged commit.
- Product identity is `Liska — AI Threadkeeper`, version `3.0.0`; the major version preserves monotonic browser updates from upstream 2.7.13 and marks the independent product/privacy boundary. Release artifacts use `liska-threadkeeper-<version>.zip`. Original MIT attribution is preserved in `LICENSE` and `NOTICE.md`.
- File and clipboard exports work without Obsidian. Obsidian remains an optional output through Local REST API 5.1.0 on exact loopback host `127.0.0.1`. HTTPS health, certificate, and bearer authentication were verified independently on port `27124`. Because Comet's extension service worker did not inherit the tab's self-signed-certificate exception, the browser integration uses the plugin's HTTP compatibility endpoint on `127.0.0.1:27123`. End-to-end DeepSeek sync produced a 2,854,272-byte note with frontmatter `message_count: 1408` and exactly 1,408 rendered role markers.
- DeepSeek signed-in exports use the same-origin history response, reconstruct the selected active branch, preserve Markdown, and optionally include Thinking. DOM/scroll fallback remains available.
- Live DeepSeek export was verified on a 2,803,334-byte conversation: 1,382 messages (691 user + 691 assistant), 690 reasoning blocks, correct first/last roles, and no alternation breaks. It completed in seconds without scrolling.
- DeepSeek now has a provider-specific `liska-capture/1` → `liska-thread/1` adapter on `codex/deepseek-canonical-core`. It preserves exact non-delta history-response bytes, every validated parent/child node, ordered text/Markdown/reasoning/unknown blocks, manifest unknown-type evidence, and a current-node Markdown projection. Durable File/Obsidian outputs receive raw/manifest/canonical companions through provider-bound inline or staged transport; DOM fallback remains explicitly partial and can retain verified raw/manifest evidence after a post-capture normalization failure. The initial metadata-only checkpoint kept every DeepSeek asset honestly `not-attempted`; the later bounded direct-history acquisition path is described below. A post-reload live File smoke on 2026-09-18 preserved a 40,585-byte raw response, a 955-byte manifest, a 67,220-byte canonical archive, and Markdown marked `structured-api / complete`. Raw and manifest hashes linked exactly; all 12 nodes and 11 edges were reachable from one root with no cycle, dangling, or asymmetric link; three reasoning and three unknown blocks remained typed; credential/signed-URL scans of manifest/canonical were clean. The live provider omitted `cache_control`; Liska accepted the self-contained graph while continuing to reject explicit cache deltas.
- A content-free field-shape probe of an older live raw found a `files` array on every message and two populated metadata-only records. The ledger hashes provider IDs into opaque asset IDs, deduplicates only exact IDs, and retains exact raw pointers. Canonical attachment source references now use null provider IDs, so provider IDs and signed transport remain raw-only.
- The public DeepSeek frontend bundle identifies the page-owned metadata resolver as exact same-origin `GET /api/v0/file/fetch_files` with the query key `file_ids`. Bounded live calls for both an older and the fresh synthetic attachment returned metadata but no usable `signed_path`; product code does not call this route and does not copy its bearer, `x-client`, or `x-device` headers. Its URL builder accepts a path under the configured file-service `/api` base and adds resource mode `ty`; this informed validation but does not authorize an active resolver.
- A fresh synthetic 93-byte text attachment supplied `signed_path` in a verified history `FILE` fragment record (`chat_messages[].fragments[].files[]`); the live message-level `files` field was absent. Clicking its card issued no `fetch_files` request; the page performed one direct `GET https://files.deepseeksvc.com/api${signed_path}&ty=r` and received `200 application/octet-stream`, content length 93, and exact source bytes. A later reloaded canary exposed the complementary legacy shape: `message.files` had SUCCESS/id/size but no `signed_path`; after a page-native card click, current-document ResourceTiming contained the exact file-service URL with `initiatorType=fetch` and exact `file_id,state,ty` keys. Liska now inventories both raw locations and, only after raw persistence, merges valid in-band candidates with the newest 512 already-observed timing entries. Every passive URL must pass the full fixed-host grammar, bind its `file_id` uniquely to current verified raw sourceRefs and a recomputed asset ID, and remain runtime-only; in-band wins. The fallback never clicks a card, clears performance entries, or installs an observer, so an attachment not already previewed remains unresolved. Credential-free GETs remain sequential and bounded to 20 attempts, 64 MiB per asset, and 128 MiB total; exact nonempty response URL, passive MIME, declared size, and locally computed SHA-256 are required. Destination results independently govern regenerated manifest/canonical `fetched` claims. Relative `signed_path`, observed URLs, state tokens, and provider file IDs are removed even from degraded canonical blocks and privacy diagnostics.
- Exports require a trusted user click. Programmatic page clicks cannot trigger file, clipboard, or authenticated Obsidian operations.
- Remote image fetch and offscreen clipboard response waits are bounded to five seconds.
- Image-export-enabled append can now persist only images referenced by the verified new tail through strict content-addressed create-only/readback semantics; image-export-disabled append retains text-only placeholder stripping.
- The experimental `liska-capture/1` and `liska-thread/1` archive layers now preserve exact raw artifact bytes separately from a credential-free manifest, verify artifact and manifest SHA-256 provenance, validate/traverse complete branch graphs, and project either `currentNodeId` or an explicit leaf into the existing flat Markdown contract while reporting legacy omissions.
- ChatGPT's live web-history route was confirmed as `GET /backend-api/conversation/{conversationId}`. A local structural probe observed a direct `mapping` graph with a structural root, a current node, and sibling branches; no personal response body, title, conversation ID, cookie, header, or credential remains in the worktree or was committed. The pure normalizer consumes only hash-verified exact bytes, retains all graph nodes and ordered typed blocks, scrubs signed URLs and account/correlation identifiers from the canonical layer with diagnostics, and uses synthetic fixtures only.
- ChatGPT no-scroll capture is enabled for Chromium 111+ behind a trusted click and the narrow `scripting` permission. A marker-gated MAIN-world script runs at document start only in an inactive disposable conversation tab, observes the page-native exact GET response, and never reads or serializes request headers, cookies, account data, or unrelated traffic. Responses up to 16 MiB use the inline verified path; larger responses up to 64 MiB use the staged transport described below. Control state remains closure-private, background re-verifies bytes and SHA-256 in extension context, and only the created tab is closed.
- The ChatGPT bridge normalizes the complete captured graph transiently, projects the selected current branch through the existing Deep Research safety guard, and falls back to marked DOM/scroll extraction on any capture, integrity, normalization, or projection failure. Personal raw response bytes are persisted only to the user's selected durable outputs, never the repository or clipboard. A live Comet smoke exported 28 current-branch messages (5 user + 23 assistant role markers) while only 5 turn elements were rendered in the DOM, wrote a 31,187-byte Obsidian note, emitted no fallback warning or capture failure code, and left zero marker tabs open.
- ChatGPT capture authorization now treats `sender.tab.url` as the exact current conversation capability while allowing `MessageSender.url` to retain an older same-origin document path after ChatGPT `history.pushState` navigation. Live Comet smokes passed in both directions between ordinary and custom-GPT chats without reload, and a legacy loss-test that redirected from `/c/...` into a project/custom-GPT route completed structured capture without a capture-failure code.
- The fresh private-corpus pass completed structured capture for a branch-heavy conversation and the largest current positive sample. The latter preserved a 13,117,554-byte raw response with matching manifest length/SHA-256, complete graph/branch claims, and a 29,201,569-byte canonical archive.
- Real ChatGPT Canmore messages are now typed at message level instead of flattened as text. A live Canvas recapture retained 10 calls and 10 results as exactly 20 ordered `canvas_event` blocks (2 create and 18 update halves), with no text duplicates, duplicate content metadata, or invalid raw pointers; the exact raw artifact remains the lossless authority.
- The first explicit branch-view slice is live-verified in Comet. The established `Bring thread home` button still exports the provider-declared current path. A separate trusted `Choose branch` control captures and normalizes the complete graph once, builds an iterative deterministic leaf catalog, shows only bounded visible user/assistant previews in a local picker, and projects exactly the selected leaf. A two-leaf private smoke exported both ordinals independently to Downloads and Obsidian from a 725-node graph with one branch point. Both captures produced raw/manifest/canonical companions; each 1,862,119-byte raw matched its own manifest size and SHA-256, and each canonical archive retained schema `liska-thread/1`, 725 nodes, two leaves, and one branch point. The selected Markdown views contained 619 and 66 legacy-renderable messages; the differences from the picker's 651 and 73 canonical message counts were exactly accounted for by explicit non-user/assistant and empty-message omission warnings. Provider node IDs never enter picker DOM or filenames. Selected notes carry capture/branch provenance, use capture-scoped filenames, and bypass append mode so an alternate branch cannot be merged into the ordinary conversation note. Cancellation writes nothing; failures before or after selection never substitute the rendered current branch.
- The all-branches slice is live-verified in Comet. The same trusted picker can choose `Export all branches`; Liska reuses that single capture/normalization, commits raw/manifest/canonical once per durable destination, then reconstructs and writes one leaf at a time followed by a content-free index. A live two-leaf bundle produced exactly two leaf notes plus one index in both Downloads and Obsidian, with one capture directory and three companion files per destination. The companion bytes were identical across destinations; the 1,862,119-byte raw matched its manifest length and SHA-256; canonical retained schema `liska-thread/1`, 725 nodes, two leaves, and one branch point. Both index links resolved in both destinations, leaf frontmatter retained ordinals 1/2 and rendered counts 619/66, and neither the serialized index nor any leaf filename contained the provider conversation ID or URL. All-branch notes and links use capture-scoped identity and the platform origin. Canonical-only leaves receive explicit stubs rather than disappearing. Clipboard is skipped with one compact warning, progress is reported in ten-branch steps, and a destination receives its index only after every leaf file there succeeds. The catalog retains only targets, counts, and unique suffixes: tests cover 12,000-node depth, a 2,000-node shared prefix with 400 leaves without prefix multiplication, and an 80-leaf sequential bundle with no branch-count ceiling.
- ChatGPT attachment references now receive an offline-first capture ledger before normalization. A content-free structural probe of 16 locally saved raw snapshots confirmed coexisting `sediment:`, older `file-service:`, and metadata-only ID forms without emitting message text, filenames, IDs, URLs, or transport values. The inventory handles content parts plus metadata `attachments`/`files`, deduplicates only exact IDs or exact pointers, keeps same-name ambiguities separate, maps each opaque SHA-256-derived ledger ID to exact raw pointers, and records `not-attempted` rather than falsely claiming unavailable or fetched. A malformed or ambiguous inventory degrades only asset completeness to `unknown` with a stable warning; it does not destroy the verified raw capture.
- The attachment ledger is live-verified in Comet on a private ChatGPT capture without inspecting message bodies, attachment names, IDs, or transport values. The manifest and canonical archive each contained seven assets—four `image_asset_pointer` sources and three metadata records—all in `not-attempted`; every manifest raw pointer resolved to an exact object in the verified raw artifact. Four transport references remained only in raw evidence, while manifest and canonical contained zero `sediment:`/`file-service:` values and zero signed-query markers. The capture directory contained only raw, manifest, and canonical JSON. Downloads and Obsidian copies were byte-identical for all three files, and the raw length/SHA-256 matched its manifest.
- A bounded live route probe on that capture confirmed three `file-service:` image pointers matching three metadata IDs plus one distinct `sediment:` pointer. All four rendered sources used exact same-origin `GET /backend-api/estuary/content` with the query-key schema `cid,id,p,sig,ts,v`; values were never emitted or retained. The four responses were successful `200 image/png` transfers of approximately 1.40, 1.98, 2.59, and 2.77 MiB. Inspection of the already loaded public ChatGPT frontend modules—without another private-data request—confirmed that both pointer schemes are stripped to a file ID, then resolved through the frontend's `/files/download/{file_id}` API helper with conversation context and inline intent; success yields `download_url`, while `file_not_found` and `file_expired` are explicit provider error codes.
- Earlier file-ID resolver work established that Liska must never reconstruct provider authorization or read header/cookie values. The current boundary observes only an exact page-owned helper response, validates its signed same-origin content URL, and performs one browser-authenticated same-origin content GET. Chrome attaches eligible session credentials; extension code never reads, copies, serializes, logs, or persists them.
- Asset acquisition evidence is now fail-closed. `fetched`, `expired`, and `failed` require an attempt timestamp; `not-attempted` and `declined` cannot claim one. Every fetched manifest asset must have exact runtime bytes whose record, length, and SHA-256 are reverified before normalization, and fetched canonical assets require a local path, byte length, and hash. The initial JSON-only ChatGPT companion builder still rejects runtime asset bytes; a separate binary-aware finalizer can accept them only after destination results exist, so no ordinary capture can publish a dangling `fetched` claim. Stable provider file IDs remain only in local canonical source references; signed URLs and `sediment:`/`file-service:` transport values remain raw-only.
- The staged binary persistence route is now connected only to the explicit ChatGPT image-export path. Verified runtime assets are handled sequentially; each crosses Chrome 111 JSON messaging only as independently canonical 512 KiB chunks, is staged under an exact random ID in extension-origin OPFS, and is rechecked for byte length and SHA-256 before output. Persisted names are capture-scoped `assets/<sha256>.<allowlisted-extension>` paths; provider filenames, IDs, signed URLs, and credentials never enter them. Clipboard is rejected; active SVG/HTML/script and macro-capable formats are rejected; File and Obsidian report independent per-asset outcomes; Downloads confirms the actual terminal path after `uniquify`; Obsidian uses no-overwrite preflight plus binary readback/hash verification. A failed release retries one exact abort and reports `binary-stage-cleanup-deferred` if deletion remains unconfirmed. Unconfirmed Downloads ownership is first persisted as a null-ID provisional record, atomically receives Chrome's numeric ID when available, and is reconciled by top-level terminal/startup listeners after MV3 worker suspension or browser restart. The local record is bounded and contains only download ID, random stage ID, extension Blob URL, and timestamp—never archive content or provider identity. A current worker keeps ownership across File and Obsidian siblings; a fresh worker exact-cleans orphaned ownership. Aged exact remnants are pruned only in bounded recovery.
- The staged route is live-verified in Comet with a six-byte synthetic asset and no ChatGPT request or conversation-body read. With Obsidian intentionally stopped, Downloads still succeeded independently and retained exact bytes `00 01 02 03 FE FF` with SHA-256 `7ea646958715ed687aa9ac2f5d785feb1a93411f4f25fdd6c7fcc6ab07fdf0e3`, while Obsidian returned the fixed preflight failure. After Local REST API resumed, a fresh capture wrote byte-identical content-addressed files to both `D:\Downloads` and the configured Obsidian vault, with no warning or error. The temporary trusted-click smoke content script existed only in ignored generated `dist/`; a clean production rebuild removed it and its manifest entry. Two stale generated duplicate files that blocked Vite output cleanup were removed exactly; no source or user archive was deleted.
- The page-owned ChatGPT attachment boundary now has a separate post-persistence opaque resolver observer for the experimental replay route. It opens only after at least one destination has durably written and reverified the initial replay raw. Because ChatGPT defers attachment rendering in hidden documents, the trusted-click observer tab is briefly foregrounded and then exact-closed. The exact marker-gated hook checks only the native plural request URL/method, credentials mode, boolean authorization membership, status, and JSON media type; it reads no plural source body or header value and dispatches zero singular graph requests. A live foreground smoke proved that the earlier two-second window could still open after ChatGPT's cached UI had already requested its image. The corrected state machine starts a dedicated non-extendable eight-second window immediately before the eligible plural source fetch and publishes only after both source `200 JSON` validation and window expiry, in either order. Current public ChatGPT bundles then exposed a second compatibility gap: manual `Vbt` uses `/files/download/{file_id}` with an optional same-conversation `check_context_scopes_for_conversation_id`, while automatic file display/cache can use `/calpico/chatgpt/files/{file_id}`. The observer now accepts only the exact legacy two-key query in either order, the exact scoped three-key query in six orders with both IDs equal to the captured conversation, or the exact query-free Calpico path. Extras, duplicates, aliases, fragments, suffixes, and mismatched IDs fail closed. It still accepts at most 32 responses of 64 KiB each. Background independently revalidates exact shape, base64, length, SHA-256, JSON, signed-URL conversation binding, and committed-raw provider-ID correlation before returning an opaque key plus transient URL. Fresh independent reviews found no material P0-P2 defect.
- Destination-honest attachment orchestration remains trusted-click and raw-first: only raw-successful File/Obsidian destinations continue, Clipboard cannot receive archive binaries, and a zero-asset ledger skips resolver work. The legacy file-ID checkpoint remains metric-only and never acquires bytes. Interpreter acquisition is a separate exact route; it fetches resolved bytes immediately before the remaining-only legacy audit, shares one bounded budget across families, stages once, and writes destination-specific manifest/canonical truth.
- The Standard Codex Security scan of revision `3aa2e8d` reported one medium and six low findings with partial repository coverage. Static follow-up confirmed the useful engineering claims while narrowing the ChatGPT navigation consequence. This working tree closes four relevant boundaries: Deep Research identity is now SHA-256 content-addressed rather than title-only; collision-renamed Obsidian notes use the same resolved namespace for images and wikilinks; common credential aliases are removed from canonical provider extensions and URL queries; and temporary ChatGPT capture is conversation-bound. These fixes are offline-verified but not yet live-browser verified.
- Legacy Markdown warnings now distinguish retained attachment references/metadata from binary files. They no longer imply that omitted attachment bytes were saved merely because canonical JSON succeeded.
- Obsidian archive companions are transported to Local REST API as `application/octet-stream` while retaining `.json` filenames and manifest media types. This avoids the plugin's `application/json` parser/re-serializer and preserves exact bytes for binary readback. Obsidian-only and immediate File+Obsidian live smokes produced Markdown plus raw/manifest/canonical companions; each raw matched its manifest byte length and SHA-256, and all three archive files were byte-identical across Downloads and Obsidian. Fixed allowlisted stage codes report preflight/PUT/readback failures without exposing paths, identifiers, API responses, or exception text.
- `npm run build` and platform lint pass. ESLint has no errors and three pre-existing warnings outside the first-release changes.
- DeepSeek archives/verified attachments and Obsidian API-key hardening were integrated by [PR #10](https://github.com/la4ox/liska-threadkeeper/pull/10), merged at `ef24f3e` in current Git history. The earlier separate draft PR #8/#9 and pending combined-smoke statements are historical: commit `d30d666` records the successful 2026-10-01 File+Obsidian canary with byte-identical raw/manifest/canonical/binary artifacts. Runtime secret reads remain fail-closed; popup saves use the validated, serialized worker route. This is a history reconciliation, not a newly run live check or a release claim.
- ChatGPT checkpoint [PR #7](https://github.com/la4ox/liska-threadkeeper/pull/7) is merged at `588d390`. The later combined DeepSeek/Obsidian integration is anchored by `ef24f3e`; release/tag decisions remain explicit.

## Important limits and risks

- Obsidian browser sync currently sends the bearer over unencrypted HTTP on the local loopback interface because the extension service worker cannot use Comet's tab-scoped certificate exception. The Local REST API binding and Liska's privileged URL validation both restrict this route to exact host `127.0.0.1`; never expose or rebind it to a LAN or Internet interface. HTTPS remains enabled for clients that can explicitly trust the plugin certificate.
- ChatGPT no-scroll current-branch export is live-verified in Comet. DOM/scroll extraction remains a marked fallback for unsupported browsers, provider drift, unavailable document-start state, oversized payloads, and any failed integrity/normalization/projection check.
- The first trusted-click attachment stress smoke on a long branch/voice/Deep-Research conversation failed before raw capture with the stable `conversation-request-timeout` code. The attachment orchestrator therefore never observed resolvers, fetched bytes, or wrote a destination manifest. Read-only structural diagnostics found only six rendered turn nodes; the 479,837-character `client-bootstrap` JSON contained route/session metadata but no `mapping`, `current_node`, or conversation graph. The 142 public JavaScript modules already loaded by that ChatGPT build contained no literal legacy `backend-api/conversation` route. A user-approved reload of only a duplicate test tab, observed without request/response bodies, headers, cookies, or message text, identified the replacement page-owned request: `GET /backend-api/conversations/{conversationId}?include_has_versions=true&num_turns=10`, returning `200 application/json`. The legacy singular endpoint was not requested. Both branch controls enter the same structured capture before catalog construction, so branch count did not cause the timeout; `Choose branch` merely refused the partial DOM fallback. The `num_turns=10` request may itself be partial, so its response structure must be classified before Liska can mark any graph complete. The first CDP buffer no longer retained that response body when structural-read approval arrived; no raw body was read or saved. Later approved reloads, including a cache-bypassing reload whose cache setting was immediately restored, reused provider-managed page state and emitted no plural conversation request. A separately created ephemeral tab, armed on the neutral ChatGPT origin and closed after one target navigation, also inherited that shared state and emitted no plural request. This drift motivated the separate `A-strict` opaque-template experiment rather than another DOM-scroll fallback.
- A read-only static inspection of the locally installed green AI Exporter `4.4.1` package explains its fast `718/718` preview without reading browser storage or message content. Its document-start page-world bridge wraps ChatGPT `fetch`, captures the value of `Authorization` plus `chatgpt-*`/`oai-*` headers in page memory, exposes them to the content script, reads `oai-did` from `document.cookie`, and explicitly performs `GET /backend-api/conversation/{conversationId}` with those headers and `credentials: include`. It therefore bypasses the virtualized `num_turns=10` UI path and still receives a full `mapping` from the legacy singular endpoint in one request. Its parser does not preserve that graph: by default it selects the reachable leaf with the greatest `message.create_time`, flattens the root-to-leaf path, and never consults `current_node`. An internal `otherBranchMessages` projection exists behind `includeAllBranches`, but no ordinary caller enabling it was found; the preview count is not proof that alternative branches were retained.
- The green AI Exporter preview handoff itself is local: the flattened result is stored in extension IndexedDB `chatPreviewDB.chatMessages` with a default seven-day retention and then opened by ID. Its privilege/privacy surface is much wider than Liska's: `*://*/*`, `cookies`, document-start injection, captured bearer/device headers, Google Analytics, remotely enabled Sentry, and header-rewriting rules for Notion/Googleusercontent. PDF export explicitly sends the normalized message payload to `api-service.saveai.net/api/v1/make/power/pdf` (or its unauthenticated limit route) and downloads the returned URL. Explicit Notion export similarly uploads Markdown before importing it. Routine preview creation was not found to upload the conversation body, but ChatGPT conversion failures may send structural context such as mapping counts and root/leaf node identifiers to Sentry; success telemetry also leaves the machine.
- A focused Sol Max architecture review recommends an `A-strict` active-capture experiment and rejects explicit credential extraction as a fallback. The marker-gated MAIN closure may retain a clone of one exact branded plural-conversation `Request` only after verifying exact origin/path/query/UUID, no `fetch(request, init)` override, acceptable credentials, and boolean authorization-header presence. A new singular-endpoint `Request` may copy that `Headers` object opaquely inside the same page realm, but must not read, iterate, serialize, log, message, or store header/cookie/token values. It must use a fresh abort signal, exact same-origin URL, `GET`, `redirect: error`, `cache: no-store`, one dispatch, no retry, and the captured previous fetch. Explicit bearer/device extraction like the green exporter remains forbidden. The strongest residual risk is operational rather than Fetch semantics: provider-managed warm state may suppress every eligible template request in a disposable tab.
- The disabled-by-default `Experimental ChatGPT metadata probe` is implemented without active replay. It has a separate exact message/response contract, a 45-second page deadline inside a 50-second disposable-tab envelope, and exact late cleanup. Two initial warm Comet runs against the current ChatGPT build reached the exact branded plural request and returned `init-present`; after adding value-free RequestInit classification, two further runs after a full extension/page reload both returned `eligible-init-empty` in 6–6.5 seconds with Obsidian intentionally stopped. The probe made zero singular dispatches and exported nothing. A live-discovered ordering bug that required a reachable Obsidian output before the no-output probe is fixed and regression-tested. The MAIN observer classifies RequestInit without reading property values: only absent, null/undefined/ordinary empty, or ordinary exact `signal`-only shapes can proceed to response metadata; header/body/method/credentials-bearing, unknown, custom-prototype, polluted-prototype, throwing Proxy, and malformed shapes fail closed. Exact origin/path/raw query and GET are established before `Request.clone()`, so cross-origin/query/fragment/POST mismatches cannot tee a body. The observer reads only the non-secret credentials mode, boolean `Headers.has('authorization')`, response status, and JSON media type; it never reads request-header values, cookies/storage, or response/conversation bodies. `singularDispatchCount` is structurally fixed to zero, and exact bridge validators reject enumerable, non-enumerable, and symbol extras. Independent review found and rechecked lifecycle, URL-primordial/original-fetch transparency, prototype-pollution, exact-shape, and pre-clone-gating fixes as ready. A transparently lying Proxy remains a documented JavaScript limitation in the current no-replay diagnostic.
- The disabled-by-default replay switch now means **force replay directly**. In normal mode the passive observer waits 15 seconds for a graph request; only `conversation-request-timeout` permits one automatic replay. A claimed request receives its own 180-second response window and is never replayed. Probe and force-replay remain mutually exclusive; each replay dispatches at most once. Explicit replay failure stays fail-closed, while a failed automatic fallback may still produce the existing honestly marked DOM current-branch export. The previously verified stress capture retained its complete 1,083-node graph without credential or signed-transport residue.
- The catalog and writer no longer multiply shared prefixes, but the picker still renders every leaf option in the page DOM; hundreds are covered offline, while extremely wide graphs may eventually need a virtualized list. File Downloads can externally uniquify a manually colliding filename without returning the actual name; capture-scoped UUID filenames make ordinary collisions negligible, but that adversarial collision remains unverified and suppressing the index cannot yet be guaranteed for File as it is for Obsidian.
- Earlier generic `capture-failed` results on project/custom-GPT and ordinary chats were reproduced as an SPA sender-URL mismatch and resolved by the bounded same-origin authorization fix. Fresh legacy, branch-heavy, large, and Canvas smokes did not reproduce those fallbacks. Future provider drift still falls back safely: with auto-scroll disabled, Markdown contains only the rendered DOM subset and is marked `dom-fallback / partial`; user-visible warnings expose only stable stage/error codes.
- Successful ChatGPT structured capture now writes immutable raw JSON, its credential-free manifest, and canonical `liska-thread/1` as separate companion files under `_liska-archive/<opaque-conversation-key>/<capture-id>/` for each selected durable output. Downloads use private Blob URLs rather than data URLs; Obsidian writes are binary-read-back and SHA-256 verified; Clipboard never receives archive bytes.
- Live sub-16-MiB captures produced all three Downloads companions, matched raw SHA-256 to their manifests, retained complete graphs/branches, and generated canonical archives. Markdown frontmatter records `capture_mode: structured-api` and `capture_completeness: complete` while explicit warnings enumerate content that the legacy renderer omits.
- Raw and manifest persistence precede normalization. If provider normalization fails, those two companions remain downloadable for deterministic offline repair; canonical is appended only after normalization succeeds. Deep graph validation is iterative, so long linear conversations no longer overflow the JavaScript call stack.
- The first temporary-tab implementation bounds a single ChatGPT conversation response to 16 MiB and holds a base64 transfer transiently in memory. The largest current live sample is already 13,117,554 bytes, leaving limited headroom. Larger captures need staged local persistence instead of silently raising or hiding the limit.
- Live resolver evidence now contains five empty bounded outcomes and closes the passive-observer experiment. An older seven-reference conversation produced two immutable byte-identical 1,472,828-byte raw captures because a browser-control timeout obscured the first successful click; no files were removed. A newer conversation produced background, foreground, eight-second pre-dispatch, and strict multi-route captures, each with one 1,284,848-byte raw, 17 manifest/canonical references, complete graph/messages/branches, zero attempted/local claims, zero binary files, clean durable transport scans, and no leftover marker tabs. The final run observed the foreground marker lifecycle from zero to one and back to zero while allowing both current public endpoint contracts, yet still received no resolver response. Its verified raw contained eight `sediment:` pointers and no estuary/signed URL, while the active page structurally displayed one direct estuary image. A credential-free scan of the current public React Router manifest and 264 conversation JS modules confirmed that ChatGPT's typed `safeGet` client owns the resolver routes; no private response, cookie, or chat text was used. Current runtime evidence therefore shows that these calls do not surface through the tested `window.fetch` observer path. Real resolver/acquisition, signed-URL lifetime, real attachment MIME behavior, and forced MV3-suspension recovery remain gaps. One asset is capped at 64 MiB until Obsidian upload/readback becomes fully streaming; chunks remain 512 KiB and no whole-asset base64 message is created.
- The first active metric-only trusted-click smoke completed on a short current conversation whose rendered page contained seven direct estuary images. One stale pre-reload click failed before settings read with `Extension context invalidated`, created no marker tab, and wrote nothing. After reloading that page, one real click opened exactly one active marker tab and exact-closed it without duplicates. File output produced one Markdown plus raw/manifest/canonical companions and zero binary files. The 1,284,848-byte raw matched its manifest length and SHA-256, retained 280 graph nodes, and projected complete structured Markdown with 83 messages. Manifest and canonical each retained 17 assets, all `not-attempted`, with zero attempt timestamps, local paths/artifact refs, or acquired hashes. Structural scans of durable JSON found zero provider-ID/auth keys, resolver bodies, transport pointers, estuary URLs, or signed-query values. The short count-only toast expired before observation, so a positive `observed N/M` result is not yet proven and the smoke must not be repeated blindly. The same internally reconstructed safe warning is now duplicated to a local `[G2O]` console entry and the final destination manifest. Both contain only counts; IDs, URLs, response bodies, and conversation content remain excluded. Invalid, negative, reversed, non-integer, or over-cap metrics fail archive finalization rather than persisting.
- One fresh post-reload capture read the durable v1 metric exactly once: `ChatGPT active resolver observed 0/16; binary acquisition remains disabled.` The capture again produced one Markdown plus three archive JSON files and zero archive binaries. Raw retained 280 nodes and matched manifest length/SHA-256; Markdown remained `structured-api / complete` with 83 messages; all 17 manifest/canonical assets remained `not-attempted` with zero attempted/local evidence. Durable structural scans again found zero resolver/auth/provider keys, transport pointers, estuary/signed URL values, or signed-query values. The metric proves that settings were correct, raw verification succeeded, 16 exact ledger-derived IDs were planned, and zero validated resolver responses reached content. It does **not** distinguish a safe early runtime failure from 16 dispatched requests with zero valid responses because metric v1 omitted failure code, dispatch count, and outcome histogram. This is a telemetry gap, not user error and not yet a conclusive route failure.
- Audit v2 now preserves the existing background result without widening the privacy boundary. A completed diagnostic becomes one exact aggregate line containing requested, dispatched, observed, and a stable eleven-code outcome histogram. An early or otherwise incomplete failure instead records `dispatched=unknown`, `outcomes=unavailable`, and one allowlisted stable failure code; it never fabricates dispatches or per-ID outcomes. The detailed line is reconstructed from strictly validated numbers/enums only and is stored in the destination manifest; the toast remains short. Provider IDs, timestamps, URLs, statuses, headers, bodies, exception text, and conversation content are not representable in the durable metric. Invalid counts, keys, totals, ordinal arithmetic, origin-stage codes, or failure combinations fail archive finalization. The attachment ledger and binary behavior are unchanged: every record remains `not-attempted`, acquisition/staging stay disabled, and there is still no retry, Calpico fallback, route widening, source-body/DOM capture, or header-value extraction.
- The one approved audit-v2 live run resolved the v1 ambiguity without widening capture. Its exact aggregate was `requested=16; dispatched=16; observed=0; outcomes=observed:0,http-error:0,rejected:16,non-json:0,oversized:0,timed-out:0,not-dispatched:0; failure=none`. Therefore the lifecycle, one-shot command, and all 16 dispatches completed; this was not a settings or early-runtime failure. No resolver response passed the existing safe acceptance boundary. The new package contained exactly Markdown plus raw/manifest/canonical, no binary files; raw matched the manifest byte length and SHA-256; all 17 manifest assets remained `not-attempted` with zero attempted/local evidence. The aggregate `rejected` code intentionally does not retain whether rejection occurred in native fetch or later body/URL validation. This active route is now closed as reference-only: do not repeat it, connect acquisition, add a fallback, or weaken the diagnostic boundary.
- The user's plausible endpoint-specific authorization hypothesis justified one narrower follow-up without reading credentials. Generic active `rejected` was removed and split into page-owned `fetch-rejected`, page-owned `response-processing-rejected`, and background-owned `payload-validation-rejected`; MAIN cannot originate the last code. Inventory remains 20-reference-capable while every live diagnostic boundary is physically capped at one deterministic ID. A fresh Sol review found and rechecked a setup/fetch attribution bug: Request-construction failure now terminates promptly as `hook-state-failed` before `dispatchCount` changes, rather than producing a contradictory fetch outcome. The one approved live result was `requested=1; dispatched=1; observed=0; payload-validation-rejected=1`, with every other outcome zero and `failure=none`. Therefore Request construction and fetch succeeded, ChatGPT returned `200 JSON`, page-side bounded clone/body/hash processing succeeded, and rejection occurred only in background payload validation. The output contained exactly three capture JSON files plus Markdown; raw matched manifest length/SHA-256; all 17 assets remained `not-attempted` with zero attempted/local evidence; no binary existed; `Syncing` ended and the marker tab exact-closed. This rules out a fetch-level absence of authorization but does not rule out an endpoint-specific authorization/error envelope encoded as `200 JSON`. The remaining likely boundary is a missing/changed `download_url` or a signed URL that fails exact conversation binding. No automatic retry is permitted.
- A fresh neutral-page inspection of 57 already loaded public ChatGPT scripts—without a conversation route, private response, storage, cookie, or header read—identified the concrete mismatch behind that payload result. Current `SendIfAvailable` file helper keeps preview mode (`conversation_id` plus `inline=true`) separate from explicit download mode (`download_intent=true` plus `check_context_scopes_for_conversation_id`); Liska had combined preview and scope parameters into an unsupported hybrid. Current success handling requires `status === "Success"` and then reads top-level `download_url`; `file_not_found` and `file_expired` remain explicit error codes. The local fix now uses exact explicit-download parameters, requires the Success envelope in active and shared passive parsers, and replaces generic background payload rejection with value-free `payload-integrity-rejected`, `download-url-missing`, and `download-url-binding-rejected`. A fresh reviewer found and rechecked the missing-status protocol gap before live use. Default conversations are covered; optional `gizmo_id` for some custom-GPT attachments is not yet derived and remains an explicit limitation.
- The one approved corrected-build smoke returned `requested=1; dispatched=1; observed=0; download-url-missing=1`, with every other outcome zero and `failure=none`. Exact download-mode therefore constructed and fetched successfully, and response bytes passed page processing plus background media/base64/length/SHA validation; no acceptable own `status === "Success"` plus string `download_url` envelope remained. The current value-free code deliberately cannot distinguish `Retry`, `file_not_found`, `file_expired`, another non-success status, malformed JSON, or a protocol-violating Success without URL. Because the deterministic first ledger ID is not freshness-ranked, an old unavailable attachment is a plausible explanation and this result does not show that the corrected route fails for fresh files. Output contained exactly Markdown plus three capture JSON files; raw matched manifest length/SHA-256; all 17 assets stayed `not-attempted` with zero attempted/local evidence; no binary existed; `Syncing` ended and the marker tab exact-closed. No automatic retry is permitted.
- Two separate user-approved clicks on actual visible attachment controls revealed that neither used the file-ID resolver. Each page action issued `GET /backend-api/conversation/{conversationId}/interpreter/download` with only the query keys `message_id` and `sandbox_path`, received `200 application/json`, then fetched a signed `/backend-api/estuary/content` URL and received `200 application/vnd.openxmlformats-officedocument.wordprocessingml.document`. The second helper response was confirmed as a fresh network response; signed DOCX responses were served from the browser disk cache and completed without failure. Query values, file/conversation/message IDs, headers, response bodies, filename, and content were not emitted or retained. Neither click produced a Playwright download event or a new file in `D:\Downloads`, so physical save is not claimed. This independently repeated flow proves that these visible cards are interpreter/sandbox outputs and that ChatGPT attachment acquisition is a discriminated family rather than one resolver: ordinary file-ID download, interpreter `message_id + sandbox_path`, and library-ID download have separate provider contracts. The current active file-ID diagnostic must not be generalized to interpreter/library assets.
- A user-approved real `Скачать файл` action confirmed the provider mechanics: interpreter helper 200, signed-content 200, and a physical valid PDF download. The final fresh Liska canary refined that result: the signed content GET must retain the browser-managed same-origin session. With `credentials: include` and no cookie/header access, one exact DOCX persisted successfully through the same content-addressed staged pipeline.
- Interpreter candidates now come from two exact committed-raw structures: metadata attachments at `/mapping/{node}/message/metadata/attachments/{i}`, or direct assistant-rendered Markdown links whose destination is `sandbox:/mnt/data/...`. Both bind the same-node `message.id`; message/path identity is hashed before it reaches the manifest, so filenames and sandbox paths remain raw-only. User/tool content, arbitrary strings, image syntax, inline/fenced/indented code, malformed/double encoding, traversal, controls, backslashes, ambiguous assets, and unsafe IDs fail closed. Multiple links in one text part receive distinct opaque IDs; exact pairs deduplicate deterministically; the cap remains 20.
- The interpreter adapter is live-verified behind the trusted-click `Export images & attachments` gate on standard `/c/{conversationId}` DOCX and PDF outputs. The pinned helper accepts own-field `status` values `Success` or `success`, ignores extra descriptive fields, and returns only a validated signed URL. Legacy URLs retain UUID `cid` binding; current exact `id,fn,cd,ts,p,cid,sig,v` URLs use numeric `cid` and are bound by the exact same-conversation helper route, pinned document, and committed-raw message/path pair. Content performs one immediate same-origin GET with browser-managed `credentials: include`, `redirect: error`, `no-referrer`, and `no-store`; it never reads or serializes cookies/headers, adds no cookie permission, and never retries. Interpreter bytes are acquired before the remaining-only legacy audit; both families share one 20-attempt/128 MiB budget and persist once. The earlier DOCX canary saved 38,620 verified bytes with valid ZIP entries and exact manifest/canonical evidence. Custom-GPT, library-ID, Calpico fallback, retries, and broad raw/DOM scanning remain unsupported.
- The post-image-fix File-only mixed-attachment canary is live-verified, with **partial overall attachment coverage**. One trusted click after extension/page reload saved a 2,313,476-byte PNG and a 51,741-byte PDF, plus raw (112,121 bytes), manifest (4,377 bytes), canonical (218,453 bytes), and Markdown (15,669 bytes / 16 presentation messages). The PNG is byte-for-byte identical to the separately retained native ChatGPT download, including SHA-256 and its 1448 by 1086 PNG dimensions. Both binaries match actual length/hash/path claims in manifest and canonical; PDF header/EOF passes, without a semantic or visual PDF-review claim. Raw length/SHA-256 matches manifest, and canonical input hashes the exact manifest. Raw and canonical retain identical 36-node / 35-edge graphs, ordered child links, single root/leaf, and current node; all nodes are reachable, with no dangling references or cycles. All six asset IDs, states, and seven raw pointers reconcile across layers. Two assets are `fetched`; the PNG combines two exact raw pointers without duplicate bytes. The prior DOCX and three PNG metadata records remain `not-attempted`, with no attempt timestamps, acquired hashes, or local paths. Their references are preserved; availability or expiration is not established. Manifest warnings are empty, Markdown remains `structured-api / complete`, and the scoped manifest/canonical scan found zero checked runtime resolver/credential keys or signed estuary URLs. Exactly one new capture and one Markdown were added, both older snapshots remain, and no marker tab remains. No Obsidian or clipboard output was requested.
- A long branch-heavy ordinary-chat canary exposed a loss-order bug before attachment acquisition: 267 individually valid asset records included five assistant text parts containing 2, 2, 3, 3, and 4 distinct sandbox links, so the old global one-pointer/one-asset invariant rejected the enriched manifest and discarded an already verified raw response. Source refs now remain unique within each asset, while distinct opaque assets may share one exact raw scalar pointer; ambiguous matching never selects an arbitrary record. The latest post-offscreen-fix strict replay, with acquisition/scroll/append disabled and File-only output, produced raw 9,834,958 bytes, manifest 137,507 bytes, canonical 20,261,613 bytes, and Markdown 2,090,849 bytes. Independent local verification plus parent raw-hash readback confirmed raw length/SHA-256 against manifest and canonical input linkage to the manifest. Raw/canonical have identical node IDs, parent/child edges, roots, and current node: 2,285 reachable nodes, 2,284 edges, 239 leaves, 68 branch points, max fan-out 10, no missing references or cycles. Both retain 267 assets as `not-attempted`, with no acquired binaries and zero manifest warnings. Markdown reports `structured-api`, `complete`, and 927 presentation messages. All outputs are new snapshots; no older export was replaced and no marker tab remained. Canonical has 7,259 diagnostic entries whose message semantics were not audited in this transport checkpoint; their presentation remains separate work. Canonical byte lengths on 243 unacquired assets are permitted provider metadata (`resolvedAssetFields`), not evidence of fetched files; all lack a local artifact reference and acquired hash.
- Structured graph transport now has an explicit `inline | staged` boundary. ChatGPT responses up to 16 MiB keep the live-verified inline route; larger ChatGPT raw responses up to 64 MiB and DeepSeek raw responses above 16 MiB use independently canonical 512 KiB chunks. Background creates a random 192-bit `archive-stage-*` capability in the separate `liska-archive-stages` OPFS namespace, accepts only sequential offsets (or an exact byte-identical acknowledged retry), and seals only after final length/SHA-256 verification. Content reassembles and rehashes raw solely for the existing non-streaming normalizer. Raw remains staged until its selected durable outputs finish; canonical JSON above the 32 MiB inline limit uses the same staged route, while manifest remains inline and never records the stage ID. File/Obsidian paths remain append-only; Obsidian retains binary readback/hash verification. File ownership survives MV3 suspension in a bounded local registry containing only download ID, random stage ID, extension Blob URL, and timestamp. Null callback IDs are never guessed and quarantine exact cleanup for at most 24 hours. Archive-stage messages require the exact top-frame conversation document for their declared ChatGPT or DeepSeek source, while offscreen accepts only the same-extension worker without tab/document metadata. Fresh independent review found no residual P0-P2 issue after source binding, cleanup propagation, and privacy hardening.
- Synthetic staged-graph evidence covers the exact 16 MiB boundary, a complete 20 MiB raw capture, canonical JSON above 32 MiB, UTF-8 split boundaries, duplicate/gap/overlap/conflict handling, OPEN/SEALED retries, exact sender/offscreen gates, cancellation, File/Obsidian release, and fresh-worker terminal recovery without a whole-payload runtime message. A real-provider response above 16 MiB remains unverified. Explicit opaque replay deliberately remains on its existing 16 MiB inline cap rather than becoming an oversized fallback.
- The staged path is now live-verified in Comet after correcting an offscreen-only API mismatch. A zero-byte diagnostic returned `offscreen-worker-entry-unavailable`: Chromium does not expose `runtime.getManifest` to offscreen pages. The exact worker URL is now read once from the installed package's own manifest with a three-second, no-credentials/no-redirect fetch; content tabs and extension documents remain rejected, and no storage operation begins before sender verification. Live zero-byte begin/abort passes. A 16,777,264-byte synthetic stage crossed 33 bounded chunks in 3.792 seconds with an exact SHA-256 readback and acknowledged abort. Two 131-byte synthetic JSON File outputs matched filesystem length/hash; the refined control also proved readable bytes before commit and an unavailable stage after output. No chat data entered those synthetic probes. New live offscreen entrypoint: `offscreen-DFZtwxPD.js`; worker entrypoint: `service-worker.ts-DkgHGaUn.js`.
- The two scan-derived hardening items that remained outside this checkpoint are now closed by later merged work: shared structural budgets bound recursive ChatGPT/DeepSeek normalization, and the all-branches stack bounds source work, planned writes, per-note bytes, per-destination logical/physical bytes, and aggregate physical work. The separate 1 GiB source-work refusal for the known real graph remains an intentional live product limit, not a missing ceiling.
- One earlier settings run attempted an Obsidian archive write after the user had visually disabled that output without a confirmed persisted update. Destination toggles now send an acknowledged popup-only background update, apply an in-memory override before `chrome.storage.sync` completes, and serialize rapid changes. Live Obsidian-only followed immediately by File+Obsidian smokes confirmed the toggle/readback path.
- Automatic scheduled backups are not implemented; every export starts from a real user click.
- Provider-controlled frontmatter strings now quote leading `?`/`,` indicators
  and encode forbidden C0/C1/BOM-sentinel characters as `\\uXXXX`. Existing
  newline/tab/YAML escapes and byte-stable ordinary strings remain unchanged;
  focused coverage includes provider titles, block-sequence tags, append
  parsing and the common note generator used by File, Clipboard and Obsidian.
- DeepSeek images are not captured. The existing attachment pipeline is mainly Gemini-specific and bounded to 20 images, 10 MiB each, and 48 MiB combined base64 data per note.
- Tail-only append-image persistence is offline-verified but still awaits installed Obsidian creation/reuse/refusal and filesystem readback acceptance. It never backfills historical images and does not provide external note CAS.
- DOM-only auto-scroll is intentionally bounded to five minutes. Provider markup changes can still require extractor maintenance.
- The inherited live-E2E authentication/daemon harness was removed. It stored reusable AI sessions and exposed authenticated Chrome through a loopback DevTools port, while providing no CI-backed guarantee for Liska on Windows. Offline extractor fixtures and snapshot tests remain.
- The current visual icon is the inherited purple crystal. A dedicated Liska icon is a separate design task.
- GitHub Pages is intentionally disabled. The privacy policy remains available from its tracked source file.
- Release Please is intentionally removed from the active workflow surface; releases are explicit maintainer actions documented in `docs/maintaining.md`.

## Artifacts

- Loadable unpacked extension: `dist/`
- Current local package: `liska-threadkeeper-3.0.0.zip`, 265,209 bytes, SHA-256 `B0D338765E8DE3DC141A925C5FD16555403FFA146305042233D304389936A3CF`; all 29 packaged files exactly match the final `dist/` tree.
- DeepSeek history client/parser: `src/content/extractors/deepseek-api.ts`
- DeepSeek canonical normalizer and synthetic fixture: `src/archive/normalizers/deepseek.ts`, `src/archive/normalizers/deepseek/`, and `test/fixtures/archive/deepseek-raw/branching-replace.json`
- Provider-neutral inline/staged JSON companion builder: `src/content/capture/json-archive-companion.ts`
- Privacy policy source: `docs/privacy.html`
- Current product and setup guide: `README.md`
- Documentation index: `docs/README.md`
- Maintainer and release guide: `docs/maintaining.md`
- Chat archive pipeline decision and phased plan: `docs/adr/031-loss-aware-archive-pipeline.md`
- Staged large-graph transport decision: `docs/adr/032-staged-large-chatgpt-capture.md`
- Canonical archive core and schema: `src/archive/` and `src/archive/schema/liska-thread-1.schema.json`
- Credential-free raw capture primitives: `src/archive/capture.ts` and `src/content/capture/response.ts`
- ChatGPT verified-byte normalizer: `src/archive/normalizers/chatgpt.ts` and `src/archive/normalizers/chatgpt/`
- Disposable-tab capture primitive and strict runtime contract: `src/background/chatgpt-capture.ts` and `src/lib/chatgpt-capture-contract.ts`
- Staged raw/canonical contract, OPFS store, and MV3 recovery: `src/lib/archive-stage-contract.ts`, `src/offscreen/archive-stage-store.ts`, `src/background/archive-stage-handlers.ts`, and `src/background/archive-stage-download-recovery.ts`
- Marker-gated MAIN-world document-start observer: `src/content/capture/chatgpt-document-start.ts`
- ChatGPT content bridge and current-branch composition: `src/content/capture/chatgpt-current-branch.ts` and `src/content/extractors/chatgpt.ts`
- Destination-honest ChatGPT attachment orchestration: `src/content/chatgpt-asset-export.ts`
- Post-persistence opaque resolver contract/runtime/bridge: `src/lib/chatgpt-opaque-resolver-contract.ts`, `src/background/chatgpt-opaque-resolver.ts`, and `src/content/capture/chatgpt-opaque-resolver-request.ts`
- Active metric-only resolver contract/runtime/bridge: `src/lib/chatgpt-active-resolver-contract.ts`, `src/background/chatgpt-active-resolver.ts`, and `src/content/capture/chatgpt-active-resolver-request.ts`
- Interpreter resolver contract/runtime/bridge: `src/lib/chatgpt-interpreter-resolver-contract.ts`, `src/background/chatgpt-interpreter-resolver.ts`, and `src/content/capture/chatgpt-interpreter-resolver-request.ts`
- Synthetic ChatGPT raw fixture and end-to-end projection test: `test/fixtures/archive/chatgpt-raw/branching-mixed-content.json` and `test/content/chatgpt-archive-pipeline.test.ts`
- Canonical-to-legacy branch adapter: `src/content/archive-projection.ts`

## Historical ChatGPT integration checkpoint

Combined [PR #10](https://github.com/la4ox/liska-threadkeeper/pull/10) merged
into `main` at `ef24f3e`. This section records the compatibility starting point;
later checkpoints in this file, not the historical
`codex/chatgpt-2026-10-compat` branch name, describe current merged state.

The current ChatGPT compatibility slice repairs the October 2026 page request
shape without weakening the loss-aware archive boundary:

- replay/probe accept a bounded plain own-data `HeadersInit` record as well as
  the established native Request path. Header names and values remain inside the
  document-start MAIN-world closure and never enter messages, logs, storage, or
  diagnostics;
- the page's original fetch receiver, arguments, synchronous exception, and
  returned promise remain unchanged. A singular Request is constructed once and
  dispatched at most once, only after the page-owned plural source resolves as
  exact `200 application/json`;
- source authorization now uses captured native `Response.url` and
  `Response.redirected` getters. The final response must be an unredirected exact
  `https://chatgpt.com/backend-api/conversations/{selectedId}` URL with one of
  the two allowlisted raw query orderings. Empty, malformed, redirected,
  cross-origin, wrong-ID, extra-query, and post-WebIDL base-mutation cases fail
  closed before replay;
- string inputs resolve through a captured genuine `Node.prototype.baseURI`
  getter and are rechecked after the single init/header classification pass.
  Network-path references are rejected; native Request handling is unchanged;
- plain-header snapshots are bounded to 64 fields, 128-byte names, 8 KiB values,
  and 32 KiB aggregate text. Accessors, symbols, inherited pollution, invalid
  bytes, duplicate case-folded names, unstable reflection, and unsupported
  prototypes fail with fixed enum-only diagnostics;
- passive and active resolver modes retain their earlier strict eligibility.
  Interpreter transport alone accepts the confirmed October 2026 source shape:
  a primitive string or genuine native Request with a bounded plain own-data
  header override. It uses only the captured override, requires authorization
  membership without reading its value, allows only `include`/`same-origin`
  credentials, and never clones or consumes the page Request;
- interpreter queue ownership is now explicit across fetch, response-body read,
  and SHA-256 calculation. One per-item timer covers the entire operation; late
  completions cannot advance the queue or overwrite terminal state. A failure
  before the first helper dispatch preserves its fixed run error instead of
  collapsing to `not-dispatched`; once any helper request was dispatched,
  partial ordinal evidence remains authoritative;
- the old generic page timeout is split into `target-not-observed`,
  `source-response-timeout`, and `replay-response-timeout`. Background timeout
  remains explicitly ambiguous. No retry, cache-bypass reload, token/session
  route, active-tab mutation, DOM fallback substitution, or guessed branch was
  added;
- persistence logging now emits only destination enums and success booleans.
  Filenames, paths, note bodies, warnings, errors, response objects, credentials,
  and archive content are excluded.

Live Comet verification on a private 232-message ordinary ChatGPT conversation
completed three successive final-phase exports, including an immediate warm
repeat. The final response-URL-gated build produced a fresh snapshot in both
Downloads and Obsidian:

- raw `conversation.json`: 2,684,770 bytes;
- manifest: 1,884 bytes;
- canonical `liska-thread-1.json`: 4,434,199 bytes;
- complete graph: 453 nodes, one root, current node present, two preserved asset
  references, zero manifest warnings, and `graph/messages/branches = complete`;
- Downloads and Obsidian raw/manifest/canonical copies have identical SHA-256
  values inside the snapshot;
- Markdown was written to both destinations. Downloads retained the ordinary
  547,823-byte form; Obsidian retained the configured flattened 546,535-byte
  form;
- each successful run received a distinct random capture ID and a new archive
  directory. Older snapshots were not replaced, and no marker tab remained.

One earlier warm run on a pre-phase-diagnostic build ended in the old generic
timeout. The exact phase was therefore not recoverable. It did not write a
partial snapshot, and the timeout did not recur in the later cold/warm/final
sequence. This remains an explicit reliability observation rather than a reason
for an automatic retry.

The interpreter attachment compatibility slice is now live-verified on a
private standard ChatGPT conversation containing both current and older
interpreter assets. The metadata-only probe observed the exact
`eligible-init-plain-headers` request class. After an extension and page reload,
three successive trusted-click exports produced new immutable snapshots in both
Downloads and Obsidian:

- raw `conversation.json`: 112,439 bytes;
- manifest: 4,354 bytes;
- canonical `liska-thread-1.json`: 218,585 bytes;
- complete graph: 36 nodes, one root, current node present, six preserved asset
  references, and `graph/messages/branches = complete`;
- one current PDF was fetched through the page-owned interpreter flow and saved
  as a 51,741-byte content-addressed binary. Its manifest length and SHA-256
  match the file; it begins with `%PDF-1.4`, and Poppler parses one unencrypted
  A4 page;
- one older interpreter asset returned HTTP 404 and remains explicitly
  `not-attempted`; four PNG inventory records also remain honestly
  `raw-inventory-not-attempted`. Overall asset completeness is therefore
  `partial`, without inventing missing bytes;
- raw, manifest, canonical, and PDF copies are byte-identical between Downloads
  and Obsidian. Repeated exports retained the same PDF hash while creating new
  capture directories; older snapshots were not replaced;
- manifest/canonical scans contain no authorization or cookie fields, bearer
  token, signed-query parameter, signed OAI URL, or `download_url` field;
- the temporary metadata probe was restored to off and strict replay to on.

A content-free follow-up over the four unresolved PNG ledger entries found
usable identities rather than a settings/routing regression: three have one
accepted direct metadata ID, and the fourth has two equivalent `sediment:`
pointers for one identity. All four are unique active-plan candidates and none
is interpreter-eligible. They remained `not-attempted` because the passive
eight-second observer saw no matching page-owned resolver request for these
historical/lazy assets.

The active file-ID route is now live-verified through its first bounded
data-bearing adapter on a separate ordinary ChatGPT conversation with a freshly
visible generated PNG. Its complete graph has 35 current-path nodes and six
image ledger records. A pure committed-raw plan resolves whole-ledger identity
strength and ambiguity before choosing exactly one eligible PNG; interpreter
ownership wins first, the selected active identity is never retried passively,
and passive matching keeps the complete ledger until after winner selection so
a weaker pointer alias cannot trigger a duplicate fetch. Any unsupported
nonempty direct identity fails closed before sibling or pointer fallback in both
passive and active evidence families.

The helper remains the one page-observed
`/backend-api/files/download/{id}` route with exactly `conversation_id`,
`inline=false`, `download_intent=false`, and
`include_library_file_state=true`. It reuses closure-private source
authorization only inside MAIN, copies no credential outside that closure, and
has no retry, endpoint fallback, route discovery, or concurrent dispatch. Background
rebinds the signed URL to the exact transient plan; the existing downloader then
verifies response URL, media type, PNG bytes, length, and SHA-256 before
destination-specific persistence can claim `fetched`.

A local static interoperability review of installed AI Exporter 4.6.0 explained
its apparent speed without adopting its broader trust model. It captures the
same conversation API, hydrates every mapping image through the same helper
family with `inline=true`, and uses up to six workers while silently skipping
individual failures. It also retains authorization/device headers in its own
runtime, has broad background image-fetch permissions, may compress images, and
chooses the newest reachable leaf rather than ChatGPT `current_node`. Liska
keeps its closure-private authorization, explicit current/selected branch,
original-byte verification, sequential acquisition, and honest failure states.
One same-identity live A/B changed only `inline=false` to `inline=true`; both
modes returned the same `http-error`. The experiment was fully rolled back, so
no second-mode fallback remains.

Two final-build trusted-click exports completed independently. The warm canary
receipt was `requested=1`, `dispatched=1`, `observed=1`, with every failure
bucket zero. It wrote raw 82,854 bytes, manifest 4,734 bytes, canonical 186,521
bytes, and one 1,474,502-byte PNG (1122 by 1402) to both Downloads and Obsidian.
All four companion/binary files were byte-identical across destinations; the
Markdown views were also byte-identical at 25,894 bytes. Manifest and actual
PNG length/SHA-256/path agree, one asset is `fetched`, and five remain honestly
`not-attempted`. The same content-addressed PNG hash repeated across both
immutable captures. Durable manifest/canonical scans found no selected provider
identity or transient signed URL, and no marker tab remained.

A bounded content-level batch now selects at most four distinct ordinary PNG
identities while leaving every background/MAIN transaction single-item. It runs
strictly sequentially, assigns ownership before dispatch, immediately acquires
each successful candidate through the shared 20-attempt/128-MiB budget, excludes
all selected identities from passive retry, and stops before another helper when
the shared attempt or byte budget is exhausted. One aggregate durable audit
preserves completed outcomes, known dispatches, unknown-dispatch run failures,
and allowlisted terminal counts without IDs, URLs, timestamps, or bodies. Its
caller-owned inputs are snapshotted once through own data descriptors before
validation and formatting; iterator, accessor, Proxy-get, repeated-descriptor,
and sparse-array attacks are covered.

The historical four-PNG canary then selected and dispatched all four identities:
three returned `http-error`, while the fourth produced a verified 2,313,476-byte
PNG (1448 by 1086). Its opaque ID and SHA-256 exactly match the one unique PNG
that older captures had fetched, proving historical availability without
inventing expiry for the other three. The current 51,741-byte PDF also remained
fetched. Downloads and Obsidian each retained five byte-identical archive files
plus byte-identical Markdown; all temporary tabs closed.

Structural reconciliation showed that three failed records had tool-role
`metadata.attachments` names shaped as `liska_pdf_render/page-N.png` or
`liska_docx_render/page-N.png`, consistent with transient document previews in
that historical sample. The first policy marked the exact role/MIME/name shape
`declined`, but it had no affirmative source-document relationship. A later
security reconciliation removed that filename-derived exclusion: role, MIME,
name, adjacency and provider-key aliases cannot by themselves authorize binary
omission. Such PNGs now remain ordinary `not-attempted` records, retain opaque
identity and every exact sourceRef, and stay eligible for the existing bounded
resolver/acquisition paths. This can spend an existing PNG slot on a historical
thumbnail but does not expand attempts, bytes, retries or endpoints. Generic
explicit `declined` records remain supported downstream for a user decision or
a future policy with structural proof.

The old canary that retained three previews as `declined`, two assets as
`fetched`, and one document as `not-attempted` remains historical evidence of
the retired heuristic. Current regression evidence instead uses an isolated
preview-shaped PNG with no source document: inventory reports
`not-attempted`, completeness remains honest, and active planning accepts the
asset. Raw and canonical losslessness continue to be the repair authority.

The fresh canary selected its two eligible PNG identities and fetched both:
1,474,502 and 1,429,642 bytes, each a verified 1122-by-1402 PNG. The first hash
matches the earlier one-PNG canary; the second had previously remained
`not-attempted`. Raw/manifest/canonical plus both binaries and Markdown were
byte-identical between Downloads and Obsidian, with no leftover marker tab.

Ordinary JPEG support now has a fail-closed, live-verified boundary. A
content-free structural pass over the latest
committed raw snapshot found one ordinary JPEG represented by a direct metadata
ID plus a `sediment:` pointer alias, and a separate JPEG record carrying an
explicit Library ID. The ordinary planner now resolves the whole evidence
ledger before eligibility and refuses every provider identity associated with
`library_file_id` or `libraryFileId`; `source: local` alone is deliberately not
treated as Library ownership. The deny set is applied before both active and
passive winner selection, so an ambiguous Library record cannot disappear and
promote a weaker pointer alias. Multi-ID and unsupported-direct evidence is
retained in the same deny-only whole-ledger pass instead of disappearing before
strength selection. Library assets therefore remain for their own later
contract instead of being sent through the ordinary file-ID helper.

Fetched PNG/JPEG claims now require bounded structural byte validation before
hashing and persistence. PNG checks cover signature, chunk lengths and CRCs,
IHDR/palette/data ordering, and terminal IEND. JPEG checks cover complete 8-bit
Huffman baseline, extended-sequential, and progressive marker/table/scan
structure, including immutable quantization values across progressive scans.
This is intentionally a container/codec-structure check rather than pixel
decoding: zlib and DCT coefficients are not rendered. Other already supported
binary MIME families retain their existing validation contracts.

The controlled live JPEG canary then completed through the unchanged ordinary
file-ID helper. Its durable audit recorded `selected=1/4`, one known dispatch,
one observed resolver response, and zero run failures. Downloads and Obsidian
each retained the same four byte-identical files: 2,684,770-byte raw JSON,
2,624-byte manifest, 4,434,340-byte canonical JSON, and one original
188,009-byte JPEG. The JPEG is an 8-bit baseline SOF0 image measuring 1015 by
1536; its content-addressed `.jpg` path, length, and SHA-256 reconcile across
actual bytes, manifest, and canonical archive. One second JPEG remains honestly
`not-attempted`, so asset completeness is `partial`. Manifest/canonical scans
found zero credential keys, signed transport URLs, `sediment:` or
`file-service:` values. A separate older JPEG fixture currently fails before
raw capture with `opaque-replay-source-http-error`; it produced no new output
and was not retried. The generated trusted-click smoke hook was never added to
source or packaging and was removed after verification.

Content-free archive reconnaissance found no ordinary GIF example and exactly
one WebP record among the newest snapshots for 16 distinct conversation IDs.
That WebP is a pointerless `metadata.attachments` record with explicit
Library-ID evidence; no `.webp` binary was present in its capture. It therefore
does not justify widening the ordinary active image allowlist and instead
becomes evidence for the separate Library contract.

A separate bounded scan of one 191,352,495-byte official-export shard found
four exact `image/webp` attachment records across four conversations and no
`image/gif`. All four sit at `message.metadata.attachments[]` with a direct ID,
declared size/dimensions/source and MIME; none carries `library_file_id`,
artifact, file-service, sediment or interpreter markers. Live navigation
classified the available surfaces more narrowly: two ordinary `/c/...` IDs are
currently unavailable, while the other two resolve to accessible project
routes under `/g/g-p-.../c/...`. Those project records are useful evidence for
the separate owner-context binary-acquisition contract, but still do not
authorize ordinary WebP acquisition. No resolver response or original WebP
bytes were observed.

The first offline Library checkpoint classifies only ledger records reached by
their exact committed-raw source references. Its exported result contains only
opaque asset IDs split into `associated` and `ambiguous` sets; Library ID values
never leave the pure classifier, and no request, URL, endpoint or acquisition
authority is created. Empty aliases and `source: local` alone prove nothing;
conflicting aliases, malformed values, duplicate ledger IDs, missing or
duplicate raw pointers and malformed conversation artifact IDs fail closed as
ambiguous. Separate assets that share one Library association are not merged.
Synthetic inventory plus content-free checks against the saved Library JPEG and
pointerless WebP originally kept both assets `not-attempted` with null local
claims; that frozen offline checkpoint remains the no-authority baseline.

Canonical privacy now treats exact Library, gizmo, project and conversation
template identifier aliases as raw-only structured provider context. Direct and
nested values are omitted with fixed value-free diagnostics at exact raw
pointers. Root gizmo/template evidence retains only `isCustomGpt: true` and
`hasConversationTemplate: true`; authored text, ordinary provider fields, raw
bytes, opaque asset IDs, source references and acquisition states remain
unchanged. Custom-GPT/project ownership remains explicitly unimplemented.

The first live Library transport observation proved that ChatGPT's preview
downloads a `blob:https://chatgpt.com/...`, while the underlying page-owned
flow uses `/backend-api/files/download/<direct attachment id>` and a transient
signed `/backend-api/estuary/content` URL. A browser-owned content GET returned
200; the same signed URL without the authenticated browser session returned 403. The contract therefore reuses the existing MAIN-world credential-bearing
resolver and content-script acquisition seam; it never exports cookies,
Authorization headers, signed URLs or Library IDs and never moves the signed
URL into a background fetch.

The initial production-path canary correctly left the Library JPEG
`not-attempted` and exposed a stricter-than-intended collision rule: a separate
pointer-only inventory record referenced the same provider file as the exact
Library metadata record. The fix permits only that weaker pointer-only alias;
malformed, unsupported, Library-bearing or nonempty direct siblings still fail
closed. Independent review also found and closed a separate merged-ledger
interpreter-precedence defect before the successful canary.

The successful trusted-click canary produced capture
`capture-chatgpt-4bb552a8-ce71-43ce-ae2a-b8632e9a0c4b`. It selected four of four
active slots: one Library JPEG and three ordinary images, with four known
dispatches, four observed helpers and no run failure. The Library JPEG is 9,949
bytes at SHA-256
`29c102f25e517ef317efcd548d120335fd7d146ed42b1482eac8b075be4dcebb`;
it is byte-identical to ChatGPT's own preview download and passes the existing
155 by 194 JPEG structural validator. A second 145,482-byte ordinary JPEG and
two PNGs were also preserved. File and Obsidian contain seven of seven
byte-identical raw/manifest/canonical/binary files. `library_file_id`, signed
transport URLs and credential/header markers are absent from manifest and
canonical output; the immutable raw retains original provider evidence.

The installed extension was returned to its pre-canary `dist` with the exact
29-file tree hash
`8d74d2458ec5f5a6fa978f574ef07896f0f657fa2af539a1df3a21066286d955`.
Temporary screenshots, browser-History copy and both canary builds were removed;
captures remain append-only.

Final exact-tree validation for the combined Library slice passes all 153 test
files / 4,292 tests. Coverage is 95.23% statements, 90.99% branches, 98.47%
functions and 97.72% lines. TypeScript, the production build, source/platform
lint and repository formatting pass; lint retains the same three pre-existing
warnings. The package has 29 of 29 files byte-identical to `dist`, is 228,231
bytes and has SHA-256
`c18d0af1ac2e7a37286d8e83222ba628557fb5379e1e21a4aa044cf07eafcd2c`.
Independent review found and closed the merged-ledger interpreter-precedence
and pointer-alias ambiguity defects, including interpreter ownership on a
separate alias record. GitHub review then exposed and closed nested-envelope
pointer and owner-selection gaps; the final pass found no remaining P0-P2.

Exact-tree validation for this offline Library checkpoint passes all 152 test
files / 4,216 tests. Coverage is 95.20% statements, 90.93% branches, 98.45%
functions and 97.70% lines. TypeScript plus the production build, formatting
and lint also pass; lint retains the same three pre-existing warnings. An
independent review of the complete offline Library checkpoint found no P0-P2 or
material P3 issue and confirmed that this slice creates no acquisition
authority.

Final exact-tree validation for this JPEG slice uses Node 24.18.0 and npm
11.16.0. All 152 test files / 4,192 tests pass; coverage is 95.20% statements,
90.90% branches, 98.45% functions, and 97.70% lines. TypeScript, the production
Vite build, source/platform lint, repository formatting, and ZIP packaging pass;
lint retains only the same three pre-existing advisory warnings. The final ZIP
contains the same 29 files as `dist`, with zero list/hash differences; it is
226,744 bytes with SHA-256
`7348510F48EBE52EA297B88384B469FAE7D421822D0C5C8E3091B8C9A876CAB6`.
Release-to-local reproducibility comparison remains unavailable because no
published `v3.0.0` GitHub release exists. Independent review found no residual
P0-P2 issue after the Library/multi-ID/unsupported-direct whole-ledger fixes.

Fresh exact-tree validation on `codex/upstream-2.14.9-audit`:

- Node 24.18.0 and npm 11.16.0 match the project contract;
- 150 test files / 4,114 tests pass;
- coverage passes at 95.17% statements, 90.73% branches, 98.42% functions, and
  97.65% lines;
- TypeScript, the production Vite build, extension ZIP packaging, source lint,
  platform-registry lint and repository formatting pass; lint retains only the
  same three pre-existing advisory warnings;
- the ZIP contains exactly the same 29 files as `dist`; every hash matches and
  both English and Japanese locale files are present;
- a clean `npm ci` is reproducible and the dated registry `npm audit` result is
  zero known vulnerabilities after the compatible toolchain refresh and removal
  of the single-purpose static-copy plugin;
- independent review reproduced and closed Perplexity mixed-layout ownership,
  duplicate-role, title-order and nested-prose defects; no residual material
  source finding remains in the reviewed upstream-port diff.

Pull request 11 merged to `main` as `6e9098a`. Continuous Security Cloud scans
completed successfully for every newly reachable commit; the fix commits
`1509bfc` and `e676428` and the final source-head commit `493df81` each produced
zero new findings. These are diff-scoped commit scans, not a repository-wide
proof of absence. Older finding occurrences have not been silently treated as
closed and remain a separate reconciliation task.

Pull request 12 merged to `main` as `950f775`. Its final reviewed source head
was `21cebb6`; CI and the final independent review were clean. This JPEG work
continues from that exact merge on `codex/chatgpt-jpeg-assets`.

Pull request 13 merged to `main` as `6c64fd1`; its reviewed source head was
`bc6a6a3`, CI was green and Security review was clean. The repeated ordinary
code-review indicator remained externally stuck after both actionable threads
were resolved, so the merge used the clean CI/Security result, the resolved
review evidence and an independent local review. The Library branch is
rebased onto that exact merge. Its offline privacy and association checkpoint
plus the one-JPEG runtime contract remain unpublished pending their own
reviewable pull request.

The upstream `v2.7.13` → `v2.14.9` audit is retained in
[`docs/upstream-2.14.9-audit.md`](docs/upstream-2.14.9-audit.md). This branch now
adapts the Perplexity rollout fixes, strict popup settings reads, a length-aware
append reader, and compatible dependency/build-chain updates. Claude current
DOM, ChatGPT DOM fallback, typed truncation guards, Gemini completeness/title
and the exact Google image redirect permission remain explicit later slices.

Pull request 14 merged the independently reviewed Library-JPEG slice to `main`
as `a55d9b8`; its reviewed source head was `2948f99`, and CI plus the final
manual security review were clean.

The next owner-context checkpoint is implemented on
`codex/chatgpt-owner-context`. A shared raw classifier selects exactly one direct
or nested graph, fails closed on malformed, conflicting, wrapper-level,
custom-GPT, project, or template evidence, and guards every independently
callable attachment planner. The background derives an immutable content-free
`standard | custom-gpt | project` family from the exact current tab route. Only
that family crosses runtime messaging; owner slugs and paths remain
background-only. Capture and strict replay preserve the validated owner route,
while provider title-slug canonicalization is admitted only when origin,
conversation UUID, route family, empty query, and nonce/mode marker remain
exact. Custom/project routes and owner-bearing raw therefore retain raw,
manifest, canonical, and Markdown but create zero attachment resolver,
acquisition, staging, or fake zero-dispatch audit authority.

A live custom-GPT canary wrote a new append-only Obsidian snapshot with a
41,929-byte hash-bound raw artifact, 11 canonical nodes, no assets, and no owner
route in manifest/canonical. A separate live project canary exercised the
actual denial path: raw 2,609,652 bytes, manifest 5,663 bytes, canonical
4,954,122 bytes, 132 nodes, and nine retained assets. All nine remain
`not-attempted`; attempt timestamps, local artifacts, binary files, and binary
dispatches are zero. The capture directory contains exactly raw, manifest, and
canonical JSON, and the manifest carries one fixed content-free policy warning.
Temporary query-key smoke hooks read no values, headers, bodies, or chat text;
they were removed by a clean build and never entered source or the package.

Final validation passes 155 test files / 4,456 tests. Coverage is 95.25%
statements, 91.06% branches, 98.48% functions, and 97.70% lines. TypeScript,
production build, source/platform lint, repository formatting, ZIP packaging,
and independent review pass; lint retains the same three pre-existing advisory
warnings. The ZIP contains 29 of 29 files byte-identical to `dist`, is 229,975
bytes, and has SHA-256
`9dbb625982acb2006d16dfd731dd80a5ecdc6dc7e770d8db92eff57bb0561f11`.
The installed Comet tree is the same 29-file production build; its pre-live
rollback is retained under `C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks`.

Pull request 15 merged the owner-context archive-only contract to `main` as
`f4c04d5`; its reviewed source head was `9638938`. CI, ordinary review, Security
review, and the final independent local review were clean.

The next standard-chat research-output checkpoint is implemented on
`codex/chatgpt-deep-research`. A finalized destination receipt is emitted only
after that destination has independently confirmed its binary writes and its
final manifest plus canonical companion. The receipt contains only the opaque
capture/conversation keys, exact final manifest SHA-256, and safe
content-addressed binary descriptors. Provider IDs, filenames, URLs, source
pointers, and statuses cannot cross the receipt validator. File and Obsidian
notes are now decorated separately, so each note links only binaries present in
that destination and carries the exact matching `archive_capture_id` and
`archive_manifest_sha256`; Clipboard receives neither local links nor an
arbitrary durable-destination hash. Receipt-bound Markdown uses a capture-scoped
filename and treats every occupied candidate, including the same conversation,
as immutable. Earlier notes and user edits are therefore never overwritten by a
new or repeated archive presentation.

A live standard-chat canary containing research/search evidence and a produced
DOCX retained a direct 49-node graph with 48 messages: 2 user, 24 assistant and
22 tool roles. Canonical JSON preserved 12 text, 12 reasoning, 12 citation, 7
code, 20 execution-output and 13 attachment blocks. The 287,632-byte raw,
8,959-byte manifest and 612,899-byte canonical archive remained hash-bound.
Four historical PNG attempts ended honestly as failed, nine PNG references
remained `not-attempted`, and one 45,036-byte DOCX was fetched under SHA-256
`45e080f46c285def0978eb7c26133b728cc2928cb5a9f90f7f1a1a2bc055a7ee`.
Downloads and Obsidian retained byte-identical raw, manifest, canonical and
DOCX artifacts. Each capture-scoped Markdown note has one local archive link;
both targets exist and hash to that exact content address, while the original
provider `sandbox:` reference remains additive historical text rather than
being guessed away. Both note frontmatters bind to the final reviewed-build
capture `capture-chatgpt-8d66dd07-be72-4285-99cf-8791257386a9` and the exact
persisted manifest hash
`98551c2aa445df27bcd4ead8729704c1d6c7e3b2aa30b30d89b9d20f450389ec`.
File companions now require Chrome to confirm the exact requested terminal path
for both inline and staged archive transport; a uniquified raw, manifest or
canonical filename fails the destination instead of issuing a misleading
receipt. Provenance warnings are likewise emitted only after that destination's
Markdown write succeeds.

The focused Codex Security diff scan of `f4c04d5..d45c911` completed with all
ten changed source files covered and no validated security finding. It did
reproduce one same-user correctness defect in the append-only contract: a
later ordinary `title-date` append could select an existing same-conversation
receipt-bound snapshot. Existing-note lookup and collision reuse now exclude
top-level `archive_capture_id`, `archive_manifest_sha256`, and
`presentation_mode` markers, including simply quoted YAML keys. Nested mappings
and block-scalar text remain ordinary note content rather than false immutable
markers. The snapshot is therefore neither appended to nor overwritten; the
ordinary export selects a fresh collision-free path. A final independent review
found no residual P0-P3 issue in this repair.

Final validation passes 157 test files / 4,602 tests. Coverage is 95.26%
statements, 91.15% branches, 98.53% functions, and 97.70% lines. TypeScript,
production build, source/platform lint, repository formatting, ZIP packaging,
and independent review pass; lint retains only the same three pre-existing
advisory warnings. The ZIP contains 29 of 29 files byte-identical to `dist`, is
231,480 bytes, and has SHA-256
`92ef88ae6fab2b6969278956810ef4e08c08c23cd4b8504fef5aadad58ee24c7`.
The installed Comet tree matches that production build exactly; its 29-file
pre-live rollback is retained at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\deep-research-prelive-20261023-074014-d2aba19b`.

The next wide-branch checkpoint is implemented on
`codex/chatgpt-wide-branch` at `e29165e`, now integrating the PR 16 merge
`9fb7835`. A prepared session validates the archive and complete catalog
once, resolves ordinals in O(1), reconstructs paths from validated parent links,
and reuses one immutable timestamp across measurement and writing. Public
defensive renderers remain unchanged. Structural preflight rejects before any
output at 50,000 nodes, 512 leaves, 1,000,000 path visits, 1 GiB expanded source
work, or 2,048 planned writes. After archive evidence succeeds, an exact dry
pass uses the same File/Obsidian transforms as the writer and caps each note at
16 MiB, logical Markdown at 1 GiB per destination, and total planned physical
bytes at 2 GiB. A canonical settings snapshot prevents popup changes during a
long run from invalidating that measurement.

All-branches File notes and indexes now wait for an ID-bound terminal Downloads
state and require Chrome's exact requested filename. Interrupted, uniquified,
unknown, and already-owned outcomes cannot issue a false success or index. One
unknown File transfer stops later File dispatches while an independent Obsidian
destination may finish. A trusted persistent `Stop export` control remains
separate from transient progress toasts; cancellation stops scheduling new
work, retains confirmed evidence/files, and never deletes an immutable capture.

The final source passes 161 test files / 4,679 tests. Coverage passes at 95.21%
statements, 91.02% branches, 98.53% functions, and 97.75% lines. TypeScript,
production build, ZIP packaging, repository formatting, independent review,
and source/platform lint pass; lint retains only the same three pre-existing
advisory warnings. The ZIP is 234,395 bytes with SHA-256
`d2959575477525f551ade4f8783b1050502c6edd1cda1a725f421090cd63b778`.
The installed Comet tree matches its 29-file build exactly; rollback is retained
at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\wide-branch-prelive-20261023-090422-8bdaf390`.

Live Comet evidence has two parts. A one-leaf standard chat wrote exact File
branch/index names plus raw (287,632 bytes), manifest (8,959), canonical
(612,899), and one fetched DOCX (45,036). Raw length/hash and canonical manifest
provenance reconcile; the 49-node graph has one leaf, the index link resolves,
and both Markdown files share capture
`capture-chatgpt-6b5be94f-293f-4cdd-817f-d079d2d32102`. On the genuinely wide
graph, the picker became usable after roughly 65 seconds, retained 239 leaves,
and cancellation created no Downloads file. `Export all branches` then rejected
at structural preflight before any output because expanded source work exceeded
the 1 GiB checkpoint limit. A content-free measurement of the existing matching
canonical graph is 2,285 nodes, 239 leaves, 68 branch points, 230,694 path
visits, and 1,128,535,662 expanded source bytes (1.051 GiB). The ceiling remains
unchanged: raising it, for example to 1.25 GiB, requires an explicit maintainer
decision followed by the real full-write/index run.

The next all-branches destination-receipt checkpoint is implemented on
`codex/chatgpt-all-branches-receipts` at `4da4ed1`, now integrating the PR 17
merge `cbf38c1`. Every File/Obsidian branch note and index now
requires one strict destination-owned archive receipt. The plain
attachments-disabled path first confirms that destination's complete
raw/manifest/canonical trio and then constructs an empty-assets receipt; the
attachment-enabled path uses only the receipt emitted after destination-specific
archive finalization. Receipt containers are descriptor-snapshotted without
invoking caller accessors or methods. Missing, duplicate, malformed, or
identity-mismatched receipts fail closed for only that destination.

Each leaf and index is decorated before both exact measurement and writing,
while its already capture-scoped filename is preserved. The second pass must
reproduce the same filename, UTF-8 byte length, and SHA-256 before dispatch;
same-length drift therefore cannot evade the guard. Branch and index notes carry
the exact final manifest hash plus only that destination's confirmed local
capture-level attachment links. Provider links remain untouched and the text
explicitly avoids asserting that a capture-level file belongs to every branch.
An independent adversarial review found and closed one P2 in outer receipt-array
snapshotting; the final review found no residual P0-P2.

Final validation passes 161 test files / 4,710 tests. Coverage passes at 95.22%
statements, 91.06% branches, 98.53% functions, and 97.74% lines. TypeScript,
production build, ZIP packaging, repository formatting, independent review,
and source/platform lint pass; lint retains only the same three pre-existing
advisory warnings. The ZIP is 234,972 bytes with SHA-256
`5f7e920f69b8853091ce3d7e51ce74f9d41fa27e38dcc6c182409c81ef8d18d0`.
The installed Comet tree matches its 29-file production build; rollback is
retained at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\all-branches-receipts-prelive-20261023-100236-e9cf9886`.

A new append-only File canary created capture
`capture-chatgpt-92ae2c7b-362e-496a-989a-5e76cd3c567d`: raw 287,632 bytes,
manifest 8,959 bytes, canonical 612,899 bytes, one 47,904-byte branch, and one
1,224-byte index. Raw length/hash and canonical input provenance reconcile with
the persisted manifest. Both Markdown frontmatters contain the exact manifest
SHA-256 `9912a092738e39997f8818d1b44a743ac9693733a68d4b04daa4e86e52b71d18`;
the index link resolves to the exact branch filename, with no doubled capture
suffix. Both notes link the same existing 45,036-byte DOCX whose SHA-256 is
`45e080f46c285def0978eb7c26133b728cc2928cb5a9f90f7f1a1a2bc055a7ee`.
This live gate rechecked File output only; the Obsidian variant remains covered
by destination-divergence regressions rather than a fresh vault read in this
checkpoint.

The finalized physical-byte checkpoint is implemented on
`codex/chatgpt-physical-budget` at `dcdaa49`, now integrating the PR 18 merge
`429d2a5`. Every strict destination receipt owns detached byte lengths for
its exact finalized raw, manifest, and canonical artifacts. All-branches
accounting seeds each successful destination from that trio plus each confirmed
receipt asset exactly once, independently of branch count and without
cross-destination deduplication. Supplied receipts must also bind their raw byte
length to the original capture companion; malformed, accessor-backed,
overflowing, or mismatched receipts isolate only that destination.

The same checked destination seed drives summary dispatched/confirmed bytes and
the 2 GiB aggregate physical budget. A representable initial seed above that cap
rejects before any Markdown fingerprint or write, while logical Markdown remains
a separate per-destination counter. Stop after archive finalization retains the
already confirmed physical seed in its summary. This is exact accounting for
successful finalized destinations, not a whole-operation pre-write disk gate.
At this checkpoint, raw/binary residue from a destination that failed later
finalization was still unaccounted. The later operation-local per-write ledger
closes that historical gap with confirmed/unknown/not-dispatched sink evidence;
it still does not claim net disk usage or restart-persistent ownership.
GitHub review then exposed the remaining adversarial case where two individually
representable destination totals overflow the aggregate safe-integer range. The
budget now short-circuits that aggregate to a bounded over-cap sentinel and
returns an ordinary `physical-planned-bytes` rejection summary before any
Markdown fingerprint/write instead of rejecting the persistence promise.

Final validation passes 162 test files / 4,733 tests. Coverage passes at 95.27%
statements, 91.11% branches, 98.57% functions, and 97.77% lines. TypeScript,
production build, ZIP packaging, repository formatting, independent review,
and source/platform lint pass; lint retains only the same three pre-existing
advisory warnings. The ZIP is 235,317 bytes with SHA-256
`9c5d2617bf255c04d7fb8a9237d93454df00fdc89dce639af3bf6550f5cd2365`.
The installed Comet tree matches its 29-file production build exactly; its clean
pre-live rollback is retained at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\physical-budget-review-fix-prelive-20261023-104608-f29ded47`.

A fresh two-destination canary created capture
`capture-chatgpt-513c3dd9-f332-412e-b417-28cdb81b0fc8` and reported one branch
plus an index saved to both Obsidian and File. Both destinations retained
byte-identical raw (287,632 bytes), manifest (8,959), canonical (612,899), and
DOCX (45,036) artifacts; raw and canonical provenance reconcile, and the DOCX
hash remains
`45e080f46c285def0978eb7c26133b728cc2928cb5a9f90f7f1a1a2bc055a7ee`.
Both leaf/index pairs bind to manifest SHA-256
`83beb122d73065038858f9b806da2afeca351d3293595f7cad9efe8ebcbe720d`,
their index links and capture-level asset links resolve, and their filenames
remain exact. File serialized the leaf to 47,904 bytes; Obsidian serialized the
same logical leaf to 47,096 bytes because its enabled long-message flattening is
measured separately. Both indexes are 1,224 bytes.

PR 16 merged to `main` as `9fb7835`, PR 17 as `cbf38c1`, PR 18 as `429d2a5`,
and PR 19 as `c112b84`. Every merged reviewed head is an ancestor of the fetched
remote `main`; the four staged checkpoints are now linear.

The current sandbox-link localization checkpoint is implemented on
`codex/chatgpt-sandbox-links` in parser commit `5fc033f`, integration commit
`7dff1b9`, and merge checkpoint `4f9d203`. It does not add a resolver or binary
authority. The bounded presentation parser accepts only ordinary inline links
from exact assistant text parts and rejects code, HTML/angle ambiguity,
blockquotes, reference definitions, malformed nesting, unsafe paths, and
unsupported raw shapes. After one durable destination has finalized its exact
raw/manifest/canonical trio and fetched binaries, detached runtime evidence is
rebound to that destination's strict receipt, original raw bytes, canonical
digest, selected path, whole ledger, exact source pointer, and content-addressed
asset tuple. Only then does a copy-on-write presentation replace the destination
span; raw, manifest, and canonical bytes remain untouched. Clipboard, DOM
fallback, and all-branches presentations remain unchanged, and every mismatch
fails soft to the provider link plus the existing verified appendix.

Independent review found and closed a cross-part Markdown fence edge: matching
identity counts were insufficient when one identical link was hidden in code
and another was visible. The final implementation derives exact text-block
spans from the same projection helper used by legacy rendering and requires the
identity, encoded destination, and absolute UTF-16 start/end to match the
combined visible message. Both the spanning-fence and same-identity swap
regressions now remain unchanged rather than rewriting a code example. The
final independent pass found no residual P0-P3 issue. GitHub current-head review
then found one fail-soft false negative: a reference definition inside an
unambiguous inline or top-level fenced code example vetoed a later ordinary
link. Presentation scanning now computes code ranges first and ignores only
those unambiguous code-only definitions; paragraph-ambiguous indented code
remains conservative. Focused regressions cover both code forms and the later
link, while current-head Security review remains clean.

Live Comet verification used two append-only current-branch captures. The broad
attachment chat created `capture-chatgpt-f6014b81-99b1-4961-9a9d-45b5a5b1d9f1`
in both Downloads and Obsidian, retained byte-identical raw/manifest/canonical
and a 2,313,476-byte PNG, and honestly left its unfetched DOCX/PDF provider links
untouched. The exact DOCX gate then created
`capture-chatgpt-cafbe981-4baf-4458-97af-5a3cb0f5e7c0` in both destinations:
raw 287,632 bytes, manifest 8,966, canonical 612,891, and one 45,036-byte DOCX
with SHA-256
`45e080f46c285def0978eb7c26133b728cc2928cb5a9f90f7f1a1a2bc055a7ee`.
All four artifact hashes match across destinations; raw length/hash and canonical
manifest provenance reconcile. File and Obsidian Markdown are 47,915 and 47,107
bytes respectively because long-message flattening remains destination-specific.
Both bind to manifest SHA-256
`ed019fbcc67720a1500f6da93ebe0ba5eb54cff285662736571a5afe52763aec`,
contain zero `sandbox:` references, and contain exactly two links to the same
existing content-addressed DOCX: the localized inline link and the appendix.

Final exact-tree validation passes 164 test files / 4,898 tests. Coverage is
95.34% statements, 91.27% branches, 98.64% functions, and 97.81% lines.
TypeScript, production build, source/platform lint, repository formatting, ZIP
packaging, diff checks, and independent review pass; lint retains only the same
three pre-existing advisory warnings. The final reviewed-build ZIP is 239,473
bytes with SHA-256
`945d12385e1c2292891a02440d550f5b5e66ef71b68dd26cfa88671fde206408`.
The live-smoke build was 29/29 files byte-identical to the installed Comet tree;
its verified rollback is retained at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\sandbox-links-prelive-20261023-123622-e87f98df`.

PR 20 merged the live-verified sandbox-link checkpoint to `main` as `c3c6e82`;
its reviewed head `257ee47` is an ancestor of fetched remote `main`.

The next settings-stable routing checkpoint is implemented on
`codex/chatgpt-stable-routing`. Every first-party structured durable write now
carries one detached, canonical, secret-free snapshot of the routing settings
that authorized it: inline and staged archive companions, staged binaries, and
Markdown. Background re-reads current settings and combines them with any
in-flight output override immediately before admitting a durable dispatch. A
different snapshot, or a requested destination that is now disabled, returns
the fixed `settings-changed` result without writing, retrying, stripping guards,
or borrowing authority from a sibling destination. Legacy callers that omit
the snapshot remain compatible but receive no new stability guarantee.

Staged mismatch cleanup remains narrowly authorized. Only a valid
sender-authorized message can exact-abort its named temporary archive or binary
stage; malformed or untrusted messages gain no cleanup authority. A cleanup
failure is retained only as the allowlisted
`archive-stage-cleanup-deferred`/`binary-stage-cleanup-deferred` warning, while
arbitrary private errors remain excluded. ChatGPT binary companion builders now
also preserve the original capture timestamp instead of silently replacing it
at finalization. Final destination receipts remain the sole provenance and link
authority. This checkpoint guarantees routing consistency at message admission;
it does not claim atomic cancellation, a fixed physical vault identity, or
restart recovery.

Independent review found and closed two bounded defects before the live gate:
the real ChatGPT companion builders had dropped `capturedAt`, and exact staged
cleanup warnings were being swallowed by orchestration. The final review found
no residual P0-P3 issue. Exact-tree validation passes 165 test files / 4,950
tests. Coverage is 95.36% statements, 91.30% branches, 98.68% functions, and
97.82% lines. TypeScript, production build, source/platform lint, repository
formatting, ZIP packaging, and diff checks pass; lint retains only the same
three pre-existing advisory warnings. The final ZIP is 239,904 bytes with
SHA-256
`6ad44eb98899bfe559b686cec94c2dc3c772ef17f645a4d856af2ecb07f38dcf`.
Its 29-file production tree is byte-identical to the build currently installed
in Comet.

A fresh positive Comet canary, with settings deliberately left unchanged during
the operation, created
`capture-chatgpt-dadab422-4fae-4f15-8317-68df19f64f0c` in both Downloads and
Obsidian. The destinations retained byte-identical raw (287,632 bytes), manifest
(8,959), canonical (612,899), and DOCX (45,036) artifacts. The DOCX SHA-256 is
`45e080f46c285def0978eb7c26133b728cc2928cb5a9f90f7f1a1a2bc055a7ee`;
raw length/hash, canonical input provenance, and all cross-destination hashes
reconcile. File and Obsidian notes are 47,917 and 47,109 bytes respectively,
contain zero `sandbox:` references, and each contains exactly two resolving
content-addressed links. The negative mid-operation settings race is covered by
the deterministic admission matrix, not claimed as a live UI proof. The clean
pre-live rollback is retained at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\stable-routing-prelive-20261023-134118-40ac6dab`.

PR 21 merged the settings-stable routing checkpoint to `main` as `c896cd5`;
its reviewed head `87344b2` is an ancestor of fetched remote `main`.

The operation-local write-fact ledger is implemented on
`codex/chatgpt-write-ledger` at `9030de4`. Durable archive and binary routes now
return an exact typed sink observation only when a first-party ledger call opts
in: `confirmed`, `unknown`, or `not-dispatched`, with a separate bounded cleanup
fact. Legacy durable callers and ordinary Markdown keep their previous response
shapes. Confirmation still means the established strict contract—exact
Obsidian readback or terminal exact-path Download—not PUT acceptance or a
download ID. A timed-out/readback-mismatched/path-unconfirmed write is charged
as unknown; settings, preflight, integrity, or start rejection before a durable
dispatch remains not-dispatched.

One closure-owned bounded ledger follows an all-branches operation through raw,
binary, manifest, and canonical attempts. Its detached snapshots contain only
an opaque capture binding, local attempt ordinal, destination/kind enums, exact
verified payload length, terminal state, and cleanup boolean—never bodies,
provider IDs, hashes, paths, filenames, credentials, or arbitrary errors.
Duplicate identical observations are idempotent; conflicts, accessors, foreign
operation evidence, incomplete receipt coverage, unsafe integers, and aggregate
overflow fail closed. Confirmed sink evidence is latched before temporary-stage
cleanup, so a later cleanup/bookkeeping failure cannot erase it.

All requested destinations now remain in the all-branches summary even when a
later artifact prevents finalization. In ledger mode, confirmed plus unknown
artifact bytes from every requested destination seed the shared physical budget;
receipt totals are not added again. Only receipt-qualified destinations may
receive branch Markdown, indexes, manifest provenance, local links, fetched
asset claims, or sandbox localization. A malformed supplied ledger blocks new
Markdown rather than silently falling back to a smaller receipt-only total.
Legacy callers without a ledger retain the previous finalized-receipt accounting.
Current/selected and DeepSeek retain the optional typed seam but do not create
unused ledgers; this checkpoint is neither persistent audit storage nor a
restart, retry, deletion, recovery, or net-disk guarantee.

Independent implementation and follow-up reviews found no residual P0-P3
issue. GitHub current-head review then found two user-honesty gaps: successful
archive writes hid allowlisted cleanup-deferred evidence, and a receipt-qualified
destination could hide unknown binary bytes omitted from its final manifest.
Both are fixed in `e0d3246`; cleanup warnings are now independent of write
success, and unknown artifact bytes are disclosed across every requested
destination. A later current-head review found that the ledger accepted shorter
capture IDs than the existing ChatGPT/DeepSeek contracts; `b6c451a` aligns both
provider-specific maxima and adds boundary/one-over regressions. Exact-tree
validation passes 166 test files / 5,011 tests. Coverage is 95.28% statements,
91.33% branches, 98.60% functions, and 97.73% lines.
TypeScript, production build, source/platform lint, repository formatting, ZIP
packaging, and diff checks pass; lint retains only the same three pre-existing
advisory warnings. A parent rerun of the ten decisive suites passes 286 tests.
The final review-fixed ZIP is 242,564 bytes with SHA-256
`d056682127b5985200925e05bc3fdc3c62497acbf247949c628e170077c79e27`.
Its 29-file production tree is byte-identical to the build installed in Comet.
The clean pre-live rollback is retained at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-rollbacks\write-ledger-capture-id-fix-prelive-20261023-152409-b6c451a`.

A fresh positive all-branches Comet canary created
`capture-chatgpt-0b38fe0b-d061-406b-a3ef-4b3d05a07b41` from the final
review-fixed build in both Downloads and Obsidian. Raw (287,632 bytes), manifest
(8,959), canonical (612,899), and DOCX (45,036) copies are byte-identical across
destinations; raw length/hash and canonical manifest provenance reconcile. Both
one-leaf indexes resolve their exact emitted branch name and all four notes bind
to manifest SHA-256
`295db787b80edb7160770012bc6b56f12bfe5a61f2de3434d4e530ae5cdcfe58`.
File and Obsidian branch notes are 47,904 and 47,096 bytes because their existing
destination transforms remain independent; both indexes are 1,224 bytes. The
manifest retained one fetched, four failed, and nine not-attempted asset records:
the verified DOCX is linked once from every branch/index view, while the
remaining unfetched sandbox reference stays honest. Temporary resolver tabs
exact-closed. This proves the unchanged-settings positive ledger path, not a
live failure race or worker-restart guarantee; those remain deterministic/static
evidence only. The subsequent capture-ID boundary fix does not alter this
ordinary UUID path; its 29-file build is installed, reloaded, and byte-identical
to `dist`.

The operation-local write ledger is checkpointed and live-verified. The next
ChatGPT live gates still require a real provider response above 16 MiB, a
multiple-same-title produced-file sample, or an available additional binary
family. Until such evidence exists, the 1 GiB source-work limit remains a
deliberate refusal for the known 1.051 GiB graph, and custom-GPT/project binaries
plus the archived Library WebP remain separately evidence-gated. Independent
typed truncation and untouched-provider/upstream hardening can proceed without
inventing transport authority.

## Local math-Markdown security checkpoint

Branch `codex/security-math-markdown` repairs the still-reachable fallback behind
Security Cloud occurrence `commit:eb1705ab69ac8191a043d3d6cb44fe4c`.
Delimiter-containing, oversized, malformed, or internal-placeholder-shaped
`data-math` values now become readable entity literals instead of active
Markdown. Display lines retain their boundaries without becoming indented code;
math-bearing table cells isolate neighboring punctuation; valid inline/display
TeX remains math, with formatting-only line wraps collapsed and `%` comment
line endings preserved through display promotion. The internal image grammar
now rejects matches spanning math delimiters, while punctuation-rich generated
alt text still resolves.

The Cloud occurrence says fixed, but its saved historical fix-check correctly
records that the earlier backslash/dollar-only fallback remained active at that
older revision. The actual fix merged through PR 25 as `650d8c9`; reviewed head
`d2e9df8` is an ancestor of fetched `origin/main`. Current-head CI and Code
Review were clean, the only P2 review thread was fixed and resolved, and the
local independent parser-backed review was clean. The separate GitHub Security
Review did not execute because its quota was exhausted; no live Obsidian render
was repeated.

## Local Canmore JSON security checkpoint

Security Cloud occurrence
`commit:8fc721c0bb0881919910f4805e72250d`. Message-level Canmore can carry a
JSON string nested inside the already parsed provider graph; the old path called
`JSON.parse` before the canonical sanitizer's depth, entry, and string budgets.
The candidate performs one quote/escape-aware, non-materializing preflight
first. JSON-looking input is limited to 4 MiB of source text, 64 nested
containers, and 4,096 structural tokens. These parse ceilings remain wider than
the existing canonical 16-level/512-entry sanitizer, so valid Canvas payloads
retain the established truncation behavior rather than being silently narrowed.

Exceeded budgets throw fixed code `canmore-json-budget-exceeded`. Inline capture
tests prove the resulting normalization failure retains byte-identical raw
length/hash/body plus manifest and emits no canonical artifact. Plain provider
text, malformed JSON fallback, quoted punctuation/escapes, bounded scalars,
valid create/update events, exact boundaries, and the reviewed 129-character
numeric scalar retain their prior semantics. Evidence: 166 test files / 5,057
tests, the focused seven-file / 202-test matrix, production build, and
source/platform lint with only the same three pre-existing warnings. Independent
review found one P3 numeric-type regression; it is fixed and covered. The source
fix merged through PR 26 as `915e367`; reviewed head `a24d696` is an ancestor of
fetched `origin/main`, with clean current-head CI and Code Review. Browser OPFS
and physical destination persistence were not repeated in this slice.

Per maintainer decision, unavailable per-PR Security Review quota is not an
intermediate blocker when current-head CI/Code Review and the local independent
security evidence are clean. Do not automatically retry paid security review.
After the current large roadmap block, run one explicit Cloud Security scan of
the complete repository and reconcile its findings.

## Local TypedArray capture-integrity checkpoint

Security Cloud occurrence
`commit:0fb1786e6cf08191a25da26b5593adfc`. The document-start hook previously
captured TypedArray methods but later read configurable inherited accessors and
used species-sensitive `Uint8Array.subarray` / `ArrayBuffer.slice`. Page code
running after startup could therefore observe or mutate closure-owned response
bytes before their SHA-256 and Base64 were finalized.

The candidate snapshots native TypedArray `buffer` and `byteLength` getters at
document start, performs every later size read through captured `Reflect.apply`,
copies digest input through captured `Uint8Array.set`, and encodes Base64 directly
from bounded indexed bytes. Staged chunks are encoded as ranges without creating
subarrays. Chunk storage uses null-prototype records, and `readBoundedClone`
crosses its async Promise boundary through a null-prototype envelope so a late
`Uint8Array.prototype.then` cannot receive the exact aggregate. Direct mutation,
throwing accessors, `length`, both species constructors, thenable assimilation,
non-zero-offset views, empty/inline/staged limits, and every resolver mode are
covered.

Evidence: 166 test files / 5,069 tests, the focused 22-file / 758-test
capture-resolver matrix, production build, formatting, diff checks, and
source/platform lint with only the same three pre-existing warnings. Independent
review found the additional async-then path; it is fixed and covered. The first
GitHub Code Review then found that direct Base64 concatenation could create one
multi-million-node rope; encoding now flushes bounded 4,096-triplet blocks. A
live browser MAIN-world smoke was not repeated for this slice. The source fix
merged through PR 27 as `cf733f1`; reviewed head `51183a7` is an ancestor of
fetched `origin/main`. Fresh current-head CI and Code Review were clean; Security
Review was clean on the pre-batching security head, with the batching-only review
thread fixed and resolved. Retain the planned final full-repository Cloud scan.

## Local question-heading security checkpoint

PR 28, merged as `f53fd6d`, addresses Security Cloud occurrence
`commit:3a431a24ce6c81919819b0c524645220`. Optional question headers are built
from raw user/provider content. The previous cleanup deleted backticks and
underscores before emitting the label directly, so code-formatted HTML or even
`<i_mg>` could become an active `<img>` heading.

The candidate keeps whitespace normalization, Markdown-character stripping,
word-boundary truncation, and the 60-visible-character contract unchanged. Only
after that decision, the shared heading serializer converts backslashes and
ASCII angle brackets to numeric entities. Entity parsing yields text without a
second HTML parse, and encoding the backslashes removes odd/even escape-parity
ambiguity. The same line feeds callout, blockquote, and plain formats; disabled
headers and assistant messages remain untouched.

Evidence: all 166 test files / 5,075 tests pass in six memory-bounded batches;
the focused formatter/Markdown/append/count matrix passes 4 files / 279 tests.
Independent review found no P0-P3 issue and ran a separate 301-test pass plus 78
parser probes without an HTML node. Production build and source/platform lint
pass with only the same three pre-existing warnings. Actual Obsidian rendering
was not repeated; the reviewer used the installed Markdown parser. Existing
UTF-16 truncation can still split an emoji surrogate pair; that predates and is
not changed by this slice. Reviewed source head `bbde708` is an ancestor of
fetched `origin/main`; current-head CI, Code Review, and Security Review were
clean.

## Local tool-content boundary security checkpoint

PR 29, merged as `f58758f`, addresses Security Cloud occurrence
`commit:1a0101353b0c819183fb067d15974853`. Provider-controlled tool/search
metadata previously reached generated Markdown as active links, images,
Obsidian embeds/callouts, or message-shaped labels. The shared formatter now
uses a punctuation-encoded `Tool Activity` title and preserves the complete
body inside a collision-safe literal fence in callout, blockquote, and plain
formats. Blank lines and nested backtick runs remain intact; message counting
stays honest before and after long-callout flattening.

Claude `.standard-markdown` tool fragments are sanitized and converted to
readable Markdown before that literal boundary. A placeholder pass preserves
exact pre/code indentation and terminal blank lines without replacement-string
interpretation, cross-block marker collisions, or adjacent-fence concatenation.
When no normal Markdown body is present, Claude's whole-response fallback now
removes status/tool headers from a clone before sanitization, so the opt-in data
cannot leak through ordinary assistant content while the setting is disabled.

Evidence: all 166 test files / 5,086 tests pass in six memory-bounded batches;
the independent final review passed seven focused suites / 431 tests and found
no remaining P0-P3 issue after three converter regressions were fixed. Production
build, repository formatting, diff checks, and source/platform lint pass with
only the same three pre-existing warnings. No live Claude-page or Obsidian-render
smoke was repeated. Reviewed source head `5e88298` is an ancestor of fetched
`origin/main`; CI and current-head Code Review were clean. The historical Cloud
occurrence is closed as fixed. The late Security Review then found a separate
P2 availability issue: Claude tool conversion rescanned the full fragment per
code block and again per marker restoration.

Follow-up source head `6fe968b` replaces those scans with one conversion-local
128-bit capability and one literal restoration traversal. One mutable budget is
fresh per ordinary extraction and shared across every auto-scroll harvest before
deduplication. It bounds per-section and aggregate HTML work, markup count,
sections, code candidates, metadata rows, DOM nodes, ancestor/line work,
ordered-list sibling scans, table nesting, and retained/generated Markdown.
Exceeding a ceiling fails the complete extraction with a value-free error; it
never silently omits tool evidence or reports a partial result as complete.

Independent review additionally found pre-conversion amplification through
nested blockquotes, decoded math attributes, table descendant selectors,
repeated favicon rows, ordered-list indexing, and detached nested KaTeX nodes.
Each bounded reproducer is covered. Nested tables now fail visibly rather than
being flattened, shared result rows are read once, and KaTeX preprocessing skips
static-list candidates disconnected by an outer replacement.

Evidence: all 170 test files / 5,201 tests pass in six memory-bounded batches;
the focused converter/extractor/Markdown/sanitizer matrix passes 5 files / 233
tests. The final independent pass reran the three Claude suites plus sanitizer
(192 tests) and found no remaining P0-P3 issue. Production build, targeted
formatting, diff checks, source/platform lint, and `npm audit` pass with only the
same three pre-existing advisory warnings and zero known dependency
vulnerabilities. A real Chrome/Claude timing smoke was not repeated, so JSDOM
proves the bounded paths and regressions but not a hard browser wall-clock.

## Claude October DOM compatibility checkpoint

The fresh `codex/claude-october-dom` branch ports only the stranded transcript
scrolling and October assistant-root commits from `origin/codex/claude-compat`
onto current `main`. It deliberately excludes that stale branch's truncation
guard, which is superseded by the typed partial-DOM persistence checkpoint
below, and excludes its broad intermediate provider documentation.

Claude now prefers the semantic transcript scroller and accepts the class
fallback only outside navigation ancestry when an indexed row contains an
extractor-owned user or assistant root. Strong October identities, distinct
legacy roots, and the weak streaming fallback are unioned in priority order;
overlapping wrappers retain the prior greedy priority semantics without
quadratic pairwise scans, so strong siblings survive while a later containing
weak wrapper is discarded. A
collapsed inert wrapper inside a live indexed row remains readable, while a
hidden/inert row, dismissed outer panel, or closed artifact remains excluded.
Assistant answer chrome, October status rows, and legacy status headers are
removed only from a detached clone, preserving the visible final answer and
exact code whitespace without mutating Claude's page.

October tool rows merge with the richer legacy tool path in DOM order. Every
inspected row consumes the existing shared section/input budget; every retained
label consumes one metadata entry plus exact separator/Markdown bytes. The same
mutable budget remains shared across virtual scroll windows before
deduplication. Independent review iterations closed four retained P2s and one
interim data-loss regression: a 4,097th October row and output after an
exhausted 32 MiB Markdown budget now fail with fixed value-free errors; an
indexed navigation sidebar no longer receives scroll writes or produces a
false `complete` result; the fallback derives anchors from every supported user
and assistant role; and candidate preflight plus ancestry-set selection replaces
the former pairwise containment curve without collapsing sibling operations.

Evidence: five focused Claude suites pass 230 tests; the complete suite passes
194 files / 6,474 tests. Production build transforms 251 modules; formatting,
diff checks, and source/platform lint pass with zero errors and the same three
pre-existing warnings. The final independent review loaded production modules,
rechecked every reproducer, compared 3,000 synthetic candidate sets against the
former greedy semantics without a mismatch, and measured 4,001 / 8,001 / 16,389
`contains` calls for 1,000 / 2,000 / 4,097 rows instead of the prior quadratic
curve. No blocking issue remained.

For one bounded live canary, Comet loaded the exact 29-file build of source head
`7f4595c` from the established unpacked-extension directory after creating a
rollback snapshot under `CodexTools/liska-dist-before-claude-7f4595c-20261024-1848Z`.
The authenticated Claude page exposed messages 26–32 plus a `Load previous
messages` control. With persisted settings left untouched, one trusted click
saved a new 7,706-byte Markdown file containing six non-empty current-window
turns: three user and three assistant records, six v1 message boundaries, and
one format marker. Structural checks found zero `Claude responded`, `Copy
answer`, `message-actions`, `data-cds`, or `data-testid` leakage. The browser
reported `Saved locally`; the canary submitted no Claude message and made no
page edit. The file proves the Download destination succeeded. Any additional
configured local destination fan-out was not independently inspected.

This canary proves current October DOM extraction for the mounted window only.
It does not prove full-history auto-scroll for the 32-message chat, because the
persisted auto-scroll setting was not changed and earlier messages remained
behind Claude's explicit load control. It also produced no tool-activity block,
so live October label output remains unproven despite the bounded offline path.
After the final candidate-work and sibling-preservation fixes, the exact
29-file build of source head `c5ea76c` replaced the installed tree with zero
hash or size differences and was reloaded once. The extension details page
showed an active service worker and no Errors control. No second private-chat
export was needed or performed.

## Provider-owned readiness checkpoint

The fresh `codex/provider-readiness-port` branch ports only the four selector
readiness commits from the stale compatibility stack onto current `main`.
Historical STATUS/provider-plan edits and the superseded truncation guard are
absent from the code diff. Bootstrap now receives one exhaustive typed
`CONVERSATION_READY_SELECTORS` map derived from each extractor's owned selector
module instead of carrying a broad duplicate cross-provider literal.

The map covers six logical platforms and all seven registered host surfaces:
Gemini, Claude, ChatGPT, Perplexity, DeepSeek, and both Gemini Notebook hosts.
Immediate and MutationObserver checks query only the selected provider's full
supported readiness surface, including current and legacy fallbacks. Perplexity's
legacy query selector is single-sourced outside its current live-selector group;
Claude combines the complete post-PR-43 user/assistant role groups while requiring
an indexed owned row or supported rowless transcript root. Foreign-provider,
broad conversation-class, dead ChatGPT article, and thread-width decoys do not
trigger early injection.

Readiness remains only a local UI-control hint. It performs no extraction,
capture, messaging, fetch, persistence, or credential read. ChatGPT and DeepSeek
remain structured-first, the 100 ms mutation debounce is unchanged, and the
unconditional 10-second escape still injects controls when a supported page has
no mounted conversation DOM.

Evidence: the focused selector/bootstrap/Perplexity matrix passes 5 files / 276
tests; the complete suite passes 196 files / 6,594 tests. Production build
transforms 252 modules; formatting, diff checks, and source/platform lint pass
with zero errors and the same three pre-existing warnings. Independent review
ran the production modules through 18 positive, 90 cross-provider negative, and
four unsupported DOM cases with zero discrepancy and found no material issue.
No live-provider timing or injection claim is attached to this wiring
checkpoint.

## ChatGPT paired-DOM fallback checkpoint

The fresh `codex/chatgpt-dom-fallback` branch selectively adapts upstream
`b60e88c` to Liska's explicitly partial rendered fallback. API-first complete
graph capture remains the ordinary path; selected-branch and explicit replay
failures remain fail-closed; raw/manifest/canonical companions, structured
projection, archive image authority, destination receipts, and partial-DOM
overwrite protection are unchanged. Upstream's blob-image collector and global
current-layout-first switch are deliberately absent.

The fallback now recognizes current `div[data-turn-key]` pairs and every
supported legacy section selector together. Priority-preserving DOM overlap
selection keeps distinct mixed-rollout roots while dropping only a weaker
containing duplicate. A paired turn emits its prompt followed by its rendered
answer blocks; date separators and the assistant role label stay out of both.
A valid stable turn key always controls both role keys even when child message
IDs arrive later. Child IDs are used only when the turn key is absent; keyless
same-window duplicates retain distinct fallback keys. Identity across keyless
virtual remounts remains best-effort, consistent with the mandatory
`dom-fallback / partial` result.

One shared scroll axis now measures distance from the oldest edge for ordinary
positive and column-reverse negative scroll origins. ChatGPT requests a two-
second visible top settle so late older pages can mount before completion. A
zero-range current window is not skipped while that settle can still produce
history; hidden pages never settle complete and flow into the existing runtime
`partial` outcome. Normal-axis Claude and legacy ChatGPT behavior retain their
previous accumulation semantics.

Independent review found and closed four P2 data-integrity seams: paired user
fallback could misclassify assistant preformatted text; first-match legacy turn
selection could discard a distinct testid-only root; and late child IDs could
change stable remount keys and retain stale plus final messages. GitHub review
then proved that zero-range history growth reset stability but not the settle
clock, letting a second late page be skipped; every growth now restarts both.
The final pass
also verified API-first/selected/replay isolation, mixed current/legacy order,
reverse-axis delayed loading, hidden/zero-range handling, and typed partial-DOM
persistence.

Evidence: ten focused suites pass 366 tests; the complete suite passes 198
files / 6,615 tests. Production build transforms 253 modules; formatting, diff
checks, and source/platform lint pass with zero errors and the same three
pre-existing warnings. Raw browser DOM access was unavailable under the browser
host policy. A native read-only observation exposed one visible user heading and
two assistant headings plus the current compact launcher, but does not prove the
CSS selectors or real reverse-scroll mechanics. No forced live fallback or live
full-history claim is attached to this checkpoint.

## Typed partial DOM persistence checkpoint

Source head `32fb7b5` carries the existing DOM loader outcome as runtime-only
`complete`, `partial`, or `unknown` evidence from shared virtualized extractors
and Gemini. A skipped, disabled, unconfigured, or missing-container loader is
explicitly unknown; only a non-skipped successful load is complete. Existing
timeout warnings remain unchanged. This signal is distinct from structured
archive `capture_completeness` and is never serialized into note frontmatter or
body.

Before authorizing an exact same-conversation mutable Obsidian overwrite, a
known-partial note now compares its incoming message count with the existing
note's trusted v1 sentinels or strict legacy `message_count`. A smaller capture
fails as `partial-capture-would-shrink-note`; absent, malformed, mismatched, or
otherwise untrusted old count fails as
`partial-capture-existing-count-untrusted`. The guard stops before image or
Markdown writes and never escapes to a suffix filename. First saves,
equal/larger partial counts, File/Clipboard, valid complete/unknown traffic,
and immutable archive presentations retain their previous behavior. Invalid
partial direct-call counts fail with a fixed value-free code.

Evidence: all 171 test files / 5,272 tests pass in six memory-bounded batches;
the focused extraction/note/validation/append/background matrix passes 9 files /
569 tests. Independent review passed 8 focused suites / 404 tests plus 14 strict
count probes and 24 isolated save scenarios with no P0-P3 finding. Production
build, targeted formatting, diff checks, source/platform lint, and `npm audit`
pass with only the same three pre-existing advisory warnings and zero known
dependency vulnerabilities. No destructive live Obsidian timeout smoke was run.
This count guard does not prove message-prefix/content alignment and does not
eliminate concurrent-write races.

## Compact Liska launcher checkpoint

Source head `d8f711d` replaces the two permanently expanded export controls with
one fixed 44 by 44 pixel local-SVG Liska launcher. A trusted launcher click,
mouse hover, or keyboard focus reveals the existing controls; `Escape`, focus
departure, or a completed action collapses them again. The launcher itself has
no export authority: only the unchanged real action buttons can start work, and
their trusted-event checks remain in force. Non-ChatGPT providers receive only
the current-thread action, while ChatGPT retains both current-thread and branch
selection.

Busy state, reinjection, focus handoff, localization, and mobile safe-area
placement are covered without new assets, permissions, dependencies, network
requests, or persisted state. At viewports up to 540 pixels, ordinary toasts
move to the top-right so they cannot cover the vertically stacked launcher
actions. The all-branches stop card intentionally remains above progress toasts;
its final result becomes visible after the stop card is removed.

Evidence: all 171 test files / 5,285 tests pass in six memory-bounded batches;
the UI/bootstrap subset passes 2 files / 104 tests and the complete content
batch passes 52 files / 2,141 tests. Production build/typecheck, formatting,
diff checks, source/platform lint, and `npm audit` pass with only the same three
pre-existing advisory warnings and zero known dependency vulnerabilities. A
live Comet smoke loaded the candidate unpacked build, confirmed the collapsed
fox, trusted reveal of both ChatGPT actions, and `Escape` collapse without
starting an export. The installed tree was then restored to the prior stable
build. Real touch input, narrow-device safe-area geometry, and other-provider
host CSS remain live visual follow-ups rather than claimed proof.

## Canonical HTML renderer foundation checkpoint

Source head `3a5af58` introduces the pure `liska-html/1` presentation boundary
described by ADR-036. It renders one validated canonical branch directly rather
than reconstructing HTML from the deliberately lossy legacy Markdown view.
The renderer is deterministic and browser/destination-independent: it performs
no capture, network, storage, clock, DOM, download, or archive mutation.

The default profile exposes only ordinary visible user/assistant messages.
Non-user roles, hidden/non-final/tool-recipient messages, and their bodies stay
canonical-only. Enabling tool content reveals only typed reasoning, tool,
execution, and error blocks inside otherwise eligible messages. Every canonical
block family is either rendered or represented by an explicit aggregate
diagnostic/placeholder; provider HTML and Markdown images remain inert.
External navigation is limited to exact credential-free HTTP(S) links that
require a user click.

Optional local assets require a separate finalized binding set. Each binding
must agree with a canonical fetched asset on opaque ID, content-addressed path,
lowercase SHA-256, MIME type, and byte length. Only PNG/JPEG/GIF/WebP may become
local images; other allowlisted passive types are download links. The renderer
never infers authority from canonical paths, filenames, provider URLs, or
acquisition state alone, and it cannot itself verify absent bytes or a caller's
binding-set digest.

Work is bounded before recursive validation and before expensive Markdown AST
construction. Caller ceilings may only tighten global limits. The parser guard
covers direct and mixed quote/list nesting, CR/LF/CRLF, CommonMark backtick and
tilde fences, invalid backtick info strings, ambiguous raw-HTML fence state,
per-line container runs, and aggregate container work. UTF-8 output bytes are
counted incrementally. Exceeding a limit fails with a stable value-free code and
never returns a partial HTML document.

Evidence: the focused renderer suite passes 127 tests. Independent review found
and closed inherited array behavior plus four Markdown pre-parser/state bypass
families; its final pass found no remaining P0-P3 issue. All 171 repository test
files / 5,329 tests pass in six memory-bounded groups. Production build/typecheck,
repository formatting, diff checks, source/platform lint, and `npm audit` pass
with only the same three pre-existing warnings and zero known vulnerabilities.
Live provider/browser delivery and offline asset-bundle opening are intentionally
not claimed: settings, destination receipts, File persistence, and UI wiring are
the next slice. Automatic PDF remains a separate transport/rendering decision.

## Local append-boundary security checkpoint

PR 30, merged as `7ff531f`, addresses Security Cloud occurrence
`commit:65c64c5574f08191871348273e586bf6`. Visible `**User:**` and provider
labels were both presentation and identity, so hostile plain-format content
could inflate the old body count and turn a real append into a successful
zero-message no-op.

Ordinary conversation bodies now declare boundary format v1 and place one
exact extension-owned sentinel before each complete message group. Tool/search
evidence and question headers sit inside that group. Provider, user, and tool
content reserve the exact spellings. Image placeholder stripping and
destination-specific resolution preserve only pre-existing service lines in a
declared v1 body and neutralize marker substrings newly composed by each
transform; unterminated provider fences cannot hide later sentinels.

V1 notes count exact markers. Unmarked legacy notes recover from their valid
extension-generated frontmatter count, so already-poisoned bodies can append
the right tail while remaining byte-preserved. An unmarked legacy note without
a trustworthy count returns fixed error `append-message-boundaries-untrusted`,
writes nothing, and cannot fall through to overwrite. ADR-033 records the
format, compatibility, image-transform, CRLF, and explicit-migration rules.

All 167 test files / 5,103 tests pass in six memory-bounded batches. Focused
source-to-sink tests cover the historical forged-label suppression,
plain/callout/blockquote, question headers, tool groups, LF/CRLF, optional
counts, unclosed fences, image-composed markers, repeated no-op, personal
annotations, and multi-output refusal. Independent review found and rechecked
the frontmatter separator, post-image transform, and v1 heading-lookback seams
with 240 round-trip scenarios plus 26 probes; no P0-P3 issue remains. Production
build, repository formatting, diff checks, and source/platform lint pass with
only the same three pre-existing warnings. A live browser/Obsidian append was
not repeated. Reviewed source head `e26f648` is an ancestor of fetched
`origin/main`; CI and current-head Code Review were clean. The historical Cloud
occurrence is closed as fixed. Security Review was still running when the
non-blocking merge completed and was not retried.

## Local citation-boundary security checkpoint

PR 31, merged as `76f1254`, addresses Security Cloud occurrences
`commit:cb0e9bb83f88819181f8a884fdf468a9` and
`commit:1972e53d5bbc81918ded9e6b8bd3b4d7`. Provider HTML previously gained
extension-only footnote authority from public attribute names, NotebookLM
fallback labels were not typed, and a valid HTTP(S) source URL could terminate
its Markdown destination.

Extension-generated refs/definitions now carry a 128-bit per-run capability
and strict decimal / `mN-N` labels. Ordinary, definition, and table consumers
all require both. Marker-like provider DOM is retained as entity-literal text.
NotebookLM rejects nonnumeric fallback labels. Perplexity and Gemini/Claude
Research share one canonical HTTP(S) destination serializer that percent-encodes
literal backslashes and parentheses without double encoding existing escapes.

All 168 test files / 5,112 tests pass in six memory-bounded batches. Focused
tests cover forged refs/definitions, guessed/cross-realm tokens,
malformed labels, table carriers, hostile Research URLs, unsafe schemes,
encoded delimiters, ordering, deduplication, title upgrades, and ordinary
provider/Research output. Independent review found and rechecked the query/
fragment backslash edge. It passed 284 citation tests, 37 targeted Research
checks, and a final 176-test rerun; CommonMark probes produced one link and zero
injected images, with no P0-P3 remaining. Production build, repository
formatting, diff checks, and source/platform lint pass with only the same three
pre-existing warnings. Live provider sharing and Obsidian rendering were not
repeated. Merge `76f1254` is on fetched `origin/main`; current-head CI, Code
Review, and Security Review were clean. Both Cloud occurrences are closed as
fixed.

## Local provider-Markdown rendering security checkpoint

Branch `codex/security-deepseek-markdown` addresses Security Cloud occurrence
`commit:4aa52b95bddc819189aa49cfe8ef0559`. Structured provider Markdown previously
passed from the canonical projection to the reading export with only raw angle
brackets escaped. Remote and loopback images, unsupported destinations, and
Obsidian links/embeds could therefore remain active in a rendered note.

The reading boundary now parses CommonMark and edits exact source positions.
Provider-authored inline/reference images, private or unsupported link and
definition destinations, and Obsidian `[[...]]` / `![[...]]` prose become
entity-literal. Public HTTP(S) links, fragments, formatting, math, footnotes,
multiline labels, indented/fenced/list-contained code, and multiline inline
code remain intact. Structured user-role records receive the same protection.
Raw, manifest, and canonical companions remain unchanged.

Validated local ChatGPT archive links are not recognized by shape alone. The
sandbox localizer carries only exact destinations it generated after raw,
canonical, receipt, source-reference, hash, and destination verification. The
formatter requires membership in that runtime set plus the established
content-addressed path grammar. Provider-authored lookalikes stay literal.
ADR-035 records the contract.

All 169 test files / 5,160 tests pass in memory-bounded batches. Nine focused
source-to-sink suites pass 416 tests. The first independent patch review found
seven concrete issues in the discarded bespoke scanner: malformed-container
nesting, list-fence lifetime, multiline/reference parsing, entity/backslash URL
decoding, path-shape-only trust, code corruption, and quadratic escape scans.
The structural implementation covers every reproducer, including the adjacent
provider-controlled user-record path. Two GitHub Code Review passes then found
nested image descriptions, single-token/active-body Obsidian footnotes,
cross-message image references and fence state, assistant math, and newly
exposed unsafe-link titles. All seven are covered without flattening code,
footnotes, or math. Production build, repository formatting, and
source/platform lint pass with only the same three pre-existing warnings; `npm
audit` reports zero known vulnerabilities. Actual Obsidian rendering was not
repeated, so renderer network behavior remains an explicit live proof gap.

## Canonical HTML File-delivery checkpoint

Source head `4528871` completes the first opt-in File-only delivery slice on
`codex/canonical-html-delivery`. Structured ChatGPT and DeepSeek snapshots retain
provider-neutral presentation context only after the raw/manifest/canonical
archive trio is confirmed. The content layer then reserializes and rehashes the
exact canonical archive once, invokes pure `liska-html/1`, and asks background to
persist fixed `index.html` followed by a deterministic
`presentation/liska-html-1.receipt.json`. Background independently revalidates
base64, strict UTF-8, byte length, SHA-256, sender, destination, and current
settings. HTML is not offered for PDF, Obsidian, Clipboard, DOM fallback, or an
unfinalized asset-bearing snapshot.

The popup exposes `Canonical HTML reading view` as a default-off opt-in enabled
only while File output is selected. A live Comet smoke found that the new field
had been omitted from the storage pass-through list: the popup reported success,
but reload returned it to false. The field is now persisted alongside the other
non-secret sync settings, with a round-trip regression test. The temporary
test-only sender relaxation was never committed. The original user settings
were restored after the smoke, and the previously installed stable build was
put back after an exact reload.

The first private canary unexpectedly contained attachment evidence. It
correctly retained Markdown plus raw/manifest/canonical and a verified JPEG,
while producing no HTML or receipt under the current no-unfinalized-assets rule.
A separate no-asset structured canary then wrote raw (41,929 bytes), manifest
(857 bytes), canonical (73,478 bytes), HTML (33,716 bytes), receipt (539 bytes),
and Markdown (33,033 bytes). It retained 11 canonical nodes, one root, zero
manifest warnings, and zero assets. A local 36-check verifier reconciled every
length/hash/provenance edge, canonical metadata, fixed paths, null asset-binding
digest, renderer version, CSP, and the absence of executable elements, event
handlers, remote `src`, external styles, base elements, and meta refresh. Comet
also rendered the saved file as a readable offline conversation.

All 180 test files / 5,615 tests pass in the established six memory-bounded
batches. A monolithic Vitest run again exhausted worker memory and is not used as
evidence; it produced no assertion failure before worker teardown. Production
build/typecheck, repository formatting, source/platform lint, and `npm audit`
pass with only the same three pre-existing warnings and zero known dependency
vulnerabilities. Independent review found no P0-P3 issue in the persistence fix;
its requested close/reopen Comet proof is covered by the live reload above. The
next HTML slice is destination-finalized local-asset bindings and then
all-branches reading bundles. Automatic PDF remains separate.

## Canonical HTML finalized-asset checkpoint

Source head `d1eae64` on `codex/html-finalized-assets` adds the second opt-in
File-only HTML slice. ChatGPT and DeepSeek attachment finalization can now return
the exact destination-final canonical archive plus confirmed File asset records.
Only after raw, manifest, canonical, and asset writes succeed does the content
layer build `liska-html-asset-bindings/1`, rebind the retained presentation to
that final canonical, and render local images/download links. Every binding must
match opaque asset ID, content-addressed path, MIME type, byte length, SHA-256,
canonical acquisition state, and `localArtifactRef`; unsupported active types
remain unbound. Obsidian success cannot authorize File HTML.

All 181 test files / 5,707 tests pass in six memory-bounded batches. The content
batch passes with four workers; an additional unlimited-worker rerun exhausted
memory without an assertion failure and is not used as evidence. Production
build/typecheck, repository formatting, diff checks, source/platform lint, and
`npm audit` pass with only the same three pre-existing warnings and zero known
dependency vulnerabilities. Independent review found no P0-P3 issue.

A local real-archive smoke reused an earlier destination-confirmed ChatGPT
snapshot containing one fetched 188,009-byte JPEG and one honest
`not-attempted` sibling. Production code reverified the actual JPEG bytes,
canonical descriptor, final record, selected path, and non-null binding digest;
the derived receipt carried the same digest. The saved HTML contained one exact
local `assets/<sha256>.jpg` image, no remote image source and no script element.
It rendered successfully in a browser; the unbound sibling remained an explicit
placeholder plus diagnostic rather than disappearing or borrowing the fetched
file. A separate live no-asset File smoke from the parent slice remains valid.

Fresh live recapture attempts on two older image conversations exposed a
separate provider-capture gap before any destination write: fail-closed A-strict
replay rejected a newly observed opaque path, then ordinary structured capture
timed out and the current ChatGPT DOM fallback found no primary turn selectors.
No archive or Markdown was falsely reported as saved. Treat this as a ChatGPT
capture-compatibility follow-up, not as evidence against finalized HTML binding.

All temporary smoke overrides were removed; the worktree is clean. The user's
stable installed build and ordinary settings (Obsidian + File on, Clipboard and
HTML off) were restored. The exact asset-aware candidate build is preserved at
`C:\Users\GIGABYTE\AppData\Local\CodexTools\liska-html-assets-candidate-d1eae64-20261024`.
Do not open this slice's PR until parent PR 36 merges cleanly; then rebase onto
current main, rerun focused/build checks, and open the next reviewed PR.

## Canonical HTML all-branches B1 core checkpoint

Stacked source commits `47e9f2b` and `002f998` define the pure all-branches
foundation without adding delivery. The separate
`liska-derived-branch-html/1` and
`liska-derived-branch-output-receipt/1` contracts accept only a closed leaf
ordinal or index role and derive exact capture-root paths themselves:
`branch-000001.html`, `branches.html`, and matching fixed receipt paths under
`presentation/`. Existing current-view v1 validators remain mutually exclusive
and unchanged.

`prepareArchiveHtmlBranchSession` preflights and validates the archive, profile,
limits and finalized binding evidence once. An iterative private graph snapshot
retains deterministic declared root/child order, parent links and compact branch
metrics. Each `renderLeaf(ordinal)` rebuilds only that selected message path and
returns one HTML result plus a frozen compact fact; the session retains no leaf
HTML cache and performs no repeated child-array, catalog or `getNodePath` work.
The default 512-leaf ceiling may only be tightened. A deterministic local index
accepts only the complete ordered set of unmodified facts issued by the same
session and exposes only generated local links, generic branch labels, counts,
current flags, aggregate diagnostics and canonical/binding provenance.

An independent review found one confirmed P2 validation-to-use race: a stateful
top-level Proxy could present a valid canonical digest during validation and
markup during a later index read. Inputs, profile/limits, binding-set headers and
binding scalars are now captured once from own enumerable data descriptors and
used only through detached snapshots; both index digests are escaped as defense
in depth. Exact Proxy regressions now perform zero ordinary getter reads. The
repeat review found no remaining P0-P3 issue.

Evidence: all 183 test files / 5,865 tests pass in six memory-bounded batches.
The focused 13-suite / 894-test matrix includes byte-equivalence with the
defensive current renderer, a 12,000-node chain, exact 512/513 leaf boundaries,
wide/shared-prefix order, session-bound fact rejection, hostile inputs and both
current/branch transport contracts. Production typecheck/build (241 modules),
repository formatting, diff checks, source/platform lint and `npm audit` pass
with only the same three pre-existing warnings and zero known dependency
vulnerabilities. Browser delivery, persistence, aggregate HTML budgets,
cancellation and unknown-write behavior remain B2/B3; the closure-private
message bodies retain the documented no-mutation obligation.

## Canonical HTML all-branches B2a persistence checkpoint

Source commits `395c80d` and `f28281e` add a closed, not-yet-invoked File
transport for one already-built branch leaf or index. The exact
`persistDerivedBranchHtmlPresentation` envelope accepts no caller path, receipt,
bundle count or completeness flag. Background verifies the detached
`liska-derived-branch-html/1` bytes first, writes the exact generated HTML path
once, and only terminal exact-path confirmation authorizes construction and one
write of the locally matched receipt. Current-view v1 remains a separate action
and response contract.

`liska-derived-branch-html-persist-response/1` retains two independent sink
facts. Confirmed HTML is not downgraded when its receipt is unknown or
not-dispatched; unknown HTML blocks the receipt and cannot authorize a retry.
Cleanup-deferred evidence stays on the affected write. A bounded content sender
distinguishes pre-dispatch refusal, attempted-but-unconfirmed transport, and a
validated detached response; its 120-second deadline reports only unconfirmed,
does not cancel the background write, ignores late callbacks and never retries.

Independent review found two admission P2s before the final state. First,
descriptor validation did not retain the admitted caller envelope, so a Proxy
or mutation during `getSettings()` could replace capture identity before File
dispatch. The listener now snapshots the complete envelope, artifact and dense
File output exactly once before sizing and uses that detached value throughout.
Second, a stateful `action` descriptor could initially evade detachment and flip
later. New branch dispatch now also requires a closure-local admission
capability threaded through every async gate and checked at the final handler;
the message cannot supply it. Five tested flip points produce zero writes. A
separate callback-context loss that could leave the sender pending is bounded
and settles value-free as unconfirmed.

Evidence: all 188 test files / 6,079 tests pass in six memory-bounded batches.
The focused background/B1/B2a matrix passes 33 suites / 1,097 tests, and the
bounded sender matrix passes 10 suites / 434 tests. Production typecheck/build
(244 modules), repository formatting, diff checks, source/platform lint and
`npm audit` pass with only the same three pre-existing warnings and zero known
dependency vulnerabilities. B2a has no bootstrap caller and makes no delivery
claim; live Chrome timing, B2b canonical authorization and B3 bundle
orchestration remain explicit next gates.

## Canonical HTML all-branches B2b authorization checkpoint

Source commit `107e763` adds the target-free archive evidence and authorization
layer without enabling the exporter. `StructuredArchivePresentationContext`
retains only provider-neutral archive identity, exact manifest/canonical
descriptors and the presentation profile. The existing selected context extends
that base with an exact target/path; ChatGPT's stricter subtype and current
single-view API remain compatible.

One shared authorization boundary preflights the closure-private archive,
serializes the exact canonical JSON once, verifies UTF-8 length and SHA-256, and
rechecks detached identity/descriptors across the single async hash. Current
`prepareDerivedHtmlArtifact` and the new branch adapter use that same path.
`prepareDerivedHtmlBranchPresentationSession` then creates one B1 session and
builds leaf or index artifacts on demand: canonical hashing is not repeated,
each materialized HTML body receives its own artifact hash, and no all-leaf HTML
cache or persistence claim exists.

File-finalized evidence now also has an archive-level builder. It reconciles the
whole final canonical asset map and binding digest once; the prior selected-view
builder is a compatibility wrapper over the same work. Tests compose one
synthetic ChatGPT/DeepSeek finalized context through B2b into the bounded B2a
sender, but no bootstrap/provider route invokes it yet.

Independent review found one selected-path P2 during the refactor: the manual
parent walk had lost declared-root membership and parent-to-child symmetry checks
from the old `getNodePath`. A shared descriptor-only helper now verifies dense
root/child arrays, exact bidirectional ancestry, root uniqueness, path bounds and
cycle/repeat rejection in both retention and selected authorization. The initial
authorization preserves the prior archive/selected JSON-preflight ordering and
error codes; post-hash checks preflight only the selected array before detecting
structural drift. Repeat review found no remaining P0-P3 issue.

Evidence: all 190 test files / 6,212 tests pass in six memory-bounded batches.
The focused B2b matrix passes 15 suites / 848 tests, including a 4,096-node
selected path, once-only canonical hashing, per-output hashes, 512 branches,
same-session facts, hostile descriptors and B2b-to-B2a composition. Production
typecheck/build (246 modules), repository formatting, diff checks,
source/platform lint and `npm audit` pass with only the same three pre-existing
warnings and zero known dependency vulnerabilities. B3 orchestration, aggregate
budgets, cancellation, index-completion gating and live browser delivery remain
explicitly unimplemented.

## Canonical HTML all-branches B3a measurement checkpoint

The pure B3a plan now measures the complete File HTML bundle without dispatching
or writing anything. One destination-finalized archive capability authorizes the
canonical bytes once, then renders every leaf followed by the local index. The
plan retains only compact artifact, receipt and exact message-envelope
fingerprints plus the original same-session rendering facts; HTML/base64 bodies
exist only transiently. A closure recreates one document at a time in the same
session and withholds the body unless its descriptor, provenance, receipt bytes
and full JSON envelope reproduce exactly. Cancellation and failure are sticky,
concurrent recreation fails closed, and there is no retry or caller-supplied
path/completeness authority.

Markdown and HTML now share one exact physical-byte budget. HTML reserves its
artifact and receipt bytes atomically and separately accounts the homogeneous
HTML bytes produced by both render passes. Structural preflight also counts two
File writes for every leaf and the index: 512 leaves with two Markdown
destinations plus File HTML is rejected before persistence at 2,052 planned
writes rather than silently raising the 2,048 ceiling or omitting an output.
The normal sender and dry measurement use the same deterministic envelope
builder, so message-size admission cannot drift between the two passes.

Independent review found and the implementation closed one P2 identity race: a
stateful context could previously present capture identity A through ordinary
property reads and canonical B through own descriptors. The plan now detaches
the exact archive-context descriptors before its first await and uses that one
snapshot for both receipt identity and B2b authorization. Proxy and first-yield
shell-mutation regressions cover the boundary. The repeat review found no
remaining P0-P3 issue.

Evidence after the fix: the focused plan/budget/transport set passes 3 suites /
95 tests; the complete content set passes 62 suites / 2,523 tests. Production
typecheck/build transforms 246 modules, scoped ESLint, Prettier and diff checks
are clean, and the independent rereview passes 5 suites / 199 tests. B3a still
has no bootstrap caller and performs zero destination writes. B3b must wire the
shared structural option, finalized File evidence, sequential observations,
unknown-write halting and index-completion summary before any live canary.

## Canonical HTML all-branches B3b1 evidence checkpoint

ChatGPT all-branches extraction now retains a separate target-free
`StructuredArchivePresentationContext` from the exact captured archive,
companion descriptors and snapshotted tool-content profile. It carries no
selected target or path and remains distinct from the existing current/selected
presentation capability. Invalid archive evidence fails closed through the
established selection-failure path without provider-value details.

Attachment finalization can now return a separate
`fileArchivePresentation` capability. It is created only after the
destination-normalized File manifest/canonical pair is confirmed and only from
asset records whose exact File binary writes were reconciled as fetched.
Obsidian completion, incomplete File finalization and evidence-builder failure
cannot authorize it; builder failure also does not downgrade the already
completed archive. Bootstrap forwards the archive context only for an explicit
all-branches HTML + File request. The deferred warning remains and no HTML or
receipt dispatch is enabled by this checkpoint.

Evidence: the complete repository suite passes 191 files / 6,234 tests; content
passes 62 / 2,528 and extractors pass 17 / 578. Production build transforms 246
modules; lint has zero errors and only the same three baseline warnings;
formatting and diff checks are clean. Main-agent focused verification passes 3
suites / 110 tests and the independent review passes 5 suites / 251 tests with
no P0-P3 finding. B3b2 still owns the no-attachment File evidence path, combined
measurement, sequential delivery, unknown-write halting and user summary.

## Canonical HTML all-branches B3b2a persistence checkpoint

The all-branches persistence layer can now accept an explicit File HTML request,
and that request must match the exact bit retained by the structural preflight.
HTML cannot be added after a weaker preflight. Markdown measurement and B3a HTML
measurement consume one physical-byte budget before the first presentation
write; a combined budget rejection leaves the retained archive intact and
dispatches neither Markdown nor HTML. Without the opt-in, the legacy version-1
summary shape and behavior remain unchanged.

After combined measurement, Markdown keeps its existing per-destination
independence. File HTML then recreates and sends one leaf pair at a time. HTML
and receipt outcomes are counted separately; an unconfirmed transport charges
both planned files as unknown and stops all later File HTML without retry.
Confirmed HTML remains confirmed when its receipt is unavailable. Known
non-dispatch may allow later leaves, but the index body is not even recreated
unless every leaf pair is confirmed. A Stop waits for an in-flight pair's
observation, records it, and prevents the next pair. File Markdown unknown also
blocks subsequent HTML, while a confirmed Markdown failure may leave the
independent HTML route available.

Plain/no-attachment export may create presentation evidence only after the exact
File trio is confirmed. Attachment-finalized export may use only its supplied
evidence and never rebuild from the older pre-attachment archive. A new
reconciliation boundary detaches context descriptors and bindings once, then
matches them to the exact accepted File receipt by destination, identity,
manifest digest/length, canonical length and every supported asset's
path/hash/MIME/length. The accepted receipt protocol does not carry canonical
SHA-256, so B3a still reserializes and authorizes the canonical body/hash; the
sink link available here is its exact length plus the finalized manifest hash.

Independent review found and the implementation closed one P2: valid evidence
for canonical B could previously be paired with a File receipt for A when both
shared capture identity. The mixed A/B regression now produces HTML
`evidence-unavailable`, preserves Markdown, and sends zero HTML messages. The
repeat review found no remaining P0-P3 issue.

Evidence: the complete content set passes 63 suites / 2,577 tests; main-agent
focused verification passes 5 suites / 284 tests. Production build transforms
250 modules, scoped ESLint, Prettier and diff checks are clean, and the final
independent rereview passes 4 suites / 216 tests. This checkpoint exposes no
bootstrap/UI caller yet; summary rendering and live delivery remain B3b2b.

## Canonical HTML all-branches B3b2b bootstrap checkpoint

Bootstrap now computes one File HTML opt-in before the structural preflight and
passes the same decision into the prepared persistence session. An oversized
combined plan is therefore rejected before the ChatGPT attachment/raw pipeline
writes anything. Attachment mode forwards only the destination-final
`fileArchivePresentation`; the plain/no-attachment path supplies no evidence
and lets the persistence layer create it only after the File trio is confirmed.
HTML-off and no-File paths omit the request entirely and preserve the legacy
summary/messages. The single-view HTML helper is never used for all-branches.

The former “not available yet” warning is removed. The authoritative summary
now reports Markdown/archive and File-only HTML separately. A clean complete
run names both formats and attributes HTML only to File even when Markdown also
reaches Obsidian. Partial, failed, rejected and cancelled runs expose closed
HTML status/reason, confirmed leaf pairs, index-pair state, confirmed/unknown/
not-dispatched sink counts, unknown bytes and deferred cleanup without
inventing a failed physical-write state or leaking provider/native errors.
Attachment caveats still turn an otherwise complete run into a warning.

Evidence: focused bootstrap/summary verification passes 3 suites / 48 tests;
the complete content set passes 63 suites / 2,584 tests. Production build
transforms 250 modules; scoped ESLint, Prettier and diff checks are clean. The
independent bootstrap review passes 4 suites / 142 tests with no P0-P3 finding.
The content chunk is now 501.07 kB minified and crosses Vite's informational
500 kB warning threshold; behavior is unaffected, and code splitting remains a
later maintainability task rather than a last-minute delivery rewrite. Live
browser delivery is the remaining gate for this stacked checkpoint.

## Canonical HTML all-branches live reconciliation fix

The first live all-branches File canary retained a complete raw/manifest/
canonical archive, two confirmed PNG assets, two Markdown leaves and the
Markdown index, but produced no HTML or presentation receipts. Replaying the
fresh capture through the pure pipeline proved that archive identity, File
receipt reconciliation and both asset bindings were valid; plan preparation
then failed at the renderer boundary with `html-input-invalid`.

The defect was in the reconciliation snapshot itself. Strict descriptor reads
materialized each accepted binding as a null-prototype record, while the HTML
JSON preflight intentionally accepts only ordinary plain records. Reconciled
evidence therefore became unusable immediately after it had been validated.
Bindings are now copied into frozen ordinary objects after the same exact-key
read. The security and destination-honesty checks are unchanged.

A regression now passes reconciled File evidence with a confirmed PNG through
the real all-branches renderer and builds a leaf. The live capture also passes
the complete offline evidence, reconciliation and three-document planning path
after the fix. The popup regression additionally sends its real settings
message through structured-clone/JSON transport and the worker validator, so a
mixed popup/worker generation remains distinguishable from a schema defect.

Evidence: the focused affected set passes 6 suites / 295 tests; production
build transforms 250 modules; lint has zero errors and the same three baseline
warnings; formatting and diff checks are clean; the complete suite passes 192
files / 6,292 tests. The rebuilt installed extension
matches its candidate at 29/29 files. The final live canary produced one
complete capture with raw/manifest/canonical, two confirmed PNGs, two Markdown
leaves plus index, two HTML leaves plus index, and three receipt files. Every
HTML byte length and SHA-256 matches its receipt; no blob, extension, backend
API, signed-query or provider download route remains in the HTML. The local
index and one leaf were opened in Comet and rendered with working relative
navigation and readable layout. This checkpoint is ready to commit.

## Compact launcher current-main port checkpoint

The compact launcher delta now sits directly above the reviewed typed-partial
head `e7455ec`, which already includes canonical HTML File delivery from current
`main`. The port retains the same six launcher/localization/test/documentation
files; canonical HTML settings/messages and partial-capture persistence guards
are inherited unchanged. The only manual merge resolution preserved the typed,
launcher, and canonical HTML checkpoint sections together in this file.

Evidence: the launcher UI suite passes 1 file / 70 tests and the complete suite
passes 181 files / 5,699 tests. Production build transforms 239 modules; lint
has zero errors and the same three baseline warnings; platform lint, formatting
and diff checks are clean. Independent integration review found no P0-P3 issue
in authority, trusted-event, focus, busy/reinjection, picker/stop-card,
localization, HTML-setting, or typed-guard boundaries. The previous live Comet
launcher smoke remains applicable to the unchanged six-file delta; the combined
current-main build has not yet replaced the installed all-branches canary.

## Compact launcher + all-branches HTML integration checkpoint

The reviewed compact launcher head `fea4680` is now integrated with the
live-verified all-branches HTML delivery stack. Typed partial-DOM persistence,
canonical HTML, finalized asset bindings, all-branches Markdown/HTML receipts,
and the compact two-action ChatGPT launcher coexist in one build. The merge had
documentation-only conflicts; code and message contracts merged without manual
rewrites.

Independent review found and the integration closed two narrow mobile/busy UI
issues. At widths up to 540 pixels, an active all-branches Stop panel formerly
shared the toast's top-right coordinates and obscured progress. Such toasts now
move to a safe-area-aware bottom position above the collapsed launcher only
while Stop is active, including existing/replaced toasts and controller cleanup.
The busy spinner also ignores trusted launcher toggles, so hidden disabled
actions cannot reopen or leave a stale pinned latch; the first idle click opens
normally.

Evidence: the focused integration set passes 10 files / 602 tests; the launcher
suite passes 72 tests; and the final clean complete suite passes 193 files /
6,378 tests. Production build transforms 251 modules; lint has zero errors and
the same three baseline warnings; platform lint, formatting and diff checks are
clean. Final independent review found no remaining P0-P3 issue. A combined live
Comet smoke loaded an exact 29-file candidate, showed the collapsed fox without
covering the page, revealed exactly the current-thread and branch actions, and
collapsed on Escape. The known two-branch ChatGPT canary reached the picker with
653- and 73-message branches plus `Export all branches`; Cancel wrote nothing.
During capture the launcher remained collapsed/busy, and the first idle click
after cancellation reopened both actions, directly covering the latch fix. The
prior exact all-branches HTML/receipt write remains valid because the delivery
path is unchanged. Real narrow touch/safe-area geometry remains a visual
follow-up, not claimed proof. This checkpoint is ready to commit and submit.

## Live same-title owner-context checkpoint

A fresh recapture of a legacy private ChatGPT conversation preserved a complete
2,565,338-byte raw response, 23,088-byte manifest, 4,401,278-byte canonical
archive, 260,042-byte Markdown note, 225,693-byte canonical HTML view, and
540-byte HTML receipt. The archive retained 42 asset records and three exact
same-title groups: two PDF records, five DOCX records, and three further DOCX
records. All ten records have distinct opaque asset IDs; filename equality did
not deduplicate them.

The original raw carries unsupported or ambiguous owner context. Liska therefore
emitted the stable owner-context warning, called no optional resolver/acquirer,
and preserved all 42 assets as `not-attempted` with no SHA-256, local path, or
false fetched claim. This proves live same-title identity and canonical
preservation, not collision-free destination naming for multiple fetched files.
That remaining binary question belongs to a future explicit owner-context
contract and does not authorize borrowing the ordinary-chat resolver.

A new live-shaped regression fixes the observed 2/5/3 topology: ten distinct
IDs survive final canonical rebuilding under ambiguous ownership, all terminal
states remain honest, owner values are absent from canonical output, and no
optional binary path runs. The focused owner-context suite passes 83 tests.
Together with the inventory suite, focused evidence passes 2 files / 104 tests;
the final complete suite passes 193 files / 6,379 tests. Production build
transforms 251 modules; lint has zero errors and the same three baseline
warnings; platform lint, formatting and diff checks are clean. Independent
review found no remaining P0-P3 issue or vacuous assertion path.

## Live generic ZIP binary checkpoint

A fresh ordinary-owner ChatGPT recapture retained a 9,825,646-byte raw response,
139,943-byte manifest, 20,484,025-byte canonical archive, 1,938,029-byte HTML
view, and exact 603-byte receipt. Of 267 canonical assets, nine were fetched and
destination-confirmed: four JPEG, three PDF, and two generic ZIP files. Every
binary's content-addressed filename, byte length, SHA-256 and canonical local
reference match the saved bytes. The two ZIP files are 6,545 and 7,055 bytes,
start with `PK0304`, contain seven readable entries each, and contain no Office
content-type, relationship, PowerPoint, Word, or Excel package roots.

ZIP remains a passive download. Production now accepts exact
`application/zip` only after bounded response reading and a fixed-record prefix
gate: ordinary local-file headers require at least 30 bytes and empty-archive
EOCD records at least 22. MIME-labelled arbitrary bytes and 29/21-byte truncated
headers fail before SHA/runtime persistence while still charging read budget.
This is deliberately not a complete ZIP integrity parser; split, spanned, SFX,
and temporary-split prefixes remain unsupported without separate evidence.

The same capture left five PPTX and two text/plain references `not-attempted`;
interpreter diagnostics explicitly record incomplete resolution. ZIP success
does not relabel or authorize those families. The HTML receipt matches its file
and carries a non-null binding digest; nine fetched assets remain canonical even
when only four selected-branch JPEG references render locally. One literal
`backend-api` phrase occurs only as inert visible text, never in `href`, `src`,
query, or signature-bearing markup. The raw remains below the 16 MiB staged
threshold, so that gate is still open.

Focused acquisition/interpreter/receipt verification passes 3 files / 124
tests. Production build transforms 251 modules; lint has zero errors and the
same three baseline warnings; platform lint, formatting and diff checks are
clean. Independent review reproduced both ZIPs and found no P0-P3 issue while
confirming the prefix-only compatibility boundary. The final complete suite
passes 193 files / 6,385 tests.

## Live CSV negative-evidence checkpoint

A separate fresh ordinary-owner ChatGPT recapture retained a 2,341,476-byte raw
response, 34,869-byte manifest, and 5,392,330-byte canonical archive with 64
asset records. The established active route fetched four verified JPEG images;
both `text/csv` records remained distinct and `not-attempted`. No CSV byte
fetch, SHA-256, local path, or false completion claim occurred, and the only
manifest warning describes the bounded four-image active audit.

This is a negative compatibility result, not authority to add a CSV route. The
current live frontend supplied no exact resolver evidence for either CSV record.
CSV stays unsupported until a credential-free, owner-bound live contract is
observed and independently gated.

## Upstream 2.14.15 audit checkpoint

The upstream audit now covers `244df7f..c1c199c` (`v2.14.9` through
`v2.14.15`): 13 commits and 52 changed files. DOMPurify, Vite, Vitest and
coverage updates are already present; fast-uri, markdown-it and zod changes are
inapplicable to the current dependency tree. Release/copy churn and the
NotebookLM dead-selector cleanup do not justify a broad merge. No upstream
permission, host-permission, CSP, provider-route, or persistence-protocol change
was found.

The high-value signal is upstream DES-019's final note-body HTML boundary, but a
direct port would escape Liska's trusted HTML-comment message sentinels, collide
with the structured `contentFormat` contract, weaken byte-accurate accounting,
and import more revealing logs. Question, tool, citation, math, table, link and
code-fence subpaths are already superseded by stronger local fixes. The next
security slice is therefore a bounded local raw-text/attribute reproducer matrix;
only a confirmed reachable seam may receive an isolated per-path fix. Final
sink-gate work remains deferred until sentinel provenance and append context are
designed explicitly.

## Local final-note HTML checkpoint

The bounded DES-019 follow-up confirmed two reachable local seams. First,
CommonMark treats LF, CRLF, and lone CR as line endings while the line-oriented
angle escape previously split only on LF; a lone CR could therefore hide a
closing fence and leave following HTML untouched. Second, a list-contained
fence could make the bespoke scanner miss the opener and treat its closer as a
new top-level opener. The second payload survived the complete
`conversationToNote` path as an active MDAST `html` node for both user content
and structured assistant Markdown.

The candidate normalizes line endings before fence tracking and obtains exact
fenced, indented, and multiline inline-code ranges from the installed CommonMark parser, with a
monotonic range cursor and a conservative bounded fallback. The authoritative
ordinary-note pass now entity-literalizes every parser-confirmed raw-HTML node,
reparses once after structural edits, and fails closed on invalid parser/range
state. Liska's two append/count comments are not text-allowlisted: the body
composer supplies ordered exact UTF-16 ranges, the safety layer verifies each
full-line marker and shifts the ranges through applied edits, and provider
copies remain inert before composition.

Focused Markdown and safety coverage passes 2 files / 236 tests. The complete
suite passes 193 files / 6,404 tests. Production build transforms 251 modules;
source/platform lint has zero errors and only the same three pre-existing
warnings. Formatting and diff checks are clean. Raw, manifest, canonical,
canonical-derived HTML, destination receipts, append refusal, and physical-byte
accounting are unchanged. Independent review exercised 3,024 production-path
combinations across HTML wrappers, inner Markdown payloads, four code contexts,
three line endings, three message formats, and both roles, plus six actual-note
cases above 1 MiB. It found zero untrusted HTML/image/private-link nodes and
retained a two-message count throughout; 10k/20k/40k helper-line probes completed
in 250/415/857 ms without the former quadratic curve. Live Obsidian rendering
was not repeated; parser reparse evidence proves the active nodes are absent
from generated source while exact generated markers remain.

## Security Cloud runtime-boundary checkpoint

The 2026-10-25 reconciliation closed three already-merged historical findings
without launching a new Cloud scan: TypedArray capture integrity
(`commit:0fb1786e6cf08191a25da26b5593adfc`), unbounded branch fan-out
(`commit:16702a6e90648191ba8a63da60539e95`), and nested Canmore JSON
(`commit:8fc721c0bb0881919910f4805e72250d`). Each occurrence advanced from
version 7/new to version 8/fixed only after its fix ancestry and current-main
invariant were reread. Eight existing findings remained open at that point.

PR 46 merged the two shared runtime-boundary repairs as `4070b1d`. Append-mode path
hints are keyed by normalized endpoint, exact vault template, stable search
root, provider, and conversation id; no API key enters the key. The current
direct path has authority over a memo, and the hinted file's parent must match
the exact current template with date tokens retained as rollover variables.
Endpoint or destination changes, sibling prefixes, leading-date templates, and
inline forms such as `AI/{platform}-{YYYY}` are covered without breaking title
renames or calendar rollover.

The Gemini CDN worker no longer calls `response.blob()` before enforcing its
10 MiB limit. It rejects a clearly oversized `Content-Length`, counts actual
streamed bytes regardless of headers, cancels on the first over-limit chunk,
and retains the existing five-second deadline through the body read. Missing
bodies, unsupported MIME, HTTP errors, stalled reads, and cancellation failures
produce stable local failures; ordinary credentialed CDN fetch and exact-cap
images retain their prior result contract. The stale append-path occurrence,
the post-buffer image-size occurrence, and the overlapping timeout occurrence
are now closed as fixed against that merged head. Five informational findings
remained open afterward.

Focused source-to-sink coverage passes 6 files / 295 tests. The complete suite
passes 198 files / 6,633 tests. Production build transforms 253 modules;
formatting and diff checks are clean. Source/platform lint has zero errors and
the same three pre-existing advisory warnings. Independent review found one
real rollover regression for a date token embedded inside a path segment; the
template matcher above fixes it, its reproducer is retained, and the final
static refresh found no remaining bypass or compatibility regression. A live
Chrome CDN transfer was not repeated, so actual browser decompression,
same-host redirect, and transport-cancellation behavior remain explicit proof
gaps rather than claimed runtime evidence.

## Security Cloud final-hygiene checkpoint

PR 47 merged the final-hygiene candidate as `47c944b`. Obsidian
text, binary, and directory body consumption uses the same transport-error
normalization as the initial fetch. Append mode no longer treats any uncertain
read or operation as proof that the old note is absent: recognized API errors
return the established user guidance, while unknown errors fail with the fixed
`append-operation-failed` code; neither path starts a fresh overwrite.

Frontmatter list parsing now mutates its fresh per-key array with `push` instead
of copying the complete prefix for every item. Ordering, duplicates, quoted
values, duplicate-key reset, LF/CRLF handling, raw frontmatter, and body bytes
remain unchanged; a 20,000-item regression covers the former quadratic shape.

The real Google account-avatar URL has been removed from the captured Gemini
fixture and replaced by an inert one-pixel data URL without changing extracted
conversation output. A fixture-wide architecture test rejects that account
avatar namespace while leaving legitimate generated-image CDN paths available.
The fixture guides now require account/profile identifiers to be synthetic.
Historical Git copies are not rewritten by this source fix and remain an
explicit repository-history limitation.

The Chrome Web Store draft now marks Authentication information `Yes`: the
user-supplied Obsidian key is locally stored and used only for authenticated
loopback requests, never synced, exported, or sent to a third party. CI keeps
its existing triggers, read-only token, Node 24, npm cache, and commands, but
pins checkout v7 and setup-node v7 to the exact full SHAs returned by their
official GitHub tag refs; checkout credential persistence is explicitly off.
The exact pinned action metadata also declares `node24`.

Focused verification passes 14 files / 498 tests. The complete suite passes
200 files / 6,651 tests. Independent review found one surviving unknown-body
error route into the old append fallback; the final fail-closed change and its
no-write regressions remove it, and the refreshed review is clean. Production
build transforms 253 modules; source/platform lint has zero errors and the same
three pre-existing advisory warnings; formatting and diff checks pass. Exact-head
CI, Code Review, and Security Review completed clean, and all five corresponding
Cloud records were then closed. The repository currently has zero open
`new`/`triaged`/`in_progress` Security Cloud findings. No live Obsidian body
interruption or Store dashboard submission was repeated; those remain explicit
runtime boundaries rather than inferred success.

## ChatGPT official-export importer core checkpoint

The first browser-independent official-export slice is implemented on
`codex/chatgpt-official-export-importer`. It streams a complete conversations
JSON array under fixed source/object/count/depth ceilings, selects exactly one
conversation by provider ID, and retains only that object's byte-exact owned
excerpt. Neighboring chats are parsed for source validity and duplicate IDs but
their bytes are cleared rather than retained. Titles, array position, and graph
shape are never selectors.

`liska-capture/1` now distinguishes existing HTTP artifacts from an honest
`official-export-slice` file source. Existing browser manifest serialization is
unchanged; official provenance retains only semantic file role, conversation
index, byte offset, and observed source length—never a local filename or path.
The selected excerpt hash is authoritative. This first slice does not claim a
portable whole-file digest or reconstructability after the parent export is
gone.

The official normalizer profile is fixed to `chatgpt-official/1` and can run
only with method `official-export`. Official nodes in the measured format omit
`children`, so canonical child links are derived from the authoritative
`parent` relation in parsed mapping order and disclosed through
`official-export-children-derived`. Mixed explicit/derived child shapes fail
closed. Asset descriptors are inventoried as metadata-only `not-attempted`
records; no binary directory or signed transport is inferred. A valid excerpt
whose graph cannot normalize returns the last verified conservative `raw-only`
bundle with graph/messages/branches marked `unknown`, never false canonical
success. Duplicate keys at any JSON object depth fail before `JSON.parse` can
discard the earlier value.

Synthetic focused coverage currently passes 8 files / 242 tests, including 86
selector cases. Two content-free local smokes streamed the 109,346,038-byte
official file end to end: a 1,051,058-byte excerpt produced 294 nodes / 293
messages / 42 assets, and a 2,322,195-byte branched excerpt produced 686 nodes,
two leaves, one branch point, and 22 assets. Both canonical archives validated;
no title, message, filename, or attachment value entered the logs or repository.

The complete suite passes 202 files / 6,750 tests. Production build transforms
256 modules; source/platform lint has zero errors and the same three
pre-existing advisory warnings; formatting and diff checks pass. Independent
review found two material loss paths—duplicate JSON keys discarded by
`JSON.parse`, and recovery rehashing that could lose an already verified
raw-only bundle. Nested key tracking and conservative-first manifest promotion
close both; the final review is clean.

Browser file-picker/orchestration, durable raw/manifest/canonical writes,
official export ZIP/binary association, parent-file hashing, and cross-format
comparison are not part of this core slice. ADR-037 records the exact boundary.

## Dots route-isolation checkpoint

Two trusted exports from `https://chatgpt.com/dots/home` confirmed a host-only
false positive. Each produced a separate 9,091-byte note labelled ChatGPT with
a timestamp-derived ID, ten visible DOM messages, and no raw, manifest,
canonical archive, or loss warning. After removing only generated IDs and
timestamps, the two note bodies were byte-identical. This is not Dots support.

The candidate introduces a narrow route guard: exact `chatgpt.com` paths
`/dots` and `/dots/*` are rejected by `ChatGPTExtractor.canExtract`, and
bootstrap now admits an extractor only when its own route-aware `canExtract`
passes. Dots therefore receives no ChatGPT current/branch controls and cannot
reach Base DOM fallback through `handleSync`. Ordinary `/c/{id}`,
`/g/{slug}/c/{id}`, non-Dots legacy DOM fallback, and all other providers keep
their existing admission behavior.

Focused route/extractor/bootstrap/UI/architecture coverage passes 8 files / 324
tests; the complete suite passes 203 files / 6,771 tests. Production build
transforms 257 modules; source/platform lint has zero errors and the same three
pre-existing advisory warnings. Independent review found two lifecycle races:
post-readiness injection after navigation and busy-state loss when controls were
recreated. Post-wait admission, eligibility-aware SPA teardown/restoration, and
an operation-level export lock close both; the refreshed review is clean. This
is only a misclassification guard: no Dots raw transport, branches,
memory/persona state, attachments, canonical adapter, or durable output is
claimed. History-only URL changes without a DOM mutation and live SPA behavior
remain explicit proof gaps; trusted sync still rechecks admission before output.

The next Dots transport-discovery pass remains stopped before code, but an
explicitly authorized selected-tab observation now grounds the route family.
One current Dots page used exact same-origin JSON GETs for
`/backend-api/tbo/by-thread/{thread}`, `/backend-api/tbo/{dot~user}`,
`/backend-api/tbo/{dot~user}/threads?include_hidden&limit`,
`/backend-api/messaging/rooms/{room}`, and
`/backend-api/messaging/rooms/{room}/messages?limit`. The same page separately
used a room `live` event stream plus aeon/voice routes; those realtime/write
surfaces are not conversation-history authority. All identifiers and query
values were redacted before retention.

The observation recorded only method, normalized path shape, query-key names,
status and response MIME. It read no header, cookie, storage value, request or
response body, and issued no direct API request or synthetic message. One
selected-tab reload reproduced the routes; Chrome did not make the already
received bodies available through the bounded CDP surface. A content-free scan
of existing official ChatGPT exports yielded no matching Dots/TBO/room
route-based evidence; whether those exports contain a usable Dots conversation
representation remains unverified.

This route grammar is sufficient to design a narrow user-initiated selected-tab
probe, not to implement a provider adapter. The next evidence gate is a
schema-only shape from one exact room-metadata GET and its same-room messages
GET, accepting exactly one room identity during a finite observation. The TBO
route bodies remain out of scope: their presence does not prove that they omit
memory, persona or account state. Only after the schema gate may one
conversation-scoped raw artifact be considered. No generic same-origin
observer, dynamic allowlist learning, direct request replay, realtime stream
capture, memory or persona collection is authorized.

Branch `codex/dots-schema-probe` implements that evidence gate as a diagnostic,
not an exporter. An exact popup-only action reloads one already-selected Dots
tab once. A separate MAIN-world document-start observer admits only page-owned
GETs for one room-metadata endpoint and its same-room `messages?limit` endpoint,
then retains only a fixed-vocabulary structural schema. Provider values,
unknown property names, IDs, URLs, hashes, timestamps and response bodies never
cross the evidence boundary; TBO, live, aeon and voice surfaces remain excluded.
Background revalidates the detached projection, top frame and exact document,
removes only its nonce marker, and writes one fixed local diagnostic JSON file.
No archive, Obsidian, Clipboard or settings sink is reachable from this action.

The production build now post-bundles the import-free observer into one
synchronous classic `dots-schema-document-start.js`. The built manifest keeps
ordinary ChatGPT first and Dots second inside one ordered MAIN document-start
entry; this avoids a live Comet compatibility failure where the second of two
otherwise identical entries was never parsed. The current Dots artifact is
22,517 bytes with SHA-256
`2712899de29de7caee8ac738654db62f129b51b2e5cc0bc1056f81df22a5167d`.
Focused route, observer, contract, popup, build and worker checks pass; the full
coverage suite passes 231 files / 7,849 tests with one existing skip. Production
build transforms 292 modules, lint has zero errors and the same three
pre-existing warnings, and statement coverage is 95.04% against the unchanged
95% floor. CI's layering rule also remains unchanged: the self-contained
`chrome.scripting` page-state reader lives in `lib`, so background no longer
imports the import-free MAIN observer from `content`. Independent review is
clean after fixing the async-loader gap, ordinary failure cleanup, a late
`tabs.update` marker race and same-document host fragment removal.

Live provider compatibility is still deliberately unclaimed. An installed
stable-page canary proved that the synchronous hook arms, returns the fixed
`target-not-observed` refusal, removes its nonce fragment and writes no file.
The host can also remove that fragment itself in the same document, so the hook
now accepts only the exact marked URL or its exact hashless base while background
still pins the document ID. A metadata-only refinement can distinguish an exact
room Fetch refused solely because `RequestInit` is present without reading any
init field. Its live classification remains pending: later attempts were
invalidated by the Dots page itself failing during reload.

One later trusted popup canary ran once on a stable eligible Dots tab and
returned exactly `Dots schema probe did not complete (timed-out).` The nonce
fragment was absent afterward, and no diagnostic download appeared in browser
or filesystem checks. The operation was not retried. That code can originate
either from the MAIN observer's hard deadline or the background observation
deadline; the popup does not distinguish them. Hook arming, endpoint admission
and Fetch-init versus URL-object versus XHR therefore remain unproven for this
run. No route or transport admission was widened, and this result alone does
not justify another run or a Fetch/XHR adjustment. Once the real raw contract
is grounded, the schema control should move out of the ordinary product surface
or be removed.

Branch `codex/dots-timeout-origin` closes only that diagnostic ambiguity. The
unchanged MAIN hard timer now emits fixed `observer-timed-out`; exhaustion of
the background polling deadline emits fixed `background-timed-out`. Generic
`timed-out` remains an accepted legacy response for mixed-version cleanup but
is not emitted by current code. No request, route, timer, retry, captured value,
projection field, permission, download or durable sink changed. Focused
observer/background/contract coverage passes 3 files / 203 tests, TypeScript
passes, and the five unrelated Claude auto-scroll cases that timed out only in
the resource-heavy full run passed together in isolation. No installed Dots
canary has been run from this candidate; live provider compatibility and raw
adapter authority remain unclaimed. `ITH-008` preserves the longer evidence
gate and revisit conditions.

The intended archive behavior after this evidence gate is not a permanently
redacted export. For the current workflow, one Dot to one long-lived room is the
working identity hypothesis: create one complete local raw/manifest/canonical
and Markdown snapshot, then append only provider-ID-backed tail messages after
reverifying the same Dot/room identity and exact historical prefix. Raw,
manifest and canonical captures remain append-only snapshots. Room changes,
history edits/reordering, incomplete pagination or any non-prefix result must
fork a new snapshot with an explicit diagnostic rather than overwrite or merge
silently.

## ChatGPT cross-format reconciliation core checkpoint

Branch `codex/chatgpt-cross-format-reconciliation` adds a browser-independent,
compare-only contract for one `chatgpt-web/1` canonical snapshot and one
`chatgpt-official/1` snapshot of the same exact provider conversation. The
fixed result schema is `liska-chatgpt-comparison/1`; semantic projections are
domain-separated under `chatgpt-canonical-semantic/1`.

The comparator detaches both inputs before its first hash await and rejects
accessors, symbols, cycles, sparse arrays, non-plain/non-JSON values, unsafe hash
results, and mutation of the owned hash bytes. Container width is checked before
child descriptors are read; descriptors are then consumed lazily. Combined
non-raiseable ceilings cover JSON values/depth/string units, nodes, blocks,
assets, diagnostics, difference rows, digest work, and final report bytes.
Failures—including caller Proxy traps—expose only a fixed error code.

The report keeps exact left/right capture scope and exact canonical IDs, then
compares conversation fields, node topology, message ownership and typed blocks,
asset metadata/content/acquisition claims, leaf ancestor chains, and bounded
diagnostic code/severity counts. It does not copy titles, message text,
filenames, paths, diagnostic text, source references, or provider extensions;
it does not merge, fuzzy-match, deduplicate, or infer asset absence. Parent-
derived and sibling/root order remain explicitly informational.

A private content-free local smoke compared two already-existing raw-derived
canonical snapshots of the same conversation. The web side had 494 nodes, 493
messages, and 42 assets; the official side had 294 nodes, 293 messages, and 42
assets. The report found 128 semantically equal common nodes, 200 web-only nodes,
166 common-node conflicts, 200 web-only messages, 293 common-message conflicts,
and all 42 exact asset IDs equal with no asset conflict. No official-only node,
message, or asset ID was present. The report was 402,000 UTF-8 bytes and logged
no private payload text or local path.

This proves a real cross-format retention difference while separately preserving
asset agreement. It does not prove the cause of the 200 omitted official nodes,
external binary availability, or completeness of either capture. ADR-038 records
the contract and the next delivery boundary.

Focused verification passes 5 files / 110 tests, including the new reconciler
plus official importer, canonical core, and branch semantics. The complete local
suite passes 204 files / 6,809 tests; TypeScript plus the production build pass
with 260 transformed modules. ESLint has zero errors and the unchanged three
baseline warnings, while platform lint, Prettier, and `git diff --check` pass.

## ChatGPT reconciliation local-delivery checkpoint

Branch `codex/chatgpt-reconciliation-delivery` turns the merged official import
and compare-only core into an explicit local File workflow. The popup opens a
dedicated extension page rather than trying to keep a long 109 MiB stream alive
inside the transient settings popup. The page accepts one existing web canonical
JSON and one uncompressed official conversations JSON; neither source is
modified, uploaded, discovered automatically, or matched by title/filename.

The delivery core copies and caps web bytes before decode, rejects BOM, invalid
UTF-8, malformed JSON, duplicate decoded keys, excessive depth/value work, and
any archive except exactly one `chatgpt-web/1` ChatGPT input. Its exact provider
conversation ID is the only official selector. Official bytes stream in bounded
chunks through the complete-array importer. Normalized output contains exact
official raw, official manifest, official canonical, a content-free comparison
envelope, and a root `liska-chatgpt-reconciliation-bundle/1` manifest. Raw-only
normalization failure preserves exact raw+manifest+root manifest and makes no
comparison claim.

The selected web file is bound by exact original byte length/SHA-256. The root
manifest excludes itself; its exact byte hash is the opaque bundle ID, while the
conversation path key is a hash of the provider ID. Fixed artifact paths, per-
artifact and aggregate hard ceilings, sequential sanitized hashes, and owned
bytes preserve deterministic append-only evidence without importing source
filenames, local paths, titles, message text, source references, extensions, or
diagnostic prose into metadata.

One deterministic ZIP32 STORE archive carries the ordered artifacts with CRC-32,
UTF-8 names, fixed timestamps, and bounded output. One content-addressed Save As
download distinguishes confirmed, interrupted, start-failed, and unconfirmed
states; uncertain dispatch is never retried automatically and retains its Blob
lease for bounded late-terminal cleanup. Cancellation stops local stream work
before output. The UI explicitly explains that the user must choose a source
folder in Save As because read-only file selection grants no write authority.

Independent review reproduced two P2s: collect-all canonical validation could
amplify a compact malformed graph into millions of issues before refusal, and a
completion first observed by timeout reconciliation could race into a false
`unknown`. Exact input cardinality plus node/block/asset/diagnostic ceilings now
run before a one-issue bounded validator, and timeout reconciliation awaits the
already-observed terminal item. Focused reproducers and the bounded independent
recheck are clean with no remaining material finding.

A content-free real core smoke streamed the existing 109,346,038-byte official
export against the existing 4,401,278-byte web canonical file. It completed as
normalized in about three seconds, producing five artifacts totaling 2,516,091
bytes, a 402,891-byte comparison envelope, and a 2,516,775-byte ZIP with the root
manifest last. Only content-free counts/sizes were logged and no filesystem
output was created; exact private raw/canonical data remained inside the
in-memory bundle. Local browser rendering confirms the desktop page and popup
entry are readable. The exact 36-file candidate was copied byte-for-byte into the
established Comet unpacked-extension directory after preserving its previous
29-file tree at `CodexTools/liska-rollbacks/reconciliation-delivery-prelive-
20261025-041110-0336d76`; eleven stale hashed assets were removed from the live
tree and remain recoverable there. Comet confirmed extension reload and opened
the candidate reconciliation page. Product policy reserves local extension-page
file selection and Save As for the user, so that final write remains the live
gate rather than an automated claim.

The focused importer/comparator/delivery/UI set passes 8 files / 232 tests.
The memory-bounded complete suite passes 208 files / 6,861 tests; TypeScript and
the production build pass with 269 transformed modules. Source/platform lint has
zero errors and the same three baseline warnings; Prettier and diff checks pass,
and the production dependency audit reports zero vulnerabilities. Independent
review and its bounded recheck are clean. The user-owned installed-extension
file-selection/Save As completion remains before the live gate can be closed.

## ChatGPT reconciliation Obsidian candidate checkpoint

Stacked branch `codex/chatgpt-reconciliation-obsidian` adds a separate explicit
Obsidian destination to the reconciliation page without changing the reviewed
File ZIP route. It is off by default and does not contact Obsidian merely because
files were selected. Preparation remains page-local; artifact bytes never cross
runtime messaging or extension storage.

The writer reads strict local-only settings once, validates exact loopback host
`127.0.0.1`, pins one operation date/folder and fresh attempt ID, detaches and
re-hashes the complete normalized/raw-only delivery before its first network
write, and routes only fixed artifacts under
`_liska-reconciliation/{conversationKey}/{bundleId}/{attemptId}/`. No title,
source filename/path, provider ID,
vault folder, loopback URL, API key, or exception prose enters receipts.

An authenticated bounded root capability read must identify Obsidian Local REST
API with a stable numeric self version at least 5.5.0. This is the first version
whose official contract makes `If-None-Match: *` atomic create-only and returns
412 without writing. Every target is first checked with a redirect-refusing
zero-body existence read; each exact-byte conditional PUT is followed by bounded
binary readback and length/SHA-256 verification. Artifacts remain sequential and
the unchanged root manifest is last. Collision, timeout, response loss,
readback mismatch or cancellation stops successors, performs no retry/delete,
and reports partial/unknown state honestly.

The installed unauthenticated root reports service `Obsidian Local REST API`,
self `5.1.0`, and Obsidian `1.14.4`. The candidate therefore refuses this live
installation before artifact-path access; no vault write was attempted. Official
5.5.0 release documentation confirms conditional create-only semantics. A user
plugin update and bounded positive/collision canaries remain required before
this destination can be called live-verified.

The writer/API/delivery set passes 3 files / 160 tests, while the integrated
writer/page/API set passes 5 files / 178 tests. The memory-bounded complete suite
passes 209 files / 6,931 tests; TypeScript and the production build pass with 270
transformed modules. Source/platform lint has zero errors and the same three
baseline warnings; Prettier, diff checks and the production dependency audit are
clean. Independent review found no material issue. Positive 5.5+ normalized,
collision, cancellation and page-lifetime canaries remain before a stacked PR.

After PR 51 merged, this branch integrated the reviewed File slice plus current
`main`. Conflict resolution retained ADR-040 and every later checkpoint, while
the combined popup/build keeps both Archive Tools pages private and independent.
The current-main Obsidian/reconciliation/API/snapshot targeted matrix passes 13
files / 330 tests; the complete suite passes 220 files / 7,230 tests with two
workers. TypeScript/build pass with 287 transformed modules; source/platform
lint has zero errors and the same three warnings; formatting/diff and the built
snapshot-page closure guard pass. A fresh 5.5+ capability check and the
positive/collision/cancellation/page-lifetime live canaries remain before merge.

The branch was later merged with current `main` after the final reading-
Markdown, provider-compatibility and snapshot-analysis core/page slices landed.
The combined popup keeps both Archive Tools entries, Vite emits both private
reconciliation and snapshot-analysis pages, and the snapshot analyzer remains
outside provider web-accessible resources. The integrated targeted matrix
passes 16 files / 367 tests; the complete suite passes 219 files / 7,160 tests
with two workers. A fresh exact-head TypeScript/build pass transforms 287 modules; source/
platform lint has zero errors and the same three warnings, formatting/diff and
the built snapshot-page closure guard pass.

The fresh production candidate was then installed with a recoverable 36-file
rollback and verified byte-for-byte across all 40 current files. One user-owned
run saved a 2,516,895-byte normalized reconciliation ZIP from the existing
4,401,278-byte web canonical plus 109,346,038-byte official source. Independent
verification passed signature/central directory, CRC, five ordered STORE
entries, fixed timestamps, root-last ordering, root-hash filename binding and
every artifact length/SHA. The 1,051,058-byte official excerpt exactly matched
its declared source slice; manifest, canonical and comparison identities
reconciled; the 402,939-byte content-free comparison copied no tested complete
title/message payload strings and the ZIP retained no neighboring conversation
entry. The File delivery live gate is closed; merge and stacked PR rebases are
next.

The final current-head Code Review also found a terminal-ordering P2 in the
Save As observer: a `complete` event racing an older timeout search could wait
on a second filename lookup while the stale `in_progress` result settled the
caller as `unknown`. Event completion now becomes terminal synchronously with a
nullable filename; search completion still retains the observed name. The
strengthened regression holds all unexpected later searches pending, fails on
the old code as `unknown`, and passes on the fix with exactly two searches and
one cleanup. Independent bounded recheck found no remaining material issue.

After Local REST API was updated, both public and authenticated loopback root
reads identified service `Obsidian Local REST API`, self `5.5.2`, and Obsidian
`1.14.4`; the authenticated response was admitted without reading a vault path.
An exact-head local production-core canary then prepared the same measured web/
official pair and wrote one normalized five-artifact snapshot through the real
API. The directory contained exactly 2,516,236 bytes: official excerpt,
official manifest, official canonical, content-free comparison, then the
2,023-byte root manifest. Independent filesystem verification matched every
descriptor length/SHA-256, the exact source-file byte slice, canonical and
comparison schemas, root hash/bundle ID `370691c6...3015`, and a strictly later
root timestamp.

The same live target then exercised the atomic race boundary: preflight was
deliberately held at absent while the first create-only PUT targeted the
existing artifact. Local REST API returned 412, Liska reported fixed code
`collision`, performed no readback or successor write, and the original bytes
remained hash-identical. A separate cancellation immediately after authenticated
server admission stopped before the first artifact-path request and created no
attempt directory. The writer/API positive, exact-readback, root-last, 412 and
cancellation gates are therefore live-verified. The installed exact build and
its reconciliation page were reloaded in Comet, but browser control cannot
acquire `chrome-extension://`; this run does not claim a repeated native file-
picker/result-rendering or mid-request page-unload canary. Those page bindings
remain covered by the integrated offline suite rather than hidden as live
evidence.

## Final reading-Markdown persistence seam checkpoint

Branch `codex/persistence-seam-evidence` converts the upstream 2.14.15 DES-019
audit into local evidence and a narrow adaptation. On unchanged current main, a
synthetic matrix produced 11 failures from 18 cases: an existing open
`<script>`, `<pre>`, HTML comment, or Markdown fence could activate or swallow a
separately safe append tail, while Deep Research retained a remote Markdown
image and private body/References links after its separate converter path.
Closed contexts, forged-marker reservation, parser failure, and literal HTML
controls stayed safe.

The complete Deep Research body now enters the existing structural
active-Markdown policy after References are appended. Public citations remain
active; private destinations and automatic remote images become literal; only
captured-image-backed `g2o-image://` placeholders retain authority. The final
body hash follows that transformation, and source conversation objects remain
unchanged.

Append now transforms only the extracted new tail. A separate refusal-only
mdast gate parses the exact LF-normalized joined body before any PUT, validates
the new tail's exact composer-owned marker positions, and rejects HTML/code
contexts or effective CommonMark references that cross the seam. The old body
is never sanitized. Failure returns one fixed value-free code, performs no note
or binary write, and cannot fall through to a fresh overwrite. The existing
LF/CRLF/lone-CR restoration contract remains last. Trusted and empty legacy
zero-message notes append their first message with exactly one format marker.

The gate bounds parser input at the existing 32 MiB content ceiling and tree
work at 200,000 scheduled nodes. That is not a new durable-file-size promise;
the initial parser allocation, Obsidian-specific footnote/plugin semantics, and
network failure after binary image writes remain explicit limits. Raw,
manifest, canonical, canonical-derived HTML, reconciliation, staged transport,
and archive receipts are unchanged. ADR-042 records the boundary.

Focused verification passes 9 files / 606 tests. The complete local suite
passes 206 files / 6,920 tests with two workers. TypeScript and the production
build pass with 261 transformed modules; source/platform lint has zero errors
and the unchanged three advisory warnings; repository formatting and diff
checks pass. Independent review found one low-reachability zero-count
compatibility regression; it is fixed, covered in trusted/legacy forms, and the
bounded recheck is clean. Actual Obsidian rendering was not repeated.

## Upstream provider compatibility checkpoint

Branch `codex/upstream-provider-small-fixes` applies two narrow behavior ports
from the retained upstream audit without importing divergent extractor modules.
Gemini now prefers its bounded generated conversation name from
`document.title` and retains the first-query/default fallback for empty or
product-only titles. NotebookLM drops the obsolete
`.xap-inline-dialog.citation-marker` selector; the current numbered
`button.citation-marker` shape, including `chat-bidi-enabled`, remains covered
and the `mat-icon` more-citations button stays excluded.

No route, conversation identity, permission, setting, destination, append,
raw/canonical archive, or citation-provenance contract changed. The complete
suite passes 206 files / 6,927 tests; the focused Gemini/NotebookLM/readiness
set passes 3 files / 157 tests. A current authenticated provider page was not
repeated, so live title and selector compatibility remain explicit rollout
gates rather than inferred success.

## Snapshot analysis-only core checkpoint

Branch `codex/snapshot-dedup-analysis` implements the first explicit snapshot
deduplication slice without granting any mutation authority. Callers supply two
to sixteen exact byte inventories; the core synchronously detaches accepted
views, strictly parses bounded JSON with duplicate-key rejection, recomputes
every file hash/length, verifies current-writer ChatGPT web raw/manifest/fetched
assets, replays canonical normalization, and emits a deterministic ordinal-only
plan. There is no filesystem discovery, browser/UI route, delete, move,
quarantine, rewrite, or safe-to-delete result.

Every candidate relation carries `preserveBoth: true`. Exact complete inventory
bytes can be `byte-identical`; equal raw with differing evidence remains
`same-raw-different-evidence`; equal versioned canonical projections with
different raw are advisory `semantic-candidate`; partial or unsupported exact
matches remain `unverifiable`. Raw-only, partial, opaque/presentation-bearing,
unsupported-version, integrity-failed, first/latest/tied chronology and graph-
change snapshots receive explicit preservation reasons. Graph transitions are
set-based inside timestamp ties and bridge raw-only/unverifiable gaps, including
A→B→A reversions.

Independent review found three material boundaries. The public inventory digest
initially committed private/title-derived slot names; it now hashes only a
sorted multiset of byte lengths and content digests while exact path equality
stays internal. Tied graph changes initially depended on selection order, and
raw-only snapshots could hide a later verified transition; timestamp graph sets
and adjacent nonempty observations close both. Replay output now receives the
same canonical ceilings before certification. The bounded final recheck is
clean.

Focused verification passes 7 files / 214 tests. The complete local suite
passes 209 files / 7,028 tests with two workers. TypeScript and the production
build pass with 268 transformed modules; source/platform lint has zero errors
and the unchanged three advisory warnings; repository formatting and diff
checks pass. Coverage before the final four regressions was 95.01% statements,
92.21% branches, 100% functions and 97.34% lines for the new core. ADR-043
records the current-writer-only, selected-inputs-only and trusted-hash limits.

## Snapshot analysis local-page checkpoint

Branch `codex/snapshot-analysis-ui` exposes the preserve-only core through a
dedicated extension page rather than the transient settings popup. The user
adds two to sixteen snapshot folders separately; each trusted selection is
copied immediately, one common top-level folder segment is validated then
discarded, nested slots and opaque extras remain intact, and the complete
operation is preflighted before sequential reads. The page displays only
ordinals, counts, measured bytes, fixed evidence labels/codes and content
commitments. No folder/file name, source text, native exception, setting,
credential, storage value or runtime message crosses the page boundary.

Analysis/cancellation uses an operation epoch and AbortSignal. New accepted
selections, removals and reset invalidate stale results; opening then cancelling
the picker or submitting a rejected folder preserves the existing report and
unknown-download observer. Web Crypto yields between hashes, while copy warns
that active digest and synchronous parser work cannot stop instantly. Exact
encoded plan bytes can be saved only by a trusted click. The page distinguishes
confirmed exact-ID terminal completion, failure and unknown; unknown disables
redispatch until a deliberate new analysis/reset, and stale callbacks consume
`runtime.lastError` without exposing its message.

The page imports no background/content/offscreen/storage/network or filesystem-
mutation layer. A static popup link opens it independently of settings reads.
The production build keeps the page/analyzer/controller chunk private; one
shared WAR chunk contains only the pure ChatGPT normalizer/validators used by
both replay and content extraction. Removing the otherwise unused snapshots
re-export from the broad archive barrel made this closure explicit without
manual chunk duplication or manifest/permission changes.

Focused verification passes 9 files / 91 tests; the complete suite passes 215
files / 7,107 tests with two workers. TypeScript and the production build pass
with 277 transformed modules; source/platform lint has zero errors and the same
three warnings; formatting, diff and the actual built-page closure guard pass.
Independent review found two lifecycle P2s—picker-open/invalid selection erased
valid state, and stale Save As callbacks could leave `runtime.lastError`
unconsumed—plus effective-language accessibility drift. All are fixed and the
fresh built artifact recheck is clean.

An isolated synthetic Chrome render reached ready state at 1280 px and 390 px
with no page errors, external requests, horizontal overflow or canary-name
display. This is layout evidence only. Installed extension folder selection,
native Save As/Downloads behavior, browser portability and near-limit
responsiveness were not exercised and remain explicit live gates.

## ChatGPT official-export multi-shard candidate checkpoint

Stacked branch `codex/chatgpt-official-shards` removes the requirement to guess
which physical conversation array contains the exact web-canonical conversation
ID. Legacy `conversations.json` stays unchanged; the page can now accept one or
more exact `conversations-NNN.json` files, snapshots the complete FileList,
rejects mixed/duplicate/extra names before reading bytes, and sorts numeric shard
indices independently of picker order. Only fixed numeric shard provenance is
serialized; source filenames and local paths remain transient.

Core scanning is sequential and bounded across the complete selected set. All
shards share one 2 GiB observed-byte ceiling, one 100,000-record ceiling, one ID
ledger and an explicit 1,000-source cap. Current-object size/depth limits remain
unchanged. A target match never short-circuits later UTF-8/JSON/neighbor/trailing
validation; duplicate target or unrelated IDs across shards fail, and retained
selected bytes are erased on any late failure. Import, normalization and bundle
construction run once only after every shard succeeds.

Conversation index, JSON pointer, byte offsets and source length remain local to
the selected shard; optional numeric `shardIndex` propagates through exact raw
source, canonical `openai.officialExport` and delivery receipt, while the legacy
single-file serialization omits it. Three measured manifest-v1 exports all
declare logical `conversations.json` as six shards `000…005`.

The live August set contains 561 array records across six files totaling
477,261,486 bytes (largest 133,894,326). Initial strict validation exposed four
literal empty objects in shard 004 and no other identity-free record. Exact `{}`
is now treated as provider padding: it consumes the aggregate record budget,
increments `ignoredEmptyRecordCount`, and produces explicit manifest/provenance
evidence. Any nonempty object without a valid ID/mapping still fails closed.

The final content-free six-shard smoke completed normalized in about 11.7 seconds,
selected shard 0, disclosed four ignored empty records, and produced five
artifacts totaling 2,516,426 bytes with a 402,944-byte comparison envelope. No
conversation value/provider ID was printed and no filesystem output was written.

Focused selector/importer/capture/normalizer/delivery/UI verification passes 6
files / 227 tests; the memory-bounded complete suite passes 209 files / 6,953
tests. TypeScript and the production build pass with 270 transformed modules;
source/platform lint has zero errors and the same three baseline warnings;
Prettier, diff checks and the production dependency audit are clean. Independent
review is clean after hostile metadata/Proxy hardening. Installed shuffled-
FileList/cancellation/ZIP canaries remain before a stacked PR can merge.

After the Obsidian reconciliation slice merged, the one shard commit was
replayed onto current `main`. Conflict resolution retained every later status,
ADR and exact 5.5.2 live receipt, added ADR-041 in chronological order, and did
not touch the current terminal-download fix, either private Vite entry or the
extension manifest. The integrated importer/reconciliation/normalizer/snapshot
matrix passes 18 files / 464 tests; the complete suite passes 220 files / 7,252
tests with two workers. TypeScript and the production package build pass with
287 transformed modules. Source/platform lint has zero errors and the same three
warnings; formatting, diff, built snapshot-page closure and the production
dependency audit pass with zero vulnerabilities. Installed multi-file canaries
remain the next evidence gate.

The exact rebased production build was then installed with a recoverable
40-file rollback. A direct production-core canary accepted all six real shards
in shuffled descriptor order, consumed all 477,261,486 bytes numerically, kept
the target in shard 0, disclosed four empty records, and produced five artifacts
totaling 2,516,416 bytes plus a deterministic 2,517,100-byte ZIP. The same bytes
passed the current Obsidian writer/readback. A later-shard cancellation reached
shard 4 and performed zero hash/output work; an omitted-target set consumed all
367,915,448 remaining bytes before fixed refusal.

After extension reload, one real installed-page run showed six selected files
and verified the Obsidian-only destination. It produced one new immutable
five-artifact attempt totaling 2,516,521 bytes with bundle ID
`2d79b83d...f0a1c`. Independent filesystem verification matched every
descriptor length/SHA-256, the exact selected shard-0 source slice,
`shardIndex: 0`, four ignored empty records, all three expected schemas, the
root hash/bundle ID and root-last timestamp. The page reported all selected
destinations verified. Native screenshot capture remained unavailable, but the
accessibility tree exposed the exact six-file selection and final status.
Installed native negative-input acceptance now closes two bounded UI paths.
Selecting synthetic `conversations-000.json` together with an invalid
`export_manifest.json` produced the exact fixed failure status, kept the result
panel hidden, restored every control and made zero Local REST requests. The
synthetic source hashes, lengths and modification times remained unchanged, and
no new reconciliation ZIP or partial appeared in either Downloads root.

The first uninstrumented 512 MiB cancellation attempt lost the timing race:
Save As opened before the click, the File dialog was cancelled, and an already
completed synthetic Obsidian snapshot remained append-only. It is therefore not
accepted as cancellation evidence. A clean fresh-page repeat used only a
transient page-local hold around the selected later shard's pending file read.
The actual native Cancel click reported `isTrusted: true`, released that hold
after the click, and ended with the exact warning `Reconciliation cancelled. No
output was dispatched.` The result stayed hidden, controls were restored, and
File remained selected while Obsidian was disabled. Both baseline and terminal
Local REST resource counts were zero. Source hashes, lengths and creation-time
modification stamps remained unchanged; no File ZIP or Obsidian output was
dispatched. Reloading the page removed the transient hold.

This closes trusted native Cancel against an instrumented read boundary and the
invalid-extra-file refusal. Arbitrary uninstrumented timing and actual page
unload remain explicitly unclaimed.

## ChatGPT current-runtime diagnostic checkpoint

Branch `codex/chatgpt-current-runtime-drift` begins a diagnostic-only repair of
the current ChatGPT drift without widening capture authority. A-strict replay
previously reduced every unclaimed request-family mismatch to
`target-not-observed`. The candidate adds one fixed terminal code,
`target-not-observed-singular-path-seen`, after the existing deadline only when
the observer saw an input naming the exact current singular pathname and never
claimed an eligible plural source.

The new observation is one closure-private boolean. It reads no query contents,
headers, body, response, identifier, exception or request record; primitive
strings and the captured native Request URL getter are the only input forms.
It never claims, clones, terminates early, dispatches, retries or changes the
original page fetch. Dispatch/claimed timeout precedence, exact plural query
grammar, temporary-tab readiness, ordinary capture, probe/resolver routes and
all timers remain unchanged. Generic unrelated inputs still end as
`target-not-observed`.

Focused document-start/background/contract/plain-header/request verification
passes 5 files / 828 tests. TypeScript, targeted source lint, formatting and
diff checks pass. The regressions cover deadline-only publication, repeated
singular inputs, native Request and primitive-string privacy, singular followed
by eligible plural success and every timeout phase, unrelated/coercible/poisoned
inputs, exact result shapes and serialized-reader propagation.

A separate bounded live DOM inspection on one user-approved historical ChatGPT
conversation returned only aggregate shapes. It found five current
`div[data-turn-key]` roots; every root had exactly one user bubble, one assistant
role marker and one assistant Markdown block. The exact timeline scroller was
present under `main`, used ordinary `column` flow, had vertical range and held
all five roots. No text, attribute value, identifier, link, title, HTML, network,
storage or application global was read or retained. The earlier zero-turn DOM
symptom was not reproduced, so this candidate does not change selectors. An
installed exact-build A-strict run remains the next evidence gate; the new code
can narrow one no-claim case but cannot itself prove today's request family.

The first exact-build A-strict canary loaded the fresh content script and entered
`Syncing…`, but remained pending for more than five minutes. Replay's background
deadline is 190 seconds; after it had elapsed there was no open marker tab, Save
As dialog, G2O warning/error, Download capture, Markdown file, Obsidian capture,
or terminal UI status. Closing only the agent-created canary tab produced no
output delta. This is evidence of an unbounded outer runtime-message wait, not a
provider payload/image timeout or permission to retry capture.

The follow-up candidate wraps only the content-side replay message in a
205-second envelope, leaving 10 seconds beyond the background maximum. It
clears its timer on early resolve/reject, observes both late outcomes so neither
can become unhandled, and never retries, cancels the background request, writes,
or exposes private runtime diagnostics. A private WeakSet distinguishes only the
self-created timeout and maps it to fixed detail
`opaque-replay-runtime-message-timeout`; ordinary rejection retains
`opaque-replay-runtime-message-failed`. Focused bridge verification passes 19/
19 tests, including both capture paths, exact deadline, early cleanup, spoofed
timeout-shaped errors, and late resolve/reject. TypeScript, targeted lint,
formatting and diff checks pass. One installed rerun remains required.

That rerun exposed a more fundamental precondition failure before the new
content-side deadline could be exercised: Comet reported service-worker
registration status 15 with `document is not defined`. The emitted worker
closure had selected the browser conditional export of
`decode-named-character-reference`, whose module initializer eagerly calls
`document.createElement`. The candidate now aliases only that exact package to
its installed DOM-free table decoder; global Vite export conditions and all
capture routes remain unchanged.

A new post-build AST guard starts from the emitted manifest worker, traverses
its complete local static/re-export/literal-dynamic-import closure, fails closed
on missing, escaping, external or uninspectable dependencies, and rejects the
demonstrated eager DOM initializer while allowing deferred page-injection
callbacks. The old closure is rejected as `eager-dom-create-element`; the new
closure passes with 9 files / 297,795 bytes. Decoder parity covers all 2,125
installed entities plus invalid, prefix, case and multicodepoint cases. The
focused guard suite passes 30/30 tests and the complete suite passes 221 files /
7,321 tests. TypeScript and the guarded production build pass with 288
transformed modules; source/platform lint has zero errors and the same three
baseline warnings; formatting and diff checks pass. Independent review and
deterministic closure verification are clean.

The exact 40-file build was then installed byte-for-byte with a recoverable
rollback. Reloading only Liska made the worker registration link active, and a
fresh foreground historical-chat canary left `export in progress` in about 30
seconds instead of hanging. It produced a `structured-api`, complete graph /
messages / branches capture in both File and Obsidian: the two 27,573-byte
Markdown files are SHA-256 identical and name the same capture ID and manifest
hash. The immutable Obsidian archive contains the same-origin raw response,
manifest, canonical JSON, two fetched JPEGs and two fetched PNGs. Every fetched
raw/asset descriptor reconciles exactly by relative path, byte length and
SHA-256; two further asset references remain honestly `not-attempted`, so asset
completeness stays partial rather than being overstated. This closes worker
registration, runtime-message settlement and the foreground replay live gate.

## Snapshot analysis installed acceptance checkpoint

Branch `codex/snapshot-analysis-live-acceptance` starts from merged main without
a production-code delta. Current source inspection confirms that all-branches
HTML bootstrap/delivery is already implemented and live-verified; the roadmap
was stale rather than the feature incomplete. The exact next slice is therefore
the existing private snapshot-analysis page's installed acceptance, not another
HTML implementation.

Two immutable same-conversation candidates are prepared for that gate. Each
folder contains 7 files totaling 3,336,176 bytes and reports complete graph,
messages and branches with partial asset completeness. Their four fetched image
files are content-identical; raw response, manifest and canonical bytes differ,
so the pair exercises real snapshot comparison rather than duplicate folder
selection. No archive is modified.

The same two explicit folders have now passed the production analysis core as
an independent UI oracle. Both ordinals verify at 7 files / 3,336,176 bytes;
their inventory SHA-256 values are distinct. The 1,022-byte encoded
`liska-snapshot-analysis/1` report has SHA-256
`1dac3ca02d3e099a2e10dd167139be5cac9ac110dadf0942ff4082dc6f709dce`,
sets `analysisOnly: true` and `mutationAuthorized: false`, and emits no sparse
relation. It preserves ordinal 0 as first-observed and ordinal 1 as
latest-observed; both additionally retain unique-evidence, partial-capture and
external-references-unassessed reasons. The temporary local harness was removed;
only the content-free expected report remains under the task-specific
`CodexTools/cua/snapshot-analysis-live` evidence directory for exact comparison
with the later Save As bytes.

After the Windows 11 upgrade, native Computer Use opened the Liska popup and
private analysis page without a fallback, selected both exact folders through
the system directory picker and completed the installed analysis. The UI
reported verified byte consistency for both ordinals, no candidate relation and
the preserve-only result `Keep every snapshot`; source files were unchanged.

Save As initially reached the page's deliberate `unknown` state, so no retry
was made. The browser later published exact completion. Downloads contained
exactly one new `liska-snapshot-analysis.json`: 1,022 bytes with SHA-256
`1dac3ca02d3e099a2e10dd167139be5cac9ac110dadf0942ff4082dc6f709dce`,
byte-identical to the independent oracle. Schema, fixed booleans, both inventory
digests, preserve reasons and zero relations all match. Opening a third folder
picker and cancelling it preserved both selections and the rendered report.
This closes the installed Comet picker/analyze/Save As/late-terminal/cancel
gate. Other-browser portability and responsiveness near hard limits remain
separate evidence gates; no cleanup authority was added.

## Snapshot analysis near-limit acceptance checkpoint

Branch `codex/snapshot-analysis-near-limit` starts from merged main `ced61dc`
without a production-code delta. A deterministic local fixture contains sixteen
separately selected synthetic raw-only snapshot folders, 36 files and exactly
267,386,880 selected bytes (255 MiB). Three opaque pads are exactly 64 MiB and a
fourth is 66,042,992 bytes; every file stays within the unchanged 64 MiB limit.
The metadata-only inventory SHA-256 is
`8beba3889132f8fe8e50d2a0b6e4214d042dfefb42aecf10916eef433df31b48`.

The installed Comet picker accepted all sixteen folders in order. Its cards
matched every expected file count and byte total, disabled Add at the limit and
enabled Analyze. One uninstrumented Analyze showed the first completed file
within the initial roughly 245 ms refresh and reached the exact terminal status
`Analysis complete. No source files were changed.` by the next captured state
20.1 seconds after the click. It rendered all sixteen ordinal cards, each
honestly `Unverifiable` for this raw-only/opaque workload. Save was never
invoked.

A separate delayed Cancel attempt arrived after completion and is retained as
non-evidence. The accepted uninstrumented run was still in `Checking bytes,
provenance, and canonical replay…` when an actual native accessibility click was
accepted by the trusted-only Cancel handler. The refreshed page showed
`Analysis cancelled. No report was saved.` within 284 ms. After another 38.8
seconds the same cancelled status remained, the report was absent, Save stayed
disabled, Analyze was reenabled and Cancel was disabled; no stale completion
rendered.

Independent post-run verification found zero SHA-256 or byte-length mismatches
across all 36 selected files, no unexpected file and no source timestamp change
at inventory precision. No new snapshot-analysis JSON or partial appeared in
either top-level Downloads directory. The focused snapshot-analysis matrix
passes 8 files / 177 tests. This closes installed Comet responsiveness and
native Cancel for a near-aggregate-limit read/copy/hash workload. Parser-heavy
near-limit replay and supported-browser portability remain separate gates; no
limit or mutation authority changed.

## Snapshot analysis Chrome portability checkpoint

Branch `codex/snapshot-analysis-chrome-portability` starts from merged main
`f0df962` without a production-code delta. A user-operated ordinary Google
Chrome session opened the installed private `Compare local snapshots` page and
selected synthetic `snapshot-04` and `snapshot-05`. Both cards reported exactly
2 files / 1,081 bytes, and Analyze reached the exact terminal status `Analysis
complete. No source files were changed.`

The rendered report contained two ordinal-only `Unverifiable` cards with fixed
`writer-encoding-invalid`, unique-evidence, integrity-not-verified and external-
links-unassessed reasons. It reported no comparable candidate relationship and
the preserve-only conclusion `Keep every snapshot`. Save was not invoked.

Independent post-run verification matched all four selected file lengths,
SHA-256 values and timestamps at inventory precision, with no missing or
unexpected file. The shared fixture inventory still hashes to
`8beba3889132f8fe8e50d2a0b6e4214d042dfefb42aecf10916eef433df31b48`.
Neither checked top-level Downloads root contains a newer snapshot-analysis
report or partial; the only report predates this fixture. This closes the
private analysis page's installed portability gate in ordinary Google Chrome.
It does not generalize to other browser families or unrelated provider content-
script injection, and it adds no output or mutation authority.

## ChatGPT official-export manifest admission candidate checkpoint

Branch `codex/reconciliation-manifest-admission` starts from merged main
`d041b4c`. Four saved official `export_manifest.json` samples from April through
October 2026 independently confirm one stable provider v1 shape: root
`export_files`, `logical_files`, `manifest_file`, and `version`; exact
`manifest_file: export_manifest.json`; and logical `conversations.json` with
`files`, `shard_count`, and `sharded: true`. Every sample declares six unique
contiguous canonical shards `000…005`. Sizes range from 438,865 to 600,402
bytes; measured maxima are container depth 4, 16,385 JSON value nodes, 11,700
object keys, and 28,085 combined values plus keys.

The private reconciliation page now has one separate optional manifest picker
for sharded mode. Admission snapshots the selected File objects, checks exact
name/count and declared/observed 2 MiB bounds, then strictly rejects BOM,
malformed UTF-8/JSON, duplicate decoded keys, depth above 32, or more than
100,000 value nodes. Only provider version 1 and the exact logical conversation
entry are accepted. Declared and separately selected canonical shard basenames
must match as exact duplicate-free multisets before any web/shard read,
preparation, settings access, hashing, download, or Obsidian call.

The helper returns only a frozen numeric count receipt, which the page discards
before the unchanged importer/delivery path. Raw provider-manifest bytes,
unrelated inventory names/paths/values, filenames, hashes, native exceptions,
and manifest data never enter UI errors or durable output. Without a manifest,
the existing legacy and explicit-shard paths remain unchanged. A manifest is
invalid with legacy mode or inside the shard picker. Cancel or any source change
during its read prevents late bytes from authorizing newer selections. An
explicit Clear manifest control restores no-manifest/legacy mode without page
reload.

Focused helper/page/locale tests pass 3 files / 97 tests; importer and delivery
regressions pass 2 files / 128 tests. The complete suite passes 235 files: 8,079
tests passed and one existing test skipped (8,080 total). Coverage is 95.16%
statements, 91.76% branches, 98.60% functions and 97.59% lines; the new helper
has 98.11% statements, 95.74% branches and 100% functions/lines. TypeScript and
the 295-module production build pass, including the worker-runtime guards. Full
source/platform lint has zero errors and the same three baseline warnings;
Prettier and diff checks pass. Independent review found no material correctness,
security, privacy, or regression issue; its manifest-clear usability note is
resolved.

The reviewed build was then installed through the verified unpacked-extension
installer. Source and installed trees each contain 41 files / 1,159,305 bytes
with aggregate SHA-256
`5553912f93c9fc4ee6efe262f21f024a622ab7a9018518e302c9796f08a5c8a1`;
manifest SHA-256 is
`f8d2ccc7f3deb607819b58db920ac51c827f99c3564da035760810d847091c55`.
Rollback `liska-rollback-20261029T085930909Z-36500516b82046a89b2bcf624226171a`
retains the previous installed bytes. After one Liska reload and later Comet
restart, the private page exposed the manifest picker and disabled Clear control.

One user-operated installed positive canary selected the existing 11,651-byte
synthetic web canonical, six synthetic shards totaling 1,408 bytes, and a
600,402-byte byte-identical copy of the measured October provider manifest. The
page admitted all six declared names, completed normalization/preparation,
opened Save As, and produced bundle ID
`5c01de36cac432ac7413ab00898b2c8b567338455fec045688d445f060083b60`.
Save As was deliberately cancelled; the page honestly reported interrupted
download and `File ZIP not saved`. Obsidian remained disabled.

The same web/manifest pair with shard `005` omitted refused before Save As with
the fixed public status `Reconciliation failed. The selected source files were
not changed.` Clear manifest then emptied only that picker and disabled itself
without reload, while the web canonical, five-shard selection, File destination,
and disabled Obsidian destination remained intact.

Independent post-run verification found zero byte-length or SHA-256 mismatch
across all selected fixtures and manifest bytes; the six shards still total
1,408 bytes. Neither checked top-level Downloads root contains a new
reconciliation ZIP or partial, and the installed/source inventories remain
identical. Full timestamp preservation is not claimed because the copied
manifest lacked a separately recorded pre-run timestamp baseline. This closes
installed positive, missing-shard refusal and clear-control acceptance without
saving provider-manifest bytes or destination output.

## Tail-only Obsidian append images candidate checkpoint

Branch `codex/obsidian-append-images` starts from merged main `a5eb7b0`. Image
processing now begins only after ordinary append lookup and
`buildAppendContent` prove a real new message tail. Diagnostics-only,
equal-count, shorter-capture, no-op, historical-only, image-free, and image-
export-disabled paths preserve their existing behavior and perform zero binary
writes. Image-free tails return byte-for-byte before any placeholder rewrite.

Only exact active standalone placeholders outside code, HTML, links,
definitions and other protected Markdown can bind tail images. Missing,
duplicate, malformed or ambiguous referenced IDs, unsupported MIME,
noncanonical base64, and parser uncertainty fail with fixed content-free codes.
Unreferenced images and historical-prefix placeholders are ignored. The shared
resolver also stops a matching private placeholder inside protected Markdown
from becoming an active fresh File/Obsidian embed.

Exact decoded bytes receive full-SHA filenames under the resolved image root's
`liska-v1` namespace. Different IDs with identical bytes share one asset path;
note title, array index, provider ID/URL, message ordinal and capture order never
enter that identity. Image-bearing append alone requires stable Local REST API
5.5.0 or later. Existing identical bytes are reused; missing assets use
`If-None-Match: *`; create races and failed/unknown writes are accepted only
after exact bounded readback. Different bytes at an occupied path block the
note, with no numbered fallback or unconditional append-image PUT.

All tail transforms and final marker/context validation finish before binary
side effects. After every required asset is verified, Liska rereads the exact
base note, requires byte equality, writes the finalized full note, and reads it
back exactly. A failed note PUT reconciles only to the exact expected body.
This narrows but does not remove the existing external GET-to-PUT race; no CAS or
exactly-once claim is made. A later asset or pre-PUT note-check failure leaves
the note unchanged while verified content-addressed files may remain reusable
but unreferenced. After note PUT begins, failed or nonmatching readback leaves
the note outcome unknown and those assets may already be referenced. Retained
assets are not automatically deleted or claimed safe to delete.

The broad append/image/API matrix passes 9 files / 441 tests. The complete suite
passes 236 files: 8,123 tests passed and one existing test skipped (8,124 total).
Coverage is 95.16% statements, 91.75% branches, 98.61% functions and 97.58%
lines. TypeScript and the 296-module production build pass with worker-runtime
guards; full source/platform lint has zero errors and the same three baseline
warnings. Independent review found and closed one P2 image-free whitespace
regression; its remaining multi-asset evidence suggestion is covered by an
integration test where the first asset verifies, the second remains unknown,
and the note receives zero writes. Installed Obsidian creation/reuse/refusal and
filesystem readback remain before rollout.

## Tail-only Obsidian append images installed acceptance checkpoint

Branch `codex/obsidian-append-images-live-acceptance` starts from merged main
`0203aab`. The reviewed production build was installed through the verified
unpacked-extension installer: source and target each contain 41 files /
1,164,282 bytes with aggregate SHA-256
`1fb73d4a827bd7e6cfc3cd35a6f7809277e11a507f2d3f765ea104c646b5fb26`;
manifest SHA-256 is
`ab6f01a12cc90f5d8257b879f0454705bb4cb39ed4244674067b4e04a51db8ef`.
The live canaries used only an extension-owned synthetic tab and the production
`saveToOutputs` message boundary with Obsidian as the sole destination. The
synthetic pages received no provider conversation, API key or unrelated note
body. Production append lookup retained its configured scoped
filename-listing and candidate-read behavior; no zero-vault-read claim is made.

The production creation/reuse canary seeded one synthetic note, appended image
tail A, appended a later tail B with a different image ID but byte-identical
PNG data, and replayed B exactly. The terminal append counts were respectively
absent, `1`, `1`, and `0`. The final 718-byte note has SHA-256
`a73be3b0...ae4fb`, one boundary declaration, three message markers, one copy
of each synthetic token, two embeds of the same full-SHA asset name, zero
unresolved `g2o-image://` placeholders and `message_count: 3`. Only one physical
67-byte PNG exists; its SHA-256 is `eaa4a94e...80865`. Its first and final mtime
are both `2026-10-29T23:06:37.3893359Z`, with zero observed transitions during
the later-ID reuse and exact replay. Append mode began false, was changed only
for the bounded canary, and was verified false again with all other safe routing
fields unchanged.

The changed-base case used a separately hashed 68-byte PNG
(`0b1e9872...ca726`) and a transient exact-ID scheduling gate placed only after
asset persistence returned and before the unchanged production base-note reread.
The gate reached only after the asset was exactly readable. During its 15-second
window, one external marker was added to the synthetic base note; the note hash
became `79b720e5...bf767`. On release, the existing production path returned the
fixed `append-note-changed-before-write` code with one request and zero retries.
The note retained that exact external hash and marker, one historical message,
and zero proposed-tail tokens; the verified content-addressed PNG remains as the
expected unreferenced reusable asset. This is scheduling-only instrumented
evidence for the real refusal logic, not a new CAS or atomicity claim.

The temporary gate and live-page code were removed from active source and the
installed package. A clean production rebuild
again produced the exact 41-file / 1,164,282-byte aggregate above and was
reinstalled byte-for-byte; rollback
`liska-rollback-20261029T232209274Z-f3eafe7974e142219b4bfc0f1ab95d90`
retains the instrumented target. Comet was restarted and restored its session.
The installed target now matches source on every relative path, length and
SHA-256 with zero temporary canary/reload files. This closes installed
creation, same-byte reuse, exact replay, changed-base refusal, setting restore
and filesystem readback for ADR-045.

## ChatGPT Library text/plain candidate checkpoint

Branch `codex/chatgpt-library-text-plain`, based on main `2de34c0e`, implements
one separately evidence-gated `text/plain` Library family. The supplied offline
capture has two structurally eligible assets. Lexicographic opaque-ID policy
selects the 4,233-byte metadata candidate and leaves the 21,231-byte candidate
`not-attempted`; neither size is claimed as newly fetched evidence. No live
archive or conversation text was read during implementation.

The planner retains exact direct attachment identity, whole-ledger collision
checks and interpreter/owner precedence. Raw must first reach a durable
destination; committed raw is replanned again immediately before the sole
ID-bearing command. Order is interpreter acquisition, Library CSV, Library
JPEG, Library text/plain, then ordinary images. Existing CSV/JPEG priority is
preserved; TXT consumes at most one of the existing four active slots and
shares the unchanged 20-attempt/128 MiB budget. A failed/unknown attempt stays
family-owned with no retry, fallback or second text selection.

Exact ledger `text/plain` must match the response MIME essence. Bytes are
opaque and retained under `assets/<sha256>.txt`; there is no decoding, encoding
guarantee, newline normalization, transcoding or inline preview. Existing HTML
binding renders a download only. File and Obsidian fetched claims remain
independent. The optional 0/1 `libraryTextPlainAttemptCount` extends only the
closed `asset-batch-4` aggregate audit; older audit shapes and warning text
remain unchanged, and TXT never counts as ordinary images. Library IDs and
signed transport remain raw-only/transient; the unchanged canonical ordinary
attachment source IDs are not new durable resolver evidence.

Focused verification passes 8 files / 612 tests; TypeScript, source/platform
lint (zero errors, the same three baseline warnings) and the guarded production
build (288 modules) pass. The full suite passes 224 files / 7,525 tests, with one
Windows-only case-sensitivity test skipped. Independent code review and a
separate 392-test verification pass found no material issue.

The exact committed candidate `631c031` was installed by the verified unpacked
installer: source and installed inventories both contain 40 files / 1,108,764
bytes with aggregate SHA-256 `2ff981c3...20b5`; rollback
`liska-rollback-20261028T142008932Z-daa0b347fc63496c816f09a99e1494c8`
retains the previous bytes. Comet reloaded only Liska, and the Local REST API
connection check succeeded before the canary.

One trusted click then created capture
`capture-chatgpt-cd922308-c0e2-4b23-a092-b68e44e8bf49` in File and Obsidian.
The 12 shared capture paths are byte-identical. File additionally has only the
expected 1,937,991-byte canonical HTML and its hash-bound receipt. Both
destinations contain the same fetched 4,233-byte text/plain asset at
`assets/1a1fcf5d...76.txt`; its physical bytes, filename digest, manifest and
canonical path/length/SHA-256 agree. The second text/plain record remains
`not-attempted` with no local evidence. Raw is 9,825,646 bytes and matches its
manifest SHA-256; both byte-identical manifests have SHA-256
`8144e7df...5513`, which canonical also binds.

The closed audit records `selected=4/4`, `completed=4`, `observed=4`, one
Library text/plain, one Library JPEG, zero Library CSV and two ordinary-image
attempts. File and Obsidian notes both report 875 messages, complete structured
capture, the same manifest digest and the same local TXT link. Their byte sizes
differ because of destination formatting; both have 34,610 lines and become
line-for-line equal after removing Markdown structural prefixes. The selected
Library ID has zero exact matches in the inspected non-raw artifacts. No
URL-valued field was structurally tied to that record, so this canary makes no
exact-value URL-absence claim. The selected ordinary direct attachment `id`
has 10 matches across two non-raw artifact classes; current normalizer code
intentionally retains such IDs as pre-existing source provenance, not as a new
resolver field. A focused regression now proves acquisition leaves those
source refs unchanged while resolver warnings/receipts contain neither that
direct ID nor the Library ID sentinel.

This closes the one-item Library text/plain live gate without claiming general
Library text, decoding, encoding validation, inline preview or owner-context
binaries. An initially suspected compact-launcher clipping issue was not
reproduced: the first native coordinate action had missed the launcher, and the
below-viewport accessibility point belonged to a hidden action. No UI defect is
claimed from that observation.

## ChatGPT Library CSV candidate checkpoint

Branch `codex/chatgpt-library-csv` adds one evidence-gated passive CSV family
without broadening the existing resolver route. Two retained CSV records from a
real standard-owner capture were rechecked against committed raw. Both are
unambiguous Library-associated metadata attachments with one valid direct file
ID, no pointer/sandbox or interpreter ownership, no whole-ledger collision, and
independent admission under every existing Library JPEG invariant when only the
MIME predicate is substituted. No provider ID, Library ID, filename, URL or
source content entered the evidence receipt.

The candidate admits exact `text/csv` only and deterministically attempts one
record before Library JPEG and ordinary images. It consumes one of the existing
four active file-ID slots and the unchanged shared attempt/128 MiB byte budget.
Authority begins before dispatch; every helper, binding, HTTP, MIME, URL,
oversize or persistence failure remains family-owned and cannot fall through to
passive retry. The second CSV stays `not-attempted`. Exact bytes are neither
decoded, parsed, formula-sanitized, transcoded nor rendered; existing
metadata/response MIME agreement, bounded reading, content-addressed staging
and destination receipts remain the persistence boundary.

Historical image-only audits retain their exact `image-batch-4` shape. A CSV
run uses closed aggregate `asset-batch-4` evidence with separate 0/1 Library
CSV and JPEG counts and no representable provider values. Strict replay alone
wires the new resolver; background endpoint, permissions, message payload,
signed-URL grammar, binary contract, canonical schema and HTML presentation are
unchanged.

Focused verification passes 8 files / 475 tests; the complete suite passes 222
files / 7,405 tests. TypeScript and the guarded production build pass with 288
transformed modules; source/platform lint has zero errors and the same three
baseline warnings; formatting and diff checks pass. Independent review and
deterministic verification are clean. The exact build is not yet installed:
one live CSV acquisition plus File/Obsidian manifest/canonical/path/length/hash
reconciliation remains the enablement gate.

The committed 40-file candidate was installed by the verified unpacked-
extension installer. Its 1,107,773-byte source and installed aggregate SHA-256
both equal `526d7564...ce34`; the prior `dist` remains under immutable rollback
`liska-rollback-20261026T140354514Z-c224acc9984d4f87a857455599385f2b`.
Native CUA then reloaded only Liska on `comet://extensions`; the browser stayed
open, the reload toast appeared and the worker registered.

A fresh foreground capture of the evidence chat completed in about one minute.
It retained a complete graph/messages/branches archive with partial assets and
fetched the deterministic first Library CSV: 14,717 bytes at
`assets/5435b777...c7ee6f.csv`, with filename, physical hash, manifest and
canonical path/length/SHA-256 all equal. Its exact raw size fact is also 14,717.
The second 751-byte CSV remains `not-attempted`. The closed audit records four
observed dispatches: one Library CSV, one Library JPEG and two ordinary JPEGs.

Downloads and Obsidian contain seven byte-identical shared archive artifacts;
File adds only the expected canonical HTML and its receipt. Their 325,397-byte
Markdown notes are SHA-256 identical, carry the same manifest digest and link
the local CSV. Two exact Library ID values were checked across manifest,
canonical, both Markdown notes, HTML and receipt with zero matches; transient
signed transport remains unrepresented. Direct attachment `id` values remain
only as pre-existing canonical source metadata, not request credentials. This
closes the one-CSV live gate without claiming general Library text support.

## Verified unpacked-extension installer checkpoint

Branch `codex/extension-installer` adds one explicit PowerShell 7 deployment
path for an already loaded unpacked Liska copy. It never discovers or loads an
extension. The caller names absolute source, target and rollback roots; the
script validates Liska manifest identity and exact worker/popup file entries,
rejects reparse/case/overlap/volume ambiguity, stages beside the target, verifies
the complete inventory by relative path/length/SHA-256, moves the old target to
a unique rollback, promotes the stage and verifies the installed bytes again.
Existing rollbacks are never removed.

Failures before promotion leave the installed target untouched. An injected
second-move failure restores and re-verifies the old bytes. Any recursive stage
cleanup first proves an exact generated child name, parent containment and the
absence of reparse descendants. One independent review found that the initial
manifest preflight treated entry-shaped directories as worker/popup files; the
inventory now maintains a separate file-only set, and executable regressions
reject both directory cases before target mutation.

`PlanOnly` builds nothing, writes nothing and touches no process. A normal
successful install reports `reloadRequired: true` so only Liska needs a browser
extensions-page reload. Full Comet restart is an explicit off-by-default
fallback: graceful exact-executable close first, optional separately requested
force only after timeout, same executable relaunched visibly with session
restore, and a new exact-path main window required. Restart failure retains the
verified install and rollback.

The executable installer suite passes 21 tests with one Windows-only
case-sensitive-filesystem skip; the complete suite passes 222 files / 7,340
tests. TypeScript, the guarded 288-module production build, source/platform
lint, formatting and diff checks pass. A real no-write PlanOnly against the
current CSV candidate and installed Liska reports 40 source files / 1,107,773
bytes, matches an independent aggregate digest, emits no absolute paths and
leaves source, target and all rollback bytes/timestamps unchanged. Actual live
installation then deployed that exact CSV build: the receipt reported 40 files /
1,107,773 bytes, identical source/installed aggregate SHA-256
`526d7564...ce34`, manifest SHA-256 `283ceffd...5e1d`, one new rollback and
`reloadRequired: true`. Native CUA reloaded only Liska on
`comet://extensions`; the `Перезапущено` toast appeared and the service worker
registered while Comet and its conversation tabs remained open. The ordinary
install/reload gate is closed. Full `-RestartComet` remains executable-test-
verified but deliberately unexercised against the user's live session; it is an
optional fallback, not the normal update path.

## ChatGPT staged opaque-replay core candidate checkpoint

Branch `codex/chatgpt-staged-opaque-replay-core` starts from merged main
`6932ee3`. Existing production callers still omit the new internal transport
selector and therefore retain the exact legacy opaque-replay marker, whole-
base64 inline response and 16 MiB limit. Ordinary export, the service-worker
message action, content adaptation and extractor routing are unchanged in this
slice. A real provider response above 16 MiB is still not claimed.

The internal/test-selectable `staged-v2` mode adds an exact versioned replay
capture shape for responses above 16 MiB through the existing 64 MiB ceiling.
MAIN retains completed response bytes behind one nonce-scoped reader and exposes
only transport version, byte length, SHA-256, JSON media type and the exact
512 KiB chunk count. It releases Request/credential state at network completion;
page metadata contains no stage ID, OPFS/archive path, request/header value,
credential or whole `bodyBase64`. Exact 16 MiB remains valid v1 inline traffic.

Background remains the sole stage authority. It pins the temporary tab's exact
top-frame document and route, pulls one independently canonical chunk at a time,
creates the random raw stage, appends/seals it through the existing offscreen
store, revalidates conversation identity, dispatch count, staged metadata,
document identity and final route, then returns only the sealed extension-owned
descriptor. Same-URL document replacement during seal fails closed. Chunk,
document, route, append, seal and timeout failures release the page reader and
abort only extension-allocated IDs; staging never falls back to a larger inline
message.

The archive-stage wrapper now reports allocation before offscreen acknowledgement
and performs an additional exact-ID abort after late fulfilled or rejected
begin/append/seal settlements. This closes the case where an offscreen write or
metadata seal finishes after the caller's timeout and after its first abort.
Unknown, mixed, accessor-backed, non-finite, prototype-polluted and out-of-range
transport shapes are rejected before iteration or storage work. Staged replay
artifacts are accepted only for `16 MiB < byteLength <= 64 MiB`.

Independent review found and closed four material lifecycle gaps: missing staged
conversation binding, an accessor/`Infinity` count-loop hang, same-route document
replacement after seal, and late rejected offscreen settlements without a second
cleanup. Focused verification passes 4 files / 425 tests; the main agent's wider
10-file replay/stage matrix passes 569 tests. TypeScript, the guarded production
build, formatting and diff checks pass; full lint has zero errors and 16 warnings,
13 of them from the deliberately linear new trust-boundary validators/lifecycles.
The complete coverage suite passes 236 files: 8,151 tests passed and one existing
test skipped (8,152 total). Coverage remains at the repository gates: 95.01%
statements, 91.63% branches, 98.47% functions and 97.45% lines. The real unpadded
provider gate remains open: the largest retained real raw inspected locally is
13,117,554 bytes, while larger retained files are canonical derivatives rather
than raw ingress evidence.

## ChatGPT staged opaque-replay integration candidate checkpoint

Branch `codex/chatgpt-staged-opaque-replay-integration` starts from merged main
`37d23d3`. The existing `captureChatGptConversationViaOpaqueReplay` action and
sender-derived target remain unchanged, but its service-worker handler now
selects the reviewed `staged-v2` core. The core default remains legacy inline for
every caller that omits the internal selector. MAIN still emits the established
inline capture shape at and below 16 MiB; only a larger replay response may cross
as the versioned staged metadata and extension-owned raw descriptor.

Content no longer spreads replay artifacts into the ordinary capture contract.
It allowlists the exact inline or staged fields and strips replay-only `kind`,
`relativePath`, transport-version/chunk metadata and staged `bodyBase64` before
the existing capture validator. Ownership transfers only when the existing
pipeline actually invokes its injected `requestCapture` callback. Adaptation or
pre-transfer failure exact-aborts a validated staged result, while downstream
normalization/projection errors retain any loss-aware raw companion and are not
blanket-cleaned by the wrapper.

The runtime-message timeout now claims terminal state before rejection. A late
strict staged success is never delivered to either pipeline or retried; it gets
one bounded exact-stage cleanup whose throw, rejection or non-settlement cannot
replace the fixed timeout outcome. The service worker similarly keeps ownership
until both the replay envelope and route family are accepted. Wrong-family or
malformed outer results clean only a fully validated staged artifact; an
untrusted naked stage ID never grants cleanup authority. Both content and worker
cleanup waits are capped at 500 ms, with bounded stale pruning remaining the
fallback if a context disappears.

A fresh installed forced-replay smoke on an ordinary real ChatGPT conversation
closed the sub-16 MiB compatibility gate. File and Obsidian each retained the
same three companions: 2,684,770-byte raw SHA-256 `5e8a8244...638812`,
1,884-byte manifest SHA-256 `4d8ce024...1629ed`, and 4,435,132-byte canonical
SHA-256 `17a0a108...558aa`. The manifest raw record matches the physical raw
length/hash exactly; graph, messages and branches are complete; two assets remain
honestly `not-attempted`, with zero manifest warnings or unknown content types. All three
files are byte-identical across destinations and no temporary marker tab remained.
The bounded smoke disabled images, tools, HTML, append and auto-scroll, then
restored every original non-secret setting exactly.

The verified installer deployed 41 files / 1,176,303 bytes with identical source
and installed aggregate SHA-256
`01f9d448c1f554f87982c6c07c526c70ac30a119fe1fdcb20a2ac5dc7ea6c5d1`;
manifest SHA-256 is
`e36d99f6c75ba1a5fa37da7c22f210764750ad0c375cfd76d8fb5a86d9de08f2`.
Comet restarted on that package and the installed tree now matches source on
every relative path, length and SHA-256 with no smoke helper residue.

Focused/adjacent verification passes 6 files / 555 tests; the complete coverage
suite passes 236 files with 8,204 tests passed and one existing skip (8,205
total). Coverage is 95.03% statements, 91.65% branches, 98.48% functions and
97.47% lines. TypeScript, the 296-module guarded production build, full lint,
platform checks, formatting and diff checks pass; independent review found no
material defect. This proves activated replay preserves a real sub-16 MiB inline
capture and both destinations. It does not prove an unpadded real response above
16 MiB, live staged worker recovery, or browser fitness near the 64 MiB bound.

## ChatGPT project WebP archive-only checkpoint

One accessible project-scoped conversation from the official-export WebP
reconnaissance was captured through the installed trusted-click path.
Downloads and Obsidian retained byte-identical 900,531-byte raw, 81,866-byte
manifest and 1,916,044-byte canonical companions. The raw record matches its
physical length/SHA-256, canonical binds the exact manifest hash, and File adds
only its expected canonical HTML view and receipt.

The capture contains 159 asset records. Exactly one is `image/webp`; its sole
manifest source pointer resolves to the exact raw metadata object with a direct
ID and declared MIME, size, dimensions and source. It has no Library, artifact,
file-service, sediment or interpreter marker. Manifest and canonical reconcile
the same opaque ledger identity. The canonical declared byte length remains raw
provider metadata, not an acquired-byte claim.

The content-free route classified as `project`, and the production owner policy
denied optional acquisition with `nonstandard-route`. All 159 assets therefore
remain `not-attempted`; the WebP has no attempt timestamp, local path, acquired
hash or binary file. The fixed owner-context warning appears exactly once,
asset completeness is `not-attempted`, and durable manifest/canonical data
contains no project route or owner alias. No temporary marker tab remained.

This closes the planned live gate for exact raw-pointer resolution, owner
classification and honest project-WebP omission. It does not authorize project
binary acquisition, prove an ordinary-chat WebP resolver, provide original
WebP bytes, or justify a WebP byte validator. GIF/WebP active widening remains
evidence-gated.

## Snapshot parser-heavy acceptance checkpoint

Branch `codex/snapshot-parser-heavy-acceptance` adds only an opt-in synthetic
acceptance suite, its deterministic fixture builder and a reproducible evidence
note. Production source, dependencies, browser permissions and every analysis
limit remain unchanged. The default focused invocation constructs no heavy
fixture and reports two skipped tests.

The accepted operation uses two complete replayable ChatGPT snapshot inventories.
Each has a two-node graph, 240 ordinary text blocks and exactly three JSON files:
825-byte manifest, 7,865,403-byte raw and 7,989,984-byte canonical archive. The
production strict parser measures 31,553,758 of 33,554,432 allowed string code
units across the pair, or 94.04%. Both snapshots verify through the current
normalizer and yield exactly one `same-raw-different-evidence` relation with
`preserveBoth: true`. The deterministic report is 1,102 bytes; repeated analysis
is byte-identical, and reversed selection retains equivalent facts after
normalizing its intentional ordinals.

A separate three-snapshot operation keeps every unrelated pre-report enforced
ceiling at or below 50% but reaches 47,330,637 string code units, or 141.06% of
the one shared default. Each heavy inventory verifies when paired with a tiny
valid control. Together they fail with the fixed sanitized `limit-exceeded`
error and return no partial plan. This proves the production budget accumulates
across the complete selection instead of resetting per snapshot; no relation or
report metric is claimed for the refused operation.

Lengths and SHA-256 values for every supplied file match after success, repeat,
reversal and refusal. Reports contain no synthetic payload, source identity,
input path or working-directory value and retain `analysisOnly: true`,
`mutationAuthorized: false` and preserve-only relations. Repeated opt-in runs
complete in about 6.9-7.1 seconds on the recorded local environment. The
existing snapshot core/strict-JSON/page matrix passes 174 tests; repository and
new-test TypeScript checks, scoped formatting and diff checks pass.

This closes actual-scale parser replay and aggregate-ceiling evidence in the
Node core. It does not establish installed-Comet responsiveness, peak-memory
bounds, immediate cancellation of synchronous parsing, or any deduplication,
merge, deletion or mutation authority. The exact workload, commands and
content-free metrics are recorded in
`docs/snapshot-parser-heavy-acceptance.md`.

## Snapshot parser-heavy installed acceptance checkpoint

The exact accepted pair above was written to two temporary synthetic folders
and selected separately through the installed Comet snapshot-analysis page.
Each card reported 3 files / 15,856,212 bytes. One trusted, uninstrumented
Analyze completed, and the terminal `Analysis complete. No source files were
changed.` state was first observed about 11.9 seconds after the click. Both
snapshots rendered `Verified byte consistency`, and the sole candidate
relationship was `Same raw bytes, different evidence. Keep both.`

Save was not invoked, and no snapshot-analysis report with mtime at or after the
pre-run receipt appeared in either checked top-level Downloads root; one older
report predates this run. Post-run checks matched all six source lengths,
SHA-256 values and exact `mtimeMs` values to the receipt. Both selected folders
still contained exactly their original three files. The agent-created analysis
tab was exact-closed afterward.

This closes installed-Comet parser-heavy responsiveness for the measured pair
at 94.04% of the shared JSON-string ceiling. The elapsed observation includes UI
scheduling and is not a performance guarantee. It does not establish peak
memory, immediate cancellation of synchronous parsing, browser behavior for the
refusing triple, other browser families or any mutation authority.

## Official export ZIP source-core checkpoint

Branch `codex/reconciliation-export-zip-core` adds a core-only adapter for one
explicitly selected official ChatGPT export ZIP. It accepts an anonymous
immutable range source and returns the same `officialChunks` or sorted numeric
`officialSources` interface already consumed by the existing official importer.
There is no filesystem extraction, directory search, network request, settings
read, destination writer, archive-schema change or new dependency. The current
unpacked JSON/shard UI and reader are unchanged.

The ZIP profile is deliberately narrow and evidence-backed: single-volume
ZIP32 from byte zero, zero archive comment, exact central/local partition,
STORE or raw DEFLATE, safe root names, bounded metadata, optional exact ZIP32
descriptors, no encryption, ZIP64, prefix/trailing bytes, symlinks or special
files. A present root manifest must pass the existing bounded v1 parser and
exact shard-name-set comparison. Older sharded exports without a manifest are
accepted only as `absent-unverified`; manifest absence never becomes a
completeness claim.

Five real official ZIP central directories were inspected without reading
conversation bodies. They span 1.05–1.81 GB (0.98–1.69 GiB) and 1,048–2,343
entries, use DEFLATE only, and contain no descriptors, encryption, directories,
duplicate or unsafe names, symlinks, comments or ZIP64. Four contain six root
shards plus a manifest; the oldest contains five root shards without one.
Selected JSON plus manifest totals expand to 477.7–605.7 MB (455.6–577.6 MiB),
with a largest selected entry of 202.1 MB (192.8 MiB), inside the unchanged 2 GiB
importer boundary.

The maintained unpacked archive was also inventoried without reading message
content. Its nine ChatGPT sets comprise four legacy single-file exports, one
five-shard manifest-absent export and four six-shard manifest-backed exports;
all conversation sources are at the set root. This keeps unpacked archives as
the primary operational path. ZIP support is only an additive way to feed the
same reader before extraction.

Every central entry and local header is reconciled before any source is
returned. Unrelated payloads are not read, decompressed or hashed. Selected
streams are single-use and ordinal: each prior conversation source must reach
verified compressed EOF, expanded length and CRC before the next can start.
Early return, out-of-order or concurrent consumption poisons the selection;
later corruption/cancellation prevents delivery and hashing even after an
earlier target match. Output chunks are owned copies, including for typed-array
subclasses with aliasing `slice` implementations.

Independent fixtures cover legacy, modern manifest-backed and older
manifest-absent layouts; STORE/DEFLATE; both descriptors; malformed structure,
paths, extras, flags, methods and limits; trailing/truncated streams; ratio,
CRC, cancellation, producer cleanup, privacy and full normalized/raw-only
delivery parity. The final focused/adjacent matrix passes 9 files / 453 tests.
TypeScript, zero-warning scoped ESLint, formatting, diff checks and the guarded
296-module production build pass. Independent review found and closed two P2
contract defects (pre-start source skipping and Buffer-slice aliasing), then
reported no remaining material issue. A completed security diff scan covering
metadata, decompression, cancellation/privacy and delivery composition found no
plausible security candidate.

This does not yet enable a ZIP picker or claim installed-browser compatibility,
File immutability, whole-browser memory bounds or real conversation import from
a private ZIP. Those are separate UI and live-acceptance gates recorded in
ADR-046.

## Claude current transcript and isolated Artifact checkpoint

Branch `codex/claude-current-compat` starts from merged main `36a03ab` and
separates a destination-startup symptom from a provider loss. After the machine
restart, the first ordinary Claude attempt stopped because the configured
Obsidian destination was not running. Starting the existing local app and
repeating the same trusted export produced a 2,769-byte two-message Markdown
file in both Downloads and the configured vault; the copies have identical
SHA-256 and contain exactly one user and one assistant record.

A second authenticated canary used a 22-message chat with one visible document
Artifact. The installed extractor recognized the current user/assistant roles,
selected the semantic transcript scroller, and logged 22 accumulated turns
after 36 upward-scroll iterations. Downloads and Obsidian each received the
same 32,712-byte Markdown note with 11 user and 11 assistant records. No Claude
message was sent and neither the chat nor document was edited.

The transcript success also exposed a real omission. Current Claude renders the
open document panel as one visible top-document `/code/artifact/` iframe whose
same-origin wrapper contains an isolated provider frame and nested document.
The historical `#markdown-artifact` selectors matched zero nodes. Several
document-only headings had zero matches in the saved transcript, so the 22
message note does not preserve the visible Artifact body.

The candidate fixes the misleading silence without expanding authority. It
detects only the recognized visible top-document frame, leaves ordinary and
legacy-report extraction unchanged, and merges the stable
`claude-artifact-content-omitted` code into the existing durable loss-diagnostic
frontmatter while showing one fixed content-free warning. Inert, hidden,
dismissed, non-frame, or differently shaped candidates do not warn and never
become a no-Artifact claim. No frame document is read; there is no new host
permission, fetch, click, output destination, raw archive, or companion file.

The exact 41-file / 1,177,399-byte candidate was installed through the verified
rollback installer after the extension details page identified the actual loaded
unpacked directory. Comet then loaded content bundle `index.ts-dWYE_ODt.js`.
One trusted live export retained all 22 messages, showed the fixed content-free
warning, and wrote schema 1 plus `claude-artifact-content-omitted` to both
destinations. The 32,805-byte Download and Obsidian notes are SHA-256 identical;
the diagnostic contains no Artifact title or provider origin. One earlier
post-reload click reached only an invalidated old extension context and wrote
nothing; two subsequent trial exports used the still-loaded old bundle before
the extension details page corrected the target directory. They remain ordinary
append-only snapshots and do not support candidate claims.

The exact final suite passes 237 files / 8,391 tests with one file / three tests
skipped. The guarded production build transforms 296 modules. Repository lint
passes with zero errors and 16 pre-existing warnings outside this Claude slice;
formatting, diff checks and the idea-thread validator pass. Independent review
found and closed start-of-export timing and bounded CSS-visibility edge cases,
then reported no remaining material issue. The permission-gated companion design
is retained separately in repository-safe idea thread ITH-001: it requires
synthetic edit/version freshness proof, packaged-browser permission and replay
tests, bounded inert parsing, and honest per-destination receipts before
enablement.

## Claude virtual-history completeness and root-remount checkpoint

The earlier two- and 22-message canaries did not cover Claude's long-history
loader. A local official export establishes one repository-private canary with
154 messages: 77 user and 77 assistant. The previously installed Liska build
saved only 52 messages yet classified that DOM pass as complete. Earlier repair
attempts retained 51, 6, 55 and 56 messages as honest `partial` snapshots; they
remain append-only diagnostic evidence rather than failed files to overwrite.

Content-free live observations established the missing identity model. Claude
loads catalog maxima 31, 63, 95, 127 and 153. Every prepend renumbers the same
message rows, while the exact user-root UUID suffix, assistant
`UUID-hub-reply` key and newest assistant tail remain stable. Mutable
`data-index` is therefore order evidence only. The candidate keys by exact
role-namespaced UUID, orders by `index - currentCatalogMax`, pins the newest
tail, and retains bidirectional key/order proof across remounts. Completion
requires exactly `M + 1` keys occupying every relative order from `-M` through
zero. Missing, ambiguous, duplicate or conflicting identities, tail change,
catalog shrink, skipped windows, unsupported renderability or a fallback key
remain sticky `partial` evidence.

Claude keeps its provider-specific 20%-viewport / 64px / 100ms traversal and a
five-second visible, geometry-stable top settle. A small static
`document_start` MAIN-world listener performs only one page-owned relative
`scrollBy` request on the already selected semantic root; it has no extension,
storage, extraction or network authority. The isolated-world caller allows at
most two attempts per root because the first live request disabled Claude's
sticky behavior without moving. Four bounded root replacements therefore cap
the operation at ten requests. Same-chat remounts preserve accumulated
messages, exact-empty evidence and the bounded 16 MiB exact-input tool cache;
cross-chat navigation fails the whole export before any destination write.

The content-free pending-history button also proved directional. On a cold page
it precedes the first mounted row and means older history may remain. After the
full catalog is known, the same shape can sit between rows and represent only a
later-history virtualization gap. Only the former blocks completion. If the
older marker disappears without immediate catalog growth, Liska requires five
seconds of continuous absence before the ordinary five-second top settle may
complete; reappearance resets that grace. This covers Claude's measured
roughly-three-second hide/prepend/show transitions without treating the final
page as a permanently unresolved generation.

The exact final 43-file / 1,191,747-byte build was installed through the
verified rollback installer with identical source and installed aggregate
SHA-256 `800ec3e06ffe3813807e5dc17c9d20d3b37597a77c07c7068bc1428bbeedf5a5`.
From a fresh 26-of-32 mounted page, one ordinary **Bring thread home** gesture,
with no manual loader click or CDP scroll prime, traversed the full catalog and
wrote one 134,052-byte Markdown note. It contains 154 boundary markers, exactly
77 `User` and 77 `Claude` role records, the inert empty assistant boundary at
ordinal 152, `message_count: 154`, and no `history-load-partial`. The one
configured Obsidian
vault contains exactly one same-length candidate with the identical SHA-256
`8448c94b2dbd39866794dde3b3dcd88a297cd17e66964fe1eb67eabebd51d783`.
No Claude message was sent and neither the chat nor its attachments were edited.

Focused checks cover the exact 31→63→95→127→153 prepend sequence, stable UUID
and tail proof, skipped windows, append/shrink conflicts, remounts, exact empty
assistant state, cache invalidation, marker direction, 4,999ms grace rejection,
grace reset and full grace-plus-top-settle extraction. TypeScript, formatting,
diff checks and the guarded production build pass. The exact final Claude
matrix passes 168/168 tests in 842.38 seconds. The last repository-wide run on
the same shared manager passed all 239 unchanged files and isolated one Claude
ordering regression; after that exact correction, the full Claude file passes.
Combined current-input evidence covers 240 passing files / 8,651 passing tests
with one file / three tests skipped; current-head CI remains the independent
single-run gate.

Rendered Claude attachment previews and isolated Artifact companions remain
separate later slices. This checkpoint proves the bounded transcript traversal
and destination equality only; it does not claim Artifact-body capture,
attachment-binary completeness, atomicity against a concurrently edited chat,
or official-export reconciliation as an automatic product feature.

## Claude exact-detail structured capture checkpoint

Claude ordinary chats now have a structured-first capture path that does not
scroll or depend on mounted virtual rows. Authenticated read-only observation
identified one exact page-owned request:
`GET /api/organizations/{organizationId}/chat_conversations/{conversationId}`.
The organization UUID is used only as a same-origin routing hint from an exact
already-observed resource, the exact named page hint, or the current-route
verification link. Liska does not read cookies, request-header values, browser
tokens or arbitrary storage and does not retain the organization UUID in the
manifest or canonical archive. The response UUID must match the current route.

Local Claude evidence was kept source-separated. Two classic official-export
batch directories and one richer reader package contain three conversation
arrays: 15 snapshot records, 11 distinct conversations and 326 distinct
messages. Every observed chain is linear with maximum fan-out one, one omitted
root parent and no current-leaf field, so official exports do not prove whether
alternate branches were absent or pruned. Their message content arrays retain
thinking, tool-use, tool-result, image and document families which the measured
web detail response may omit. The web manifest therefore records graph,
messages and branches as `unknown`, assets as `not-attempted`, and the readable
view as `structured-api / partial` rather than borrowing completeness from the
154-message scrolling canary.

The provider normalizer verifies exact raw and manifest hashes, exact route
identity, unique bounded message IDs, deterministic parent/child order, cycles,
current-leaf reachability and one explicitly diagnosed unresolved root parent.
It retains ordered text/reasoning/tool/citation/attachment/unknown blocks with
JSON-pointer provenance, creates metadata-only asset records without fetching
binaries, bounds large inputs and redacts credential and identity aliases from
canonical extensions. A direct-text-only message receives a stable diagnostic
without asserting that hidden richer content existed. Legacy visible Deep
Research remains ahead of structured capture; every request, schema, integrity,
normalization or projection failure returns to the established partial DOM
path. Verified raw+manifest survive post-identity failures, while same-document
navigation cancels the whole operation and releases staged evidence instead of
mixing conversations.

Background archive authority now admits Claude only from an exact lowercase
UUID `/chat/{id}` top-frame tab with an HTTPS same-origin injection document.
Derived HTML remains ChatGPT/DeepSeek-only. After navigation away from the chat,
only aborting an already owned Claude stage is permitted; begin, append, seal,
read and commit remain exact-chat-bound. Raw inline transport keeps the 16 MiB
boundary, canonical/manifest keep 32 MiB and larger eligible artifacts reuse the
existing bounded stage contract.

The exact candidate was built and installed through the rollback-preserving
unpacked-extension installer: 43 files / 1,220,701 bytes, identical source and
installed aggregate SHA-256
`e64ba277090c23e436bf3d349c66531cb5c81bb04c7cf06140225fc5489159a6`.
Rollback `liska-rollback-20261031T081610269Z-c5c3aa4d48e948fb865d964ebf299dd8`
retains the previous installed bytes. One stale browser reload still referenced
an old removed content bundle and failed closed; a second explicit extension
reload plus page reload loaded the current bundle and logged `Sync initiated`,
`Extracted Claude conversation from local session detail`, note generation and
note-write completion.

The installed four-message canary wrote raw 8,159 bytes / SHA-256
`84b4d9efae6fed310dc34b0b5f140be2e0b2067230fb4722584dd6d0f55123fc`,
manifest 1,226 bytes / SHA-256
`643aa3625c94d38fa423c28363d7ca2e2c76fb43ec206013e00691710e394131`,
and canonical 24,175 bytes / SHA-256
`a09acb61ea9be16f28d7aa5544cfcf99c6f65ae68e934c6986d8ebfa92a04341`.
Raw length/hash match the manifest exactly; canonical input hashes the exact
manifest, retains four message nodes, one root and a present current leaf.
Markdown carries `message_count: 4`, `capture_mode: structured-api` and
`capture_completeness: partial`. Downloads and the configured Obsidian vault
contain byte-identical copies of all three companions; their Markdown notes are
also byte-identical at 5,125 bytes / SHA-256
`6f33f5ee68f76daa360159fab4a8bdb40cdf41a3efdf4df2080002bb6e400576`.
No Claude message was sent, no provider setting changed and no attachment byte
was requested.

Focused normalizer, capture, extractor, background authority and destination
checks pass, as do TypeScript, formatting, diff checks and the guarded
production build. Independent review found and closed sensitive alias leakage,
pre-normalization raw-evidence loss, cross-conversation navigation mixing and
post-navigation stage-cleanup authority. A separately overloaded verbose run
of the legacy 168-test autoscroll file timed out after 22 minutes and is not
accepted as a regression verdict. Its 158 completed tests passed; the ten
timeout cases plus related boundary variants pass together as 19/19 in 112.34
seconds, and the first timeout case passes alone in 5.98 seconds. The rest of
the repository passes 243 files / 8,703 tests with one file / three tests
skipped in 122.07 seconds. Combined unique current-input evidence therefore
covers all 245 files / 8,871 tests with three skips, while deliberately avoiding
a false single-run claim for the resource-heavy autoscroll file. Repository CI
remains the independent current-head single-run gate.

## Dots timeout-origin installed canary 2026-11-01

One separately authorized trusted popup canary ran on 2026-11-01 from the
already-selected exact `/dots/{dot~room}` tab. The installed candidate contains
44 files / 1,223,153 bytes; source and installed aggregate SHA-256 are identical:
`fa8e4da267d792aac112c9d05affa004f2094ff0b06caf629ee663870113e156`.
The installed manifest SHA-256 is
`b556fa5df4243344f52385ec6adb9c85030425d3568749364b0837eb51f15289`.
The rollback leaf exists; local absolute paths are intentionally omitted.

The popup returned exactly `background-timed-out`. The nonce fragment was absent
afterward, and no top-level Dots/schema diagnostic file appeared. The code path
returned before diagnostic download, so the absent file is not evidence of a
download failure. No retry was made.

This establishes popup/background messaging, selected-route and nonce admission,
and completion of the marker-update and reload promises. Background accepted no
terminal MAIN state before its polling deadline. Unlike `observer-timed-out`,
this does not establish acceptance of a MAIN hard-deadline error. It proves
neither hook arming nor MAIN execution, endpoint admission, transport kind, a
room response, RequestInit/URL-object/XHR classification or schema capture. It
also does not establish whether background ever accepted ready or pinned a
document.

This consumes the one authorized origin-specific canary with negative schema
evidence. No retry, code, timer, admission, permission or sink change is justified
by this result. If further work is separately authorized, the useful next bounded
value-free diagnostic is whether background ever accepted ready and pinned a
document, not another unchanged canary. Dots transport and raw-adapter authority
remain unproven; ITH-008 records this boundary as E4 and the spent T1 trigger.

## Official export File range-source and browser-harness candidate checkpoint

Branch `codex/official-zip-file-source` starts from merged main `b4033bc` and
closes the missing browser-File boundary in front of the existing official ZIP
core without wiring ZIP into the reconciliation picker. One explicitly supplied
native `File` becomes an anonymous frozen `OfficialZipSource` containing only
`size` and exact `readRange(start, end, signal)`. The adapter accepts no name,
path, MIME or timestamp; validates safe ranges and the existing ZIP32 archive
ceiling; returns independently owned bytes; and maps native errors and caller
abort reasons to fixed content-free codes.

The adapter captures File/Blob/ArrayBuffer/AbortSignal/Promise platform
intrinsics at module initialization. Instance, subclass and later prototype
overrides cannot substitute same-length bytes or leak native failures. Pending
native reads remain handled after a prompt public abort. The explicit trust
boundary is the browser realm at module import; JavaScript cannot attest a realm
already compromised before import.

An opt-in synthetic browser acceptance extension is committed separately from
the production CRX build. Its manifest has no permissions, host permissions,
background worker, content scripts or network authority and uses a deny-by-
default extension CSP. A Node-only independent ZIP32/CRC generator materializes
eight deterministic files: legacy and both sharded layouts, STORE, truncated
raw DEFLATE, trailing data in the final chunk and exactly across the 1 MiB read
boundary, plus a large low-compressibility DEFLATE workload. Original picker
`File` objects are identified only after explicit selection by exact length and
SHA-256, never by filename, MIME or selection order. The runner exposes only
fixed case IDs, PASS/FAIL/INCONCLUSIVE and bounded numeric metrics.

The combined adapter/core/harness suite passes 255 tests. TypeScript, production
build, repository lint with 31 pre-existing warnings and zero errors,
formatting and diff checks pass. Independent review found no material defect and
separately reconciled fixture bytes, hashes, raw-stream boundaries, native
range ownership and privacy. The ordinary production package contains 55
entries / 394,011 bytes, SHA-256
`fe48d0546d45d017685167e57a3424d57787e02baaebc0941df82fb504ce62f7`,
with zero harness, fixture-index or test-result entries.

This checkpoint is not installed-browser acceptance. Loading the separate test
extension, selecting the generated synthetic files through the real OS picker,
observing native DEFLATE exact/truncated/trailing behavior, cancellation,
backpressure and visible-tab responsiveness still require an explicit browser
run. It does not claim real private-export import, production picker wiring,
delivery, archive authenticity/completeness, total-memory bounds or OS read
cancellation.

## Official export ZIP installed-Comet synthetic acceptance — 2026-11-01

The separate zero-permission MV3 harness completed one clean visible run through
the installed Comet OS File picker with overall `PASS`. All eight synthetic
legacy/sharded, STORE, malformed raw-DEFLATE and large-workload cases passed.
Preflight identified eight original files by exact length/SHA-256 in 63.4 ms;
the measured adapter/native phase took 1,341.5 ms; postflight took 36.9 ms and
confirmed all eight selected-file hashes unchanged. Whole-file pre/postflight
hashing is outside the measured adapter phase.

The exact bounded runner metrics were:

- visible timer/animation heartbeat: `PASS [31.3,20.9,250,67,189]` (maximum
  timer/frame gaps in ms, declared gap ceiling in ms, timer/frame counts);
- direct ranges and owned buffers: `PASS [4,170]`;
- native paused consumer and resumed drain:
  `PASS [6,6,6,6,6,2097152,12636993,16777216,8]` (five read-start samples,
  paused payload bytes, compressed payload bytes, resumed expanded bytes,
  retained chunks);
- active abort with no growth: `PASS [0.2,6,6,0,0]` (public abort ms,
  reads at abort/after observation, output growth, late reads);
- synthetic delayed-source pending abort: `PASS [0.2,1,4,4]` (public abort ms,
  delayed starts, native reads before/after observation).

An earlier run was `INCONCLUSIVE` only because the page became hidden after
the user switched away. Code inspection confirmed hidden-state precedence over
timer-gap classification. That run is neither acceptance evidence nor a runtime
failure.

Independent deterministic verification found exactly eight ZIPs, each with full
SHA-256 and length matching `fixture-index.json`; the index SHA-256 is
`34181009c3a575a1f45d4c2da34d02df67e95328a716ad30e12f54be861c61f7`.
The installed-browser gate is complete for this exact Comet picker/native
runtime and synthetic File/range/DEFLATE/backpressure/abort/responsiveness
workload. Production ZIP UI/delivery and separately authorized private official
export acceptance remain open. This does not prove archive authenticity or
completeness, total browser memory bounds, or OS-level read cancellation.

## Ordinary direct XLSX experiment retired unaccepted — 2026-11-01

This is a historical, documentation-only transfer from unmerged
[PR #89](https://github.com/la4ox/liska-threadkeeper/pull/89), branch
`codex/chatgpt-ordinary-xlsx`, at
[candidate head `f6fb659`](https://github.com/la4ox/liska-threadkeeper/commit/f6fb6591e9311932de29394798de42f5738861b7).
The final installed evidence was recorded in
[`a086fe3`](https://github.com/la4ox/liska-threadkeeper/commit/a086fe3af022b67dc2e52e2170677f1a0f961a08).
None of that branch's ordinary-XLSX implementation, validation profile or
source-diagnostic changes is being adopted into main by this evidence entry.
The capability never passed live byte acceptance and is retired unaccepted.

The historical candidate started from a complete 13,118,031-byte raw capture
with one exact ordinary direct XLSX attachment, declared as 12,101 bytes. The
retained whole ledger contained no Library, interpreter/sandbox,
custom-GPT/project or template ownership marker for that asset. Its branch-only
design required exact direct identity and MIME, positive bounded declared size,
whole-ledger uniqueness/owner separation and immediate committed-raw replan.
It proposed one existing active slot after Library text/plain and before ordinary
images, preserving the four-operation, 20-attempt / 128 MiB budgets and no-retry
ownership rather than widening image, Library or interpreter authority.

Only the candidate's runtime-only `ordinary-direct-xlsx` profile required exact
response MIME/declared length and bounded structural ZIP/OOXML admission before
hashing or persistence. Its lazy validator rejected unsafe package paths,
encryption, external relationships, DTD/entities, VBA/XLM and resource excess.
It did not render/calculate cells, inspect worksheet semantics, verify every
unrelated payload CRC or certify workbook safety. These were candidate design
and offline-test claims, not live validation of the retained workbook.

The branch history records independent review closing a legacy-XLSX regression
with the explicit profile and an XML namespace-amplification case with namespace
reuse plus an aggregate work budget. It records 997 affected ChatGPT tests and
a later source-attribution check of 9 files / 1,068 tests, plus TypeScript,
scoped lint, formatting and build checks. Its broader coverage attempt passed
245 files / 9,079 tests with three skips but timed out in six unchanged Claude
autoscroll cases; those six passed together without coverage. The combined
record therefore covered 246 non-skipped files / 9,085 passing tests, not one
all-green coverage invocation. Recorded CI, Code Review and Security Review
were clean at candidate revision `de7a61d`; none of these historical checks is a
current-main test run or a substitute for live XLSX acceptance.

Three installed trusted-export canaries followed on that branch:

1. The normal-mode canary selected one XLSX but stopped before helper dispatch
   with legacy `source-http-error` (the durable dispatch metric was unknown).
   This ambiguous code did not distinguish a source status from source-response
   processing failure. The asset stayed `not-attempted`, with null attempt
   timestamp/path/length/SHA-256, and no XLSX binary or retry.
2. The attribution canary reported `source-http-4xx` before helper dispatch.
   The same null binary evidence and `not-attempted` state remained. This proved
   only a client-error-class response on the separate source request, not
   authentication, absence, expiry, rate limiting or another cause. No retry ran.
3. The final approved canary on 2026-11-01 passed the source gate with HTTP 200
   JSON and completed one known helper dispatch. Its envelope was classified as
   `provider-status-other`; no download candidate was accepted. No binary
   acquisition, expected-length check or structural OOXML validation occurred.
   The asset was `failed` with `attemptedAt` present, exact XLSX MIME only as
   identity metadata, and null path/byte length/SHA-256. No XLSX binary or retry
   occurred. The locally approved 400–499 integer diagnostic did not fire, so
   this neither explained the earlier 4xx nor established a finer envelope cause.

All three historical canaries preserved pairwise byte-identical File/Obsidian
raw, manifest and canonical companions. The final safe aggregate was:

- Raw: 13,118,031 bytes;
  `67ab8b989fbf12944d8d498235445f72d97684bcb1031904108a5c678212405c`.
- Manifest: 17,248 bytes;
  `976594d6c8f6e409a2cf19585ecdea0f759bac0ef38c8f95e499ee74dd29e684`.
- Canonical: 29,340,883 bytes;
  `6a49dff2bc0d33c21edd7d4262a3637b6f9ce0143c6576f5b856cf95e8dd0f1b`.

File also saved an 8,116,627-byte HTML view and its receipt. Both Markdown notes
were saved but differed by the configured presentation transform; Markdown byte
identity is not claimed. Local-only receipts are
`LISKA-XLSX-NORMAL-MODE-20261031`, `LISKA-XLSX-SOURCE-4XX-20261031` and
`LISKA-XLSX-PROVIDER-STATUS-OTHER-20261101`; only safe aggregates are retained here.

The final canary authorization is spent. Intended disposition: merge the
documentation-only evidence PR first, then close #89 unmerged and retain its
branch as historical evidence. No further canary, code change, retry,
provider-envelope diagnostic or transport redesign is authorized by these
results. Any future ordinary direct XLSX work requires a new, separately
authorized evidence plan; this is not an open acceptance step for main.

## Ordinary image destination-integrity candidate — 2026-11-01

Branch `codex/sec-immutable-images` starts from merged main `09dbb18` and
addresses repository-scan finding `csf_f4bdef66eee0e03879dd3d07` / occurrence
`occ_6d8073e1a620a00d37a7797f`. The former ordinary title/index image namespace
could be externally uniquified after Markdown had already selected the old
name, while fresh Obsidian unconditionally replaced an occupied same-named
attachment.

The candidate shares one strict full-SHA-256 planner between ordinary and append
images. Fresh Obsidian uses the existing create-only Local REST API capability,
bounded exact-byte readback, byte-identical reuse and confirmed full
vault-relative Markdown paths. It never overwrites different existing bytes;
unconfirmed images are omitted with the existing nonfatal count warning. File
persists every content-addressed image before Markdown and requires terminal,
current-complete, current-existing and exact requested relative-path evidence.
Collision rename, interruption, deletion, timeout, lookup failure and parser
uncertainty therefore leave no Markdown that falsely claims the image.

The old `imageFileName`, `resolveImagesForObsidian` and `resolveImagesForFile`
exports are removed rather than retained as unsafe dead APIs. Independent
review found and rechecked the fresh Downloads-state/existence and real
200,000-node parser-budget seams; no material finding remains under the explicit
cooperative-browser boundary. The absolute Downloads root remains browser-owned
and opaque, and Downloads evidence is not byte readback, atomic multi-file
commit or a permanence guarantee.

The final affected matrix passes 9 test files / 574 tests. TypeScript and the
production build, targeted ESLint, focused Prettier and diff checks also pass.

The implementation is offline-verified but is not yet committed, published,
CI-reviewed, installed, or live-accepted. The exact Cloud occurrence remains
open until merge ancestry and current-main evidence are established.

## Ordinary image destination-integrity merge result — 2026-11-01

PR 96 merged the reviewed source head `f1266ad` into `main` as `dd240ab`.
Fetched `origin/main` contains that exact head as an ancestor. GitHub CI passed
248 test files with one file skipped and 9,079 tests with five skips; the
production package built successfully. Exact-head Code Review and Security
Review completed with no findings.

The repository-scan occurrence `occ_6d8073e1a620a00d37a7797f` remains `New`
administratively. Its repository-finding record has no commit detail or version,
so the connector's commit-finding close operation cannot accept it. The web
detail exposed View scan/Fix with Codex but no status mutation. No replacement
scan, duplicate fix PR or fictitious closure was created. Source remediation is
merged; installed File/Obsidian acceptance remains a separate live gate.

## Security Cloud repository-scan static triage — 2026-11-01

All nine records remaining after the ordinary-image fix were re-read against
current `main` `dd240ab`, with no repository `SECURITY.md` policy present. Eight
claims remain statically confirmed and one is superseded by current code. The
confirmed exploitability queue is:

1. page-realm mutable primordials can substitute ChatGPT opaque replay state;
2. provider DOM/CSS can redress the trusted in-page export control;
3. ChatGPT and DeepSeek privacy-diagnostic deduplication is quadratic;
4. nested ChatGPT content normalization has an uncontrolled recursive walk;
5. provider Markdown/image processing permits superlinear pre-limit work;
6. DeepSeek navigation can mix structured evidence from chat A with DOM fallback B;
7. build comparison extracts and reads an untrusted release ZIP without budgets;
8. normalized default ports 80/443 bypass the declared Obsidian minimum port.

The prior low Obsidian-response buffering claim is not actionable on this main:
PR 92 routes ordinary text, binary and directory reads through bounded streaming
and rejects redirects. The ranking is static evidence, not runtime exploitation
or exhaustive new discovery. ITH-009 already owns the provider-DOM UI redesign;
the other confirmed records remain separate fix slices rather than one broad PR.

## Linear privacy diagnostics candidate — 2026-11-01

Branch `codex/sec-linear-privacy-diagnostics` starts at merged main `dd240ab`
and addresses repository finding `csf_238ec3b8127a895cabcda3a7` / occurrence
`occ_0b55bd216944b6ba5eeae57e`. Both provider normalizers formerly scanned the
complete prior redaction array for every new diagnostic. A deterministic
pre-fix reproducer observed 4,032,008 numeric historical-row reads for 2,000
unique keys and 16,064,008 for 4,000.

Each recorder now keeps its ordered diagnostic array as the only serialized
source and uses a private array-keyed WeakMap/Set membership sidecar. ChatGPT
keys exact JSON tuples of code and pointer; DeepSeek retains its pointer-only
contract. Existing arrays are seeded once, replacement/cloned/shared arrays
receive their own index, and duplicate calls still perform sanitation and local
redacted-state callbacks. A partially completed Proxy `push` is reconciled from
only its attempted own data slot before the original error is rethrown, so a
retry preserves the first row without a rescan.

The deterministic regression now stays within 16 historical-row reads at both
input sizes. Complete legitimate ChatGPT and DeepSeek archive JSON hashes remain
byte-identical to the pre-patch outputs. Five affected normalizer/inventory
suites pass 354 tests; TypeScript, the production build, targeted lint,
formatting and diff checks pass. Independent review found the partial-push seam
and rechecked its fix; no other material finding remains in this candidate. It
is not yet committed, published or CI-reviewed.

## Canonical-derived text installed acceptance checkpoint — 2026-11-04

Branch `codex/derived-export-formats-v1` implements the first new presentation
format from ADR-047: a default-off, canonical-derived `liska-text/1` reading
view for current or explicitly selected single-branch ChatGPT/DeepSeek File
captures. It renders deterministic UTF-8 `index.txt` from independently
validated canonical meaning, never from compatibility Markdown, and writes a
separate `liska-derived-text-output-receipt/1` only after the browser confirms
the exact final path, byte length and digest. Raw, manifest, canonical,
Markdown and HTML contracts remain unchanged; all-branches, Clipboard,
Obsidian text, Claude/DOM fallback, preview selection, PDF, DOCX and image are
outside this slice.

Independent review found and the implementation closed two P2 seams: unframed
provider text could impersonate structural roles, and an unknown delivery state
was described as a confirmed failure. Every provider-controlled physical line
is now visibly framed, while confirmed, unknown and not-dispatched outcomes stay
distinct. The installed smoke then exposed one real transport omission:
offscreen Blob URLs admitted JSON and HTML but rejected exact `text/plain`.
The allowlist now admits only exact `text/plain`; parameterized, case-variant,
image and script types remain rejected, with an actual derived-text artifact
regression covering bytes, Blob type and revocation.

The final complete suite passed 266 test files and 9,605 tests, with one file
and three tests skipped and zero failures. Production build, TypeScript,
formatting and lint passed; lint retained 55 existing warnings. The verified
installed package contained 45 files, 1,299,373 bytes and source/installed
SHA-256 `e87f904f5c0e28856bc367e2e668cdc1d7f0838441e395a35ff81134c3228550`.

One trusted installed-Comet File capture persisted the ordinary archive trio,
Markdown, canonical-derived HTML, a 46,165-byte `index.txt` and its 518-byte
receipt. The text contained 822 lines with 821 LF and zero CRLF separators, 311
framed source lines and 40 message boundaries. Actual artifact length/digest
matched the receipt, and the receipt's source digest matched the exact canonical
artifact. This is content-free acceptance evidence; no title, message body,
conversation identifier, local path or provider URL is recorded here.

The smoke-only destination change was rolled back through the real authorized
popup. Obsidian and File are enabled, Clipboard and append remain disabled, and
the UI confirmed `Settings saved successfully!`. Canonical text remains enabled
as the user's explicit choice. Conversation-to-image is not an active format:
an ordinary screenshot covers the current visual-snapshot need.

## Canonical-derived text current-head review fix — 2026-11-04

PR 109's first reviewed head `1f5af3a` passed Code Review but exposed one P2 in
Security Review and one CI-only coverage failure. The renderer's byte ceilings
bounded final output size but not the number of retained array fragments:
newline-dense source could create two entries per separator before the final
join. CI otherwise passed every test and failed only because global statement
coverage was 94.79% against the unchanged 95% threshold.

The follow-up candidate keeps the exact `liska-text/1` output and all existing
source, character and UTF-8 byte ceilings. `TextRenderer.emit()` now ignores
empty fragments after accounting and coalesces nonempty fragments through a
bounded 8,192-character pending buffer into coarse chunks. The final text flush
preserves empty/trailing physical lines and CRLF, CR, LF, U+2028 and U+2029
normalization without a new line rejection contract or Markdown dependency.
Five deterministic 25,000-separator cases verify exact output and cap every
observed join receiver at 8,192 elements; no large-memory runtime reproducer was
performed.

Meaningful contract coverage now includes absent/empty metadata, hidden and
non-user messages, every public renderer limit, invalid/trap-bearing transport
envelopes, canonical identity drift, cleanup deferral and the real partial
delivery where TXT is confirmed but its receipt is not. The complete local CI
test step passes 266 files and 9,719 tests, with one file and three tests skipped.
Coverage passes at 95% statements (`27,157 / 28,585`), 91.75% branches, 98.09%
functions and 97.28% lines. Lint passes with the same 55 existing warnings;
formatting and `build:zip` pass. Exact-current-head GitHub CI, Code Review and
Security Review remain required before merge.

## Canonical-derived text merge result — 2026-11-04

PR 109 merged reviewed head `8fc4a3f` into `main` as merge commit `65b8d59`.
Fetched `origin/main` contains that exact head as an ancestor. Current-head CI
passed; Code Review and Security Review completed without findings, and the one
earlier allocation-amplification thread was answered and resolved. The merged
CI restored the unchanged statement threshold after meaningful boundary tests;
no threshold, exclusion or archive/output contract was weakened.

## Selected-preview capture seam candidate — 2026-11-04

Branch `codex/export-preview-selection-v1` begins at merged main `65b8d59`.
ADR-048 records the next product boundary: canonical remains one complete
append-only graph, while a selected reading view binds its exact digest, one
branch target, ordered message IDs and one reading profile. It never rewrites a
canonical graph or silently attaches raw/manifest/canonical sidecars.

The first preliminary candidate is behavior-preserving only. Existing ChatGPT
branch-mode selection, extraction toast/settings application, DeepSeek identity
snapshot and the original extraction promise now pass through one synchronous
`startConversationCapture` seam. A callback preserves the exact historical
diagnostic-stage transition immediately before `extract()`; no async boundary,
output preflight, cancellation/navigation check, failed-evidence path,
attachment acquisition or persistence ordering changed.

Stage-cleanup helpers remain separate intentionally: stopped extraction,
changed DeepSeek identity and partial persistence use different predicates,
source gates and ownership of unclaimed staged artifacts. The focused capture,
attachment, derived-output and stage-ownership matrix passes 190 tests across
eight files; TypeScript, production build, scoped lint/format and diff checks
pass. The candidate adds no preview UI, capture-only authority or new provider
capability yet.

## Selected-preview capture seam merge result — 2026-11-04

PR 110 merged reviewed head `8533873` into `main` as merge commit `542822c`.
Fetched `origin/main` contains that exact head as an ancestor. Current-head CI,
Code Review and Security Review completed without findings. The merged seam is
behavior-preserving: existing ChatGPT/DeepSeek capture, diagnostics, attachment
and persistence ordering remain unchanged, while later preview work receives one
named synchronous capture boundary.

## Extension-owned Text preview installed checkpoint — 2026-11-04

Branch `codex/text-preview-selection-v1` begins at merged main `542822c` and
implements the first ADR-048 vertical. `liska-presentation-selection/1` binds an
exact canonical digest, one branch target, ordered unique canonical message IDs
and one reading profile. Detached `liska-text-preview/1` retains only bounded
canonical-derived rows needed for local inspection. Neither object is a reduced
canonical archive; raw, manifest, canonical, assets, provider authority and
destination settings do not enter the page.

The trusted popup can open ChatGPT current/selected and DeepSeek current Text
preview. One in-memory controller binds popup, source and preview identities,
separates pending/capture/delivery/page leases, permits only the exact temporary
capture-stage action set, and transfers a payload once before exact ACK. Search
filters only presented rows. Initial selection is empty; checkbox, inclusive
range and Select all resolve to an immutable ordered ID selection. Copy and
Download are separate explicit actions and no ordinary archive/output sink is
reachable from the preview capability.

The first installed attempts exposed a Comet-specific navigation edge. Comet
aliases the extension page as `comet-extension://`, while `tabs.update()` may
return the prior ChatGPT URL before the requested local navigation commits.
Liska now accepts only the explicit Chrome/Comet scheme alias with exact
extension ID/path/UUID query, treats the update response as tab/window identity
only, and waits at most five seconds for a completed exact read-back before
contacting the source. Failure stages are fixed and value-free; no native error,
URL or conversation detail crosses into the popup, and no uncertain start is
retried.

The installed live candidate contained 53 files / 1,359,439 bytes with matching
source/installed aggregate SHA-256
`cf0bef867086399aeaaa1ad748ebfc4bc76a8ae92b24b569090f209bc94ffc7f`.
One current ChatGPT branch opened as 40 rows with zero initially selected.
Selecting one row enabled local actions; filtering to assistant showed 32 rows
and retained one selected row hidden by the filter. Clear reduced the page to
zero rows and disabled outputs; the cleared window was then closed. No Copy,
Download, archive write or settings change was performed. This is a content-free
installed-current-branch checkpoint, not selected-branch or later-format proof.

Independent functional review found one lifecycle P2 before commit: Clear
invalidated a still-open page against its absolute 15-minute lease, and a later
window close did not shorten that already-invalidated deadline. Four repeated
Clear/close cycles could therefore occupy every preview slot. Every closed page
now narrows its existing deadline to the 30-second terminal window even after a
prior invalidation. The exact-boundary regression observes the invalidated lease
at 29,999 ms, its removal at 30,000 ms and a successful fresh start afterward;
the re-review is clean.

The final complete coverage run passed 278 test files and 10,037 tests, with one
file and three tests skipped and zero failures. Statements are 95.12%
(`28,572 / 30,036`), branches 91.87%, functions 98.25% and lines 97.35%.
Installed live coverage remains deliberately scoped: current ChatGPT selection,
filtering and Clear are confirmed; selected ChatGPT, DeepSeek and actual
Clipboard/File actions remain later live evidence rather than inferred claims.

After the reviewed lifecycle fix and localized value-free failure messages, the
final candidate was rebuilt and installed as 53 files / 1,361,409 bytes with
matching source/installed aggregate SHA-256
`5fcd2c409dbc24848fcedd1ed6d248d56808cd79d4e0ef1eb3b65ff554e3af18`
and manifest SHA-256
`d46a0aeb0458e02b24e431afd9d3ea14e9197f654f13f153f78f11c77dc507f5`.
Rollback `liska-rollback-20261104T025904092Z-aa077acd262145fa8cf571ed6cfaf3c0`
is retained. Only Liska and the existing test ChatGPT tab were reloaded; no
browser restart or destination write occurred.

## Selected-preview merge result — 2026-11-04

PR 111 merged reviewed head `b669cc8` into `main` as merge commit `43eac55`.
Fetched `origin/main` contains the exact reviewed head as an ancestor. CI, Code
Review and Security Review completed on that head without findings or unresolved
threads. The merged page therefore establishes the Text selection/session
boundary before richer formats are added.

## Selected Text/Markdown/HTML preview candidate — 2026-11-04

Branch `codex/selected-html-markdown-preview-v1` begins at merged main `43eac55`.
It adds strict frozen `liska-presentation-preview/1` and
`liska-selected-presentation/1` contracts without extending or renaming the
legacy Text `/1` schema. Canonical remains the single semantic archive. During
authorized capture, Liska prepares ordered self-contained Text, Markdown and
HTML bodies plus finite diagnostics, then releases canonical/capture stages
before the existing one-shot page transfer. The projection retains no graph,
canonical messages, source references/extensions, raw/provider facts, asset
IDs/bindings/bytes/paths or destination settings.

The combined projection ceilings remain 5,000 rows, 1 Mi UTF-16 characters per
row, 64 Ki title, 8 Mi aggregate characters and 12 Mi serialized UTF-8 bytes.
Selected output has its own atomic 8 Mi character / 12 Mi byte cap. HTML and
Markdown share preparation-wide parser/source/work accounting, so per-row
generation cannot multiply the admitted work. HTML reuses canonical block
semantics with no asset bindings and a no-network CSP. Markdown derives from
typed blocks, resolves references locally, keeps provider HTML inert and honors
the captured default-on inert tagged-code setting. Strict adoption rejects raw
HTML, images/references/definitions, unsafe links and unfinished physical
fences in wire Markdown.

The popup/page now say `Selected reading preview`. Cards and search still use
only bounded `presentedText`; one native Text/Markdown/HTML selector changes no
selection. Format and ordered IDs are frozen synchronously before the first
lease/output await. Copy always writes source text. Download derives Blob MIME,
extension, filename and bytes from the frozen artifact and retains the prior
exact-ID terminal/read-back, cleanup and no-retry behavior. HTML source is never
inserted into the extension DOM.

Independent functional review found three Markdown fidelity seams before live
acceptance. Entity-looking ampersands in safe URLs could reparse as Unicode;
four-space/mixed-tab/CR-boundary literal text could become escaped indented
code; and ASCII-space-padded NBSP inline code could lose its boundary spaces.
Destination entity escaping, indentation-sensitive literal fencing and the
ASCII-space-specific padding rule close them. Round-trip regressions cover
inline/reference/citation URLs plus Text/quote/citation and whitespace variants;
the final re-review was `ready`. The first PR code review then found one adjacent
emphasis collision: normalizing every parsed `_` delimiter to `*` could merge
neighboring emphasis/strong nodes and introduce literal punctuation. The source
renderer now retains only the parser-validated original `*` or `_` delimiter for
each emphasis/strong node while continuing to rebuild and sanitize its children.
Where decoded text would make an adjacent underscore delimiter intraword, only
that visible boundary code point is emitted as a numeric reference; visible text
and parsed structure remain unchanged. Symmetric, mixed-weight, nested and
character-reference AST round-trip regressions cover that boundary. Independent
re-review is `ready`, including 1,936 additional parser combinations.

A later code-review pass found two further round-trip boundaries. Character
references that decode to leading/trailing whitespace inside emphasis or strong
now remain numeric references at only that delimiter edge. Ordered and unordered
lists retain their parser-validated source delimiter, so adjacent `1.` / `1)`
procedures or `-` / `+` lists cannot merge. Empty list items accept a physical
LF, CR or CRLF after the marker. Focused coverage includes ordinary, nested and
quoted lists; independent re-review checked 45 additional list sources / 60 list
nodes and is `ready`.

The next code-review pass found two remaining structural families. Fenced code
now always receives a separate closing-fence line, with a CRLF separator after a
terminal CR so LF, CR and CRLF payload endings retain their parsed value.
Markdown text newlines inside headings are recursively emitted as numeric
references, while real `break` nodes remain physical and use setext h1/h2.
Boundary whitespace beside heading edges or breaks is protected without changing
visible text. Quote and list container prefixes now follow every physical LF,
CR or CRLF, preserving nested quote/list/fence structure. Focused regressions
cover root and nested containers, soft/hard heading breaks and CR-only payloads;
independent re-review checked 120 additional EOL/nesting combinations and is
`ready`.

The following code-review pass exposed two parser-level seams outside headings.
Every non-space Unicode whitespace character in Markdown text is now an
identity-safe numeric reference, preventing decoded tabs/newlines from becoming
code blocks or paragraph boundaries; paragraph-edge ordinary spaces receive one
boundary reference. Boundary references beside either `*` or `_` emphasis use a
guard matching the installed CommonMark decoder: C0/DEL/C1 controls, surrogates
and Unicode noncharacters stay raw whenever a numeric reference would corrupt
them to `U+FFFD`. Thematic breaks retain their parser-validated source marker
(`*`, `_` or `-`), so they cannot collide with an enclosing list bullet.
Focused middle/start/end whitespace and list-marker regressions pass; exhaustive
decoder-range comparison plus 4,350 extra emphasis/strong combinations found no
remaining mismatch, and independent re-review is `ready`.

A final code-review pass found two block-structure edges. Markdown HTML nodes now
use the same whitespace-safe literal renderer, so blank lines, indentation and
setext-looking text remain inert rather than becoming code or headings. Ordered
lists emit their exact bounded start only for the first item and use marker `1`
for later items; this preserves CommonMark's nine-digit marker limit without
changing displayed numbering, item count or nesting. Focused regressions and
independent re-review are `ready`.

The first security review found one distinct P2: literal provider/user `$` and
`$$` text could become active Obsidian math even though the canonical block did
not distinguish trusted math. `markdownLiteral()` now backslash-escapes dollar
delimiters on every literal path. Inline and fenced code retain their original
dollar bytes. A focused regression proves both halves.

The pre-review installed candidate contains 52 files / 1,384,752 bytes with
matching source/installed aggregate SHA-256
`548cc9f7964ae397a44d51df5db5f2762c2d9ee5a9240ccadfb0523055b90fd6`
and manifest SHA-256
`eb64ed09b3e09b1a1525dc1c625fe6c140bde4af5bd5c2f2ca91fcab2720d631`.
Rollback `liska-rollback-20261104T040953407Z-c84cfb160eca43a19d7b2575b3b22ead`
is retained. One current ChatGPT branch produced 40 rows and zero initial
selection. Selecting one short user row and changing format preserved the same
selection. Markdown clipboard completed with 817 UTF-8 bytes / SHA-256
`a8b392a9dd9fd7a01cd9f0a88c984951e8ee026bffa6e2b80bff4c9d18ed09fe`,
the selected-view header and `1 of 40` provenance.

HTML Save As exceeded the browser-observation deadline and remained honestly
`unknown`; Liska issued no retry. Completing that same already-open native dialog
later produced `liska-selected-reading-live-test.html`, independently verified
as 2,412 UTF-8 bytes / SHA-256
`dd06d989f031268f2f83c883a18d4cbf1d75540725b0bc861bf8a4e99e76166c`,
with DOCTYPE, CSP, one article, `1 of 40` provenance and no script tag. Physical
file existence does not retroactively turn the browser receipt into success.
No archive output or settings changed. Selected-branch ChatGPT, DeepSeek and a
browser-observed terminal-success Save As remain later live evidence; PDF and
DOCX are still separate renderer slices.

The final complete coverage run passes 279 test files and 10,190 tests, with one
file and three tests skipped and zero failures. Statements are 95.09%
(`29,173 / 30,679`), branches 91.78%, functions 98.29% and lines 97.34%.
Full lint passes with zero errors and 55 existing warnings; format, production
build/package, diff checks and the nine-thread/37-relation idea-thread validator
pass.

## Exact CI architecture repair candidate — 2026-11-04

Every published preview head initially failed Linux CI on the architecture
fitness rule with `Cycle detected: lib -> archive -> lib`. The local Windows
suite had reported green because the broad `**/subsystem/**` globs matched zero
files beneath the hidden `/.codex/` worktree ancestor; cycle detection therefore
passed vacuously.

Pure byte-size, Markdown work-budget and inert-code-block helpers now live in a
neutral `src/shared` subsystem. Existing `src/lib` paths remain compatibility
re-exports, `MAX_CONTENT_SIZE` is re-exported from one shared definition, and
archive presentation imports shared helpers directly. This removes the reverse
`archive -> lib` edge without changing exports, function/class identity or the
32 MiB limit.

The cycle fitness rule now uses project-root-anchored absolute globs, includes a
`shared` slice and inspects the exact slices resolved by the pinned ts-archunit
`assignedFrom()` matcher. Every one of the seven declared subsystems must contain
at least one file before cycle evaluation can pass. Restoring the old hidden-path
globs makes the non-vacuity assertion fail. The focused cycle test passes 2/2,
the full architecture directory passes 44 files / 1,576 tests, the shared/facade
matrix passes 485 tests, and the complete current-input coverage run above is
green with the real cycle rule active.

## Selected Text/Markdown/HTML preview merge result — 2026-11-04

PR 112 merged exact reviewed head `2b4db7a` into `main` as merge commit
`b06f542`. Fetched `origin/main` contains that reviewed head as an ancestor.
Current-head CI, Code Review and Security Review completed without unresolved
findings. The merge includes the neutral shared-helper extraction and the
non-vacuous root-anchored cycle fitness rule above; no archive, destination or
selected-presentation contract was weakened to make CI pass.

The final merged build was installed in the stable Comet target as 54 files /
1,388,348 bytes with matching source/installed aggregate SHA-256
`2494a616cb5651f2c30da584873f177077f15dfb1ce54c0a52715d87946e3743`
and manifest SHA-256
`acb2c0e15490640a8e2dc91f66077eb3c94f875c900012d7ffea14a04068d229`.
Rollback `liska-rollback-20261104T101753141Z-e3f136801aaf4893a6cc9af9f59dd029`
is retained. Reloading the exact installed extension exposed `Selected reading
preview` and the Text/Markdown/HTML help on a known ChatGPT page; the temporary
verification tab was then closed and user tabs were preserved.

## Selected DOCX preview candidate — 2026-11-04

Branch `codex/selected-pdf-docx-v1` begins at merged main `b06f542`, but this
slice is deliberately DOCX-only. The page snapshots the adopted detached
preview and ordered selection before the first await, sends only selected safe
HTML bodies, roles, title and independent limits to a one-shot module worker,
and receives exact binary bytes plus a render receipt. The action is a separate
`Download .docx`; it does not enter the Text/Markdown/HTML selector, Copy,
Obsidian, archive companions, attachment acquisition, all-branches delivery or
remote conversion. PDF remains a later independent renderer.

The pinned runtime is `docx@9.15.2`. Independent refusal ceilings are 1,000
rows, 1 Mi UTF-16 HTML characters, 50,000 tokens, depth 64, list depth 8,
10,000 blocks, 30,000 runs, 256 numbering definitions, 8 MiB output and a
30-second packing-plus-hashing lifetime. The iterative grammar maps headings,
paragraphs, editable runs, native lists, quotes, code and placeholders; links
are literalized. `liska-docx-render-receipt/1` binds canonical/profile/selection
identity, counts and diagnostics to exact output length and SHA-256 without
claiming delivery. The page adds the exact browser download ID/outcome and omits
the private branch target from the displayed receipt. Clear, close, expiry and
lease loss abort owned work; an unknown outcome is never retried.

Focused current-input verification passes 12 files / 230 tests. The complete
coverage run passes 283 files and 10,250 tests, with one file and three tests
skipped and zero failures. Statements are 95.10% (`29,655 / 31,180`), branches
91.76%, functions 98.30% and lines 97.36%. Full lint has zero errors and the
unchanged 55 warnings; format and diff checks pass. Production build/package
creates one isolated 229,135-byte DOCX worker, keeps the service worker free of
the DOCX runtime, and includes byte-identical third-party notices in `dist` and
the ZIP. The final current-input 515,330-byte candidate ZIP has SHA-256
`d789c3644cb568407e15ca63525730fe125111bdccad24bcf15a944dc915a66f`.
All nine idea threads validate with 37 relations. Independent functional review
is `ready` with no actionable findings.

Automated tests parse generated OOXML ZIP/XML and verify editable runs, native
numbering, whitespace, placeholders, aggregate limits, worker lifecycle and
exact SHA-256; this is stronger than checking only the `PK` signature. It is not
installed acceptance. Remaining gates are one installed Comet download, an
independent physical-file hash, and Microsoft Word open without a repair prompt
followed by edit/save/reopen. Google Docs/LibreOffice, PDF behavior and broader
provider live coverage are not inferred.

The current candidate was then installed into the stable Comet target as 56
files / 1,631,046 bytes with matching source/installed aggregate SHA-256
`14cc8a04b77e63010673842f33eecafebc6d3f3ad4a5b62bf0d6c38ab58eaa6c`
and manifest SHA-256
`5c8c79bd549ed23b98fb12bbf078fccc5523fbd16eaa67990ede0bff8091d177`.
Rollback `liska-rollback-20261104T112828270Z-06ac666b086a414aa44dbe3a3f082acf`
is retained. Reloaded Comet reports the service worker active and the popup
exposes the new local-DOCX wording. CUA started the preview flow and observed
its bounded ChatGPT marker capture, but Comet did not expose the separate
unfocused preview popup as a targetable window. No DOCX download or archive
action ran, so the three live gates above remain open rather than inferred.

## Selected DOCX installed download and Word-open checkpoint — 2026-11-04

The separate preview popup was recoverable through the native Windows window
inventory after `Alt+Tab`; no fallback capture or approximate desktop click was
needed. The installed current-branch preview adopted 48 rows with zero initial
selection. Selecting the first user row enabled only the explicit reading-view
actions. `Download .docx` completed once with no retry and reported 9,934 bytes /
SHA-256
`6c8d94283d8df0d1c4e01fdfadbe2c3afd769dce0922dff810aff037671323a5`.

The physical file at the configured Downloads location independently matches
both facts. Its OOXML container has 17 entries including content types,
`word/document.xml`, native numbering and core properties. Microsoft Word opened
that exact file in Protected View without a repair warning and rendered one
editable page with the expected title, explicit selected-view disclaimer, role
heading and source text. Protected View is a user-controlled security prompt;
CUA did not bypass it. Edit/save/reopen therefore remains the only open DOCX
live gate. The two earlier unfocused preview windows are expired empty surfaces,
not additional captures or downloads.

## Selected DOCX Word round-trip acceptance — 2026-11-04

After the user explicitly left Protected View, a separate QA copy exercised the
installed Microsoft Word engine without changing the receipt-bound original.
Word opened the copy read-write, inserted one temporary character, observed the
edit, deleted it, proved exact text restoration before save, saved, closed and
reopened read-only with identical text. The reopened document remained one page.
The 15,736-byte round-trip copy has SHA-256
`a6eca861e28c2c09b22a98c1e033ea47eead80078e3502e72998be47e0eee459`;
the original remains 9,934 bytes with its receipt-matching digest.

The dependency bundle exposes Python and Poppler but no bundled LibreOffice.
The current Windows document workflow explicitly permits the verified system
`C:\Program Files\LibreOffice\program\soffice.exe` when `render_docx.py`
discovers LibreOffice through `PATH`. Rerunning the canonical renderer with that
exact system executable plus bundled Python/Poppler produced one 51,408-byte
page PNG. A localized LibreOffice stdout reader raised one non-terminal UTF-8
decode exception, but conversion completed and the page artifact is valid.
Full-page inspection found the expected title, disclaimer, role heading and
source text with no clipping, overlap, missing glyphs or broken spacing. An
earlier Word-export/Poppler fallback produced the same clean one-page layout and
is supplementary evidence, not the canonical renderer claim. Temporary
PDF/PNGs and helper scripts were removed; only the exact download and the
explicit Word-round-trip DOCX remain in Downloads.

This closes the DOCX-only renderer slice. It proves one current system
LibreOffice render, not Google Docs or broad LibreOffice-version compatibility,
and grants no PDF renderer, provider, archive, attachment or destination
authority. PDF remains the next separate renderer slice.

## Selected DOCX merge result — 2026-11-04

PR 113 merged exact reviewed head `aec769f` into `main` as merge commit
`8983929`. Current-head CI, Code Review and Security Review completed without
findings or unresolved threads; GitHub reported the PR mergeable and clean.
Fetched `origin/main` has parents `b06f542` and the exact reviewed head, and
`git merge-base --is-ancestor` returned success. The next branch therefore
starts from the merged DOCX boundary rather than carrying an unreviewed local
candidate forward.

## Selected PDF packaged candidate — 2026-11-04

Branch `codex/selected-pdf-v1` starts from merged DOCX main `8983929`. ADR-049
defines PDF as a separate explicit download-only renderer over the adopted
frozen selected projection. It does not enter the Text/Markdown/HTML selector,
reuse DOCX bytes, call browser print or gain provider, archive, attachment,
Obsidian, all-branches or network authority.

The candidate pins `pdfmake@0.3.13` in a one-shot module worker. Independent
lowering-only maxima are 100 rows, 1 Mi UTF-16 HTML characters, 150,000 decoded
code points, 50,000 tokens, depth 16, list depth 8, 10,000 layout nodes, 5,000
blocks, 15,000 runs, 16 code points per atomic emoji grapheme, 20,000 code
points per pre block, 4,000 per pre line, 100 A4 pages, 8 MiB exact output and a
20-second layout/pack/hash lifetime. Every refusal is atomic; there is no
truncation, Text fallback, recapture or retry.

The four exact pdfmake Roboto faces cover the tested Latin/Cyrillic intersection.
One pinned Google Fonts `NotoEmoji[wght].ttf` from commit `023eedd` is embedded
inline at 1,982,596 bytes / SHA-256
`de6c18832938afc99caf132b39d6a30a19bac7f2e812e28db2535b4608d27551`.
Exact cmap routing accepts tested `♥`, `❤️`, `🦊`, family ZWJ and flag clusters;
unsupported CJK refuses instead of producing tofu. An attempted WOFF2 path was
rejected after real family/flag subset encoding failed inside fontkit. The TTF
path parses the full strings without NUL. Ordinary Roboto long tokens remain
inside fixed A4 margins; atomic emoji clusters use normal no-wrap and reject
above 16 code points.

The PDF core owns PDF-specific schemas, selection/input/font/layout hashes,
effective limits, page/count/diagnostic evidence and exact output bytes/SHA-256
without a delivery claim. The page adds a separate trusted `Download .pdf`, two
lease gates, shared output lock, abort/epoch handling and a branch-target-free
display receipt while preserving DOCX and textual behavior.

Focused current-input verification passes 17 files / 310 tests. PDF.js and
fontkit independently confirm pages, selectable text and embedded fonts; the
core also proves deterministic bytes, pagination, long-token bounds, missing
glyphs, every work/result ceiling, cancellation/deadline through hashing,
stale/malformed replies and one-shot transfer. Full lint has zero errors and the
unchanged 55 warnings; the full coverage run passes 288 files / 10,331 tests
with one file and three tests intentionally skipped (95.14% statements, 97.38%
lines). Format, TypeScript, package and the existing service-worker runtime
guard pass. Production Vite emits one isolated 4,290,174-byte PDF
worker / SHA-256
`5ec98d33267395003d87d554cfcb770d4d68919e76343ca2d6dc31e6302c9e81`.
The prebuilt pdfmake closure retains dormant URLResolver/FileSaver, open/print
and guarded global-discovery helpers, including `fetch`, XHR,
`window`/`document` and `Function` references. The fixed renderer supplies no
resource URLs, installs a deny-all URL policy before layout, invokes only
`getBuffer()` and runs in the DOM-less one-shot worker; a direct regression test
proves that successful rendering never invokes `fetch`. This is a
reachability/effect boundary, not a claim that the third-party closure lacks
those primitives. `importScripts` and WebAssembly are absent, and the
service-worker closure remains unchanged. The final 2,751,213-byte candidate
ZIP has SHA-256
`0fcb305f369a47d5d654b3c935c7b1104c7e4db6a5b34375f1153e47cc468a50`.
Its 25,066-byte `THIRD_PARTY_NOTICES.txt` is byte-identical to the reconciled
source notice (SHA-256
`d5631ad5ebba31298d87a1eb5b1bef95d5450e5dd47465bfa9531dc13a24bb12`);
production dependency audit reports zero vulnerabilities.

A synthetic representative PDF parsed as four A4 pages. Raster inspection of
every page confirmed continuous line numbering across page boundaries, visible
Cyrillic/heart/fox glyphs, rich runs, lists, quote, code and placeholder output,
with no clipping, overlap, tofu, missing content or accidental blank page.
Temporary PDF/PNG/test artifacts were removed.

Installed Comet then loaded the exact stable-target build after an extension-only
reload and page refresh. Selecting one short real ChatGPT message produced
`D:\Downloads\Название канала-selection.pdf`; the browser receipt and independent
physical file both reported 13,735 bytes / SHA-256
`3a969e796c1b0ce8fe6b29eb64a4a531231c0b0346c96b3a7ab724bb430902d9`.
Comet's PDF viewer completed one A4 page and visibly rendered the title,
authority disclaimer, Cyrillic text and heart glyph. A second identical render
opened `Название канала-selection (1).pdf` in Save As; cancelling with Escape
reported `PDF download failed. Nothing was retried.` and no second physical file
existed. Installed worker/CSP execution, exact delivery, visible open and
cancel-without-retry gates therefore pass for the bounded PDF slice.

## Read-only snapshot catalog installed acceptance — 2026-11-04

Branch `codex/snapshot-catalog-v1` starts from merged PDF main `3288eea` and
implements ADR-050's first backup-foundation slice. A dedicated private page
accepts one trusted directory selection, snapshots metadata for every selected
file and reads bodies only for exact lowercase `manifest.json`. It has no
provider capture, network, settings/storage, runtime messaging, Obsidian,
source-file write or mutation path. Its deterministic catalog records manifest
validity, declared completeness, metadata-only artifact/asset/canonical
presence, provider/capture identity, occurrence/conflict facts and fixed issues;
it does not export locators, titles, messages, endpoints, URLs, source pointers
or free-form warnings.

The page lowers the pure core boundary to 4,096 files, 128 manifests, 256 KiB
per manifest, 8 MiB manifest bytes, 512-character paths, 8 TiB selected metadata
and 1 MiB JSON. The core independently validates/detaches plain own data and
native bytes, strict-parses duplicate/unsafe-key-free JSON, isolates the trusted
hash capability, namespaces provider identities, preserves duplicate occurrence
counts and capture conflicts, and revalidates exact selected-file/aggregate
invariants before encoding. The existing exact-byte snapshot analyzer remains
unchanged.

Current automated evidence passes 77 core catalog tests / 219 adjacent archive
tests, a current integrated 173-test catalog/page/architecture subset and the
full repository run: 295 files / 10,500 tests passed with one file / three tests
intentionally skipped (95.06% statements, 97.35% lines). Full lint has zero
errors and the unchanged 55 warnings; format, TypeScript, Idea-Threads
validation, production build, private-page capability checker and service-worker
runtime guard pass. The final 2,770,516-byte candidate ZIP has SHA-256
`9cf6563b9481da899524f2d41c8e8d8dafb2ee356b5f9f98e4a47c5aa4fa9d87`.
Independent functional reviews found and closed the strict encoder's
selected-file and byte-feasibility gaps; final core review and UI review are
ready. Security review remains for the PR.

Installed Comet selected `D:\Downloads\_liska-archive`: 495 files / 858,148,168
bytes, including 121 manifests / 1,360,745 manifest bytes. The page rendered
121 unique valid entries and four unassociated selected files, then saved
`liska-snapshot-catalog.json` at 128,309 bytes / SHA-256
`f3dc0fe282bc8957bb8a8c2c24d42e925a7323b47f266fbdc4405e97707b1f64`.
An independent production-core oracle rebuilt the same bytes while reading only
manifest bodies and confirmed no forbidden locator/content keys in the encoded
schema. A complete hash inventory of all 495 source files before and after the
run retained count, total bytes and aggregate SHA-256
`f5faaab3c0521655d09d770685447f78711e3b4dd3edd86539979b8766a26006`.
This closes the selected-root catalog, not raw/canonical/asset integrity,
account completeness, a provider enumeration adapter, a baseline runner or a
daily scheduler.

## Inert resumability journal installed acceptance — 2026-11-04

Branch `codex/resumability-journal-v1` starts from merged catalog main
`7d13b2d` and implements ADR-051's second backup-foundation slice. A pure
`liska-resumability-journal/1` state machine, dedicated extension-origin
IndexedDB adapter and private page own durable bookkeeping without entering
content scripts, provider adapters, service-worker startup, runtime messaging,
destinations, OPFS stages or existing recovery registries. The page can select
one canonical catalog, create only a paused journal, recover/list it and export
one deterministic private snapshot. It exposes no activate, begin, retry,
schedule, delete, provider or network control.

The core enforces exact run/item/attempt revisions, at most one running attempt,
strict dispatch tokens, restart-to-unknown and no automatic retry. The adapter
uses atomic expected-revision CAS and bounded dedicated storage: 16 runs, 2,048
items per run, eight attempts per item, 8,192 total attempts and 8 MiB. Accepted
abort waits for rollback; a too-late abort waits for commit; a missing terminal
event reports only an unknown transaction outcome. Deterministic tests cover
late commits after timeout/close/versionchange, accepted rollback, corrupt
records, limits and two-store conflicts.

Independent core, IndexedDB and page reviews found and closed revision-lower-
bound, late-commit and pre-persistence error-boundary defects. Final integration
review found one production-only Chromium ordering defect: resetting a file
input clears its live `FileList` in place. Selection now owns the `File`
references before reset; the live-list regression passes and the installed file
chooser accepts the real catalog. PR #116 Code Review then found that a running
record could fit the output ceiling without retaining space for its mandatory
interruption outcome. `begin-attempt` now projects exact pause, cancellation and
restart states under the unchanged limit before returning a dispatch token. A
one-byte-below/exact-boundary regression proves rejection without capacity
padding and successful round-trips for every stop path. The current integrated
journal/catalog matrix passes 15 files / 415 tests; TypeScript, formatting, diff checks, production
build, built-page capability checker and service-worker runtime guard pass. The
full coverage run passes 303 files / 10,748 tests with one file / three tests
intentionally skipped: 95.10% statements, 91.66% branches, 98.24% functions and
97.37% lines. Full lint has zero errors and the unchanged 55 warnings; the
production dependency audit reports zero vulnerabilities.

Installed Comet used stable-target inventory SHA-256
`3a652a6cbb991eb8609bd590f64dd77480ca4fa7658fd0079167fc74e0e12db6`;
the final 37,260-byte journal bundle has SHA-256
`de195da7687d66d381246721ddc6fd3ef01e34557564caee8a501d502202d453`.
The page admitted the accepted catalog as 24 unique conversations from 121
valid capture occurrences, created one revision-0 paused journal with zero
attempts, then survived an extension reload that closed the page. Reopening the
page recovered the same 24 paused items from IndexedDB.

The browser saved `D:\Downloads\liska-resumability-journal.json`: 7,366 bytes,
SHA-256
`3d93db2fd8dfee4804584d02d3ef3c1982b2f3e81571ea779b5003d0d20e2c7b`.
Its catalog digest equals the accepted catalog SHA-256
`f3dc0fe282bc8957bb8a8c2c24d42e925a7323b47f266fbdc4405e97707b1f64`;
the production decoder accepted the physical file and the production encoder
reproduced every byte. No archive source, provider page, capture route,
destination, account baseline or scheduler was touched. Provider-specific
discovery remains the next separately evidenced contract, and account-wide
execution still requires an explicit decision. The final 2,789,703-byte
candidate ZIP has SHA-256
`3eb923d22a19eba18c90f804e899affc615463320fa62cbe6cae070ee479fc87`;
its rebuilt `dist` inventory SHA-256 exactly matches the installed-live receipt.

## Provider discovery evidence gate — 2026-11-04

Branch `codex/provider-discovery-evidence-gate` starts from merged journal main
`a17f057` and records ADR-052 without adding runtime code. A source-only audit of
the current ChatGPT and Claude paths found exact single-conversation detail
capture and timestamp-shaped detail fields, but no repository-safe account-list
schema, account/workspace binding, pagination checkpoint, list-level marker
semantics, archive/deletion visibility or rate-limit contract for either
provider. Existing detail timestamps and capture times therefore remain
non-authorizing observations rather than discovery watermarks.

The next proposed evidence pass is bounded to at most three foreground,
read-only list requests for one explicitly chosen provider, signed-in account
and exact workspace/organization, or `personal/no-workspace`. It excludes
conversation detail/body reads, mutations, account-wide traversal, automatic
retries, background work and retention of real titles, IDs, cursors, account
identifiers or response bodies. Ambiguous, mismatched or changed scope stops the
pass. A confirmed switch closes only the current scoped sample; a later sample
for the other scope uses a separate cap and checkpoint. ChatGPT was the initial
recommendation, not a pre-authorized target. No provider page, endpoint or
account was accessed for this documentation slice.

The current operating default is each provider's visibly active main account in
`personal/no-workspace`; normally dormant backup accounts remain untouched until
explicitly selected. A future scope-aware layout may use
`provider/scope-key/conversation-key/capture-id` only after stable provider scope
binding is evidenced. Display names and emails do not own identity, and existing
unbound captures remain `unbound/legacy`; this slice performs no move or
migration. Multiple accounts or workspaces may live as sibling scope roots
without sharing cursors or histories.

## Claude terminal-list evidence checkpoint — 2026-11-05

The user authorized one foreground read-only list experiment against the visibly
active Claude main account and personal scope. A single page reload emitted
three actual same-route list requests, exhausting the request cap without a
pagination gesture. The observed organization/workspace-bound endpoint used
`chat_conversations_v2` with limit 30, offset 0, `archived=false` and strong
consistency. Responses were HTTP 200 JSON with `data` and `has_more`; one sampled
terminal response contained 12 records and `has_more=false`.

The safe retained schema contains conversation UUID, created/updated opaque
tokens, archive/star/temporary/multiplayer flags, model/platform, nullable
project, settings, summary and workspace-upgrade presence. No real scope value,
conversation ID, title, summary, marker, cursor or response body was retained.
The three response bodies were not compared, so same route/status is not claimed
as same content. No conversation detail/body, mutation, archived page, nonzero
offset or provider write was invoked; DevTools was closed after the cap.

ADR-053 admits only an unwired structural contract for the exact observed
terminal active-list page. `updated_at` remains an opaque token with
`same_token`/`different_token`/`incomparable` outcomes; it cannot prove content
change, freshness or justify skipping capture. `has_more=true`, pagination,
archived/deleted/inaccessible visibility, scope switching, rate limits and marker
semantics remain unsupported pending separately authorized evidence.

Branch `codex/claude-list-observation-contract` implements that pure boundary in
`src/update-discovery/claude` without runtime importers. Admission distinguishes
malformed `rejected`, structurally unobserved `unsupported` and exact terminal
`observed_page` outcomes; it projects only a pre-resolved versioned scope key,
lowercase conversation UUID and optional opaque marker. Duplicate IDs reject,
provider order is discarded through deterministic sorting, and comparison never
returns content/freshness language or downstream authority.

The focused observation/comparator/architecture matrix passes 4 files / 176
tests. The full repository coverage run passes 306 files / 10,920 tests with one
file / three tests intentionally skipped: 95.12% statements, 91.70% branches,
98.25% functions and 97.38% lines. The new module reports 99.40% statements,
98.59% branches and 100% functions/lines. Global TypeScript, full lint (zero
errors and the unchanged 55 warnings), Prettier, diff checks, Idea-Threads
validation, 73 documentation-link tests, production build and dependency audit
all pass.

The module is intentionally absent from the production closure: built `dist`
contains zero Claude observation-contract markers and retains the exact installed
65-file / 6,078,286-byte inventory SHA-256
`3a652a6cbb991eb8609bd590f64dd77480ca4fa7658fd0079167fc74e0e12db6`.
The current 2,789,703-byte candidate ZIP has SHA-256
`d3dea7ebd421bea992e4da25dbba1fed7668076ce51e65900de163a5e720ebeb`.

## Post-PR #118 verification/capture boundary — 2026-11-05

PR #118 merged as exact main `4c3ba7e28bcf50a2c011f4024beabfa41d3386e6`
from reviewed head `ee2e34adc2d125cba38a3e98c14e3e314f12b85c`. The catalog,
transactional inert journal and pure unwired Claude terminal-list contract are
accepted foundations, not an account-wide baseline. The source audit confirms
that attempts reserve capture identities and `confirmed` makes an item
`recorded`, preventing another capture attempt in that run. Existing-snapshot
verification therefore stays outside journal v1 under
[ADR-054](docs/adr/054-local-verification-outside-capture-journal.md); no offline
begin/settle driver or provider wiring is added. A future pure reattachment must
bind the exact original catalog digest, provider/conversation/key, manifest
length/digest and existing capture identity, with matching separate from
verification/support and no journal, provider, network or archive mutation.

The full update-driven backup goal remains unfinished. The next choice is
separately authorized Claude pagination/archived/marker/scope/rate evidence with
actual emitted-request accounting, versus a later explicit account-wide
baseline choice after persisted purpose/capture semantics and provider contracts
are reviewed. ADR-053's opaque-token limits remain unchanged; semantic memory
stays later. ITH-007 records E11/D8/T8 and keeps fulfilled catalog/journal/first
Claude evidence separate from future authority. Idea-Threads validation passes
9 threads / 37 relations and documentation-link tests pass 74/74; changed-doc
Prettier and `git diff --check` also pass. No runtime,
provider or archive behavior changes in this slice.

## ChatGPT list-name evidence checkpoint — 2026-11-05

Branch `codex/chatgpt-list-route-evidence` starts from current merged main
`070e6eb0b02f526f5d957964f6daaefebb8014f3` and records
[ADR-055](docs/adr/055-chatgpt-list-route-evidence.md) as documentation only.
One user-authorized observation reached its cap of exactly three actual
list-name requests. On the already-open ChatGPT chat with DevTools opened, the
Network table showed type `Fetch`, HTTP 200 and names beginning
`conversations?`: one fully visible
`conversations?limit=5&owned_only=false`, plus two partial names containing
`exclude_conversation_origin=tpp` and `conversation_origin=tpp&expand=false`.
Unread query suffixes are not wildcard grammar. Method and full URL were not
inspected; `/backend-api/conversations` remains a candidate route-family
inference, not an observed exact path. Trigger causality was not isolated and
the page was not deliberately reloaded for this pass.

Recording stopped after the third matching list-name request; no fourth was
observed before stop. This is neither network-stop nor terminal/completeness
proof. No list row/details, response body or request headers was opened. No real
IDs, titles, account data, bodies or header values were retained, and no mutation
or manual retry was invoked for the pass. Query meanings, route relations,
scope/account binding, ordering, ownership, identity, envelope/record types,
pagination, completeness, cursor, marker and deletion/archive visibility remain
unknown. HTTP 200 does not establish payload suitability.

DevTools attributed the requests to installed AI Exporter `inject-web.js`, but
the exact Comet-installed 4.6.1 source audit found a pass-through fetch observer.
Its ChatGPT callback retains selected header names/values in the extension,
ignores URL/method/body and intercepts no response body; no real values are
repository evidence. Recursive literal search found no candidate list-route or
observed query constructors. Separate singular detail/export fetch code does not
establish list causality. Attribution proves neither extension-created list
requests nor a page-native caller. ADR-055 retains safe byte/hash provenance,
not local absolute paths or the extension ID.

A classifier would encode lexical familiarity without full request grammar,
response schema, identity, pagination, marker evidence or a consumer. No
classifier, parser, source/test/package/generated change or runtime wiring is
added, and provider-specific update discovery has not functionally advanced.
ITH-007 adds E12/E13/D9/T9 without removing prior nodes. ADR-052/053/054 remain
unchanged; the journal is inert, account-wide baseline authority stays gated,
and semantic memory remains later. A next ChatGPT schema pass needs separate
explicit scope, actual-request counting and stop conditions. Even safe aggregate
list response structure requires explicit permission to inspect because this
pass excluded bodies. No further provider request is authorized here.

Idea-Threads validation passes 9 threads / 37 relations; documentation-link tests
pass 75/75. Changed-document Prettier and `git diff --check` pass. This entry is
append-only; no provider, browser or network action was taken for the docs slice.

## ChatGPT native sidebar container evidence checkpoint — 2026-11-06

Branch `codex/chatgpt-native-sidebar-evidence` starts from current main
`4fc0942480fa7eb35b6fcd989ac42ec684cea663` and records
[ADR-056](docs/adr/056-chatgpt-native-sidebar-evidence.md) as documentation only.
In the separately authorized schema pass, the user disabled AI Exporter and one
reload removed its loaded fetch wrapper. DevTools recording started empty and
active. Reload emitted no relevant sidebar list because docked DevTools had
collapsed the sidebar; opening it once was the isolated trigger.

Exactly two matching native `Fetch` requests were emitted, both `GET` 200 and
initiated by a ChatGPT CDN bundle, at exact path
`/backend-api/gizmos/snorlax/sidebar` with `conversations_per_gizmo=0`, opaque
`cursor`, `limit=20` and `owned_only=false`. The two request cursor values
differed; neither was retained. Recording stopped at budget 2/3. The third
allowed request was deliberately unused because scrolling Recent could emit
multiple refetches and overshoot the cap; stop is not network/completeness proof.

Both observed response envelopes had keys `{items, cursor}`: the first-observed
items array had exactly 20 with a string top cursor; the second had exactly 1
with a null top cursor. Both requests already had cursors, the initial boundary
is unknown and exact cursor handoff equality was not retained or proved. These
are not established initial/final account pages or 21 unique records. Every
visible item summary had `{gizmo, conversations}` with nested conversations
`{items: [], cursor: null}` under explicit `conversations_per_gizmo=0`; empty
arrays do not prove that gizmos lack conversations.

One gizmo wrapper in the second-observed null-cursor response was transiently
expanded only for keys/types: `files` and `tools` arrays; nested `gizmo` with
`id` and `organization_id` strings; `has_tpp_conversation` and
`is_space_backing` booleans; `product_features` object;
`project_connector_scope_limits` and `project_file_limits` null. No headers,
cookies, raw response body or real identity values were persisted. Gizmo ID is
not conversation identity, and the organization field is not authenticated
account/workspace binding. Stability, format, coverage and scope semantics remain
unproved.

This exact native sidebar/gizmo-container evidence does not materially advance
conversation discovery: no conversation record ID/type/format, actual list-level
marker, scope binding or conversation-bearing list was observed. A tiny envelope
parser is possible but would be unused evidence scaffolding, so no parser,
classifier or runtime is added. A future diagnostic consumer could justify a
strictly bounded gizmo-envelope parser, not backup progress. ADR-055's older
`conversations?` names and caller-attribution ambiguity are not reinterpreted.
Catalog, inert journal, schemas and runtime are unchanged; account-wide baseline
and scheduler authority remain gated and semantic memory stays later.

ITH-007 adds E14/E15/D10/T10, records the limited fulfillment of T9 and sets
`last_turn` to 2026-11-06 without removing prior nodes. The next gate is a
separately authorized bounded native conversation-bearing list observation with
exact visible account/scope, actual request grammar, conversation identity
field/type/format, pagination fields and an actual list-level marker. Do not
manually change `conversations_per_gizmo`, guess a route or spend the old cap's
unused request. No further provider request or browser action is authorized.

Idea-Threads validation passes 9 threads / 37 relations; documentation-link tests
pass 76/76. Changed-document Prettier and `git diff --check` pass. This entry is
append-only; no source, test, package or generated artifact is changed, and no
provider, browser or network action was taken for this documentation slice.

## ChatGPT conversation-list page evidence checkpoint — 2026-11-06

Branch `codex/chatgpt-conversation-page-contract` starts from base main
`e09278c35c5c033bd8a02e32c88487aae1272add` and records
[ADR-057](docs/adr/057-chatgpt-unbound-conversation-page-observation.md).
During separately authorized broader read-only research, AI Exporter remained
disabled and the matching list requests were initiated by a ChatGPT CDN bundle.
No mutation was invoked; headers and cookies were not inspected or retained, no
raw response was persisted, and no real values were retained.

The expanded pass used a self-imposed soft cap of six actual list requests, but
two ordinary requests at offsets 20 and 40 preceded a UI-scroll burst of six
list routes: eight actual requests total, a two-request overshoot. This was not
a breach of a user-imposed hard cap because the user authorized broader
read-only research; the overshoot against the stated soft cap remains explicit.
Recording stopped after the burst. A UI gesture/Stop button cannot enforce an
actual-request budget, and stopping does not prove network stop or
completeness.

The ordinary route was exact `GET 200 /backend-api/conversations` with
observed query keys/values `exclude_conversation_origin=tpp`,
`expand=false`, `hide_snorlax=false`, `is_archived=false`,
`is_starred=false`, `limit=20`, `order=updated` and offsets
0/20/40/60. Only bodies at offsets 20/40/60 were inspected; each had exact
envelope keys `{items, limit, offset, total}`, integer `limit`/`offset` echoes,
integer `total` and 20 items, with reported totals 41/61/81. These totals are uninterpreted metadata,
not proof of an actual total, next offset, completeness or 81 unique
conversations. Offset 0's response is unsupported and no terminal ordinary page
was observed. One record's field/type inventory, but no values, is retained in
ADR-057; one sample does not prove every record shape.

The final burst also emitted a TPP ordinary-family request and a per-gizmo
conversations request; neither body was inspected. No scope, route-family
union, overlap or deduplication semantics are inferred. ADR-055's name-only
pass and ADR-056's sidebar/gizmo-container pass remain distinct evidence.

The documented contract and source implementation admit a pure synchronous unwired
`observeChatGptUnboundConversationListPage` for the exact inspected
nonterminal ordinary pages at offsets 20/40/60. It projects bounded identity and
optional opaque update-time marker data, leaves scope unresolved and termination
unknown, treats reported totals as uninterpreted metadata, and has no comparator
or derived continuation/completion. The structure materially advances
provider-specific discovery, but does not establish scope binding, marker
semantics, terminal traversal, baseline/capture/scheduler authority or
production closure.

The implementation adds only provider-local source plus focused functional and
architecture tests. Targeted validation passes 2 files / 174 tests. The full
coverage run passes 308 files with one skipped and 11,098 tests with three
skipped: 95.14% statements, 91.73% branches, 98.26% functions and 97.39% lines;
the new module reports 99.37% statements, 98.30% branches and 100% functions and
lines. Global TypeScript, full lint (zero errors and the unchanged 55 warnings),
full Prettier, Idea-Threads 9/37, documentation links 77/77, dependency audit,
guarded production build/ZIP and independent review all pass.

The production closure still contains zero matches for the new schema,
marker-source and function-name strings. Generated `dist` remains 65 files /
6,078,286 bytes. The 2,789,703-byte candidate ZIP has SHA-256
`867c999fa7e8a1b4e6acf4be3e190ece62c3ab5afad9dfc7fba9892aa761ffce`.

## Pure new-capture purpose/evidence contract acceptance — 2026-11-06

Branch `codex/new-capture-purpose-contract` starts from merged main
`b3ce405c74cdf03c228235fbe90350d1c9918ee4` and records
[ADR-058](docs/adr/058-new-capture-purpose-evidence-contract.md). The source
audit confirms that journal v1 has no persisted purpose and that no existing
ChatGPT destination receipt alone can settle new-capture work: the receipt lacks
operation/attempt/provider/conversation, versioned provider-aware key, exact
catalog, purpose, completeness and assurance binding. File evidence observes a
terminal exact requested path without byte readback; Obsidian performs exact
byte-length/SHA-256 readback. Those assurance bases remain distinct.

The new isolated `src/resumability-journal/purpose` module admits only explicit
`liska-new-capture-operation/1` operations and assesses detached
`liska-new-capture-evidence/1` evidence as `consistent`, `insufficient`,
`conflict` or `rejected`. It binds immutable operation/attempt/reserved capture,
provider/conversation/versioned key and catalog identity; canonical nonempty
all-of destinations; destination-specific manifest/artifact commitments; and a
strict graph/message/branch/asset-inventory policy with every asset fetched and
delivered. Missing facts remain insufficient, contradictions are conflicts and
malformed present identity or commitments are rejected.

`consistent` means only internal relation consistency of supplied bounded data.
It authenticates no producer, freshness, account completeness, current durable
existence or manifest contents and grants no settlement, persistence, execution,
dispatch or retry authority. The module has no decoder/migration, runtime,
provider, browser, clock, storage, IndexedDB, UI, build-entry, capture, archive,
baseline or scheduler wiring. Journal v1 is byte- and meaning-unchanged. The
next semantic gate is a separately reviewed exact-producer adapter and
purpose-aware persistence version after sufficient provider evidence and the
user's explicit next-slice authority; no account-wide driver follows here.

Targeted purpose, architecture, existing journal-core and IndexedDB validation
passes 4 files / 304 tests. The full coverage run passes 310 files with one
skipped and 11,213 tests with three skipped: 95.17% statements, 91.77% branches,
98.27% functions and 97.41% lines. The new module reports 98.35% statements,
96.56% branches, 100% functions and 99.66% lines. Global TypeScript, full lint
with zero errors and the unchanged 55 warnings, full Prettier, Idea-Threads at
9 threads / 37 relations, documentation links at 78/78, dependency audit,
guarded production build/ZIP and independent review all pass.

The production closure contains zero matches for the two new schema strings,
the assessment function name and the strict completeness-policy string.
Generated `dist` remains 65 files / 6,078,286 bytes. The 2,789,703-byte
candidate ZIP has SHA-256
`eac4275202139606a92b712aa0896561e514714985247d98cf672d8eee2ed1ff`.
ITH-007 adds E18/E19/D12/T12 and preserves the remaining producer, persistence,
scope, traversal, baseline and scheduler gates.

## Exact ChatGPT producer evidence and unwired adapter acceptance — 2026-11-06

Branch `codex/new-capture-producer-adapter` starts from merged main
`9a83e6d5b84df7f41dfd1fb547665f84db679a49` and records
[ADR-059](docs/adr/059-chatgpt-producer-evidence-adapter.md). The source audit
confirmed that current File and Obsidian sinks already performed the assurance
needed by ADR-058 but discarded it from their legacy result surfaces. File
confirms terminal download plus exact requested archive path without byte
readback. Obsidian performs bounded binary readback and exact length/SHA-256
comparison. The legacy ChatGPT receipt also omits raw/canonical hashes, complete
asset inventory, completeness and operation/admission binding.

The current archive and binary sinks now add an exact optional observation to
their existing result without changing success/error semantics or issuing any
new request. File retains only `browser-download-complete-path-confirmed` and a
safe archive-relative path; Obsidian retains the actually verified readback
length and SHA-256. The versioned `liska-chatgpt-producer-evidence/1` factual
receipt remains separate from the legacy link receipt and records exact
provider/conversation/capture identity, routing-only legacy digest, original
all-of requested destinations, destination-specific raw/manifest/canonical
commitments, completeness, the complete asset inventory and every retained sink
observation.

Evidence is pinned at its actual temporal boundary. Intent is detached before
the first write; archive commitments before dispatch; raw observations
immediately after the early raw write; binary results immediately when binary
persistence returns; and both destination inventories before the first
destination-builder await. Finalization cannot reconstruct or replace missing
raw/binary facts. An independent review found late-mutation gaps in the first
draft; pre-await snapshots and dedicated regression cases resolved that P2, and
the delta review reports ready with no remaining material finding.

The pure unwired `adaptChatGptProducerEvidence` independently verifies both the
legacy `SHA256(UTF8(conversationId))` routing digest and the provider-aware
catalog recipe
`SHA256(UTF8(JSON.stringify(['liska-conversation-key/1', provider, conversationId])))`.
It never substitutes or prefixes one digest into the other. Only receipts with
an immutable intent supplied before the first write can bind operation, attempt,
reserved capture, exact catalog and required destinations. Ordinary manual and
legacy exports remain factual but insufficient or unsupported; they gain no
purpose meaning after capture.

No journal-v1, journal transition, IndexedDB, catalog schema, UI, provider-list,
baseline, scheduler, settlement, retry or permission change is included. The
adapter has no production consumer. The next gate is a separately reviewed
admission/execution handoff that selects an exact catalog, creates the operation
and attempt, reserves capture identity before the provider request and passes
that immutable intent into capture. Purpose-aware persistence remains later and
journal v1 remains unchanged.

Focused parent validation passes 12 files / 424 tests. The full coverage run
passes 311 files with one skipped and 11,268 tests with three skipped: 95.18%
statements, 91.81% branches, 98.31% functions and 97.42% lines. Global
TypeScript, full lint with zero errors and the unchanged 55 warnings, full
Prettier, Idea-Threads 9/37, documentation links 79/79, dependency audit with
zero vulnerabilities, guarded production build/ZIP and independent review all
pass.

The production closure intentionally contains the factual producer schema in
one content bundle and the File/Obsidian assurance markers in the content and
service-worker bundles. It contains zero matches for the adapter function and
both ADR-058 purpose schema strings. Generated `dist` is 65 files / 6,086,099
bytes. The 2,791,772-byte candidate ZIP has SHA-256
`9408a5a82fd3552d74563cd7a105de025167d804633c78711867693f6ece9acd`.
ITH-007 adds E20/E21/D13/T13, records T12 as partially fulfilled and preserves
the remaining admission, persistence, scope, baseline and scheduler gates.

## Catalog-bound ChatGPT capture handoff acceptance — 2026-11-06

Branch `codex/new-capture-admission-handoff` starts from merged main
`b3f6c9deba1781c0ba235f48177e6ef2a7aa5b2e` and records
[ADR-060](docs/adr/060-catalog-bound-chatgpt-capture-handoff.md). The prior
producer-evidence slice required immutable purpose intent before the first
write, while ordinary capture requested provider data before allocating its
capture ID. This slice closes that ordering gap without wiring a baseline.

The exact canonical catalog admission is now a shared data-only core. The
private journal page preserves its existing API, File reader and default crypto
capability, while both paths use the same strict encoder, byte-for-byte canonical
admission, exact catalog hash and provider-aware conversation-key recipe. No
second parser or competing key derivation is added.

Pure `prepareChatGptNewCapture` copies catalog bytes and request data before the
first await, requires exact full-triple ChatGPT membership, validates the strict
conversation/capture-ID contracts, verifies the provider-aware key and builds
one deeply frozen ADR-058 operation/producer-intent pair. Hash dependencies
receive owned bytes; throwing, mutation, invalid digests and cancellation fail
before capture. Independent review found a late nested-microtask cancellation
window after the final key hash; a final synchronous signal check plus a real
prepare-to-executor zero-request regression resolved that P2. Delta review
reports ready.

The separate unwired `capturePreparedChatGpt` executor requires an injected
single request and optional clock. It revalidates the immutable pair and identity
before dispatch, runs the real ChatGPT capture/normalizer/inventory with a
closure returning the reserved capture ID, and verifies the same provider,
conversation and capture identity across manifest, companion, archive and
asset-export context. It exposes no default runtime bridge, alternate normalizer,
resolver observation, retry, second cleanup, destination write, assessment,
persistence or settlement.

The full offline integration traverses exact catalog admission, the real capture
and normalizer, factual producer receipt and adapter. Current real asset
discovery remains `not-attempted`, including zero assets, so the assessment is
honestly `insufficient/completeness-incomplete`; no strict completeness is
manufactured. Ordinary manual capture behavior remains unchanged.

`JournalDispatchToken`, journal v1/core transitions, IndexedDB and UI remain
unchanged and unused. This handoff reserves identity within one immutable object
but proves neither durable uniqueness nor restart-safe dispatch authority. The
next gate is purpose-aware persistence v2 with atomic pre-dispatch reservation,
pause/restart validation, crash/retry semantics and assessment retention without
automatic settlement. Provider scope, account-wide baseline authority and the
daily scheduler remain separate later choices.

Focused parent validation passes 13 files / 433 tests. The full coverage run
passes 312 files with one skipped and 11,310 tests with three skipped: 95.19%
statements, 91.82% branches, 98.31% functions and 97.43% lines. The handoff
module reports 98.11% statements, 97.43% branches, 100% functions and 98.03%
lines. Global TypeScript, full lint with zero errors and the unchanged 55
warnings, full Prettier, Idea-Threads 9/37, documentation links 80/80, dependency
audit with zero vulnerabilities, guarded production build/ZIP and independent
review all pass.

The production closure contains zero matches for the admission, executor and
prepared-handoff symbols, the handoff path and the ADR-058 operation schema.
Generated `dist` is 65 files / 6,086,237 bytes. The 2,791,807-byte candidate ZIP
has SHA-256
`ade0dd52169c1e4aeadbd0f7f812102ab4c2242046d0d98ccc6b4dd7a721b7cc`.
ITH-007 adds E22/E23/D14/T14, records T13 as fulfilled only for unwired
single-capture ordering and preserves persistence, scope, baseline and scheduler
gates.

## Separate purpose-aware v2 persistence acceptance — 2026-11-06

Branch `codex/purpose-aware-persistence-v2` starts from merged main
`94af6fe90f495cc2fee2b426a028c1da719c8b1c` and records
[ADR-061](docs/adr/061-purpose-aware-persistence-v2.md). Journal v1 cannot gain
purpose persistence in place: its exact database contract requires version 1
and one `journals` store, and its token lacks purpose, operation, catalog and
destination semantics. The accepted 21 v1 source blobs remain identical to the
base commit.

The new isolated `liska-resumability-journal/2` uses a separate
`liska-resumability-journal-v2` database, initially version 1, with one bounded
index-free `operations` store. One record owns one immutable ADR-058 operation,
attempt and reserved capture. It retains phase, active/paused control,
open/abandoned disposition and at most one exact factual-receipt/adapter
observation. No recorded, confirmed, settled, completed, retry, reset, delete or
identity-reuse API exists.

Reservation atomically scans the bounded store and reserves operation, attempt
and capture identities across every retained record. `claimDispatch` commits
`in-flight` before releasing an opaque token from the current handle's private
session. Request success is not commit. Timeout, close and version-change abort
requests still wait for the terminal transaction event; a missing terminal event
returns `transaction-outcome-unknown` with no token or automatic retry.

The store uses one constructor-owned hash authority for exact catalog admission,
producer adaptation and read/recovery replay. Exact factual receipts and the
full adapter result are committed by full-snapshot CAS after asynchronous work
outside IDB. Available observations are replayed on every public preflight;
historical hash dependency failure is retained explicitly as the rejected fact
of that moment and is not silently re-evaluated. `consistent` only moves the
record to `awaiting-resolution` and invalidates the dispatch token; it never
settles work.

Independent review found two pre-commit defects. Per-call hash callbacks could
diverge from the read verifier and poison the whole store; the API now accepts
only the store-owned hash. A valid 8,388,606-byte observation could fit yet leave
no room for abandonment; every write now encodes the real pause, restart,
abandon and two-step control paths at full safe-integer revision width. Exact
boundary tests cover 8,388,608 bytes, the next-byte rejection and revision growth
9→10→11. Delta review reports ready with no material finding.

Opening the database is inert. Explicit recovery validates every record before
an atomic write, converts only in-flight records to unknown/restart and is an
idempotent no-op thereafter. Pause and abandonment preserve identity, evidence
and uncertainty. Closing a handle permanently invalidates its token session; a
fresh handle is required after reopen. `checkCurrent` remains a snapshot, not a
lock over a later provider request or an exactly-once guarantee.

A temporary local Vite harness exercised the actual store in native Chromium:
reserve revision 0, claim revision 1, close/fresh-handle reopen, explicit restart
recovery revision 2, evidence/consistent assessment revision 3, second reopen
with the same `awaiting-resolution` record, and deletion of only the unique test
database. The safe receipt reports `ok: true` and `databaseRemoved: true`. This
does not prove quota/eviction or abrupt OS-shutdown permanence.

No v2 module has a production consumer, page, UI, background, provider, baseline
or scheduler connection. The next gate is a separately reviewed single-operation
execution coordinator that owns currentness at the actual provider effect
boundary and defines cancellation/evidence-persistence races. Provider scope,
account-wide baseline authority and scheduling remain later decisions.

Focused parent validation passes 18 files / 514 tests. The full coverage run
passes 318 files with one skipped and 11,372 tests with three skipped: 95.18%
statements, 91.81% branches, 98.32% functions and 97.42% lines. V2 core reports
98.37% statements, 98.03% branches and 100% functions/lines; v2 IDB reports
92.8% statements, 83.82% branches, 98.78% functions and 96% lines. Global
TypeScript, full lint with zero errors and the unchanged 55 warnings, full
Prettier, Idea-Threads 9/37, documentation links 81/81, dependency audit with
zero vulnerabilities, guarded production build/ZIP, native Chromium smoke and
independent review all pass.

The production closure contains zero matches for the v2 schema/database,
factory, token, namespace and receipt-recording API. Generated `dist` remains 65
files / 6,086,237 bytes. The 2,791,807-byte candidate ZIP has SHA-256
`8eb1ce321ea9c68972040a87d1fc8ba8733f3f3a0290e8c2b368e489be62d9f6`.
ITH-007 adds E24/E25/D15/T15, records T14 as fulfilled for the unwired storage
gate and preserves coordinator, scope, baseline and scheduler authority gates.

## One-shot inline execution coordinator acceptance — 2026-11-06

Branch `codex/purpose-execution-coordinator` starts from merged main
`a370036d8e57672b968b1bd60bba0646818a7e30` and records
[ADR-062](docs/adr/062-single-operation-execution-coordinator.md). The prior v2
store committed reservation but exposed a reusable snapshot token check, while
prepared capture awaited identity hashes before the request. The existing
producer also defaulted missing dependencies to resolver recapture,
authenticated fetch and runtime binary sinks.

The v2 store now provides one-use `consumeDispatch`. It burns the session token
synchronously before its first await, serializes an exact committed-state check,
then performs the final same-handle session fence and invokes a generic effect
callback in one synchronous continuation outside IDB. Independent review found
an earlier microtask gap after consume returned, where close/pause/recovery could
invalidate authority before the coordinator resumed. Moving callback invocation
inside the store-owned final continuation plus eight event-order regressions
resolved that P1. Cross-handle DB/network races remain explicitly outside any
exactly-once claim.

The new unwired `createChatGptExecution(...).run()` shares one one-shot promise.
It derives destinations and producer intent only from the prepared operation,
claims the committed reservation, consumes authority inside the real injected
request wrapper and runs the actual capture/normalizer with the reserved ID.
Successful staged responses are rejected before any stage runtime helper, and a
narrow inline-only seam prevents automatic canonical staging. Ordinary manual
staged capture remains unchanged.

The real producer has an explicit no-acquisition mode. Asset-bearing inventory
is retained as `not-attempted`; no resolver observation, recapture, global fetch,
Library/active route or binary sink default can run. The coordinator supplies one
guarded injected archive sink and the real destination builder in inline-only
mode. Cancellation prevents later sink starts but drains already-started work so
late facts remain available.

Coordinator outcomes keep claim, token consumption, request invocation,
capture/partial companion, producer raw facts/receipts, evidence persistence and
uncertainty as independent dimensions. `evidence-recorded` means only that the
store committed receipts and assessment; it never means settled or complete.
Evidence CAS, quota, close and missing-terminal failures retain runtime facts.
`transaction-outcome-unknown` triggers no compensation or retry because the
commit may already exist.

The v2 schema now admits fixed execution uncertainty reasons for cancellation,
capture, producer and evidence-persistence failure. They require resolution and
do not prove whether external effects happened. Shared headroom projections
include every new reason and its pause/abandon paths. No retry, settlement,
delete or baseline state is added.

The coordinator remains inline-only and no-acquisition. Staged handle ownership,
resolver/acquisition routes, binary sinks and crash-durable recovery of late
unpersisted facts remain a separate next gate. No live provider/account action,
UI, page, baseline or scheduler consumer is added; all 21 v1 source blobs remain
unchanged.

Focused parent validation passes 30 files / 799 tests. The broader worker
regression passes 2,408 tests with two skipped across 76 files, including a
separate 1,826-test manual/staged subset. The full coverage run passes 324 files
with one skipped and 11,441 tests with three skipped: 95.19% statements, 91.81%
branches, 98.33% functions and 97.42% lines. The coordinator reports 96.63%
statements, 90.58% branches, 100% functions and 97.22% lines. Global TypeScript,
full lint with zero errors and the unchanged 55 warnings, full Prettier,
Idea-Threads 9/37, documentation links 82/82, dependency audit with zero
vulnerabilities, guarded production build/ZIP and independent review all pass.

The production closure contains zero matches for the coordinator, token
consumption, uncertainty-transition and v2 authority markers. Generated `dist`
is 65 files / 6,086,636 bytes. The 2,791,929-byte candidate ZIP has SHA-256
`a212d9be7745630ce352cb5867fba0f4a523b1bdbe746ac45380e68d3dcc11dc`.
ITH-007 adds E26/E27/D16/T16, records T15 as fulfilled only for unwired
inline/no-acquisition execution and preserves staged/acquisition, scope, baseline
and scheduler gates.

## Explicit staged capture ownership acceptance — 2026-11-07

Branch `codex/staged-acquisition-ownership` starts from merged main
`39914cfe23c1752b1b3b5c7350faa603aeba8273` and records
[ADR-063](docs/adr/063-explicit-staged-capture-ownership.md). The prior
coordinator was inline-only because capture/canonical stage helpers used ambient
runtime messaging and the legacy archive sink owned every stage in a supplied
companion, aborting unselected stages after a raw-only write.

The unwired coordinator now accepts either the existing inline-only transport or
a complete frozen staged capability. The stage port exposes only bounded read,
canonical-stage creation and explicit release; no generic runtime sender is
available. Request-returned leases bind exact operation/attempt/capture,
conversation, artifact kind, stage ID, byte-length/SHA commitment and an opaque
execution token. Duplicate token/stage IDs, commitment mismatch, cross-execution
reuse and late mutation fail closed.

The real admitted capture, raw stage materialization, normalizer, canonical
companion builder and destination archive builder all use the explicit port in
staged mode. Manual callers that omit it keep their existing runtime stage
behavior. Real staged raw above 16 MiB passes; canonical staging paths use an
injected lower threshold while production's 32-MiB threshold is unchanged.

The isolated staged path uses a selected-artifact sink rather than legacy
companion-wide ownership. Selected stages transfer synchronously at sink
invocation and are never released by execution afterward, even on throw,
rejection, malformed response or uncertain completion. Unselected stages remain
execution-owned until their last reader and every started sink drain, then each
releases at most once. An initial canonical stage is not silently destroyed by a
raw-only sink.

Release reports `released`, `deferred` or `outcome-unknown` independently from
capture/write/evidence facts. Cleanup continues after cancellation, while stop
fences prevent every new read, stage creation, sink or evidence effect. Returned
outcomes remove usable-looking live staged companions after cleanup and retain
normalized capture material plus independent ownership/archive-write/cleanup
facts. Partial failures expose no dead lease as recoverable evidence.

Attachment acquisition remains disabled. Asset-bearing inventory stays
`not-attempted`; resolver recapture, global fetch, Library/active routes, binary
stage and binary sink defaults remain unreachable. No durable late-fact spool is
added: these unwired slices retain late facts best-effort in memory, while v2
unknown/no-retry semantics prevent absence from becoming a false no-effect
claim. Temporary stages and download cleanup records are not treated as purpose
evidence.

Independent review reports no material P0-P2 finding. It confirmed exact lease
binding, synchronous transfer and execution-owned single release. Nine added
regressions explicitly cover duplicate lease tokens/stage IDs and nested async
mutation; no source defect was exposed. The root scoped lint also found and
corrected one unused test-fixture binding.

Focused parent validation passes 12 files / 277 tests. The worker broader run
passes 2,450 tests with two skipped across 83 suites, including 52 staged cases.
The full coverage run passes 325 files with one skipped and 11,494 tests with
three skipped: 95.18% statements, 91.81% branches, 98.33% functions and 97.43%
lines. The staged coordinator aggregate reports 94.48% statements, 90.13%
branches, 98.27% functions and 97.79% lines. Global TypeScript, full lint with
zero errors and the unchanged 55 warnings, full Prettier, Idea-Threads 9/37,
documentation links 83/83, dependency audit with zero vulnerabilities, guarded
production build/ZIP and independent review all pass.

The production closure contains zero matches for the staged execution factory,
lease/sink contracts, selected-write API, coordinator and v2 authority markers.
Generated `dist` is 65 files / 6,086,741 bytes. The 2,791,971-byte candidate ZIP
has SHA-256
`1fa09682b28812228b36651dfaddf8de8584db5d8cc84fa7020709c890501a79`.
ITH-007 adds E28/E29/D17/T17, records T16 as partially fulfilled and preserves
acquisition, scope, baseline and scheduler gates.

First-head GitHub review at `2728c65` found one P2 cancellation race after
destination writes: a stop arriving during the evidence pre-CAS read kept the
effect-start fence but could return without attempting the separate durable
`execution-cancelled` transition. The coordinator now attempts that transition
before returning and retains failed/unknown outcomes without retry or
compensation. Current-head focused reruns pass the staged 52/52 and the complete
coordinator 104/104; full coverage again passes 325 files with one skipped and
11,494 tests with three skipped. The current staged coordinator aggregate is
94.51% statements, 89.77% branches, 98.27% functions and 97.81% lines. ITH-007
adds E30/D18 without widening acquisition, provider, baseline or scheduler
authority.

## Explicit ordinary direct PNG acquisition capability — 2026-11-07

Branch `codex/explicit-attachment-acquisition` starts from merged main
`c22aed4cb18b1311033533cd4e1c75a9ce825be1` and records
[ADR-064](docs/adr/064-explicit-ordinary-direct-png-acquisition.md). It adds one
unwired staged-only `ordinary-direct-png/1` attachment policy; omission and the
explicit disabled value preserve inventory-only behavior.

The exact own-data policy is snapshotted before claim and requires one resolver
observation request, one browser-managed fetcher, one single-asset binary sink,
an integer 1 byte–8 MiB limit and an integer 1–30-second timeout. Missing, extra,
accessor-backed, partial or invalid capabilities fail before the provider
request or durable write. The fixed attempt budget is one.

After raw persistence, the real observer matches the complete committed ledger
before filtering. At most one deterministic originally not-attempted PNG with a
conversation-bound nonnumeric direct URL can proceed. Library, numeric-cid,
active, foreign, other-MIME and ambiguous identities remain not attempted. A
new deny-only interpreter helper reports any exact ownership evidence without
returning message/path/provider values and without inheriting state, cardinality
or the dispatch-plan cap; ambiguous merged records and weaker aliases cannot
fall through to ordinary authority.

The real acquisition core retains URL, response, media, bounded stream, PNG,
length and SHA-256 verification. The mandatory fetcher cannot replace those
checks or fall back to global fetch. Verified detached bytes transfer to the
single binary sink at invocation; the sink owns internal staging/cleanup from
that point, and the coordinator never retries, compensates or cleans an issued
write. Unknown/not-dispatched results normalize to unsuccessful facts with no
success observation and conservative cleanup uncertainty.

Stop fences cover the actual resolver request, fetch, binary invocation,
destination finalization and evidence effect. Started work drains and later
effects do not begin. Immutable privacy-safe resolver/acquisition/binary facts
survive canonical-builder and evidence-CAS failure independently from producer
receipts. They contain no signed URL, resolver key, provider ID, token,
message/path value, response body or arbitrary exception.

Independent review found and closed two material seams: ambiguous interpreter
ownership had been confused with an empty dispatch plan, and
unknown/not-dispatched sink outcomes had retained an optimistic public success
fact. Re-review reports ready. The current focused matrix passes 12 files / 614
tests, including 78 policy and 254 resolver cases; TypeScript, scoped lint,
focused Prettier and diff checks pass.

No live capability provider, production import, UI, global/runtime fallback,
numeric/active/Library/interpreter/XLSX/batch support, provider scope,
account-wide baseline, scheduler, retry, settlement, v2 schema or durable spool
is added. Full repository/build/GitHub acceptance remains pending.

Local acceptance is now complete. Full coverage passes 326 files with one
skipped and 11,581 tests with three skipped: 95.16% statements, 91.80%
branches, 98.33% functions and 97.43% lines. The execution-coordinator aggregate
is 93.20% / 88.94% / 98.85% / 97.22%; the new policy is 90.51% / 87.01% /
100% / 95.68%. Global lint has zero errors and the unchanged 55 warnings; full
Prettier, Idea Threads 9/37, documentation links 84/84, zero-vulnerability
production audit and the guarded production build/ZIP pass. Fresh `dist` is 65
files / 6,087,953 bytes with zero coordinator/policy/v2 markers. The 2,792,264-
byte ZIP has SHA-256
`0d45c9359f84bb6420e4b84debaceaaafd8192a19b45f083175c36dfc828f166`.
Current-head GitHub gates remain pending.

## Explicit selected-baseline planning core — 2026-11-07

Branch `codex/resumable-baseline-plan` starts from merged main
`61d644396b6f10c1c36089a355ff5240b80cc6cf` and records
[ADR-065](docs/adr/065-explicit-baseline-plan-core.md). The new isolated pure
module fills the multi-item planning gap between the exact snapshot catalog and
independent purpose-aware v2 operations without adding persistence, provider
requests or execution authority.

Plan creation requires exact canonical catalog bytes plus a nonempty explicitly
selected subset of complete provider/conversation/key triples. It produces
deterministic ordinal plan bytes bound to new-capture purpose, exact destination
assurances, strict completeness and selected-inputs-only coverage. The plan SHA
remains separate and is reverified through injected hashing at every admission,
reducer and projection boundary; catalog loading alone creates no plan.

The versioned data-only checkpoint starts and recovers paused. It retains exact
revision, caller-supplied monotonic time, opaque budget windows, a maximum of 16
reservation-slot charges/links, at most 128 operation observations and optional
explicit cooldown. Clock jumps never roll a window, unknown results never
refund a slot, and explicit rollover cannot make touched items retryable.
Effect-idempotent repeated observations add no link, charge or history entry but
still advance checkpoint revision/time for CAS ordering.

Every operation link revalidates the complete identity triple, catalog digest,
purpose, operation/attempt/capture IDs, destinations, completeness policy and v2
observation replay. Projection requires the caller's claimed complete detached
v2 snapshot. Foreign, missing, duplicate, stale or orphan records stop
conservatively; the pure module cannot prove a never-linked record was omitted.

Progress categories are only untouched, reserved, in-flight-or-unknown,
awaiting-resolution, paused-or-abandoned and conflict. Reserved active operations
block as pending; in-flight/unknown block even when paused or abandoned.
Awaiting-resolution and safely non-in-flight paused/abandoned items remain
touched and non-retryable but may allow a different untouched item. All
assessments, including consistent, require resolution.

Every next decision contains `executionAuthorized: false` and yields either one
deterministic untouched candidate or a fixed stop reason. No-unattempted-items is
not baseline completion. The focused parent matrix passes 19 files / 522 tests;
TypeScript, scoped zero-warning lint, focused Prettier and diff checks pass.
Independent review reports no P0–P2 finding. Architecture tests pin the exact
seven-file module and 24-file pure runtime closure, zero production consumers or
generated markers and byte-identical v2 source blobs; v1 invariants remain green.

No v1/v2 schema/store, IDB, provider discovery, account scope, cursor/marker,
capture handoff, coordinator, live baseline, scheduler, retry, settlement,
deletion or memory layer is added. Full repository/build/GitHub acceptance and a
future separately authorized durable atomic plan/charge/reservation owner remain
open.

Local acceptance is now complete. Full coverage passes 332 files with one
skipped and 11,651 tests with three skipped: 95.22% statements, 91.86%
branches, 98.36% functions and 97.46% lines. The pure baseline-plan aggregate is
99.53% / 99.07% / 100% / 99.74%. Global lint has zero errors and the unchanged
55 warnings; full Prettier, Idea Threads 9/37, documentation links 85/85,
zero-vulnerability production audit and guarded build/ZIP pass. Fresh `dist` is
65 files / 6,087,953 bytes with zero baseline-plan authority markers. The
2,792,264-byte ZIP has SHA-256
`d1f187116b302bc8dafae39796867666c2c1067fac0abf0b6ece75745a0b5bf1`.
Current-head GitHub gates remain pending.

## Durable baseline owner and atomic reservation — 2026-11-07

Branch `codex/durable-baseline-owner` starts from merged main
`de13928e5cc097301487ad5a3cbba611fb268842` and records
[ADR-066](docs/adr/066-durable-baseline-owner-atomic-reservation.md). It adds a
new rollback-isolated `liska-baseline-owner-v1` IndexedDB rather than changing or
opening the accepted v1/v2 databases.

The exact version-1 schema has one fixed-key `owner` store and one `operations`
store, both out-of-line-key and index-free. The bounded binary owner envelope
retains exact canonical catalog bytes, plan bytes/digest and checkpoint bytes.
Operations retain the unchanged canonical `liska-resumability-journal/2` record
format, but belong only to this new owner domain.

Every read scans both complete inventories in one transaction. Preparation,
hashing, observation replay and next-decision work happen outside IndexedDB.
Every mutation then opens one readwrite transaction over both stores, rescans and
byte-CASes the complete inventories, and releases output only after commit. The
checkpoint item link, reservation-slot charge, record observation and revision-0
reserved operation therefore all commit or all abort. Two racing handles cannot
produce two winning reservations.

Creation stores one exact plan and paused checkpoint and refuses replacement.
Fresh handles may inspect but cannot mutate an existing owner until explicit
restart recovery records paused planning. Atomic reservation derives the current
deterministic ChatGPT item, destinations and completeness only from the stored
plan; exact catalog bytes are required again. The caller supplies only fresh
operation/attempt/capture IDs, time and signal. Every result remains
`executionAuthorized: false`; no token or provider callback exists.

Timeout, close and versionchange follow terminal-event discipline. A refused
transaction abort keeps waiting: observed completion returns committed local
facts, observed abort returns failure, and only a missing terminal event fences
mutations with `transaction-outcome-unknown`. Open cancellation retains the
exact upgrade transaction: accepted abort preserves the initiating error, while
a refused or already-committed upgrade returns `open-outcome-unknown`; late
success closes the database without exposing a connection. Reservation
inspection is read-only and never grants retry or replacement IDs.

The owner retains at most 16 lifetime reservation/link/charge triples, 128
observations and 64 windows. There is no pruning, refund, deletion or database
rotation. Existing v2 control-transition headroom is validated both before
operation insert and on read. Active checkpoint states retain one revision for
recovery; pause/recovery may consume the final revision and leave terminal
paused read-only state without wrap/reset.

Independent review found and closed three P2 seams: pause headroom was initially
too strict; a live schema upgrade was not aborted after timeout/close; and the
spec interval after upgrade commit but before queued open success treated a null
transaction as rollback. Final re-review reports ready with no remaining
material finding. The broader parent matrix passes 24 files / 456 tests;
TypeScript, scoped zero-warning lint, focused Prettier and diff checks pass.

This slice intentionally stops after its first reservation: reserved work blocks
the next candidate and no dispatch/evidence writer is exposed. Existing v1/v2/
baseline-plan source remains unchanged. No migration, provider request,
coordinator integration, settlement, retry, deletion, account scope, baseline
runner, scheduler, UI or memory layer is added. Native-browser IndexedDB timing,
full repository/build/GitHub acceptance and a future baseline-owned
runner/evidence adapter remain open.

Local acceptance is now complete. Full coverage passes 338 files with one
skipped and 11,735 tests with three skipped: 95.22% statements, 91.84%
branches, 98.37% functions and 97.45% lines. The durable owner aggregate is
94.98% / 89.07% / 98.92% / 96.66%. Global lint has zero errors and the
unchanged 55 warnings; full Prettier, Idea Threads 9/37, documentation links
86/86, zero-vulnerability production audit and guarded build/ZIP pass. Fresh
`dist` is 65 files / 6,087,953 bytes with zero durable-owner authority markers.
The 2,792,264-byte ZIP has SHA-256
`c69723aed42149f298859c07b044ea861f715925f31157095becff0e90a61714`.
Native-browser IndexedDB timing and current-head GitHub gates remain pending.

## Baseline-owner execution store port — 2026-11-07

Branch `codex/baseline-owner-execution-adapter` starts from merged main
`da517ea7c8fd089f2ed6f19e1f5e30b2021fa951` and records
[ADR-067](docs/adr/067-baseline-owner-execution-store-port.md). The implementation
reuses the accepted ChatGPT coordinator rather than introducing a second effect
orchestration path.

A new internal store-port exposes exactly read, claim, consume, interruption and
producer-receipt methods. Ports are frozen branded factory results with captured
method references; arbitrary accessor/decorated duck types fail admission. A
native wrapper preserves `PurposePersistenceStore` behavior, while a separate
operation-bound owner port delegates to the existing BaselineOwner transaction,
session and token authority.

The owner port binds one exact plan digest, item ordinal/full triple and
operation/attempt/capture IDs plus an explicit monotonic caller clock. Claim
atomically revises the reserved operation to in-flight and appends its latest
checkpoint observation in the same two-store CAS. Only after commit and a final
same-session fence is an opaque WeakMap token minted.

Consume burns the token synchronously before any await, revalidates the complete
owner/operation inventory through a serializing transaction, then checks the
session and invokes the provider callback in the same continuation outside IDB.
Capabilities are at-most-one invocation, not exactly-once external effects; a
different handle may still race after the final transaction and before provider
start.

Interruption, pause/restart and factual receipts atomically update operation
bytes plus the matching checkpoint observation. Interruption pauses planning;
late evidence may move open in-flight/unknown work to awaiting-resolution but
never reactivates or settles it. Closed fixed-code error mapping preserves
transaction/open uncertainty, so the coordinator never compensates or retries an
unknown commit.

Close, versionchange, transaction uncertainty, pause and restart invalidate
tokens/session authority before persistence awaits. Failed pause leaves dispatch
disabled until explicit activation. Restart converts in-flight work to
unknown/restart and pauses planning; already-paused owners with no in-flight work
use a byte-identical recovery CAS and restore neither tokens nor dispatch.

Envelope admission now accepts exact supported lifecycle states, permits
in-flight/unknown as planning stops rather than corruption, and requires the
latest observation revision/digest for every operation. At most one reserved/
in-flight/unknown effect owner is admitted. Headroom is checked on commit and
read: active reserved needs four revisions/three observations, in-flight three/
two, paused unknown one/one and active unknown two/one. Exact MAX tests prove
reserved M−4 → in-flight M−3 → unknown M−1 → awaiting-resolution M through
pause, restart and explicit interruption; insufficient revision/count/64 KiB
states fail before a port is returned.

Operation snapshots are sorted by ordinal operation ID across commit/read/reopen
without changing checkpoint history. After awaiting-resolution, an explicit
separate reserve call may select another untouched item; no automatic loop or
settlement exists.

Independent review found and closed three P2 seams: execution headroom
undercounted mandatory control transitions, read admission omitted that
headroom, and paused unknown M−1 could be stranded by a redundant recovery
revision before late evidence. Final re-review reports ready. The broader parent
matrix passes 35 files / 723 tests; TypeScript, scoped zero-warning lint, focused
Prettier and diff checks pass.

No v1/v2/baseline-plan source, database migration, production consumer, provider
enumeration, automatic runner, scheduler, retry, settlement, deletion, UI or
memory layer is added. Native-browser owner+coordinator timing, full repository/
build/GitHub acceptance and any manual provider binding remain open.

Local acceptance is now complete. Full coverage passes 342 files with one
skipped and 11,814 tests with three skipped: 95.23% statements, 91.84%
branches, 98.38% functions and 97.46% lines. The owner aggregate is 95.63% /
89.70% / 99.24% / 97.03%, the coordinator is 93.93% / 89.54% / 99.05% /
97.53%, and the branded store port is 100% / 97.29% / 100% / 100%. Global lint
has zero errors and the unchanged 55 warnings; full Prettier, Idea Threads 9/37,
documentation links 87/87, zero-vulnerability production audit and guarded
build/ZIP pass. Fresh `dist` is 65 files / 6,087,953 bytes with zero owner/port
authority markers. The 2,792,264-byte ZIP has SHA-256
`62566aca6d3dde098ef1913be46299eabf6bf4b34b2a937df85134fd280b6a67`.
Native-browser timing and current-head GitHub gates remain pending.

## Isolated baseline-owner native harness — 2026-11-07

Branch `codex/baseline-owner-native-harness` starts from merged main
`ab41408fef2cd990174cf4ac56b98a04b33061c1` and records
[ADR-068](docs/adr/068-isolated-baseline-owner-native-harness.md). It adds only a
direct opt-in test builder, a separate MV3 Options-page fixture and test/
architecture coverage. Production source, manifest, package scripts, Vite
configuration and committed `dist` artifacts are absent from the diff. The
harness CLI test snapshots the current local production build inputs/output and
proves that invoking this builder leaves them byte-identical.

The exact test manifest grants no permissions or host permissions. Its CSP
denies all connections, objects, frames, remote images, forms, inline code and
external base URLs. The build must contain exactly four files and rejects extra
chunks/maps, remote references, extension APIs, Web Storage, clipboard, dynamic
code, runtime imports, unsafe output paths and symlink traversal.

The bundle compiles the real catalog encoder, durable owner, branded execution
port, ChatGPT coordinator and capture/normalizer/producer/stage/evidence logic.
Four dormant ambient seams—messaging, export-operation defaults, the manifest
permission probe and default binary persistence—are replaced only for this
fixture. Every replacement is pinned to the normalized production-source
SHA-256, is counted and throws; drift, missing/duplicate replacement or any call
fails closed. The page also installs counted throwing sentinels for fetch,
XHR, WebSocket, EventSource and sendBeacon before opening IndexedDB.

One cryptographically random exact-prefix database is admitted through a guarded
factory; the production database name, foreign names and wrong versions are
refused before native access. The first synthetic lifecycle creates paused,
activates, reserves and executes one real coordinator operation using staged raw
just over the real 16 MiB threshold. The in-memory sink independently reads and
verifies every selected artifact length/SHA before emitting explicit synthetic
File/Obsidian observations. Evidence remains awaiting-resolution; a second item
is reserved only by a separate call. Close/reopen recovery stays paused, grows
no effects and revives no old token.

An independent fresh-database case closes after provider effect start but before
its synthetic callback returns. Reopen/restart converts the retained in-flight
record to unknown/restart, preserves the exact link/charge and rejects old,
foreign and new claims without starting another effect. Cleanup closes every
owner and deletes only the exact test database.

The tab must remain visible. Hidden state latches, clock regression, total
deadline, excessive scheduling gap or an invalid final timer probe produces
INCONCLUSIVE rather than PASS. The fixed receipt contains only row status and
capped nonnegative integers—no database/conversation/operation/capture identity,
path, URL, digest, raw bytes or error prose.

Focused acceptance passes 18 files / 363 tests. TypeScript, scoped ESLint,
focused Prettier, diff checks and the deterministic builder pass. The exact
four-file output includes a 685,683-byte `assets/runner.js` with SHA-256
`83f69312946abf98e0b94d3834085486b508f8afc65f40f830c7665401f6d3ad`.
Independent review reports ready and separately confirms the build inventory,
runtime authority audit and four source-context pins.

Full coverage passes 343 files with one skipped and 11,833 tests with three
skipped: 95.24% statements, 91.84% branches, 98.38% functions and 97.46% lines.
A first pass timed out only one unchanged v2 headroom case under full local load;
its exact isolated rerun passed 3/3 and the second unchanged full coverage
command passed. Global lint has zero errors and the unchanged 55 warnings; full
Prettier, Idea Threads 9/37, documentation links 88/88, zero-vulnerability
production audit and guarded build/ZIP pass. Fresh `dist` contains 65 files /
6,087,953 bytes with no harness markers. The 2,792,264-byte ZIP has SHA-256
`2920e34fc8816916f3774586347204ffbfa3c05edf051eaea983831c1a1fe493`.

The exact generated directory was loaded as a separate unpacked Comet extension
after explicit user confirmation. Its details page reported no special
permissions and no additional site access. One continuously visible Options-
page run returned overall PASS with all 14 fixed rows PASS, 842 ms elapsed and a
146 ms maximum scheduling gap. Guarded database metrics were `[3,0,0]`, cleanup
was `[4,2,3]`, staged execution was `[1,1,3,1,0,34,0,1,5]`, and both network and
denied-ambient call counts were zero. Reopen/recovery and in-flight restart rows
also showed zero post-recovery request/sink growth.

Local receipt `LISKA-BASELINE-OWNER-NATIVE-20261107` preserves only fixed row
names, PASS statuses and capped integers; the local screenshot/metadata remain
under ignored `test-results`. This closes native MV3 CSP, physical IndexedDB,
close/reopen/restart and visible timer scheduling for the synthetic build. It
does not add or accept provider/account/capture-page, real File/Obsidian,
production-extension, manual baseline, scheduler, settlement, retry, deletion
or memory authority.

## Closed multi-provider journal/3 contract — 2026-11-07

Branch `codex/claude-baseline-one-operation` starts from merged main
`8e5060315ad740a8f05bb14eb50b5ecd48fd08f9` and records
[ADR-069](docs/adr/069-closed-multi-provider-journal-v3.md). The first Claude
slice is additive and pure: no accepted v1/v2, baseline-plan, baseline-owner,
ChatGPT receipt/adapter or coordinator source is changed.

`liska-resumability-journal/3` admits only ChatGPT and Claude operations. Its
awaiting-resolution observation is a closed provider/adapter/receipt union and
replays the selected pure adapter on every validation rather than trusting the
stored assessment. Unknown, mixed or mismatched provider/schema/version
combinations fail closed.

Claude now has a separate `liska-claude-producer-evidence/1` factual envelope and
pure adapter. Exact pre-write intent binds operation, attempt, capture, provider,
conversation, provider-aware key, catalog digest and requested destinations.
Raw/manifest/canonical commitments, completeness, metadata-only assets and File
path or Obsidian readback observations are detached, bounded and frozen. The
adapter independently verifies the provider-aware conversation key and legacy
routing digest. Missing intent, partial/unknown completeness, metadata-only
assets or absent sink assurance cannot become consistent.

Journal/3 retains the accepted lifecycle/interruption shapes but has an exact
64 KiB canonical UTF-8 ceiling. Its local data snapshot rejects getters,
`toJSON`, capabilities, unsafe keys, prototypes, cycles and sparse arrays.
Control headroom projects every pause/restart/abandon/interruption path at maximum
safe revision. `consistent` remains factual relationship agreement, not
provenance authentication, settlement or proof of a real write.

The complete runtime closure is unwired and contains no IDB store, owner,
checkpoint/progress consumer, coordinator, browser, network, clock, UI,
manifest, config or `dist` path. The only existing-source edit is an exact-file
architecture allowlist for the new pure consumers; all other production files
are new.

Focused acceptance passes 8 files / 119 tests. Project TypeScript, scoped
zero-warning ESLint, focused Prettier and diff checks pass. Independent review
reports ready with no material finding.

Full coverage passes 347 files with one skipped and 11,935 tests with three
skipped: 95.28% statements, 91.91% branches, 98.39% functions and 97.49% lines.
Global lint has zero errors and the unchanged 55 warnings; full Prettier, Idea
Threads 9/37, documentation links 89/89 and the zero-vulnerability production
audit pass. The guarded production build/ZIP passes. Fresh `dist` contains 65
files / 6,087,953 bytes with no journal/3 or Claude-adapter markers. The
2,792,264-byte ZIP has SHA-256
`7f70e6780f571dcdca1d6a830ccd9a013935ccfc7838f08e86c43a5d85f2fe8e`.
Current-head GitHub gates remain pending.

The next separate gate is a new rollback-isolated provider owner/checkpoint
domain that atomically owns journal/3 operations. No Claude request, destination
write, migration, dual write, traversal, automatic continuation, account-wide
baseline or scheduler is authorized or implemented by this slice.

## Provider baseline checkpoint/2 without persistence — 2026-11-08

Branch `codex/provider-baseline-checkpoint-v2` starts from merged main
`84a45731a1b627826bf2670dc3a6c4139ad7b66c` and records
[ADR-070](docs/adr/070-provider-checkpoint-v2-without-persistence.md). It keeps
the accepted plan schema/bytes/digest unchanged and adds a separate
`liska-explicit-baseline-checkpoint/2` pure checkpoint/progress domain for
journal/3 records.

The layer is closed to ChatGPT/Claude plan items and rejects unsupported provider
plans instead of skipping them. It snapshots and replays every journal/3 record
independently, binds the complete provider-aware identity and immutable operation
digest, and retains exact full-record revision/digest observations. First
observation appends one link, one current-window charge and one observation;
repeating the exact same record appends no history. Histories are never refunded,
pruned, adopted, reset or rewritten.

Reconciliation requires the caller's claimed complete journal/3 snapshot.
Missing known records, foreign/duplicate identities, changed operations and
stale or same-revision mutated bytes conflict. Existing unlinked records fence as
unresolved effects. In-flight/unknown work remains unresolved; every
awaiting-resolution record remains touched even when consistent.

The exact stop order is conflict, regressed clock, paused, unresolved effect,
pending reservation, cooldown, no untouched item, current-window budget and
lifetime/history capacity. Only then may the first deterministic untouched item
be reported, always with `executionAuthorized: false`.

Checkpoint/2 preserves the accepted limits: 4,096 plan items, 16 lifetime
operations/links/charges, 128 observations, 64 windows, at most 16 slots per
window and 64 KiB checkpoint bytes. Journal/3 records never pass through the
older shorter plan-data traversal. The module has no store, transaction, IDB,
owner, browser, network, clock, capture, destination, retry, settlement,
migration, UI, automatic continuation or scheduler authority.

Focused acceptance passes 16 files / 222 tests, including 106 new behavioral and
four new architecture cases. Project TypeScript, scoped zero-warning ESLint,
focused Prettier and diff checks pass. Independent review reports ready with no
material finding.

Full coverage passes 351 files with one skipped and 12,046 tests with three
skipped: 95.31% statements, 91.95% branches, 98.40% functions and 97.50% lines.
Global lint has zero errors and the unchanged 55 warnings; full Prettier, Idea
Threads 9/37, documentation links 90/90 and the zero-vulnerability production
audit pass. The guarded production build/ZIP passes. Fresh `dist` contains 65
files / 6,087,953 bytes with no checkpoint/2 markers. The 2,792,264-byte ZIP has
SHA-256 `f8b2f4b5608824e6c744fe3d89838c5e7a0d46bff2808fd4c27f18c78f9bc697`.
Current-head GitHub gates remain pending.

The next gate is a fresh `liska-baseline-owner-v2` database and
`liska-baseline-owner/2` envelope that atomically owns the unchanged plan,
checkpoint/2 and journal/3 reservations under complete-inventory CAS. Production
wiring and Claude live requests remain later.

## Provider baseline owner/2 atomic reservation — 2026-11-08

Branch `codex/provider-baseline-owner-v2` starts from merged main
`e6b8af1056ebc830e84c208078ce92d971750dcb` and records
[ADR-071](docs/adr/071-provider-baseline-owner-v2-atomic-reservation.md). It adds
one fresh rollback-isolated `liska-baseline-owner-v2` physical database and
`liska-baseline-owner/2` binary envelope without changing the old owner,
journal/1/2/3, plan or checkpoint/2 sources.

The database has exactly `owner` and `operations` stores. One fixed owner key
holds exact catalog bytes, unchanged plan bytes/digest and checkpoint/2 bytes;
the second store holds canonical journal/3 records by operation ID. Every read
scans both complete inventories. Every mutation prepares detached bytes first,
then rescans, byte-compares and writes owner plus optional record in one
readwrite transaction. Results are released only after a terminal commit.

The public owner can open/close, create one paused owner, read its complete
snapshot, apply the closed control set, reserve the first deterministic
ChatGPT/Claude item, recover explicitly to paused planning and inspect one exact
reservation read-only. Reservation rehashes the provider-aware conversation key
and atomically adds only a revision-0 active/open/reserved record with its
immutable link, charge and observation. Every returned value retains
`executionAuthorized: false`.

Fresh handles never regain mutation authority merely by opening. Pause,
recovery, close, cancellation and failed mutations rotate or fence the session;
delayed-hash tests prove stale reservation continuations issue no later write.
Transaction and open uncertainty retain the accepted terminal-event discipline
and never authorize retry or replacement IDs.

Admission permits at most 16 lifetime operations/links/charges, 128 checkpoint
observations, 64 windows and 16 reservation slots per window. Journal/3 records
must retain their exact 64 KiB canonical/control headroom, and active
checkpoints must retain mandatory pause/restart headroom. In-flight, unknown,
awaiting-resolution or nonzero-revision records are corruption in this
reservation-only domain.

Focused acceptance passes 28 files / 435 tests, including 60 owner behavior
cases and six exact architecture cases. Project TypeScript, scoped zero-warning
ESLint, focused Prettier and diff checks pass. Independent review reports ready
with no material finding.

Full coverage passes 357 files with one skipped and 12,113 tests with three
skipped: 95.28% statements, 91.89% branches, 98.40% functions and 97.48% lines.
Global lint has zero errors and the unchanged 55 warnings; full Prettier, Idea
Threads 9/37, documentation links 91/91 and the zero-vulnerability production
audit pass. The guarded production build/ZIP passes. Fresh `dist` contains 65
files / 6,087,953 bytes with no provider-owner-v2 markers. The 2,792,264-byte
ZIP has SHA-256
`4935ccbe44cafe2dfa3b3a779d0f1517dd663ff8aa044fd3813cc8a422a3b592`.

Current-head GitHub gates remain pending. The source is unwired: there is no
production consumer, execution port, provider request, evidence writer,
destination, retry, settlement, migration, deletion, automatic continuation,
account-wide baseline, scheduler, UI or living-memory authority. The next gate
is a separate native Chromium storage-only harness for owner/2;
lifecycle/evidence integration and live Claude work remain later decisions.

## Provider owner/2 native storage harness — 2026-11-09

Branch `codex/provider-owner-v2-native-harness` starts from merged main
`e57bfb53f171b63ec8c00c3b0b4a836125fb885a` and records
[ADR-072](docs/adr/072-provider-owner-v2-native-storage-harness.md). It adds a
second independent direct opt-in MV3 harness without changing production source,
configuration, package scripts, manifest, lockfile, committed `dist` or the
accepted ADR-068 harness.

The exact zero-permission manifest has empty permissions/host permissions, one
tab-opened Options page and a fixed `connect-src 'none'` CSP. The builder emits
only manifest, HTML, runner JS and CSS beneath guarded `test-results`; it rejects
unknown output, remote/runtime imports, extension/Web Storage, clipboard,
worker or dynamic-code authority. Its exact real owner/2 closure contains 37
source and 38 runtime modules and requires no source replacements.

The fixed 13-row scenario exercises one mixed ChatGPT/Claude and one independent
Claude lifecycle. A real post-read SHA gate lets one handle commit a complete
reservation while the stale handle fails exactly with `revision-conflict`.
Independent native-store reads verify owner/record bytes, link, charge and
latest observation. Exact/absent inspection writes nothing; close/reopen requires
explicit recovery; active-to-paused and repeated paused recovery preserve the
reservation; pending work blocks another item. The second lifecycle proves a
same-handle pause fences a stale reservation before a fresh handle preserves
paused recovery, activates and reserves Claude. No execution port exists.

The guarded factory denies seven production/legacy/foreign/wrong-version actions
before native IDB. Cleanup releases gates, drains work, closes handles and
requires two exact database deletions before PASS. The page installs counted
throwing fetch/XHR/WebSocket/EventSource/beacon sentinels before any IDB open and
returns fixed capped integers only.

Focused acceptance passes 13 files / 152 tests; the new harness contributes 46
cases. TypeScript, scoped zero-warning ESLint, focused Prettier and diff checks
pass. Independent review reports ready with no material finding. The first full
coverage pass exposed three missing exact test-builder exceptions; after narrow
corrections, the second full pass is clean at 358 files plus one skipped and
12,159 tests plus three skipped: 95.29% statements, 91.91% branches, 98.41%
functions and 97.49% lines.

Global lint has zero errors and the unchanged 55 warnings; full Prettier and the
zero-vulnerability production audit pass. The direct harness runner is 155,137
bytes with SHA-256
`f3fc628d099d08c4832ea6db57a849d482371b54baa707be9c0a9fe27a168e97`.
The guarded production build/ZIP passes: fresh `dist` remains 65 files /
6,087,953 bytes with zero harness markers; the 2,792,264-byte ZIP has SHA-256
`fc07883da5fa691ffc50ce6b889a5cd89ef36157b2de507f15db093d9e7358dd`.

After explicit user confirmation, the exact generated directory was installed
as a separate unpacked Comet extension. One continuously visible Options-page
run returned overall PASS with all 13 rows PASS, `elapsedMs: 249` and
`maxGapMs: 21`. Cleanup reported 18 exact opens, two exact deletes and two
completed deletions; network calls were zero. Local receipt
`LISKA-PROVIDER-OWNER-V2-NATIVE-20261109` retains only the fixed row/status/
integer payload.

Current-head GitHub gates remain pending. This closes only native synthetic
storage/CSP/WebCrypto/IDB scheduling. It does not prove browser crash/power-loss
durability and adds no provider/account access, real Claude request, destination,
execution, settlement, retry, automatic continuation, account-wide baseline,
scheduler, UI or living-memory authority. The next separate gate is an owner/2
lifecycle/evidence port.

## Provider owner/2 journal/3 lifecycle port — 2026-11-10

Branch `codex/provider-owner-v2-lifecycle` starts from merged main
`80b7efcd17c30139d76df822e0c8e59f5780d7d0` and records
[ADR-073](docs/adr/073-provider-owner-v2-lifecycle-port.md). It adds one unwired
provider-closed lifecycle/evidence port to the existing owner/2 database without
changing its physical version, stores, envelope, plan, checkpoint or journal/3
schemas.

The exact owner-bound port exposes only read, claim, consume, mark unknown and
record producer receipts. Identity binds the plan digest, full provider-aware
item and operation/attempt/capture IDs. The monotonic caller clock is captured;
regression revokes the session. No reservation, checkpoint control, transaction,
adapter registration, settlement or retry authority crosses the port.

Claim requires one exact active/open/reserved journal/3 record and no competing
reserved/in-flight/unknown work. It atomically replaces the record with
in-flight bytes and appends the matching checkpoint observation. Only after a
known terminal commit may it mint a token. A concurrent stop after commit returns
the committed record with `dispatch: revoked`; an unknown commit remains a fixed
outcome-unknown error.

Consume burns the opaque token before its first await, checks the exact operation
and complete claimed inventory in a serializing two-store transaction, performs
one final same-session fence and invokes the injected callback outside IDB. The
token is never restored. This guarantees at most one callback per capability,
not exactly-once external effects or global cross-handle cancellation.

Pause, restart and explicit execution interruption revoke dispatch before
persistence awaits. In-flight work becomes unknown and planning pauses with one
atomic record/checkpoint observation. Provider-selected strict ChatGPT or Claude
receipts may later revise an exact in-flight/unknown record to
awaiting-resolution. The owner computes provider tag, adapter version, hash
outcome and complete adaptation; callers supply no assessment. Consistent
evidence is not settlement, and no next item is reserved automatically.

Admission now accepts exact open reserved/in-flight/unknown/awaiting records,
requires immutable links and charges plus an exact latest revision/full-record
digest, and permits observation history to exceed record count. At most one
record may remain pending. Reserved records must stay active; canonical forged
reserved/paused bytes are rejected even with a recomputed latest digest. A
transient replay outage for historically available evidence returns
`read-failed`, not false corruption.

Execution headroom is validated on read/reopen and every commit. The retained
checkpoint revision/observation budgets remain 4/3, 3/2, 2-or-1/1 and
1-or-0/0 for active reserved, in-flight, unknown and active-or-paused awaiting
states. Record-revision budgets are separately 5/4/3/0 so
awaiting-resolution plus its control projections still fit. Exact boundary
tests prove reserved `M−5` → in-flight `M−4` → unknown `M−3` → evidence `M−2`;
adjacent overfull states fail before an effect or late write. Paused
reservations remain readable but activation revalidates the full active budget.

The parent focused matrix passes 31 files / 542 tests across provider owner,
checkpoint/2, journal/3, baseline plan/owner, architecture and the storage
harness. The final provider-owner suite passes 7 files / 121 tests. TypeScript,
scoped zero-warning ESLint, focused Prettier and diff checks pass. Independent
review found and closed two material gaps: canonical reserved/paused admission
and undercounted future awaiting control revisions. Final re-review reports
ready.

The ADR-072 storage scenario remains unchanged and passes 46 tests. Its exact
closure grows to 39 source / 40 runtime modules; the rebuilt 172,353-byte runner
has SHA-256
`5e660a7ded0e2f7a3087fddf6863b1259344a3a6425ae84bed1989cfe3aba19e`.
That historical native storage PASS does not certify the newly added lifecycle
or token races.

Full coverage, global lint/format, Idea Threads/documentation, dependency audit,
production build/ZIP and current-head GitHub gates were the remaining local
acceptance set. Full coverage now passes 360 files plus one skipped and 12,222
tests plus three skipped: 95.31% statements, 91.93% branches, 98.43% functions
and 97.50% lines. Global lint has zero errors and the unchanged 55 warnings;
full Prettier, Idea Threads 9/37, documentation links 93/93 and the
zero-vulnerability production audit pass. The guarded production build/ZIP
passes: fresh `dist` remains 65 files / 6,087,953 bytes with zero lifecycle
markers; the 2,792,264-byte ZIP has SHA-256
`0f47af77431d0f6395e1fa162f1c20dbf62b543e0a7fb460c7c2c886ba07679d`.

Current-head GitHub gates remain pending. The source is still unwired: no
provider request, capture/stage/attachment pipeline, destination, production
entrypoint, UI, live account scope, traversal, settlement, retry, automatic
continuation, account-wide baseline, scheduler or living memory is added. The
next separate gate is zero-permission synthetic native lifecycle acceptance
before any manually authorized provider operation.

## Provider owner/2 native lifecycle harness — 2026-11-11

Branch `codex/provider-owner-v2-lifecycle-native` starts from merged main
`2d8cad804c3c1f13d2bf105df2d6f730c3a89103` and records
[ADR-074](docs/adr/074-provider-owner-v2-native-lifecycle-harness.md). It adds a
third independent test-only MV3 Options extension for the exact unwired
owner/2 lifecycle/evidence closure. The manifest has zero permissions and host
permissions, `connect-src 'none'`, no background/content script, and no
production package/config entrypoint.

The fixed 13-row native matrix covers the guarded database, single-use claim
and consume, pause/restart late evidence, known-commit revoked dispatch, final
consume fencing, a true two-owner claim CAS, complete-inventory consume fencing,
explicit interruption, physical evidence-transaction abort, exact cleanup,
visible timing and zero network calls. Synthetic callbacks only count local
invocation and return strict synthetic provider receipts; no provider, capture,
attachment, file or vault effect exists.

The first installed-Comet run passed 12/13 rows and failed only the atomic-abort
row while cleanup and network denial stayed green. That failure exposed a
harness-only native event-order race hidden by fake IndexedDB: the owner's
earlier `onabort` handler could reject its Promise before the later test
observer counted the same abort. The narrow fix now awaits the real matched
transaction terminal under the existing 1.5-second bound. Exact
`transaction-aborted`, request-success, `[1,0,1]` terminal counts and independent
byte equality for both stores remain mandatory. Delayed, missing and per-store
mutation regressions prove the distinction; independent re-review reports ready.

The corrected harness passes 65/65 cases, and the current focused harness plus
owner lifecycle/fault matrix passes 3 files / 115 tests. The unrelated v2
headroom file that timed out under the overloaded full-coverage worker passes
3/3 alone. The earlier full candidate coverage remains 361 files plus one
skipped and 12,283 tests plus three skipped at 95.31% statements, 91.93%
branches, 98.43% functions and 97.50% lines; the correction changes only the
test harness and its tests. A later host-contended all-suite coverage attempt
was stopped after several timeout-only failures and is not acceptance evidence.

TypeScript and production build/ZIP pass. Global lint has zero errors and the
unchanged 55 warnings; scoped harness lint has zero warnings, and full Prettier
and diff checks pass. Production-only audit reports zero vulnerabilities. The
full development tree now reports 13 moderate `minimatch` findings through
lint/architecture tooling with no available fix, and no force-update was made.

The exact build contains 39 source / 40 runtime modules. The 184,971-byte
runner has SHA-256
`73d7b56c23a7512751c2882f6f088768223ffd5f4ccde06a38be932f4a3d07c8`.
Fresh production `dist` remains 65 files / 6,087,953 bytes with zero lifecycle
markers. The 2,792,264-byte ZIP has SHA-256
`18dbd0606502eb4a0ab87948ee0acbed4dd96fba7c157e26012fd66be9c9f6b5`.

After explicit confirmation, only the lifecycle harness was reloaded in Comet.
One continuously visible corrected run returned all 13 rows PASS in 1,356 ms
with a 26 ms maximum gap, cleanup `[77,9,9,7]` and network `[0]`. The local
content-free PASS and earlier FAIL receipts retain the regression provenance.

Current-head GitHub CI, Code Review and Security Review remain pending. This
closes only synthetic native owner/2 lifecycle/token/evidence acceptance. It
adds no provider/account access, production wiring, settlement, retry,
automatic continuation, account-wide baseline, scheduler or living memory. A
manual provider-bound operation remains a separate explicit provider,
account/scope, capability, request-budget and stop-condition decision.

## Claude account baseline catalog contract — 2026-11-18

Branch `codex/claude-account-baseline-v1` starts from merged main
`91c4f49e45c6f08736239154c3acac7d99b53e7b` and records
[ADR-075](docs/adr/075-claude-account-baseline-catalog.md). The user explicitly
opened a full current-personal-account Claude backup attempt, allowed to proceed
through bounded resumable manual iterations. The daily scheduler remains a later
decision.

The first slice adds a pure, unwired
`liska-claude-account-baseline-catalog/1` contract. It projects only the exact
detached ADR-053 `observed_page` shape plus a matching opaque manual-personal
scope attestation. Output contains fixed provider `claude`, the existing opaque
scope key, deterministically sorted conversation IDs and optional existing
opaque marker source/token. Raw organization/workspace values, email, title,
summary, settings, response/request bodies, URLs, headers and credentials never
enter the result.

Every catalog is explicitly active-only:
`active=terminal-observed`, `archived=unobserved`, `accountComplete=false`.
Empty, short, twelve-record and full thirty-record pages retain that same
incomplete meaning. Missing markers stay absent and marker equality grants no
skip or capture authority. Published objects are detached and deeply frozen;
duplicates, malformed/foreign identity, mismatched or unresolved scope, unsafe
object shapes and bounded-limit violations fail closed.

The new source remains import-isolated because ADR-053's observation module is
intentionally frozen against production consumers. Runtime tests pass a real
ADR-053 parser result into the new contract. A TypeScript compiler-program test
checks exact compatibility in both directions and requires TS2322 for a
deliberately drifted shape, so ordinary CI now proves the type boundary rather
than merely transpiling it.

No existing tracked source/configuration file changes. The new architecture
guard pins all five source modules and proves zero network, browser, storage,
clock, timer, journal, snapshot-catalog, capture, export, destination, retry,
cursor, scheduler, UI, package, build, manifest or production consumer.

The new slice passes 4 files / 106 tests. The current relevant matrix passes 7
files / 276 tests including the unchanged ADR-053 observation, comparison and
frozen-boundary suites. Independent review found and closed the ineffective
compile-time-test gap and now reports ready. Full TypeScript, scoped zero-warning
ESLint, Prettier, diff, Idea Threads 9/37 and documentation links 95/95 pass.
Global lint has zero errors and the unchanged 55 warnings; the production-only
dependency audit reports zero vulnerabilities. The complete development tree
now reports 19 transitive tooling findings (nine moderate, ten high) through
`minimatch`/`picomatch`; the proposed high-severity force fix would install a
breaking Vitest version, so no lockfile or dependency change is included here.

The guarded production build/ZIP passes. Fresh `dist` remains 65 files /
6,087,953 bytes with zero Claude-baseline markers. The 2,792,264-byte ZIP has
SHA-256
`08b2ff418a48258ef19cd11f504c6d2a91f8a87d0ffbd36c3597d9969d0eb39a`.
Current-head GitHub gates remain to be completed for this branch.

This catalog is not `liska-snapshot-catalog/1` and no fake capture manifests are
created. It also does not widen provider owner/2, whose accepted snapshot source
and lifetime limits are unsuitable for a full account baseline. The next slice
is a trusted user-clicked Claude list probe with a hard four-request budget,
serial active/archived reads and content-free aggregate evidence. After real
scope, terminal and pagination facts are known, a fresh rollback-isolated
account-baseline owner will persist pages, cursor, targets and per-iteration
progress before any detail capture begins.

## Bounded Claude active/archived list probe — 2026-11-18

Branch `codex/claude-list-probe-v1` starts from merged main
`f6f0886ed963abef387e127fdcc44879b71ca37c` and records
[ADR-076](docs/adr/076-bounded-claude-list-probe.md). It adds one trusted popup
action for a selected existing `https://claude.ai/chat/{uuid}` tab. Existing
manifest permissions are unchanged.

The popup/background lifecycle pins the exact selected route and document before
running one self-contained ISOLATED-world diagnostic, then repeats pinned
document and selected-route checks afterward. Only the exact popup sender and a
real trusted click are admitted; startup, synthetic clicks, content scripts and
copied popup URLs send no request.

The probe charges before each serial GET and has a hard total cap of four:
active and archived `offset=0` pages, followed only when `has_more=true` by one
explicit `offset+30` continuation hypothesis for each partition while budget
remains. The hypothesis is reported as evidence, not accepted pagination
semantics. There are no detail calls, retries, redirects, UI list gestures,
reloads, scrolling, downloads, destinations, persistence, catalog/journal
mutation or scheduler behavior.

One absolute page deadline, a 512 KiB body bound and explicit cancellation own
every transport. Unread bodies are aborted/cancelled on all early exits and late
fetch settlement. A global lock survives a background timeout until the actual
pinned script finishes, so a late probe cannot overlap another run.

A sticky background tab latch sends a document-pinned, invocation-token-bound
marker into the same ISOLATED world. A→B→A navigation aborts the active fetch,
sets sticky state and prevents later dispatch. The lock also waits for late
marker settlement; only the owning invocation removes its private state.

Because exact identity-header spellings remain unknown, this version reads and
returns only at most eight bounded relevant header names. It never reads their
values for identity, keeps every scope flag false and the fingerprint null, and
finishes `scope-unresolved` after bounded evidence collection unless another
error wins. That result cannot admit ADR-075's catalog yet.

The detached result contains only fixed codes, bounded counts, page and
pagination flags, unresolved scope flags and safe header names. URLs,
conversation IDs, markers, titles, summaries, bodies, header values,
account/organization/workspace values and arbitrary errors never cross the
injected boundary.

The current focused/adjacent matrix passes 9 files / 304 tests. The broader
pre-fix suite reached 12,417 passes and exposed message-inventory/hash drift;
both were corrected and their suites pass in the current focused matrix. Full
TypeScript, zero-warning lint for the new modules, wiring lint with zero errors,
Prettier and diff checks pass. Global lint has zero errors and the unchanged 55
warnings; Idea Threads 9/37 and documentation links 96/96 pass. Production-only
audit reports zero vulnerabilities; the unchanged development-only tooling tree
retains the separately recorded 19 transitive findings.

Independent review found and closed four material lifecycle gaps:
timeout/lock overlap, unread-body leakage, fuzzy scope resolution and A→B→A
dispatch continuation; final re-review reports ready. The guarded production
build/ZIP passes. Fresh `dist` contains 65 files / 6,110,959 bytes; probe markers
appear only in the expected popup/locales/constants/service-worker artifacts.
The 2,797,903-byte ZIP has SHA-256
`72a80b0091e16fa1a1441f957cb6e6f30e6081141a26403a7e3edb8ede0d68ae`.

No live Claude or browser action has occurred. Current-head GitHub gates remain.
The next action is one user-confirmed extension reload and one trusted live
click; it may establish current list/header evidence but performs no detail
capture or File write.

## Claude list probe v1 live stop and v2 banner evidence — 2026-11-18

Branch `codex/claude-list-probe-verification-banner` starts from merged main
`e8b8de368596009222d66b31b4e7869047b0b17f` and records
[ADR-077](docs/adr/077-claude-list-probe-verification-evidence.md).

Comet's installed Liska source was identified as the generated `dist` beneath
the old Documents checkout rather than the current worktree. The old 65-file
installed build was moved intact to
`dist-backup-codex-20261118-claude-list-probe`; the reviewed PR141 build was
copied to the original installed path and every relative file SHA-256 matched
the source. Nothing in the backup was deleted.

One ordinary short Claude chat was selected on a clean `/chat/{uuid}` route.
After explicit action-time confirmation, one trusted v1 popup click returned
`stopped / auth-verification-required` with zero dispatches, pages and records
and unresolved scope. No provider request, detail capture, download or persistent
write occurred. Local receipt
`LISKA-CLAUDE-LIST-PROBE-V1-VERIFICATION-20261118` retains only reviewed head,
fixed code and zero counts.

ADR-053 had already shown that this reply-verification banner can coexist with
successful existing-list reads. The narrow correction therefore versions the
result as `liska-claude-list-probe/2` and adds mandatory content-free
`verificationPresent`. Banner presence is latched but no longer stops the
read-only diagnostic, resolves scope or creates a fingerprint. The retired
`auth-verification-required` code and every `/1` or mixed result are rejected.

Actual `401`/`403` responses remain `auth-required` hard stops after one charged
dispatch with signal abort and unread-body cancellation. Cap-four seriality,
absolute deadlines, document/invocation pinning, navigation abort, global lock
and every no-detail/no-output boundary remain unchanged. Popup output now reports
the verification observation as localized yes/no.

The corrected current focused/adjacent matrix passes 9 files / 310 tests. Full
TypeScript, zero-warning lint for the probe modules, wiring lint with zero errors,
Prettier and diff checks pass. Global lint has zero errors and the unchanged 55
warnings; Idea Threads 9/37 and documentation links 97/97 pass. Production-only
audit reports zero vulnerabilities.

Independent re-review reports ready. The guarded production build/ZIP passes.
Fresh `dist` contains 65 files / 6,111,562 bytes. The 2,798,108-byte ZIP has
SHA-256
`78b665fc103dc7f55e862da270c520af049f54098454779c649ef4e70be2b9fc`.
V2 markers appear only in the expected popup and service-worker bundles.

No v2 live Claude/browser action has occurred; current-head GitHub gates remain
before a separately confirmed retry.

## Claude list probe v2 route stop and v3 exact hints — 2026-11-18

Branch `codex/claude-list-probe-route-hints` starts from merged main
`c36c5f935f6737aaaf04e8ebb7cbe7f24cef3a76` and records
[ADR-078](docs/adr/078-claude-list-probe-route-hints.md).

The reviewed v2 build replaced the installed v1 `dist` with exact relative-file
SHA-256 reconciliation; v1 remains intact in
`dist-backup-codex-20261118-claude-list-probe-v1`. One newly confirmed v2 click
on the same clean Claude chat returned
`stopped / route-organization-unresolved`, zero dispatches/pages/records,
unresolved scope and verification observed. No provider request or output
occurred. Local receipt
`LISKA-CLAUDE-LIST-PROBE-V2-ROUTE-UNRESOLVED-20261118` contains only reviewed
head, schema, fixed stop and zero-count facts.

Resource timing had no usable organization route after reload. V3 therefore
adds exact self-contained reconciliation of three already accepted non-secret
page hints: bounded exact list/current-detail resource routes, an exact current-
conversation Anthropic verification link and exactly one named
`localStorage.getItem('ccd-sync-org')` read. Storage is never enumerated and raw
IDs never leave the injected world.

The result schema becomes `liska-claude-list-probe/3` with mandatory closed
`routeOrganizationEvidence`: resource timing, verification link, named storage,
multiple consistent or unresolved. One unique ID permits requests; agreeing
source classes are explicit; conflict or absence stops before fetch. Every
authority-bearing verification-link query parameter must occur exactly once, so
missing or duplicate `org`, `return_to` or `return_path` values are rejected even
when duplicates agree.

Scope remains names-only unresolved and every v2 request, privacy, deadline,
body-cancellation, document/invocation, navigation and lock boundary remains
unchanged. Popup output shows only the evidence class, never the route value.

The corrected current focused/adjacent matrix passes 9 files / 326 tests. Full
TypeScript, strict probe lint, wiring lint, Prettier and diff checks pass.
Global lint has zero errors and the unchanged 55 warnings; Idea Threads 9/37 and
documentation links 98/98 pass. Production-only audit reports zero
vulnerabilities.

Independent review found and closed duplicate-query ambiguity and reports ready.
The guarded production build/ZIP passes. Fresh `dist` contains 65 files /
6,114,178 bytes. The 2,798,840-byte ZIP has SHA-256
`359016e7f883ee8a50b92723e2f3e1c4559d6855eec2171bc40cb154976ab350`.
V3 markers appear only in the expected popup and service-worker bundles.

Current-head CI, Code Review and Security Review passed for exact reviewed head
`97945fe27e95ed6e68c8ed117c84a1beb35d09a2`; it merged as `410cc764`.

On 2026-11-20 the reviewed v3 `dist` replaced the installed v2 tree after exact
relative-file SHA-256 reconciliation. V2 remains intact as
`dist-backup-codex-20261120-claude-list-probe-v2`. One newly confirmed click on
the same clean Claude chat returned `stopped / scope-unresolved`, two requests,
two pages, twelve aggregate records, unresolved scope, verification observed and
multiple consistent route hints. This proves live route resolution and bounded
list reads only; it does not prove active/archive allocation, twelve unique chats,
authenticated account/workspace scope or account completeness. No retry, detail
capture, catalog admission or baseline execution followed.

## Claude list probe v4 evidence-only — 2026-11-20

Branch `codex/claude-list-probe-v4-evidence` starts from base main
`4a2c29785e2e052c7f27137562ac2dad3f1b3ee3` and records [ADR-079](docs/adr/079-claude-list-probe-v4-evidence-visibility.md).
The offline `/4` slice adds exact per-page and global archive-flag evidence,
reconciliation, producer-order/prefix and pagination checks, and atomic page
admission. Scope remains unresolved with a null fingerprint; candidate header
names are names-only, not scope proof. The popup uses a compact `textContent`
evidence card in its scroll area. No request, retry, value read, persistence,
catalog, owner, capture/export or scheduler authority was added.

The v3 live result remains two requests, two pages and twelve aggregate records,
but its popup omitted page/header-name evidence and zero archive mismatches did
not distinguish missing or non-boolean flags. Focused 4-file / 219-test and
adjacent 16-file / 590-test matrices pass. TypeScript, Prettier, Idea Threads
9/37, documentation links 99/99 and production build/ZIP pass; project lint has
zero errors / unchanged 55 warnings and the production audit has zero
vulnerabilities. Independent review reports ready. A synthetic 380px visual
smoke passed.

An earlier pre-review full suite attempt reached 12,523 passing / 3 skipped tests
but one unrelated native owner-lifecycle `missing-observer` scenario exceeded
its five-second JSON window under parallel load. That exact scenario passed 1/1
and its full file passed 65/65 in isolated reruns. Current-head CI remains the
full-suite gate after final validator tightening. Fresh `dist` has 65 files /
6,121,311 bytes. The 2,800,776-byte ZIP has SHA-256
`5fcf4aa6252b6ecd9ab7484c6644fab2c6a20f7c9c453adc55f0e82fc26c2896`.

Exact-head GitHub reviews and live/installed acceptance are not complete; no v4
provider run has occurred. Next gate: reviewed exact head, fresh action-time
confirmation, one install and one click, content-free receipt, no automatic
retry.

## Claude list probe v4 live page evidence — 2026-11-20

Branch `codex/claude-list-probe-v4-live-evidence` starts from merged main
`34901bc3b52d7163212ac24755629a953e4606b9`. Reviewed producer head
`87310e556f1ab986c577dad2f0ce8336a304a925` was installed after exact
relative-file SHA-256 reconciliation. The prior v3 installation remains intact
as rollback `dist-backup-codex-20261120-claude-list-probe-v3`.

One confirmed click, with no retry, returned `stopped / scope-unresolved`,
verification true and route evidence `multiple-consistent`: 2 requests, 2 pages
and 12 records. Active offset 0 was terminal with 12 records, 12 valid UUIDs,
12 bounded markers, 12/12 boolean archive flags and 0 mismatches. Archived
offset 0 was terminal with zero records and zero counts. Duplicate count and
cross-partition overlap were both 0. Pagination was not exercised; no observed
continuation was pending.

Only the candidate header names `anthropic-organization-id` and
`anthropic-workspace-id` were observed; no values or record content are
retained. Receipt `LISKA-CLAUDE-LIST-PROBE-V4-PAGE-EVIDENCE-20261120` is
local-only. This does not establish account completeness, general pagination,
archival deletion coverage, or authenticated personal account/workspace scope.
Exact route evidence stays local-only. Next gate: a separately reviewed exact
scope contract may read only those two names and must prove value grammar,
cross-page consistency, route-organization match, privacy-preserving fingerprint
and a manual personal-scope boundary; no implementation is authorized here.

## Claude list probe v5 header-pair observation — 2026-11-20

Branch `codex/claude-list-probe-v5-header-pair` starts from base main
`80c88e9169676a224a141fe999581ffef1a3bb4e` and records [ADR-080](docs/adr/080-claude-list-probe-v5-header-pair-observation.md).
The offline `/5` contract reads only values of the two exact organization and
workspace header names observed by v4, after the existing transport gates. It requires an
exact lowercase route-matching organization UUID and a case-sensitive,
project-bound workspace envelope, then compares the raw pair across pages.
A fresh per-invocation token scopes SHA-256 page linkage to the pinned run;
raw values remain inside the pinned page, while the transient fingerprint is
never rendered, persisted, exported, copied, or retained in receipts.
Pages and scope evidence commit atomically, and late crypto completion is fenced.

The popup may show only a localized observed/not-observed boolean and warns
that account completeness is unproved. Every result remains stopped; positive
scope requires an exhausted schedule, no pending continuation, and matching
page fingerprints. No catalog, owner, persistence, capture/export, endpoint,
permission, or scheduler authority is added. Focused core/popup/architecture
tests pass 274/274 and adjacent tests 16 files / 590; TypeScript, scoped lint,
Prettier, and diff checks pass. Project lint has zero errors / unchanged 55
warnings and the production audit has zero vulnerabilities. Fresh `dist` has 65
files / 6,125,112 bytes. The 2,801,704-byte ZIP has SHA-256
`8d8afa2670b00e2b632c4d6f5bc89c400dbad2ebb8eab98a62e4c24169f7a4bc`.
Independent code and senior reviews report ready; locale validation is
static-only. Exact-head GitHub gates and live acceptance remain incomplete.
A future live value-reading gate requires those gates plus fresh explicit
confirmation and one click without retry.

## Claude list probe v5 installed live header-pair observation — 2026-11-20

The reviewed producer head `fa5ea83` is an ancestor of docs base main `1719fff`.
Its installed files matched by exact relative-file SHA-256 reconciliation; the
v4 rollback remains at
`dist-backup-codex-20261120-claude-list-probe-v4`. One user-confirmed click with
no retry returned `stopped / scope-observed`, verification true and
`multiple-consistent` route evidence: two requests, two pages and twelve
records. Active offset 0 was terminal with 12 records, 12 valid UUIDs, 12
markers, 12/12 boolean archive flags and zero mismatches; archived offset 0 was
terminal with zero records/counts. Duplicates and cross-partition overlap were
zero. Pagination was not exercised and no continuation was observed pending.

The exact pair `anthropic-organization-id` and `anthropic-workspace-id` was
observed consistently in this diagnostic. Its run-scoped fingerprint existed
internally, but neither fingerprint nor raw header values appeared in rendered
output or were retained in the git-ignored local content-free receipt
`LISKA-CLAUDE-LIST-PROBE-V5-HEADER-PAIR-20261120`; the receipt is private-route-
free. This does not prove account completeness, general pagination,
deletion/archived-history completeness, provider workspace semantics,
authenticated personal scope, stable cross-run identity, catalog admission,
baseline execution, capture/export, or scheduler authority. The next gate is a
separately reviewed semantic/personal-scope/catalog bridge; no automatic
baseline follows.

## Claude account catalog projection core — 2026-11-24

[ADR-081](docs/adr/081-claude-account-catalog-admission.md) adds the offline,
production-unwired catalog admission core on main base `dbd5d6b`. It rejects
composition of reviewed receipts: counts cannot bind active target identities
to the pair seen by `/5`. A future collector must acquire both together in one
pinned, manually attested run. The core consumes only exact bounded projected
data, one terminal active offset-0 page and one terminal empty archived offset-0
page. It uses an injected SHA-256 dependency to derive a stable, linkable scope
pseudonym in a new domain, separate from the transient `/5` fingerprint.

The existing `/1` catalog retains sorted identities and opaque markers with
active terminal, archived unobserved and incomplete account coverage. Only the
new companion admission evidence records the caller-projected terminal-empty
archived page; it reports both account completeness and execution authority
false. No raw scope-pair field, digest preimage, `/5` fingerprint, route, body or
presentation field is retained. Exact raw-value aliases are rejected; opaque
marker substrings remain trusted caller projections rather than a broader
privacy claim. `/5` producer/contract, popup, service worker, manifest, storage
and live behavior remain unchanged.

Focused Claude baseline, boundary and documentation-link tests pass 7 files /
247 tests. TypeScript, zero-warning scoped ESLint, scoped Prettier, the idea
thread validator and `git diff --check` pass. The repository-wide run completed
12,653 tests with three skips and one known load-sensitive native-harness
`missing-observer` timeout; that exact scenario then passed 1/1 and its complete
file passed 65/65 in isolated reruns. Full lint passes with zero errors and the
unchanged 55 warnings. Production build/package passes, and the 65-file /
6,125,112-byte `dist` remains byte-identical to the installed reviewed `/5`
build because the new core is unwired.

The user reconfirmed the end goal of a full current-personal Claude backup
through normal Liska, with provider reads, File downloads and resumable
batches. Next gate: a storage-only rollback-isolated paused inventory owner,
accepted before any new live read. The subsequent `/6` collector must perform
exact same-document acquisition, raw-pair equality and late-result fencing, then
commit through that owner before reporting success. Owner-bound detail/File
execution remains a later gate. No installed run, storage, capture, download or
scheduler was added here.

## Claude account baseline owner v1 — 2026-11-24

[ADR-082](docs/adr/082-claude-account-baseline-owner-v1.md) implements the
rollback-isolated storage gate, outside the production build. Its fixed
IndexedDB v1 domain has one store/key and admits one immutable paused revision-0
envelope with the exact ADR-081 result plus pending IDs, not copied markers.
It stores at most 30 targets and caps canonical UTF-8 at 65,536 bytes;
the fully populated worst-escaping case fits in 53,291 bytes. Account
completeness and execution authority remain false.

One insert-only transaction inspects exact keys and releases success only
after commit. Exact seed confirmation is idempotent, different seeds conflict,
and corrupt/unsupported data is never overwritten. An observed abort proves
rollback; missing terminal evidence fences the handle until truth is inspected
by a fresh read. No prior DB, provider, capture, download or scheduler is wired.

Focused owner/admission, architecture, harness and documentation-link checks
pass 9 files / 290 tests. On 2026-11-25 one isolated Chrome for Testing profile
loaded the separate zero-permission harness and one trusted click returned exact
PASS rows `cancel`, `close`, `race`, `reopen`, `cleanup`; no retry followed. The
32,547-byte runner has SHA-256
`01824d8b426cc4aaa04621d77fa04f443b071157a794af7b53651e67f0f51205`.
All temporary profiles were removed, no provider request occurred and production
Liska was unchanged. Local-only receipt
`LISKA-CLAUDE-ACCOUNT-OWNER-V1-NATIVE-20261125` closes native storage acceptance.
The authorized full current-personal backup remains the goal, not work done by
this storage slice. Reviewed `/6` must next acquire, admit and commit before
public success. Owner-bound detail and File delivery remain later gates before
resumable manual batches.

The repository-wide run completed 12,687 tests with three skips and 13 failures
under sustained load. One was a real broad architecture allowlist omission for
the new test-only builder; the exact allowlist was fixed and passed 4/4 without
weakening production scanning. Nine owner/2 lifecycle cases timed out, then the
complete file passed 65/65 in isolation. Three autoscroll cases timed out in the
full run; the isolated file completed 158/163 before five 30-second timeouts,
and each of those five exact tests passed separately. Full lint passes with zero
errors and the unchanged 55 warnings; build/package passes. The 65-file /
6,125,112-byte production `dist` stays byte-identical to the installed reviewed
`/5` build because the owner is unwired. Current-head CI remains the independent
single-run gate.

## Claude account collector /6 — implementation; installed/live gate pending

[ADR-083](docs/adr/083-claude-account-collector-v6.md) adds a separate Archive
Tools action for the selected personal Claude chat. The trusted click binds its
tab, window and exact URL. An occupied paused owner makes zero provider
requests. A terminal active list missing the clicked chat stops before the
archive; otherwise both pinned offset-zero pages and the exact matching
header pair can be admitted through ADR-081 and committed through ADR-082.

The popup receives confirmed counts and a fixed outcome only. Deadline or
unavailable final verification after native commit preserves confirmed
retention and does not assert that storage was late or the user navigated.
`/5` stays diagnostic. There is no detail request, download or scheduler.

T33 remains pending exact-head review, installed package reconciliation and
one explicit current-personal click with confirmed real catalog retention.
The user's authorized full backup still needs separate owner-bound detail
and File delivery.

## Local account slots and scope-partitioned owners — 2026-11-27

Based on `origin/main` `9817b1b`, PR #152's installed Claude `/6` collector
gate is accepted. One explicit current-personal click committed a paused owner.
The content-free aggregate was requests=2, pages=2, targets=12, markers=12;
active was terminal, archived was terminal and empty, the header pair matched,
and retention was owner-committed. `accountComplete` and
`executionAuthorized` were false; detail requests and downloads were both zero.
T33 is fulfilled. No raw identifier, scope value, or chat content is recorded.

[ADR-084](docs/adr/084-local-account-slots-and-scope-partitioned-owners.md)
records the storage-only PR-1 model: a local display slot maps to one or more
observed scopes, and the owner key is `[provider, slotId, scopeKey]` with
`collectionId` as immutable seed data. The same scope may appear in two
explicit slots; one slot may hold multiple workspaces. This does not establish
provider identity or a human principal. The fresh
`liska-account-catalog-owner-v1` database has separate slots and owners; its
layout is provider-neutral, while schema `/1` accepts Claude only. The accepted
Claude singleton owner v1 and generic execution owner remain untouched. No
network, UI, download, journal, execution, legacy adoption, or production
consumer is wired.

PR-1 validation is offline/fake-IndexedDB only; no native harness or live
second-account/KYC check is claimed. The user explicitly deferred that live
check, so it is not a storage-slice blocker. PR-2 remains a future explicit
copy-only adoption using a noncreating read, canonical validation, new-owner
commit, and read-back; the old owner must not be mutated/deleted/moved and no
silent fallback is allowed. PR-3 may add explicit slot UI and a current-account-
only Claude canary. ChatGPT scope evidence/adapter is separate. Detail/File
baseline work remains later, after those boundaries; a fresh installed
ChatGPT regression after Claude must cover ordinary/long chats, branches,
images/files/attachments/tool results, selected preview, Markdown/HTML/PDF/DOCX,
File and Obsidian, and append/re-export.

## Explicit legacy Claude catalog adoption — 2026-11-27

[ADR-085](docs/adr/085-explicit-legacy-claude-catalog-adoption.md) records the
local PR-2 implementation in `src/account-catalog-adoption/`. It requires an
explicit slot and label, uses `IDBFactory.databases()` to establish that the
exact legacy owner database exists at version 1, and never opens on missing or
unsupported discovery. The source is schema/inventory/canonical-validated in a
read-only transaction; absent and empty are distinct. The original
`collectionId` and admitted baseline are copied through the public new owner
API and the exact `[claude, slotId, scopeKey]` destination is read back. The
legacy owner is never modified, deleted, upgraded or repaired.

The cross-database copy is non-atomic. Exact explicit rerun uses destination
idempotency rather than an automatic retry or replacement collection ID;
conflicts do not overwrite. A committed created/already-created owner remains
the reported outcome if read-back or close fails, and cancellation while
opening the destination can leave only its empty fixed schema. No production
consumer, UI, collector, provider request, download, journal or execution is
wired. Offline/fake-IndexedDB validation reports 1,872 passed and 2 skipped
across 67 files, plus TypeScript, zero-warning scoped lint, Prettier and diff
checks. No native/live, second-account or KYC test is claimed; current-head
GitHub gates remain pending. PR-3 explicit slot UI/collector wiring remains the
next separate gate.

## Explicit account-slot popup and scoped Claude collector — 2026-11-27

Base main `961c109` includes PR #153's slots/owners and PR #154's offline
legacy adoption. PR-3 implements a compact Settings → Archive Tools **Claude
catalog** block with an unselected slot picker for zero/one/many slots, a
disambiguating suffix on every option, **New local slot**, and trusted
**Collect from current tab** / **Copy old local catalog** actions. There is no
modal, new page, Export-tab UI, default/latest choice, or provider-identity
claim in local labels. A new slot is created atomically with its first owner.

Legacy adoption accepts only a new slot, preserves the old owner, and never
reads the current tab. Collection freezes the trusted click's exact tab,
window, and URL before `tabs.query`. After bounded active/archive admission, a
matching scope in an existing slot is observed as `scoped-owner-already-present`
with `owner-existing` and no write; a different scope returns
`slot-scope-mismatch` and is not implicitly added. A new target atomically
creates one paused single-scope owner. The generic collector no longer reads or
writes the legacy singleton and never calls its retained multi-scope storage
capability. Commit and existing-owner post-verification have separate fixed
codes/retention. `accountComplete` and `executionAuthorized` remain false;
detail requests and downloads remain zero.

Inventory may initialize only the empty fixed new database schema. Picker
responses expose local slot IDs/labels; adoption and collection responses stay
content-free. Dedicated popup list/adopt/collect routes retain exact sender and
envelope validation and share the `/5`-/`/6` lock. Popup closure is not
cancellation; reopening only refreshes inventory, with no retry or journal.
No new permission, content script, scheduler, detail read, or download was
added. English/Japanese strings are present; there is no Russian locale.

Local validation: affected worker matrix 467/467 across 22 files; broader run
1,891 passed and 2 existing skips; exact parent matrix 358/358 across 14 files
plus TypeScript/diff; ZIP build and emitted-runtime check passed. ZIP is
2,822,571 bytes, SHA-256
`e092a1504857344459bffbb78df7a3b1525a0bc4324c8d817484fc2a2bdb48ed`. Scoped
lint added zero warnings; four inherited warning categories remain. Exact-head
GitHub gates are pending. No visual, browser, installed, current-account,
second-account or KYC proof is claimed.

After GitHub gates, the next canary is limited to the current account: choose a
label explicitly, copy the old catalog into a new slot, then check the selected
current tab in that slot. Expect existing-scope retention or mismatch/no-write.
Do not test a spare account/KYC; that remains deferred. Fresh installed
ChatGPT regression remains required after Claude and before detail/File work.

Boundary correction before merge: the slot target is frozen before the first
await; exact tab/window/URL evidence is snapshotted from the active-tab query
before dispatch and rechecked by the worker. The shared `/5`-/`/6` provider
lock covers probe and collection only. Inventory and adoption are exact-popup,
bounded local storage routes with their own atomic transaction ownership.

Recovery correction before merge: every popup new-slot click creates a fresh
slot ID. Exact same-target replay belongs to the underlying adoption API, not
the popup. After an uncertain response, close and reopen the extension popup
to inspect local inventory; switching Export/Settings does not refresh or
redispatch anything.

Final candidate correction before merge: after the ordinary-Settings listener
and recovery-copy fixes, the rebuilt 66-file ZIP is 2,822,639 bytes with
SHA-256 `f11126da0d5f4554dd23f87af62a1725487f6c7f459b920229d3cfd9f189d5f7`;
this supersedes the earlier local candidate hash above.

## PR #155 installed current-account slot canary — 2026-11-27

PR #155's reviewed head `9ba4772` was merged as `3445d1f`; exact reviewed-head
ancestry was verified and current-head CI, Code Review, and Security Review
were clean. The reviewed 66-file ZIP (2,822,639 bytes,
`f11126da0d5f4554dd23f87af62a1725487f6c7f459b920229d3cfd9f189d5f7`) was
installed into the existing Comet unpacked extension with rollback preserved.

The popup was visually opened. The compact Settings Claude catalog block,
unselected picker, new-label field, and copy/collect buttons were visible; after
popup scroll, the sticky footer did not obscure actionable controls. This was
not exhaustive visual QA. One explicit local slot label was entered, but no
label, suffix, slot ID, scope key, chat URL/title, or raw identifier is recorded.

Copying the old local catalog returned a created, owner-committed,
verified-and-closed equivalent result, and the original was retained. After
explicitly selecting that slot, **Collect from current tab** returned
`scoped-owner-already-present`: 2 requests, 2 pages, 12 targets, and 12
markers; active was terminal; archived was terminal and empty; the header pair
matched; retention was `owner-existing`; `accountComplete` and
`executionAuthorized` were false; detail requests and downloads were zero. The
existing-owner canary performed no write or replacement.

This accepts installed current-account slot/adoption/scoped-collector behavior
only. It does not establish cross-account identity or isolation, account
completeness, or a full Claude backup. The spare-account/KYC test remains
deferred and is not required for this canary. Next, establish ChatGPT scope and
pass a fresh installed ChatGPT regression before any detail/File baseline work.

## Claude manual baseline and Artifact route acceptance — 2026-11-27

The final installed candidate was rebuilt after the source diff. Its `dist`
contains 66 files / 6,205,578 bytes; the packaged ZIP is 2,822,822 bytes with
SHA-256
`517b396cc94231baa68dc5d739ddecb64497f4cf202c6c5f202a10ac189c8ff6`. The
previous installed build was preserved separately for rollback.

One bounded sequential pass covered the 12-target current-personal Claude
catalog. Each target retained an exact raw/manifest pair. Nine nonempty targets
also retained canonical/Markdown; three truly empty targets retained only
raw/manifest, with no invented canonical/Markdown. The assembled snapshot is 42
files / 2,187,461 bytes. The latest capture set was copied preserve-only outside
the repository, with File and Obsidian copies matching hashes and lengths per
capture. This is manual bounded evidence, not an account runner.

Ordinary Artifact selection shared the legacy `#markdown-artifact` surface but
carried an exact route suffix. The extractor initially fell through to legacy
report handling; background sender validation then rejected both inline and
staged companion writes, leaving Markdown without raw/manifest/canonical. A
shared literal route classifier now admits only a clean conversation route or
the exact Artifact-selection route with lowercase UUID/query/hash grammar.
Extractor and background use the same classifier; top-frame and same-origin
document checks remain, abort cleanup is unchanged, and no iframe bytes or new
network authority are introduced. Selected Artifact uses structured detail and
stable omission; missing-organization/null/error fallback remains the ordinary
transcript. A genuine legacy Deep Research report wins when the strict Artifact
route is absent, even if another frame is visible.

The final live canary produced raw/manifest/canonical for the same capture in
both File and Obsidian; all 12 latest captures reconciled. Attachments and
isolated Artifact-frame bytes remain not-attempted/omitted;
`accountComplete=false`. No branches, provider completeness, scheduler, or
cross-account claim is made. Worker checks passed 1,105/1,105 plus 12
auto-scroll checks; parent focused checks passed 367/367. TypeScript, lint,
Prettier, diff, build, and service-worker runtime checks passed; independent
review was ready. The full matrix finished with 12,998 passed / 3 skipped and
six timeouts in one unrelated native lifecycle harness under concurrent load;
that exact harness then passed 65/65 in isolation.

Next gate: fresh installed ChatGPT scope/regression. The future owner-bound
resumable account runner and separate Claude binary-attachment/Artifact-frame
capture remain distinct follow-ups.

## Claude ordinary-file original acquisition source candidate — 2026-11-27

One current-personal ordinary Claude image established a transport distinction
without recording private identifiers in the repository. Its visible
`/api/{organization}/files/{file}/preview` resource was a smaller WebP derivative.
The modal Download control separately made an authenticated same-origin
`GET /api/organizations/{organization}/files/{file}/contents`; the response was
HTTP 200, declared `x-served-file-variant: original`, carried exact length and
original filename headers, and its saved PNG byte length matched committed raw
`size_bytes`. The final `blob:` URL was browser delivery only. No Blob hook,
download-history observer or preview substitution is needed.

The source candidate now implements a raw-bound first slice for exact top-level
message `files` records. Every source reference must agree on lowercase
`file_uuid`, successful provider state and declared size. It writes raw first,
then permits at most 32 sequential same-origin original requests, 64 MiB each,
128 MiB total and 30 seconds per attempted file. Verified bytes use existing
content-addressed staging; File and Obsidian receive independent manifest and
canonical overlays. Unsupported, nested, ambiguous, over-limit and unstarted
records stay `not-attempted`; attempted or destination failures are explicit.
Duplicate content paths retain one deterministic binary and a stable failed
sibling rather than invalidating the whole destination.

The parent focused matrix passed 199/199. A full run passed 13,031 tests with
three skipped; the only failure was the exact import-closure pin after adding one
pure shared binary-descriptor module. The updated closure harness then passed
18/18. TypeScript, production build, service-worker runtime validation, Prettier,
lint with zero errors, diff checks and independent ordinary review passed.

This is source/offline acceptance only. No installed Claude binary export or
physical File/Obsidian readback is claimed yet. Legacy Markdown still omits
attachments; isolated Artifact frames, generated Artifact downloads, account
completeness, runner/scheduler and cross-account behavior remain separate.

## Claude ordinary-file installed acceptance — 2026-11-27

The installed 66-file candidate is 6,220,870 bytes. Its complete inventory
matches the reviewed source build exactly; aggregate SHA-256 is
`ac4556937bfcae697ef347e552378f236bc0470377149cdaac0ef34bfdb23d99` and
manifest SHA-256 is
`031afe5ae075be3b124b5601f07ce8aa96458bf55bab3deea6e63ea4db41e548`.
The previous installed directory remains as rollback
`liska-rollback-manual-20261127T120328100Z-93f858e539704090a2c64c5a7264cd3e`.
Windows 11 exposed Vite hard links that the rollback updater correctly refused;
the target was therefore independently compared by every relative path, length
and SHA before extension reload. Only Liska and the test Claude tab were
reloaded.

One explicit current-personal export used both File and Obsidian. Each
destination contains the same four archive files in three directories, totaling
438,165 bytes, with exact pairwise lengths and SHA-256. Raw is 29,647 bytes and
matches the manifest artifact length/hash; manifest is 2,301 bytes with SHA-256
`969d29326ae100c124d9d4518d8d0a380551de1a2886755b25345ebde421066e`,
which matches canonical input; canonical is 93,877 bytes. The fetched binary is
312,340 bytes with SHA-256
`1772864b0da69f4e7b877d61ace1219113cf5789f5c8e74f2b9ff05a66315e70`
and is byte-identical to the separately downloaded original PNG.

The manifest/canonical ledger has two exact assets and complete attempt
coverage: one ordinary image is `fetched`; one historical 1,225,960-byte DOCX
returned `claude-contents-http-failed` and therefore has an attempt timestamp but
no local path, acquired size or hash. The latter is scoped negative evidence,
not a general DOCX support or availability claim. File Markdown was also saved;
legacy Markdown correctly reports two omitted attachment blocks and contains no
binary link.

Durable manifest/canonical scans found no organization UUID, credential or
request-header key, `/contents` URL or `blob:` URL. Raw/canonical contain the same
20 node IDs and 19 internal parent/child edges; one external parent reference is
retained as a boundary fact. This accepts exact top-level Claude ordinary-image
original acquisition and destination reconciliation. Nested/tool files,
generated Artifact downloads, isolated frames, account completeness,
runner/scheduler and cross-account behavior remain separate.

## PR #159 ChatGPT replay-independent attachment installed acceptance — 2026-12-01

A fresh installed regression on current main `4670a78` covered ordinary
current capture plus immediate re-export, a 6,416-node long graph, one explicit
non-current leaf, a two-leaf all-branches bundle, selected reading downloads in
Text, Markdown, HTML, DOCX and PDF, branch preparation Stop/reopen, and an
unchanged append no-op. Common raw/manifest/canonical artifacts were
byte-identical between File and Obsidian; format receipts matched physical
bytes. The append note retained its exact prior length, SHA-256 and mtime, and
the stopped preparation created no later capture. This does not establish
authenticated ChatGPT account scope or a natural raw response above 16 MiB.

The image conversation exposed a hidden settings dependency rather than a
provider or byte-pipeline failure. With image export enabled and experimental
full-graph replay disabled, all six records remained `not-attempted`. With
replay temporarily enabled, the same bounded route fetched four of six assets:
two JPEG and two PNG files. All four matched declared lengths, file signatures
and SHA-256 values; the binary set matched across File and Obsidian. Audit
evidence records four known dispatches and observations with zero reported
resolver errors. The other two assets remained `not-attempted`; no broader
coverage is claimed.

Source showed that the visible image-export opt-in admitted the attachment
pipeline while ordinary/Library resolvers were still conditional on the
unrelated replay preference. Commit `cd49514` on draft PR #159 removes only
that manual-bootstrap coupling. Existing verified-raw, exact route,
owner-context, durable-destination, four-active-attempt, shared byte-budget and
no-retry limits remain unchanged. The focused attachment matrix passes 86/86.
The first full run passed 343 files / 12,121 tests before 41 suites failed at
import because the declared and locked `fake-indexeddb@6.2.7` package was
physically absent from this worktree; after restoring exactly that dependency,
the affected 61 files / 1,521 tests passed. TypeScript, full lint with zero
errors and the existing warnings, formatting, diff checks, production build
and independent review are clean.

The first post-fix attempt produced another 0/6 capture because Comet's unpacked
extension still pointed at a separate older `dist`; Reload had correctly
reloaded that stale directory rather than the worktree build. Comet's exact
loaded path was then read from its own profile settings. The current 66-file /
6,220,170-byte build was installed there through an independently verified
stream-copy stage after Windows exposed a false-positive hard-link condition in
the conservative updater. Source and installed inventories matched aggregate
SHA-256 `c2a4859c562c22683fd26a5acae51289b53a3433714f5782bd3c3025a59ca64f`;
the previous build remains in a unique rollback. Only Liska and the selected
ChatGPT tab were reloaded. Original settings remained image export on, append
off and experimental replay off.

The valid installed replay-off canary created capture
`capture-chatgpt-e20c4c4d-d39b-4f22-a532-d6f8460f2ff0`. It fetched the same two
JPEG and two PNG assets as the replay-on control and left the same two records
honestly `not-attempted`. All four physical files matched manifest lengths,
signatures and SHA-256 in File and Obsidian. All seven common files matched
between destinations; graph, messages and branches were complete; active
resolver evidence reported selected/completed/observed 4/4 with no unknown
dispatch or reported resolver failure. File-only HTML/text indexes and receipts
matched their declared bytes and hashes. Temporary resolver tabs closed cleanly.

This accepts replay-independent bounded attachment acquisition for the tested
manual ChatGPT path. It does not claim complete assets, another MIME family,
natural raw capture above 16 MiB, authenticated account scope, baseline
execution, update discovery or scheduler authority. PR #159 remains draft
until the final documentation head has clean current-head CI, Code Review and
Security Review; authenticated ChatGPT scope remains the next separate gate.

PR #159's exact reviewed head `65414c6` passed CI, Code Review and Security
Review without findings and merged into `main` as `fb60d33`. A fresh fetch
proved the reviewed head is an ancestor of the merge commit. The attachment
slice is therefore closed; the next branch returns to authenticated ChatGPT
scope evidence without granting list traversal, catalog, baseline or scheduler
authority.

## ChatGPT scope-schema installed negative observation — 2026-12-02

ADR-089 adds one explicit Settings → Archive Tools action that observes only
response header names from the page's own exact ordinary-list request. It reads
no request-header values, no response value except bounded `content-type` → JSON
classification, and no body; it creates no scope key, catalog record, owner,
baseline or retry. The popup freezes the selected ChatGPT tab before dispatch; the worker
rechecks it immediately before opening one inactive disposable tab. A separate
synchronous top-frame ISOLATED birth witness pins Chrome's document ID before
any MAIN-world reader is trusted, so a root-born replacement cannot restore the
marker and forge evidence. Independent review reproduced that attack and found
the corrected candidate ready.

The 67-file production build was installed into Comet's exact unpacked path.
Source and installed inventories matched aggregate SHA-256
`7204ec707e6f5749650eb1a635a2c5a110aa77a0a1b38c060549372384a50783`;
the previous build remains as rollback
`liska-rollback-manual-20261201T194907063Z-0f8a172dc5244a17b7e4fb7968564c4e`.
Only Liska was reloaded. One trusted click from the authenticated ChatGPT root
opened exactly one inactive temporary tab, entered the bounded waiting state,
then stopped with `timed-out`: no candidate schema was recorded, no scope was
admitted, and the temporary tab closed.

The live result proves only the installed action, one disposable tab, terminal
UI and cleanup. It does not expose whether the isolated witness or pinned MAIN
read completed before the deadline; their boundary is accepted by tests and
independent review, not by this timeout. It also does not prove that ChatGPT
made no list request, that the historical exact query is current, or that
candidate scope headers are absent. This run was not retried or broadened. The
next separate slice must identify the current page-owned list-request grammar
without values, content, synthetic provider requests, persistence or traversal.

Production build, TypeScript, formatting, diff checks and lint with zero errors
passed. Independent review passed 290 focused/sibling tests. The full suite
passed 389 files / 13,127 tests and exposed one stale LF-source pin for the
type-only `src/lib/messaging.ts` extension; updating only that exact pin made the
previously failed harness pass 18/18. The earlier 389-file inputs were otherwise
unchanged.

PR #160's exact reviewed head `100fe3d` passed CI, Code Review and Security
Review without findings and merged into `main` as `6b1dcf5`. A fresh fetch
proved the reviewed head is an ancestor of the merge commit; review threads were
empty and merge state was clean. This accepts the bounded names-only gate and
its honest installed timeout. It does not establish ChatGPT account scope or
current list grammar; those remain the next separate evidence slice.

## ChatGPT request-grammar installed observation — 2026-12-02

ADR-090 adds a separate trusted-click fetch-only observer rather than weakening
ADR-089's exact response/header gate. It opens one inactive disposable root tab,
proves exact marker birth through the isolated witness, pins every
MAIN read to Chrome's document ID, and forwards the first eligible page fetch
with its exact receiver, arguments, return value or synchronous throw. It reads
no response, request headers, body, cookies, storage or DOM and creates no
provider request, scope key, catalog, traversal, retry or persistence.

Known query names can project only occurrence and coarse value classes; unknown
names are masked to one Boolean and their values are not classified. Raw paths,
opaque segments, unknown names/values, URLs and identifiers cannot enter the
public receipt. The internal primitive wire is nonce-bound and may contain only
fixed allowlisted names and classes. Worker milestones distinguish birth, MAIN-reader and observer
readiness. Cleanup distinguishes no creation, confirmed close, failure and an
honest late-pending create; the late owner retains single-flight until its create
and removal settle.

The installed source/target inventories matched 67 files / 6,269,045 bytes and
aggregate SHA-256
`748b0f06e5fd89342b038c4c2fd20afa5cb0f39e1b540ef07676250bd26100be`.
The previous aggregate `7204ec707e6f5749650eb1a635a2c5a110aa77a0a1b38c060549372384a50783`
remains as rollback
`liska-rollback-manual-20261201T204405902Z-754b4032b93f4ab8be0d5f4a4d2777f6`.
Only Liska was reloaded.

One explicit run from the authenticated ChatGPT root produced `page-timeout`
with `birthVerified=true`, `mainReaderReached=true`, `observerReady=true` and
`cleanup=closed`; the one inactive temporary tab was absent afterwards. Thus
the installed observer was fully armed but saw no qualifying page `fetch` whose
last raw path segment was literal `conversations` during this window. This does
not establish endpoint absence or current grammar. XHR, another path/realm,
worker traffic and server-rendered/hydrated or application-cache sources remain
unobserved. No second run or automatic transport broadening followed.

The connected 18-file matrix passed 668/668. Production build, TypeScript,
service-worker gates, Prettier, diff checks and lint with zero errors passed;
independent review found no blocking defect. The full run passed 394 files /
13,216 tests and had one five-second `missing-observer` timeout in the unchanged
provider-owner lifecycle browser harness; the exact suite then passed 65/65 in
isolation. Documentation links/parity passed 115/115. CI remains the clean
current-head gate rather than treating the timing retry as a full green run.
The deliberate safety-over-liveness
residual is that a Chrome `tabs.remove` which never settles can keep this action
blocked until service-worker restart rather than falsely reporting `closed` or
opening a second tab.

PR #161's first CI run completed the test suite but reported global statement
coverage `94.92%` below the existing `95%` gate. The threshold and source were
left unchanged. Five request-grammar test files now exercise the real serialized
reader, route rejection, late-cleanup, hostile method/navigation, contract and
popup failure branches: 79/79 pass. Targeted instrumentation increased covered
repository statements from 555 to 592 (+37), sufficient even at the lower edge
of the rounded CI percentage; every originally identified request-grammar line
is covered except one structurally unreachable defensive catch. A new exact-head
CI/review cycle remains required.

PR #161's exact reviewed head `8c88b38` passed CI, Code Review and Security
Review without findings and merged into `main` as `ba1e69e`. A fresh fetch
proved reviewed-head ancestry; review threads were empty and merge state was
clean. This accepts the transport-specific negative fetch evidence, not current
ChatGPT list grammar or account scope. The next slice must establish a narrower
source-backed transport/path hypothesis before any new observer.

## ChatGPT public list-transport source checkpoint — 2026-12-02

ADR-091 audits exact installed AI Exporter 4.6.3 and the unauthenticated public
ChatGPT startup code without reading a private page, browser profile, request,
response, cookie, header value or storage. AI Exporter exports only the selected
ChatGPT conversation through singular detail code; its injected ChatGPT fetch
hook caches authorization and selected header values, forwards the original
call and contains no account-list constructor. Its working single-chat export
therefore says nothing about sidebar discovery.

One current public ChatGPT module constructs
`Request.safeGet("/conversations")` with the ordinary list vocabulary and
defaults `expand=false`, `limit=20`, `offset=0`. The exact transport chain ends
in a diagnostics wrapper around the bare global `fetch`; the known GET list path
does not select XHR, worker messaging, beacon or a native bridge. Public root and
two relevant assets were exact-byte hashed; 30 startup assets stayed within an
8 MiB per-file and 64 MiB total read-only audit and their bodies were not saved.

This rejects generic transport broadening. Together with ADR-090, the evidence
says only that the ordinary page-owned list call did not reach the armed wrapper
during that one inactive root window. Server/hydration/cache behavior, an
untriggered caller, later fetch replacement and authenticated drift remain
possible. Next identify one bounded real page-owned history action expected to
invoke the current helper, then observe only that first candidate; do not
synthesize the provider request or repeat another passive root wait. Account
scope, catalog, baseline, update discovery and scheduling remain gated.

PR #162's exact reviewed head `b46a89e` passed CI, Code Review and Security
Review without findings and merged into `main` as `5904396`. A fresh fetch
proved reviewed-head ancestry; review threads were empty and merge state was
clean. This accepts the source-backed global-fetch conclusion and rejected
transport broadening, not an authenticated emitted request or account scope.

## ChatGPT page-owned list trigger and durable receipt boundary — 2026-12-02

[ADR-092](docs/adr/092-interactive-chatgpt-list-trigger-session-receipt.md)
maps the same-generation public history code beyond the transport seam. Initial
`sidebarHistory` can satisfy offset zero without a client request. The ordinary
next-page chain is `Show more → onLoadMore → fetchNextConversationPage →
QmkR.a7 → fHS7.c → Request.safeGet("/conversations")`, using the current
non-archived Chats/Tasks query grammar and a positive offset when another page
exists. A click can first reveal cached rows; the audited page-owned branch may
loop through as many as five list-helper pages to obtain enough visible rows, so
UI intent is not a hard provider-request cap.

One installed UI pass exposed a separate lifecycle mismatch. ADR-090's action
opened and later removed its owned temporary tab, but selecting that tab closes
the browser popup and the passive worker treats activation as a terminal
navigation mismatch. No candidate receipt survived and the pass was not
repeated. No chat title, identifier, rendered content or request value from the
live page is retained as repository evidence.

The selected correction is a separate interactive action, not a mutation of the
accepted passive observer. It reserves a strict run in `chrome.storage.session`
before creating anything, proves marker birth and pinned readiness while
inactive, then activates only its owned tab for one manual `Show more` action.
Liska does not click, scroll, scrape or dispatch provider requests. The worker
stages bounded evidence, cleans only the owned tab, and commits a final receipt
that survives popup closure for the current extension session. Interrupted
ownership remains blocked and honest; no retry, repin, guessed cleanup, scope,
catalog, baseline or scheduler follows.

The implementation now has separate strict contract, session, cleanup,
orchestration, route and popup modules. Existing passive behavior is unchanged;
the interactive action activates only after verified readiness and stores no
source URL, account identity, headers, raw request values, response content or
chat identifiers. Independent review found and closed definitive create-reject
blocking, an avoidable pre-activation document-check gap, and same-root document
replacement/pending-navigation cleanup that was too trusting of tab ID alone.

The focused 16-file matrix passes 348/348. Production build, TypeScript,
platform lint, Prettier and diff checks pass; repository lint has zero errors
and 54 pre-existing warnings. The full suite reached 398 passing files / 13,246
passing tests and stopped only on the baseline-owner harness's exact LF pin for
the intentionally extended type-only messaging map. Updating only that verified
pin made the exact harness pass 18/18. Exact-head CI remains required. Worker
restart is represented by seeded session phases rather than a physically killed
worker, and cross-worker pending-write ordering remains an explicit validation
residual. No authenticated canary was run after implementation.

PR #163's first exact-head CI run completed the tests but failed only the global
statement gate at `94.95%` versus `95%`. Neither production logic nor the
threshold changed. New direct contract/session/route/deadline/recovery tests
raise targeted coverage of the five interactive modules to 98.25% statements
(282/287). A new exact-head CI, Code Review and Security Review cycle remains
required.

PR #163's replacement exact head `0c3fb4f` passed CI in 7m15s, Code Review and
Security Review without findings. It merged into `main` as `373210b`; a fresh
fetch proved the reviewed head is an ancestor of that merge, and the PR has zero
review threads. This accepts the interactive lifecycle and its bounded receipt
contract, not ChatGPT account scope, catalog completeness or update traversal.

## ChatGPT interactive request-grammar installed acceptance — 2026-12-02

A production build from merged `main` `373210b` was installed into the already
configured Comet Liska path. Source and target matched 67 files / 6,288,193
bytes with aggregate SHA-256
`5d5fcfb1c8d1ae5e31f7d9c963cba88725af60cf9798008f72cd237cf7e3f5a9`.
The previous 67-file / 6,269,045-byte aggregate
`a0850decb7d49949b327be1f36e33c8c1fa99855b56d97e49f46d8a60fb5cc0d`
remains as rollback
`liska-rollback-manual-20261202T112851606Z-660b23180ba74e9b818b067d9b51a378`.
Only Liska was reloaded.

One trusted interactive run from the authenticated ChatGPT root proved marker
birth, reached the pinned MAIN reader, armed the observer and retained the first
eligible page fetch as `fetch · ordinary-candidate · GET`. The receipt contained
only the allowlisted query vocabulary and coarse classes:
`exclude_conversation_origin=other`, `expand=boolean-token`,
`hide_snorlax=boolean-token`, `is_archived=boolean-token`,
`is_starred=boolean-token`, `limit=unsigned-decimal`,
`offset=unsigned-decimal`, and `order=other`. Unknown-name, duplicate-known-name
and ambiguous-raw-encoding flags were all false. Cleanup was `closed`, and the
owned temporary tab was absent afterwards.

The candidate arrived before any manual `Show more` activation. Therefore this
proves a current installed first-candidate grammar and durable popup-independent
receipt, but not that `Show more` caused the request, what any raw value was, or
whether the candidate represents a complete/current-account list. No request or
response content, header value, URL, chat title or identifier was retained.

The separate names-only response-header action was then run once on the same
installed build. It ended `timed-out` with `No candidate schema recorded`,
admitted no scope, closed its temporary tab and was not retried. This negative
result remains separate from the successful request-grammar receipt; it does not
prove that scope-bearing headers are absent.

Next, use the accepted interactive ownership/lifecycle boundary to observe only
the response-header **names** associated with one current grammar candidate. If
that reveals a stable scope-key pair, a later separately reviewed step may
derive a local non-reversible account fingerprint without retaining raw values.
Until then account scope, owner-bound ChatGPT catalog admission, resumable
baseline execution, update discovery and the scheduler remain gated.

## ChatGPT session-owned response-header names boundary — 2026-12-02

[ADR-093](docs/adr/093-session-owned-chatgpt-list-response-header-names.md)
adds a separate trusted action around the accepted current request grammar. It
does not mutate ADR-089's exact historical response gate, ADR-090's
response-blind fetch observer or ADR-092's session receipt. The new marker-born
observer claims the first conversation-family invocation, requires the exact
same-origin route, GET, all eight single-occurrence coarse query classes and no
unknown/duplicate/ambiguous input, then binds only that call's original promise.

The page still receives the original fetch receiver, arguments, promise and
synchronous throw. Only a nonredirected exact-URL HTTP 200 response that passes
the existing bounded `content-type → JSON` classifier may expose native
`Headers.keys()` names. Names are lowercase token-validated, sorted, unique and
bounded to 64 × 128 code units. No clone, body, header value, query value, raw
URL, account/chat identifier, DOM or storage content enters the wire or receipt.
The successful public projection remains `scopeBinding=unresolved` and
`probeDispatchCount=0`.

This action has its own strict contract, session key, marker, birth proof,
pinned MAIN reader, cleanup and popup routes. A startup candidate can enter a
private pending state and suppress activation; it cannot become success before
the original response settles and the exact owned tab is confirmed closed.
ADR-090 passive grammar, ADR-092 interactive grammar and this action share one
in-worker flight plus read-only foreign-lease admission. Each interactive action
reconciles only its own record and marker. ADR-089 remains on its separate
sessionless exact-historical flight.

Independent review found no material defect. After senior review corrected the
candidate boundary, the final related matrix passes 31 files / 745 tests,
including unchanged ADR-089/090/092 suites, popup integration and exact owner
harnesses. Six new suites pass 156/156 with 95.04% statement and 91.19% branch
coverage across new sources. Production build, TypeScript, service-worker
runtime, platform lint, Prettier and diff checks pass; targeted ESLint has zero
errors and three pre-existing warning locations.

The first full coverage run exposed one real integration-fixture omission plus
three unchanged provider-owner lifecycle timeouts under load. Adding the new
controls and the same module mock used by the existing interactive tool made the
exact popup suite pass 89/89. The exact lifecycle harness then passed 65/65. A
second full coverage body reached 407 passing files / 13,446 passing tests and
stopped only on one five-second `missing-observer` timing case in that unchanged
harness. Before the final same-origin candidate correction, a full non-coverage
run passed 408 files / 13,447 tests with only the repository's one-file /
three-test skips. The post-correction related matrix is green, while exact-head
CI remains the authoritative final full-suite and global-coverage gate.

Native worker termination and cross-worker pending session-write ordering remain
explicit residuals. A `creating` run interrupted before its returned tab ID is
bound cannot be cleared by guessing or manually closing a tab and remains
blocked until the extension session ends. Attaching the native response handler
may suppress an otherwise unhandled page rejection event, although the caller
still receives the exact original promise, fulfillment/rejection and synchronous
throw. No authenticated run, installation, scope admission, fingerprint,
catalog, baseline, update discovery or scheduler authority follows from
implementation alone. After clean exact-head review/merge, at most one installed
names-only observation may run. If it yields no usable scope-name candidate,
the next step is a public source-provenance audit, not retry or
value/body/transport broadening.

PR #165's exact reviewed head `a3b0e49` passed CI in 10m04s, Code Review and
Security Review without findings and merged into `main` as `ce6e241`. A fresh
fetch proved the reviewed head is an ancestor of that merge; the review-thread
set was empty and merge state was clean. This accepts the names-only lifecycle
and evidence boundary, not scope identity or a usable scope-name candidate.

## ChatGPT response-header names installed outcome — 2026-12-02

An exact production build from merged `main` `ce6e241` was installed with 67
files / 6,324,086 bytes and aggregate SHA-256
`2ead7ee83912ff3eaf24cccf224c00be0ae28555d3be8d9f5fcd30092f639cf9`.
The immediately previous installed aggregate
`c89ebabc9b1fd483371fd5bba43d1613336045fd92e13813dfbc9a6adb6efef6`
remains as rollback
`liska-rollback-manual-20261202T082733009Z-ae560186570f4301a014d62871800402`.
Google Drive's existing `.tmp.driveupload` hardlinks were preserved byte-for-byte:
the old directory was moved intact and the clean verified stage was promoted;
no Drive cache entry or extension file was deleted.

Only Liska was reloaded. One trusted click from the authenticated ChatGPT root
started the new action. The popup closed as expected and, when reopened, retained
the fixed terminal receipt: `hook-unavailable`, `cleanup=closed`, no header names
retained and scope unresolved. The temporary marker tab was absent afterwards;
no unrelated tab or user draft remained changed. The run was not retried.

This result proves the installed action's session persistence, fixed failure
projection and owned cleanup. It does not prove that response headers or
scope-bearing names are absent, nor whether the hook failed before arming or was
replaced later. Per ADR-093, do not add values, body reads, another transport or
a second live run. The next separate slice is a public-source provenance audit:
trace the current list helper's selected-scope inputs and global-fetch ownership
or early capture, then decide whether any new observation is justified. Account
scope, catalog admission, baseline execution, update discovery and scheduling
remain gated.

## ChatGPT fetch-wrapper and scope provenance checkpoint — 2026-12-02

[ADR-094](docs/adr/094-chatgpt-fetch-wrapper-and-scope-provenance.md) audits the
current public unauthenticated startup code after the installed
`hook-unavailable`. One independent bounded pass read one root plus six
root-declared assets: seven GETs / 8,070,342 bytes, no retry, no authenticated
page/profile, and no body retained in the repository. The previously used
list/transport/trigger assets are byte-identical to ADR-091/092; the public root
HTML remains dynamic.

Two normal page paths can replace the top-level `fetch` while preserving the
captured inner function. The product analytics wrapper captures current
`window.fetch`, assigns its own wrapper, forwards with `captured.call(...)` and
conditionally restores. Datadog's resource instrumentation likewise captures
and replaces `globalThis.fetch`, forwards through the captured method and is
configured with `trackResources=true`. ADR-093 therefore had a false-liveness
condition: a benign outer wrapper could make `window.fetch !== liskaWrapper`
even while page calls still flowed through Liska. Public source does not prove
which feature ran in the installed canary, because no function stack or gate
state was retained.

Scope remains separate. `QmkR.a7` snapshots nullable
`authenticatedAccountId` immediately before the list call, but does not pass it
to `fHS7.c` as `expectedIdentity` or an explicit header. After the response,
equality protects only local `listed` bookkeeping, not return of the page.
`urKg.bV` independently obtains per-attempt browser auth, may have no account,
and reacquires auth on retry; required missing auth stops before dispatch. The
list caller supplies no option-level expected identity. A separate native
session-current check proves client-generation coherence, not response owner.
Hydration has a stronger first-page guard but may avoid list HTTP entirely.
Workspace-switch/session-refresh code proves client lifecycle coherence, not a
provider-certified response owner.

The next implementation may only remove the false top-level-identity stop under
a new wire/marker/session version. Installation stays exact; Liska-wrapper
invocation becomes reachability evidence; no invocation ends at the existing
deadline; cleanup never unwraps or overwrites an outer page wrapper. Do not read
auth/header values or create a stable account fingerprint. An offline synthetic
contract may distinguish client-context agreement from provider owner proof,
but the former cannot satisfy the latter. Catalog, baseline, update discovery
and scheduling remain gated.

PR #167's exact reviewed head `3e05229` passed CI in 9m46s, Code Review and
Security Review without findings and merged into `main` as `fbaef66`. A fresh
fetch proved the reviewed head is an ancestor of that merge; review threads were
empty and merge state was clean. This accepts the public wrapper/scope
provenance and the liveness-only v2 direction, not a new installed receipt or
owner scope.

## ChatGPT wrapper-tolerant header-names v2 implementation — 2026-12-02

[ADR-095](docs/adr/095-wrapper-tolerant-chatgpt-header-names-v2.md) implements
only the false-liveness correction. Exact marker-born installation is unchanged.
After installation, a different top-level `fetch` no longer stops the run;
invocation of Liska's captured wrapper is reachability evidence, while no
invocation ends at the existing deadline. Cleanup still restores only when
Liska remains top-level and never traverses, unwraps or mutates outer wrappers.

The runtime protocol is separately versioned: schema `/2`, wire `/2`, marker
`header-names-v2`, birth `/2` and session key V2. Action names, popup UI, kind,
outcome shape, slots, permissions and manifest stay unchanged. V1 is not
co-shipped as a runnable action. Its storage key is read only for admission:
absent or a strictly validated final V1 receipt permits v2/passive/interactive
grammar starts; active, malformed or unknown V1 state blocks. No V1 record is
displayed, migrated, reconciled or deleted.

Independent review found no material defect. The exact related matrix passes 28
files / 778 tests, including ADR-089/090/092 regressions. Six v2 suites pass
185/185 with 95.36% statements, 91.52% branches, 99.27% functions and 98.09%
lines at unchanged thresholds. TypeScript, production build, service-worker
runtime (16 files / 621,623 bytes), full lint with zero errors / 54 unrelated
warnings, full Prettier and diff checks pass.

An optional full local coverage run emitted all 408 shards but was still in the
V8 merge phase at handoff; no global local result is claimed. Exact-head CI is
the authoritative full-suite/global-coverage gate. No v2 extension install or
provider action has occurred. Scope remains unresolved; native worker
termination, cross-worker pending-write ordering and the documented
`unhandledrejection` caveat remain explicit residuals.

PR #168's exact reviewed head `717bfd6` passed CI in 8m18s, Code Review and
Security Review without findings and merged into `main` as `7ee932d`. A fresh
fetch proved the reviewed head is an ancestor of that merge; review threads were
empty and merge state was clean. This accepts the wrapper-tolerant v2 lifecycle,
not owner scope or an installed result.

## ChatGPT wrapper-tolerant header-names v2 installed acceptance — 2026-12-02

An exact production build from merged `main` `7ee932d` was installed with 67
files / 6,324,526 bytes and aggregate SHA-256
`aa3cada599f6e8645d593eaa859434d1a4a18636f8a2aa91466fbe5a1c387ff3`.
The prior installed aggregate
`2ead7ee83912ff3eaf24cccf224c00be0ae28555d3be8d9f5fcd30092f639cf9`
remains as rollback
`liska-rollback-manual-20261202T100251798Z-7f6f6c20404249a28d9c0a4875f4f920`.
Existing Google Drive upload hardlinks were preserved; no cache or extension
file was deleted. Only Liska was reloaded.

One separately authorized v2 run reached the first candidate before any manual
`Show more` activation and retained a final names-only receipt after popup
reopen. Cleanup was confirmed closed and the marker tab was absent. The exact
sorted response-header names were:

`cf-cache-status`, `cf-ray`, `content-encoding`, `content-type`,
`cross-origin-opener-policy`, `date`, `nel`, `referrer-policy`, `report-to`,
`server`, `strict-transport-security`, `x-build`, `x-content-type-options`,
`x-oai-request-id`.

No header values, body, raw URL, account/chat identifier or content was retained;
scope remains unresolved and `Show more` is not established as the cause. The
run was not repeated. This closes the false `hook-unavailable` liveness defect
and accepts the installed v2 receipt/cleanup boundary. None of the observed
response names is a scope-name candidate, so do not inspect response values or
run v2 again.

The next design question moves to the request side and must be settled before
code: whether a deliberately linkable local pseudonym derived from the exact
per-attempt `ChatGPT-Account-ID` request header can partition archives without
being misrepresented as provider-certified response ownership. Public source
already shows transport-level account attachment/retry semantics, but the live
request header name/value has not been observed under a new contract. Catalog,
baseline, update discovery and scheduling remain gated.

PR #169's exact reviewed head `b8fb396` passed CI in 12m48s, Code Review and
Security Review without findings and merged into `main` as `f53c6f6`. A fresh
fetch proved the reviewed head is an ancestor of that merge; review threads were
empty and merge state was clean. This accepts the installed v2 names/cleanup
boundary, not account identity or request-scope partitioning.

## ChatGPT request-scope offline pseudonym contract — 2026-12-02

[ADR-096](docs/adr/096-chatgpt-request-scope-pseudonym-contract.md) defines an
offline, unwired `liska-chatgpt-request-scope/1` contract for one effective
`ChatGPT-Account-ID` request-header value. The honest guarantee is a stable local
partition for equal observed request-scope values. It is not account/workspace
identity, principal authentication, provider-certified response ownership,
native-wire proof or list completeness.

The contract models Fetch replacement semantics without constructing a Request:
a defined own `init.headers` replaces request fallback; omitted/`undefined`
may use an explicitly supplied raw fallback. Only a bounded plain own-data
record or exact dense tuple-array is supported. Native `Headers`,
`Request.headers`, iterables, accessors, exotic prototypes, sparse/extra fields,
duplicates and ambiguous carriers fail closed. Limits are 32 pairs and 128
UTF-16 code units per name.

The selected exact value must be 1..256 visible ASCII code units, excluding
comma, controls and spaces; it is never trimmed, lowercased, parsed as UUID or
defaulted. The full SHA-256 covers canonical UTF-8 JSON
`["liska-chatgpt-request-scope/1","https://chatgpt.com","chatgpt-account-id",value]`
and produces `liska-chatgpt-request-scope/1:sha256:<64 lowercase hex>`. This is
an intentionally cross-run/cross-install linkable pseudonym, not anonymization;
it may be guessable from candidate values. A changed value/version creates a new
partition without merge or rebind.

The strict result exposes only schema, fixed header/relation claims, safe carrier
enum, observed/stopped status, versioned scope key or fixed code, and unresolved
principal/response owner. It contains no raw value, preimage, run or slot. The
pure validator confirms shape, not provenance. Future retries/pages must compare
both transient exact raw values and independently derived keys; digest equality
alone is insufficient.

The new module is otherwise unwired. The only shared production hardening makes
the existing SHA-256 helper reject anything other than an actual 32-byte
ArrayBuffer before conversion; valid Web Crypto output is unchanged. The
contract suite passes 55/55, and the contract plus shared-hash suites pass 61/61
with 100% statements, branches, functions and lines. TypeScript, targeted/full
lint, production build, Prettier and diff checks pass. No background, popup,
manifest, storage, catalog, provider or scheduler path changed, and no live
action occurred. The next separate gate is one reviewed evidence-only
same-invocation observer to learn whether the real first candidate uses a
supported carrier/value; prior diagnostic receipts cannot authorize later
catalog data.

PR #170's exact reviewed head `86989fd` passed CI, Code Review and Security
Review without findings and merged into `main` as `bfa24c7`. A fresh GitHub
read confirms the exact head and merge commit. This accepts only the offline
ADR-096 carrier/value/hash contract; it does not authorize a live observer or
catalog binding.

## ChatGPT request-scope live-evidence design checkpoint — 2026-12-02

[ADR-097](docs/adr/097-chatgpt-request-scope-live-evidence.md) records a
proposed same-invocation evidence action, not an implementation or live-run
authorization. Its strongest future claim would be that one Liska-observed
fetch invocation supplied a supported own-data `init.headers` carrier, the
ADR-096 pseudonym was derived in MAIN, and the exact original promise passed
the existing URL, redirect, status and bounded `Content-Type`-to-boolean JSON
gates. It would still not prove native wire bytes, account/workspace identity,
principal, response owner or list completeness.

The only implemented prerequisite is a synchronous offline projection kernel.
It receives explicit reflection operations, preserves the accepted ADR-096
carrier/value/stop semantics and remains unreachable from the production
extension build. The focused projection/contract/SHA suites pass 67/67 with
100% statements, branches, functions and lines; an independent differential
check matched the merged implementation across 1,344 ordinary synthetic cases.
TypeScript, lint, formatting, build and diff checks pass, and the request-scope
domain/kernel is absent from `dist`.

No marker, birth witness, wire, session key, popup action, worker route,
browser/provider read or installed run was added. T46 remains open. Before any
live adapter or run, the user must explicitly accept the weaker ordinary-data,
trusted-at-document-birth provenance boundary; if strict native-wire or
provider-certified owner proof is required, this path stops and owner slots
remain explicit/manual instead.

PR #171's exact reviewed head `a3ed125` passed CI, Code Review and Security
Review without findings and merged into `main` as `f125f51`. A fresh fetch
proved the reviewed head is an ancestor of the merge; review threads were empty
and merge state was clean. This accepts only the offline projection prerequisite
and Proposed ADR-097. It does not authorize a live ChatGPT adapter or run.

## Claude slot-bound manual baseline preview — 2026-12-02

The next baseline audit found that the accepted account catalog and snapshot
catalog are intentionally different truths. The account owner retains one
Claude `{slot, scope, collection, target inventory}` lineage. The older
provider owner/2 instead plans from manifests of already existing snapshots and
contains no slot, scope or collection identity. It must not be relabelled as an
account-wide execution owner. Ordinary Claude export also does not yet emit the
strict intent-bound producer receipts needed by a durable baseline operation.

[ADR-098](docs/adr/098-claude-slot-bound-manual-preview.md) therefore adds the
first production-path bridge as a read-only preview. On the extension-owned
Snapshot Catalog page the user must first build the canonical manifest-only
catalog, explicitly choose one existing Claude slot, attest that the selected
archive root belongs to it and click Preview. The worker resolves exactly one
persisted owner for that slot and derives a private ephemeral
`liska-claude-slot-target-seed/1`; no caller-supplied scope, collection or owner
is accepted.

A valid matching manifest becomes `preserved-manual-hold`, which means only
“preserve and do not redispatch silently.” It does not claim historical owner
execution, completeness, destination verification, freshness or unchanged
attachments. Every owner target without such evidence remains `unresolved`,
never capture-eligible. The 12-target-like fixture therefore produces 9 holds
and 3 unresolved targets, not 12 completed items.

Only the safe `liska-claude-slot-preview/1` aggregate crosses back to the page:
fixed evidence labels, counts and explicit zero execution/provider/export
authority. No owner/target IDs, scope, collection, seed/catalog/owner hashes or
paths leave the worker. Opening/listing does not choose, attest, preview, create
or mutate storage; an existing-only IndexedDB adapter aborts `upgradeneeded` so
an absent or concurrently deleted catalog database remains absent. Changing the
catalog, slot or attestation invalidates late results.

Focused parent checks pass 59/59 with 96% statements and 93.79% branches across
the new boundary; the implementation handoff also passed 108/108 focused,
309/309 extended and 1,887/1,889 architecture/archive checks with two expected
skips. The parent full suite passes 13,562 tests across 414 files, with three
tests and one file skipped as expected before the final replacement-selection
correction; that corrected path passes 53/53 focused tests. TypeScript, lint,
formatting, production build and emitted-page closure checks pass. Independent
review found and closed the stale-root re-arming defect and corrected the
evidence wording to `user-attested-manifest-identities`. Exact-head CI remains
the full-suite proof for the final source. Repository reviews and one installed
trusted-click/native-IDB preview remain pending; no browser/provider request or
export was run.

PR #172's exact reviewed head `4ca5983` passed CI, Code Review and Security
Review without findings and merged into `main` as `dca0fbe`. Review threads
were empty, merge state was clean and a fresh fetch proved the reviewed head is
an ancestor of the merge.

The reviewed 70-file build was installed with tree SHA-256
`69722d209f25cce7a95adec007047997afdcadfb0bc1d91ae0a5dd90e721bd77`.
The previous installed tree remains recoverable in a separate local rollback;
all 11 observed Drive upload hardlinks survived the move. Comet reloaded the
unpacked extension and opened the new Snapshot Catalog preview page.

One explicit installed canary used the existing Claude archive selection. The
page's 72 files / 10,249,438 bytes and 12 manifests / 29,299 bytes matched an
independent filesystem aggregate exactly. Catalog construction returned 12
valid unique manifest entries and 39 unassociated files. After explicit slot
selection and user attestation, one trusted Preview click returned 12 observed
targets, 12 manual holds, 0 unresolved, 0 outside, 0 invalid/unsupported, 0
duplicates and 12 valid manifest occurrences.

The result is preserve-only evidence. Some accepted manifests still declare
unknown completeness, absent canonical artifacts or assets not attempted, so
12 holds do not mean 12 completed backups. The canary performed no provider
request, export dispatch, reservation, retry or preview persistence. This
accepts the installed read-only slot-bound preview boundary and opens the next
separate gate: one durable slot-bound owner plus an intent-bound ordinary Claude
producer receipt for exactly one manually authorized target.

PR #173's docs-only exact head `006090c` passed CI, Code Review and Security
Review without findings and merged into `main` as `c1df0da`. Review threads
were empty and reviewed-head ancestry was verified. This closes the installed
preview evidence package without changing runtime code.

## Claude paused slot-owner persistence — 2026-12-02

[ADR-099](docs/adr/099-claude-slot-paused-baseline-persistence.md) adds a fresh
rollback-isolated `liska-claude-slot-execution-owner-v1` database and canonical
`liska-claude-slot-execution-owner/1` envelope. It retains the exact persisted
account owner plus accepted private seed under the physical
`[provider, slotId, scopeKey, collectionId]` key. The record starts at revision
0, phase `paused`, `accountComplete:false`, `executionAuthorized:false`, with
all preservation dispositions unchanged and empty decisions/operations.

The Snapshot Catalog page exposes a separate trusted **Save paused baseline**
button only after a current successful preview. The page sends the same slot,
attestation and canonical catalog text—never an owner, scope, collection, seed
or digest. The worker reopens exactly one existing account owner, derives and
validates the seed again, then permits only insert/reconcile in the fresh
domain. Exact canonical bytes return `already-created`; different bytes under
the same owner key return conflict and never replace the stored record.

Opening, listing and Preview cannot create the new database. Save may create
only that database/record; it grants no decision, reservation, operation,
provider, export, retry or scheduler authority. Every current target remains a
manual hold; no hold becomes pending work and missing/unknown completeness is
not promoted to complete. The safe page receipt exposes only status, target /
hold / unresolved counts and explicit zero decisions, operations, provider
requests and export dispatches.

The final focused owner/route/UI/architecture suite passes 140/140 across 13
files. The broader suite passed 13,592 tests across 416 files with three tests
and one file skipped before the last bounded cleanups; those cleanups are
covered by the final focused run. TypeScript, lint, formatting, production
build, private-worker/emitted-page closure and diff checks pass. Independent
review found no material defect. Exact-head repository gates and installed
Save → extension reload → explicit re-preview → `already-created` acceptance
remain separate; no browser/provider action occurred in this implementation
slice.

PR #174's exact reviewed head `ef77308` passed CI, Code Review and Security
Review without findings and merged into `main` as `9d5f987`. Review threads
were empty, merge state was clean and reviewed-head ancestry was verified.

The reviewed 70-file build was installed with tree SHA-256
`2905e710d79b01e0cde525ed4317df9c3ba338f572f434de199f38d68a8e15f5`.
The prior installed tree remains in a separate rollback and all 30 observed
Drive upload hardlinks were preserved. Comet reloaded the unpacked extension.

The first explicit installed Build / slot / attestation / Preview / Save
sequence returned: “Paused baseline saved. No operations were created. Manual
holds: 12. Unresolved: 0.” The extension was then genuinely reloaded. A new
explicit archive selection, Build, slot, attestation and Preview reproduced the
same 12/12/0 aggregate; the second Save returned: “This exact paused baseline
was already saved. No operations were created. Manual holds: 12. Unresolved:
0.”

This proves native IndexedDB create, close/reopen and byte-identical reconcile
across extension restart. It does not convert holds into completed snapshots or
grant provider/export authority. No provider request, export dispatch, archive
write, decision, reservation, retry or scheduler action followed. The durable
paused seed is now the accepted Claude comparison baseline for a separate,
manual provider-list update observation.

## Claude owner-bound manual update check — 2026-12-02

[ADR-100](docs/adr/100-claude-manual-update-check.md) adds one explicit
**Check updates** action for an existing Claude slot. Before provider traffic,
the worker opens both owner databases existing-only, reads the selected slot and
its complete owner set atomically, requires exactly one canonical paused account
owner and the matching canonical revision-zero execution owner, and retains both
read handles through the observation and final reread. Missing, corrupt or
changed baseline evidence stops without creating or replacing storage.

The action reuses the accepted `/6` CollectorSession and page transport without
adding a request: active offset zero is read before archived offset zero, under
one pinned top-frame document, one global Claude list lock and one deadline.
The already-projected active body also passes the pure terminal-list admission;
only then are its opaque markers compared with the durable execution seed.
Success reports aggregate baseline / observed / same / changed / incomparable /
new / not-observed counts plus confirmed requests/pages `2/2` and literal zero
detail, export and download counts. A different marker is not called newer, and
not observed is not called deleted.

The route accepts only a trusted extension-popup click and a closed
`{action, source, slotId}` request. Caller-supplied owner, scope, marker, digest,
option or authority is rejected. The controller has no create, insert, save,
decision, reservation, capture, export, download or scheduler dependency.
Stopped receipts clear comparison counts while retaining only validated partial
transport stages; raw identities, scope keys, tokens, digests, exception text
and content never cross back to the popup.

After the final production build, 395/395 targeted tests across 15 files pass,
including 23/23 controller, 91/91 popup, 98/98 collector, 18/18 baseline-owner
browser harness and 65/65 provider-owner lifecycle harness tests. The 70-file
`dist` inventory remained byte-identical before and after those checks; its
sorted LF inventory SHA-256 is
`08b4f95478112a94dd569e81b7424f8799674bd755a100fd7521281cb26e6a0d`.
TypeScript, production build/runtime, all three emitted-page closure gates,
formatting, lint with zero errors and `git diff --check` pass. Independent
review found no material defect.

One earlier moving-worktree full run reached 420 files with 13,604 tests passed,
one failed and 21 skipped. Its three failed suites were the two exact allowlist /
source-hash pins changed during that same run and a lifecycle afterAll guard that
correctly noticed `dist` being rebuilt concurrently. All three affected suites
subsequently passed against the final unchanged build.

After commit, one separate stable exact-head local coverage run completed with
exit code zero: 419/420 test files passed with one expected skip; 13,623/13,626
tests passed with three expected skips. Statements reached 95.02%
(`42,902 / 45,146`), branches 91.64%, functions 98.26% and lines 97.3%.
GitHub exact-head CI remains the required external repository gate, not a fact
inferred from the local run. No extension install, browser, provider request,
archive mutation, export or scheduler action occurred in this implementation
slice. The next gate is repository review followed by one installed
trusted-click canary that must visibly return a truthful bounded receipt before
any update candidate can gain capture authority.

PR #176's exact reviewed head `377f5e9` passed CI, Code Review and Security
Review without findings and merged into `main` as `1a762be`. Review threads
were empty, mergeability was clean and a fresh fetch proved both the reviewed
head and merge commit are ancestors of the new `origin/main`.

The freshly rebuilt 70-file extension tree was deterministic across two local
builds and installed with inventory SHA-256
`4abfd01edfe28eced94883f21970ac148929a5dffb51bb2da038137c8cf39d42`.
The previous 70-file installed tree remains intact at
`dist-rollback-before-pr176-install-20261203`, with inventory SHA-256
`ea2f550858d45e06870a9d7a5ca0ee3010804d6ff84993717ae4566d1ad3d266`.
The staging tree was removed by the atomic swap, and the Comet extension page
confirmed one explicit Liska Reload.

From an already-open authenticated personal Claude chat, the existing
`Claude — основной` slot was selected and **Check updates** was clicked exactly
once. The installed receipt reported baseline 12, observed 12, same marker 12,
different marker 0, incomparable 0, newly observed 0 and not observed 0. It
also reported requests/pages `2/2` and literal zero detail requests, export
dispatches and downloads.

This accepts the first installed owner-bound update-discovery boundary for
Claude. It proves a no-change observation against the durable paused seed; it
does not prove account completeness, authorize a detail request, lift a hold,
reserve capture work, mutate the archive or start a scheduler. The next
provider-specific discovery gap remains ChatGPT owner binding; a future Claude
changed/new candidate also needs a separate durable candidate-to-capture
decision before any ordinary producer request.

## Claude durable candidate decision — 2026-12-03

[ADR-101](docs/adr/101-claude-candidate-decision.md) adds a fresh rollback-
isolated `liska-claude-slot-candidate-decisions-v1` database with one unindexed
append-only store. Existing account owner, paused slot owner and provider-owner
domains remain byte- and schema-unchanged. The new domain records one immutable
candidate decision per exact owner / seed / conversation key; it is historical
evidence, not a queue, reservation, authorization or promise to export.

The existing **Check updates** action remains the same two-request read-only
observation. Only one fresh comparison candidate with reason `changed`, `new`
or comparison-`incomparable` may receive one short-lived opaque worker handle.
Historical seed disposition `unresolved` is retained as source context but is
never itself a reason; `same` and `not observed` are always no-ops. Zero or
multiple eligible candidates produce no handle and do not open the new
database.

A separate trusted **Record candidate only** click consumes the handle once,
rechecks the popup, selected slot, tab/window/URL, exact top document and full
canonical owner/paused bytes, then freezes and hashes one target-only decision.
The popup supplies no owner, target, marker, digest, reason or authority. Save
performs zero provider/list/detail/export/download/archive/destination/scheduler
effects. Worker restart, expiry, popup/slot/source change or observable
navigation/focus loss invalidates an unsaved handle.

The storage transaction uses strict durability and exact add/reconcile: equal
canonical bytes return `already-recorded`, different bytes conflict, and only
an absent key checks the 64-record / 16-KiB-record limits before `add`. There is
no put, delete, replacement, eviction, migration, adoption, repair or
supersession. Terminal completion confirms an append; lost terminal evidence is
unknown and fences the connection. Post-write context validity is reported
separately, so a committed decision is never relabelled “not saved.”

The final focused matrix passes 202/202 tests plus 72/72 architecture checks.
Targeted coverage reaches 97.94% statements, 91.42% branches, 100% functions and
99.55% lines. Exact stable full coverage passes 422/423 files with one expected
skip and 13,694/13,697 tests with three expected skips: statements 95.07%
(`43,368 / 45,614`), branches 91.66%, functions 98.28% and lines 97.34%.
TypeScript, production build/runtime, all three emitted-page gates, popup
privacy closure, formatting, lint with zero errors and `git diff --check` pass.
Independent review found no material defect, including the final IndexedDB
request-error/terminal-event repair.

PR #178's exact reviewed head `2bf9140` passed CI, Code Review and Security
Review without findings and merged into `main` as `f44c199`. Review threads
were empty, mergeability was clean and a fresh fetch proved reviewed-head
ancestry.

The deterministic 70-file candidate build was installed with sorted-tree
SHA-256 `157da32f9342b8c5aa4daf3f60bc1918a5488f86da6185bcfe9848a4c60c77fb`.
The preceding reviewed tree remains recoverable at
`dist-rollback-before-pr178-install-20261203`, with SHA-256
`4abfd01edfe28eced94883f21970ac148929a5dffb51bb2da038137c8cf39d42`.
The atomic staging directory was absent after the swap and Comet confirmed one
explicit Liska reload.

One installed **Check updates** click on the existing `Claude — основной`
slot returned baseline 12, observed 12 and same marker 12, with zero different,
incomparable, newly observed or not-observed targets. It also retained exact
requests/pages `2/2` and zero detail, export and download effects. **Record
candidate only** remained disabled.

The no-create invariant was then checked independently inside the exact
installed extension origin. Chromium's read-only `indexedDB.databases()`
enumeration returned only the four pre-existing owner/journal databases; the
`liska-claude-slot-candidate-decisions-v1` domain was absent. This is stronger
than a raw LevelDB string scan and neither opens nor creates the missing
database.

This accepts the real 12/12/12 same scenario as a strict no-op: no offer, no
candidate database and no downstream authority. Positive record persistence
and fault behavior remain synthetic evidence only; a live change must not be
manufactured. Before any scheduler, the next product decision remains ChatGPT
owner binding, while a positive Claude candidate can wait for an organic
changed/new/incomparable observation.

## User-managed ChatGPT local slots — local candidate

[ADR-102](docs/adr/102-chatgpt-local-slots.md) adds the rollback-isolated
`liska-chatgpt-local-slots-v1` database with one out-of-line `slots` store.
It retains only canonical local records containing schema, provider `chatgpt`,
a random `chatgpt-local-slot/1:` ID, a display label and a revision. It stores
no provider scope, account identifier, collection, owner, timestamp, default,
authentication state or execution capability.

Automatic Settings inventory is existing-only: an absent database returns an
empty list without creating storage. A separate trusted **Create** click freezes
one ID and label before dispatch, then adds revision zero or reconciles exact
bytes. A separate **Rename** click performs an atomic expected-revision CAS;
same label/revision is unchanged, stale state conflicts and a changed label
increments once. Lost terminal evidence is reported as unknown and never
retried automatically. Capacity is 16 records / 512 canonical UTF-8 bytes per
record. There is no delete, archive or persisted current/default selection.

The Settings block begins unselected after every refresh, permits duplicate
labels with ID-suffix disambiguation and says explicitly that slots are local
organization only, are not connected to or verified against a ChatGPT account,
and collect no conversations. Its asynchronous read cannot gate the existing
Claude catalog or general Settings readiness.

The final implementation matrix passed 2,025 tests across 78 files with two
expected skips. Focused coverage passes 93/93 tests at 99.32% statements,
95.34% branches and 100% functions/lines. TypeScript, formatting, platform
consistency 7/7, production build/runtime, service-worker checks, lint with zero
errors and no new-module warnings, and `git diff --check` pass. A separate parent
run passed 176 focused storage/route/popup/architecture tests plus TypeScript.
Independent review found no material P0–P2 defect. The manifest and ADR-097 are
unchanged, and the new runtime closure has no provider/tab/network/capture/
export/destination/scheduler authority or dependency on Claude owner storage.

PR #180's exact reviewed head `687a486` passed CI, Code Review and Security
Review without findings and merged into `main` as `2507ddb`. Review threads
were empty, mergeability was clean and a fresh fetch proved reviewed-head
ancestry.

The reviewed 70-file build was installed with source and target inventory
SHA-256 `f88f5f7bdaaa3d9b29d909d2449cf2435a53450d7744c36809a0faaa94c26426`
and 6,410,722 total bytes. The preceding installed tree remains in rollback
`liska-rollback-20261203T105024714Z-af89919600c64b44b9473c78a202668a`.
Comet reloaded only Liska; the browser and provider tabs were not restarted.

The first installed Settings inventory returned zero ChatGPT slots and remained
unselected. A read-only `indexedDB.databases()` enumeration inside the exact
extension origin still listed only the four pre-existing owner/journal domains:
`liska-chatgpt-local-slots-v1` had not been created. This accepts the absent-list
no-create invariant in native Chromium storage.

One explicit trusted Create saved `ChatGPT — основной`. After a real extension
reload, the picker again started unselected and exposed the same ID suffix
`0d20c8`; a native read-only transaction decoded exact revision zero. One
explicit Rename to `ChatGPT — основной профиль` survived another reload as the
same ID at revision one. A second explicit Rename restored the intended final
label `ChatGPT — основной`; after the final reload, the native record retained
the same ID and exact revision two.

Every write stayed inside the sibling local database. No ChatGPT tab, provider
request, conversation, catalog, export, destination, operation or scheduler was
used, and the existing Claude catalog remained independently available in the
same Settings surface. This accepts installed local intent persistence and CAS
rename only. It does not establish ChatGPT account identity or scope. ADR-097
remains unimplemented pending the user's separate acceptance of its weaker
same-invocation client-side guarantee.
