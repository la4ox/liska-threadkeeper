// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  READ_REQUEST_SCOPE,
  REQUEST_SCOPE_SESSION_UNAVAILABLE,
  START_REQUEST_SCOPE,
  isReadRequestScope,
  requestScopeView,
  snapshotRequestScopeView,
  snapshotStartRequestScope,
} from '../../src/lib/chatgpt-interactive-request-scope-contract';
import {
  REQUEST_SCOPE_PAGE_STOPS,
  REQUEST_SCOPE_SCHEMA,
  REQUEST_SCOPE_STOPS,
  REQUEST_SCOPE_WIRE,
  parseRequestScopeWire,
} from '../../src/lib/chatgpt-interactive-request-scope-wire';

const nonce = 'a'.repeat(128);
const digest = '0123456789abcdef'.repeat(4);
const wire = REQUEST_SCOPE_WIRE + nonce + ':';

describe('request-scope wire and closed public contract', () => {
  it('admits only exact bounded primitive wire with the expected nonce, version and carrier', () => {
    const success = wire + 'observed:init-record:' + digest;
    expect(success.length).toBeLessThan(320);
    expect(parseRequestScopeWire(success, nonce)).toEqual({
      kind: 'terminal',
      terminal: { status: 'observed', carrier: 'init-record', digest },
    });
    for (const [raw, expected] of [
      [success, nonce + 'a'],
      [success, nonce.slice(0, 15)],
      [success, nonce.replace('a', 'A')],
      [success, 'b'.repeat(128)],
      [success, nonce + '\n'],
      [success, undefined],
      [success + ':', nonce],
      [success + '\n', nonce],
      [success.slice(0, -1), nonce],
      [success.replace('init-record', 'request-record'), nonce],
      [success.replace('/1:', '/2:'), nonce],
      [success.replace(digest, digest.toUpperCase()), nonce],
      [success + 'x'.repeat(320 - success.length), nonce],
      [success + 'x'.repeat(321 - success.length), nonce],
      [{ success }, nonce],
    ] as const)
      expect(parseRequestScopeWire(raw, expected as string)).toEqual({ kind: 'invalid' });
    expect(parseRequestScopeWire(REQUEST_SCOPE_WIRE + 'missing', nonce)).toEqual({
      kind: 'missing',
    });
    expect(parseRequestScopeWire(REQUEST_SCOPE_WIRE + 'route-mismatch', nonce)).toEqual({
      kind: 'route-mismatch',
    });
  });

  it('accepts only exact page stop codes on the page wire, never worker codes or provider strings', () => {
    for (const code of REQUEST_SCOPE_PAGE_STOPS)
      expect(parseRequestScopeWire(wire + 'stopped:' + code, nonce)).toEqual({
        kind: 'terminal',
        terminal: { status: 'stopped', code },
      });
    for (const code of REQUEST_SCOPE_STOPS.filter(
      code => !(REQUEST_SCOPE_PAGE_STOPS as readonly string[]).includes(code)
    ))
      expect(parseRequestScopeWire(wire + 'stopped:' + code, nonce)).toEqual({ kind: 'invalid' });
    for (const text of [
      'stopped:PRIVATE',
      'stopped:fetch-rejected:',
      'error:raw',
      'ready:',
      'pending\n',
    ])
      expect(parseRequestScopeWire(wire + text, nonce)).toEqual({ kind: 'invalid' });
  });

  it('treats the public start/read envelopes as exact data, not as a route or private payload', () => {
    const source = { tabId: 4, windowId: 3 };
    const start = { action: START_REQUEST_SCOPE, source };
    const read = { action: READ_REQUEST_SCOPE };
    expect(snapshotStartRequestScope(start)).toEqual(source);
    expect(isReadRequestScope(read)).toBe(true);
    const getter = vi.fn(() => source);
    for (const obj of [
      { ...start, source: { ...source, url: 'PRIVATE_SOURCE' } },
      { ...start, digest },
      { ...start, source: { tabId: -1, windowId: 0 } },
      { ...start, source: { tabId: 1.5, windowId: 0 } },
      { ...start, source: { tabId: 1, windowId: 2 ** 56 } },
      { ...start, source: { tabId: '1', windowId: 0 } },
      { ...start, action: READ_REQUEST_SCOPE },
      Object.create(start),
      Object.defineProperty({ action: START_REQUEST_SCOPE }, 'source', {
        enumerable: true,
        get: getter,
      }),
    ])
      expect(snapshotStartRequestScope(obj)).toBeUndefined();
    for (const obj of [{ ...read, source }, Object.create(read), start])
      expect(isReadRequestScope(obj)).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });

  it('never redacts exceptions or private records into a seemingly valid public view', () => {
    const view = requestScopeView({ state: 'final', status: 'observed', cleanup: 'closed' });
    const get = vi.fn(() => 'PRIVATE');
    expect(snapshotRequestScopeView(view)).toEqual(view);
    expect(snapshotRequestScopeView(view)).not.toBe(view);
    for (const obj of [
      undefined,
      false,
      null,
      { ...view, digest },
      { ...view, carrier: 'init-record' },
      { ...view, schema: 'liska-chatgpt-interactive-header-names/2' },
      Object.create(view),
      { ...view, cleanup: 'not-created' },
      { ...view, status: 'stopped', code: 'PRIVATE' },
      { ...view, status: 'interrupted', code: 'session-unavailable' },
      { ...view, outcome: { digest, owner: 1 } },
      Object.defineProperty({ ...view }, 'hidden', { value: digest }),
      Object.defineProperty({ ...view }, 'cleanup', { get }),
      { ...view, [Symbol()]: digest },
      { schema: REQUEST_SCOPE_SCHEMA, state: 'running', phase: 'unknown' },
      { schema: REQUEST_SCOPE_SCHEMA, state: 'extra' },
      { schema: REQUEST_SCOPE_SCHEMA, state: 'blocked', code: 'PRIVATE' },
    ])
      expect(snapshotRequestScopeView(obj)).toEqual(REQUEST_SCOPE_SESSION_UNAVAILABLE);
    expect(get).not.toHaveBeenCalled();
  });
});
