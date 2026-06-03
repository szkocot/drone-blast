# Forecast Freshness and Alerts Design

## Goal

Make Drone Blast more reliable when connectivity is poor and let pilots opt into reminders for upcoming flyable forecast windows. The feature covers both browser/PWA notifications and Android native local notifications through Capacitor.

## Scope

- Show whether the displayed forecast came from fresh network data, fresh cache, or stale fallback cache.
- Preserve the original forecast cache timestamp and surface it in app state.
- Add user settings for alerts.
- Schedule a small set of local reminders for upcoming flyable windows.
- Use the browser Notification API on web/PWA and Capacitor Local Notifications on Android when available.

## Non-Goals

- No push notifications or server-side scheduling.
- No background forecast fetching while the app is closed.
- No saved locations or multi-profile alert rules in this pass.
- No remote weather API caching in the service worker.

## Forecast Freshness

`forecastCache` will return `fetchedAt` alongside cached `windGrid` and `modelCount`. `windStore` will include freshness metadata in `FetchState.loaded`:

- `fromCache`: true when rendered from cache.
- `stale`: true when cache is older than the normal TTL and used because network fetch failed.
- `fetchedAt`: epoch milliseconds for the original forecast write.

The UI will display a compact freshness banner/status near the existing warning banner:

- Fresh network: no extra warning required.
- Fresh cache: "Updated Xm ago" in neutral styling.
- Stale fallback: "Offline forecast - updated Xh ago" with warning styling and a refresh action.

Manual retry keeps using the existing `requestLocation(true)` path and forces a network attempt.

## Alert Settings

Settings gain a focused alert section:

- Enable/disable flyable-window alerts.
- Lead time: at window start, 30 minutes before, or 1 hour before.
- Minimum verdict: only `FLY` windows for this version.

Defaults keep alerts off.

## Alert Detection

A new pure service will scan the existing `WindGrid` using `selectedHourForecast` and the user's threshold/max altitude. It will find contiguous future `FLY` periods, collapse them into windows, and return at most three reminders. Each reminder has:

- stable id
- title
- body
- scheduled time
- forecast window start/end

Reminders scheduled in the past are skipped. Windows shorter than one hour are ignored.

## Notification Delivery

A small notification service will provide one public function:

`syncFlyableWindowNotifications(grid, settings, now)`

When alerts are disabled, it cancels previously scheduled Drone Blast flyable-window notifications.

When alerts are enabled:

- Request permission only after the user enables alerts.
- Use Capacitor Local Notifications if running on a native platform and the plugin is available.
- Use browser notifications where supported as a fallback.
- Degrade silently when notifications are unsupported or permission is denied, while keeping settings intact.

## UI Behavior

The settings sheet will show alert controls. Enabling alerts immediately requests permission and schedules reminders for the current forecast. Changing threshold, altitude, lead time, or forecast data re-syncs reminders.

The app will not schedule duplicate reminders. Syncing replaces the previous Drone Blast alert set.

## Testing

- Cache tests cover timestamp round-trip and stale/fresh metadata.
- Wind alert planner tests cover window detection, lead-time skipping, max reminder count, and disabled alerts.
- Settings tests cover alert defaults.
- Notification service tests cover browser fallback behavior with mocked permission and scheduling APIs.
- Existing store and build checks must pass.
