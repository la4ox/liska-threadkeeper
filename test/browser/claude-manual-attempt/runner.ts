import { runClaudeManualAttemptScenario, type NetworkCounters } from './scenario';

const output = document.querySelector<HTMLElement>('#result');
if (!output) throw new Error('acceptance-output-missing');

const counters: NetworkCounters = { fetch: 0, xhr: 0, websocket: 0, eventSource: 0, beacon: 0 };
const denied = () => {
  throw new Error('network-denied');
};

Object.defineProperty(window, 'fetch', {
  configurable: true,
  value: () => {
    counters.fetch += 1;
    return Promise.reject(new Error('network-denied'));
  },
});
XMLHttpRequest.prototype.open = function (): void {
  counters.xhr += 1;
  denied();
};
XMLHttpRequest.prototype.send = function (): void {
  counters.xhr += 1;
  denied();
};
Object.defineProperty(window, 'WebSocket', {
  configurable: true,
  value: new Proxy(WebSocket, {
    construct() {
      counters.websocket += 1;
      return denied();
    },
  }) as typeof WebSocket,
});
Object.defineProperty(window, 'EventSource', {
  configurable: true,
  value: new Proxy(EventSource, {
    construct() {
      counters.eventSource += 1;
      return denied();
    },
  }) as typeof EventSource,
});
Object.defineProperty(navigator, 'sendBeacon', {
  configurable: true,
  value: () => {
    counters.beacon += 1;
    return false;
  },
});

output.dataset.status = 'running';
void runClaudeManualAttemptScenario(indexedDB, counters).then(
  report => {
    output.dataset.status = report.ok ? 'passed' : 'failed';
    output.textContent = JSON.stringify(report);
  },
  () => {
    output.dataset.status = 'failed';
    output.textContent = JSON.stringify({
      schema: 'claude-manual-attempt-native-acceptance/2',
      ok: false,
      failed: 'harness',
      pass_count: 0,
      control_channel: 'loopback-devtools',
      control_channel_counted_as_page_network_calls: false,
      page_network_calls: Object.values(counters).reduce((sum, value) => sum + value, 0),
      rejected_mutations: 0,
    });
  }
);
