// @vitest-environment node
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyCapsule } from '../../src/claude-owner-recovery/capsule';
import { MAX_CAPSULE_BYTES } from '../../src/claude-owner-recovery/contract';
import { prepareRecovery } from '../../src/claude-owner-recovery/prepare';
import { ownerKey } from '../../src/account-catalog-owner/codec';
import { bytes } from '../account-catalog-owner/fixture';
import { setup } from './fixture';

const sha = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
const encode = (text: string) => new TextEncoder().encode(text);

async function capsule(count?: number) {
  const source = await setup(count);
  const reply = await prepareRecovery(source.slotId, 17, new Set(), source.factory);
  if (!('capsule' in reply) || !reply.capsule) throw new Error(JSON.stringify(reply));
  return { source, reply, wire: reply.capsule, data: JSON.parse(reply.capsule) };
}

describe('canonical export-only wire', () => {
  it.each([0, 1, 12, 30])('preserves the original bytes with a %i-target seed', async count => {
    const { source, reply, wire, data } = await capsule(count);
    const { envelopeSha256, ...body } = data;
    expect(envelopeSha256).toBe(sha(JSON.stringify(body)));
    expect(body).toMatchObject({
      schema: 'liska-claude-owner-recovery-capsule/1',
      accountComplete: false,
      executionAuthorized: false,
      checks: { candidateRows: 0, manualAttemptRows: 0, matchingRereads: true },
    });
    expect(data.records.map((record: { role: string }) => record.role)).toEqual([
      'account-slot',
      'account-owner',
      'paused-execution-owner',
    ]);
    expect(data.records.map((record: { key: unknown }) => record.key)).toEqual([
      source.slotId,
      ownerKey(source.owner),
      source.execution!.key,
    ]);
    expect(data.records.map((record: { schema: string }) => record.schema)).toEqual([
      source.account.slot.value.schema,
      source.account.owner.value.schema,
      source.execution!.value.schema,
    ]);
    const expected = [
      source.account.slot.bytes,
      source.account.owner.bytes,
      source.execution!.bytes,
    ];
    for (let i = 0; i < expected.length; i++) {
      const { base64, byteLength, sha256 } = data.records[i];
      expect(base64).toBe(Buffer.from(expected[i]).toString('base64'));
      expect(byteLength).toBe(expected[i].length);
      expect(sha256).toBe(sha(expected[i]));
    }
    expect(source.execution!.value.seed.targets).toHaveLength(count);
    if (count === 12)
      expect(
        source.execution!.value.seed.targets.every(t => t.disposition === 'preserved-manual-hold')
      ).toBe(true);
    expect(reply.receipt).toEqual({ status: 'prepared', recordCount: 3, bytes: wire.length });
    expect(wire.length).toBeLessThan(MAX_CAPSULE_BYTES);
    expect(wire).not.toContain(source.input.label);
    expect(data).not.toHaveProperty('sourceOwner');
    expect(await prepareRecovery(source.slotId, 99, new Set(), source.factory)).toEqual(reply);
    await expect(verifyCapsule(encode(wire), source.slotId)).resolves.toBeUndefined();
  });

  it('rejects invalid descriptor, envelope and canonical contents even if the outer digest is recomputed', async () => {
    const { wire, source } = await capsule();
    function modified(change: (data: any) => void, rehash = true) {
      const data = JSON.parse(wire);
      change(data);
      if (rehash) {
        const { envelopeSha256: _old, ...body } = data;
        data.envelopeSha256 = sha(JSON.stringify(body));
      }
      return bytes(data);
    }
    function record(data: any, i: number, mutate: (v: any) => void) {
      const row = data.records[i];
      const inner = JSON.parse(Buffer.from(row.base64, 'base64').toString('utf-8'));
      mutate(inner);
      const next = bytes(inner);
      row.base64 = Buffer.from(next).toString('base64');
      row.sha256 = sha(next);
      row.byteLength = next.length;
    }
    const invalid = [
      modified(data => {
        data.schema = 'other';
      }),
      modified(data => {
        data.purpose = 'execute';
      }),
      modified(data => {
        data.accountComplete = true;
      }),
      modified(data => {
        data.executionAuthorized = true;
      }),
      modified(data => {
        data.checks.candidateRows = 1;
      }),
      modified(data => {
        data.checks.matchingRereads = false;
      }),
      modified(data => {
        data.extra = 0;
      }),
      modified(data => {
        data.records = data.records.slice(1);
      }),
      modified(data => {
        data.records.reverse();
      }),
      modified(data => {
        data.records[0].schema = 'wrong';
      }),
      modified(data => {
        data.records[0].key = ['claude', source.slotId];
      }),
      modified(data => {
        data.records[1].key[1] = 'account-slot/1:' + 'f'.repeat(32);
      }),
      modified(data => {
        data.records[2].key[3] = 'claude-account-collection/1:' + 'f'.repeat(32);
      }),
      modified(data => {
        data.records[0].byteLength++;
      }),
      modified(data => {
        data.records[0].sha256 = 'f'.repeat(64);
      }),
      modified(data => {
        data.records[0].base64 += '\n';
      }),
      modified(data => {
        data.records[0].base64 = '/w==';
      }),
      modified(data => {
        data.records[0].base64 = 'a'.repeat(700);
      }),
      modified(data =>
        record(data, 0, value => {
          value.unknown = null;
        })
      ),
      modified(data =>
        record(data, 1, value => {
          value.admission.catalog.targets[0].marker.token += '!';
        })
      ),
      modified(data =>
        record(data, 2, value => {
          value.seed.seedDigest = 'f'.repeat(64);
        })
      ),
      modified(data =>
        record(data, 2, value => {
          value.phase = 'running';
        })
      ),
      modified(data =>
        record(data, 2, value => {
          value.decisions.push({});
        })
      ),
      modified(data =>
        record(data, 2, value => {
          value.operations.push({});
        })
      ),
      modified(data => {
        data.envelopeSha256 = 'f'.repeat(64);
      }, false),
      encode(' ' + wire),
      encode(wire.replace('{', '{"purpose":"other",')),
      new Uint8Array([0xff]),
      new Uint8Array(MAX_CAPSULE_BYTES + 1),
    ];
    for (const input of invalid)
      await expect(verifyCapsule(input, source.slotId)).rejects.toThrow('invalid-capsule');
    await expect(verifyCapsule(encode(wire), 'account-slot/1:' + 'f'.repeat(32))).rejects.toThrow(
      'invalid-capsule'
    );
  });
});
