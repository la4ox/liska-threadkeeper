// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  BINDING_BYTE_LIMIT,
  encodeScopeBinding,
  localScopeBinding,
} from '../../src/chatgpt-local-scope-bindings/codec';
import { encodeLocalSlot } from '../../src/chatgpt-local-slots/codec';
import {
  encodeScopeCapsule,
  MAX_SCOPE_CAPSULE_BYTES,
  verifyScopeCapsule,
} from '../../src/chatgpt-scope-recovery/capsule';
import { localSlot, SLOT_BYTE_LIMIT, SLOT_PREFIX } from '../../src/lib/chatgpt-local-slot-contract';
import { CHATGPT_REQUEST_SCOPE_KEY_PREFIX } from '../../src/lib/chatgpt-request-scope-contract';

const slotId = SLOT_PREFIX + 'a'.repeat(32);
const otherId = SLOT_PREFIX + 'b'.repeat(32);
const revision = 2;
const scopeKey = CHATGPT_REQUEST_SCOPE_KEY_PREFIX + 'c'.repeat(64);
const binding = (id = slotId) => encodeScopeBinding(localScopeBinding(id, scopeKey))!;
const slot = (id = slotId, rev = revision) => encodeLocalSlot(localSlot(id, 'Тест 🦊', rev))!;
const pair = () => ({ slot: slot(), binding: binding() });
const utf8 = (text: string) => new TextEncoder().encode(text);
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const digest = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');
const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const invalid = /^invalid-capsule$/u;

function expectedBody(records = pair()) {
  return {
    schema: 'liska-chatgpt-scope-recovery/1',
    purpose: 'private-scope-metadata-export',
    accountComplete: false,
    executionAuthorized: false,
    responseOwner: 'unresolved',
    records: [
      {
        role: 'local-slot',
        schema: 'liska-chatgpt-local-slot/1',
        key: slotId,
        byteLength: records.slot.length,
        sha256: digest(records.slot),
        base64: base64(records.slot),
      },
      {
        role: 'scope-binding',
        schema: 'liska-chatgpt-local-slot-scope-binding/1',
        key: slotId,
        byteLength: records.binding.length,
        sha256: digest(records.binding),
        base64: base64(records.binding),
      },
    ],
  };
}

function wire(body: object) {
  return JSON.stringify({ ...body, envelopeSha256: digest(JSON.stringify(body)) });
}

function paddedView(bytes: Uint8Array) {
  const buffer = new Uint8Array(bytes.length + 2).fill(0xff);
  buffer.set(bytes, 1);
  return buffer.subarray(1, -1);
}

describe('export-only ChatGPT scope capsule', () => {
  it('pins the exact deterministic UTF-8 envelope, original record spans and all three hashes', async () => {
    const records = pair();
    const bytes = await encodeScopeCapsule(records, slotId, revision);
    const body = expectedBody(records);
    expect(MAX_SCOPE_CAPSULE_BYTES).toBe(4096);
    expect(bytes.length).toBeLessThanOrEqual(MAX_SCOPE_CAPSULE_BYTES);
    expect(bytes).toEqual(utf8(wire(body)));
    expect(await encodeScopeCapsule(pair(), slotId, revision)).toEqual(bytes);
    expect(await verifyScopeCapsule(bytes, slotId, revision)).toBeUndefined();
  });

  it('snapshots bounded visible spans before async hashing', async () => {
    const original = pair();
    const source = { slot: paddedView(original.slot), binding: paddedView(original.binding) };
    const encoding = encodeScopeCapsule(source, slotId, revision);
    source.slot.fill(0xff);
    source.binding.fill(0xff);
    const bytes = await encoding;
    expect(bytes).toEqual(utf8(wire(expectedBody(original))));

    const view = paddedView(bytes);
    const verified = verifyScopeCapsule(view, slotId, revision);
    view.fill(0xff);
    await expect(verified).resolves.toBeUndefined();
  });

  it('requires both exact slot IDs and the exact slot revision', async () => {
    const records = pair();
    const bytes = await encodeScopeCapsule(records, slotId, revision);
    const invalidCases = [
      encodeScopeCapsule(records, otherId, revision),
      encodeScopeCapsule({ ...records, binding: binding(otherId) }, slotId, revision),
      encodeScopeCapsule({ ...records, slot: slot(otherId) }, slotId, revision),
      encodeScopeCapsule(records, slotId, revision - 1),
      encodeScopeCapsule({ ...records, slot: slot(slotId, 0) }, slotId, -0),
      verifyScopeCapsule(bytes, otherId, revision),
      verifyScopeCapsule(bytes, slotId, revision + 1),
    ];
    await Promise.all(invalidCases.map(result => expect(result).rejects.toThrow(invalid)));
  });

  it('rejects malformed or oversized raw sources, even when both share a selected key', async () => {
    const records = pair();
    const malformed = [
      { ...records, slot: new Uint8Array() },
      { ...records, slot: new Uint8Array(SLOT_BYTE_LIMIT + 1) },
      { ...records, slot: Uint8Array.of(0xff) },
      { ...records, slot: utf8('\ufeff' + text(records.slot)) },
      {
        ...records,
        slot: utf8(
          text(records.slot).replace(
            '"provider":"chatgpt"',
            '"provider":"chatgpt","provider":"chatgpt"'
          )
        ),
      },
      { ...records, binding: new Uint8Array(BINDING_BYTE_LIMIT + 1) },
      { ...records, binding: utf8(text(records.binding) + '\n') },
      {
        ...records,
        binding: utf8(
          text(records.binding).replace(
            '"responseOwner":"unresolved"',
            '"responseOwner":"verified"'
          )
        ),
      },
      { slot: records.binding, binding: records.slot },
    ];
    for (const source of malformed)
      await expect(encodeScopeCapsule(source, slotId, revision)).rejects.toThrow(invalid);
    const badPayload = { ...records, slot: utf8(text(records.slot) + '\n') };
    await expect(
      verifyScopeCapsule(utf8(wire(expectedBody(badPayload))), slotId, revision)
    ).rejects.toThrow(invalid);
  });

  it('rejects non-canonical or corrupt wire bytes', async () => {
    const body = expectedBody();
    const json = wire(body);
    const corrupted = [
      new Uint8Array(),
      new Uint8Array(MAX_SCOPE_CAPSULE_BYTES + 1),
      Uint8Array.of(0xff),
      utf8('{}'),
      utf8('\ufeff' + json),
      utf8(json + '\n'),
      utf8(
        json.replace('"accountComplete":false', '"accountComplete":false,"accountComplete":false')
      ),
      utf8(json.replace('"role":"local-slot"', '"role":"local-slot","role":"local-slot"')),
      utf8(
        json.replace(/"envelopeSha256":"[0-9a-f]{64}"/u, `"envelopeSha256":"${'0'.repeat(64)}"`)
      ),
      utf8(wire(Object.fromEntries(Object.entries(body).reverse()))),
    ];
    for (const bytes of corrupted)
      await expect(verifyScopeCapsule(bytes, slotId, revision)).rejects.toThrow(invalid);
  });

  it('rejects wrong claims, descriptors and Base64 even with a recomputed envelope hash', async () => {
    const body = expectedBody();
    const [local, scope] = body.records;
    const record = (changes: Partial<typeof local>) => ({
      ...body,
      records: [{ ...local, ...changes }, scope],
    });
    const corrupted = [
      { ...body, accountComplete: true },
      { ...body, executionAuthorized: true },
      { ...body, responseOwner: 'verified' },
      { ...body, extra: true },
      { ...body, records: [scope, local] },
      { ...body, records: [local] },
      { ...body, records: [{ ...local, extra: true }, scope] },
      { ...body, records: [Object.fromEntries(Object.entries(local).reverse()), scope] },
      { ...body, records: [local, { ...scope, base64: scope.base64.replace(/=$/u, '') }] },
      record({ role: 'scope-binding' }),
      record({ schema: scope.schema }),
      record({ key: otherId }),
      record({ byteLength: local.byteLength + 1 }),
      record({ sha256: '0'.repeat(64) }),
      record({ base64: '!' }),
    ];
    for (const wrongBody of corrupted)
      await expect(verifyScopeCapsule(utf8(wire(wrongBody)), slotId, revision)).rejects.toThrow(
        invalid
      );
  });
});
