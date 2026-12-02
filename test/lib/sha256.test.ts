import { createHash, webcrypto } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../../src/lib/sha256';

describe('shared SHA-256 helper', () => {
  it('hashes exact bytes and fails closed when Web Crypto is unavailable', async () => {
    const bytes = new Uint8Array([0, 1, 2, 255]);
    await expect(sha256Hex(bytes, webcrypto as Crypto)).resolves.toBe(
      createHash('sha256').update(bytes).digest('hex')
    );
    await expect(sha256Hex(bytes, {} as Crypto)).rejects.toThrow(
      'Web Crypto SHA-256 is unavailable.'
    );
  });

  it.each([
    32,
    {},
    new Uint8Array(16).buffer,
    new Uint8Array(33).buffer,
    new SharedArrayBuffer(32),
  ])('rejects malformed digest output without coercion (%#)', async digest => {
    const cryptoApi = { subtle: { digest: async () => digest } } as unknown as Crypto;
    await expect(sha256Hex(new Uint8Array([1]), cryptoApi)).rejects.toThrow(
      'Web Crypto returned an invalid SHA-256 digest.'
    );
  });
});
