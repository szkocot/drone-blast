<script lang="ts">
  import { formatForecastFreshness } from '../services/forecastFreshness';

  export let fetchedAt: number | undefined = undefined;
  export let stale = false;
  export let onRefresh: () => void = () => {};

  $: freshness = formatForecastFreshness({ fetchedAt, stale });
</script>

{#if freshness}
  <div class="freshness" class:warning={freshness.tone === 'warning'}>
    <span>{freshness.label}</span>
    {#if stale}
      <button type="button" on:click={onRefresh}>Refresh</button>
    {/if}
  </div>
{/if}

<style>
  .freshness {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin: 0 12px 8px;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--surface2);
    color: var(--text-muted);
    font-size: 12px;
    font-weight: 700;
  }

  .freshness.warning {
    border-color: var(--warn-border);
    background: var(--warn-tint);
    color: var(--text);
  }

  button {
    padding: 6px 10px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
  }

  @media (min-width: 1024px) {
    .freshness {
      margin: 0 20px 10px;
    }
  }
</style>
