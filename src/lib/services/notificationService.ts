import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Settings, WindGrid } from '../types';
import { planFlyableWindowAlerts, type PlannedFlyableWindowAlert } from './alertPlanner';

type BrowserDelivery = {
  type: 'browser';
  permission: NotificationPermission | 'unsupported';
  requestPermission: () => Promise<NotificationPermission>;
  schedule: (alert: PlannedFlyableWindowAlert) => void;
  cancel: (ids: string[]) => void;
};

type NativeDelivery = {
  type: 'native';
  permission: NotificationPermission | 'unsupported';
  requestPermission: () => Promise<NotificationPermission>;
  scheduleMany: (alerts: PlannedFlyableWindowAlert[]) => Promise<void> | void;
  cancel: (ids: string[]) => Promise<void> | void;
};

export type NotificationDelivery = BrowserDelivery | NativeDelivery;

export interface SyncFlyableWindowNotificationsInput {
  grid: WindGrid;
  settings: Settings;
  now?: Date;
  delivery?: NotificationDelivery;
}

const timeoutIds = new Map<string, ReturnType<typeof setTimeout>>();

function numericId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) {
    hash = ((hash << 5) - hash + id.charCodeAt(index)) | 0;
  }
  return Math.abs(hash) || 1;
}

function createBrowserDelivery(): BrowserDelivery {
  const supported = typeof Notification !== 'undefined';
  return {
    type: 'browser',
    permission: supported ? Notification.permission : 'unsupported',
    requestPermission: () => supported ? Notification.requestPermission() : Promise.resolve('denied'),
    schedule: (alert) => {
      const delay = alert.scheduledAt.getTime() - Date.now();
      if (delay < 0 || !supported) return;
      if (timeoutIds.has(alert.id)) clearTimeout(timeoutIds.get(alert.id));
      const timeoutId = setTimeout(() => {
        void navigator.serviceWorker?.ready
          .then((registration) => registration.showNotification(alert.title, { body: alert.body }))
          .catch(() => {
            new Notification(alert.title, { body: alert.body });
          });
        timeoutIds.delete(alert.id);
      }, delay);
      timeoutIds.set(alert.id, timeoutId);
    },
    cancel: (ids) => {
      for (const id of ids) {
        const timeoutId = timeoutIds.get(id);
        if (timeoutId) clearTimeout(timeoutId);
        timeoutIds.delete(id);
      }
    },
  };
}

function createNativeDelivery(): NativeDelivery {
  return {
    type: 'native',
    permission: 'default',
    requestPermission: async () => {
      const result = await LocalNotifications.requestPermissions();
      return result.display === 'granted' ? 'granted' : 'denied';
    },
    scheduleMany: async (alerts) => {
      await LocalNotifications.schedule({
        notifications: alerts.map((alert) => ({
          id: numericId(alert.id),
          title: alert.title,
          body: alert.body,
          schedule: { at: alert.scheduledAt },
        })),
      });
    },
    cancel: async (ids) => {
      await LocalNotifications.cancel({
        notifications: ids.map((id) => ({ id: numericId(id) })),
      });
    },
  };
}

function defaultDelivery(): NotificationDelivery {
  if (Capacitor.isNativePlatform()) return createNativeDelivery();
  return createBrowserDelivery();
}

async function ensurePermission(delivery: NotificationDelivery): Promise<boolean> {
  if (delivery.permission === 'unsupported') return false;
  if (delivery.permission === 'granted') return true;
  if (delivery.permission === 'denied') return false;
  return (await delivery.requestPermission()) === 'granted';
}

export async function syncFlyableWindowNotifications({
  grid,
  settings,
  now = new Date(),
  delivery = defaultDelivery(),
}: SyncFlyableWindowNotificationsInput): Promise<void> {
  const plannedAlerts = planFlyableWindowAlerts({
    grid,
    thresholdKmh: settings.thresholdKmh,
    maxAltitudeM: settings.maxAltitudeM,
    alertsEnabled: settings.alertsEnabled,
    alertLeadTimeMinutes: settings.alertLeadTimeMinutes,
    now,
  });

  const cancellableAlerts = plannedAlerts.length > 0
    ? plannedAlerts
    : planFlyableWindowAlerts({
      grid,
      thresholdKmh: settings.thresholdKmh,
      maxAltitudeM: settings.maxAltitudeM,
      alertsEnabled: true,
      alertLeadTimeMinutes: settings.alertLeadTimeMinutes,
      now,
    });
  await delivery.cancel(cancellableAlerts.map((alert) => alert.id));

  if (!settings.alertsEnabled || plannedAlerts.length === 0) return;
  if (!(await ensurePermission(delivery))) return;

  if (delivery.type === 'native') {
    await delivery.scheduleMany(plannedAlerts);
    return;
  }

  for (const alert of plannedAlerts) {
    delivery.schedule(alert);
  }
}
