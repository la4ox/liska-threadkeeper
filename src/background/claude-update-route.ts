import {
  CHECK_CLAUDE_UPDATES,
  readUpdateCheck,
  updateReceipt,
} from '../lib/claude-update-check-contract';
import {
  exactPopup,
  replyChannel,
  type CollectionServices,
  type Send,
} from './catalog-popup-channel';
import { checkClaudeUpdates } from './claude-update-check';
import { snapshotUpdateReply, type UpdateReply } from '../lib/claude-candidate-contract';
import { workerOffers } from './claude-candidate-witness';

export function routeClaudeUpdateCheck(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  services: CollectionServices
) {
  if (entry?.value !== CHECK_CLAUDE_UPDATES) return;
  const channel = replyChannel<UpdateReply>(send, snapshotUpdateReply, updateReceipt);
  if (!exactPopup(sender)) return channel.reject('invalid-sender');
  const request = readUpdateCheck(message, entry);
  if (!request) return channel.reject('invalid-message');
  const offer = workerOffers.begin(sender.documentId, request.slotId, request.source, chrome);
  return channel.run(
    checkClaudeUpdates({
      ...services,
      source: request.source,
      slotId: request.slotId,
      stageCandidate: offer.stage,
    }).then(
      receipt => {
        const handle = offer.finish(receipt.code === 'compared');
        return handle ? { receipt, handle, available: true as const } : receipt;
      },
      () => {
        offer.finish(false);
        return updateReceipt('result-invalid');
      }
    )
  );
}
