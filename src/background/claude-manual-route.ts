import {
  MANUAL_ACTION,
  manualReceipt,
  readManualReceipt,
  readManualRequest,
} from '../lib/claude-manual-contract';
import { getSettingsOrThrow } from '../lib/storage';
import {
  exactPopup,
  replyChannel,
  type CollectionServices,
  type Send,
} from './catalog-popup-channel';
import { runManualBaseline } from './claude-manual-run';
import { writeManualArtifact } from './claude-manual-writer';

export function routeClaudeManual(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  services: CollectionServices
) {
  if (entry?.value !== MANUAL_ACTION) return;
  const channel = replyChannel(send, readManualReceipt, () => manualReceipt('stopped'));
  if (!exactPopup(sender)) return channel.reject('invalid-sender');
  const request = readManualRequest(message);
  if (!request) return channel.reject('invalid-message');
  return channel.run(
    runManualBaseline(request, {
      operations: services.operations,
      permitted: services.permitted,
      popupActive: async () => {
        const { documentId } = sender;
        if (!documentId || typeof chrome.runtime.getContexts !== 'function') return false;
        const contexts = await chrome.runtime.getContexts({
          contextTypes: [chrome.runtime.ContextType.POPUP],
          documentIds: [documentId],
        });
        return (
          contexts.length === 1 &&
          contexts[0].documentId === documentId &&
          contexts[0].contextType === 'POPUP' &&
          contexts[0].windowId === request.source.windowId &&
          contexts[0].documentUrl === chrome.runtime.getURL('src/popup/index.html')
        );
      },
      factory: globalThis.indexedDB,
      browser: chrome,
      hosts: destination =>
        chrome.permissions.contains({
          origins: [
            'https://claude.ai/*',
            ...(destination ? [new URL(destination).protocol + '//127.0.0.1/*'] : []),
          ],
        }),
      settings: getSettingsOrThrow,
      write: writeManualArtifact,
      send: (tabId, documentId, msg) => chrome.tabs.sendMessage(tabId, msg, { documentId }),
    })
  );
}
