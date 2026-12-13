import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { futureReminders, reminderId, notificationTime } from './reminders';
import type { NotificationPermission, NotificationService, Reminder } from './types';

class NativeNotificationService implements NotificationService {
  async getPermission(): Promise<NotificationPermission> {
    const result = await LocalNotifications.checkPermissions();
    return result.display === 'granted' ? 'granted' : result.display === 'denied' ? 'denied' : 'prompt';
  }

  async requestPermission(): Promise<NotificationPermission> {
    const result = await LocalNotifications.requestPermissions();
    return result.display === 'granted' ? 'granted' : result.display === 'denied' ? 'denied' : 'prompt';
  }

  async synchronize(reminders: Reminder[]): Promise<void> {
    if ((await this.getPermission()) !== 'granted') return;
    await this.cancelAll();
    const notifications = futureReminders(reminders).map((reminder) => ({
      id: reminderId(reminder.id),
      title: reminder.title,
      body: reminder.body,
      schedule: { at: notificationTime(reminder.date, reminder.hour), allowWhileIdle: true },
      extra: { eventId: reminder.id },
    }));
    if (notifications.length > 0) await LocalNotifications.schedule({ notifications });
  }

  async cancelAll(): Promise<void> {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
    }
  }
}

class WebNotificationService implements NotificationService {
  private timers = new Map<string, number>();

  async getPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission === 'granted'
      ? 'granted'
      : Notification.permission === 'denied'
        ? 'denied'
        : 'prompt';
  }

  async requestPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) return 'unsupported';
    const permission = await Notification.requestPermission();
    return permission === 'granted' ? 'granted' : permission === 'denied' ? 'denied' : 'prompt';
  }

  async synchronize(reminders: Reminder[]): Promise<void> {
    this.cancelAll();
    if ((await this.getPermission()) !== 'granted') return;
    futureReminders(reminders).forEach((reminder) => {
      const delay = notificationTime(reminder.date, reminder.hour).getTime() - Date.now();
      if (delay > 2_147_483_647) return;
      const timer = window.setTimeout(() => void this.show(reminder), delay);
      this.timers.set(reminder.id, timer);
    });
  }

  async cancelAll(): Promise<void> {
    this.timers.forEach((timer) => window.clearTimeout(timer));
    this.timers.clear();
  }

  private async show(reminder: Reminder): Promise<void> {
    const options = { body: reminder.body, icon: `${import.meta.env.BASE_URL}pwa-192.png`, tag: reminder.id };
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(reminder.title, options);
    } else {
      new Notification(reminder.title, options);
    }
  }
}

export function createNotificationService(): NotificationService {
  return Capacitor.isNativePlatform()
    ? new NativeNotificationService()
    : new WebNotificationService();
}
