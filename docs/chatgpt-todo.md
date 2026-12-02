# ChatGPT follow-up plan

This is the short continuation plan for the ChatGPT exporter. Confirmed state and
evidence receipts remain in [`STATUS.md`](../STATUS.md); architecture and privacy
boundaries remain in [ADR-031](adr/031-loss-aware-archive-pipeline.md) and
[ADR-032](adr/032-staged-large-chatgpt-capture.md).

## Working baseline

The minimum useful ChatGPT path is live-verified:

- no-scroll exact graph capture with raw, manifest, canonical JSON, and Markdown;
- provider-current, explicitly selected, and all-leaf branch presentations;
- Downloads and Obsidian with destination-specific, hash-verified results;
- Canvas and loss-aware canonical blocks;
- current DOCX/PDF interpreter attachments;
- bounded sequential PNG acquisition, including historical assets;
- custom-GPT/project graph capture with an explicit archive-only attachment
  policy, durable warning, and zero binary authority;
- preview-shaped records retained with provenance and ordinary eligibility
  unless a future structural relationship proves a narrower asset family.

Every new slice must preserve raw bytes, append-only capture history, explicit
terminal states, and the existing no-credential-export boundary.

## Priority queue

### 0. Claude scope and bounded baseline before resumable automation

- PR-1 records the accepted multi-account storage model in
  [ADR-084](adr/084-local-account-slots-and-scope-partitioned-owners.md): a local
  display slot partitions an owner by `[provider, slotId, scopeKey]`; the slot
  is not provider identity, and a scope hash is not proof of a human principal.
- The rollback-isolated owner's `/1` schema accepts Claude only. It is now
  connected only through the explicit Claude slot/adoption/collector routes;
  the existing Claude singleton owner and generic execution owner remain
  unchanged. PR #155's installed current-account canary confirms explicit slot
  adoption and same-scope observation without a write or replacement. This
  proves neither cross-account identity/isolation nor account completeness or
  permission for detail/File work; it is not a full Claude backup.
- PR-2's explicit copy-only adoption in `src/account-catalog-adoption/` is
  wired only to the trusted popup action for a newly selected slot. It requires
  exact `databases()` discovery of the version-1 legacy owner, read-only
  canonical validation, copy through the public new-owner API, and exact
  destination read-back. Missing and empty remain distinct; unsupported
  discovery never falls back to open. Conflicts do not overwrite, and the
  legacy owner is never changed or deleted. This cross-database operation is
  non-atomic; exact explicit reruns use destination idempotency, never an
  automatic retry. The installed current-account canary returned a
  created/owner-committed/verified-and-closed equivalent result and retained
  the original. No cross-account identity/isolation or KYC proof is claimed;
  the spare-account/KYC check remains deferred and is not required for this
  canary.
- PR-3's explicit slot picker and single-scope Claude collector are accepted;
  see [ADR-086](adr/086-explicit-account-slot-popup-and-scoped-collector.md).
  PR #155 reviewed head `9ba4772` merged as `3445d1f`, with exact-head ancestry
  verified and current-head CI/Code/Security Review clean. The installed
  current-account canary confirmed copy-only adoption with the original
  retained, then `scoped-owner-already-present` for the selected existing
  scope: 2 requests/pages, 12 targets/markers, terminal active and empty
  archive, matching header pair, `owner-existing`, false completeness and
  execution flags, and zero detail requests/downloads/writes/replacements.
  This is current-account slot/adoption/scoped-collector evidence only, not
  cross-account identity/isolation, account completeness, or a full Claude
  backup. Next establish ChatGPT scope and pass a fresh installed ChatGPT
  regression; detail/File baseline work stays gated until then.
- After Claude changes, require a fresh installed ChatGPT regression covering
  ordinary and long chats, branches, images/files/attachments/tool results,
  selected preview, Markdown/HTML/PDF/DOCX, File and Obsidian, and
  append/re-export. The deferred second-account/KYC live test is not a blocker
  for PR-1; a real cross-account manual check belongs to later backup work.

### 1. Ordinary image families

- Add evidence-gated active support for `image/jpeg`, then GIF/WebP where live
  raw shapes and helper behavior actually match supported routes.
- JPEG is live-verified and enabled for the ordinary route. Explicit Library-ID
  evidence fails closed before active and passive winner selection, and
  PNG/JPEG bytes receive bounded structural validation before hashing.
- Archive reconnaissance found no ordinary GIF and only one WebP, which carries
  explicit Library-ID metadata and no captured binary. It is not ordinary-route
  evidence; GIF/WebP active widening remains deferred.
- A later official-export shard adds four `image/webp` metadata records without
  explicit Library markers and still zero GIF. Two corresponding ordinary URLs
  are currently unavailable; the two accessible conversations resolve to
  project routes. Treat them as project-owner evidence, not ordinary active
  authority.
- That project-owner live gate is now closed. One accessible project capture
  retained a single WebP record whose exact source pointer resolves to the
  declared direct-ID metadata object. The content-free route classified as
  `project`, attachment policy denied it as `nonstandard-route`, and both
  destinations kept the record `not-attempted` with no attempt timestamp,
  local path, hash, or binary file. The fixed owner-context warning appears
  exactly once; Downloads and Obsidian companions are byte-identical, and no
  temporary marker tab remained.
- This evidence does not supply original WebP bytes, ordinary-chat helper
  behavior, or byte-validation evidence. GIF/WebP active widening therefore
  remains deferred; any project binary work belongs to the separate explicit
  owner-context contract below.
- Keep derived previews and ordinary images distinct before resolver dispatch.
- Preserve original bytes; do not introduce compression as an archival default.
- Live gate: fresh and historical examples, exact PNG/JPEG signatures,
  length/SHA-256/path reconciliation, byte-identical Downloads/Obsidian copies,
  and no leftover temporary tabs.

### 2. Special ChatGPT attachment families

- Classify and implement Library-ID assets separately.
- Offline classification is implemented without transport authority: exact raw
  source refs produce only opaque associated/ambiguous asset IDs, while
  malformed, conflicting or stale evidence fails closed.
- One exact Library-associated JPEG is live-verified through a separate planner
  and the existing page-owned file-ID transport. It consumes one of four active
  image slots; only the exact direct attachment ID can authorize the request.
- Pointer-only aliases may lose to that exact direct record, but malformed,
  nonempty direct, Library-bearing and interpreter-owned siblings remain hard
  blocks before eligibility.
- Library/gizmo/project/template identifiers are raw-only in canonical output;
  custom-GPT/template context retains only bounded boolean association facts.
- Custom-GPT/project route preservation and raw ownership classification are
  implemented. Live custom-GPT and project captures preserve complete raw and
  canonical evidence; a project sample retained nine attachment references as
  `not-attempted`, emitted one durable policy warning, and performed no binary
  work. Owner slugs/paths remain runtime-only.
- Do not guess `gizmo_id`, project IDs, or borrow the ordinary-chat route.
  Owner-context binary acquisition remains a future evidence-gated contract.
- Keep file-ID, interpreter/sandbox, Library, and future provider families
  discriminated in plan, audit, and terminal state.
- Live gate each family independently before enabling it generally.
- Implemented and live-verified: at most one exact Library `text/plain` attachment,
  with the same direct-ID/whole-ledger/owner checks and immediate committed-raw
  replan. Library CSV -> JPEG -> text/plain -> ordinary images preserves the
  existing CSV/JPEG priority and shares the same four slots, 20 attempts and
  128 MiB budget. The additive optional audit count keeps old shapes valid and
  never labels text as an ordinary image.

### 3. Deep Research binaries and collisions

- Reconcile research-produced files, images, citations, and tool events without
  flattening canonical evidence.
- Preserve content-addressed binary names and explicit provenance when several
  research outputs use similar titles.
- Verify that legacy Markdown omissions are completely explained by canonical
  blocks and asset states.
- The current-branch destination-receipt slice is implemented and live-verified
  on a standard research-heavy chat. One produced DOCX reached Downloads and
  Obsidian under the same SHA-256 path; each note carries its destination's
  exact final manifest hash and one verified local archive link.
- Archive-bound Markdown now uses capture-scoped filenames and never overwrites
  an occupied path. Synthetic regressions cover identical display intent with
  distinct content paths, destination divergence, repeated capture writes, and
  equal bytes retained under distinct allowed MIME-derived targets.
- Ordinary append lookup also excludes every same-conversation note carrying a
  top-level archive-capture, manifest-hash, or presentation-mode marker. A later
  mutable export therefore cannot append to or overwrite an immutable snapshot.
- All-branches leaf notes and their index now consume strict destination-owned
  archive receipts. They preserve their prepared filenames, carry the exact
  final manifest hash, and expose only that destination's confirmed
  capture-level local attachment links. Missing or hostile receipt input blocks
  only the affected destination before presentation dispatch.
- A live File canary reconciled raw, manifest and canonical provenance; both its
  leaf and index contain the same exact manifest SHA-256 and the same resolving
  content-addressed DOCX link. The index points to the exact emitted leaf name,
  with no doubled capture suffix.
- A later two-destination canary repeated the same provenance checks in both
  Downloads and Obsidian. Their archive/DOCX bytes and hashes match; File and
  Obsidian leaf sizes differ only through the expected destination-specific
  long-message transform, and each exact serialization is budgeted separately.
- Canonical research evidence remains typed rather than flattened. The live
  sample retained citations, reasoning, code, execution output, tool roles and
  attachment blocks; projection regressions account explicitly for citation
  and Canvas omissions.
- Current and selected single-branch notes now replace only an exact
  destination-owned, fetched `sandbox:` occurrence. Every mismatch retains the
  provider link and verified appendix; raw/canonical evidence is unchanged.
- A fresh live legacy chat confirmed three same-title groups in one complete
  archive: two PDF records, five DOCX records, and three further DOCX records.
  All ten retain distinct opaque asset identities and canonical entries. Its
  raw owner context is unsupported or ambiguous, so acquisition correctly made
  no resolver calls and left every record `not-attempted` without SHA-256 or a
  local path. This closes the live identity/preservation collision gate, but not
  destination naming for multiple fetched same-title binaries and does not
  authorize a broader resolver route.

### 4. Real wide-branch stress

- Run selected-branch and all-branches export on a genuinely wide private graph.
- Measure picker responsiveness, sequential write volume, index correctness, and
  cancellation behavior.
- Add picker virtualization only if live evidence shows it is necessary.
- Aggregate all-branches work/write ceilings are implemented before any
  unusually wide graph can export automatically; keep those fixed limits unless
  a separate evidence-backed maintainer decision changes them.
- Implemented: one prepared validation/catalog session, O(1) ordinal lookup,
  parent-only path reconstruction, exact two-pass File/Obsidian byte accounting,
  terminal exact-name File receipts, per-destination failure isolation, and a
  trusted cooperative Stop control. Structural rejection precedes every write;
  byte rejection retains confirmed archive evidence but writes no branch view.
- Synthetic evidence now covers 12,000 depth, 400 shared-prefix leaves, 80-leaf
  task-yield cancellation, exact cap boundaries, settings drift, midnight
  filename stability, destination-specific transforms, unknown Downloads
  ownership, and index suppression.
- Live evidence: a one-leaf File bundle passed with exact branch/index filenames,
  a resolved index link, and hash-bound raw/manifest/canonical companions. The
  239-leaf private graph reached a usable picker in about 65 seconds; picker
  cancellation wrote nothing.
- The same live graph correctly refused `Export all branches` before any output
  at the 1 GiB expanded-source-work ceiling. Its existing matching canonical
  snapshot measures 2,285 nodes, 239 leaves, 68 branch points, 230,694 path
  visits, and 1,128,535,662 expanded source bytes (1.051 GiB). Do not raise the
  ceiling silently. Maintainer decision: keep the refusal, or review a 1.25 GiB
  bound and then run the complete File/Obsidian write/index reconciliation.
- Exact Markdown accounting now includes destination-finalized provenance and
  attachment-link decoration, guarded by filename/length/SHA parity between dry
  and write passes.
- Exact retained-byte accounting is implemented for each successfully finalized
  destination: its final raw/manifest/canonical trio plus every confirmed binary
  once, never once per branch. Initial representable seeds above 2 GiB reject
  before Markdown measurement. The later operation-local ledger now charges
  confirmed and unknown raw/binary attempts exactly once across all-branches
  writes; not-dispatched attempts charge zero. It is bounded attempt evidence,
  not a whole-operation pre-write or net-disk claim.

### 5. Real staged capture above 16 MiB

- Verify a real provider raw response above the inline threshold through staged
  OPFS transport, not only synthetic fixtures.
- Reconcile raw/manifest/canonical hashes, UTF-8 chunk boundaries, cleanup,
  File/Obsidian release, and worker restart behavior.
- Keep the existing 64 MiB raw boundary until evidence justifies changing it.
- The modern opaque-replay route previously rejected above 16 MiB before
  downstream staging. The versioned staged-v2 core is now integrated and selected
  by the explicit replay service-worker route without changing its request action.
  MAIN exposes credential-free chunk metadata/readers; background owns random
  stage allocation, pinned-document transfer, seal and exact late-settlement
  cleanup. Content uses an allowlisted adapter, transfers ownership only on the
  existing request callback, and cleans a late staged success after timeout.
- Installed forced replay on a real sub-16 MiB conversation retained complete,
  byte-identical raw/manifest/canonical companions in File and Obsidian and left
  zero marker tabs. This closes the compatibility gate only: the 2,684,770-byte
  raw remained inline and therefore does not prove staged provider ingress.
- Local archive measurement found no natural retained raw above 16 MiB; the
  largest current positive is 13,117,554 bytes. Canonical derivatives above
  16 MiB are not raw-ingress evidence and must not close this gate.

### 6. Additional binary types

- Exercise currently available XLSX, PPTX, ZIP, text, audio, and video examples.
- Add a provider route only after identifying its exact live contract.
- Keep unsupported or unavailable files as honest retained references rather
  than silently dropping them.
- Generic ZIP is now live-confirmed through the existing page-owned/interpreter
  evidence route. Two content-addressed files (6,545 and 7,055 bytes) opened as
  readable seven-entry archives, matched canonical length/SHA/path evidence, and
  contained no Office package markers. Acquisition now requires exact
  `application/zip` plus a bounded ordinary-local-header or empty-EOCD prefix
  and minimum fixed-record length before hashing. This is not full archive
  integrity validation; split/SFX ZIP remains unsupported without evidence.
- The same live capture kept five PPTX and two text/plain references
  `not-attempted`. ZIP success does not authorize relabeling those records or
  claim Office-package support.
- A separate fresh standard-owner capture retained two `text/csv` references as
  distinct `not-attempted` assets while the active route fetched four JPEGs.
  Follow-up raw-first analysis proved that both CSV records are unambiguous
  Library attachments with exact direct file-ID evidence, no interpreter
  ownership, and every existing Library admission invariant satisfied except
  the former JPEG-only MIME gate.
- A narrow candidate now attempts at most one exact Library CSV before Library
  JPEG/ordinary images. It consumes one of the existing four active slots,
  shares unchanged request/byte budgets, replans from committed raw immediately
  before dispatch, never falls through to passive retry, and persists exact
  bytes only as a content-addressed download. The second CSV remains honestly
  `not-attempted`.
- The exact installed canary closed that gate. It fetched 14,717 CSV bytes whose
  raw size fact, content-addressed filename, manifest and canonical length/hash
  all agree; the second 751-byte CSV remained `not-attempted`. The four active
  slots held one Library CSV, one Library JPEG and two ordinary JPEGs. File and
  Obsidian share seven byte-identical archive artifacts and identical Markdown;
  File alone adds its expected canonical HTML/receipt. Library IDs remained
  raw-only and no signed URL entered durable output. This proves one passive
  Library CSV contract, not Library text/plain or arbitrary CSV syntax.
- The installed trusted-click text/plain canary closed this narrow gate. The
  deterministic 4,233-byte candidate became the same content-addressed `.txt`
  in File and Obsidian; physical bytes, path/length/hash, manifest and canonical
  agree. The second eligible record remains `not-attempted`; the aggregate
  audit records one text/plain attempt inside four total active operations.
  The selected Library ID has zero non-raw matches; no URL-valued field was
  tied to that record. Its ordinary direct attachment ID remains under the
  established source-provenance contract, independent of acquisition, and a
  focused regression excludes it from resolver warnings/receipts. Exact MIME agreement
  still permits only opaque byte retention: no decoding, newline rewriting,
  encoding guarantee or inline preview. General Library text remains unsupported.

#### Retired unaccepted experiment: ordinary direct XLSX

- Ordinary direct XLSX is not an accepted mainline capability. Unmerged
  [PR #89](https://github.com/la4ox/liska-threadkeeper/pull/89) implemented only
  a branch candidate; its planner, runtime-only validation profile and
  source-diagnostic split are not shipped by this docs-only evidence transfer.
  Historical sources are [head `f6fb659`](https://github.com/la4ox/liska-threadkeeper/commit/f6fb6591e9311932de29394798de42f5738861b7)
  and [final evidence `a086fe3`](https://github.com/la4ox/liska-threadkeeper/commit/a086fe3af022b67dc2e52e2170677f1a0f961a08).
- The branch design bounded one standard-owner, exact direct XLSX with positive
  declared size and whole-ledger ownership/identity checks. It proposed immediate
  committed-raw replan, one shared active slot, exact response MIME/length and
  bounded structural OOXML admission, with no broader endpoint, permission or
  retry authority. Recorded reviews/offline tests were not live byte acceptance.
- Three installed branch canaries ended respectively with ambiguous
  pre-dispatch `source-http-error`, pre-dispatch `source-http-4xx`, and finally
  HTTP 200 JSON plus one helper dispatch ending in `provider-status-other`.
  The first two retained `not-attempted` with null attempt/binary fields; the
  final asset was `failed` with `attemptedAt` present and null path/length/hash.
  No download candidate was accepted, no XLSX binary was acquired and no
  expected-length or OOXML validation was reached; no retry ran.
- File/Obsidian raw, manifest and canonical companions matched in all three
  historical runs. The [dated checkpoint](../STATUS.md#ordinary-direct-xlsx-experiment-retired-unaccepted--2026-11-01)
  retains final safe lengths/hashes and the Markdown presentation difference.
  This proves honest loss-state preservation, not spreadsheet support or a
  cause for the earlier 4xx/provider envelope.
- The capability is retired unaccepted; the final canary authorization is spent.
  Intended disposition: merge the documentation-only evidence PR, then close
  #89 unmerged and retain its branch. Do not continue with another canary,
  retry, code change, envelope diagnostic or transport redesign under the old
  approval. Any future work requires a new, separately authorized evidence plan;
  [ITH-004 T3](idea-threads/ITH-004-attachment-acquisition-authority.md#t3--revisit-ordinary-xlsx-only-through-a-new-evidence-plan)
  records the trigger, not an authorized next action.

### 7. User-facing derived outputs

- Multi-format presentation work was explicitly reopened on 2026-11-03 after a
  read-only comparison with an installed exporter preview. The useful reference
  was not merely its PDF/Markdown/Text buttons: it placed local search,
  per-message/range/all selection and visual inspection before format actions.
  Liska will preserve that separation without copying its remote-conversion or
  privacy model.
- The first reviewed vertical slice is implemented and installed-live-verified:
  an opt-in canonical-derived `.txt` reading view for eligible structured
  ChatGPT/DeepSeek single-branch File captures. It renders from validated
  canonical meaning, stays local and bounded, carries its own provenance and
  terminal receipt, and leaves Markdown plus raw/manifest/canonical/HTML
  behavior unchanged when disabled.
- The immutable selection/profile contract and first extension-owned Text
  preview are implemented and installed-live-verified. The page starts with an
  empty selection, keeps search independent from selection, supports explicit
  rows/ranges/all, and exposes Copy/Download only for selected canonical-derived
  Text. It is an expiring reading view bound to one canonical digest, never a
  reduced canonical archive or an automatic destination write.
- Selection-aware HTML and canonical-derived Markdown now share a new detached
  `liska-presentation-preview/1` with Text. Rich bodies are prepared from typed
  canonical blocks before capture cleanup, but the page receives no graph,
  canonical messages, raw/source references, asset authority or destination
  settings. One format selector freezes format plus explicit message IDs before
  Copy/Download; search remains selection-neutral and HTML never enters the page
  DOM.
- A DOCX-only slice now consumes that adopted projection through the same
  frozen ordered selection, maps only selected safe HTML bodies into bounded
  editable semantics in a dedicated local worker, and returns exact bytes plus
  a selection/canonical-bound render receipt. It is a separate Download action,
  not a fourth textual format and not an archive, Obsidian or attachment path.
  Automated OOXML/worker/build/package checks are green. Installed Comet then
  selected one of 48 rows, completed an exact browser download, matched its
  physical-file hash and opened the file in Word without a repair warning. A
  separate Word round-trip inserted and removed a temporary character, restored
  the exact text before save, saved, closed, reopened with identical text and
  rendered one visually clean page. The DOCX slice is accepted; PDF remains a
  separate future renderer.
- A PDF-only candidate now consumes the same frozen selection through its own
  `pdfmake@0.3.13` worker, limits, font policy, page count and exact-byte render
  receipt. Packaged Roboto covers tested Latin/Cyrillic; one pinned Google Fonts
  Noto Emoji TTF covers tested monochrome symbols and emoji. Unsupported CJK or
  missing glyphs refuse atomically rather than becoming tofu. Automated PDF.js
  parsing confirms selectable text, pages and embedded fonts; a four-page
  raster fixture confirms pagination without clipping, overlap, missing glyphs
  or accidental blank pages. Vite emits one isolated 4.29 MiB worker. Its
  prebuilt pdfmake closure retains dormant browser/network helpers, but the
  fixed renderer supplies no resource URLs, installs a deny-all URL policy and
  invokes only `getBuffer()`; a regression proves `fetch` is not called.
  Installed Comet loaded the worker under its real CSP; one selected real message
  downloaded as a 13,735-byte one-page PDF whose receipt and physical SHA-256
  matched, and the viewer visibly rendered Cyrillic plus the heart glyph. A
  second Save As was cancelled, created no file and reported that nothing was
  retried. The bounded PDF slice is accepted.
- A future `view.json` is a versioned selected presentation, never a renamed
  canonical archive. PDF does not infer native tables, typeset math or images
  from the current safe-HTML grammar and gains no attachment or destination
  authority. Those capabilities require separately retained input semantics and
  evidence rather than widening this renderer silently.
  Conversation-to-image is not active work: ordinary browser screenshots cover
  the present need, and the idea returns only for a concrete scenario
  screenshots cannot solve.

- The pure `liska-html/1` renderer and opt-in current/selected File delivery are
  implemented. HTML is derived only from a hash-verified canonical archive and
  carries a deterministic provenance receipt; it is never reconstructed from
  legacy Markdown.
- Destination-finalized asset binding is implemented for current/selected File
  snapshots. A real archived JPEG passed exact byte/path/hash reconciliation,
  rendered through a local content-addressed image reference, and retained an
  honest placeholder for its unbound sibling.
- The all-branches HTML stack is implemented and live-verified. One prepared
  ordinal-derived session validates the graph and destination-finalized asset
  bindings once, dry-measures every leaf/index pair, accounts aggregate work and
  physical writes, then recreates and sends one pair at a time. Cancellation,
  unknown-write stop, independent Markdown/HTML completion and deterministic
  local index behavior are wired through the exporter bootstrap.
- Canonical authorization and background persistence are active only for an
  opted-in File all-branches request. Plain captures create presentation
  evidence only after the exact File archive trio is confirmed; attachment
  captures accept only matching destination-finalized evidence. HTML and each
  locally built receipt retain independent confirmed/unknown/not-dispatched
  outcomes, one-send transport and no retry/completeness invention.
- The exact installed live canary retained raw/manifest/canonical, two PNGs,
  two Markdown leaves plus index, two HTML leaves plus index and three receipt
  files. Every HTML byte length and SHA-256 matched its receipt, relative
  navigation rendered in Comet, and no provider or transient download route
  remained in the HTML.
- Automatic PDF remains a separate transport/rendering decision after HTML
  bundle behavior is stable.
- Tail-only image-aware Obsidian append is implemented and installed-live-
  verified under ADR-045. A synthetic production-message canary closed new-tail
  creation, different-ID/same-byte reuse, exact replay, filesystem readback and
  setting restoration. A separate scheduling-only instrumented canary proved
  the unchanged production base reread refuses an externally changed note after
  asset verification, while retaining the verified asset as honest reusable
  evidence. Exact production bytes were rebuilt and reinstalled afterward.
- Add an explicit snapshot deduplicator; never replace immutable captures by
  default.
- Pure analysis core implemented on `codex/snapshot-dedup-analysis`: explicit
  selected bytes only, strict bounded JSON, exact raw/manifest/assets/canonical
  replay, sparse preserve-only classifications, path-free reports and no
  mutation capability. ADR-043 records the contract. A filesystem/UI adapter,
  backlink coverage, preview, quarantine/undo and cleanup confirmation remain
  separate required slices.
- Local analysis/report page implemented on `codex/snapshot-analysis-ui`:
  repeated explicit folder picks, preflight-before-read, sequential cancellable
  reads/hashes, content-free ordinal rendering and one honest Save As JSON
  report. It has no cleanup controls or mutation capability. The installed
  Comet picker/analyze/Save As path is live-verified on two real snapshots: the
  physical report is byte-identical to its oracle, late terminal completion is
  reconciled without retry, and a cancelled later picker preserves the result.
  A separate 16-folder synthetic acceptance selected exactly 255 MiB, completed
  one uninstrumented Analyze, and accepted a native Cancel while the page showed
  its in-progress analysis status, with no late report or download. All 36
  source hashes remained unchanged. This closes near-limit read/copy/hash
  responsiveness in installed Comet.
- A separate opt-in Node acceptance now replays real synthetic raw, manifest and
  canonical archives through the production normalizer/analyzer at 94.04% of
  the unchanged shared JSON-string ceiling. Both snapshots verify with one
  preserve-only `same-raw-different-evidence` relation; a three-snapshot
  selection reaches 141.06% and fails once with fixed `limit-exceeded` and no
  partial report. This closes actual-scale parser accounting and aggregate-limit
  evidence in the core, not installed-browser responsiveness, peak-memory
  safety or synchronous-parser cancellation.
- Installed Comet now passes that exact accepted pair. The page admitted two
  3-file / 15,856,212-byte folders and completed one uninstrumented Analyze.
  The terminal state was first observed about 11.9 seconds after the click; both
  snapshots showed `Verified byte consistency`, and the relationship said to
  keep both because the raw bytes match but evidence differs. Save was not
  invoked; no report with mtime at or after the pre-run receipt appeared in
  either checked top-level Downloads root, and one older report predates this
  run. All six source lengths, hashes and exact mtimes remained unchanged. This
  closes installed-Comet parser-heavy responsiveness for the measured pair, not
  peak-memory bounds, synchronous cancellation or other browser families.
- Ordinary Google Chrome portability is live-verified on two synthetic raw-only
  folders: both exact 2-file / 1,081-byte cards rendered, Analyze reached the
  unchanged-source terminal state, both snapshots remained `Unverifiable`, no
  candidate relationship was invented, and Save was not invoked. Post-run
  hashes/sizes/timestamps matched; no new report or partial appeared. This does
  not claim every browser family or provider content-script route.
- After manual capture and recovery paths are boringly reliable, add a separate
  user-controlled daily backup service above the provider adapters. Begin with
  a rate-limited, resumable baseline inventory/export of every accessible chat;
  it may intentionally take several days. Thereafter, poll only bounded
  provider-specific chat-index/history metadata and export the provider IDs with
  a proven revision, update timestamp, cursor, or equivalent change marker.
  Never reopen every chat daily merely to discover whether it changed, and do
  not guess change from title, order, page presence, or local elapsed time when a
  provider has no reliable signal.
- Give each provider a separately reviewed discovery contract, cooldown,
  exponential backoff, daily request/page budget, resumable cursor and durable
  per-chat ledger. The ledger must expose baseline/export/check timestamps,
  observed change evidence, deferred/rate-limited/missed/error states, pause,
  manual retry and catch-up after downtime. Every successful update remains a
  new append-only raw/manifest/canonical snapshot; readable incremental output
  requires the same provider identity and a reverified historical prefix. The
  scheduler must not silently overwrite snapshots, invent completeness after a
  missed run, or acquire account-wide/provider network authority except through
  that explicit opt-in discovery contract.
- The first backup-foundation slice is now implemented and installed-live:
  `Catalog existing snapshots` explicitly selects one local archive root, reads
  only exact lowercase `manifest.json`, retains all other files as metadata and
  saves a deterministic private catalog. A real 495-file / 121-manifest run
  produced 121 unique valid entries plus four unassociated files; an independent
  core rebuild matched the 128,309-byte JSON exactly and every selected source
  file retained the same pre/post content hash. This is inventory evidence, not
  body verification, recapture authority or an account baseline.
- The second backup-foundation slice is also installed-live. One exact catalog
  created a dedicated IndexedDB journal with 24 paused items, revision 0 and no
  attempts. Reloading the extension closed the page; reopening recovered the
  same journal. Its physical 7,366-byte JSON export decoded and re-encoded byte
  for byte through the production core. This establishes inert resumability,
  not provider enumeration, capture, account completeness or scheduling. The
  remaining provider work must prove a sufficient list/update-marker contract
  before execution authority is considered; account-wide baseline and scheduler
  remain separate explicit choices.
- The pre-experiment source-only audit found that the ChatGPT and Claude capture
  adapters stop at exact single-conversation detail capture. Timestamp-shaped
  detail fields do not establish an account list, durable cursor or trustworthy
  change marker. ADR-052 therefore admitted no guessed comparator or synthetic
  list parser; ADR-053 later admitted only the observed Claude subset below.
  A provider evidence pass requires an explicit provider, signed-in account and
  exact workspace/organization choice, or `personal/no-workspace`, then at most three
  foreground read-only list requests with no detail/body fetches, mutation,
  automatic retry, background traversal or retention of real titles, IDs,
  cursors, account identifiers or response bodies. Any ambiguous or mismatched
  scope stops the pass. A confirmed account/workspace switch closes the current
  sample; the other scope may later receive its own capped pass and checkpoint.
  The initial ChatGPT recommendation was not authorization; the first Claude
  pass below is fulfilled, and any later pass needs its own scope and cap.
- Default future work targets the visibly active main account in
  `personal/no-workspace`; normally dormant backup accounts remain untouched
  unless explicitly selected. After a provider proves stable scope identity, a
  future canonical layout may use
  `provider/scope-key/conversation-key/capture-id`. Display names/emails remain
  aliases, not identity, and legacy captures without account binding stay
  `unbound/legacy` until a separate non-destructive migration design exists.
  Multiple accounts or workspaces may live as sibling scope roots without
  sharing cursors, histories or overwrite authority.
- A bounded Claude evidence pass is now complete. One foreground reload emitted
  three actual organization/workspace-bound `chat_conversations_v2` requests,
  exhausting the cap. The observed active-list query used limit 30, offset 0,
  `archived=false` and strong consistency; its envelope contained `data` and
  `has_more`, with 12 records and `has_more=false` in the sampled personal scope.
  No real values were retained. The ADR-053 terminal-page admission and opaque
  `updated_at` comparator are now implemented and accepted in merged PR #118;
  they remain pure and unwired. Pagination, archived visibility,
  repeat-body equality, marker monotonicity/material coverage, deletion semantics
  and rate limits remain unproven; no result may skip capture or authorize a
  baseline.
- The post-PR #118 audit on exact main `4c3ba7e` records
  [ADR-054](adr/054-local-verification-outside-capture-journal.md): verification of
  an existing selected snapshot stays outside capture journal v1. A confirmed
  attempt marks its item `recorded` and ineligible for another capture attempt
  in that run, while attempts reserve capture identities for intended new work.
  An offline one-item begin/settle driver would therefore confuse verification
  with baseline capture. Do not add that driver or provider wiring yet. Any
  future pure reattachment must bind the exact original catalog digest,
  provider/conversation/key, manifest length/digest and existing capture
  identity, distinguish `matched`/`mismatch` from verification/support outcomes,
  and mutate neither journal nor archive. A production baseline requires
  separately reviewed persisted purpose/capture semantics, provider evidence
  and explicit account-wide authority.
- The full update-driven backup goal remains unfinished. The next choice is a
  separately authorized provider evidence pass, versus a later explicit
  account-wide baseline choice after the required contracts are reviewed.
  Claude pagination, archived visibility, marker/scope and rate behavior remain
  possible bounded evidence branches. Neither branch is authorized here;
  semantic memory remains later.
- One separately authorized ChatGPT observation on 2026-11-05 reached its cap of
  three actual list-name requests: the Network table showed type `Fetch`, HTTP
  200 and names beginning `conversations?`. Only
  `conversations?limit=5&owned_only=false` was fully visible; two partial names
  contained `exclude_conversation_origin=tpp` and
  `conversation_origin=tpp&expand=false`, respectively. Their unread query
  suffixes are not wildcard grammar. Method and full URL were not inspected;
  `/backend-api/conversations` is only a candidate route-family inference.
  The context was an already-open chat with DevTools opened, not a deliberate
  reload or an isolated trigger. Recording stopped after the third request;
  no fourth was observed before stop, which proves neither network stop nor
  completeness. No row/details, response body or request headers was opened.
  No real values were retained, and no mutation or manual retry was invoked.
- [ADR-055](adr/055-chatgpt-list-route-evidence.md) keeps that observation
  docs-only. The exact installed AI Exporter 4.6.1 source audit found a
  pass-through fetch observer, not a demonstrated list-request constructor;
  DevTools attribution proves neither extension-created traffic nor a
  page-native caller. Query meanings, route relations, scope, identity,
  envelope/record types, pagination, markers, ownership, ordering and
  deletion/archive visibility remain unknown. HTTP 200 does not establish
  payload suitability. A request-shape classifier would encode lexical
  familiarity without a complete grammar or consumer, so no classifier,
  parser or runtime is added and update discovery has not functionally advanced.
  At that checkpoint, a next ChatGPT schema-observation pass required separate
  authorization, explicit scope, actual-request counting and stop conditions.
  Even safe aggregate list response structure needed explicit permission to
  inspect because the name-only pass excluded bodies; it authorized no further
  provider request. The distinct 2026-11-06 pass below does not reinterpret that
  history or resolve its caller attribution by analogy.
- [ADR-056](adr/056-chatgpt-native-sidebar-evidence.md) records a separately
  authorized native sidebar schema pass on 2026-11-06, starting from main
  `4fc0942480fa7eb35b6fcd989ac42ec684cea663`. The user disabled AI Exporter and
  one reload removed its loaded fetch wrapper. Network recording began empty
  and active. Reload itself emitted no relevant sidebar list because docked
  DevTools collapsed the sidebar; opening the sidebar once isolated the trigger.
  Exactly two matching native `Fetch` requests were emitted, both `GET` 200
  initiated by a ChatGPT CDN bundle: exact path
  `/backend-api/gizmos/snorlax/sidebar`, query keys/values
  `conversations_per_gizmo=0`, opaque `cursor`, `limit=20`, `owned_only=false`.
  The two cursor values differed and were not retained. Recording stopped at
  budget 2/3; the third request was deliberately unused because scrolling Recent
  could emit multiple refetches and overshoot the cap. Stop is not network or
  completeness proof.
- Both observed responses had top-level keys `{items, cursor}`: first-observed
  `items` length 20 with a string cursor, second-observed length 1 with cursor
  null. Both requests already had cursors; the initial boundary and exact cursor
  handoff equality are unproved. Do not call these initial/final account pages,
  claim 21 unique records or infer conversation completeness. Every visible item
  summary had `{gizmo, conversations}`, with nested conversations
  `{items: [], cursor: null}` under explicit `conversations_per_gizmo=0`.
  Empty nested arrays do not prove that gizmos have no conversations.
- One gizmo wrapper in the second-observed null-cursor response was transiently
  expanded for types only: `files` and `tools` arrays; nested `gizmo` object with
  `id` and `organization_id` strings; `has_tpp_conversation` and
  `is_space_backing` booleans; `product_features` object;
  `project_connector_scope_limits` and `project_file_limits` null. No headers,
  cookies, raw body or real identity values were persisted. Gizmo ID is not
  conversation identity; `organization_id` is not authenticated account/workspace
  binding. Stability, format, coverage and scope semantics remain unproved.
- This is exact native sidebar/gizmo-container evidence, not material
  conversation-discovery progress: no conversation record ID/type/format,
  scope binding, actual list-level marker or conversation-bearing list was
  observed. A tiny envelope parser is technically possible but would be unused
  evidence scaffolding; add no parser, classifier or runtime. A future diagnostic
  consumer could justify a strictly bounded gizmo-envelope parser, not a backup
  capability. Catalog, journal, schemas and runtime remain unchanged; baseline
  and scheduler authority stay gated, with semantic memory later.
- [ADR-057](adr/057-chatgpt-unbound-conversation-page-observation.md) records the
  separately authorized 2026-11-06 native conversation-list evidence. AI
  Exporter remained disabled and the matching requests were initiated by a
  ChatGPT CDN bundle. The ordinary `GET 200 /backend-api/conversations`
  requests exposed query constants `exclude_conversation_origin=tpp`,
  `expand=false`, `hide_snorlax=false`, `is_archived=false`,
  `is_starred=false`, `limit=20` and `order=updated` at observed
  offsets 0/20/40/60. Only bodies at 20/40/60 were inspected: exact
  `{items, limit, offset, total}` envelopes, integer `limit`/`offset` echoes,
  integer `total` and 20 items, with reported totals 41/61/81. Totals are
  uninterpreted metadata; no
  terminal page, actual total, continuation, completeness or unique-record
  count follows. Offset 0's response is unsupported.
- One record was inspected for keys/types only; its `id` was UUID-like and
  `update_time` ISO-like. The single sample does not prove every record
  shape. The same final burst also emitted a TPP ordinary-family request and a
  per-gizmo conversations request, but neither body was inspected; no union,
  deduplication or scope semantics follow. No headers, cookies, raw response
  or real values were retained.
- Request accounting is explicit: two earlier ordinary pages at offsets 20/40
  preceded a six-route UI-scroll burst, eight actual list requests total against
  a self-imposed soft cap of six. The broader read-only research was authorized,
  but the two-request overshoot is real. A UI gesture/Stop button cannot enforce
  a request budget; recording stopped after the burst and proves no network or
  completeness boundary.
- The accepted pure synchronous provider-local
  `observeChatGptUnboundConversationListPage` contract is unwired and limited
  to inspected offsets 20/40/60. It projects only bounded `id` and optional
  opaque `update_time` marker data from
  `chatgpt-backend-api-conversations.update_time/1`, with unresolved scope,
  unknown termination and uninterpreted `reported.total`. No comparator is
  justified; there is no continuation/completion inference, route-family union,
  cursor traversal, runtime, catalog/journal, capture, export, baseline or
  scheduler authority. This is material structural discovery progress, not
  update detection or production closure.
- Implementation acceptance passes 2 focused files / 174 tests and the full
  repository coverage run at 308 passed files / one skipped and 11,098 passed
  tests / three skipped. TypeScript, full lint with zero errors and 55 unchanged
  warnings, full Prettier, Idea-Threads, 77 docs-link tests, dependency audit,
  production build/ZIP and independent review all pass. The unwired module is
  absent from the built extension; its schema, marker and function-name strings
  have zero `dist` matches.
- The next gate is separately authorized evidence for authenticated scope
  binding, exact terminal traversal/restart, duplicate/reorder/filter behavior
  and controlled marker behavior before any skip decision. The completed pass
  authorizes no further provider or browser action.
- [ADR-058](adr/058-new-capture-purpose-evidence-contract.md) now isolates the
  first explicit `new-capture` semantic contract without wiring it. The accepted
  pure operation/evidence relation binds purpose, operation/attempt/reserved
  capture identity, provider/conversation/versioned key, exact catalog digest,
  canonical all-of destinations and strict graph/message/branch/asset
  completeness. File evidence remains terminal exact-path confirmation without
  byte readback; Obsidian evidence remains byte-length/SHA-256 readback. Missing
  facts are insufficient, contradictions are conflicts, malformed present
  identity/commitments are rejected, and `consistent` means only structural
  relation consistency of detached supplied data. Existing ChatGPT destination
  receipts are not silently promoted to settlement evidence. Journal v1,
  persistence, runtime, IDB, UI, build wiring, producers, provider execution,
  baseline and scheduler remain unchanged. The next semantic slice is a
  separately reviewed exact-producer adapter and purpose-aware persistence
  version after sufficient provider evidence and explicit user authority.
- [ADR-059](adr/059-chatgpt-producer-evidence-adapter.md) now preserves real
  current ChatGPT producer facts instead of asking a synthetic adapter to invent
  them. Existing File archive/binary success retains terminal exact-path
  confirmation without claiming readback; Obsidian retains the verified
  readback length and SHA-256. A separate additive factual receipt preserves the
  exact destination manifest, complete asset inventory, raw/manifest/canonical
  commitments and all sink observations while leaving the legacy receipt intact.
  The pure adapter independently verifies the legacy routing digest and the
  provider-aware catalog key. Only a reservation supplied before the first
  write can produce a purpose-consistent binding; ordinary manual and legacy
  exports remain insufficient or unsupported. The adapter is unwired, journal
  v1 and IDB are unchanged, and no baseline/scheduler authority is added. The
  next separate slice is an admission/execution handoff that reserves capture
  identity before provider work, followed later by purpose-aware persistence.
- [ADR-060](adr/060-catalog-bound-chatgpt-capture-handoff.md) now closes that
  ordering gap without wiring a baseline. The shared data-only admission accepts
  exact canonical catalog bytes; a pure handoff requires full-triple ChatGPT
  membership, verifies the provider-aware key and freezes operation, attempt,
  reserved capture and required destinations before any effect. A separate
  unwired executor requires an injected single provider request, uses the real
  capture/normalizer/inventory with that reserved ID and exposes no runtime
  fallback, retry, persistence or settlement. The real integration remains
  insufficient because current asset discovery is honestly `not-attempted`.
  Journal v1 and its dispatch token are unchanged and do not gain purpose
  meaning. The next separate slice is purpose-aware persistence v2 with
  restart/crash/retry semantics; provider scope, account-wide baseline and the
  scheduler remain later decisions.
- [ADR-061](adr/061-purpose-aware-persistence-v2.md) now provides a separate
  browser-local `liska-resumability-journal/2` database without touching v1.
  One immutable operation/attempt/capture reservation is globally unique within
  the retained v2 database; a session-private token is released only after IDB
  commit. Exact producer receipts and the recomputed adapter result survive
  close/reopen, while `consistent` remains merely `awaiting-resolution` and
  grants no settlement or retry. Explicit restart recovery fences in-flight work
  to unknown. One store-owned hash authority and exact projected
  pause/restart/abandon encodings prevent replay poisoning and near-limit dead
  ends. A native Chromium smoke passed reserve, claim, fresh-handle reopen,
  recovery, evidence commit and second reopen in an isolated deleted test DB.
  The next separate slice is a single-operation execution coordinator that
  consumes committed currentness at the actual request boundary; provider scope,
  account-wide baseline authority and scheduling remain later.
- [ADR-062](adr/062-single-operation-execution-coordinator.md) now connects one
  committed v2 reservation to the real inline ChatGPT request boundary without
  claiming exactly-once execution. The store consumes the session token once and
  invokes the request callback in the same synchronous continuation as its final
  fence. The coordinator runs the real capture/normalizer and an explicit
  no-acquisition producer mode: asset-bearing inventory remains
  `not-attempted`, while hidden resolver recapture, global fetch and binary sink
  defaults are unreachable. Structured outcomes retain request, capture,
  producer receipts and evidence-persistence facts independently; cancellation
  starts no later effect, uncertain commits trigger no retry and committed
  assessment is only `evidence-recorded`, never settled. Staged capture and
  attachment acquisition remain a separate ownership problem, together with the
  decision whether unpersisted late facts need crash-durable spooling. Provider
  scope, account-wide baseline authority and the scheduler remain later gates.
- [ADR-063](adr/063-explicit-staged-capture-ownership.md) now makes staged
  capture/archive ownership explicit without enabling acquisition. A complete
  injected stage port owns bounded read, canonical-stage creation and explicit
  release; request-returned leases bind exact execution identity and artifact
  commitment. Only selected stages transfer synchronously to a narrow sink, and
  execution releases each unselected lease once after started work drains.
  Cleanup outcome remains separate from capture/write facts, so dead stage
  references are not returned as usable evidence. Manual runtime defaults remain
  unchanged, while the staged coordinator touches no Chrome bridge. Late facts
  remain documented best-effort runtime output for unwired slices; no durable
  spool is implied. The next separate slice enables one named resolver family
  only through a complete resolver/acquisition/binary capability bundle, with no
  recapture, global-fetch or runtime-message fallback. Provider scope,
  account-wide baseline authority and scheduling remain later.
- [ADR-064](adr/064-explicit-ordinary-direct-png-acquisition.md) now proves one
  such family offline without adding a live adapter. The staged coordinator can
  accept only the complete `ordinary-direct-png/1` resolver/fetch/single-binary
  capability bundle, with one deterministic attempt, explicit 1 byte–8 MiB and
  1–30-second limits, whole-ledger ambiguity/Library/interpreter denial and no
  omitted fallback. The real acquisition core still verifies URL, response,
  PNG bytes, length and SHA-256; normalized destination facts cannot promote an
  unknown or not-dispatched binary write to fetched. Existing manual defaults,
  production imports, UI, other attachment families and v1 remain unchanged.
  A live provider adapter and installed byte acceptance require a separate
  explicit decision; provider scope, baseline and scheduler authority remain
  gated.
- [ADR-065](adr/065-explicit-baseline-plan-core.md) now adds the missing pure
  multi-item planning layer without launching a baseline. Exact canonical
  catalog bytes plus a nonempty explicit subset create deterministic
  `new-capture` plan bytes and a separately reverified digest. A bounded
  data-only checkpoint starts/restarts paused, retains immutable operation links,
  reservation-slot charges, explicit cooldown/window observations and exact
  caller time. Projection replays complete detached v2 snapshots into
  conservative untouched/reserved/unknown/awaiting-resolution/paused/conflict
  categories; every next decision remains `executionAuthorized: false` and
  `no-unattempted-items` never means complete. V1/v2 stores and schemas remain
  unchanged. Durable plan storage, atomic charge+reservation, provider traversal,
  live execution and scheduling are later explicit gates.
- [ADR-066](adr/066-durable-baseline-owner-atomic-reservation.md) now persists
  exactly one baseline owner in a new rollback-isolated two-store IndexedDB. Its
  exact catalog/plan/checkpoint envelope and v2-format reserved operations share
  one complete-inventory CAS transaction, so the item link, reservation-slot
  charge, observation and operation insert either all commit or all abort. Fresh
  handles require explicit paused recovery. A refused upgrade abort is unknown;
  transaction aborts wait for terminal commit/abort and only a missing terminal
  event becomes unknown. None authorizes automatic retry. Existing v1/v2
  databases remain untouched. This slice has no
  dispatch token or evidence writer, so its first reserved item intentionally
  blocks further progress. A baseline-owned coordinator/evidence adapter is the
  next separate gate; provider traversal and scheduling remain later.
- [ADR-067](adr/067-baseline-owner-execution-store-port.md) now supplies that
  unwired adapter without adding a second coordinator. A frozen branded
  five-method store port preserves the native v2 path and binds one exact
  baseline-owned reservation. Claim, interruption, pause/restart and factual
  evidence update operation bytes plus the latest checkpoint observation in one
  atomic owner transaction. Session-local tokens burn before awaits; close,
  pause, recovery, versionchange and unknown commits fence authority. After
  awaiting-resolution, another untouched item may be reserved only by a separate
  explicit call—never automatically. No production consumer, provider runner,
  settlement, retry or scheduler is added. Native-browser synthetic acceptance
  and any manual provider binding remain later explicit gates.
- [ADR-068](adr/068-isolated-baseline-owner-native-harness.md) now isolates the
  native owner/coordinator gate in a separate direct opt-in MV3 Options page.
  Its exact manifest has empty permissions and host permissions plus network-
  denying CSP. The build compiles the real owner, branded port, coordinator,
  capture/producer/stage/evidence path while replacing only four dormant
  ambient defaults behind exact normalized source-hash pins and counted throwing
  sentinels. One guarded random test database exercises staged selected-byte
  verification, awaiting-resolution evidence, explicit second reservation,
  close/reopen paused recovery, in-flight restart to unknown, stale capability
  denial and exact cleanup. Offline browser simulation and one visible installed
  Comet run now pass all 14 fixed rows; the native receipt reports 842 ms total,
  146 ms maximum scheduling gap and zero network/ambient calls. File/Obsidian
  facts remain explicitly simulated in memory; production wiring,
  provider/account scope, real destinations, manual baseline execution and
  scheduling remain unchanged.
- [ADR-069](adr/069-closed-multi-provider-journal-v3.md) adds the first Claude
  foundation without changing any accepted bytes. The new pure
  `liska-resumability-journal/3` record is closed to exact ChatGPT/Claude
  provider, receipt-schema and adapter-version combinations. Claude receives a
  separate strict factual receipt and replay adapter; provider-aware identity,
  pre-write intent, destinations, commitments, completeness, assets and sink
  assurance are revalidated, while incomplete Claude facts remain insufficient.
  The 64 KiB record/lifecycle/headroom contract has no store, owner, coordinator,
  browser, capture, destination, migration or production consumer. A new
  rollback-isolated owner/checkpoint domain is the next gate before any live
  Claude request.
- [ADR-070](adr/070-provider-checkpoint-v2-without-persistence.md) now rebinds
  baseline checkpoint/progress semantics to journal/3 without changing accepted
  plan bytes. The exact checkpoint/2 schema remains append-only and bounded;
  mixed ChatGPT/Claude identities, operation/full-record digests, replayed
  provider evidence, charges and history are reconciled conservatively. Missing
  known records conflict, orphan records fence as unresolved effects, and even
  consistent awaiting-resolution facts remain touched—not complete or
  retryable. All decisions remain non-authorizing under the fixed stop order.
  The pure slice has no store, owner, IDB, capture or production consumer; the
  rollback-isolated atomic owner is still the next separate gate.
- [ADR-071](adr/071-provider-baseline-owner-v2-atomic-reservation.md) now closes
  that reservation-only persistence gate in a fresh rollback-isolated
  `liska-baseline-owner-v2` database. Exact catalog, unchanged plan,
  checkpoint/2 and revision-0 reserved journal/3 bytes share one two-store,
  complete-inventory CAS transaction. A new handle must explicitly recover to
  paused planning, stale hash/session continuations cannot write and uncertain
  terminal outcomes never authorize retry. Every result remains
  `executionAuthorized: false`; there is no execution port, evidence writer,
  provider request, automatic continuation or scheduler. Native storage-only
  acceptance is the next separate gate.
- [ADR-072](adr/072-provider-owner-v2-native-storage-harness.md) now accepts that
  physical storage boundary through a separate zero-permission MV3 harness. The
  exact 37-module owner/2 closure passes deterministic two-handle CAS,
  read-only inspection, close/reopen, paused recovery, blocked continuation,
  stale-session and genuine Claude reservation checks without execution or
  provider effects. One continuously visible installed-Comet run passed all 13
  fixed rows in 249 ms with a 21 ms maximum gap, exact two-lifecycle cleanup and
  zero network calls. The next gate is a separately reviewed owner/2 lifecycle
  and evidence port—not a live provider runner or scheduler.
- [ADR-073](adr/073-provider-owner-v2-lifecycle-port.md) now supplies that
  journal/3-specific port without widening the old journal/2 coordinator. One
  owner-bound, runtime-branded five-method surface atomically claims a reserved
  record, burns one session token at consume, retains explicit uncertainty and
  maps provider-selected factual receipts to awaiting-resolution with the
  matching checkpoint observation. Pause/restart revoke first; unknown commits
  never retry; awaiting evidence never settles or reserves automatically. Exact
  5/4/3 record-revision and checkpoint/history projections fail before effects
  when late evidence could not fit. The next gate is separate synthetic native
  lifecycle acceptance, not a live Claude request.
- [ADR-074](adr/074-provider-owner-v2-native-lifecycle-harness.md) accepts that
  lifecycle through a third isolated zero-permission native harness. The first
  installed run exposed a real terminal-observer ordering gap in the harness;
  the corrected bundle retained exact abort and two-store rollback assertions
  and passed all 13 rows with exact cleanup and zero network calls. This closes
  synthetic owner/2 lifecycle evidence only.
- [ADR-075](adr/075-claude-account-baseline-catalog.md) opens the explicitly
  authorized full current-personal Claude baseline without widening captured-
  snapshot truth. The first pure catalog consumes only exact ADR-053 active-list
  observations plus matching opaque manual scope evidence, retains IDs/opaque
  markers and always reports archived unobserved/account incomplete. Newly
  discovered chats need a separate account-inventory source and later durable
  cursor owner; fake capture manifests and owner/2 batch expansion are rejected.
- [ADR-076](adr/076-bounded-claude-list-probe.md) adds the first intentionally
  live-capable but still non-persistent Claude baseline diagnostic. A trusted
  popup click pins one selected Claude document and owns at most four serial
  active/archived list GETs. Output is content-free; scope remains unresolved
  while only bounded candidate header names are retained. Absolute deadlines,
  response cancellation, invocation-token navigation abort and late lock
  ownership prevent request overlap. Detail capture, catalog admission and
  durable cursor work remain later gates until the installed probe is reviewed
  and run once with explicit confirmation.
- [ADR-077](adr/077-claude-list-probe-verification-evidence.md) records that the
  first installed v1 probe stopped before network on Claude's reply-verification
  banner. Historical list evidence showed that banner did not itself deny list
  reads, so v2 latches it as a content-free boolean while keeping scope
  unresolved. Real 401/403 remain hard stops; the reviewed v1 schema and local
  zero-request receipt are preserved rather than silently reinterpreted.
- [ADR-078](adr/078-claude-list-probe-route-hints.md) records the second
  installed zero-request result: v2 passed banner admission but resource timing
  exposed no organization route after reload. V3 reconciles only exact bounded
  resource routes, an exact current-chat verification link and the single named
  `ccd-sync-org` storage key. Sources must agree; duplicate authority query
  parameters and conflicts stop before fetch. Only the route-evidence class
  leaves the page, while scope remains unresolved.
- [ADR-079](adr/079-claude-list-probe-v4-evidence-visibility.md) records the
  offline `/4` evidence contract: exact page/global archive-flag accounting,
  reconciliation, pagination checks and atomic page admission, with scope
  unresolved and no new provider or persistence authority. The popup exposes a
  compact scroll-area evidence card. One reviewed installation of producer
  head `87310e556f1ab986c577dad2f0ce8336a304a925` (merged as
  `34901bc3b52d7163212ac24755629a953e4606b9`) was reconciled by exact
  relative-file SHA-256; one confirmed click returned `stopped / scope-unresolved`
  with 2 requests, 2 pages, 12 active records and zero archived records, with
  per-page archive-flag evidence and no retry. Only the names
  `anthropic-organization-id` and `anthropic-workspace-id` were observed. The
  remaining gate is a separate exact scope contract that may read only those
  names and must prove value grammar, cross-page consistency, route-org match,
  privacy-preserving fingerprint and a manual personal-scope boundary. This
  does not prove account completeness, general pagination, archival deletion
  coverage or authenticated personal account/workspace scope.
- [ADR-080](adr/080-claude-list-probe-v5-header-pair-observation.md) records
  the offline `/5` contract and one exact installed live acceptance.
  One user-confirmed click with no retry returned `stopped / scope-observed`,
  verification true and `multiple-consistent` route evidence: two requests,
  two pages and twelve records. The active offset-0 page was terminal with 12
  valid UUIDs, 12 markers, 12/12 boolean archive flags and no mismatches; the
  archived offset-0 page was terminal and empty. The two exact header names
  were observed consistently. The git-ignored local receipt is content-free
  and contains no raw values, fingerprint, private route or user content. This
  does not prove account completeness, pagination, archived-history
  completeness, provider semantics, authenticated personal scope or stable
  cross-run identity, and it does not admit the catalog or run a baseline.
- [ADR-081](adr/081-claude-account-catalog-admission.md) adds the offline
  one-collector projection core, not a wrapper for independently reviewed
  receipts: equal counts cannot tie target identities to a scope. One future
  invocation must acquire the exact pair and both terminal offset-0 pages,
  check the pair across replies and bind the manual visible-personal choice.
  The core derives a stable, linkable scope pseudonym and reuses the `/1`
  catalog; companion evidence is explicitly caller-projected and records the
  empty archive projection without claiming live provenance.
  Neither completeness nor execution is granted.
- [ADR-082](adr/082-claude-account-baseline-owner-v1.md) implements the
  storage-only predecessor: one exact ADR-081 seed in a fresh, rollback-isolated
  paused owner, max 30 targets and 64 KiB, with commit/abort/unknown terminal
  truth and no overwrite or execution authority. The packaged synthetic native
  gate passed once in an ephemeral zero-permission Chromium profile with exact
  `cancel/close/race/reopen/cleanup` rows and cleanup. PR-155/ADR-086 then
  accepted an installed current-account canary. The bounded sequential manual
  current-personal baseline is now complete; see ADR-087. It does not satisfy
  the future owner-bound resumable runner. No scheduler follows.
- [ADR-083](adr/083-claude-account-collector-v6.md) implements the separate
  single-click collector. Bind to the popup's clicked tab/window/URL; require
  the selected chat in the active page before the archived request. A confirmed
  commit with unavailable or timed-out final verification is still retained,
  without claiming navigation or late storage. T33's paused-owner commit is a
  distinct gate: ADR-086's installed canary observed an existing owner and did
  not write. Manual detail/File evidence is now recorded in ADR-087; it does not
  establish owner-bound resumability.
- [ADR-087](adr/087-claude-artifact-archive-route-admission.md) admits only the
  exact selected Artifact route through one literal classifier shared by
  extraction and background persistence. The final installed route canary
  retained raw/manifest/canonical companions in both File and Obsidian. The
  bounded manual baseline covered 12 current-personal targets: 12 raw/manifest
  pairs, nine nonempty canonical/Markdown pairs, and three truly empty pairs
  without invented outputs; the assembled snapshot is 42 files / 2,187,461
  bytes. Attachments and isolated Artifact-frame bytes remain
  not-attempted/omitted; `accountComplete=false`; no branches, completeness,
  scheduler, or cross-account claim is made.
- Preserve four independent layers instead of collapsing them into one mutable
  system: (1) periodic official exports as cold external evidence, roughly every
  one or two months; (2) daily update-driven Liska append-only raw/manifest/
  canonical snapshots; (3) the existing readable Markdown/HTML branch-aware
  presentation layer; and only then (4) a future living-memory layer for themes,
  links, unfinished threads and semantic recall. Later layers may index and
  reference earlier evidence but must never silently rewrite, deduplicate, or
  delete its archive truth. Design the living-memory system only after the first
  three layers have boring recovery and reconciliation paths.

### Cross-cutting hardening

- Repair current ChatGPT capture compatibility as a separate slice. Fresh live
  historical-image retries confirmed three honest pre-destination stops:
  A-strict can reject a newly observed opaque path, passive structured capture
  can time out after the page uses a different request family, and the DOM
  fallback currently finds no primary turn selectors on that UI. Do not weaken
  complete-graph claims or fold this provider drift into HTML asset binding.
  The timeout is specifically the 15-second no-claim timer for the legacy
  queryless singular request, not a payload/image timeout. First add value-free
  strict-replay mismatch categories, then inspect current live turn attributes;
  widen neither route equivalence nor DOM selectors without that evidence.
- Current candidate adds one replay-only fixed diagnostic:
  `target-not-observed-singular-path-seen`. It records only that the exact
  current singular pathname was seen before the existing no-claim deadline;
  it does not claim a GET, response, completeness, eligibility or usable bytes.
  Candidate/claim/dispatch rules, timers, exact plural query grammar and generic
  `target-not-observed` remain unchanged.
- One bounded fresh-tab DOM inspection read only aggregate shapes and found the
  current selectors intact: five `div[data-turn-key]` roots, each with one user
  bubble, one assistant marker and one assistant Markdown block, plus the exact
  timeline scroller. The earlier zero-turn symptom was not reproduced; do not
  widen selectors without a contrary current shape.
- The first exact-build A-strict canary exposed a separate orchestration hang:
  the UI stayed `Syncing…` for more than five minutes although replay's
  background deadline is 190 seconds. No marker tab, Save As dialog, fixed G2O
  error, Download/Obsidian artifact or mutable note appeared. The content-side
  runtime message had no deadline. A bounded 205-second envelope is now a
  candidate; only its self-created timeout maps to fixed detail
  `opaque-replay-runtime-message-timeout`. It never retries, cancels, writes or
  exposes the late/private runtime outcome.
- Before that envelope could be exercised, live extension diagnostics exposed
  service-worker registration status 15: a transitive browser decoder export
  eagerly evaluated `document.createElement` in the worker. The current
  candidate aliases only that exact dependency to its equivalent DOM-free
  table decoder and runs a fail-closed transitive emitted-worker guard after
  every production build. Old-dist rejection, full decoder parity, 30 focused
  guard tests, the 7,321-test complete suite and independent review are clean;
  the exact installed build then registered its worker and completed one fresh
  foreground historical-chat replay in about 30 seconds. File and Obsidian
  received identical complete structured Markdown; the immutable archive's raw
  response and four fetched JPEG/PNG assets reconcile to manifest lengths and
  SHA-256 values, while two unsupported references remain honestly
  `not-attempted`. The worker/message/replay live gate is closed.
- Shared graph membership validation is now linear, ChatGPT sandbox-link parsing
  is bounded, and DeepSeek normalization has an explicit post-raw node ceiling.
- Settings-stable durable routing is implemented across first-party archive,
  binary, and Markdown writes. Every new write carries a detached, secret-free
  settings snapshot; background rejects drift or a newly disabled destination
  as `settings-changed` before dispatch. This is an admission-time guarantee,
  not atomic cancellation or fixed physical-vault identity.
- Staged settings mismatch can exact-abort only the named temporary stage after
  ordinary sender validation. Cleanup failures retain only the fixed
  archive/binary cleanup-deferred warning; arbitrary private errors do not cross
  the boundary.
- Operation-local all-branches write accounting is implemented for raw,
  manifest, canonical, and binary attempts. Confirmed and unknown bytes from
  every requested destination seed the physical budget; not-dispatched attempts
  charge zero. Receipts are not added twice and remain the sole authority for
  Markdown/index eligibility, provenance, links, fetched assets, and
  localization.
- Sink outcomes are exact opt-in evidence. Legacy durable callers and ordinary
  Markdown retain their old response shapes. Cleanup failure cannot erase a
  confirmed write, while malformed/incomplete/foreign ledger evidence blocks
  further Markdown instead of selecting receipt-only fallback.
- The automatic ledger consumer remains all-branches only. Current/selected and
  DeepSeek expose the optional seam but do not manufacture unused audit state;
  no persistence across browser/worker restart, retry, deletion, recovery, or
  net-disk claim is implied.
- Typed DOM history loading is now separate from archive completeness. Known
  partial Base/Gemini results cannot replace a longer exact same-conversation
  mutable Obsidian note, and an untrusted old count fails closed before image or
  Markdown writes. New partial notes, File/Clipboard, valid complete/unknown traffic,
  and immutable snapshots retain their earlier behavior. This is a count-based
  shrink guard, not proof of prefix alignment.
- Keep the completed aggregate branch/write ceilings fixed. The remaining live
  choice is whether to retain the honest 1 GiB source-work refusal or explicitly
  review a 1.25 GiB bound before a complete wide-graph File/Obsidian run.
- Re-run focused security/diff review at meaningful boundaries, not after every
  cosmetic change.
- Continue repository-wide triage and the untouched-provider upstream audit in
  the [security follow-up plan](security-todo.md).

### 8. Official export import and cross-format reconciliation

- Pure core implemented: stream a bounded official conversations array, select
  one exact provider ID, and retain only that object's original bytes with
  index/offset/source-length provenance. No neighboring conversation content is
  copied into the result.
- Official captures use an explicit file-slice source instead of a fabricated
  HTTP endpoint. Existing web and DeepSeek manifest bytes remain unchanged.
- Official parent-only graphs derive child links in parsed mapping order and
  disclose that derivation. Mixed explicit/derived links fail closed; metadata
  lineage never overrides node `parent`.
- Asset descriptors are preserved as metadata-only `not-attempted` records.
  This core does not search the export directory or infer binary ownership.
- Canonical refusal returns `raw-only` with the verified excerpt and manifest;
  it never upgrades a failed graph to a complete archive.
- Local evidence covers the real 109,346,038-byte export and one real branched
  conversation without logging content. See ADR-037 and STATUS.
- Pure compare-only core implemented: `liska-chatgpt-comparison/1` accepts one
  web and one official canonical snapshot of the same exact conversation,
  scopes every fact left/right, and reports exact-ID matched, source-only, and
  typed conflicting facts without copying conversation prose or merging inputs.
- A private content-free real pair exposed 200 web-only nodes/messages while all
  42 exact asset IDs matched. This is retention evidence, not proof of why the
  official export omitted those nodes or that either source is complete. See
  ADR-038 and STATUS.
- Do not merge canonical archives yet. Source refs currently name artifact IDs
  without capture IDs, so concatenating provenance across snapshots would be
  ambiguous. Do not infer equality from title, timestamp, filename, archive ID,
  or current-branch Markdown.
- Local File flow implemented: the popup opens a dedicated extension page with
  two read-only JSON inputs; the exact web conversation ID selects one official
  conversation, and one deterministic Save As ZIP preserves official raw,
  manifest, canonical, comparison, and a root bundle manifest. Canonical refusal
  produces an explicit raw-only recovery ZIP rather than false success.
- The selected web bytes are bound by exact length/SHA-256; source filenames and
  paths never enter bundle metadata. Because file selection grants no write
  authority, the user chooses physical same-folder placement in Save As.
- Stacked Obsidian candidate implemented: direct extension-page delivery is
  explicit and off by default; it requires Local REST API 5.5+ atomic
  `If-None-Match: *`, preflights every fixed target, writes/readbacks each
  artifact sequentially, and commits the unchanged root manifest last. Any
  uncertainty stops successors without retry or deletion. Installed 5.1.0 was
  correctly refused before vault-path access; after updating to 5.5.2, a real
  normalized five-artifact writer/readback, root-last completion, deliberate
  412/no-overwrite race and post-admission cancellation all passed. Native
  `chrome-extension://` file-picker/result rendering and actual page unload are
  not claimed by that direct production-core canary.
- Stacked multi-shard candidate implemented: legacy `conversations.json` remains
  supported, while explicitly selected `conversations-NNN.json` files are sorted
  and fully validated sequentially under shared 2 GiB / 100,000-record / 1,000-
  source ceilings. Exact IDs are unique across the whole set; later shards cannot
  be skipped after a match. Shard-local provenance retains only numeric index.
- Four measured manifest-v1 exports consistently declare six shards `000…005`.
  A real 477,261,486-byte six-shard smoke completed normalized in about 11.7 s.
  Four literal `{}` padding records in shard 004 are counted, disclosed and
  ignored only for identity validation; nonempty identity-free records still
  fail closed. An exact installed-page run accepted six files and verified an
  Obsidian-only snapshot; direct exact-head canaries separately close shuffled
  ordering, later-shard cancellation with zero output, ZIP parity and omitted-
  target refusal. Installed negative-input acceptance now also closes invalid-
  extra-file refusal and a trusted native Cancel against a transient held read
  of a synthetic 512 MiB later shard. The clean receipt marked the native click
  trusted (`isTrusted: true`) and recorded the exact no-output warning, hidden
  results, restored controls, zero baseline/terminal Local REST requests,
  unchanged sources and no new ZIP. Arbitrary uninstrumented timing and actual
  page unload remain unclaimed.
- Optional manifest-guided admission candidate implemented: a separately
  selected exact `export_manifest.json` is capped at 2 MiB, strictly parses only
  provider schema v1, projects the logical `conversations.json` declaration and
  requires exact equality with separately selected canonical shard basenames
  before either source scan. Missing, duplicate, unexpected, path-like, stale,
  cancelled or malformed selections fail with zero later work. Raw manifest
  bytes and unrelated inventory never enter the UI result or durable output;
  the explicit clear control returns to no-manifest/legacy mode without reload.
  This validates declared names only, not shard content authenticity or export
  completeness. Installed acceptance now also passes: one measured provider
  manifest plus six synthetic shards reached Save As and deliberate no-save;
  omitting one declared shard refused before Save As; Clear manifest preserved
  all other selections. Post-run hashes/sizes matched and no output appeared.
- A core-only adapter for one explicitly selected official export ZIP is now
  implemented without changing the existing importer, reader or UI. It accepts
  the exact root layouts already supported as files: legacy
  `conversations.json`, shards with a verified manifest, and older shards with
  explicit `absent-unverified` declaration status. ZIP32 metadata is bounded and
  fully reconciled; only selected STORE/DEFLATE JSON payloads are streamed, and
  unrelated payloads are never read or inflated.
- Content-free evidence covers five real official ZIP central directories:
  DEFLATE-only, 1,048–2,343 entries, no encryption/descriptors/ZIP64/comments,
  four six-shard+manifest layouts and one five-shard manifest-absent layout. A
  separate inventory of nine unpacked ChatGPT export sets found four legacy,
  one manifest-absent sharded and four manifest-backed sharded sets, all with
  their conversation JSON at the export root. The unpacked JSON/shard picker
  remains the primary archive path; ZIP is additive pre-extraction convenience,
  not a second reader or source of truth.
- Implemented candidate: one explicitly selected browser `File` can become an
  anonymous frozen ZIP range source through captured native Blob/File
  operations. Exact safe ranges, the existing archive ceiling, independently
  owned bytes, prompt abort and fixed content-free failures are covered without
  using filename, MIME, path, timestamp, network, extraction or whole-file
  buffering as authority.
- A separate opt-in MV3 acceptance extension and independent generator now
  produce eight deterministic ZIP32 cases for exact legacy/sharded layouts,
  STORE, malformed raw DEFLATE, a 1 MiB trailing boundary and a large
  backpressure/cancellation workload. Its manifest has zero permissions/hosts
  and no network/background/content-script authority. Normal production build
  and packaged ZIP contain no harness, fixture index or test marker.
- Installed-Comet File-picker/native-runtime synthetic acceptance is complete
  on 2026-11-01: one clean visible zero-permission harness run returned overall
  `PASS` for all eight cases, ranges/owned buffers, raw DEFLATE negatives,
  paused-consumer backpressure, active/delayed abort and responsiveness. The
  measured phase took 1,341.5 ms; all eight postflight hashes stayed unchanged,
  and independent verification matched every fixture length/full SHA-256.
  Exact metrics and the index hash are in ADR-046. An earlier hidden-tab run
  remains `INCONCLUSIVE`, not evidence or a runtime failure.
- Production ZIP UI/delivery and separately authorized private official-export
  acceptance remain open. The synthetic pass proves only this exact installed
  Comet picker/native workload, not a private export, archive authenticity or
  completeness, total browser memory or OS read cancellation. Automatic
  directory discovery, external binary association, archive merge and snapshot
  deduplication also remain separate explicit slices.

### 9. Adjacent provider: Dots chat export

- Treat Dots as a separate provider investigation, not as another ChatGPT URL or
  a DOM-selector variant.
- Confirmed false positive: two trusted clicks on `https://chatgpt.com/dots/home`
  produced separate 9,091-byte files that were identical after removing only
  generated ID/timestamps. They were labelled `source: chatgpt`, used a
  timestamp-derived identity, and contained only ten visible DOM messages (five
  user/five assistant) with no raw, manifest, canonical archive, or loss warning.
  This is not Dots support.
- First safety slice implemented: classify `/dots` and `/dots/*` before ordinary
  ChatGPT extraction, suppress both misleading ChatGPT controls, and prevent
  direct sync from reaching Base DOM fallback. An explicit Dots-specific user
  surface remains part of the real adapter; this guard does not claim support.
- First identify the authenticated page-owned conversation transport, raw graph
  or event model, current-thread identity, pagination, branches, tool content,
  media, and attachment families without reading unrelated Dots/account state.
- Route grammar is now grounded by one authorized selected-tab observation:
  exact JSON GETs used `tbo/by-thread/{thread}`, `tbo/{dot~user}`,
  `tbo/{dot~user}/threads` with only `include_hidden,limit`, room metadata, and
  `messaging/rooms/{room}/messages` with only `limit`. Separate room-live,
  aeon/prepare and voice routes are realtime/write surfaces, not history input.
  The observation retained only method, redacted path shape, query-key names,
  status and MIME; it read no headers, cookies, storage or bodies and generated
  no API request/message. One selected-tab reload was used; a route-string scan
  of official exports yielded no matching Dots/TBO/room evidence, while any
  alternate Dots representation in those exports remains unverified.
- Probe design gate: a first implementation may observe only one exact
  room-metadata GET and its same-room messages GET, accept exactly one room
  identity during a short-lived user-initiated selected-tab operation, and emit
  only a bounded schema projection. The TBO route bodies remain out of scope
  until separately justified; route presence alone does not prove that they omit
  memory, persona or account state. Capture the schema-only room/messages shape
  before authorizing a raw artifact. Do not add a generic same-origin observer,
  direct replay, realtime stream capture, dynamic allowlist learning,
  memory/persona collection, or unrelated account traffic.
- Diagnostic candidate implemented on `codex/dots-schema-probe`: popup-only
  authorization, one selected-tab reload, synchronous MAIN document-start
  observer, exact same-room pairing, fixed structural vocabulary, independent
  tab/document/result validation and a fixed local JSON download. It does not
  persist provider values or call archive, Obsidian, Clipboard or settings
  sinks. Installed canaries remain evidence-only; do not widen Fetch/init/route
  admission merely to turn a fixed refusal into success.
- Installed evidence: one stable-page run armed correctly and returned
  `target-not-observed`, with the nonce removed and no file written. Comet also
  required ordinary ChatGPT and Dots to share one ordered MAIN document-start
  entry, and Dots may remove the nonce fragment itself in the same document.
  Both compatibility seams now have focused build/runtime coverage.
- The observer can now report fixed `request-init-present` for an exact room
  Fetch solely from second-argument presence; it never reads or reflects an init
  field. The first later attempts were invalid because the page failed during
  reload, so Fetch-init versus URL-object versus XHR remains unproven.
- One later stable-page trusted canary returned `timed-out`, with no remaining
  nonce fragment and no diagnostic download; no retry was made. MAIN versus
  background timeout origin is unresolved, so this does not classify
  RequestInit, URL-object or XHR and does not authorize widening admission or
  repeating the current probe merely to force a terminal classification. That
  result required a separate explicit live decision and a diagnostic that first
  distinguishes the two deadline sources.
- Diagnostic candidate `codex/dots-timeout-origin` now assigns
  `observer-timed-out` only to the existing MAIN hard deadline and
  `background-timed-out` only to background polling exhaustion. The legacy
  generic code remains accepted for mixed-version compatibility but is no
  longer emitted by either current path. Request admission, 15/20/25-second
  timing, cleanup, document pinning, projection shape and sink authority are
  unchanged. The installed result below tests this distinction; the code change
  alone does not establish Dots transport or authorize a raw adapter.
- One separately authorized installed canary on 2026-11-01 used the exact
  selected `/dots/{dot~room}` tab and returned exactly `background-timed-out`.
  The nonce fragment was absent afterward; no top-level Dots/schema diagnostic
  file appeared, and the code returned before diagnostic download. The installed
  build and rollback safe aggregate are recorded in the
  [dated checkpoint](../STATUS.md#dots-timeout-origin-installed-canary-2026-11-01).
  No retry was made.
- This proves popup/background messaging, selected-route/nonce admission and
  completion of marker-update/reload promises, but background accepted no
  terminal MAIN state before polling expired. It does not prove hook arming,
  MAIN execution, endpoint admission, transport kind, a room response,
  RequestInit/URL-object/XHR classification, schema capture or download failure.
  `observer-timed-out` would instead require background to accept the MAIN
  hard-deadline error; ready acceptance and document pinning remain unknown here.
- The one-canary trigger is spent with negative schema evidence. No retry or
  code/timer/admission/permission/sink change is justified. If separately
  authorized, investigate only whether background ever accepted ready and
  pinned a document through a bounded value-free diagnostic, not another
  unchanged canary.
- Keep the MAIN observer import-free and the serialized page-state reader in
  `lib`; background-to-content imports violate the repository layering gate.
  Current full coverage is 95.04% with the unchanged 95% statement threshold.
- Treat the schema button as temporary evidence tooling. Hide or remove it from
  the ordinary product surface after the real raw transport contract is proven.
- Preserve one exact conversation-scoped raw artifact before designing the
  provider adapter; retain unknown event types instead of flattening them.
- For the current intended Dots workflow, use one Dot to one long-lived room as
  the working identity hypothesis. The first real adapter run should write a
  complete raw/manifest/canonical/Markdown snapshot; later runs may append only
  provider-ID-backed tail messages when the same Dot/room identity and exact
  historical prefix are reverified.
- Keep every later raw/manifest/canonical capture as a new append-only snapshot
  even when the readable Markdown tail is appended. A changed room, edited or
  reordered history, missing pagination evidence, or a non-prefix capture must
  produce a separate snapshot plus an explicit diagnostic instead of silent
  merge or overwrite.
- Map verified Dots raw data into `liska-thread/1`, then reuse existing Markdown,
  branch, Downloads, and Obsidian layers only where their contracts really fit.
- Keep Dots memory/persona configuration, global activity, and unrelated dot
  conversations outside capture scope unless the user explicitly selects them.
- Evidence gate: synthetic fixtures from a sanitized live shape, one ordinary
  live current-chat capture, explicit loss diagnostics, and a separate
  attachment/branch assessment before enabling the provider generally.

### 10. Extension-owned export popup

- Make `Export` the default popup tab and `Settings` the second; keep
  situational choices with explicit export actions.
- Any optional warm fox is launch-only. Older or unsupported browsers use the
  toolbar popup or a compact extension-owned window fallback, never a forced upgrade
  or direct page-DOM export.
- Track popup lifecycle, one-shot binding, branch/Stop, fox default,
  feature-detected popup/window fallback, and tests in
  [ITH-009](idea-threads/ITH-009-extension-owned-export-popup.md).

### 11. Distant provider: muse.ai

- Treat `muse.ai` as a separate future provider investigation, not as a variant
  of the ChatGPT, Gemini or generic DOM adapters.
- Begin only with a separately opened read-only evidence pass on one explicitly
  selected account/workspace and item. Establish stable provider identity,
  list/detail boundaries, pagination or change markers, media/caption/transcript
  and attachment families, official/source export options and observed rate
  behavior before designing an adapter.
- Preserve the strongest available raw/source representation first. Only then
  map proved fields into `liska-thread/1` and reuse existing media, Markdown,
  Downloads or Obsidian layers where their contracts genuinely fit.
- Do not add permissions, background polling, account enumeration, runtime code
  or scheduler authority merely because this TODO exists.

## Deliberate non-goals without new evidence

- No broad cookie, storage, bearer, or device-header extraction.
- No automatic endpoint fallback, retry fan-out, or parallel active resolver
  workers.
- No hidden reusable authenticated browser daemon.
- No inferred branch, provider ID, Library relationship, or source-document link.

## ChatGPT phase exit criteria

The ChatGPT block is ready to call broadly complete when:

1. current, selected, and all-branch modes pass representative live graphs;
2. ordinary images, interpreter documents, Library/custom-GPT assets, and Deep
   Research files have explicit supported or unsupported contracts;
3. real staged capture above 16 MiB passes both durable destinations;
4. every omission is recoverable from raw/canonical evidence or carries an
   honest terminal reason;
5. full tests, coverage, build, lint, independent review, and compact live
   receipts are green.

## Exact next step

The ChatGPT runtime-drift repair, verified installer, one Library CSV and the
installed snapshot-analysis page are merged or live-verified. The analysis
report remains preserve-only: it exposes no path and grants no mutation.

The bounded Library text/plain implementation is installed and live-verified
for one exact item, with the second eligible asset still `not-attempted`; no
general Library text capability is claimed. The first native attempt had missed
the compact launcher, so its hidden action coordinates are not evidence of a
layout defect. PR 63 records that corrected interpretation; it did not add a
geometry fix or a new live smoke.

The official-reconciliation native negative-input slice is complete. One
invalid extra filename failed closed with zero output, and one clean trusted
native Cancel ended at a transiently instrumented pending-read boundary with
zero output. The earlier uninstrumented timing race is retained as non-evidence,
not silently promoted into a pass. Page-unload survival, export-ZIP discovery
and background architecture remain separate.

The preserve-only snapshot-analysis near-limit read/copy/hash gate is complete:
sixteen synthetic folders totaling exactly 255 MiB completed one Analyze and
one native Cancel without source mutation, late report or output. This does not
claim a parser-heavy near-limit replay or a peak-memory bound, and it does not
raise the existing 16-snapshot / 64-MiB-file / 256-MiB-total ceilings.

The private snapshot-analysis page now also passes a small synthetic pair in
ordinary Google Chrome with the local-only CSP, preserve-only report and zero
mutation authority unchanged. Parser-heavy near-limit replay must not be
inferred from the raw-only 255 MiB workload. The production-core parser-heavy
acceptance is separately complete in Node, and the same accepted pair now also
passes one installed Comet Analyze with unchanged sources and no saved report.
Peak memory and immediate synchronous-parser cancellation remain unproven.

The bounded manifest-guided official-export admission candidate is implemented
without changing importer or output schemas. Four measured provider manifests
fit the fixed v1 contract and remain far below its explicit byte/depth/value
limits. Installed positive preparation, missing-shard refusal and Clear manifest
are closed without persisting the provider manifest or any destination output.
Do not broaden this into directory/ZIP discovery or external binary association.

Trusted-tail image-aware Obsidian append is implemented and installed-live-
verified. Only active
standalone placeholders in the newly verified message tail can authorize full-
SHA content-addressed assets; historical images are never backfilled.
Diagnostics/no-op/image-free paths perform zero binary writes. Image-bearing
append requires Local REST API 5.5+, create-only asset writes, exact readback,
base-note reread and final note readback. Missing, ambiguous, colliding or
unknown assets block the note. Verified assets may remain reusable and are never
auto-deleted: before note PUT they are unreferenced, while an uncertain PUT can
leave them already referenced with the note outcome unknown. The existing note
GET-to-PUT race is not external CAS. Installed acceptance now closes the prior
rollout gate: one new image tail created a full-SHA asset; a later different ID
with identical bytes reused it without changing asset mtime; exact replay added
zero messages; note markers, tokens, embeds, hashes and physical bytes matched.
A separately hashed image then reached the post-persistence gate before an
external synthetic-note mutation; the unchanged production reread returned
`append-note-changed-before-write`, preserved the external note bytes and left
the verified asset unreferenced. The scheduling gate was temporary and removed;
the exact clean production package was rebuilt, reinstalled and restarted.

The next ChatGPT phase-exit gate is now a real unpadded raw response above 16 MiB
through the activated replay path and both File and Obsidian, with exact hashes,
UTF-8 chunk facts, terminal cleanup and worker-restart evidence. No retained
local candidate currently crosses that threshold; do not substitute canonical
size or synthetic padding. Keep the 64 MiB raw bound.

Before any deduplicator write path, make three explicit product/privacy
decisions: whether File/Obsidian copies of one capture may ever be candidates;
whether v2 must understand HTML/receipt-bearing snapshots; and whether backlink
coverage may read user-selected Markdown outside capture directories. Any later
adapter must reanalyse stable handles, show exact paths and recovered space,
revalidate a hash-bound plan, quarantine on the same volume with a journal and
undo, and require a separate cleanup confirmation. Saved reports never become
write authority.

Keep other browser-family snapshot portability, page unload, export-ZIP
discovery, the 1 GiB source-work refusal, real staged `>16 MiB` capture, fetched
same-title destination naming, custom-GPT/project binaries, Dots, and the
archived Library WebP as separate evidence-gated work.

After the Claude changes, the next cross-provider gate is fresh installed
ChatGPT scope evidence and regression. Only then should future owner-bound
resumable account work proceed. One exact top-level Claude ordinary-image path
now has installed File/Obsidian proof; fresh non-image files, generated Artifact
downloads and isolated Artifact-frame capture remain distinct evidence-gated
work. The manual baseline does not enable a scheduler or establish provider
completeness.

## 2026-12-01 fresh installed regression checkpoint

The ordinary, long, selected, all-branches, selected-preview, Stop/reopen and
unchanged-append paths now have fresh installed evidence on current main.
File/Obsidian common archives and terminal Text/Markdown/HTML/DOCX/PDF outputs
were reconciled to physical bytes. The natural raw response above 16 MiB and
authenticated account scope remain open and must not be inferred from this
matrix.

The image canary exposed one product-contract defect: image export was enabled,
but ordinary/Library resolver wiring still depended on experimental graph
replay. Replay off retained 0/6 assets; a replay-on control fetched four exact
JPEG/PNG assets with destination parity and left two honestly not-attempted.
Draft PR #159 makes the existing bounded resolver set follow the explicit image
setting while preserving all route, owner, budget, attempt and no-retry limits.

The exact installed-path replay-off canary now fetches the same two JPEG and two
PNG assets as the replay-on control. Four physical binaries match lengths,
signatures and SHA-256 in File and Obsidian; 7/7 common files match, resolver
evidence is 4/4 with no reported failure, and two records remain honestly
not-attempted. This closes the tested hidden-coupling defect without widening
families or limits.

PR #159's exact reviewed head `65414c6` passed CI, Code Review and Security
Review without findings and merged as `fb60d33`; reviewed-head ancestry was
verified. Return now to authenticated ChatGPT scope evidence. Account-wide
baseline execution, update discovery and the scheduler remain separate later
gates.

## 2026-12-02 ChatGPT scope-schema checkpoint

The installed ADR-089 candidate adds one explicit, trusted-click-only header-name
observation. A synchronous top-frame isolated witness authenticates the
marker-born document before every MAIN read is pinned to Chrome's document ID.
It reads no request-header values, no response value except bounded
`content-type` → JSON classification, and no body; it persists nothing,
synthesizes no list request and cannot admit account scope.

The exact installed 67-file build matched source aggregate SHA-256
`7204ec707e6f5749650eb1a635a2c5a110aa77a0a1b38c060549372384a50783`.
One authenticated ChatGPT-root run opened one inactive disposable tab and ended
`timed-out`; the popup recorded no candidate schema, admitted no scope and the
tab closed. Do not reinterpret this as evidence that lists or candidate headers
are absent, and do not retry or broaden the same run.

Next: in a separately reviewed evidence slice, identify the current page-owned
list request path and bounded query-name/value-class grammar without reading
content or secret values and without sending a provider request. Only observed
current grammar may revise the exact names-only probe. Account-wide baseline,
update discovery and the scheduler remain gated.

PR #160's exact reviewed head `100fe3d` passed CI, Code Review and Security
Review without findings and merged as `6b1dcf5`; reviewed-head ancestry was
verified. Preserve the timeout as non-evidence. Continue only with the separate
current list-grammar observation gate.

## 2026-12-02 fetch-only request-shape checkpoint

ADR-090 implements a separate explicit observer for one page-owned fetch whose
last raw path segment is literal `conversations`. It retains only a fixed route
class, method enum, allowlisted query-name occurrence/value classes and masked
unknown/ambiguity Booleans. It reads no response, request header, body, cookie,
storage or DOM; sends no provider request; and creates no scope, catalog,
traversal, persistence or retry authority.

The exact installed 67-file source/target pair matched 6,269,045 bytes and
aggregate SHA-256
`748b0f06e5fd89342b038c4c2fd20afa5cb0f39e1b540ef07676250bd26100be`.
One authenticated ChatGPT-root run reached the isolated birth witness, pinned
MAIN reader and armed observer, then ended `page-timeout`; cleanup closed the
single temporary tab. No qualifying fetch was seen and no grammar or scope was
admitted.

Do not reinterpret this as “ChatGPT no longer has a list endpoint” and do not
add XHR/DOM/all-network capture by reflex. The next separately reviewed evidence
must distinguish another page transport/path from worker/server-rendered or
hydrated data. Only that evidence may justify a new narrow observer. Account
baseline, update discovery and scheduling remain gated.

PR #161's exact reviewed head `8c88b38` passed CI, Code Review and Security
Review without findings and merged as `ba1e69e`; reviewed-head ancestry was
verified. Retain the no-candidate fetch window as transport-specific negative
evidence. Next perform a source-backed transport/path audit; do not add generic
XHR or network capture.

## 2026-12-02 source-backed list transport checkpoint

[ADR-091](adr/091-chatgpt-public-list-transport-source-audit.md) closes the
transport hypothesis without changing runtime code. Exact installed AI Exporter
4.6.3 has no ChatGPT account-history enumerator; its current-chat export and
credential/header `/backend-api/` fetch hook do not explain list creation.

The current unauthenticated public ChatGPT list helper uses
`Request.safeGet("/conversations")`. Its exact traced request stack passes the
GET URL/init to the bare global `fetch`; it does not choose XHR, beacon, worker
messaging or a native bridge. The one ADR-090 root window therefore remains an
honest no-invocation-at-this-wrapper result, not evidence of a missing endpoint.

Do not add a generic observer or retry the passive root wait. Next map one
bounded real page-owned pagination/archive/filter transition to this helper,
arm before that action and retain only the existing first-candidate grammar
projection. No direct provider dispatch, rendered-history scrape, body read,
scope admission, catalog, baseline, update discovery or scheduler work follows
from source alone.

PR #162's exact reviewed head `b46a89e` passed CI, Code Review and Security
Review without findings and merged as `5904396`; reviewed-head ancestry was
verified. Preserve ADR-091 as the accepted transport boundary.

## 2026-12-02 interactive page-owned list trigger

[ADR-092](adr/092-interactive-chatgpt-list-trigger-session-receipt.md) traces
ordinary history pagination from the visible `Show more` data transition to
`Request.safeGet("/conversations")`. Offset-zero loader data explains why a
fresh root can make no client list call. A click may reveal cached rows first;
when a backend page is required, the audited page-owned code may fetch multiple
pages while looking for enough new rows. Do not describe one gesture as a
single-request cap.

The existing passive observer cannot host that manual action: selecting its
temporary tab both closes the popup-only result channel and violates the
passive inactive-tab invariant. One installed attempt cleaned the tab but
retained no candidate receipt, so it was not repeated.

Implement a separate trusted interactive action with a strict
`chrome.storage.session` run record. Reserve before tab creation; prove birth,
pinning and readiness before activating only the owned tab; invite one manual
`Show more`; retain at most the existing first-candidate projection; clean the
owned tab; and expose final evidence only after confirmed cleanup. Reopening the
popup reads without starting or retrying. Liska must not scroll, click the page,
inspect rendered history or synthesize the list request. Keep passive behavior,
scope admission, catalog, baseline, update discovery and scheduling unchanged.

Implemented: separate strict session/cleanup/orchestration/route/UI modules,
activation only after pinned readiness, session-only popup-reopen evidence and
shared live single flight. Definitive create throws/rejections finalize
not-created instead of blocking the session; never-settled or unusable creation
still remains honestly uncertain. The final pinned-document read now immediately
precedes activation.

Focused checks pass 348/348 across 16 files with production build, TypeScript, lint/platform,
Prettier and diff gates. The full local run passed 398 files / 13,246 tests and
exposed one exact source pin for the intentionally extended type-only messaging
map; the corrected pin then passed its isolated browser harness 18/18. Keep
exact-head CI as the clean full-suite gate. A synthetic stored-phase restart is
not a physically terminated worker, and cross-worker pending-write ordering is
not yet reproduced. Do not run the authenticated canary before review/merge and
an installed exact build.

PR #163's first CI run completed the tests but stopped at global statements
`94.95%` below the existing `95%` threshold. Keep production and the threshold
unchanged. Direct public-contract, session-record, promise-route and
deadline/recovery tests now cover the prior indirect branches; the five new
interactive modules reach 282/287 targeted statements (98.25%). Require a fresh
exact-head CI/review cycle.

The replacement exact head `0c3fb4f` passed CI, Code Review and Security Review
without findings and merged as `373210b`; reviewed-head ancestry and zero review
threads were verified. The exact installed 67-file build from that merge matched
6,288,193 bytes and aggregate SHA-256
`5d5fcfb1c8d1ae5e31f7d9c963cba88725af60cf9798008f72cd237cf7e3f5a9`.

One trusted interactive run reached marker birth, pinned MAIN, observer ready
and confirmed cleanup, then retained one `fetch · ordinary-candidate · GET`.
Known names were limited to `exclude_conversation_origin`, `expand`,
`hide_snorlax`, `is_archived`, `is_starred`, `limit`, `offset` and `order`;
their retained data was only occurrence and coarse value class. Unknown-name,
duplicate-known-name and ambiguous-encoding flags were false. The candidate
arrived before a manual `Show more` click, so do not claim click causality or
current-account completeness.

The separate names-only response-header action still ended `timed-out` with no
candidate schema and no scope admitted; its tab closed and the run was not
retried. Preserve that as a distinct negative result. Next, adapt the accepted
interactive lifecycle to observe header **names** for one current grammar
candidate without values or content. Only a later separately reviewed local
fingerprint may bind an account slot. Catalog admission, baseline execution,
update discovery and the scheduler remain gated until owner scope is proven.

## 2026-12-02 session-owned response-header names implementation

[ADR-093](adr/093-session-owned-chatgpt-list-response-header-names.md) now
implements that next evidence slice as a separate action. It accepts only the
current eight-name coarse GET grammar, attaches to the original fetch promise,
requires exact response URL / nonredirect / HTTP 200 / bounded JSON
classification, and retains only sorted bounded native header names. Raw
request/response values, body, clone, account identity and provider content stay
outside the receipt; scope remains unresolved and Liska dispatches zero provider
requests.

Keep ADR-089/090/092 semantics and storage identities unchanged. The new action
has separate marker/session/cleanup authority; related grammar actions share one
live flight and read-only foreign-lease admission, while each action reconciles
only its own tab. A startup candidate suppresses unnecessary activation but
cannot publish before terminal response evidence and confirmed cleanup.

Post-review validation passes 31 related files / 745 tests; new-only coverage is
95.04% statements and 91.19% branches. Build, TypeScript, service-worker runtime,
platform lint, formatting and diff checks pass; independent review is clean.
The exact popup integration suite passes 89/89 after adding its missing fixture
controls/module mock, and the unchanged provider-owner lifecycle harness passes
65/65 in isolation. The second full local coverage body had 13,446 passing tests
and one known five-second harness timing failure, so exact-head CI remains the
decisive global-coverage gate. A pre-final-correction full non-coverage run
passed 408 files / 13,447 tests with only the expected skips; the
post-correction related matrix is green.

Do not install or run the action before clean current-head review and merge.
After that, permit at most one installed names-only observation. Header names do
not bind an owner. If no stable scope-name candidate appears, switch to a public
source-provenance audit rather than retrying or reading values/body. Catalog,
baseline, update discovery and scheduling remain later gates. Preserve two
explicit residuals: an unbound `creating` lease has no safe manual tab-cleanup
target and clears only with the extension session; attaching the response
handler can alter `unhandledrejection` reporting even though callers receive the
same promise and result/reason.

## 2026-12-02 installed response-header names outcome

PR #165's exact reviewed head `a3b0e49` passed current-head CI, Code Review and
Security Review without findings and merged as `ce6e241`; reviewed-head ancestry
and zero review threads were verified. The exact installed build matched 67
files / 6,324,086 bytes and aggregate SHA-256
`2ead7ee83912ff3eaf24cccf224c00be0ae28555d3be8d9f5fcd30092f639cf9`,
with the prior aggregate retained in a verified rollback.

The single permitted trusted run stopped `hook-unavailable` with
`cleanup=closed`; popup reopen preserved the terminal receipt, no header names
were retained, scope remained unresolved and the marker tab was absent. Do not
retry this action or reinterpret it as header absence.

Next perform a repository-safe public-source provenance audit. Trace both the
selected account/workspace inputs that constrain the current list helper and the
ownership/capture timing of global `fetch`; determine whether a page replaces
the document-start hook or the list stack captures an earlier reference. The
audit grants no live retry, direct provider request, values/body access, scope
binding, catalog, baseline, update-discovery or scheduler authority.

## 2026-12-02 public fetch/scope provenance checkpoint

[ADR-094](adr/094-chatgpt-fetch-wrapper-and-scope-provenance.md) explains the
installed `hook-unavailable` without another live run. Current public source has
two ordinary outer-wrapper paths: product analytics captures current
`window.fetch`, installs its own function and forwards through the capture;
Datadog resource instrumentation does the same to `globalThis.fetch` and enables
resource tracking. A different top-level function therefore does not establish
that Liska became unreachable.

Next implement only a new-version liveness rule: validate/install Liska exactly
at document start, then treat invocation of its captured wrapper as reachability.
Do not stop merely because a page-owned outer wrapper is now top-level. If no
invocation arrives, keep the existing timeout. Cleanup restores only when Liska
is still top-level and never unwraps or mutates outer wrappers. Require a new
wire/marker/session version and separate review/install receipt.

Do not combine that fix with owner binding. The list caller snapshots nullable
`authenticatedAccountId` but does not pass it as expected identity; post-response
equality gates only local `listed` bookkeeping. Transport auth is resolved per
attempt, missing required auth stops before dispatch, and retry may reacquire a
different context. The separate native session-current check and
hydration/session-switch guards are client coherence, not response-owner proof.
Keep scope unresolved and limit any account work to an offline synthetic
distinction between client-context agreement and provider-certified ownership.

## 2026-12-02 wrapper-tolerant header-names v2 implementation

PR #167 accepted ADR-094's public source boundary as merged `main` `fbaef66`.
[ADR-095](adr/095-wrapper-tolerant-chatgpt-header-names-v2.md) now implements the
separately versioned liveness correction: exact installation stays strict;
later top-level replacement is not itself failure; a forwarded invocation proves
reachability; no invocation times out; outer wrappers are never inspected or
mutated.

V2 pins schema/wire/marker/birth/session identities while preserving the action
name, UI, kind, outcome shape, slots, permissions and manifest. Legacy V1 is
admission-only: absent/strict-final permits, active/malformed blocks all related
starts, and no V1 data is migrated, deleted, reconciled or displayed.

Related checks pass 28 files / 778 tests. Six v2 suites pass 185/185 with
95.36% statements / 91.52% branches / 99.27% functions / 98.09% lines.
Build/TypeScript/service-worker runtime, full lint, formatting and diff checks
pass; independent review is clean. The optional full local coverage run had no
final V8 merge result, so exact-head CI remains required before installation.

Do not install or run v2 before clean current-head CI, Code Review and Security
Review. After merge, permit one separately recorded v2 receipt only. Keep scope,
owner fingerprint, catalog, baseline, update discovery and scheduling gated.

## 2026-12-02 installed wrapper-tolerant v2 acceptance

PR #168's exact reviewed head `717bfd6` passed CI, Code Review and Security
Review without findings and merged as `7ee932d`; reviewed-head ancestry and zero
review threads were verified. The exact installed 67-file build matched
6,324,526 bytes and aggregate SHA-256
`aa3cada599f6e8645d593eaa859434d1a4a18636f8a2aa91466fbe5a1c387ff3`,
with the prior aggregate retained as rollback.

The one permitted v2 run succeeded before any manual `Show more` click. Popup
reopen preserved one sorted names-only receipt; cleanup closed the marker tab.
Observed response names were `cf-cache-status`, `cf-ray`, `content-encoding`,
`content-type`, `cross-origin-opener-policy`, `date`, `nel`, `referrer-policy`,
`report-to`, `server`, `strict-transport-security`, `x-build`,
`x-content-type-options` and `x-oai-request-id`. None is accepted as account
scope. No value or content was retained and the run was not repeated.

Do not inspect response values or run v2 again. Before any new code, decide
whether a request-side, deliberately linkable pseudonym of the exact
per-attempt `ChatGPT-Account-ID` can serve as a local archive partition while
remaining explicitly weaker than provider-certified response ownership. Keep
catalog, baseline, update discovery and scheduling gated until that contract is
reviewed and evidenced.

## 2026-12-02 offline request-scope pseudonym contract

PR #169 accepted the installed v2 receipt as merged `main` `f53c6f6`.
[ADR-096](adr/096-chatgpt-request-scope-pseudonym-contract.md) now defines the
unwired `liska-chatgpt-request-scope/1` partition contract. It models effective
Fetch replacement over only raw plain records/dense tuples, rejects normalized
`Headers`/`Request.headers`, and reads only the one matching
`ChatGPT-Account-ID` value.

The exact admitted value is hashed through a canonical domain-separated JSON
array into a full, versioned SHA-256 pseudonym. Raw values are not emitted or
retained. The key is deliberately stable and linkable across runs/installations;
it is not anonymization, account identity, principal proof, response ownership,
wire proof or completeness.

The pure module tests pass 55/55; together with hardened shared SHA validation,
61/61 pass at 100% coverage. The shared helper now rejects malformed/non-32-byte
digest results before conversion while preserving valid Web Crypto behavior.
There is still no observer or production wiring for the new contract.

Next: separately review one evidence-only same-invocation observer. It must stop
on the first candidate, enforce carrier/value provenance with captured
intrinsics or stop, bind the pseudonym to that original promise/response gates,
expose no digest in UI/logs, and run at most once after review.
Catalog/body/storage/baseline/update/scheduler authority remain later gates.
