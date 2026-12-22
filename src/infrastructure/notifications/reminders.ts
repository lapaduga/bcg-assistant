import { addCalendarDays, compareDates, todayIso } from '../../domain/schedule/dates';
import type { IsoDate } from '../../domain/schedule/dates';
import { isUpcoming } from '../../domain/schedule/bcg';
import type { AppData } from '../../domain/schedule/types';
import type { Reminder } from './types';

interface ReminderEvent {
  id: string;
  date: IsoDate;
  kind: 'bcg' | 'control';
}

export const QUALITY_OF_LIFE_REMINDER_HOUR = 10;
export const QUALITY_OF_LIFE_REMINDER_DAYS = 7;

export function buildReminders(data: AppData, today = todayIso()): Reminder[] {
  const bcg = data.bcgEvents
    .filter(isUpcoming)
    .filter((event) => compareDates(event.plannedDate, today) >= 0)
    .flatMap((event) => remindersForEvent({ id: event.id, date: event.plannedDate, kind: 'bcg' }));
  const controls = data.controlEvents
    .filter(
      (event) =>
        (event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited') &&
        compareDates(event.plannedDate, today) >= 0,
    )
    .flatMap((event) => remindersForEvent({ id: event.id, date: event.plannedDate, kind: 'control' }));
  const qualityOfLife = buildQualityOfLifeReminders(data, today);
  return [...bcg, ...controls, ...qualityOfLife]
    .filter((reminder) => compareDates(reminder.date, today) >= 0)
    .sort((left, right) => compareDates(left.date, right.date) || left.hour - right.hour);
}

function buildQualityOfLifeReminders(data: AppData, today: IsoDate): Reminder[] {
  const completedDates = new Set(data.qualityOfLifeEntries.map((entry) => entry.date));
  return Array.from({ length: QUALITY_OF_LIFE_REMINDER_DAYS }, (_, index) => addCalendarDays(today, index))
    .filter((date) => !completedDates.has(date))
    .map((date) => ({
      id: `qol-${date}`,
      date,
      hour: QUALITY_OF_LIFE_REMINDER_HOUR,
      title: 'Ежедневный опрос о качестве жизни',
      body: 'Пожалуйста, ответьте на вопросы о вашем самочувствии сегодня.',
    }));
}

function remindersForEvent(event: ReminderEvent): Reminder[] {
  const isBcg = event.kind === 'bcg';
  const subject = isBcg ? 'введение БЦЖ' : 'цистоскопия и цитология мочи';
  const title = isBcg ? 'Напоминание о процедуре' : 'Напоминание об обследовании';
  return [
    {
      id: `${event.kind}-${event.id}-${event.date}-day-before`,
      date: addCalendarDays(event.date, -1),
      hour: 18,
      title,
      body: `Завтра запланировано: ${subject}.`,
    },
    {
      id: `${event.kind}-${event.id}-${event.date}-same-day`,
      date: event.date,
      hour: 9,
      title,
      body: `Сегодня запланировано: ${subject}.`,
    },
  ];
}

export function notificationTime(date: string, hour = 9): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, hour, 0, 0, 0);
}

export function futureReminders(reminders: Reminder[], now = new Date()): Reminder[] {
  return reminders.filter((reminder) => notificationTime(reminder.date, reminder.hour).getTime() > now.getTime());
}

export function reminderId(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (Math.imul(31, hash) + value.charCodeAt(index)) | 0;
  }
  return (hash >>> 0) % 2_147_483_647 || 1;
}
