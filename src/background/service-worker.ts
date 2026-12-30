/**
 * Background Service Worker
 * Handles HTTP communication with Obsidian REST API
 */

import { routeAccountCatalogMessage } from './account-catalog-routes';
import { routeChatGptLocalSlots } from './chatgpt-local-slots-route';
import { routeChatGptLocalScopeBinding } from './chatgpt-local-scope-binding-route';
import { routeBackupCenter } from './backup-center-route';
import { routeClaudeUpdateCheck } from './claude-update-route';
import { routeClaudeCandidate } from './claude-candidate-route';
import { routeClaudeManual } from './claude-manual-route';
import { routeClaudeSlotProgress } from './claude-slot-progress-route';
import { routeClaudeOwnerRecovery } from './claude-owner-recovery-route';
import { routeChatGptScopeRecovery } from './chatgpt-scope-recovery-route';
import { routeManualTransport } from './claude-manual-transport';
import { routeSlotPreview } from './slot-preview-route';
import { ExportOperationController } from './export-operation-controller';
import { TextPreviewController } from './text-preview-controller';
import {
  EXPORT_CONTROL_ACTIONS,
  isExportAction,
  isExportToken,
  type ExportControlMessage,
} from '../lib/export-operation-contract';
import { getErrorMessage } from '../lib/error-utils';
import { getSettings, migrateSettings, saveSettings } from '../lib/storage';
import {
  validateChatGptCaptureSender,
  validateChatGptStandardConversationSender,
  validateArchiveStageSender,
  validateClaudeArchiveStageAbortSender,
  validateDeepSeekArchiveStageAbortSender,
  validateMessageContent,
  validateSender,
  validateStagedBinaryAssetSender,
} from './validation';
import { deriveChatGptCaptureTarget, type ChatGptCaptureTarget } from './chatgpt-route-target';
import { handleTestConnection } from './obsidian-handlers';
import {
  handleMultiOutput,
  handlePersistArchiveCompanion,
  handlePersistDerivedHtmlPresentation,
  handlePersistDerivedTextPresentation,
  handlePersistDerivedBranchHtmlPresentation,
} from './output-handlers';
import { handleStagedBinaryAssetMessage } from './binary-asset-handlers';
import { handleArchiveStageMessage } from './archive-stage-handlers';
import { startStagedBinaryDownloadRecovery } from './binary-download-recovery';
import { startArchiveStageDownloadRecovery } from './archive-stage-download-recovery';
import { handleFetchImage } from './image-fetch';
import {
  CHATGPT_CAPTURE_ENDPOINT,
  createChatGptCaptureFailure,
  isChatGptCaptureResponse,
} from '../lib/chatgpt-capture-contract';
import {
  createChatGptOpaqueProbeResult,
  isChatGptOpaqueProbeResponse,
} from '../lib/chatgpt-opaque-probe-contract';
import {
  createChatGptOpaqueReplayFailure,
  isChatGptOpaqueReplayArtifact,
  isChatGptOpaqueReplayResponse,
} from '../lib/chatgpt-opaque-replay-contract';
import {
  createChatGptOpaqueResolverFailure,
  isChatGptOpaqueResolverResponse,
} from '../lib/chatgpt-opaque-resolver-contract';
import {
  createChatGptActiveResolverFailure,
  isChatGptActiveResolverResponse,
} from '../lib/chatgpt-active-resolver-contract';
import {
  createChatGptInterpreterResolverFailure,
  isChatGptInterpreterResolverResponse,
} from '../lib/chatgpt-interpreter-resolver-contract';
import { captureChatGptInTemporaryTab, ChatGptTemporaryCaptureError } from './chatgpt-capture';
import { probeChatGptOpaqueRequest } from './chatgpt-opaque-probe';
import { captureChatGptConversationViaOpaqueReplay } from './chatgpt-opaque-replay';
import { observeChatGptAssetResolversViaOpaqueSource } from './chatgpt-opaque-resolver';
import {
  activeAssetFailure,
  isBoundChatGptActiveAssetResponse,
  type ChatGptActiveAssetPlanItem,
} from '../lib/chatgpt-active-asset-contract';
import {
  probeChatGptActiveAssetResolvers,
  resolveChatGptActiveAsset,
} from './chatgpt-active-resolver';
import { resolveChatGptInterpreterAssets } from './chatgpt-interpreter-resolver';
import type {
  ExtensionMessage,
  ContentScriptSettings,
  ExtensionSettings,
  MultiOutputResponse,
  OutputOptions,
} from '../lib/types';
import { serializeSyncSettingsSnapshot } from '../lib/sync-settings-snapshot';
import { snapshotPersistDerivedBranchHtmlMessage } from './derived-branch-html-validation';
import { buildDerivedBranchHtmlPersistResponse } from '../lib/derived-branch-persistence-contract';
import {
  createDotsSchemaProbeFailure,
  isDotsSchemaProbeResponse,
} from '../lib/dots-schema-probe-contract';
import { isAuthorizedDotsSchemaProbeSender, probeDotsSchemaInActiveTab } from './dots-schema-probe';
import { routeChatGptScopeSchema } from './chatgpt-scope-schema-route';
import { routeChatGptRequestGrammar } from './chatgpt-request-grammar-route';
import { routeChatGptInteractiveGrammar } from './chatgpt-interactive-grammar-route';
import { routeChatGptInteractiveHeaderNames } from './chatgpt-interactive-header-names-route';
import { routeChatGptInteractiveRequestScope } from './chatgpt-interactive-request-scope-route';
import {
  isAuthorizedClaudeListProbeSender,
  probeClaudeListsInActiveTab,
} from './claude-list-probe';
import {
  createClaudeListProbeFailure,
  isClaudeListProbeResponse,
} from '../lib/claude-list-probe-contract';
import {
  TEXT_PREVIEW_CAPTURE_ACTIONS,
  TEXT_PREVIEW_CONTROL_ACTIONS,
  isTextPreviewToken,
} from '../lib/text-preview-contract';

/** Latest popup destination intent while chrome.storage.sync is committing. */
let outputOptionsOverride: OutputOptions | undefined;
let outputOptionsUpdateSequence = 0;
let exportSettingsRevision = 0;
const REPLAY_STAGE_CLEANUP_TIMEOUT_MS = 500;
async function effectiveSettings(): Promise<ExtensionSettings> {
  const settings = await getSettings();
  return outputOptionsOverride
    ? { ...settings, outputOptions: { ...outputOptionsOverride } }
    : settings;
}
const exportOperations = new ExportOperationController({
  chrome,
  settings: effectiveSettings,
  revision: () => exportSettingsRevision,
});
const textPreviews = new TextPreviewController({
  chrome,
  settings: effectiveSettings,
  revision: () => exportSettingsRevision,
  isUi: sender => exportOperations.isUi(sender),
  uiSource: sender => exportOperations.uiSource(sender),
  reserveSource: tabId => exportOperations.reservePreviewSource(tabId),
  releaseSource: tabId => exportOperations.releasePreviewSource(tabId),
  abortStage: async (source, stageId) => {
    const response = await handleArchiveStageMessage({
      action: 'abortStagedArchiveArtifact',
      source,
      stageId,
    });
    return 'success' in response && response.success === true;
  },
});
chrome.storage.onChanged?.addListener((changes, area) => {
  if ((area === 'sync' && changes.settings) || (area === 'local' && changes.secureSettings)) {
    exportSettingsRevision += 1;
    void exportOperations.settingsChanged().catch(() => undefined);
  }
});
chrome.tabs.onRemoved?.addListener(tabId => {
  void exportOperations.tabRemoved(tabId);
  void textPreviews.tabRemoved(tabId);
});
chrome.tabs.onUpdated?.addListener((tabId, change) => {
  void exportOperations.tabChanged(tabId, change);
  void textPreviews.tabChanged(tabId, change);
});

type DurableOutputMessage = Extract<
  ExtensionMessage,
  {
    action:
      | 'saveToOutputs'
      | 'persistArchiveCompanion'
      | 'persistDerivedHtmlPresentation'
      | 'persistDerivedTextPresentation'
      | 'commitStagedArchiveCompanion'
      | 'commitStagedBinaryAsset';
  }
>;

function settingsChangedOutputResponse(
  message: DurableOutputMessage,
  cleanupWarning?: string
): MultiOutputResponse {
  return {
    results: message.outputs.map(destination => ({
      destination,
      success: false,
      error: 'settings-changed',
      ...(message.action !== 'saveToOutputs' &&
        message.reportDurableWriteOutcome === true && {
          writeOutcome: {
            state: 'not-dispatched' as const,
            ...(cleanupWarning && { cleanupDeferred: true as const }),
          },
        }),
      ...(destination === 'file' &&
      message.action === 'saveToOutputs' &&
      message.strictFileDownload === true
        ? { strictFileOutcome: 'confirmed-failure' as const }
        : {}),
      ...(cleanupWarning && { warning: cleanupWarning }),
    })),
    allSuccessful: false,
    anySuccessful: false,
  };
}

/** Reject before dispatch in each existing closed response protocol. */
function unauthorizedOperationResponse(message: ExtensionMessage): unknown {
  if (message.action === 'persistDerivedBranchHtmlPresentation') {
    return buildDerivedBranchHtmlPersistResponse(
      { state: 'not-dispatched' },
      { state: 'not-dispatched' }
    );
  }
  if ('outputs' in message) {
    const response = settingsChangedOutputResponse(message);
    for (const result of response.results) result.error = 'export-authorization-expired';
    return response;
  }
  return chatGptBridgeFailureOr(message, { success: false, error: 'Unauthorized' });
}

async function rejectUnauthorizedOperation(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender,
  settings: ExtensionSettings,
  exportOperationId?: string
): Promise<unknown> {
  if (
    (message.action === 'commitStagedArchiveCompanion' ||
      message.action === 'commitStagedBinaryAsset') &&
    (await exportOperations.takeStageForCleanup({ ...message, exportOperationId }, sender))
  ) {
    return rejectChangedSettings(message, settings);
  }
  return unauthorizedOperationResponse(message);
}

async function dispatchOwnedStageCommit(
  message: Extract<
    ExtensionMessage,
    { action: 'commitStagedArchiveCompanion' | 'commitStagedBinaryAsset' }
  >,
  sender: chrome.runtime.MessageSender,
  settings: ExtensionSettings,
  exportOperationId?: string
): Promise<unknown> {
  const admission = await exportOperations.dispatchStageCommit<unknown>(
    { ...message, exportOperationId },
    sender,
    () =>
      message.action === 'commitStagedArchiveCompanion'
        ? handleArchiveStageMessage(message, settings)
        : handleStagedBinaryAssetMessage(message, settings)
  );
  return admission.dispatched
    ? admission.result
    : admission.cleanupOwned
      ? rejectChangedSettings(message, settings)
      : unauthorizedOperationResponse(message);
}

/** Only validated, sender-bound commits reach this exact temporary-stage abort. */
async function rejectChangedSettings(
  message: DurableOutputMessage,
  settings: ExtensionSettings
): Promise<MultiOutputResponse> {
  let cleanupWarning: string | undefined;
  if (message.action === 'commitStagedArchiveCompanion') {
    const aborted = await handleArchiveStageMessage({
      action: 'abortStagedArchiveArtifact',
      source: message.source,
      stageId: message.artifact.stageId,
    }).catch(() => undefined);
    if (!aborted || !('success' in aborted) || !aborted.success) {
      cleanupWarning = 'archive-stage-cleanup-deferred';
    }
  }
  if (message.action === 'commitStagedBinaryAsset') {
    const aborted = await handleStagedBinaryAssetMessage(
      { action: 'abortStagedBinaryAsset', source: message.source, stageId: message.stageId },
      settings
    ).catch(() => undefined);
    if (!aborted || !('success' in aborted) || !aborted.success) {
      cleanupWarning = 'binary-stage-cleanup-deferred';
    }
  }
  return settingsChangedOutputResponse(message, cleanupWarning);
}

// Register durable Downloads recovery before any awaited startup work. A fresh
// MV3 worker must observe terminal deltas and browser-startup reconciliation.
startStagedBinaryDownloadRecovery();
startArchiveStageDownloadRecovery();

// Run settings migration on service worker startup (C-01)
// Note: top-level await not available in service workers, use .catch() for error handling
migrateSettings().catch(() => {
  console.warn('[G2O Background] Settings migration deferred');
});

function dispatchMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void,
  branchHtmlAdmitted: boolean,
  exportOperationId?: string,
  textPreviewCaptureId?: string
): void {
  handleMessage(message, sender, branchHtmlAdmitted, exportOperationId, textPreviewCaptureId)
    .then(async response => {
      if (textPreviewCaptureId && TEXT_PREVIEW_CAPTURE_ACTIONS.has(message.action)) {
        await textPreviews.recordCaptureResult(textPreviewCaptureId, response, message, sender);
      } else if (isExportAction(message.action)) {
        await exportOperations.recordResult(exportOperationId, response, message, sender);
      }
      try {
        sendResponse(response);
      } catch {
        /* sender disconnected */
      }
    })
    .catch(error => {
      console.error('[G2O Background] Error handling message:', error);
      try {
        sendResponse({ success: false, error: getErrorMessage(error) });
      } catch {
        /* sender disconnected */
      }
    });
}

const claudeListOperations = new Set<number>();

const catalogServices = { operations: claudeListOperations, permitted: hasScriptingPermission };

function rejectedMessageResponse(message: unknown, reason: 'sender' | 'message'): unknown {
  if (hasOwnDataProperty(message, 'action', 'probeDotsSchema')) {
    return createDotsSchemaProbeFailure(reason === 'sender' ? 'invalid-sender' : 'invalid-message');
  }
  if (hasOwnDataProperty(message, 'action', 'probeClaudeLists')) {
    return createClaudeListProbeFailure(reason === 'sender' ? 'invalid-sender' : 'invalid-message');
  }
  return chatGptBridgeFailureOr(message, {
    success: false,
    error: reason === 'sender' ? 'Unauthorized' : 'Invalid message content',
  });
}

function detachTransportGenerations(message: object, entryAction: PropertyDescriptor | undefined) {
  const descriptors: PropertyDescriptorMap = Object.create(null);
  for (const key of Reflect.ownKeys(message)) {
    if (key === 'exportOperationId' || key === 'textPreviewCaptureId') continue;
    const descriptor =
      key === 'action' ? entryAction : Object.getOwnPropertyDescriptor(message, key);
    if (descriptor) descriptors[key] = descriptor;
  }
  return Object.create(Object.getPrototypeOf(message), descriptors) as object;
}

/**
 * Handle incoming messages from content script and popup
 */
/* eslint-disable max-lines-per-function -- Keep branch detachment visible at the same boundary as every sender check. */
chrome.runtime.onMessage.addListener(
  (
    message: unknown,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void
  ) => {
    // Entry admission for these closed routes shares one own action descriptor.
    // Collectors must see the original envelope, including any invalid extra fields.
    const entryAction = readOwnPropertyDescriptor(message, 'action');
    const recovery = routeClaudeOwnerRecovery(
      message,
      entryAction,
      sender,
      sendResponse,
      claudeListOperations
    );
    if (recovery !== undefined) return recovery;
    const scopeRecovery = routeChatGptScopeRecovery(message, entryAction, sender, sendResponse);
    if (scopeRecovery !== undefined) return scopeRecovery;
    const manualTransport = routeManualTransport(message, entryAction, sender, sendResponse);
    if (manualTransport !== undefined) return manualTransport;
    const localSlots = routeChatGptLocalSlots(message, entryAction, sender, sendResponse);
    if (localSlots !== undefined) return localSlots;
    const scopeBinding = routeChatGptLocalScopeBinding(message, entryAction, sender, sendResponse);
    if (scopeBinding !== undefined) return scopeBinding;
    const backupCenter = routeBackupCenter(
      message,
      entryAction,
      sender,
      sendResponse,
      hasScriptingPermission
    );
    if (backupCenter !== undefined) return backupCenter;
    const slotPreview = routeSlotPreview(message, entryAction, sender, sendResponse);
    if (slotPreview !== undefined) return slotPreview;
    if (entryAction?.value === 'probeChatGptScopeSchema') {
      return routeChatGptScopeSchema(message, sender, sendResponse, hasScriptingPermission);
    }
    if (entryAction?.value === 'probeChatGptRequestGrammar') {
      return routeChatGptRequestGrammar(message, sender, sendResponse, hasScriptingPermission);
    }
    if (
      entryAction?.value === 'startChatGptInteractiveGrammar' ||
      entryAction?.value === 'readChatGptInteractiveGrammar'
    ) {
      return routeChatGptInteractiveGrammar(
        entryAction.value,
        message,
        sender,
        sendResponse,
        hasScriptingPermission
      );
    }
    if (
      entryAction?.value === 'startChatGptInteractiveHeaderNames' ||
      entryAction?.value === 'readChatGptInteractiveHeaderNames'
    ) {
      return routeChatGptInteractiveHeaderNames(
        entryAction.value,
        message,
        sender,
        sendResponse,
        hasScriptingPermission
      );
    }
    if (
      entryAction?.value === 'startChatGptInteractiveRequestScope' ||
      entryAction?.value === 'readChatGptInteractiveRequestScope'
    ) {
      return routeChatGptInteractiveRequestScope(
        entryAction.value,
        message,
        sender,
        sendResponse,
        hasScriptingPermission
      );
    }
    const progress = routeClaudeSlotProgress(
      message,
      entryAction,
      sender,
      sendResponse,
      catalogServices.operations
    );
    if (progress !== undefined) return progress;
    const manualRoute = routeClaudeManual(
      message,
      entryAction,
      sender,
      sendResponse,
      catalogServices
    );
    if (manualRoute !== undefined) return manualRoute;
    const updateRoute = routeClaudeUpdateCheck(
      message,
      entryAction,
      sender,
      sendResponse,
      catalogServices
    );
    if (updateRoute !== undefined) return updateRoute;
    const candidateRoute = routeClaudeCandidate(
      message,
      entryAction,
      sender,
      sendResponse,
      catalogServices
    );
    if (candidateRoute !== undefined) return candidateRoute;
    const catalogRoute = routeAccountCatalogMessage(
      message,
      entryAction,
      sender,
      sendResponse,
      catalogServices
    );
    if (catalogRoute !== undefined) return catalogRoute;
    let exportOperationId: string | undefined;
    let textPreviewCaptureId: string | undefined;
    try {
      // Detach the two transport-only generations before inspecting route data.
      const exportDescriptor =
        typeof message === 'object' && message !== null
          ? Object.getOwnPropertyDescriptor(message, 'exportOperationId')
          : undefined;
      const previewDescriptor =
        typeof message === 'object' && message !== null
          ? Object.getOwnPropertyDescriptor(message, 'textPreviewCaptureId')
          : undefined;
      if (exportDescriptor && previewDescriptor) throw new Error('Ambiguous generation');
      if (exportDescriptor || previewDescriptor) {
        const descriptor = exportDescriptor ?? previewDescriptor!;
        const valid = exportDescriptor
          ? isExportToken(descriptor.value)
          : isTextPreviewToken(descriptor.value);
        if (!('value' in descriptor) || !valid) throw new Error('Invalid generation');
        if (exportDescriptor) exportOperationId = descriptor.value;
        else textPreviewCaptureId = descriptor.value;
        message = detachTransportGenerations(message as object, entryAction);
      }
    } catch {
      sendResponse({ success: false, error: 'Invalid message content' });
      return false;
    }
    if (textPreviewCaptureId) {
      let action: unknown;
      try {
        action =
          typeof message === 'object' && message !== null
            ? Object.getOwnPropertyDescriptor(message, 'action')?.value
            : undefined;
      } catch {
        action = undefined;
      }
      if (typeof action !== 'string' || !TEXT_PREVIEW_CAPTURE_ACTIONS.has(action)) {
        sendResponse({ success: false, error: 'Unauthorized' });
        return false;
      }
    }
    const branchAtEntry = entryAction?.value === 'persistDerivedBranchHtmlPresentation';
    const branchSnapshot = branchAtEntry
      ? snapshotPersistDerivedBranchHtmlMessage(message, entryAction)
      : undefined;
    const branchHtmlAdmitted = branchSnapshot !== undefined;
    if (branchSnapshot) message = branchSnapshot;
    else if (
      branchAtEntry ||
      hasOwnDataProperty(message, 'action', 'persistDerivedBranchHtmlPresentation')
    ) {
      sendResponse({ success: false, error: 'Invalid message content' });
      return false;
    }
    if (typeof message === 'object' && message !== null) {
      try {
        const action = Object.getOwnPropertyDescriptor(message, 'action')?.value;
        if (typeof action === 'string' && TEXT_PREVIEW_CONTROL_ACTIONS.has(action)) {
          if (exportOperationId || textPreviewCaptureId) {
            sendResponse({ success: false, error: 'text-preview-invalid-message' });
            return false;
          }
          textPreviews
            .handle(message, sender)
            .then(sendResponse, () =>
              sendResponse({ success: false, error: 'text-preview-unavailable' })
            );
          return true;
        }
        if (typeof action === 'string' && EXPORT_CONTROL_ACTIONS.has(action)) {
          exportOperations
            .handle(
              {
                ...message,
                ...(exportOperationId ? { exportOperationId } : {}),
              } as ExportControlMessage,
              sender
            )
            .then(sendResponse, () =>
              sendResponse({ success: false, error: 'Export unavailable' })
            );
          return true;
        }
      } catch {
        sendResponse({ success: false, error: 'Invalid message content' });
        return false;
      }
    }
    // Ignore messages targeted at offscreen document
    // These are handled by the offscreen document's own listener
    if (!isChatGptBridgeMessage(message) && hasOwnDataProperty(message, 'target', 'offscreen')) {
      return false;
    }

    // Sender validation (M-02)
    if (!validateSender(sender)) {
      console.warn('[G2O Background] Rejected message from unauthorized sender');
      sendResponse(rejectedMessageResponse(message, 'sender'));
      return false;
    }

    // Message content validation (M-02)
    // A throw here would otherwise escape the listener and leave the sender
    // hanging without a response, so treat it as invalid content
    try {
      if (!validateMessageContent(message)) {
        console.warn('[G2O Background] Invalid message content');
        sendResponse(rejectedMessageResponse(message, 'message'));
        return false;
      }
    } catch (error) {
      console.warn('[G2O Background] Message validation threw:', getErrorMessage(error));
      sendResponse(rejectedMessageResponse(message, 'message'));
      return false;
    }

    if (!textPreviewCaptureId && !isAuthorizedChatGptCaptureRequest(message, sender)) {
      sendResponse(chatGptBridgeFailureOr(message, { success: false, error: 'Unauthorized' }));
      return false;
    }

    if (!isAuthorizedDotsSchemaProbeRequest(message, sender)) {
      sendResponse(createDotsSchemaProbeFailure('invalid-sender'));
      return false;
    }

    if (!isAuthorizedClaudeListProbeRequest(message, sender)) {
      sendResponse(createClaudeListProbeFailure('invalid-sender'));
      return false;
    }

    if (!isAuthorizedOutputOptionsUpdate(message, sender)) {
      sendResponse({ success: false, error: 'Unauthorized' });
      return false;
    }

    if (
      !isAuthorizedSettingsSave(message, sender) ||
      !isAuthorizedStagedBinaryAssetRequest(message, sender) ||
      !isAuthorizedArchiveCompanionRequest(message, sender) ||
      (!textPreviewCaptureId && !isAuthorizedArchiveStageRequest(message, sender))
    ) {
      sendResponse({ success: false, error: 'Unauthorized' });
      return false;
    }

    dispatchMessage(
      message,
      sender,
      sendResponse,
      branchHtmlAdmitted,
      exportOperationId,
      textPreviewCaptureId
    );
    return true; // Indicates async response
  }
);
/* eslint-enable max-lines-per-function */

/**
 * Check if sender is a content script (tab) vs extension page (popup)
 */
function isContentScriptSender(sender: chrome.runtime.MessageSender): boolean {
  return sender.tab !== undefined;
}

function readOwnPropertyDescriptor(
  message: unknown,
  property: string
): PropertyDescriptor | undefined {
  if (typeof message !== 'object' || message === null) return undefined;
  try {
    return Object.getOwnPropertyDescriptor(message, property);
  } catch {
    return undefined;
  }
}

function hasOwnDataProperty(message: unknown, property: string, expectedValue: string): boolean {
  return readOwnPropertyDescriptor(message, property)?.value === expectedValue;
}

function isChatGptBridgeMessage(message: unknown): boolean {
  return (
    hasOwnDataProperty(message, 'action', 'captureChatGptConversation') ||
    hasOwnDataProperty(message, 'action', 'probeChatGptOpaqueRequest') ||
    hasOwnDataProperty(message, 'action', 'captureChatGptConversationViaOpaqueReplay') ||
    hasOwnDataProperty(message, 'action', 'observeChatGptAssetResolversViaOpaqueSource') ||
    hasOwnDataProperty(message, 'action', 'probeChatGptActiveAssetResolvers') ||
    hasOwnDataProperty(message, 'action', 'resolveChatGptActiveAsset') ||
    hasOwnDataProperty(message, 'action', 'resolveChatGptInterpreterAssets')
  );
}

function chatGptBridgeFailureOr<T>(
  message: unknown,
  genericResponse: T
):
  | T
  | ReturnType<typeof createChatGptCaptureFailure>
  | ReturnType<typeof createChatGptOpaqueReplayFailure>
  | ReturnType<typeof createChatGptOpaqueResolverFailure>
  | ReturnType<typeof createChatGptActiveResolverFailure>
  | ReturnType<typeof createChatGptInterpreterResolverFailure>
  | { success: false; data: unknown } {
  if (hasOwnDataProperty(message, 'action', 'captureChatGptConversation')) {
    return createChatGptCaptureFailure('capture-failed');
  }
  if (hasOwnDataProperty(message, 'action', 'probeChatGptOpaqueRequest')) {
    return { success: false, data: createChatGptOpaqueProbeResult('probe-failed') };
  }
  if (hasOwnDataProperty(message, 'action', 'captureChatGptConversationViaOpaqueReplay')) {
    return createChatGptOpaqueReplayFailure('replay-result-invalid');
  }
  if (hasOwnDataProperty(message, 'action', 'observeChatGptAssetResolversViaOpaqueSource')) {
    return createChatGptOpaqueResolverFailure('observer-result-invalid');
  }
  if (hasOwnDataProperty(message, 'action', 'resolveChatGptActiveAsset'))
    return activeAssetFailure('resolver-result-invalid');
  if (hasOwnDataProperty(message, 'action', 'probeChatGptActiveAssetResolvers')) {
    return createChatGptActiveResolverFailure('resolver-result-invalid');
  }
  if (hasOwnDataProperty(message, 'action', 'resolveChatGptInterpreterAssets')) {
    return createChatGptInterpreterResolverFailure('interpreter-result-invalid');
  }
  return genericResponse;
}

function isAuthorizedChatGptCaptureRequest(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action === 'resolveChatGptActiveAsset') {
    return (
      sender.frameId === 0 &&
      Number.isSafeInteger(sender.tab?.id) &&
      typeof sender.documentId === 'string' &&
      /^[A-Za-z0-9_-]{8,256}$/.test(sender.documentId) &&
      validateChatGptStandardConversationSender(sender, message.conversationId)
    );
  }
  if (
    message.action === 'resolveChatGptInterpreterAssets' ||
    message.action === 'probeChatGptOpaqueRequest' ||
    message.action === 'observeChatGptAssetResolversViaOpaqueSource' ||
    message.action === 'probeChatGptActiveAssetResolvers'
  ) {
    return validateChatGptStandardConversationSender(sender, message.conversationId);
  }
  return (
    (message.action !== 'captureChatGptConversation' &&
      message.action !== 'captureChatGptConversationViaOpaqueReplay') ||
    validateChatGptCaptureSender(sender, message.conversationId)
  );
}

function isAuthorizedOutputOptionsUpdate(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action !== 'updateOutputOptions') return true;
  return exportOperations.isUiCandidate(sender);
}

function isAuthorizedDotsSchemaProbeRequest(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action !== 'probeDotsSchema') return true;
  return (
    isAuthorizedDotsSchemaProbeSender(
      sender,
      chrome.runtime.id,
      chrome.runtime.getURL('src/popup/index.html')
    ) || exportOperations.isUiCandidate(sender)
  );
}

function isAuthorizedClaudeListProbeRequest(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action !== 'probeClaudeLists') return true;
  return isAuthorizedClaudeListProbeSender(
    sender,
    chrome.runtime.id,
    chrome.runtime.getURL('src/popup/index.html')
  );
}

function isAuthorizedSettingsSave(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action !== 'saveSettings') return true;
  return exportOperations.isUiCandidate(sender);
}

type ArchiveStageContentMessage = Extract<
  ExtensionMessage,
  | { action: 'beginStagedArchiveArtifact' }
  | { action: 'appendStagedArchiveArtifact' }
  | { action: 'sealStagedArchiveArtifact' }
  | { action: 'readStagedArchiveArtifact' }
  | { action: 'commitStagedArchiveCompanion' }
  | { action: 'abortStagedArchiveArtifact' }
>;

function isArchiveStageMessage(message: ExtensionMessage): message is ArchiveStageContentMessage {
  return (
    message.action === 'beginStagedArchiveArtifact' ||
    message.action === 'appendStagedArchiveArtifact' ||
    message.action === 'sealStagedArchiveArtifact' ||
    message.action === 'readStagedArchiveArtifact' ||
    message.action === 'commitStagedArchiveCompanion' ||
    message.action === 'abortStagedArchiveArtifact'
  );
}

function isAuthorizedArchiveStageRequest(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action === 'abortStagedArchiveArtifact' && message.source === 'claude')
    return validateClaudeArchiveStageAbortSender(sender, message.source);
  if (message.action === 'abortStagedArchiveArtifact' && message.source === 'deepseek')
    return validateDeepSeekArchiveStageAbortSender(sender, message.source);
  return !isArchiveStageMessage(message) || validateArchiveStageSender(sender, message.source);
}

function isAuthorizedArchiveCompanionRequest(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (message.action === 'persistArchiveCompanion') {
    if (
      message.source !== 'chatgpt' &&
      message.source !== 'deepseek' &&
      message.source !== 'claude'
    )
      return false;
    return validateArchiveStageSender(sender, message.source);
  }
  if (
    message.action !== 'persistDerivedHtmlPresentation' &&
    message.action !== 'persistDerivedTextPresentation' &&
    message.action !== 'persistDerivedBranchHtmlPresentation'
  )
    return true;
  if (message.source !== 'chatgpt' && message.source !== 'deepseek') return false;
  return validateArchiveStageSender(sender, message.source);
}

function isStagedBinaryAssetMessage(
  message: ExtensionMessage
): message is Extract<
  ExtensionMessage,
  | { action: 'beginStagedBinaryAsset' }
  | { action: 'appendStagedBinaryAsset' }
  | { action: 'commitStagedBinaryAsset' }
  | { action: 'abortStagedBinaryAsset' }
> {
  return (
    message.action === 'beginStagedBinaryAsset' ||
    message.action === 'appendStagedBinaryAsset' ||
    message.action === 'commitStagedBinaryAsset' ||
    message.action === 'abortStagedBinaryAsset'
  );
}

function isAuthorizedStagedBinaryAssetRequest(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): boolean {
  if (!isStagedBinaryAssetMessage(message) || sender.tab === undefined)
    return !isStagedBinaryAssetMessage(message);
  return validateStagedBinaryAssetSender(sender, message.source);
}

/** Chrome 96 exposes permissions.contains as a callback API; reject unavailable APIs as absent. */
function hasScriptingPermission(): Promise<boolean> {
  return new Promise(resolve => {
    try {
      const permissionsApi = chrome.permissions;
      if (!permissionsApi || typeof permissionsApi.contains !== 'function') {
        resolve(false);
        return;
      }

      let settled = false;
      const settle = (granted: boolean): void => {
        if (settled) return;
        settled = true;
        resolve(granted);
      };
      const contains = permissionsApi.contains as unknown as (
        permissions: { permissions: string[] },
        callback: (granted: boolean) => void
      ) => unknown;
      const result = contains.call(permissionsApi, { permissions: ['scripting'] }, granted => {
        settle(!chrome.runtime.lastError && granted === true);
      });
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        void (result as Promise<unknown>).then(
          granted => settle(granted === true),
          () => settle(false)
        );
      }
    } catch {
      resolve(false);
    }
  });
}

async function handleChatGptCapture(target: ChatGptCaptureTarget, observeAssetResolvers: boolean) {
  if (!(await hasScriptingPermission())) {
    return createChatGptCaptureFailure('permission-unavailable');
  }

  let capture: Awaited<ReturnType<typeof captureChatGptInTemporaryTab>>;
  try {
    capture = await captureChatGptInTemporaryTab(target, {
      observeAssetResolvers: target.routeFamily === 'standard' && observeAssetResolvers,
    });
  } catch (error) {
    return createChatGptCaptureFailure(
      error instanceof ChatGptTemporaryCaptureError ? error.code : 'background-capture-exception'
    );
  }

  try {
    const payload =
      capture.transport === 'inline'
        ? { transport: 'inline' as const, bodyBase64: capture.bodyBase64 }
        : { transport: 'staged' as const, stageId: capture.stageId };
    const response = {
      success: true as const,
      data: {
        ...payload,
        routeFamily: target.routeFamily,
        byteLength: capture.byteLength,
        sha256: capture.sha256,
        mediaType: capture.mediaType,
        endpoint: {
          method: CHATGPT_CAPTURE_ENDPOINT.method,
          pathPattern: CHATGPT_CAPTURE_ENDPOINT.pathPattern,
        },
        transientAssetResolvers: (target.routeFamily === 'standard'
          ? capture.transientAssetResolvers
          : []
        ).map(resolver => ({
          resolverKey: resolver.resolverKey,
          downloadUrl: resolver.downloadUrl,
        })),
      },
    };
    return isChatGptCaptureResponse(response)
      ? response
      : createChatGptCaptureFailure('unexpected-capture-result');
  } catch {
    return createChatGptCaptureFailure('capture-response-validation-exception');
  }
}

async function handleChatGptOpaqueProbe(conversationId: string) {
  if (!(await hasScriptingPermission())) {
    return { success: false, data: createChatGptOpaqueProbeResult('probe-failed') };
  }
  try {
    const response = {
      success: false as const,
      data: await probeChatGptOpaqueRequest(conversationId),
    };
    return isChatGptOpaqueProbeResponse(response)
      ? response
      : { success: false, data: createChatGptOpaqueProbeResult('probe-failed') };
  } catch {
    return { success: false, data: createChatGptOpaqueProbeResult('probe-failed') };
  }
}

/** Only an exact replay artifact can grant ownership of an extension stage. */
function rejectedReplayStageId(response: unknown): string | undefined {
  try {
    if (typeof response !== 'object' || response === null) return undefined;
    const artifact: unknown = Object.getOwnPropertyDescriptor(response, 'data')?.value;
    if (isChatGptOpaqueReplayArtifact(artifact) && 'transport' in artifact) return artifact.stageId;
  } catch {
    // Never clean up an unvalidated/page-selected stage identifier.
  }
  return undefined;
}

async function abortRejectedReplayStage(stageId: string): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.resolve().then(() =>
        handleArchiveStageMessage({
          action: 'abortStagedArchiveArtifact',
          source: 'chatgpt',
          stageId,
        })
      ),
      new Promise<void>(resolve => {
        timer = setTimeout(resolve, REPLAY_STAGE_CLEANUP_TIMEOUT_MS);
      }),
    ]);
  } catch {
    // Cleanup failure cannot change the fixed replay failure response.
  } finally {
    clearTimeout(timer);
  }
}

async function handleChatGptOpaqueReplay(target: ChatGptCaptureTarget) {
  if (!(await hasScriptingPermission())) {
    return createChatGptOpaqueReplayFailure('permission-unavailable');
  }
  let ownedStageId: string | undefined;
  try {
    const response = await captureChatGptConversationViaOpaqueReplay(target, {
      transportMode: 'staged-v2',
    });
    ownedStageId = rejectedReplayStageId(response);
    if (
      isChatGptOpaqueReplayResponse(response) &&
      (!response.success || response.data.routeFamily === target.routeFamily)
    ) {
      ownedStageId = undefined;
      return response;
    }
  } catch {
    // Includes validator exceptions; any previously validated stage stays owned.
  } finally {
    if (ownedStageId !== undefined) await abortRejectedReplayStage(ownedStageId);
  }
  return createChatGptOpaqueReplayFailure('replay-result-invalid');
}

async function handleChatGptOpaqueResolver(conversationId: string) {
  if (!(await hasScriptingPermission())) {
    return createChatGptOpaqueResolverFailure('permission-unavailable');
  }
  try {
    const response = await observeChatGptAssetResolversViaOpaqueSource(conversationId);
    return isChatGptOpaqueResolverResponse(response)
      ? response
      : createChatGptOpaqueResolverFailure('observer-result-invalid');
  } catch {
    return createChatGptOpaqueResolverFailure('observer-result-invalid');
  }
}

async function handleChatGptActiveResolver(conversationId: string, providerFileIds: string[]) {
  if (!(await hasScriptingPermission())) {
    return createChatGptActiveResolverFailure('permission-unavailable');
  }
  try {
    const response = await probeChatGptActiveAssetResolvers(conversationId, providerFileIds);
    return isChatGptActiveResolverResponse(response)
      ? response
      : createChatGptActiveResolverFailure('resolver-result-invalid');
  } catch {
    return createChatGptActiveResolverFailure('resolver-result-invalid');
  }
}

async function handleChatGptActiveAsset(conversationId: string, item: ChatGptActiveAssetPlanItem) {
  if (!(await hasScriptingPermission())) return activeAssetFailure('permission-unavailable');
  try {
    const result = await resolveChatGptActiveAsset(conversationId, item);
    return (await isBoundChatGptActiveAssetResponse(result, item, conversationId))
      ? result
      : activeAssetFailure('resolver-result-invalid');
  } catch {
    return activeAssetFailure('resolver-result-invalid');
  }
}

async function handleChatGptInterpreterResolver(
  conversationId: string,
  candidates: Extract<ExtensionMessage, { action: 'resolveChatGptInterpreterAssets' }>['candidates']
) {
  if (!(await hasScriptingPermission())) {
    return createChatGptInterpreterResolverFailure('permission-unavailable');
  }
  try {
    const response = await resolveChatGptInterpreterAssets(conversationId, candidates);
    return isChatGptInterpreterResolverResponse(response)
      ? response
      : createChatGptInterpreterResolverFailure('interpreter-result-invalid');
  } catch {
    return createChatGptInterpreterResolverFailure('interpreter-result-invalid');
  }
}

async function handleDotsSchemaProbe(sourceTab?: { tabId: number; url: string }) {
  if (!(await hasScriptingPermission())) {
    return createDotsSchemaProbeFailure('permission-unavailable');
  }
  try {
    const response = await probeDotsSchemaInActiveTab(sourceTab ? { sourceTab } : undefined);
    return isDotsSchemaProbeResponse(response)
      ? response
      : createDotsSchemaProbeFailure('result-invalid');
  } catch {
    return createDotsSchemaProbeFailure('result-invalid');
  }
}

async function handleClaudeListProbe() {
  if (!(await hasScriptingPermission())) {
    return createClaudeListProbeFailure('permission-unavailable');
  }
  try {
    const response = await probeClaudeListsInActiveTab({ operations: claudeListOperations });
    return isClaudeListProbeResponse(response)
      ? response
      : createClaudeListProbeFailure('result-invalid');
  } catch {
    return createClaudeListProbeFailure('result-invalid');
  }
}

function isChatGptBridgeAction(message: ExtensionMessage): message is Extract<
  ExtensionMessage,
  {
    action:
      | 'captureChatGptConversation'
      | 'probeChatGptOpaqueRequest'
      | 'captureChatGptConversationViaOpaqueReplay'
      | 'observeChatGptAssetResolversViaOpaqueSource'
      | 'probeChatGptActiveAssetResolvers'
      | 'resolveChatGptActiveAsset'
      | 'resolveChatGptInterpreterAssets';
  }
> {
  return (
    message.action === 'captureChatGptConversation' ||
    message.action === 'probeChatGptOpaqueRequest' ||
    message.action === 'captureChatGptConversationViaOpaqueReplay' ||
    message.action === 'observeChatGptAssetResolversViaOpaqueSource' ||
    message.action === 'probeChatGptActiveAssetResolvers' ||
    message.action === 'resolveChatGptActiveAsset' ||
    message.action === 'resolveChatGptInterpreterAssets'
  );
}

async function handleChatGptBridgeMessage(
  message: Extract<
    ExtensionMessage,
    {
      action:
        | 'captureChatGptConversation'
        | 'probeChatGptOpaqueRequest'
        | 'captureChatGptConversationViaOpaqueReplay'
        | 'observeChatGptAssetResolversViaOpaqueSource'
        | 'probeChatGptActiveAssetResolvers'
        | 'resolveChatGptActiveAsset'
        | 'resolveChatGptInterpreterAssets';
    }
  >,
  sender: chrome.runtime.MessageSender
): Promise<unknown> {
  if (message.action === 'captureChatGptConversation') {
    const target = deriveChatGptCaptureTarget(sender, message.conversationId);
    return target
      ? handleChatGptCapture(target, message.observeAssetResolvers === true)
      : createChatGptCaptureFailure('invalid-conversation-id');
  }
  if (message.action === 'captureChatGptConversationViaOpaqueReplay') {
    const target = deriveChatGptCaptureTarget(sender, message.conversationId);
    return target
      ? handleChatGptOpaqueReplay(target)
      : createChatGptOpaqueReplayFailure('invalid-conversation-id');
  }
  if (message.action === 'observeChatGptAssetResolversViaOpaqueSource') {
    return handleChatGptOpaqueResolver(message.conversationId);
  }
  if (message.action === 'resolveChatGptActiveAsset')
    return handleChatGptActiveAsset(message.conversationId, message.item);
  if (message.action === 'probeChatGptActiveAssetResolvers') {
    return handleChatGptActiveResolver(message.conversationId, message.providerFileIds);
  }
  if (message.action === 'resolveChatGptInterpreterAssets') {
    return handleChatGptInterpreterResolver(message.conversationId, message.candidates);
  }
  return handleChatGptOpaqueProbe(message.conversationId);
}

/**
 * Redact sensitive settings for content scripts.
 * Content scripts only need to know IF an API key is configured, not the key itself.
 */
function redactSettingsForContentScript(settings: ExtensionSettings): ContentScriptSettings {
  const { obsidianApiKey, ...syncSettings } = settings;
  return {
    ...syncSettings,
    isApiKeyConfigured: obsidianApiKey.length > 0,
  };
}

/**
 * Route messages to appropriate handlers
 */
// eslint-disable-next-line complexity, max-lines-per-function -- The worker's validated action families remain visible in one routing table.
async function handleMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender,
  branchHtmlAdmitted: boolean,
  exportOperationId?: string,
  textPreviewCaptureId?: string
): Promise<unknown> {
  if (textPreviewCaptureId && !TEXT_PREVIEW_CAPTURE_ACTIONS.has(message.action))
    return unauthorizedOperationResponse(message);
  if (
    !branchHtmlAdmitted &&
    hasOwnDataProperty(message, 'action', 'persistDerivedBranchHtmlPresentation')
  )
    return { success: false, error: 'Invalid message content' };
  if (isChatGptBridgeAction(message)) {
    const authorized = textPreviewCaptureId
      ? await textPreviews.authorizeCaptureAction(message, textPreviewCaptureId, sender)
      : await exportOperations.authorize({ ...message, exportOperationId }, sender);
    if (!authorized)
      return chatGptBridgeFailureOr(message, { success: false, error: 'Unauthorized' });
    return handleChatGptBridgeMessage(message, sender);
  }
  if (message.action === 'probeDotsSchema') {
    if (
      isAuthorizedDotsSchemaProbeSender(
        sender,
        chrome.runtime.id,
        chrome.runtime.getURL('src/popup/index.html')
      )
    )
      return handleDotsSchemaProbe();
    if (!(await exportOperations.isUi(sender)))
      return createDotsSchemaProbeFailure('invalid-sender');
    const source = await exportOperations.uiSource(sender);
    return source
      ? handleDotsSchemaProbe({ tabId: source.tabId, url: source.route })
      : createDotsSchemaProbeFailure('active-tab-required');
  }
  if (message.action === 'probeClaudeLists') return handleClaudeListProbe();

  if (
    (message.action === 'saveSettings' || message.action === 'updateOutputOptions') &&
    !(await exportOperations.isUi(sender))
  )
    return { success: false, error: 'Unauthorized' };

  if (message.action === 'updateOutputOptions') {
    exportSettingsRevision += 1;
    void exportOperations.settingsChanged().catch(() => undefined);
    // A disabled destination must take effect immediately, even if sync storage
    // later rejects the write; do not resurrect the older stored destination.
    outputOptionsUpdateSequence += 1;
    outputOptionsOverride = { ...message.outputOptions };
    try {
      await saveSettings({ outputOptions: message.outputOptions });
      return { success: true };
    } catch {
      return { success: false, error: 'Could not save output settings' };
    }
  }

  if (message.action === 'saveSettings') {
    exportSettingsRevision += 1;
    void exportOperations.settingsChanged().catch(() => undefined);
    const sequence = ++outputOptionsUpdateSequence;
    try {
      await saveSettings(message.settings);
      // A newer toggle/save may have arrived while this storage write awaited.
      if (sequence === outputOptionsUpdateSequence) {
        outputOptionsOverride = { ...message.settings.outputOptions };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'Could not save settings' };
    }
  }

  if (isArchiveStageMessage(message) && message.action !== 'commitStagedArchiveCompanion') {
    const authorized = textPreviewCaptureId
      ? await textPreviews.authorizeCaptureAction(message, textPreviewCaptureId, sender)
      : await exportOperations.authorize({ ...message, exportOperationId }, sender);
    if (!authorized) return { success: false, error: 'Unauthorized' };
    return handleArchiveStageMessage(message);
  }

  const settingsRevision = exportSettingsRevision;
  const storedSettings = await getSettings();
  if (
    !branchHtmlAdmitted &&
    (hasOwnDataProperty(message, 'action', 'persistDerivedBranchHtmlPresentation') ||
      message.action === 'persistDerivedBranchHtmlPresentation')
  )
    return { success: false, error: 'Invalid message content' };
  const settings = outputOptionsOverride
    ? { ...storedSettings, outputOptions: { ...outputOptionsOverride } }
    : storedSettings;

  const needsExportAdmission =
    isExportAction(message.action) &&
    !(message.action === 'testConnection' && (await exportOperations.isUi(sender)));
  if (
    needsExportAdmission &&
    !(textPreviewCaptureId
      ? await textPreviews.authorizeCaptureAction(message, textPreviewCaptureId, sender)
      : await exportOperations.authorize({ ...message, exportOperationId }, sender))
  )
    return rejectUnauthorizedOperation(message, sender, settings, exportOperationId);
  if (
    needsExportAdmission &&
    !message.action.startsWith('abortStaged') &&
    settingsRevision !== exportSettingsRevision
  ) {
    // Ownership was just checked. Preserve exact-stage cleanup and the existing
    // not-dispatched protocol when a settings mutation wins this final await.
    if (
      message.action === 'commitStagedArchiveCompanion' ||
      message.action === 'commitStagedBinaryAsset'
    )
      return rejectUnauthorizedOperation(message, sender, settings, exportOperationId);
    return 'outputs' in message && message.action !== 'persistDerivedBranchHtmlPresentation'
      ? rejectChangedSettings(message, settings)
      : unauthorizedOperationResponse(message);
  }

  if (
    'expectedSyncSettingsSnapshot' in message &&
    message.expectedSyncSettingsSnapshot !== undefined &&
    (serializeSyncSettingsSnapshot(settings) !== message.expectedSyncSettingsSnapshot ||
      message.outputs.some(destination => !settings.outputOptions[destination]) ||
      ((message.action === 'persistDerivedHtmlPresentation' ||
        message.action === 'persistDerivedBranchHtmlPresentation') &&
        settings.enableHtmlExport !== true) ||
      (message.action === 'persistDerivedTextPresentation' && settings.enableTextExport !== true))
  ) {
    // Admission only: do not dispatch outputs, adopt new settings, or retry
    // without the guard. A relinquished stage still needs its exact abort.
    if (
      message.action === 'commitStagedArchiveCompanion' ||
      message.action === 'commitStagedBinaryAsset'
    )
      return rejectUnauthorizedOperation(message, sender, settings, exportOperationId);
    return message.action === 'persistDerivedBranchHtmlPresentation'
      ? branchHtmlAdmitted
        ? buildDerivedBranchHtmlPersistResponse(
            { state: 'not-dispatched' },
            { state: 'not-dispatched' }
          )
        : { success: false, error: 'Invalid message content' }
      : rejectChangedSettings(message, settings);
  }

  if (
    message.action === 'commitStagedArchiveCompanion' ||
    message.action === 'commitStagedBinaryAsset'
  )
    return dispatchOwnedStageCommit(message, sender, settings, exportOperationId);

  switch (message.action) {
    case 'saveToOutputs':
      return handleMultiOutput(
        message.data,
        message.outputs,
        settings,
        message.capturedAt,
        message.strictFileDownload
      );

    case 'persistArchiveCompanion':
      return handlePersistArchiveCompanion(message, settings);

    case 'persistDerivedHtmlPresentation':
      return handlePersistDerivedHtmlPresentation(message);

    case 'persistDerivedTextPresentation':
      return handlePersistDerivedTextPresentation(message);

    case 'persistDerivedBranchHtmlPresentation':
      if (!branchHtmlAdmitted) return { success: false, error: 'Invalid message content' };
      return handlePersistDerivedBranchHtmlPresentation(message);

    case 'beginStagedBinaryAsset':
    case 'appendStagedBinaryAsset':
    case 'abortStagedBinaryAsset':
      return handleStagedBinaryAssetMessage(message, settings);

    case 'testConnection':
      return handleTestConnection(settings);

    case 'fetchImage':
      // Remote images the content script cannot fetch itself (CORS, issue #376).
      return handleFetchImage(message.url);

    case 'getSettings':
      // Security: Redact API key for content scripts (they run on third-party pages)
      return isContentScriptSender(sender) ? redactSettingsForContentScript(settings) : settings;

    default:
      return { success: false, error: 'Unknown action' };
  }
}

// Log when service worker starts
console.info('[G2O Background] Service worker started');
