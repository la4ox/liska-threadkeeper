# ADR-103: Certified inert-code batches for ordinary reading notes

Status: accepted for the exact installed ordinary current-branch boundary.

## Context

A long ordinary ChatGPT reading note (5,959 messages, 5,356,849 UTF-16
code units) contained a handful of tagged fences. The 32 MiB output limit
admitted the body but the independent 4 Mi-unit parser limit did not. Two
different layers mattered: the active-resource fallback escaped generated
blockquote prefixes, and the final inert-code check parsed candidate-bearing
bodies in one piece. Raw and canonical files are independent of these views.

## Decision

Only a fresh, inert-enabled ordinary render with append mode off opts in.
This is not a stored template preference. The ordinary composer marks every
eligible note out of band so a later destination expansion cannot cross the
parser threshold without ownership; small bodies still delegate byte-for-byte
to the original whole-body path. The sink independently requires append mode
off. That hint, a count, or comments copied from a provider are **not** seam
authority. Provider copies remain neutralized.

The upstream active-resource policy still uses its original whole-body
parser/budget and conservative fallback. Link definitions and display math
are not generally local to a message. We do not divide that policy or decode
entities. Only the formatter records the original disjoint source spans of
the lines it actually prefixed. Inside an oversized quoted run containing a
physical candidate, the fallback may retain the **first** generated `> `
at original LF line starts within the corresponding composer-declared message.
It checks ordered bounds, marker ownership, and the shape of the quoted
lines. Caller text following that prefix, nested `>`, brackets and angles
are subject to the ordinary escape policy. Candidate-free runs retain the
previous bytes. Authority is consumed on original input; no quote offsets
are carried into image replacement, callout flattening, dispatch or files.

The late finalizer sees the exact destination body. Bounded inputs continue
through the original whole-body check; candidate-free admitted input is
returned byte-for-byte without a parse. Large candidate-bearing input must
start with the exact v1 declaration, a blank line and the first message
marker. All reserved marker occurrences must be exact physical lines, with
the complete expected number of nonempty groups. LF, CRLF and CR are
recognized without splitting a line or a UTF-16 surrogate pair.

Greedily combine complete groups around a 512 Ki-unit target, counting the
real _following_ marker and its terminating blank line in the left unit.
Only an exact, direct root HTML node at that marker's actual offsets closes
a partition. An opaque marker causes a bounded retry extending the same
original prefix, never a syntax reset. Edits retain the existing visible,
collision-safe outer-fence policy. Reparse edited bytes, verify the shifted
guard at its exact offset, and reject any remaining tagged code node or any
physical candidate outside a source-justified literal fence. A guard is a
self-contained comment followed by a blank line, so a physical candidate or
open block cannot span an accepted cut. This proof covers block/fence
structure, **not** document-wide inline symbol resolution.

## Work limits

The original per-parser 4 Mi UTF-16-unit bound, 256 Ki line bound and every
structural/traversal/work limit remain. The view ledger is sticky across
all units including rejected attempts:

| Work                        |                                                                    Maximum |
| --------------------------- | -------------------------------------------------------------------------: |
| Source / accumulated output |                          32 MiB UTF-8, or the lower requested output limit |
| Physical message markers    |                                                                     65,536 |
| Successful units admitted   |                                  130 (twice 32 Mi / 512 Ki, plus two ends) |
| Rejected-guard retries      |                                                          8 across the view |
| Parser calls                |                                            276 (two passes × 138 attempts) |
| Total parser input          | 128 Mi UTF-16 units (two whole views plus two passes × eight 4 Mi retries) |
| Charged scan work           |                                        512 Mi units (16 whole-view passes) |
| Proposed edits              |                                      200,000 across all units and attempts |

Output bytes are charged before accepting each complete unit. No partial
output is released. Formatting before this pass keeps its original shared
budget; optional quote checks scan only disjoint spans (at most four per
message, with a separate single bounded candidate scan and no parser).

## Installed acceptance

PR #182's exact replacement head
`4c518ffd1de171f82201f60c6aed288d03b472de` passed current-head CI, Code
Review and Security Review and merged as
`8ffb2991c4a211a925a172601dfbabdd0a6e7ebc`. The resulting production build
was installed with matching 70-file / 6,415,159-byte source and target
inventories at aggregate SHA-256
`249a79cedbf7e83f709f1eb4fa829b9fe48cdb6db36fbd150a36795bcac91786`.

One explicit live export selected the chooser's exact current branch (`#12`,
6,391 messages) of the original ChatGPT regression conversation. Raw-first
persistence produced 13,046,607-byte raw, 16,432-byte manifest and
29,340,867-byte canonical companions in a new append-only capture. The separate
File and Obsidian Markdown destinations each contain 8,564,849 bytes and have
identical SHA-256
`da650b8432681724234daf02ebd2898baefc4640fed7b73229ef113da7a795a1`.
The fixed failure marker is absent from both outputs. No retry, provider write,
chat send, replacement or cleanup of the earlier failed capture occurred.

This receipt accepts only the fresh ordinary inert-enabled append-off current-
branch path described by this ADR. It does not widen the decision below.

## Nonclaims

No unrestricted 32 MiB candidate-bearing Markdown, giant single atom, or
uncertifiable seam is supported. Markerless / Deep Research, all-branches
index, the separate canonical selected-presentation renderer in
`archive/presentation/selected.ts`, and existing-note append keep their existing
limits, including the joined-body append cliff. Ordinary legacy current and
explicitly selected branch notes share this certified sink. An independent
active resource, structural, byte or work limit can still withhold a reading
view. No raw/canonical/HTML/Text changes, archive completeness inference, or
live provider/destination write guarantee follows from a successful local
render.
