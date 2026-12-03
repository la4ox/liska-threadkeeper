import { beforeEach, expect, it, vi } from 'vitest';
import { stageClaudeManualArtifact } from '../../src/content/claude-manual-stage';
import type { Descriptor, ManualStageRequest } from '../../src/lib/claude-manual-private';

const id = '11111111-1111-4111-8111-111111111111';
const grant = {
  operationId: `operation-${id}`,
  attemptId: `attempt-${id}`,
  captureId: `capture-claude-${id}`,
  generation: id,
};
const bytes = new Uint8Array([4, 2, 0]);
const descriptor: Descriptor = {
  kind: 'raw',
  relativePath: 'responses/conversation.json',
  byteLength: bytes.byteLength,
  sha256: 'a'.repeat(64),
};
const stageId = `archive-stage-${'A'.repeat(32)}`;
const sendMessage = vi.fn<(request: ManualStageRequest) => Promise<unknown>>();
const runtime = { sendMessage } as unknown as typeof chrome.runtime;
const invoke = (d: Descriptor = descriptor, current = () => true) =>
  stageClaudeManualArtifact(runtime, grant, d, bytes, current);

beforeEach(() => {
  sendMessage
    .mockReset()
    .mockImplementation(async request =>
      request.step === 'begin' ? { success: true, stageId } : { success: true }
    );
});

it.each([
  { ...descriptor, kind: 'manifest' as const },
  { ...descriptor, byteLength: 4 },
])('does not send invalid local stage metadata', async invalid => {
  await expect(invoke(invalid)).rejects.toThrow('manual-stage-invalid');
  expect(sendMessage).not.toHaveBeenCalled();
});

it('does not enter the stage route when already revoked', async () => {
  await expect(invoke(descriptor, () => false)).rejects.toThrow('manual-stage-revoked');
  expect(sendMessage).not.toHaveBeenCalled();
});

it.each([
  undefined,
  { success: false },
  { success: true, stageId: 'invalid' },
  { success: true, stageId, extra: true },
])('stops after a nonexact begin response: %j', async value => {
  sendMessage.mockResolvedValueOnce(value);
  await expect(invoke()).rejects.toThrow('manual-stage-begin-failed');
  expect(sendMessage).toHaveBeenCalledTimes(1);
});

it('does not seal after a failed chunk', async () => {
  sendMessage
    .mockResolvedValueOnce({ success: true, stageId })
    .mockResolvedValueOnce({ success: false });
  await expect(invoke()).rejects.toThrow('manual-stage-append-failed');
  expect(sendMessage.mock.calls.map(([message]) => message.step)).toEqual(['begin', 'append']);
});

it('does not yield a staged artifact after a nonexact seal reply', async () => {
  sendMessage
    .mockResolvedValueOnce({ success: true, stageId })
    .mockResolvedValueOnce({ success: true })
    .mockResolvedValueOnce({ success: true, path: 'unsolicited' });
  await expect(invoke()).rejects.toThrow('manual-stage-seal-failed');
  expect(sendMessage.mock.calls.map(([message]) => message.step)).toEqual([
    'begin',
    'append',
    'seal',
  ]);
});
