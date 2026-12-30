import { inspectSlotProgress } from '../claude-manual-attempt/progress';
import {
  CLAUDE_PROGRESS_ACTION,
  progressStopped,
  readProgressReceipt,
  readProgressSlot,
  type ProgressReceipt,
} from '../lib/claude-slot-progress-contract';
import { getSettingsOrThrow } from '../lib/storage';
import { exactPopup, replyChannel, type Send } from './catalog-popup-channel';

let checking = false;

async function inspect(slotId: string, operations: ReadonlySet<number>): Promise<ProgressReceipt> {
  if (checking || operations.size) return progressStopped('busy');
  checking = true;
  try {
    const result = await inspectSlotProgress(slotId, {
      factory: globalThis.indexedDB,
      settings: getSettingsOrThrow,
    });
    return operations.size ? progressStopped('busy') : result;
  } finally {
    checking = false;
  }
}

/** Separate from Inspect/Start: no tab lookup, generation, grant or dispatch. */
export function routeClaudeSlotProgress(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  operations: ReadonlySet<number>
) {
  if (entry?.value !== CLAUDE_PROGRESS_ACTION) return;
  const channel = replyChannel(send, readProgressReceipt, code =>
    progressStopped(
      code === 'invalid-sender'
        ? code
        : code === 'invalid-message'
          ? 'invalid-request'
          : 'unavailable'
    )
  );
  if (!exactPopup(sender)) return channel.reject('invalid-sender');
  const slot = readProgressSlot(message, entry);
  if (!slot) return channel.reject('invalid-message');
  return channel.run(inspect(slot, operations));
}
