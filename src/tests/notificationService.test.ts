import { describe, expect, it, vi } from 'vitest';
import { syncFlyableWindowNotifications } from '../lib/services/notificationService';
import type { Settings, WindGrid } from '../lib/types';

function makeSettings(overrides: Partial<Settings> = {}): Settings {
  return {
    thresholdKmh: 25,
    droneSize: 'freestyle',
    maxAltitudeM: 180,
    unit: 'kmh',
    appearance: 'auto',
    refetchRadiusKm: 5,
    language: 'auto',
    tempUnit: 'celsius',
    locationMode: 'auto',
    customLocation: null,
    alertsEnabled: true,
    alertLeadTimeMinutes: 60,
    ...overrides,
  };
}

function makeGrid(): WindGrid {
  const start = new Date('2026-06-03T08:00:00Z');
  return {
    data: [30, 12, 12, 30].map(speed => Array.from({ length: 18 }, () => speed)),
    times: [0, 1, 2, 3].map(index => new Date(start.getTime() + index * 60 * 60 * 1000)),
    modelCount: 6,
    temperature: [20, 20, 20, 20],
    weatherCode: [1, 1, 1, 1],
    windGust: [32, 14, 14, 32],
  };
}

describe('syncFlyableWindowNotifications', () => {
  it('cancels known alerts when alerts are disabled', async () => {
    const cancel = vi.fn();

    await syncFlyableWindowNotifications({
      grid: makeGrid(),
      settings: makeSettings({ alertsEnabled: false }),
      now: new Date('2026-06-03T07:00:00Z'),
      delivery: { type: 'browser', permission: 'granted', requestPermission: vi.fn(), schedule: vi.fn(), cancel },
    });

    expect(cancel).toHaveBeenCalledWith(['flyable-window-2026-06-03T09:00:00.000Z']);
  });

  it('requests browser permission and schedules reminders when granted', async () => {
    const schedule = vi.fn();
    const requestPermission = vi.fn(async () => 'granted' as NotificationPermission);

    await syncFlyableWindowNotifications({
      grid: makeGrid(),
      settings: makeSettings(),
      now: new Date('2026-06-03T07:00:00Z'),
      delivery: { type: 'browser', permission: 'default', requestPermission, schedule, cancel: vi.fn() },
    });

    expect(requestPermission).toHaveBeenCalledOnce();
    expect(schedule).toHaveBeenCalledWith(expect.objectContaining({
      id: 'flyable-window-2026-06-03T09:00:00.000Z',
      title: 'Flyable window soon',
    }));
  });

  it('does not schedule browser reminders when permission is denied', async () => {
    const schedule = vi.fn();

    await syncFlyableWindowNotifications({
      grid: makeGrid(),
      settings: makeSettings(),
      now: new Date('2026-06-03T07:00:00Z'),
      delivery: {
        type: 'browser',
        permission: 'denied',
        requestPermission: vi.fn(),
        schedule,
        cancel: vi.fn(),
      },
    });

    expect(schedule).not.toHaveBeenCalled();
  });

  it('uses native delivery when supplied', async () => {
    const scheduleMany = vi.fn();

    await syncFlyableWindowNotifications({
      grid: makeGrid(),
      settings: makeSettings(),
      now: new Date('2026-06-03T07:00:00Z'),
      delivery: {
        type: 'native',
        permission: 'granted',
        requestPermission: vi.fn(),
        scheduleMany,
        cancel: vi.fn(),
      },
    });

    expect(scheduleMany).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'flyable-window-2026-06-03T09:00:00.000Z' }),
    ]);
  });
});
