# ADR-109: Inspect one Claude slot without starting a backup

- Status: implemented; synthetic verification only
- Scope: T63, local observations of an existing paused owner

## Why

The [manual path](104-claude-manual-baseline-attempt.md) already refuses to
replay a known attempt. Checking one open chat at a time does not tell the
operator which part of the selected slot has been attempted. An archive hold
is not a successful attempt. A later candidate for a held conversation is
a separate observation, not proof that its contents changed.

## Decision

The normal popup offers **Inspect slot progress** for an existing Claude
slot. It needs no Claude tab. Only a trusted click sends the slot ID; the
worker rejects caller-supplied targets, counts, destinations and extra fields.
No tab or provider access, readback from Obsidian, database creation, local
mutation, reservation, navigation or start follows. Reaching the summary does
not preserve an earlier Start confirmation.

Read the selected catalog and sole owner, paused seed, retained decisions
and manual attempts with existing-only readers. Reconstruct the same decision,
observation, source binding and normalized destination plan as for a single
target. Do not equate an attempt key alone with proof of that binding.
Compare two reads of the selected inputs and relevant global stop flags
around reconciliation. A conflict, changed inputs, unavailable inventory or
timeout gives a fixed status without counts. Matching observations are not
an atomic cross-database snapshot. A change after the check or reversed
between reads can go unobserved.

## Reading the counts

- Original targets include historical holds. The remaining targets and
  separately retained candidates are the possible work items. A hold and a
  later candidate may overlap; an unresolved target and a candidate for the
  same conversation are ambiguous and stop the summary.
- Each work item has either no recorded attempt or one charge. A charge
  appears exactly once as confirmed, confirmed empty, partial, reserved,
  in flight or unknown, scope stopped, or destination unverified. Missing
  destination settings cannot confirm an old plan. A confirmation describes
  the original write, not present-day existence or completeness.
- Global capacity and an outstanding reservation or in-flight attempt can
  block a new attempt without disclosing any other slot's counts. An unknown
  or scope-stopped result fences its own physical owner. No apparent stop
  is not permission to run. The separate journal/3 is not consulted.

The summary never refreshes a provider marker, releases a hold, authorizes
a skip or a retry, or grants execution. A future manual batch must revalidate
the exact work and settings independently at its own commit boundary.

## Evidence

See [inventory](../../test/claude-manual-attempt/progress-inventory.test.ts),
[reconciliation](../../test/claude-manual-attempt/slot-progress.test.ts),
[transport](../../test/claude-manual-attempt/progress-route.test.ts) and
[popup](../../test/popup/claude-slot-progress.test.ts) tests. Installed
inspection remains separate and must not manufacture work to demonstrate
a positive result.
