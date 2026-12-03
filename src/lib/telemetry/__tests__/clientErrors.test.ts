import { afterEach, describe, expect, it } from 'vitest';

import { installClientErrorReporting, screenCodeOf } from '../clientErrors';
import { createTelemetrySender, type TelemetryBatch } from '../sender';

const uninstalls: Array<() => void> = [];
afterEach(() => uninstalls.splice(0).forEach((uninstall) => uninstall()));

function recordingSender() {
  const sent: TelemetryBatch[] = [];
  const sender = createTelemetrySender({
    transport: { send: (batch) => void sent.push(batch), sendOnClose: () => true },
    sessionId: '00000000-0000-4000-8000-000000000000',
    enabled: true,
    batchSize: 1,
  });
  return { sent, sender };
}

describe('LOG-01 installClientErrorReporting', () => {
  it('sends an uncaught error and an unhandled rejection as screen.error with the route code', () => {
    const { sent, sender } = recordingSender();
    window.history.replaceState(null, '', '/projects/prj_01ABC/export');
    uninstalls.push(installClientErrorReporting(window, sender));

    window.dispatchEvent(new ErrorEvent('error', { message: 'token=abc boom' }));
    const rejection = new Event('unhandledrejection') as Event & { reason?: unknown };
    rejection.reason = new Error('rejected');
    window.dispatchEvent(rejection);

    const events = sent.flatMap((batch) => batch.events.map((entry) => entry.event));
    expect(events.map((event) => event.name)).toEqual(['screen.error', 'screen.error']);
    expect(events[0]?.name === 'screen.error' ? events[0].screenCode : null).toBe('export');
    expect(JSON.stringify(sent)).not.toContain('token=abc');
  });

  it('stops listening once uninstalled', () => {
    const { sent, sender } = recordingSender();
    installClientErrorReporting(window, sender)();
    window.dispatchEvent(new ErrorEvent('error', { message: 'late' }));
    expect(sent).toHaveLength(0);
  });

  it('never turns an id into a screen code', () => {
    expect(screenCodeOf('/projects/prj_01ABC/export')).toBe('export');
    expect(screenCodeOf('/')).toBe('dashboard');
    expect(screenCodeOf('/prj_01ABC')).toBe('unknown');
  });
});
