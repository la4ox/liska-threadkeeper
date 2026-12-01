import { describe, expect, it, vi } from 'vitest';
import {
  CHATGPT_SCOPE_SCHEMA,
  inspectChatGptScopeSchema,
  parseChatGptScopeSchemaWire,
  snapshotChatGptScopeSchemaAction,
  stopChatGptScopeSchema,
} from '../../src/lib/chatgpt-scope-schema-contract';

const evidence = {
  schema: CHATGPT_SCOPE_SCHEMA,
  status: 'observed',
  httpStatus: 200,
  json: true,
  scopeBinding: 'unresolved',
  probeDispatchCount: 0,
  headerNames: ['content-type', 'x-a', 'x-b'],
};

describe('ChatGPT scope schema result and exact action', () => {
  it('accepts only a bounded, nonce-correlated primitive wire and validates it in the extension', () => {
    const prefix = 'liska-chatgpt-scope-schema-wire/1:';
    const nonce = '12345678-1234-1234-1234-123456789abc';
    const matched = `${prefix}result:${nonce}:`;
    const terminal = `${matched}${JSON.stringify(evidence)}`;
    expect(parseChatGptScopeSchemaWire(terminal, nonce)).toEqual({
      kind: 'result',
      result: evidence,
    });
    expect(parseChatGptScopeSchemaWire(`${prefix}ready:${nonce}`, nonce)).toEqual({
      kind: 'ready',
    });
    expect(parseChatGptScopeSchemaWire(`${prefix}missing`, nonce)).toEqual({ kind: 'missing' });
    const tooLong = `${terminal}${' '.repeat(9_001)}`;
    expect(parseChatGptScopeSchemaWire(tooLong, nonce)).toEqual({ kind: 'invalid' });
    expect(parseChatGptScopeSchemaWire(terminal, 'different-nonce')).toEqual({
      kind: 'invalid',
    });
    expect(
      parseChatGptScopeSchemaWire(
        `${matched}${JSON.stringify({ ...evidence, scopeKey: 'not-a-fact' })}`,
        nonce
      )
    ).toEqual({ kind: 'invalid' });
    expect(parseChatGptScopeSchemaWire(evidence, nonce)).toEqual({ kind: 'invalid' });
    expect(parseChatGptScopeSchemaWire(`${matched}{`, nonce)).toEqual({ kind: 'invalid' });
  });
  it('snapshots only the bounded own data into a fresh object and list', () => {
    const checked = inspectChatGptScopeSchema('result', evidence);
    expect(checked).toEqual({ kind: 'result', result: evidence });
    if (checked.kind !== 'result' || checked.result.status !== 'observed')
      throw new Error('not observed');
    expect(checked.result).not.toBe(evidence);
    expect(checked.result.headerNames).not.toBe(evidence.headerNames);
    expect(inspectChatGptScopeSchema('result', { ...evidence, headerNames: [] }).kind).toBe(
      'result'
    );
  });

  it.each([
    { headerNames: ['X-Cased'] },
    { headerNames: ['x-a\n'] },
    { headerNames: ['x:a'] },
    { headerNames: ['x-b', 'x-a'] },
    { headerNames: ['x-a', 'x-a'] },
    { headerNames: ['a'.repeat(129)] },
    { headerNames: Array.from({ length: 65 }, (_, i) => `a-${i}`) },
    { headerNames: ['', 'a'] },
    { headerNames: Object.assign(['x-a'], { secret: 'value' }) },
    { headerNames: Array(1) },
    { headerNames: ['x-a', 9] },
    { error: 'arbitrary' },
    { scopeBinding: 'bound' },
    { scopeKey: 'unknown' },
    { probeDispatchCount: 1 },
    { httpStatus: 201 },
    { json: false },
    { schema: 'liska-chatgpt-scope-schema/2' },
  ])('rejects invalid record %j', override => {
    expect(inspectChatGptScopeSchema('result', { ...evidence, ...override })).toEqual({
      kind: 'invalid',
    });
  });

  it('rejects accessors, inherited fields, symbols, and throwing proxy traps without evaluating getters', () => {
    const get = vi.fn(() => ['x-foo']);
    expect(
      inspectChatGptScopeSchema(
        'result',
        Object.defineProperty({ ...evidence }, 'headerNames', { get })
      ).kind
    ).toBe('invalid');
    const names = Object.defineProperty(['x-foo'], 0, { get });
    expect(inspectChatGptScopeSchema('result', { ...evidence, headerNames: names }).kind).toBe(
      'invalid'
    );
    expect(inspectChatGptScopeSchema('result', Object.create(evidence)).kind).toBe('invalid');
    expect(inspectChatGptScopeSchema('result', { ...evidence, [Symbol()]: 0 }).kind).toBe(
      'invalid'
    );
    expect(
      inspectChatGptScopeSchema(
        'result',
        new Proxy(evidence, {
          getOwnPropertyDescriptor() {
            throw new Error('value');
          },
        })
      ).kind
    ).toBe('invalid');
    expect(get).not.toHaveBeenCalled();
  });

  it('keeps rejected evidence value-free, with coherent status and closed codes', () => {
    const local = stopChatGptScopeSchema('permission-unavailable');
    expect(inspectChatGptScopeSchema('result', local)).toEqual({ kind: 'result', result: local });
    expect(inspectChatGptScopeSchema('page-result', local).kind).toBe('invalid');
    expect(inspectChatGptScopeSchema('result', { ...local, code: 'secret' }).kind).toBe('invalid');
    expect(
      inspectChatGptScopeSchema('result', {
        ...local,
        code: 'response-unauthorized',
        httpStatus: 403,
      }).kind
    ).toBe('invalid');
    expect(inspectChatGptScopeSchema('result', { ...local, headerNames: ['x-a'] }).kind).toBe(
      'invalid'
    );
  });

  it('requires the exact own-data action and freezes its detached internal target', () => {
    const target = { tabId: 17, windowId: 3, url: 'https://chatgpt.com/c/opaque' };
    const action = { action: 'probeChatGptScopeSchema', target };
    const get = vi.fn(() => action.action);
    const admitted = snapshotChatGptScopeSchemaAction(action);
    expect(admitted).toEqual(target);
    expect(admitted).not.toBe(target);
    expect(Object.isFrozen(admitted)).toBe(true);
    target.tabId = 91;
    expect(admitted?.tabId).toBe(17);
    expect(
      snapshotChatGptScopeSchemaAction({ ...action, exportOperationId: 'ignored?' })
    ).toBeUndefined();
    expect(snapshotChatGptScopeSchemaAction({ action: action.action })).toBeUndefined();
    expect(snapshotChatGptScopeSchemaAction(Object.create(action))).toBeUndefined();
    expect(
      snapshotChatGptScopeSchemaAction(Object.defineProperty({ target }, 'action', { get }))
    ).toBeUndefined();
    expect(get).not.toHaveBeenCalled();
  });
});
