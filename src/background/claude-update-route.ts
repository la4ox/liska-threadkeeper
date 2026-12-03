import {
  CHECK_CLAUDE_UPDATES,
  readUpdateCheck,
  snapshotUpdateReceipt,
  updateReceipt,
} from '../lib/claude-update-check-contract';
import {
  exactPopup,
  replyChannel,
  type CollectionServices,
  type Send,
} from './catalog-popup-channel';
import { checkClaudeUpdates } from './claude-update-check';

export function routeClaudeUpdateCheck(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  services: CollectionServices
) {
  if (entry?.value !== CHECK_CLAUDE_UPDATES) return;
  const channel = replyChannel(send, snapshotUpdateReceipt, updateReceipt);
  if (!exactPopup(sender)) return channel.reject('invalid-sender');
  const request = readUpdateCheck(message, entry);
  if (!request) return channel.reject('invalid-message');
  return channel.run(
    checkClaudeUpdates({ ...services, source: request.source, slotId: request.slotId })
  );
}
