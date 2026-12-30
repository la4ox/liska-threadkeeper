# ADR-108: Preserve a ChatGPT local slot and its association together

- Status: Proposed; offline preparation only
- Date: 2026-12-30
- Scope: T62, before a catalog can depend on the association

## Context

The [installed Backup Center](107-private-backup-center-scope-custody.md#installed-retention)
retained a local slot association across an extension reload. That is not an
independent backup. The earlier [Claude storage incident](105-private-claude-owner-recovery-capsule.md)
showed that conversation archives can survive the loss of browser control
state. Neither chat files nor a new observation can reproduce the original
slot, label, revision and association.

## Decision

Prepare one deterministic, unencrypted, export-only JSON file for an exact
slot ID and revision. Keep both validated original records, in order:

1. The local slot, including its label and revision.
2. Its local association, keyed by the same immutable slot ID.

The binding has no independent revision. Do not copy the slot revision into
it, replace it with a new observation, or export the whole registry. Each
descriptor carries a role, schema, physical key, byte length, SHA-256 and
the original bytes in canonical Base64. The envelope includes an additional
SHA-256 over the fixed-order body. Verification rebuilds the exact UTF-8
wire (no BOM, whitespace or trailing newline). A checksum detects accidental
changes; it does not authenticate a file, an account or a response owner.

The 4 KiB envelope limit covers two existing records capped at 512 and
515 bytes plus their descriptors. The reader validates all rows within the
existing per-registry limit, even if a different slot was selected. It
only opens existing stores in read-only transactions; an absent store,
stale revision, invalid row or interrupted read cannot produce a capsule.

Hold the current worker's Rename/Retain/Forget exclusion while reading,
hashing and rereading. Require byte equality of the selected records on
both passes and stop after 15 seconds. The databases are separate: this
is not an atomic snapshot, and it cannot exclude an external change followed
by reversal or a change after the final check.

## Private delivery boundary

This preparation layer has no browser entry point. Before exposing it:

- Require an explicit selection and a separate acknowledgement on an
  extension-private page. Disclose the local label and linkable pseudonym,
  lack of encryption, and inability to restore or run anything.
- Keep the prepared payload out of the ordinary popup, provider pages,
  logs and settings. Verify it against the original selection before a
  distinct user Save action. Discard it on selection or consent changes.
- Use a neutral name and a single Save As request. Distinguish a browser
  completion from an independently checked file and never retry an uncertain
  outcome automatically.

This format contains no chat messages, original headers, login data, account
catalogs or execution grants. Import, restore, scheduling and using the
association for eligibility are separate decisions.

## Evidence

Synthetic [reader](../../test/chatgpt-scope-recovery/reader.test.ts),
[codec](../../test/chatgpt-scope-recovery/capsule.test.ts) and
[preparation](../../test/chatgpt-scope-recovery/prepare.test.ts) tests.
There is no installed export receipt for this format yet.
