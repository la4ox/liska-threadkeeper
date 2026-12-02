# ADR-094: Treat outer fetch wrappers as reachability, not owner proof

- Status: Accepted public-source checkpoint; documentation only
- Date: 2026-12-02
- Base main: `9c2eb535b02e522456ce516cd0e7bcf4e76519e3`
- Scope: unauthenticated public ChatGPT startup source after one installed ADR-093 `hook-unavailable`; no private page, request, response, cookie, header value, storage, live retry, scope admission, catalog, baseline or scheduler

## Context

[ADR-093](093-session-owned-chatgpt-list-response-header-names.md) accepted one
installed names-only response observation. Its exact terminal receipt was
`hook-unavailable` with confirmed cleanup, no retained names and unresolved
scope. The run was not repeated.

That stop had two distinct unknowns:

1. whether Liska's marker-born wrapper had actually become unreachable; and
2. whether the public list stack exposes any static relation between the active
   account/workspace and the returned network page.

This audit fetched only the public unauthenticated root and root-declared
startup assets. No authenticated browser/profile state, user content, list
request, cookies, storage or network-header values were read. Response bodies
were retained only in a local temporary audit directory, not in the repository.

## Public source provenance

One independent bounded pass used seven successful GETs: one root plus six
startup assets, 8,070,342 decoded bytes total, with no retry. The root declared
30 startup JavaScript assets. Its HTML is dynamic across public reads, while the
six exact assets below matched the hashes already used by ADR-091/092 where
applicable.

Asset URL prefix:
`https://chatgpt.com/cdn/assets/startup-v2/optimized/assets/`

| Artifact                  |     Bytes | SHA-256                                                            |
| ------------------------- | --------: | ------------------------------------------------------------------ |
| unauthenticated root HTML |   780,934 | `2bbf107d1f0fc68db13e5a00b381b41d0016e42425c7f5815ebca736628e3f26` |
| `337882.38be049a4e.js`    | 1,775,992 | `66a8aff870bf4425773f70bd4c727a4e948de7eeaf380fb14989ffc38a8fbb33` |
| `878089.58adc18e67.js`    | 1,730,545 | `4fcc603cc32e775fec6a8c3330cbe3c1cb33e3b1aae9faf6faac8e413d973145` |
| `955979.b828781341.js`    |   744,471 | `7af1e84e9af9ca95ece51a68bcbf78c8b7bffb3b8430b508ee31d79991d5aef0` |
| `155568.084306ebdb.js`    | 2,017,841 | `a0153a5b84080d5f7264899f5cee3f2ddbebaafd4e7732d6856f502096c4556c` |
| `226913.8e49b4b914.js`    |   353,317 | `3c6af65c615a80115a5e938a80b702a4c2bd06c59f222ebfedd75add1c470c4e` |
| `200429.cb9069794a.js`    |   667,242 | `9e7b3cd755d4e74fa36da3d7a1542b5bf951da747dfc4905ab094dcff0003ec7` |

The six JavaScript files contain no literal `//# sourceMappingURL` directive.
No source maps were requested. Module names and zero-based UTF-8 offsets below
are therefore minified-bundle anchors, not original source locations.

## Why top-level fetch identity is not reachability

The installed ADR-093 observer treated any later
`window.fetch !== liskaWrapper` as `hook-unavailable`. Current public code shows
two ordinary outer-wrapper paths that invalidate this inference while retaining
Liska in the forwarding chain.

### Product analytics wrapper

In `878089`, module `gbNV`, function `c` (around byte `126114`) does the
following:

1. captures the current `window.fetch` in local `c`;
2. assigns a new function `f` to `window.fetch`;
3. forwards every call with `c.call(window, input, init)`; and
4. restores the captured function only if the global property still equals
   `f`.

In `155568`, module `jjgh.bB` installs this wrapper from a layout effect (call
around byte `49251`) when analytics are allowed and Statsig gate `2882226626`
passes (gate around byte `47924`). This is a feature-gated path, so public source
does not prove that it ran in the installed canary. It does prove that a benign
outer wrapper can replace the global property while still forwarding through
Liska.

### Datadog resource wrapper

In `226913`, module `Z1Z0` (byte `157682`) captures an existing method, assigns
an instrumented method and forwards with the captured function's `apply`; its
stop restores only when the property still equals that instrumented method.
Module `sQhr`, function `b6` (module byte `173876`, function around `201901`),
uses that mechanism on `globalThis.fetch` to observe resource start/resolve.

In `200429`, module `AihG` begins at byte `97141`; its browser Datadog RUM
configuration includes `trackResources: true` around byte `103182`. This is a
second concrete public path by which the exact global function identity may
change without removing the captured inner function.

A separate extension-iframe-only assignment exists in the public corpus, but
its own top-frame guard excludes it from this Liska run. Static source still
cannot prove which outer wrapper produced the installed terminal because the
run retained no function stack or feature-gate state.

## Scope provenance does not bind the network page

The unchanged ordinary list path remains:

`955979/QmkR.a7 → 337882/fHS7.c → Request.safeGet("/conversations") → 878089/urKg.bV`

The public code separates three facts that must not be collapsed.

1. **Caller snapshot.** Immediately before `fHS7.c`, `QmkR.a7` reads
   `SPnB.f → CWeU.a → state.authenticatedAccountId` (caller around byte
   `434468`, snapshot around `434814`). That value starts as nullable and is not
   passed to `fHS7.c` as `expectedIdentity` or as an explicit account header.
2. **Post-response local coherence.** After the page returns, equality between
   the current account and the earlier snapshot protects only mutation of local
   `listed` bookkeeping, and only when the captured local map is nonempty
   (around byte `435150`). It is not a condition for returning the fetched page.
3. **Per-attempt transport auth.** `urKg.bV` (around byte `1265525`) obtains an
   effective browser-auth context through `jny9.getOrLoadBrowserChatGptAuth`
   (around `850755`) for the actual attempt. The context can be absent. An auth
   retry obtains and applies context again. The transport validates an
   option-level `expectedIdentity` only when a caller supplied one; `fHS7.c`
   does not. A separate native-browser session-current check runs before
   dispatch, but it is a client-generation/coherence check, not a provider
   response-owner assertion. When auth is required and missing, transport stops
   before dispatch rather than producing an unauthenticated list response.

`fHS7.c` (byte `1555631` in `337882`) constructs only list filters,
pagination and an abort signal. It has no explicit selected account, workspace,
organization or project argument. The `includeProjectConversations` option
changes an ordinary-history filter; it is not a selector for one project.

The hydration path has a stronger first-page account guard, but it may satisfy
offset zero without this list HTTP request. Its guarantee cannot be transferred
to the network branch.

Workspace-switch lifecycle also does not fill the gap. In `878089`,
`beginBrowserWorkspaceSwitch` is exported around byte `840205`; the pending
counter emits an auth-context-changed event around `847474`. Module `NeIL`
(around `1135589`) suppresses session epoch/account mismatch refresh while a
switch is pending and rechecks when pending becomes false; a mismatch eventually
reloads session state. The six retained audit assets expose the switch function
and lifecycle references but no literal UI callsite. Other startup/lazy assets
and dynamic or indirect callsites remain possible; this negative search is not
an account-selection proof. The retained code is lifecycle coherence, not
independent owner evidence.

Even a future equality between the caller snapshot and per-attempt auth context
would prove only that two client contexts agree. Both may derive from the same
session source. It would not independently authenticate the response owner or
establish list completeness.

## Decision

Treat the installed `hook-unavailable` as an explained false-liveness
hypothesis, not as evidence that Liska was absent from the fetch chain.

The next implementation may replace only the top-level-identity liveness rule:

- installation must still validate and replace the exact safe global fetch
  descriptor at marker-born document start;
- after installation, a different top-level `window.fetch` does not itself stop
  the run;
- an invocation of Liska's captured wrapper is the reachability proof;
- if no invocation arrives, the existing deadline ends honestly as timeout;
- cleanup restores the original function only when the global property still
  equals Liska's wrapper, leaving outer page wrappers untouched; and
- do not unwrap, replace, traverse or instrument arbitrary page wrappers.

Because this changes the meaning of hook liveness, use a new wire/marker/session
version and a separately reviewed installed run. Do not call it an ADR-093
retry.

Keep `scopeBinding: unresolved`. Do not introduce a stable account fingerprint,
read auth/header values or claim a response owner from the public code above.
The narrow account work that is justified now is an offline/synthetic contract
distinguishing “caller and transport client contexts agree” from “provider
response owner is established.” The former must never satisfy the latter.

## Non-goals

- no authenticated source, live list request, second ADR-093 run or provider
  dispatch;
- no header/body/cookie/storage/account value read;
- no generic fetch traversal, descriptor watcher, XHR/service-worker/native
  observer or analytics modification;
- no owner fingerprint, catalog admission, baseline execution, update discovery
  or scheduler authority.

## Validation

This documentation-only checkpoint should pass changed-document Prettier,
documentation-link/public-parity tests, Idea-Threads validation and
`git diff --check`. Any later liveness implementation requires focused
outer-wrapper/pass-through tests, unchanged ADR-089/090/092 regressions, full
CI/Code/Security Review and a separate installed receipt.
