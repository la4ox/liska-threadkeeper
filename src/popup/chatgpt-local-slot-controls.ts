import { ChatGptLocalSlots } from './chatgpt-local-slots';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`[G2O Popup] Missing element: #${id}`);
  return found as T;
}

/** Settings manages local slot labels; associations live only in Backup Center. */
export function setupChatGptLocalSlotControls(): void {
  const slots = new ChatGptLocalSlots({
    slot: element<HTMLSelectElement>('chatgptLocalSlot'),
    editor: element<HTMLElement>('chatgptLocalSlotEditor'),
    label: element<HTMLInputElement>('chatgptLocalSlotLabel'),
    create: element<HTMLButtonElement>('chatgptLocalSlotCreate'),
    rename: element<HTMLButtonElement>('chatgptLocalSlotRename'),
    refresh: element<HTMLButtonElement>('chatgptLocalSlotRefresh'),
    status: element<HTMLElement>('chatgptLocalSlotStatus'),
  });
  slots.setup();
  // Its read failure or delayed reply cannot hold the Claude or general Settings gates.
  void slots.refresh();
}
