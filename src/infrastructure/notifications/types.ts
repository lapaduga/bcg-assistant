import type { IsoDate } from '../../domain/schedule/dates';

export type NotificationPermission = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface Reminder {
  id: string;
  date: IsoDate;
  hour: number;
  title: string;
  body: string;
}

export interface NotificationService {
  getPermission(): Promise<NotificationPermission>;
  requestPermission(): Promise<NotificationPermission>;
  synchronize(reminders: Reminder[]): Promise<void>;
  cancelAll(): Promise<void>;
}
