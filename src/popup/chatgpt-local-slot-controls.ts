import { ChatGptLocalScopeBinding } from './chatgpt-local-scope-binding';
import { ChatGptLocalSlots } from './chatgpt-local-slots';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`[G2O Popup] Missing element: #${id}`);
  return found as T;
}

/** Wire the label-only slot picker to its separate private-association controls. */
export function setupChatGptLocalSlotControls(): void {
  const binding = new ChatGptLocalScopeBinding({
    panel: element<HTMLElement>('chatgptLocalScopeBinding'),
    inspect: element<HTMLButtonElement>('chatgptLocalScopeBindingInspect'),
    acknowledgement: element<HTMLInputElement>('chatgptLocalScopeBindingAcknowledgement'),
    prepare: element<HTMLButtonElement>('chatgptLocalScopeBindingPrepare'),
    retain: element<HTMLButtonElement>('chatgptLocalScopeBindingRetain'),
    forget: element<HTMLButtonElement>('chatgptLocalScopeBindingForget'),
    status: element<HTMLElement>('chatgptLocalScopeBindingStatus'),
  });
  binding.setup();
  const observation = element<HTMLButtonElement>('startChatGptInteractiveRequestScopeBtn');
  observation.addEventListener(
    'click',
    event => {
      if (event.isTrusted && !observation.disabled) binding.invalidateObservation();
    },
    { capture: true }
  );
  const slots = new ChatGptLocalSlots(
    {
      slot: element<HTMLSelectElement>('chatgptLocalSlot'),
      editor: element<HTMLElement>('chatgptLocalSlotEditor'),
      label: element<HTMLInputElement>('chatgptLocalSlotLabel'),
      create: element<HTMLButtonElement>('chatgptLocalSlotCreate'),
      rename: element<HTMLButtonElement>('chatgptLocalSlotRename'),
      refresh: element<HTMLButtonElement>('chatgptLocalSlotRefresh'),
      status: element<HTMLElement>('chatgptLocalSlotStatus'),
    },
    undefined,
    slot => binding.select(slot && { slotId: slot.slotId, expectedRevision: slot.revision })
  );
  slots.setup();
  // Its read failure or delayed reply cannot hold the Claude or general Settings gates.
  void slots.refresh();
}
