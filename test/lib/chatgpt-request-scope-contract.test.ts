import { createHash, webcrypto } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHATGPT_REQUEST_SCOPE_HEADER,
  CHATGPT_REQUEST_SCOPE_KEY_PREFIX,
  CHATGPT_REQUEST_SCOPE_SCHEMA,
  observeChatGptRequestScope,
  snapshotChatGptRequestScopeEvidence,
} from '../../src/lib/chatgpt-request-scope-contract';

const HEADER = 'chatgpt-account-id';
const RAW = 'Synthetic-Exact_765#~';
const PREFIX = 'liska-chatgpt-request-scope/1:sha256:';
const KEY = `${PREFIX}5f8e9785f764617adfbdf544db1479e6cb9ab4faf451d419017eaa1bd80b508a`;
const BASE = {
  schema: 'liska-chatgpt-request-scope/1',
  headerName: HEADER,
  relation: 'effective-request-header',
  responseOwner: 'unresolved',
  principal: 'unresolved',
  crossRunLinkable: true,
} as const;
const OBSERVED = { ...BASE, status: 'observed', carrier: 'init-record', scopeKey: KEY } as const;
const STOPPED = { ...BASE, status: 'stopped', code: 'carrier-unavailable' } as const;
const RECORD = Object.freeze({ [HEADER]: RAW });
const TUPLES = Object.freeze([Object.freeze(['ChatGPT-Account-Id', RAW])]);

function stopped(code: string, carrier?: string) {
  return carrier ? { ...STOPPED, code, carrier } : { ...STOPPED, code };
}

function withAccessor<T extends object>(value: T, key: PropertyKey, get: () => unknown): T {
  return Object.defineProperty(value, key, { get, enumerable: true, configurable: true });
}

beforeEach(() => vi.stubGlobal('crypto', webcrypto));
afterEach(() => vi.unstubAllGlobals());

describe('effective raw request header source', () => {
  it('takes own init.headers over any Request fallback and does not inspect that fallback', async () => {
    const trap = vi.fn(() => {
      throw new Error('fallback must not be inspected');
    });
    const ignoredFallback = new Proxy({}, { getPrototypeOf: trap, ownKeys: trap, get: trap });
    const unrelated = vi.fn(() => {
      throw new Error('unrelated init field must not be inspected');
    });
    const init = withAccessor({ headers: RECORD }, 'method', unrelated);
    await expect(observeChatGptRequestScope(init, ignoredFallback)).resolves.toStrictEqual(
      OBSERVED
    );
    expect(trap).not.toHaveBeenCalled();
    expect(unrelated).not.toHaveBeenCalled();
  });

  it('takes non-enumerable own init.headers and null-prototype init and header records', async () => {
    const headers = Object.assign(Object.create(null), { 'CHATGPT-ACCOUNT-ID': RAW });
    const init = Object.defineProperty(Object.create(null), 'headers', { value: headers });
    await expect(observeChatGptRequestScope(init, {})).resolves.toStrictEqual(OBSERVED);
  });

  it('uses raw Request headers only for absent or undefined overrides', async () => {
    for (const init of [undefined, {}, { headers: undefined }, Object.create(null)]) {
      await expect(observeChatGptRequestScope(init, RECORD)).resolves.toStrictEqual({
        ...OBSERVED,
        carrier: 'request-record',
      });
      await expect(observeChatGptRequestScope(init, TUPLES)).resolves.toStrictEqual({
        ...OBSERVED,
        carrier: 'request-tuples',
      });
      await expect(observeChatGptRequestScope(init)).resolves.toStrictEqual(STOPPED);
    }
  });

  it('treats empty or unrelated overrides as replacement, never a fallback', async () => {
    await expect(observeChatGptRequestScope({ headers: {} }, RECORD)).resolves.toStrictEqual(
      stopped('header-absent', 'init-record')
    );
    await expect(observeChatGptRequestScope({ headers: [] }, RECORD)).resolves.toStrictEqual(
      stopped('header-absent', 'init-tuples')
    );
    await expect(
      observeChatGptRequestScope({ headers: { 'x-unrelated': 'value' } }, RECORD)
    ).resolves.toStrictEqual(stopped('header-absent', 'init-record'));
    await expect(observeChatGptRequestScope(undefined, [])).resolves.toStrictEqual(
      stopped('header-absent', 'request-tuples')
    );
  });

  it('uses supported tuple arrays and only ASCII-case-folds the header name', async () => {
    await expect(observeChatGptRequestScope({ headers: TUPLES }, RECORD)).resolves.toStrictEqual({
      ...OBSERVED,
      carrier: 'init-tuples',
    });
    await expect(
      observeChatGptRequestScope({ headers: { 'ChatGPT-Account-ID': RAW } })
    ).resolves.toStrictEqual(OBSERVED);
  });

  it.each([null, 3, 'x', [], () => undefined, new Date(), runInNewContext('({})')])(
    'rejects invalid init (%p) rather than consulting fallback',
    async init => {
      await expect(observeChatGptRequestScope(init, RECORD)).resolves.toStrictEqual(
        stopped('invalid-init')
      );
    }
  );

  it('rejects own or inherited init accessors without calling them', async () => {
    const get = vi.fn(() => RECORD);
    const own = withAccessor({}, 'headers', get);
    const inherited = Object.create(withAccessor({}, 'headers', get));
    await expect(observeChatGptRequestScope(own, RECORD)).resolves.toStrictEqual(
      stopped('invalid-init')
    );
    await expect(observeChatGptRequestScope(inherited, RECORD)).resolves.toStrictEqual(
      stopped('invalid-init')
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('rejects headers inherited even from Object.prototype; own undefined still masks it', async () => {
    const get = vi.fn(() => RECORD);
    let inherited;
    let masked;
    try {
      Object.defineProperty(Object.prototype, 'headers', { get, configurable: true });
      inherited = observeChatGptRequestScope({}, RECORD);
      masked = observeChatGptRequestScope({ headers: undefined }, RECORD);
    } finally {
      Reflect.deleteProperty(Object.prototype, 'headers');
    }
    await expect(inherited).resolves.toStrictEqual(stopped('invalid-init'));
    await expect(masked).resolves.toStrictEqual({ ...OBSERVED, carrier: 'request-record' });
    expect(get).not.toHaveBeenCalled();
  });

  it('rejects a prebuilt Request, normalized Headers, and explicitly invalid override carriers', async () => {
    const request = new Request('https://fixture.invalid/', { headers: RECORD });
    for (const headers of [request, request.headers, new Headers(RECORD), null, false, 'raw']) {
      await expect(observeChatGptRequestScope({ headers }, RECORD)).resolves.toStrictEqual(
        stopped('unsupported-carrier')
      );
      await expect(observeChatGptRequestScope({}, headers)).resolves.toStrictEqual(
        stopped('unsupported-carrier')
      );
    }
  });

  it('rejects exotic and foreign prototypes and does not traverse iterables', async () => {
    const iterator = vi.fn();
    const iterable = withAccessor({ ...RECORD }, Symbol.iterator, iterator);
    const shadowed = Object.create(RECORD);
    const exoticArray = new (class extends Array {})();
    const foreignArray = runInNewContext('[]');
    for (const raw of [shadowed, new Map(), exoticArray, foreignArray]) {
      await expect(observeChatGptRequestScope({}, raw)).resolves.toStrictEqual(
        stopped('unsupported-carrier')
      );
    }
    await expect(observeChatGptRequestScope({}, iterable)).resolves.toStrictEqual(
      stopped('invalid-carrier', 'request-record')
    );
    expect(iterator).not.toHaveBeenCalled();
  });

  it('rejects an inherited record iterator instead of interpreting that record as a sequence', async () => {
    const get = vi.fn();
    let result;
    let tupleResult;
    try {
      Object.defineProperty(Object.prototype, Symbol.iterator, { get, configurable: true });
      result = observeChatGptRequestScope({}, RECORD);
      tupleResult = observeChatGptRequestScope({}, TUPLES);
    } finally {
      Reflect.deleteProperty(Object.prototype, Symbol.iterator);
    }
    await expect(result).resolves.toStrictEqual(stopped('unsupported-carrier'));
    await expect(tupleResult).resolves.toStrictEqual({ ...OBSERVED, carrier: 'request-tuples' });
    expect(get).not.toHaveBeenCalled();
  });

  it('maps deterministically inaccessible proxy reflection to fixed stops', async () => {
    const secret = 'SYNTHETIC_REFLECTION_EXCEPTION';
    const trap = vi.fn(() => {
      throw new Error(secret);
    });
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    await expect(observeChatGptRequestScope(proxy, RECORD)).resolves.toStrictEqual(
      stopped('invalid-init')
    );
    await expect(observeChatGptRequestScope({ headers: proxy }, RECORD)).resolves.toStrictEqual(
      stopped('unsupported-carrier')
    );
    await expect(
      observeChatGptRequestScope({ headers: new Proxy(RECORD, { ownKeys: trap }) })
    ).resolves.toStrictEqual(stopped('invalid-carrier', 'init-record'));
    await expect(
      observeChatGptRequestScope({}, new Proxy(TUPLES, { getOwnPropertyDescriptor: trap }))
    ).resolves.toStrictEqual(stopped('invalid-carrier', 'request-tuples'));
    expect(trap).toHaveBeenCalledTimes(2);
  });
});

describe('bounded carrier and selected value', () => {
  it('rejects duplicated target headers, even with the same value', async () => {
    await expect(
      observeChatGptRequestScope({ headers: { ...RECORD, 'CHATGPT-ACCOUNT-ID': RAW } })
    ).resolves.toStrictEqual(stopped('duplicate-header', 'init-record'));
    for (const second of [RAW, 'different']) {
      await expect(
        observeChatGptRequestScope(undefined, [
          [HEADER, RAW],
          ['CHATGPT-ACCOUNT-ID', second],
        ])
      ).resolves.toStrictEqual(stopped('duplicate-header', 'request-tuples'));
    }
  });

  it('checks descriptors for unrelated and matching cells without invoking accessors', async () => {
    const get = vi.fn(() => RAW);
    const malformedRecord = [
      withAccessor({ ...RECORD }, 'x-trap', get),
      withAccessor({}, HEADER, get),
    ];
    for (const raw of malformedRecord) {
      await expect(observeChatGptRequestScope({}, raw)).resolves.toStrictEqual(
        stopped('invalid-carrier', 'request-record')
      );
    }
    const malformedTuples = [
      [...TUPLES, withAccessor(['x-trap', 'placeholder'], 1, get)],
      [withAccessor([HEADER, RAW], 1, get)],
      [withAccessor([HEADER, RAW], 0, get)],
      withAccessor([TUPLES[0]], 0, get),
    ];
    for (const headers of malformedTuples) {
      await expect(observeChatGptRequestScope({ headers })).resolves.toStrictEqual(
        stopped('invalid-carrier', 'init-tuples')
      );
    }
    expect(get).not.toHaveBeenCalled();
  });

  it('does not read or coerce unrelated header values or any matching non-string value', async () => {
    const get = vi.fn(() => {
      throw new Error('SYNTHETIC_VALUE_TRAP');
    });
    const untouched = new Proxy({}, { get, getPrototypeOf: get });
    await expect(
      observeChatGptRequestScope({ headers: { ...RECORD, 'x-other': untouched } })
    ).resolves.toStrictEqual(OBSERVED);
    await expect(
      observeChatGptRequestScope({}, [
        [HEADER, RAW],
        ['x-other', untouched],
      ])
    ).resolves.toStrictEqual({ ...OBSERVED, carrier: 'request-tuples' });
    await expect(observeChatGptRequestScope({}, { [HEADER]: untouched })).resolves.toStrictEqual(
      stopped('invalid-header-value', 'request-record')
    );
    expect(get).not.toHaveBeenCalled();
  });

  it('accepts 32 pairs and 128 character names, then rejects either limit exceeded', async () => {
    const others = Array.from({ length: 31 }, (_, index) => [`x-${index}`, 'unused']);
    others[0][0] = 'x'.repeat(128);
    const all = [[HEADER, RAW], ...others];
    await expect(observeChatGptRequestScope({}, Object.fromEntries(all))).resolves.toStrictEqual({
      ...OBSERVED,
      carrier: 'request-record',
    });
    await expect(observeChatGptRequestScope({ headers: all })).resolves.toStrictEqual({
      ...OBSERVED,
      carrier: 'init-tuples',
    });
    const tooMany = [...all, ['x-33', 'unused']];
    const tooLong = [
      [HEADER, RAW],
      ['x'.repeat(129), 'unused'],
    ];
    for (const list of [tooMany, tooLong]) {
      await expect(observeChatGptRequestScope({}, Object.fromEntries(list))).resolves.toStrictEqual(
        stopped('invalid-carrier', 'request-record')
      );
      await expect(observeChatGptRequestScope({ headers: list })).resolves.toStrictEqual(
        stopped('invalid-carrier', 'init-tuples')
      );
    }
  });

  it.each(['', 'x-header\n', 'x header', 'ç-header', 'x:header'])(
    'rejects malformed unrelated header name %j',
    async name => {
      await expect(
        observeChatGptRequestScope({ headers: { ...RECORD, [name]: 'unused' } })
      ).resolves.toStrictEqual(stopped('invalid-carrier', 'init-record'));
      await expect(
        observeChatGptRequestScope({}, [
          [HEADER, RAW],
          [name, 'unused'],
        ])
      ).resolves.toStrictEqual(stopped('invalid-carrier', 'request-tuples'));
    }
  );

  it('rejects symbol and non-enumerable own record keys', async () => {
    for (const headers of [
      { ...RECORD, [Symbol('x')]: 'not allowed' },
      Object.defineProperty({ ...RECORD }, 'x-nonenumerable', { value: 'not allowed' }),
    ]) {
      await expect(observeChatGptRequestScope({ headers })).resolves.toStrictEqual(
        stopped('invalid-carrier', 'init-record')
      );
    }
  });

  it('rejects sparse, malformed, extra, exotic or symbol-bearing tuples and collections', async () => {
    const withExtra = (array: unknown[]) => Object.assign(array, { extra: 'not allowed' });
    const withSymbol = (array: unknown[]) => Object.assign(array, { [Symbol('x')]: 'not allowed' });
    const sparse = [TUPLES[0], TUPLES[0]];
    Reflect.deleteProperty(sparse, '1');
    const sparsePair = [HEADER, RAW];
    Reflect.deleteProperty(sparsePair, '1');
    const filledHoleWithExtra = withExtra(sparse);
    const invalidLengths = [-1, '1', 1.5].map(
      value =>
        new Proxy([...TUPLES], {
          getOwnPropertyDescriptor(target, key) {
            const descriptor = Reflect.getOwnPropertyDescriptor(target, key);
            return key === 'length' ? { ...descriptor, value } : descriptor;
          },
        })
    );
    for (const headers of [
      Array(1),
      filledHoleWithExtra,
      [sparsePair],
      [[]],
      [[HEADER]],
      [[HEADER, RAW, 'extra']],
      [[1, RAW]],
      [null],
      [Object.setPrototypeOf([HEADER, RAW], null)],
      [withExtra([HEADER, RAW])],
      [withSymbol([HEADER, RAW])],
      withExtra([...TUPLES]),
      withSymbol([...TUPLES]),
      ...invalidLengths,
    ]) {
      await expect(observeChatGptRequestScope({ headers })).resolves.toStrictEqual(
        stopped('invalid-carrier', 'init-tuples')
      );
    }
  });

  it.each([
    undefined,
    null,
    false,
    1,
    new String(RAW),
    '',
    'x'.repeat(257),
    'x,y',
    ' x',
    'x ',
    'x y',
    'x\t',
    'x\r',
    'x\n',
    'x\0',
    'x\x7f',
    'xé',
    'x🦊',
  ])('rejects a value outside the project admission envelope (%p)', async value => {
    await expect(
      observeChatGptRequestScope({ headers: { [HEADER]: value } }, RECORD)
    ).resolves.toStrictEqual(stopped('invalid-header-value', 'init-record'));
  });

  it('accepts exact length and visible ASCII envelope edges without UUID assumptions', async () => {
    for (const value of ['!', 'x'.repeat(255) + '~']) {
      await expect(observeChatGptRequestScope({}, [[HEADER, value]])).resolves.toMatchObject({
        status: 'observed',
        carrier: 'request-tuples',
      });
    }
  });
});

describe('versioned scope partition pseudonym', () => {
  it('matches an independently calculated SHA-256 vector and exposes only exact evidence keys', async () => {
    const evidence = await observeChatGptRequestScope({ headers: RECORD });
    expect(CHATGPT_REQUEST_SCOPE_SCHEMA).toBe(BASE.schema);
    expect(CHATGPT_REQUEST_SCOPE_HEADER).toBe(HEADER);
    expect(CHATGPT_REQUEST_SCOPE_KEY_PREFIX).toBe(PREFIX);
    expect(evidence).toStrictEqual(OBSERVED);
    expect(JSON.stringify(evidence)).not.toContain(RAW);
  });

  it('hashes the exact UTF-8 JSON array (with escapes) and separates version, origin, header and raw value', async () => {
    const value = 'MiXeD"\\value~';
    const digest = vi.fn((name: string, bytes: ArrayBuffer) =>
      webcrypto.subtle.digest(name, bytes)
    );
    vi.stubGlobal('crypto', { subtle: { digest } });
    const result = await observeChatGptRequestScope({ headers: { [HEADER]: value } });
    const preimage = String.raw`["liska-chatgpt-request-scope/1","https://chatgpt.com","chatgpt-account-id","MiXeD\"\\value~"]`;
    expect(digest).toHaveBeenCalledTimes(1);
    const [algorithm, bytes] = digest.mock.calls[0];
    expect(algorithm).toBe('SHA-256');
    expect([...new Uint8Array(bytes)]).toEqual([...Buffer.from(preimage, 'utf8')]);
    const keyFor = (serialized: string) =>
      `${PREFIX}${createHash('sha256').update(serialized).digest('hex')}`;
    expect(result).toStrictEqual({ ...OBSERVED, scopeKey: keyFor(preimage) });
    expect(JSON.stringify(result)).not.toContain(JSON.stringify(value));
    expect(JSON.stringify(result)).not.toContain(preimage);
    for (const alternative of [
      preimage.replace('scope/1', 'scope/2'),
      preimage.replace('https://chatgpt.com', 'https://example.invalid'),
      preimage.replace('chatgpt-account-id', 'x-other'),
      preimage.replace('MiXeD', 'mixed'),
    ]) {
      expect(result).not.toMatchObject({ scopeKey: keyFor(alternative) });
    }
    await expect(
      observeChatGptRequestScope({ headers: { [HEADER]: value.toLowerCase() } })
    ).resolves.not.toMatchObject({ scopeKey: keyFor(preimage) });
  });

  it('does not let Array.prototype.toJSON replace the canonical preimage', async () => {
    const toJSON = vi.fn(() => 'not-the-preimage');
    let result;
    try {
      Object.defineProperty(Array.prototype, 'toJSON', { value: toJSON, configurable: true });
      result = observeChatGptRequestScope({ headers: RECORD });
    } finally {
      Reflect.deleteProperty(Array.prototype, 'toJSON');
    }
    await expect(result).resolves.toStrictEqual(OBSERVED);
    expect(toJSON).not.toHaveBeenCalled();
  });

  it('fails closed without usable Web Crypto, including rejection and short digests', async () => {
    const secret = 'SYNTHETIC_HASH_FAILURE';
    for (const cryptoApi of [
      undefined,
      { subtle: {} },
      { subtle: { digest: () => Promise.reject(new Error(secret)) } },
      { subtle: { digest: () => Promise.resolve(32) } },
      { subtle: { digest: () => Promise.resolve({ byteLength: 32 }) } },
      { subtle: { digest: () => Promise.resolve(new Uint8Array(16).buffer) } },
      { subtle: { digest: () => Promise.resolve(new Uint8Array(33).buffer) } },
    ]) {
      vi.stubGlobal('crypto', cryptoApi);
      const evidence = await observeChatGptRequestScope({ headers: RECORD });
      expect(evidence).toStrictEqual(stopped('hash-unavailable', 'init-record'));
      expect(JSON.stringify(evidence)).not.toContain(secret);
      expect(JSON.stringify(evidence)).not.toContain(RAW);
    }
  });
});

describe('strict evidence snapshots', () => {
  it('copies exact observed, bare stopped, and carrier stopped receipts', async () => {
    const carrierStopped = await observeChatGptRequestScope({ headers: [] });
    for (const raw of [OBSERVED, STOPPED, carrierStopped]) {
      const snapshot = snapshotChatGptRequestScopeEvidence(raw);
      expect(snapshot).toStrictEqual(raw);
      expect(snapshot).not.toBe(raw);
      expect(
        snapshotChatGptRequestScopeEvidence(Object.assign(Object.create(null), raw))
      ).toStrictEqual(raw);
    }
  });

  it('rejects junk, missing or extra own keys, unknown claims, and cross-shape receipts', () => {
    const { schema: removedSchema, ...withoutSchema } = OBSERVED;
    expect(removedSchema).toBe(BASE.schema);
    const { scopeKey: removedDigest, ...withoutDigest } = OBSERVED;
    expect(removedDigest).toBe(KEY);
    for (const raw of [
      null,
      [],
      new Proxy(
        {},
        {
          ownKeys: () => {
            throw new Error('SYNTHETIC_SNAPSHOT_TRAP');
          },
        }
      ),
      Object.create(OBSERVED),
      {},
      withoutSchema,
      withoutDigest,
      { ...OBSERVED, responseOwner: 'certified' },
      { ...OBSERVED, principal: 'known' },
      { ...OBSERVED, crossRunLinkable: false },
      { ...OBSERVED, relation: 'provider-response-owner' },
      { ...OBSERVED, headerName: 'ChatGPT-Account-Id' },
      { ...OBSERVED, schema: 'liska-chatgpt-request-scope/2' },
      { ...OBSERVED, accountId: RAW },
      { ...withoutDigest, accountId: RAW },
      { ...withoutDigest, [Symbol('extra')]: undefined },
      { ...OBSERVED, status: 'stopped' },
      { ...OBSERVED, code: 'invalid-init' },
      { ...OBSERVED, carrier: 'native-headers' },
      { ...OBSERVED, scopeKey: 7 },
      { ...OBSERVED, scopeKey: KEY.replace('/1:', '/2:') },
      { ...OBSERVED, scopeKey: KEY.toUpperCase() },
      { ...OBSERVED, scopeKey: PREFIX + 'A'.repeat(64) },
      { ...OBSERVED, scopeKey: PREFIX + 'g'.repeat(64) },
      { ...OBSERVED, scopeKey: KEY.slice(0, -1) },
      { ...OBSERVED, scopeKey: `${KEY}\n` },
      { ...STOPPED, scopeKey: KEY },
      { ...STOPPED, status: 'unknown' },
      { ...STOPPED, code: 'header-absent' },
      { ...STOPPED, code: 'header-absent', carrier: 'native-headers' },
      { ...STOPPED, code: RAW, carrier: 'init-record' },
      { ...STOPPED, carrier: 'init-record' },
      { ...STOPPED, carrier: undefined },
      { ...STOPPED, ignored: true },
    ]) {
      expect(snapshotChatGptRequestScopeEvidence(raw)).toBeUndefined();
    }
  });

  it('rejects accessors and hidden fields, including status, without calling getters', () => {
    const get = vi.fn(() => RAW);
    for (const key of ['status', 'scopeKey', 'responseOwner']) {
      expect(
        snapshotChatGptRequestScopeEvidence(withAccessor({ ...OBSERVED }, key, get))
      ).toBeUndefined();
    }
    expect(
      snapshotChatGptRequestScopeEvidence(
        Object.defineProperty({ ...OBSERVED }, 'scopeKey', { enumerable: false })
      )
    ).toBeUndefined();
    expect(get).not.toHaveBeenCalled();
  });
});
