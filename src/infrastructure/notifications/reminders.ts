import { compareDates, todayIso } from '../../domain/schedule/dates';
import { isUpcoming } from '../../domain/schedule/bcg';
import type { AppData } from '../../domain/schedule/types';
import type { Reminder } from './types';

export function buildReminders(data: AppData, today = todayIso()): Reminder[] {
  const bcg = data.bcgEvents
    .filter(isUpcoming)
    .filter((event) => compareDates(event.plannedDate, today) >= 0)
    .map((event): Reminder => ({
      id: `bcg-${event.id}-${event.plannedDate}`,
      date: event.plannedDate,
      title: 'Напоминание о процедуре',
      body: 'Сегодня запланировано введение БЦЖ.',
    }));
  const controls = data.controlEvents
    .filter(
      (event) =>
        (event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited') &&
        compareDates(event.plannedDate, today) >= 0,
    )
    .map((event): Reminder => ({
      id: `control-${event.id}-${event.plannedDate}`,
      date: event.plannedDate,
      title: 'Напоминание об обследовании',
      body: 'Сегодня запланированы цистоскопия и цитология мочи.',
    }));
  return [...bcg, ...controls].sort((left, right) => compareDates(left.date, right.date));
}

export function notificationTime(date: string, hour = 9): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, hour, 0, 0, 0);
}

export function futureReminders(reminders: Reminder[], now = new Date()): Reminder[] {
  return reminders.filter((reminder) => notificationTime(reminder.date).getTime() > now.getTime());
}

export function reminderId(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (Math.imul(31, hash) + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash) || 1;
}
