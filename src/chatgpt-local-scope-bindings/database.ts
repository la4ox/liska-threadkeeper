import { openLocalRegistry } from '../chatgpt-local-slots/database';

export const BINDING_DATABASE = 'liska-chatgpt-local-slot-scope-bindings-v1';
export const BINDING_STORE = 'bindings';

export function openScopeBindings(
  factory: IDBFactory,
  retain: boolean,
  timeoutMs: number
): Promise<IDBDatabase | undefined> {
  return openLocalRegistry(
    factory,
    { name: BINDING_DATABASE, store: BINDING_STORE },
    retain,
    timeoutMs
  );
}
