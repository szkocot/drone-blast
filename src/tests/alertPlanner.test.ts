import { describe, expect, it } from 'vitest';
import { planFlyableWindowAlerts } from '../lib/services/alertPlanner';
import type { WindGrid } from '../lib/types';

function makeGrid(speeds: number[], start = new Date('2026-06-03T08:00:00Z')): WindGrid {
  return {
    data: speeds.map(speed => Array.from({ length: 18 }, () => speed)),
    times: speeds.map((_, index) => new Date(start.getTime() + index * 60 * 60 * 1000)),
    modelCount: 6,
    temperature: speeds.map(() => 20),
    weatherCode: speeds.map(() => 1),
    windGust: speeds.map(speed => speed + 2),
  };
}

describe('planFlyableWindowAlerts', () => {
  it('returns no reminders when alerts are disabled', () => {
    const alerts = planFlyableWindowAlerts({
      grid: makeGrid([10, 10, 10]),
      thresholdKmh: 25,
      maxAltitudeM: 180,
      alertsEnabled: false,
      alertLeadTimeMinutes: 60,
      now: new Date('2026-06-03T07:00:00Z'),
    });

    expect(alerts).toEqual([]);
  });

  it('creates a reminder before a future flyable window', () => {
    const alerts = planFlyableWindowAlerts({
      grid: makeGrid([30, 12, 12, 30]),
      thresholdKmh: 25,
      maxAltitudeM: 180,
      alertsEnabled: true,
      alertLeadTimeMinutes: 60,
      now: new Date('2026-06-03T07:00:00Z'),
    });

    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      id: 'flyable-window-2026-06-03T09:00:00.000Z',
      title: 'Flyable window soon',
      scheduledAt: new Date('2026-06-03T08:00:00Z'),
      windowStart: new Date('2026-06-03T09:00:00Z'),
      windowEnd: new Date('2026-06-03T11:00:00Z'),
    });
  });

  it('skips reminders whose lead time is already in the past', () => {
    const alerts = planFlyableWindowAlerts({
      grid: makeGrid([12, 12, 30]),
      thresholdKmh: 25,
      maxAltitudeM: 180,
      alertsEnabled: true,
      alertLeadTimeMinutes: 60,
      now: new Date('2026-06-03T07:30:00Z'),
    });

    expect(alerts).toEqual([]);
  });

  it('ignores flyable periods shorter than one hour', () => {
    const alerts = planFlyableWindowAlerts({
      grid: makeGrid([12, 30, 12]),
      thresholdKmh: 25,
      maxAltitudeM: 180,
      alertsEnabled: true,
      alertLeadTimeMinutes: 0,
      now: new Date('2026-06-03T07:00:00Z'),
    });

    expect(alerts).toEqual([]);
  });

  it('limits output to three reminders', () => {
    const alerts = planFlyableWindowAlerts({
      grid: makeGrid([12, 12, 30, 12, 12, 30, 12, 12, 30, 12, 12]),
      thresholdKmh: 25,
      maxAltitudeM: 180,
      alertsEnabled: true,
      alertLeadTimeMinutes: 0,
      now: new Date('2026-06-03T07:00:00Z'),
    });

    expect(alerts).toHaveLength(3);
  });
});
