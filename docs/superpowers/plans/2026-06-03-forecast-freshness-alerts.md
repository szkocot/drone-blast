# Forecast Freshness and Alerts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add visible forecast freshness/stale-cache status and opt-in flyable-window notifications for web/PWA and Android native builds.

**Architecture:** Keep forecast freshness as metadata in the existing cache and `FetchState`. Add pure alert planning in a new service, then route delivery through a small notification gateway that prefers Capacitor Local Notifications and falls back to browser notifications.

**Tech Stack:** Svelte 5, TypeScript, Vitest, Vite PWA, Capacitor 8, `@capacitor/local-notifications`.

---

## File Structure

- Modify `src/lib/services/forecastCache.ts`: return `fetchedAt` from cache reads.
- Modify `src/lib/stores/windStore.ts`: propagate `fetchedAt` and `stale` in loaded fetch state.
- Modify `src/lib/types.ts`: add alert settings and fetch freshness fields.
- Modify `src/lib/stores/settingsStore.ts`: add alert defaults.
- Create `src/lib/services/alertPlanner.ts`: pure flyable-window reminder planning.
- Create `src/lib/services/notificationService.ts`: permission, cancel, and schedule bridge for web/native notifications.
- Create `src/lib/components/ForecastFreshnessBanner.svelte`: compact freshness/status display.
- Modify `src/lib/components/SettingsSheet.svelte`: alert controls.
- Modify `src/App.svelte`: display freshness and sync alerts when forecast/settings change.
- Add tests in `src/tests/forecastCache.test.ts`, `src/tests/settingsStore.test.ts`, `src/tests/alertPlanner.test.ts`, and `src/tests/notificationService.test.ts`.

## Tasks

### Task 1: Forecast Cache Metadata

- [x] Add tests asserting `read` and `readStale` return `fetchedAt`.
- [x] Update `forecastCache` return types to include `fetchedAt`.
- [x] Update `FetchState.loaded` to include `fetchedAt` and optional `stale`.
- [x] Propagate metadata in every `windStore` loaded state.
- [x] Run `npm test -- src/tests/forecastCache.test.ts src/tests/windStore.test.ts --run`.

### Task 2: Alert Settings

- [x] Add alert setting types: `alertsEnabled`, `alertLeadTimeMinutes`.
- [x] Add defaults with alerts disabled and 60-minute lead time.
- [x] Add settings tests for defaults.
- [x] Add settings UI controls in `SettingsSheet`.
- [x] Run `npm test -- src/tests/settingsStore.test.ts --run`.

### Task 3: Alert Planner

- [x] Write failing tests for future flyable-window detection.
- [x] Implement `planFlyableWindowAlerts`.
- [x] Cover lead-time skipping, disabled alerts, short-window filtering, and max three reminders.
- [x] Run `npm test -- src/tests/alertPlanner.test.ts --run`.

### Task 4: Notification Gateway

- [x] Install `@capacitor/local-notifications`.
- [x] Write tests for browser fallback permission and scheduling.
- [x] Implement `notificationService` with cancellation and native-preferred delivery.
- [x] Run `npm test -- src/tests/notificationService.test.ts --run`.

### Task 5: UI Integration

- [x] Add `ForecastFreshnessBanner`.
- [x] Render it in `App.svelte` when loaded state has cache metadata.
- [x] Sync notifications after forecast/settings changes without duplicate scheduling.
- [x] Run component-adjacent tests if needed, then `npm run check`.

### Task 6: Final Verification

- [x] Run `npm test -- --run`.
- [x] Run `npm run build`.
- [x] Run `npm run check`.
- [x] Inspect `git diff` for unrelated changes.

## Self-Review

- Spec coverage: freshness metadata, stale fallback UI, alert settings, pure planning, web/native notification delivery, and tests are covered.
- Placeholder scan: no placeholder tasks remain.
- Type consistency: settings use `alertsEnabled` and `alertLeadTimeMinutes`; fetch state uses `fetchedAt` and `stale`.
