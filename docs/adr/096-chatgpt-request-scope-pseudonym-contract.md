# ADR-096: Define an offline ChatGPT request-scope pseudonym contract

- Status: Implemented; offline only
- Date: 2026-12-02
- Base main: `f53c6f660eb48690aa86f25e794a4f3838736bc6`
- Scope: one offline structural contract for deriving a deliberately linkable
  pseudonym from the effective `ChatGPT-Account-ID` request header; no request,
  response, catalog, storage, or live observation is authorized here

## Context

[ADR-095](095-wrapper-tolerant-chatgpt-header-names-v2.md) closes response-name
observation at the one accepted wrapper-tolerant run. Its 14 names establish no
account or workspace scope. In line with [ITH-007 E89, D51 and T45](../idea-threads/ITH-007-update-driven-backup-and-memory.md#e89--installed-v2-observes-names-through-the-outer-wrapper-chain),
the next bounded question is whether a per-attempt request header can provide a
stable local archive partition without being mislabeled as response ownership.

This decision is deliberately limited to an offline projection and its
derivation. It does not inspect another response header name or value. The
header is called a _project admission envelope_ below: its grammar is a local
fail-closed boundary, not a ChatGPT/provider specification.

## Decision

### Input and effective Fetch semantics

The `/1` contract accepts one caller-projected request-header view intended to
represent a Fetch invocation and derives a key only from exactly one effective
`ChatGPT-Account-ID` field occurrence. The field name is matched
case-insensitively, as required by HTTP field-name semantics; its value is not
case-folded.

Only these raw header carriers are supported:

- a plain record whose prototype is `Object.prototype` or `null`, with own data
  properties only; or
- an exact dense array of two-element `[name, value]` tuples, where both tuple
  members are own data properties.

The project safety limits are at most 32 header pairs (or own record keys) and
at most 128 UTF-16 code units per header name. Names must be bounded ASCII
header-name tokens; the target field's selected value must already be a string.
For ordinary non-Proxy data in a trusted realm, the projection uses own
descriptors and does not call accessors, inherited properties, iterators or
string coercion to obtain names or the selected value. Sparse arrays, malformed
tuples, symbol or accessor properties, exotic prototypes and other carrier
shapes are unsupported and fail closed. Reflection can still execute Proxy
traps, and exact `Array.prototype` identity does not attest that every realm
intrinsic is unmodified. The offline module catches reflection failures but does
not provide safe introspection of arbitrary page-controlled objects. Native
`Headers`, `Request.headers`, and arbitrary iterables are not supported: their
normalized view cannot prove the original occurrence count of the target field.
Values of unrelated headers are not interpreted or copied to output.

The offline function accepts only `init` and an optional caller-supplied raw
`requestHeaders` carrier; it does not inspect or authenticate the Fetch input.
The caller may supply `requestHeaders` only as the explicit fallback for a
`Request` input when `init.headers` is omitted or `undefined`. A URL/string
input has no inherited headers and must not be given that fallback. The
function cannot verify that this caller assertion is true. It reads only the
own `headers` data property from a plain `init` record; it does not project
other `RequestInit` members.

The projection follows Fetch replacement semantics without constructing or
dispatching a request:

1. If `init.headers` is supplied with a defined value, its supported raw
   carrier is the complete effective header list. It replaces the headers on a
   `Request` input; it is not merged with them. A supplied `null`, malformed,
   or unsupported carrier does not fall back to the `Request` input.
2. If `init.headers` is omitted or `undefined`, a URL/string input has no
   inherited headers. For a `Request` input, the caller may supply only an
   explicitly supplied supported raw record/tuple associated with that request
   path. The projection must not read `Request.headers` as a substitute.
3. Count target-name occurrences case-insensitively before any duplicate
   combination or normalization. Zero occurrences, multiple occurrences, or
   a value that cannot be represented by the supported projection produces no
   key. Never choose the first duplicate, comma-join duplicates, or borrow a
   value from another request or retry.

The pure contract can validate only the supplied projection. It cannot prove
that a live observer captured the browser's native effective request, that a
Fetch call was actually dispatched, or that a projected object came from a
particular page invocation. A future live adapter must separately establish a
trusted carrier/provenance boundary with captured intrinsics or stop; passing an
object that merely satisfies this offline shape is not sufficient.

### Value envelope and pseudonym

The selected value is accepted only when it is an exact string of 1 through
256 UTF-16 code units and every code unit is visible ASCII `0x21..0x7e`, except
comma (`0x2c`). Reject comma, controls, every space, non-ASCII characters,
empty strings, and longer strings. Do not trim, normalize, lowercase, parse as
a UUID, apply provider-specific grammar, or invent a default. This strict value
envelope is project policy only; it makes no claim about the provider's valid
identifiers.

Hash the UTF-8 bytes of the exact `JSON.stringify` serialization of this
four-element array, preserving its order and exact value:

```json
["liska-chatgpt-request-scope/1","https://chatgpt.com","chatgpt-account-id","<exact value>"]
```

The digest is the full 32-byte SHA-256 result, encoded as 64 lowercase
hexadecimal characters. The scope key is exactly
`liska-chatgpt-request-scope/1:sha256:<64 lowercase hex>`.
The digest input includes no run nonce, extension-install identity, account
slot, response data, or other page field. Equal accepted values therefore
produce the same key across runs and installations; a changed accepted value
or contract domain produces a different partition, except for a cryptographic
collision.

Use unkeyed SHA-256 to preserve deterministic cross-run continuity and align
with the accepted Claude catalog-scope precedent in
[ADR-081](081-claude-account-catalog-admission.md). This is an intentional,
cross-run/cross-install _linkable pseudonym_, not anonymization. The input
envelope is broad enough that offline guessing may be possible; do not expose
the key as a public identifier. Do not silently substitute HMAC: keyed
derivation would require an explicit key-generation, storage, backup,
rotation, recovery, and cross-install continuity policy, and would be a
separately versioned decision.

### Evidence claims and invocation boundaries

An admitted offline result has exactly these fixed evidence fields and
values, plus `status: "observed"`, the selected `carrier`, and the derived
`scopeKey`:

```json
{
  "schema": "liska-chatgpt-request-scope/1",
  "headerName": "chatgpt-account-id",
  "relation": "effective-request-header",
  "responseOwner": "unresolved",
  "principal": "unresolved",
  "crossRunLinkable": true
}
```

The `carrier` is exactly one of `init-record`, `init-tuples`, `request-record`,
or `request-tuples`. A stopped result has the same fixed evidence fields plus
`status: "stopped"` and a fixed `code`; it has no `scopeKey`. The code is one
of `invalid-init`, `carrier-unavailable`, `unsupported-carrier`,
`invalid-carrier`, `header-absent`, `duplicate-header`,
`invalid-header-value`, or `hash-unavailable`. Only the latter five codes carry
the selected `carrier`. No result carries the raw header value, a run identity,
an account slot, or additional evidence. Neither `accountComplete` nor
`executionAuthorized` is asserted by this contract; it grants neither
completeness nor execution authority.

These claims describe structural admission and derivation only. They do not
establish that an actual fetch happened, bind a response to the request or
header, establish that the header denotes a personal account, or establish
that any account/list is complete. This module makes no same-invocation claim:
it receives no Fetch input, promise, or response and cannot prove a live
observer's source. A future observer must establish any same-invocation
request/response relation independently; even that would not prove
provider-certified response ownership.

For any future live observer, select only the first eligible list-request
candidate. If its target field is absent, duplicated, unsupported, or outside
the envelope, stop that observation without skipping to a later candidate or
retry. Each physical Fetch retry is a new invocation and must be observed and
validated independently; it may not inherit, reuse, or rebind the prior
attempt's value or key. A retry can remain in one future operation only when
its exact raw value and independently derived key both match the operation's
first admitted value/key pair. Keep that raw value only transiently within the
operation; a digest match alone is insufficient. Otherwise stop without merging
the attempts. This equality is client request-context consistency only, not
response ownership.

Each multipage HTTP request is likewise independent and must carry its own
supported effective value and derived key. Every accepted page in one future
operation must match both the first page's transient exact raw value and its
derived key. Missing, invalid, or changed scope on any page stops the operation;
do not borrow the first page's value, silently switch partitions, or merge
results. Dispose of raw references after the operation without promising
physical erasure. Equal values and keys across pages prove only same-valued
client request scope at those invocations, not pagination completeness or
response-owner identity.

Keep account slot separate from the digest and partition metadata. Do not
automatically merge, migrate, alias, or rebind partitions when values or
contract versions change. A future `/2` is a new domain and partition; any
cross-version reconciliation requires a separate reviewed decision.

The raw value is transient input to derivation and must not be logged, placed
in a receipt, or persisted. JavaScript cannot promise physical erasure from
memory: garbage collection, copies in the caller/browser, and runtime internals
are outside this contract. The pseudonym itself remains linkable if retained.
Provider value reuse can conflate distinct real-world accounts, and a
cryptographic collision can map distinct values to one key; the contract
cannot detect or repair either. No automatic merge or reassignment is allowed
to hide these limits.

## Stage plan and non-goals

This decision separates three gates:

1. Implement and test only the offline pure module for the closed input,
   Fetch replacement projection, value envelope, canonical digest, output
   claims, and rejection cases.
2. After review of that implementation, separately authorize at most one
   evidence-only live run. That run must be request-side, transient, and
   reviewed on its own; it is not a response-value probe or catalog action.
3. Consider same-invocation catalog admission and a paused owner only as a
   separate later stage with its own contract and review. The present decision
   grants neither catalog admission nor owner/storage authority.

Non-goals for this ADR and its offline implementation slice:

- no request dispatch, response observation, response-name/value probing,
  body/content access, cookie/storage read, or raw-value persistence;
- no production observer, live canary, catalog, baseline, paused owner,
  database, UI, scheduler, update discovery, or execution authority;
- no account-slot derivation, personal-account assertion, provider identity
  interpretation, response ownership, completeness, or archive merge; and
- no silent fallback from unsupported carriers or invalid values to another
  header, request, retry, account, or scope source.

## Acceptance

Offline tests must prove the exact ordered JSON preimage, UTF-8 encoding,
domain-separated full SHA-256 output and stable pseudonym format; exact-value
sensitivity and cross-run determinism; and rejection of absent/multiple target
fields, every envelope boundary, unsupported carriers, malformed records or
tuples, getters/coercion paths, malformed digest results, and hash failures.
Tests must show `init.headers` replacement versus omitted/undefined fallback
without reading a `Request.headers` object, and must show that no raw value or
stronger owner/principal/completeness/execution claim escapes. Tests must also
enforce the 32-pair/record-key and 128-code-unit name limits as project safety
limits, not provider rules. Any future observer tests
must independently cover first-candidate stop, retries as separate
invocations, and equal/mismatched per-page keys before the separately reviewed
live gate.

This ADR implementation slice is accepted only as an offline contract and
pure module/tests. It must not include a live run or alter response observation,
catalog, storage, or production behavior. Changed-document Prettier and
`git diff --check` are required for this decision record.

## Residual limits

The pseudonym deliberately enables correlation of equal accepted values across
runs and installations. Unkeyed SHA-256 does not hide low-entropy inputs from
guessing, and neither the digest nor the header authenticates an account or
response. The accepted ASCII envelope is project policy rather than a provider
schema. A future same-invocation receipt can establish request/response
co-occurrence only; independent provider evidence would be needed for response
ownership. No completeness claim follows from equal request keys or terminal
responses.

## Implementation evidence

The implementation adds one pure unwired contract module and its exact test
suite. It uses the existing SHA-256 helper but hardens that shared helper to
require an actual 32-byte ArrayBuffer before conversion. Valid Web Crypto output
is encoded exactly as before; numeric, array-like, short, long and
SharedArrayBuffer results fail closed.

The contract suite passes 55/55. Together with the shared SHA helper suite,
61/61 tests pass with 100% statements, branches, functions and lines. TypeScript,
full lint with zero errors / 54 unrelated warnings, production build, Prettier,
Idea-Threads validation, documentation-link/public-parity tests and diff checks
pass.

Independent review closed two material boundary issues before commit: malformed
crypto output can no longer become an all-zero pseudonym, and the ADR no longer
claims safe reflection over arbitrary page-controlled objects. The offline
module remains unwired and proves no invocation or response relation. No browser,
provider, catalog, storage or live action followed implementation.
