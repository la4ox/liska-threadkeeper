import {
  CREATE_LOCAL_SLOT,
  LIST_LOCAL_SLOTS,
  RENAME_LOCAL_SLOT,
  localSlotInventory,
  localSlotMutation,
  snapshotLocalSlotInventory,
  snapshotLocalSlotMutation,
  snapshotLocalSlotRequest,
  type LocalSlotMutation,
  type LocalSlotMutationResult,
} from '../lib/chatgpt-local-slot-contract';
import { runLocalSlotRequest } from '../chatgpt-local-slots/registry';
import { exactPopup, replyChannel, type Send } from './catalog-popup-channel';
import { tryAcquireChatGptLocalMutationFlight } from './chatgpt-local-mutation-flight';

async function mutateSlot(mutation: LocalSlotMutation): Promise<LocalSlotMutationResult> {
  if (mutation.action !== RENAME_LOCAL_SLOT) return runLocalSlotRequest(mutation);
  const release = tryAcquireChatGptLocalMutationFlight();
  if (!release) return localSlotMutation('unavailable');
  let result: LocalSlotMutationResult | undefined;
  try {
    result = await runLocalSlotRequest(mutation, undefined, undefined, release);
    return result;
  } finally {
    // Unknown reply is not a terminal event. A late commit must still exclude sibling mutations.
    if (result?.code !== 'outcome-unknown') release();
  }
}

/** These actions are handled before generic settings/export message processing. */
export function routeChatGptLocalSlots(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send
): boolean | undefined {
  if (entry?.value === LIST_LOCAL_SLOTS) {
    const channel = replyChannel(send, snapshotLocalSlotInventory, localSlotInventory);
    if (!exactPopup(sender)) return channel.reject('invalid-sender');
    const request = snapshotLocalSlotRequest(message, entry);
    if (request?.action !== LIST_LOCAL_SLOTS) return channel.reject('invalid-message');
    return channel.run(runLocalSlotRequest(request));
  }
  if (entry?.value === CREATE_LOCAL_SLOT || entry?.value === RENAME_LOCAL_SLOT) {
    const allowed = exactPopup(sender);
    const request = allowed ? snapshotLocalSlotRequest(message, entry) : undefined;
    const mutation = request?.action === LIST_LOCAL_SLOTS ? undefined : request;
    const channel = replyChannel<LocalSlotMutationResult>(
      send,
      raw => snapshotLocalSlotMutation(raw, mutation),
      localSlotMutation
    );
    if (!allowed) return channel.reject('invalid-sender');
    if (!mutation) return channel.reject('invalid-message');
    return channel.run(mutateSlot(mutation));
  }
}
