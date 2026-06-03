import type { WindGrid } from '../types';
import { selectedHourForecast } from '../windGrid';

export interface FlyableWindowAlertInput {
  grid: WindGrid;
  thresholdKmh: number;
  maxAltitudeM: number;
  alertsEnabled: boolean;
  alertLeadTimeMinutes: number;
  now: Date;
}

export interface PlannedFlyableWindowAlert {
  id: string;
  title: string;
  body: string;
  scheduledAt: Date;
  windowStart: Date;
  windowEnd: Date;
}

export function planFlyableWindowAlerts(input: FlyableWindowAlertInput): PlannedFlyableWindowAlert[] {
  if (!input.alertsEnabled) return [];

  const windows: Array<{ startIndex: number; endIndex: number }> = [];
  let startIndex: number | null = null;

  for (let index = 0; index < input.grid.times.length; index++) {
    const forecast = selectedHourForecast(
      input.grid,
      index,
      input.thresholdKmh,
      input.maxAltitudeM,
    );

    if (forecast.verdict === 'fly') {
      if (startIndex === null) startIndex = index;
      continue;
    }

    if (startIndex !== null) {
      windows.push({ startIndex, endIndex: index });
      startIndex = null;
    }
  }

  if (startIndex !== null) {
    windows.push({ startIndex, endIndex: input.grid.times.length });
  }

  const leadMs = input.alertLeadTimeMinutes * 60 * 1000;
  return windows
    .map((window) => {
      const windowStart = input.grid.times[window.startIndex];
      const windowEnd = input.grid.times[window.endIndex] ?? new Date(windowStart.getTime() + 60 * 60 * 1000);
      return {
        windowStart,
        windowEnd,
        scheduledAt: new Date(windowStart.getTime() - leadMs),
      };
    })
    .filter((window) => window.windowEnd.getTime() - window.windowStart.getTime() > 60 * 60 * 1000)
    .filter((window) => window.scheduledAt.getTime() >= input.now.getTime())
    .slice(0, 3)
    .map((window) => ({
      id: `flyable-window-${window.windowStart.toISOString()}`,
      title: 'Flyable window soon',
      body: `Green window starts at ${window.windowStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      scheduledAt: window.scheduledAt,
      windowStart: window.windowStart,
      windowEnd: window.windowEnd,
    }));
}
