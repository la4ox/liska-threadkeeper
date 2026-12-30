/** Query the related Claude catalog, manual-action and progress controls together. */
export function queryClaudeCatalogElements(getElement: <T extends HTMLElement>(id: string) => T) {
  return {
    catalog: {
      collect: getElement<HTMLButtonElement>('collectClaudeAccountCatalogBtn'),
      check: getElement<HTMLButtonElement>('checkClaudeUpdatesBtn'),
      record: getElement<HTMLButtonElement>('recordClaudeCandidateBtn'),
      copy: getElement<HTMLButtonElement>('adoptLegacyClaudeCatalogBtn'),
      slot: getElement<HTMLSelectElement>('claudeCatalogSlot'),
      newSlot: getElement<HTMLElement>('claudeCatalogNewSlot'),
      label: getElement<HTMLInputElement>('claudeCatalogLabel'),
      inventory: getElement<HTMLElement>('claudeCatalogInventory'),
    },
    manualBaseline: {
      inspect: getElement<HTMLButtonElement>('inspectClaudeManualBaselineBtn'),
      start: getElement<HTMLButtonElement>('startClaudeManualBaselineBtn'),
      recover: getElement<HTMLButtonElement>('recoverClaudeManualBaselineBtn'),
      confirmation: getElement<HTMLInputElement>('claudeManualBaselineConfirmation'),
      status: getElement<HTMLElement>('claudeManualBaselineStatus'),
    },
    claudeSlotProgress: {
      inspect: getElement<HTMLButtonElement>('inspectClaudeSlotProgressBtn'),
      status: getElement<HTMLElement>('claudeSlotProgressStatus'),
    },
  };
}
