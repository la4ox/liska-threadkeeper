import { requestScopePreimage } from '../../lib/chatgpt-request-scope-projection';

const HEX = '0123456789abcdef';

/** Captured at marker birth; no later lookup of crypto, encoder, JSON or conversion methods. */
export function captureRequestScopeHash(page: Window & typeof globalThis) {
  const { apply } = page.Reflect;
  const { stringify } = page.JSON;
  const { encode } = page.TextEncoder.prototype;
  const encoder = new page.TextEncoder();
  const { subtle } = page.crypto;
  const { digest } = subtle;
  const Bytes = page.Uint8Array;
  const byteLength = page.Object.getOwnPropertyDescriptor(
    page.ArrayBuffer.prototype,
    'byteLength'
  )?.get;
  if (!byteLength || typeof digest !== 'function') throw 'hash-unavailable';
  return {
    begin(value: string): Promise<ArrayBuffer> {
      const serialized = apply(stringify, undefined, [value]);
      const encoded = apply(encode, encoder, [requestScopePreimage(serialized)]);
      return apply(digest, subtle, ['SHA-256', encoded]);
    },
    hex(result: ArrayBuffer): string {
      if (apply(byteLength, result, []) !== 32) throw 'hash-unavailable';
      const bytes = new Bytes(result);
      let hex = '';
      for (let index = 0; index < 32; index += 1) {
        const byte = bytes[index];
        hex += HEX[byte >> 4] + HEX[byte & 15];
      }
      return hex;
    },
  };
}
