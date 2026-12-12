import {
  isScopeBindingAction,
  scopeBindingResult,
  snapshotScopeBindingRequest,
  snapshotScopeBindingResult,
} from '../lib/chatgpt-local-scope-binding-contract';
import { exactPopup, replyChannel, type Send } from './catalog-popup-channel';
import { runScopeBindingRequest } from './chatgpt-local-scope-binding';

/** Match only the original own action descriptor before generic message processing. */
export function routeChatGptLocalScopeBinding(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send
): boolean | undefined {
  if (!entry || !isScopeBindingAction(entry.value)) return;
  const action = entry.value;
  const channel = replyChannel(
    send,
    raw => snapshotScopeBindingResult(raw, action),
    scopeBindingResult
  );
  if (!exactPopup(sender)) return channel.reject('invalid-sender');
  const request = snapshotScopeBindingRequest(message, entry);
  if (!request) return channel.reject('invalid-message');
  return channel.run(runScopeBindingRequest(request, sender.documentId));
}
