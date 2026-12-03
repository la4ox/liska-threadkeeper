import type { SyncSettings, TemplateOptions } from '../lib/types';

// Local-only: a provider or serialized template cannot set this capability.
// An enumerable symbol survives the prepared all-branches session's shallow copy.
const freshInertRender = Symbol('fresh ordinary inert render');
export type OrdinaryReadingTemplate = TemplateOptions & { readonly [freshInertRender]?: boolean };

export function isFreshInertRender(options: OrdinaryReadingTemplate): boolean {
  return options[freshInertRender] === true;
}

export function ordinaryReadingTemplate(settings: SyncSettings): OrdinaryReadingTemplate {
  const enabled = settings.enableInertCodeBlocks === true && settings.enableAppendMode === false;
  return enabled || isFreshInertRender(settings.templateOptions)
    ? { ...settings.templateOptions, [freshInertRender]: enabled }
    : settings.templateOptions;
}
