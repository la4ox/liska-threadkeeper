import { collectClaudeAccountCatalog } from './claude-account-collector';
import {
  exactPopup,
  replyChannel,
  type CollectionServices,
  type Send,
} from './catalog-popup-channel';
import { listPickerSlots, copyLegacySlot } from './account-slot-actions';
import {
  snapshotSlotRequest,
  snapshotSlotInventory,
  snapshotAdoptionReceipt,
  slotInventory,
  adoptionReceipt,
} from '../lib/account-slot-contract';
import {
  collectorSummary,
  snapshotCollectorSummary,
  snapshotCollectorMessage,
} from '../lib/claude-account-collector-contract';

/** Inspect the original envelope before ordinary generation stripping. Undefined means no catalog route. */
export function routeAccountCatalogMessage(
  message: unknown,
  entry: PropertyDescriptor | undefined,
  sender: chrome.runtime.MessageSender,
  send: Send,
  services: CollectionServices
): boolean | undefined {
  if (!entry) return;
  switch (entry.value) {
    case 'collectClaudeAccountCatalog': {
      const channel = replyChannel(send, snapshotCollectorSummary, collectorSummary);
      if (!exactPopup(sender)) return channel.reject('invalid-sender');
      const request = snapshotCollectorMessage(message, entry);
      if (!request) return channel.reject('invalid-message');
      return channel.run(
        collectClaudeAccountCatalog({ ...services, source: request.source, slot: request.slot })
      );
    }
    case 'listAccountCatalogSlots': {
      const channel = replyChannel(send, snapshotSlotInventory, slotInventory);
      if (!exactPopup(sender)) return channel.reject('invalid-sender');
      if (snapshotSlotRequest(message, entry)?.action !== 'listAccountCatalogSlots')
        return channel.reject('invalid-message');
      return channel.run(listPickerSlots());
    }
    case 'adoptLegacyClaudeCatalog': {
      const channel = replyChannel(send, snapshotAdoptionReceipt, adoptionReceipt);
      if (!exactPopup(sender)) return channel.reject('invalid-sender');
      const request = snapshotSlotRequest(message, entry);
      if (request?.action !== 'adoptLegacyClaudeCatalog') return channel.reject('invalid-message');
      return channel.run(copyLegacySlot(request.slot));
    }
  }
}
