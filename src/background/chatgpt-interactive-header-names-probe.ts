import { validHeaderNamesNonce } from '../lib/chatgpt-interactive-header-names-contract';
import {
  parseHeaderNamesWire,
  type HeaderNamesMilestones,
  type HeaderNamesStop,
  type HeaderNamesTerminal,
} from '../lib/chatgpt-interactive-header-names-evidence';
import {
  bounded,
  DEADLINE,
  disposableNavigation,
  POLL_MS,
  topFrameEntry,
  type BrowserApi,
} from './chatgpt-request-grammar-probe';

export const HEADER_NAMES_BIRTH_PREFIX = 'liska-chatgpt-interactive-header-names-birth/2:';

export interface HeaderNamesRun {
  readonly api: BrowserApi;
  readonly remaining: () => number;
  readonly activeWindowId: number;
  readonly milestones: HeaderNamesMilestones;
  candidatePending?: boolean;
}

export function headerNamesStopped(code: HeaderNamesStop): HeaderNamesTerminal {
  return { status: 'stopped', code };
}

/** Serialized into ISOLATED; a marker pasted after document start is not birth. */
export function readHeaderNamesBirth(): string | null {
  const latch = Object.getOwnPropertyDescriptor(
    globalThis,
    '__liskaChatGptInteractiveHeaderNamesBirth'
  );
  if (
    !latch ||
    latch.configurable !== false ||
    latch.enumerable !== false ||
    latch.writable !== false
  )
    return null;
  const birth: unknown = latch.value;
  return typeof birth === 'string' && birth.length <= 200 ? birth : null;
}

/** Serialized into pinned MAIN; transport only the bounded primitive wire. */
export function readHeaderNamesPageWire(nonce: string): string {
  try {
    const href = window.location.href;
    if (
      href !== `https://chatgpt.com/#liska-chatgpt-interactive-header-names-v2=${nonce}` &&
      href !== 'https://chatgpt.com/'
    )
      return 'liska-chatgpt-interactive-header-names-wire/2:route-mismatch';
    const slot = Object.getOwnPropertyDescriptor(
      window,
      `__liskaChatGptInteractiveHeaderNames_${nonce}`
    );
    if (!slot) return 'liska-chatgpt-interactive-header-names-wire/2:missing';
    if (!slot.configurable && !slot.writable && !slot.enumerable) {
      const reader: unknown = slot.value;
      if (typeof reader === 'function') {
        const wire: unknown = reader();
        if (typeof wire === 'string' && wire.length <= 8_512) return wire;
      }
    }
  } catch {
    // No page objects or exception details cross the MAIN/worker boundary.
  }
  return 'liska-chatgpt-interactive-header-names-wire/2:invalid';
}

async function proveBirth(run: HeaderNamesRun, tabId: number, nonce: string) {
  let raw: Awaited<ReturnType<BrowserApi['scripting']['executeScript']>>;
  try {
    raw = await bounded(
      run.api.scripting.executeScript({
        target: { tabId, frameIds: [0] },
        world: 'ISOLATED',
        injectImmediately: true,
        func: readHeaderNamesBirth,
        args: [],
      }),
      run.remaining()
    );
  } catch (error) {
    if (error === DEADLINE) throw error;
    return { failure: headerNamesStopped('birth-unavailable') } as const;
  }
  const witness = topFrameEntry(raw);
  if (!witness) return { failure: headerNamesStopped('result-invalid') } as const;
  const marker = HEADER_NAMES_BIRTH_PREFIX + 'marker:';
  if (witness.result === marker + nonce) {
    run.milestones.birthVerified = true;
    return { documentId: witness.documentId } as const;
  }
  if (witness.result === null) return { failure: headerNamesStopped('birth-unavailable') } as const;
  if (
    witness.result === HEADER_NAMES_BIRTH_PREFIX + 'other' ||
    (typeof witness.result === 'string' &&
      witness.result.startsWith(marker) &&
      validHeaderNamesNonce(witness.result.slice(marker.length)))
  )
    return { failure: headerNamesStopped('navigation-changed') } as const;
  return { failure: headerNamesStopped('result-invalid') } as const;
}

type MainRead =
  | { kind: 'waiting' | 'ready' | 'pending' }
  | { kind: 'terminal'; terminal: HeaderNamesTerminal };

function fail(code: HeaderNamesStop): MainRead {
  return { kind: 'terminal', terminal: headerNamesStopped(code) };
}

export async function readPinnedHeaderNames(
  run: HeaderNamesRun,
  tabId: number,
  documentId: string,
  nonce: string
): Promise<MainRead> {
  let raw: Awaited<ReturnType<BrowserApi['scripting']['executeScript']>>;
  try {
    raw = await bounded(
      run.api.scripting.executeScript({
        target: { tabId, documentIds: [documentId] },
        world: 'MAIN',
        injectImmediately: true,
        func: readHeaderNamesPageWire,
        args: [nonce],
      }),
      run.remaining()
    );
  } catch (error) {
    if (error === DEADLINE) throw error;
    return fail('document-replaced');
  }
  if (run.remaining() <= 0) throw DEADLINE;
  const entry = topFrameEntry(raw);
  if (!entry) return fail('result-invalid');
  if (entry.documentId !== documentId) return fail('document-replaced');
  run.milestones.mainReaderReached = true;
  return interpretWire(run, parseHeaderNamesWire(entry.result, nonce));
}

function interpretWire(
  run: HeaderNamesRun,
  wire: ReturnType<typeof parseHeaderNamesWire>
): MainRead {
  switch (wire.kind) {
    case 'terminal':
      run.milestones.observerReady = true;
      return wire;
    case 'pending':
      run.candidatePending = true;
      run.milestones.observerReady = true;
      return { kind: 'pending' };
    case 'ready':
      if (run.candidatePending) return fail('result-invalid');
      run.milestones.observerReady = true;
      return { kind: 'ready' };
    case 'missing':
      return run.milestones.observerReady ? fail('result-invalid') : { kind: 'waiting' };
    case 'not-armed':
      return fail(run.milestones.observerReady ? 'result-invalid' : 'hook-unavailable');
    case 'route-mismatch':
      return fail('navigation-changed');
    case 'invalid':
      return fail('result-invalid');
  }
}

export function headerNamesTimeout(run: HeaderNamesRun): HeaderNamesTerminal {
  return headerNamesStopped(
    run.milestones.mainReaderReached && !run.milestones.observerReady
      ? 'reader-missing'
      : 'worker-timeout'
  );
}

interface Lifecycle {
  pinned(documentId: string): Promise<void>;
  ready(documentId: string): Promise<HeaderNamesTerminal | undefined>;
  allowsActive(): boolean;
}

export async function pollHeaderNames(
  run: HeaderNamesRun,
  tabId: number,
  nonce: string,
  marker: string,
  hooks: Lifecycle
): Promise<HeaderNamesTerminal> {
  let documentId: string | undefined;
  while (run.remaining() > 0) {
    const tab = await bounded(run.api.tabs.get(tabId), run.remaining());
    if (run.remaining() <= 0) break;
    const nav = disposableNavigation(tab, marker, run.activeWindowId, hooks.allowsActive(), true);
    if (tab.id !== tabId || nav === 'changed') return headerNamesStopped('navigation-changed');
    if (nav === 'target') {
      if (!documentId) {
        const birth = await proveBirth(run, tabId, nonce);
        if (birth.failure) return birth.failure;
        documentId = birth.documentId;
        await hooks.pinned(documentId);
      }
      if (run.remaining() <= 0) break;
      const main = await readPinnedHeaderNames(run, tabId, documentId, nonce);
      if (main.kind === 'terminal') return main.terminal;
      if (main.kind === 'ready' && !hooks.allowsActive()) {
        const terminal = await hooks.ready(documentId);
        if (terminal) return terminal;
      }
    }
    if (run.remaining() > 0)
      await new Promise<void>(resolve => setTimeout(resolve, Math.min(run.remaining(), POLL_MS)));
  }
  return headerNamesTimeout(run);
}
