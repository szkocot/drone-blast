import { describe, expect, it } from 'vitest';
import { formatForecastFreshness } from '../lib/services/forecastFreshness';

describe('formatForecastFreshness', () => {
  it('returns null for network forecasts without cache metadata', () => {
    expect(formatForecastFreshness({}, new Date('2026-06-03T10:00:00Z'))).toBeNull();
  });

  it('formats fresh cached forecasts in minutes', () => {
    expect(formatForecastFreshness({
      fetchedAt: new Date('2026-06-03T09:45:00Z').getTime(),
      stale: false,
    }, new Date('2026-06-03T10:00:00Z'))).toEqual({
      tone: 'neutral',
      label: 'Updated 15 min ago',
    });
  });

  it('formats stale forecasts in hours', () => {
    expect(formatForecastFreshness({
      fetchedAt: new Date('2026-06-03T07:00:00Z').getTime(),
      stale: true,
    }, new Date('2026-06-03T10:15:00Z'))).toEqual({
      tone: 'warning',
      label: 'Offline forecast - updated 3h ago',
    });
  });
});
