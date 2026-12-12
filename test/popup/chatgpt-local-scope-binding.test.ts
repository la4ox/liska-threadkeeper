import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ChatGptLocalScopeBinding,
  type ScopeBindingElements,
} from '../../src/popup/chatgpt-local-scope-binding';
import { ChatGptLocalSlots } from '../../src/popup/chatgpt-local-slots';
import {
  localSlot,
  localSlotInventory,
  SLOT_PREFIX,
} from '../../src/lib/chatgpt-local-slot-contract';
import {
  FORGET_SCOPE_BINDING,
  INSPECT_SCOPE_BINDING,
  PREPARE_SCOPE_BINDING,
  RETAIN_SCOPE_BINDING,
  SCOPE_BINDING_ACK,
  SCOPE_BINDING_HANDLE_MS,
  preparedScopeBinding,
  scopeBindingResult,
  type ScopeBindingRequest,
} from '../../src/lib/chatgpt-local-scope-binding-contract';

const html = readFileSync('src/popup/index.html', 'utf8');
const target = { slotId: SLOT_PREFIX + 'b'.repeat(32), expectedRevision: 7 };
const handle = 'd'.repeat(32);
const trusted = { isTrusted: true } as Event;
const untrusted = { isTrusted: false } as Event;
let elements: ScopeBindingElements;

function mount(send: (request: ScopeBindingRequest) => Promise<unknown>) {
  document.body.replaceChildren(
    new DOMParser().parseFromString(html, 'text/html').querySelector('#chatgptLocalSlots')!
  );
  const get = <T extends HTMLElement>(suffix: string) =>
    document.getElementById(`chatgptLocalScopeBinding${suffix}`) as T;
  elements = {
    panel: get(''),
    inspect: get('Inspect'),
    acknowledgement: get('Acknowledgement'),
    prepare: get('Prepare'),
    retain: get('Retain'),
    forget: get('Forget'),
    status: get('Status'),
  };
  const controller = new ChatGptLocalScopeBinding(elements, send);
  controller.setup();
  return controller;
}

const sendOk = async (request: ScopeBindingRequest) => {
  switch (request.action) {
    case INSPECT_SCOPE_BINDING:
      return scopeBindingResult('absent');
    case PREPARE_SCOPE_BINDING:
      return preparedScopeBinding(handle);
    case RETAIN_SCOPE_BINDING:
      return scopeBindingResult('retained');
    case FORGET_SCOPE_BINDING:
      return scopeBindingResult('forgotten');
  }
};

function acknowledge(controller: ChatGptLocalScopeBinding, checked = true, event = trusted) {
  elements.acknowledgement.checked = checked;
  controller.handleAcknowledgement(event);
}

async function prepare(controller: ChatGptLocalScopeBinding) {
  controller.select(target);
  await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
  acknowledge(controller);
  await controller.handleClick(trusted, PREPARE_SCOPE_BINDING);
}

beforeEach(() => vi.mocked(chrome.i18n.getMessage).mockReturnValue(''));
afterEach(() => {
  window.dispatchEvent(new Event('pagehide'));
  vi.useRealTimers();
});

describe('selected-slot Settings association controls', () => {
  it('uses the real slot picker and never falls back to a singleton or New', async () => {
    const send = vi.fn(sendOk);
    const binding = mount(send);
    const get = <T extends HTMLElement>(suffix: string) =>
      document.getElementById(`chatgptLocalSlot${suffix}`) as T;
    const slot = get<HTMLSelectElement>('');
    const picker = new ChatGptLocalSlots(
      {
        slot,
        editor: get('Editor'),
        label: get('Label'),
        create: get('Create'),
        rename: get('Rename'),
        refresh: get('Refresh'),
        status: get('Status'),
      },
      async () =>
        localSlotInventory('listed', [localSlot(target.slotId, 'Test', target.expectedRevision)]),
      value => binding.select(value && { slotId: value.slotId, expectedRevision: value.revision })
    );
    picker.setup();
    await picker.refresh();
    expect(slot.value).toBe('');
    expect(elements.panel.hidden).toBe(true);
    expect(elements.acknowledgement.checked).toBe(false);
    slot.value = 'new';
    slot.dispatchEvent(new Event('change'));
    expect(elements.panel.hidden).toBe(true);
    slot.value = target.slotId;
    slot.dispatchEvent(new Event('change'));
    expect(elements.panel.hidden).toBe(false);
    expect(elements.inspect.disabled).toBe(false);
    expect(elements.prepare.disabled).toBe(true);
    expect(elements.forget.disabled).toBe(true);
    expect(send).not.toHaveBeenCalled();
    await picker.refresh();
    expect(slot.value).toBe('');
    expect(elements.panel.hidden).toBe(true);
  });

  it('requires trusted Inspect, acknowledgement, Prepare and Retain separately and never renders the handle', async () => {
    const send = vi.fn(sendOk);
    const controller = mount(send);
    controller.select(target);
    for (const action of [
      INSPECT_SCOPE_BINDING,
      PREPARE_SCOPE_BINDING,
      RETAIN_SCOPE_BINDING,
      FORGET_SCOPE_BINDING,
    ])
      await controller.handleClick(untrusted, action);
    await controller.handleClick(trusted, PREPARE_SCOPE_BINDING);
    await controller.handleClick(trusted, RETAIN_SCOPE_BINDING);
    expect(send).not.toHaveBeenCalled();
    await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
    acknowledge(controller, true, untrusted);
    expect(elements.acknowledgement.checked).toBe(false);
    await controller.handleClick(trusted, PREPARE_SCOPE_BINDING);
    expect(send).toHaveBeenCalledTimes(1);
    acknowledge(controller);
    await controller.handleClick(trusted, PREPARE_SCOPE_BINDING);
    expect(elements.retain.disabled).toBe(false);
    expect(document.body.innerHTML).not.toContain(handle);
    await controller.handleClick(trusted, RETAIN_SCOPE_BINDING);
    expect(elements.acknowledgement.checked).toBe(false);
    expect(elements.retain.disabled).toBe(true);
    expect(elements.status.textContent).toBe('Local association retained.');
    await controller.handleClick(trusted, RETAIN_SCOPE_BINDING);
    expect(send.mock.calls.map(([request]) => request)).toEqual([
      { action: INSPECT_SCOPE_BINDING, ...target },
      { action: PREPARE_SCOPE_BINDING, ...target },
      { action: RETAIN_SCOPE_BINDING, ...target, acknowledgement: SCOPE_BINDING_ACK, handle },
    ]);
  });

  it('branches absent state to Prepare and present state to Forget', async () => {
    let present = false;
    const send = vi.fn(async (request: ScopeBindingRequest) =>
      request.action === INSPECT_SCOPE_BINDING
        ? scopeBindingResult(present ? 'present' : 'absent')
        : sendOk(request)
    );
    const controller = mount(send);
    controller.select(target);

    await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
    expect(elements.acknowledgement.disabled).toBe(false);
    expect(elements.forget.disabled).toBe(true);
    acknowledge(controller);
    expect(elements.prepare.disabled).toBe(false);

    present = true;
    await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
    expect(elements.acknowledgement.checked).toBe(false);
    expect(elements.acknowledgement.disabled).toBe(true);
    expect(elements.prepare.disabled).toBe(true);
    expect(elements.retain.disabled).toBe(true);
    expect(elements.forget.disabled).toBe(false);
  });

  it.each(['retained', 'unchanged', 'conflict'] as const)(
    'requires a fresh Inspect after %s and after confirmed Forget',
    async retainCode => {
      let stored = false;
      const send = vi.fn(async (request: ScopeBindingRequest) => {
        switch (request.action) {
          case INSPECT_SCOPE_BINDING:
            return scopeBindingResult(stored ? 'present' : 'absent');
          case PREPARE_SCOPE_BINDING:
            return preparedScopeBinding(handle);
          case RETAIN_SCOPE_BINDING:
            stored = true;
            return scopeBindingResult(retainCode);
          case FORGET_SCOPE_BINDING:
            stored = false;
            return scopeBindingResult('forgotten');
        }
      });
      const controller = mount(send);
      await prepare(controller);
      await controller.handleClick(trusted, RETAIN_SCOPE_BINDING);
      expect(elements.status.textContent).toBe(
        retainCode === 'retained'
          ? 'Local association retained.'
          : retainCode === 'unchanged'
            ? 'The exact local association was already retained.'
            : 'A different association is retained for this slot. Nothing was replaced.'
      );
      expect(elements.inspect.disabled).toBe(false);
      expect(elements.acknowledgement.disabled).toBe(true);
      expect(elements.prepare.disabled).toBe(true);
      expect(elements.forget.disabled).toBe(true);

      await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
      expect(elements.forget.disabled).toBe(false);
      await controller.handleClick(trusted, FORGET_SCOPE_BINDING);
      expect(elements.inspect.disabled).toBe(false);
      expect(elements.acknowledgement.disabled).toBe(true);
      expect(elements.prepare.disabled).toBe(true);
      expect(elements.forget.disabled).toBe(true);

      await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
      expect(elements.acknowledgement.disabled).toBe(false);
      expect(elements.forget.disabled).toBe(true);
    }
  );

  it.each(['selection', 'revision', 'acknowledgement', 'observation', 'expiry', 'pagehide'])(
    'invalidates the handle on %s',
    async reason => {
      vi.useFakeTimers();
      const send = vi.fn(sendOk);
      const controller = mount(send);
      await prepare(controller);
      if (reason === 'selection') {
        controller.select(undefined);
        controller.select(target);
      }
      if (reason === 'revision') controller.select({ ...target, expectedRevision: 8 });
      if (reason === 'acknowledgement') {
        acknowledge(controller, false);
        acknowledge(controller);
      }
      if (reason === 'observation') controller.invalidateObservation();
      if (reason === 'expiry') await vi.advanceTimersByTimeAsync(SCOPE_BINDING_HANDLE_MS);
      if (reason === 'pagehide') window.dispatchEvent(new Event('pagehide'));
      expect(elements.retain.disabled).toBe(true);
      await controller.handleClick(trusted, RETAIN_SCOPE_BINDING);
      expect(send.mock.calls.map(([request]) => request.action)).toEqual([
        INSPECT_SCOPE_BINDING,
        PREPARE_SCOPE_BINDING,
      ]);
    }
  );

  it('discards a late Prepare reply after switching or losing lifecycle', async () => {
    const delayed = Promise.withResolvers<unknown>();
    const send = vi.fn(request =>
      request.action === PREPARE_SCOPE_BINDING ? delayed.promise : sendOk(request)
    );
    const controller = mount(send);
    controller.select(target);
    await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
    acknowledge(controller);
    const preparing = controller.handleClick(trusted, PREPARE_SCOPE_BINDING);
    controller.select(undefined);
    controller.select(target);
    delayed.resolve(preparedScopeBinding(handle));
    await preparing;
    expect(elements.retain.disabled).toBe(true);
    expect(elements.status.textContent).toContain('Inspect this slot');
    expect(document.body.innerHTML).not.toContain(handle);
  });

  it.each([
    [RETAIN_SCOPE_BINDING, 'lost'],
    [FORGET_SCOPE_BINDING, 'unknown'],
    [FORGET_SCOPE_BINDING, 'invalid private fields'],
  ] as const)('requires readback without retry after %s / %s', async (action, fault) => {
    let inspectCount = 0;
    const send = vi.fn(async (request: ScopeBindingRequest) => {
      if (request.action === INSPECT_SCOPE_BINDING && action === FORGET_SCOPE_BINDING)
        return scopeBindingResult(inspectCount++ === 0 ? 'present' : 'absent');
      if (request.action === action) {
        if (fault === 'lost') throw new Error('private!');
        if (fault === 'unknown') return scopeBindingResult('outcome-unknown');
        return { ...scopeBindingResult('forgotten'), digest: 'private!' };
      }
      return sendOk(request);
    });
    const controller = mount(send);
    if (action === RETAIN_SCOPE_BINDING) await prepare(controller);
    else {
      controller.select(target);
      await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
      expect(elements.forget.disabled).toBe(false);
    }
    await controller.handleClick(trusted, action);
    expect(elements.status.textContent).toContain('could not be confirmed');
    expect(elements.status.textContent).not.toContain('private!');
    expect(elements.inspect.disabled).toBe(false);
    expect(elements.forget.disabled).toBe(true);
    expect(elements.prepare.disabled).toBe(true);
    await controller.handleClick(trusted, action);
    expect(send.mock.calls.filter(([request]) => request.action === action)).toHaveLength(1);
    await controller.handleClick(trusted, INSPECT_SCOPE_BINDING);
    expect(elements.status.textContent).toBe('No local association for this slot.');
    expect(elements.forget.disabled).toBe(true);
    expect(elements.acknowledgement.disabled).toBe(false);
  });
});
