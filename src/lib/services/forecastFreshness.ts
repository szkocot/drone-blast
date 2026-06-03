export interface ForecastFreshnessInput {
  fetchedAt?: number;
  stale?: boolean;
}

export interface ForecastFreshnessLabel {
  tone: 'neutral' | 'warning';
  label: string;
}

function ageLabel(ageMs: number): string {
  const minutes = Math.max(0, Math.floor(ageMs / (60 * 1000)));
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

export function formatForecastFreshness(
  input: ForecastFreshnessInput,
  now = new Date(),
): ForecastFreshnessLabel | null {
  if (!input.fetchedAt) return null;

  const age = ageLabel(now.getTime() - input.fetchedAt);
  if (input.stale) {
    return {
      tone: 'warning',
      label: `Offline forecast - updated ${age}`,
    };
  }

  return {
    tone: 'neutral',
    label: `Updated ${age}`,
  };
}
