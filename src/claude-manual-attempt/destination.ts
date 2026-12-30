import type { ExtensionSettings } from '../lib/types';
import { validateObsidianUrl, validateVaultPath } from '../lib/validation';
import { hashText } from './binding';

export async function destination(snapshot: ExtensionSettings) {
  if (!snapshot.outputOptions.obsidian || !snapshot.obsidianApiKey)
    throw Error('destination-unavailable');
  const settings = Object.freeze({
    ...snapshot,
    obsidianUrl: validateObsidianUrl(snapshot.obsidianUrl),
    vaultPath: validateVaultPath(snapshot.vaultPath),
    outputOptions: Object.freeze({ ...snapshot.outputOptions }),
  });
  const plan = await hashText(
    JSON.stringify(['obsidian-readback/1', settings.obsidianUrl, settings.vaultPath])
  );
  return { settings, plan };
}
