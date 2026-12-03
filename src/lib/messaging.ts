/**
 * Chrome Runtime Messaging utility
 * Promise-based wrapper for chrome.runtime.sendMessage
 */

import type { ChatGptCaptureResponse } from './chatgpt-capture-contract';
import { takePreparedRuntimeMessage } from './export-operation-scope';
import type { ChatGptOpaqueProbeResponse } from './chatgpt-opaque-probe-contract';
import type { ChatGptScopeSchemaResult } from './chatgpt-scope-schema-contract';
import type { ChatGptRequestGrammarResult } from './chatgpt-request-grammar-contract';
import type { InteractiveGrammarView } from './chatgpt-interactive-grammar-contract';
import type { HeaderNamesView } from './chatgpt-interactive-header-names-contract';
import type { RequestScopeView } from './chatgpt-interactive-request-scope-contract';
import type { ChatGptOpaqueReplayResponse } from './chatgpt-opaque-replay-contract';
import type { ChatGptOpaqueResolverResponse } from './chatgpt-opaque-resolver-contract';
import type { ChatGptActiveResolverResponse } from './chatgpt-active-resolver-contract';
import type { ChatGptActiveAssetResponse } from './chatgpt-active-asset-contract';
import type { ChatGptInterpreterResolverResponse } from './chatgpt-interpreter-resolver-contract';
import type { DotsSchemaProbeResponse } from './dots-schema-probe-contract';
import type {
  ExtensionMessage,
  ContentScriptSettings,
  MultiOutputResponse,
  SettingsSaveResponse,
  OutputOptionsUpdateResponse,
  BinaryStageResponse,
  ArchiveStageReadResponse,
  ArchiveStageResponse,
} from './types';

/** User-friendly message for extension context invalidation */
const CONTEXT_INVALIDATED_MESSAGE = 'Extension context invalidated. Please reload the page.';

/**
 * Message response type mapping
 */
interface MessageResponseMap {
  getSettings: ContentScriptSettings;
  saveSettings: SettingsSaveResponse;
  testConnection: { success: boolean; error?: string };
  probeDotsSchema: DotsSchemaProbeResponse;
  probeChatGptScopeSchema: ChatGptScopeSchemaResult;
  probeChatGptRequestGrammar: ChatGptRequestGrammarResult;
  startChatGptInteractiveGrammar: InteractiveGrammarView;
  readChatGptInteractiveGrammar: InteractiveGrammarView;
  startChatGptInteractiveHeaderNames: HeaderNamesView;
  readChatGptInteractiveHeaderNames: HeaderNamesView;
  startChatGptInteractiveRequestScope: RequestScopeView;
  readChatGptInteractiveRequestScope: RequestScopeView;
  listAccountCatalogSlots: import('./account-slot-contract').SlotInventory;
  adoptLegacyClaudeCatalog: import('./account-slot-contract').AdoptionReceipt;
  collectClaudeAccountCatalog: import('./claude-account-collector-contract').CollectorSummary;
  checkClaudeUpdates: import('./claude-candidate-contract').UpdateReply;
  recordClaudeCandidateOnly: ReturnType<
    typeof import('./claude-candidate-contract').candidateReceipt
  >;
  saveToOutputs: MultiOutputResponse;
  persistArchiveCompanion: MultiOutputResponse;
  persistDerivedHtmlPresentation: MultiOutputResponse;
  persistDerivedTextPresentation: MultiOutputResponse;
  beginStagedArchiveArtifact: ArchiveStageResponse;
  appendStagedArchiveArtifact: ArchiveStageResponse;
  sealStagedArchiveArtifact: ArchiveStageResponse;
  readStagedArchiveArtifact: ArchiveStageReadResponse;
  commitStagedArchiveCompanion: MultiOutputResponse;
  abortStagedArchiveArtifact: ArchiveStageResponse;
  updateOutputOptions: OutputOptionsUpdateResponse;
  captureChatGptConversation: ChatGptCaptureResponse;
  probeChatGptOpaqueRequest: ChatGptOpaqueProbeResponse;
  captureChatGptConversationViaOpaqueReplay: ChatGptOpaqueReplayResponse;
  observeChatGptAssetResolversViaOpaqueSource: ChatGptOpaqueResolverResponse;
  probeChatGptActiveAssetResolvers: ChatGptActiveResolverResponse;
  resolveChatGptActiveAsset: ChatGptActiveAssetResponse;
  resolveChatGptInterpreterAssets: ChatGptInterpreterResolverResponse;
  beginStagedBinaryAsset: BinaryStageResponse;
  appendStagedBinaryAsset: BinaryStageResponse;
  commitStagedBinaryAsset: MultiOutputResponse;
  abortStagedBinaryAsset: BinaryStageResponse;
}

/**
 * Type-safe message sending
 *
 * Design Decision: Runtime validation is intentionally omitted here because:
 * 1. Messages originate from and are handled within the same extension
 * 2. The background service worker (src/background/service-worker.ts) performs
 *    comprehensive validation via validateMessageContent() before processing
 * 3. Adding redundant validation would impact performance without security benefit
 *
 * The type assertion below is safe under these controlled conditions.
 */
/**
 * Check if the extension context is still valid.
 * After extension reload/update, content scripts survive but chrome.runtime.id
 * becomes undefined and API calls throw synchronously.
 */
function isExtensionContextValid(): boolean {
  try {
    return !!chrome.runtime?.id;
  } catch {
    return false;
  }
}

export function sendMessage<K extends keyof MessageResponseMap>(
  message: ExtensionMessage & { action: K }
): Promise<MessageResponseMap[K]> {
  return new Promise((resolve, reject) => {
    try {
      const prepared = takePreparedRuntimeMessage(message);
      chrome.runtime.sendMessage(prepared, response => {
        // Guard against context invalidation during in-flight message
        if (!isExtensionContextValid()) {
          reject(new Error(CONTEXT_INVALIDATED_MESSAGE));
          return;
        }
        if (chrome.runtime.lastError) {
          const errorMsg = chrome.runtime.lastError.message ?? 'Unknown error';
          const isContextError = errorMsg.includes('Extension context invalidated');
          reject(new Error(isContextError ? CONTEXT_INVALIDATED_MESSAGE : errorMsg));
          return;
        }
        // Type assertion is safe: background validates all messages before responding
        // See: src/background/service-worker.ts validateMessageContent()
        resolve(response as MessageResponseMap[K]);
      });
    } catch (error) {
      // chrome.runtime.sendMessage() can throw synchronously when context is invalidated
      const message = error instanceof Error ? error.message : String(error);
      const isContextError = message.includes('Extension context invalidated');
      reject(new Error(isContextError ? CONTEXT_INVALIDATED_MESSAGE : message));
    }
  });
}
