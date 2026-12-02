import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { observeChatGptRequestScope } from '../../src/lib/chatgpt-request-scope-contract';
import {
  CHATGPT_REQUEST_SCOPE_HEADER as HEADER,
  projectOfflineRequestScope,
  type ScopeProjectionOps,
} from '../../src/lib/chatgpt-request-scope-projection';

const ops: ScopeProjectionOps = {
  own: Object.getOwnPropertyDescriptor,
  keys: Reflect.ownKeys,
  prototype: Object.getPrototypeOf,
  isArray: Array.isArray,
  objectPrototype: Object.prototype,
  arrayPrototype: Array.prototype,
  iterator: Symbol.iterator,
};
const exact = 'Offline-Only_"\\~';

describe('synchronous projection with explicitly supplied operations', () => {
  it('does not copy inherited carrier metadata into a bare stopped receipt', async () => {
    const trap = vi.fn(() => {
      throw new Error('inherited carrier');
    });
    let pending;
    try {
      Object.defineProperty(Object.prototype, 'carrier', { configurable: true, get: trap });
      pending = observeChatGptRequestScope();
    } finally {
      Reflect.deleteProperty(Object.prototype, 'carrier');
    }
    const receipt = await pending;
    expect(receipt).toMatchObject({ status: 'stopped', code: 'carrier-unavailable' });
    expect(Object.hasOwn(receipt, 'carrier')).toBe(false);
    expect(trap).not.toHaveBeenCalled();
  });

  it('uses the supplied realm for carrier brands and prototypes', () => {
    const fixture = runInNewContext(`({
      ops: { own: Object.getOwnPropertyDescriptor, keys: Reflect.ownKeys,
        prototype: Object.getPrototypeOf, isArray: Array.isArray,
        objectPrototype: Object.prototype, arrayPrototype: Array.prototype, iterator: Symbol.iterator },
      init: { headers: [['ChatGPT-Account-ID', 'Synthetic']] },
      fallback: { 'chatgpt-account-id': 'Synthetic' }
    })`);
    expect(projectOfflineRequestScope(ops, fixture.init, undefined)).toStrictEqual({
      status: 'stopped',
      code: 'invalid-init',
    });
    expect(projectOfflineRequestScope(fixture.ops, fixture.init, undefined)).toStrictEqual({
      status: 'selected',
      carrier: 'init-tuples',
      value: 'Synthetic',
    });
    expect(projectOfflineRequestScope(fixture.ops, undefined, fixture.fallback)).toStrictEqual({
      status: 'selected',
      carrier: 'request-record',
      value: 'Synthetic',
    });
  });

  it('does not iterate key lists or read unrelated data values', () => {
    const headers = { 'x-unrelated': {}, [HEADER]: exact };
    const trap = vi.fn(() => {
      throw new Error('unrelated read');
    });
    const injected = {
      ...ops,
      keys: (raw: object) => Object.defineProperty(ops.keys(raw), Symbol.iterator, { get: trap }),
      own: (raw: object, key: PropertyKey) => {
        const field = ops.own(raw, key);
        if (raw !== headers || key !== 'x-unrelated' || !field) return field;
        // A test-only descriptor can tell us if the unrelated value is evaluated.
        return Object.defineProperty(field, 'value', { get: trap });
      },
    };
    const result = projectOfflineRequestScope(injected, { headers }, undefined);
    expect(result).toStrictEqual({ status: 'selected', carrier: 'init-record', value: exact });
    expect(trap).not.toHaveBeenCalled();
  });

  it('matches the existing field-name and value envelopes for every ASCII code unit', () => {
    for (let code = 0; code < 128; code++) {
      const c = String.fromCharCode(code);
      const name = projectOfflineRequestScope(
        ops,
        { headers: { [HEADER]: exact, [c]: 0 } },
        undefined
      );
      expect(name.status === 'selected').toBe(/^[!#$%&'*+.^_`|~0-9A-Za-z-]$/.test(c));
      const value = projectOfflineRequestScope(ops, undefined, [[HEADER, c]]);
      expect(value.status === 'selected').toBe(code >= 0x21 && code <= 0x7e && code !== 0x2c);
    }
  });

  it('validates the entire carrier before reporting a duplicate or an invalid value', () => {
    for (const raw of [
      [
        [HEADER, 0],
        [HEADER, exact],
        ['bad name', 42],
      ],
      { [HEADER]: 0, [HEADER.toUpperCase()]: exact, 'bad name': 42 },
    ]) {
      const result = projectOfflineRequestScope(ops, undefined, raw);
      expect(result).toStrictEqual({
        status: 'stopped',
        carrier: Array.isArray(raw) ? 'request-tuples' : 'request-record',
        code: 'invalid-carrier',
      });
    }
  });

  it('does not confuse a same-length near-match with the exact target', () => {
    expect(
      projectOfflineRequestScope(ops, undefined, { 'chatgpt-account-ix': exact })
    ).toStrictEqual({
      status: 'stopped',
      carrier: 'request-record',
      code: 'header-absent',
    });
  });
});
