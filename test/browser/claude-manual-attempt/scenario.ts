import { ATTEMPT_DB, ATTEMPT_STORE } from '../../../src/claude-manual-attempt/database';
import { decodeAttempt, keyFor } from '../../../src/claude-manual-attempt/codec';
import {
  advanceAttempt,
  inspectAttempt,
  reserveAttempt,
} from '../../../src/claude-manual-attempt/storage';
import type { Attempt } from '../../../src/claude-manual-attempt/codec';
import { binding, destinationPlanDigest, fixedAttemptIds } from './fixture';

export const rowId = 'claude-manual-attempt-row-001';
export const passIds = Object.freeze([
  'preflight',
  'single-reservation',
  'duplicate-rejected',
  'permitted-transition',
  'stale-cas-and-abort',
  'in-flight-fenced',
  'unknown-fenced',
  'physical-reopen',
  'owned-cleanup',
]);
export const rejectedMutationIds = Object.freeze([
  'duplicate-reservation',
  'stale-cas',
  'pre-aborted-transition',
  'in-flight-reservation',
  'replayed-transition',
  'unknown-reservation',
] as const);

export type NetworkCounters = {
  fetch: number;
  xhr: number;
  websocket: number;
  eventSource: number;
  beacon: number;
};

type ReceiptBase = {
  schema: 'claude-manual-attempt-native-acceptance/2';
  control_channel: 'loopback-devtools';
  control_channel_counted_as_page_network_calls: false;
  page_network_calls: number;
};

type SuccessReceipt = ReceiptBase & {
  ok: true;
  row_ids: readonly [typeof rowId];
  pass_count: number;
  timing_ms: number;
  operation_rows: 1;
  lifetime_charge: 1;
  final_phase: 'unknown';
  rejected_mutations: number;
  permissions: 0;
  host_permissions: 0;
  residual_rows: 0;
};

type FailureReceipt = ReceiptBase & {
  ok: false;
  failed: string;
  pass_count: number;
  rejected_mutations: number;
};

export type Report = SuccessReceipt | FailureReceipt;

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('acceptance-check-failed');
}

function timeout<Value>(promise: Promise<Value>): Promise<Value> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('acceptance-timeout')), 6000);
    void promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        reject(new Error('acceptance-operation-failed'));
      }
    );
  });
}

function terminal(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener('complete', () => resolve(), { once: true });
    transaction.addEventListener(
      'abort',
      () => reject(new Error('acceptance-transaction-aborted')),
      { once: true }
    );
    transaction.addEventListener(
      'error',
      () => reject(new Error('acceptance-transaction-failed')),
      { once: true }
    );
  });
}

function requestValue<Value>(request: IDBRequest<Value>): Promise<Value> {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(new Error('acceptance-request-failed')), {
      once: true,
    });
  });
}

type PhysicalRow = { raw: string; key: IDBValidKey; bytes: Uint8Array };

async function physicalRow(factory: IDBFactory): Promise<PhysicalRow> {
  const request = factory.open(ATTEMPT_DB);
  request.onupgradeneeded = () => request.transaction?.abort();
  const db = await timeout(
    new Promise<IDBDatabase>((resolve, reject) => {
      request.addEventListener('success', () => resolve(request.result), { once: true });
      request.addEventListener('error', () => reject(new Error('acceptance-open-failed')), {
        once: true,
      });
    })
  );
  try {
    check(db.version === 1 && db.objectStoreNames.length === 1);
    check(db.objectStoreNames.contains(ATTEMPT_STORE));
    const tx = db.transaction(ATTEMPT_STORE, 'readonly');
    const store = tx.objectStore(ATTEMPT_STORE);
    check(store.keyPath === null && !store.autoIncrement && store.indexNames.length === 0);
    const values = requestValue(store.getAll() as IDBRequest<string[]>);
    const keys = requestValue(store.getAllKeys());
    const ended = timeout(terminal(tx));
    const [allValues, allKeys] = await timeout(Promise.all([values, keys]));
    await ended;
    check(allValues.length === 1 && allKeys.length === 1);
    const raw = allValues[0];
    check(typeof raw === 'string');
    return { raw, key: allKeys[0], bytes: new TextEncoder().encode(raw) };
  } finally {
    db.close();
  }
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

type FactoryWithDatabases = IDBFactory & {
  databases(): Promise<Array<{ name?: string; version?: number }>>;
};

async function names(factory: IDBFactory): Promise<Array<{ name?: string; version?: number }>> {
  const list = (factory as FactoryWithDatabases).databases;
  check(typeof list === 'function');
  return timeout(list.call(factory));
}

async function exists(factory: IDBFactory): Promise<boolean> {
  return (await names(factory)).some(item => item.name === ATTEMPT_DB);
}

async function removeOwnedDatabase(factory: IDBFactory): Promise<void> {
  const current = await names(factory);
  check(current.length === 1 && current[0].name === ATTEMPT_DB);
  await timeout(
    new Promise<void>((resolve, reject) => {
      const request = factory.deleteDatabase(ATTEMPT_DB);
      request.addEventListener('success', () => resolve(), { once: true });
      request.addEventListener('error', () => reject(new Error('acceptance-cleanup-failed')), {
        once: true,
      });
      request.addEventListener('blocked', () => reject(new Error('acceptance-cleanup-blocked')), {
        once: true,
      });
    })
  );
  check(!(await exists(factory)));
}

function installFixedIds(): () => void {
  const cryptoObject = globalThis.crypto;
  const descriptor = Object.getOwnPropertyDescriptor(cryptoObject, 'randomUUID');
  const ids = [...fixedAttemptIds];
  Object.defineProperty(cryptoObject, 'randomUUID', {
    configurable: true,
    value: () => {
      const id = ids.shift();
      if (!id) throw new Error('acceptance-id-exhausted');
      return id;
    },
  });
  return () => {
    if (descriptor) Object.defineProperty(cryptoObject, 'randomUUID', descriptor);
    else Reflect.deleteProperty(cryptoObject, 'randomUUID');
  };
}

function unchanged(before: PhysicalRow, after: PhysicalRow): boolean {
  return (
    before.raw === after.raw &&
    JSON.stringify(before.key) === JSON.stringify(after.key) &&
    sameBytes(before.bytes, after.bytes)
  );
}

export async function runClaudeManualAttemptScenario(
  factory: IDBFactory,
  counters: NetworkCounters
): Promise<Report> {
  const started = performance.now();
  const passed: string[] = [];
  let failed = 'preflight';
  let ownsDatabase = false;
  let finalAttempt: Attempt | null = null;
  const rejectedMutationResults: string[] = [];
  const recordRejectedMutation = async (
    id: (typeof rejectedMutationIds)[number],
    before: PhysicalRow,
    rejected: boolean
  ) => {
    check(rejected);
    check(unchanged(before, await physicalRow(factory)));
    rejectedMutationResults.push(id);
  };
  const restoreIds = installFixedIds();
  try {
    check(!(await exists(factory)));
    check((await names(factory)).length === 0);
    passed.push(passIds[0]);

    failed = passIds[1];
    const reserved = await reserveAttempt(factory, binding, destinationPlanDigest);
    check(reserved !== null);
    ownsDatabase = true;
    check(
      reserved.charge === 1 &&
        reserved.revision === 0 &&
        reserved.phase === 'reserved' &&
        reserved.operationId === `operation-${fixedAttemptIds[0]}` &&
        reserved.attemptId === `attempt-${fixedAttemptIds[1]}` &&
        reserved.captureId === `capture-claude-${fixedAttemptIds[2]}`
    );
    finalAttempt = reserved;
    const firstRow = await physicalRow(factory);
    check(firstRow.raw === JSON.stringify(reserved));
    check(JSON.stringify(firstRow.key) === JSON.stringify(keyFor(binding)));
    check(decodeAttempt(firstRow.raw, firstRow.key).charge === 1);
    passed.push(failed);

    failed = passIds[2];
    // Keep an independent native connection open while the second caller races the reservation.
    const secondHandle = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(ATTEMPT_DB);
      request.addEventListener('success', () => resolve(request.result), { once: true });
      request.addEventListener(
        'error',
        () => reject(new Error('acceptance-second-handle-failed')),
        { once: true }
      );
    });
    try {
      const duplicate = await reserveAttempt(
        factory,
        binding,
        destinationPlanDigest,
        undefined,
        null
      );
      await recordRejectedMutation('duplicate-reservation', firstRow, duplicate === null);
      check((await inspectAttempt(factory, binding))?.operationId === reserved.operationId);
      check(unchanged(firstRow, await physicalRow(factory)));
    } finally {
      secondHandle.close();
    }
    passed.push(failed);

    failed = passIds[3];
    const issued = await advanceAttempt(factory, reserved, { kind: 'issue' });
    check(issued?.phase === 'issued' && issued.revision === 1 && issued.charge === 1);
    finalAttempt = issued;
    const inFlight = await physicalRow(factory);
    check(decodeAttempt(inFlight.raw, inFlight.key).phase === 'issued');
    passed.push(failed);

    failed = passIds[4];
    const stale = await advanceAttempt(factory, reserved, { kind: 'unknown' });
    await recordRejectedMutation('stale-cas', inFlight, stale === null);
    const aborted = new AbortController();
    aborted.abort();
    const abortResult = await advanceAttempt(
      factory,
      issued,
      { kind: 'unknown' },
      aborted.signal
    ).then(
      () => 'unexpected',
      () => 'rejected'
    );
    await recordRejectedMutation('pre-aborted-transition', inFlight, abortResult === 'rejected');
    passed.push(failed);

    failed = passIds[5];
    check((await inspectAttempt(factory, binding))?.phase === 'issued');
    const inFlightReservation = await reserveAttempt(
      factory,
      binding,
      destinationPlanDigest,
      undefined,
      null
    );
    await recordRejectedMutation('in-flight-reservation', inFlight, inFlightReservation === null);
    passed.push(failed);

    failed = passIds[6];
    const unknown = await advanceAttempt(factory, issued, { kind: 'unknown' });
    check(unknown?.phase === 'unknown' && unknown.revision === 2 && unknown.charge === 1);
    const unknownRow = await physicalRow(factory);
    const replay = await advanceAttempt(factory, issued, { kind: 'unknown' });
    await recordRejectedMutation('replayed-transition', unknownRow, replay === null);
    check((await inspectAttempt(factory, binding))?.phase === 'unknown');
    check(unchanged(unknownRow, await physicalRow(factory)));
    const unknownReservation = await reserveAttempt(
      factory,
      binding,
      destinationPlanDigest,
      undefined,
      null
    );
    await recordRejectedMutation('unknown-reservation', unknownRow, unknownReservation === null);
    const decodedUnknown = decodeAttempt(unknownRow.raw, unknownRow.key);
    check(decodedUnknown.phase === 'unknown' && decodedUnknown.charge === 1);
    check(
      decodedUnknown.operationId === reserved.operationId &&
        decodedUnknown.attemptId === reserved.attemptId &&
        decodedUnknown.captureId === reserved.captureId
    );
    finalAttempt = unknown;
    passed.push(failed);

    failed = passIds[7];
    // All production one-shot connections and the raw second handle are closed before reopening.
    const reopened = await physicalRow(factory);
    check(unchanged(unknownRow, reopened));
    const reread = decodeAttempt(reopened.raw, reopened.key);
    check(
      reread.phase === 'unknown' &&
        reread.revision === 2 &&
        reread.charge === 1 &&
        reread.operationId === reserved.operationId &&
        reread.attemptId === reserved.attemptId &&
        reread.captureId === reserved.captureId
    );
    finalAttempt = reread;
    passed.push(failed);
  } catch {
    // Keep the receipt content-free: expose only the fixed failed step.
  } finally {
    restoreIds();
    if (ownsDatabase) {
      try {
        await removeOwnedDatabase(factory);
        passed.push(passIds[8]);
      } catch {
        failed = passIds[8];
      }
    }
  }

  const rejectedMutations = rejectedMutationResults.length;
  const pageNetworkCalls = Object.values(counters).reduce((sum, value) => sum + value, 0);
  if (
    passed.length === passIds.length &&
    JSON.stringify(rejectedMutationResults) === JSON.stringify(rejectedMutationIds) &&
    finalAttempt?.phase === 'unknown' &&
    pageNetworkCalls === 0
  ) {
    return {
      schema: 'claude-manual-attempt-native-acceptance/2',
      ok: true,
      control_channel: 'loopback-devtools',
      control_channel_counted_as_page_network_calls: false,
      page_network_calls: pageNetworkCalls,
      row_ids: [rowId],
      pass_count: passIds.length,
      timing_ms: Math.max(1, Math.round(performance.now() - started)),
      operation_rows: 1,
      lifetime_charge: 1,
      final_phase: 'unknown',
      rejected_mutations: rejectedMutations,
      permissions: 0,
      host_permissions: 0,
      residual_rows: 0,
    };
  }
  return {
    schema: 'claude-manual-attempt-native-acceptance/2',
    ok: false,
    failed:
      passed.length < passIds.length
        ? failed
        : JSON.stringify(rejectedMutationResults) !== JSON.stringify(rejectedMutationIds)
          ? 'rejected-mutation-count-check'
          : finalAttempt?.phase !== 'unknown'
            ? 'final-state-check'
            : 'network-denied-check',
    pass_count: passed.length,
    control_channel: 'loopback-devtools',
    control_channel_counted_as_page_network_calls: false,
    page_network_calls: pageNetworkCalls,
    rejected_mutations: rejectedMutations,
  };
}
