import { addCalendarDays, addCalendarMonths, addCalendarYears, compareDates } from './dates';
import type { IsoDate } from './dates';
import type { AppSettings, BcgAdministration, BcgEvent } from './types';

const SWOG_MONTHS = {
  1: [3, 6, 12],
  3: [3, 6, 12, 18, 24, 30, 36],
} as const;

export function generateBcgSchedule(settings: AppSettings, now = new Date().toISOString()): BcgEvent[] {
  const inductionDates = Array.from({ length: 6 }, (_, index) =>
    addCalendarDays(settings.inductionStartDate, index * 7),
  );
  const induction: BcgEvent[] = inductionDates.map((plannedDate, index) => ({
    id: `induction-${index + 1}`,
    kind: 'induction',
    regimen: settings.regimen,
    plannedDate,
    status: 'planned',
    seriesId: 'induction',
    sequence: index + 1,
    createdAt: now,
    updatedAt: now,
  }));

  if (settings.regimen === 'swog') {
    return [...induction, ...generateSwogMaintenance(settings, now)].sort(sortEvents);
  }

  if (!settings.previousBcgDate) {
    throw new Error('Для ежемесячного режима укажите дату предыдущего введения БЦЖ');
  }

  const endDate = addCalendarYears(settings.inductionStartDate, settings.durationYears);
  const monthly: BcgEvent[] = [];
  let nextDate = addCalendarMonths(settings.previousBcgDate, 1);
  const inductionDatesSet = new Set(inductionDates);

  while (compareDates(nextDate, endDate) <= 0) {
    if (!inductionDatesSet.has(nextDate)) {
      monthly.push({
        id: `monthly-${nextDate}`,
        kind: 'maintenance',
        regimen: 'monthly',
        plannedDate: nextDate,
        status: 'planned',
        seriesId: `monthly-${nextDate}`,
        sequence: monthly.length + 1,
        createdAt: now,
        updatedAt: now,
      });
    }
    nextDate = addCalendarMonths(nextDate, 1);
  }

  return [...induction, ...monthly].sort(sortEvents);
}

function generateSwogMaintenance(settings: AppSettings, now: string): BcgEvent[] {
  return SWOG_MONTHS[settings.durationYears].flatMap((month) => {
    const firstDate = addCalendarMonths(settings.inductionStartDate, month);
    return [0, 1, 2].map((index): BcgEvent => ({
      id: `swog-${month}-${index + 1}`,
      kind: 'maintenance',
      regimen: 'swog',
      plannedDate: addCalendarDays(firstDate, index * 7),
      status: 'planned',
      seriesId: `swog-${month}`,
      seriesMonth: month,
      sequence: index + 1,
      createdAt: now,
      updatedAt: now,
    }));
  });
}

export function reconcileBcgSchedule(
  generated: BcgEvent[],
  existing: BcgEvent[],
  administrations: BcgAdministration[],
): BcgEvent[] {
  const existingById = new Map(existing.map((event) => [event.id, event]));
  const recordedEventIds = new Set(administrations.map((record) => record.eventId));
  const generatedIds = new Set(generated.map((event) => event.id));

  const merged = generated.map((event) => {
    const previous = existingById.get(event.id);
    if (!previous) return event;
    if (previous.status !== 'planned' || recordedEventIds.has(previous.id)) return previous;
    return { ...event, createdAt: previous.createdAt };
  });

  const historical = existing.filter(
    (event) =>
      !generatedIds.has(event.id) &&
      (event.status !== 'planned' || recordedEventIds.has(event.id)),
  );

  return [...merged, ...historical].sort(sortEvents);
}

export function completeBcgEvent(
  event: BcgEvent,
  actualDate: IsoDate,
  now = new Date().toISOString(),
): { event: BcgEvent; administration: BcgAdministration } {
  return {
    event: { ...event, status: 'completed', updatedAt: now },
    administration: {
      id: `bcg-record-${event.id}`,
      eventId: event.id,
      actualDate,
      createdAt: now,
    },
  };
}

export function changeBcgDate(
  event: BcgEvent,
  plannedDate: IsoDate,
  mode: 'rescheduled' | 'edited',
  now = new Date().toISOString(),
): BcgEvent {
  return { ...event, plannedDate, status: mode, updatedAt: now };
}

export function markBcgMissed(event: BcgEvent, now = new Date().toISOString()): BcgEvent {
  return { ...event, status: 'missed', updatedAt: now };
}

export function getNextBcgEvent(events: BcgEvent[], today: IsoDate): BcgEvent | undefined {
  return [...events]
    .filter(isUpcoming)
    .filter((event) => compareDates(event.plannedDate, today) >= 0)
    .sort(sortEvents)[0];
}

export function isUpcoming(event: BcgEvent): boolean {
  return event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited';
}

export function sortEvents(left: BcgEvent, right: BcgEvent): number {
  return compareDates(left.plannedDate, right.plannedDate) || left.id.localeCompare(right.id);
}
