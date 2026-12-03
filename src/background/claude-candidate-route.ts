import {
  candidateReceipt,
  readCandidateRequest,
  RECORD_CLAUDE_CANDIDATE,
  snapshotCandidateReceipt,
} from '../lib/claude-candidate-contract';
import {
  exactPopup,
  replyChannel,
  type CollectionServices,
  type Send,
} from './catalog-popup-channel';
import { workerOffers } from './claude-candidate-witness';
import { recordClaudeCandidate } from './claude-candidate-save';

export function routeClaudeCandidate(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  services: CollectionServices
) {
  if (entry?.value !== RECORD_CLAUDE_CANDIDATE) return;
  const channel = replyChannel(send, snapshotCandidateReceipt, candidateReceipt);
  if (!exactPopup(sender)) return channel.reject('invalid-sender');
  const request = readCandidateRequest(message, entry);
  if (!request) return channel.reject('invalid-message');
  return channel.run(recordClaudeCandidate(request, sender.documentId, workerOffers, services));
}
