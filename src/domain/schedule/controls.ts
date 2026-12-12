import { addCalendarMonths, addCalendarYears, compareDates } from './dates';
import type { IsoDate } from './dates';
import type { AppSettings, ControlAssessment, ControlEvent } from './types';

export function generateControlSchedule(
  settings: AppSettings,
  now = new Date().toISOString(),
): ControlEvent[] {
  const startDate = settings.lastControlDate ?? settings.lastTurDate;
  const therapyEnd = addCalendarYears(settings.inductionStartDate, settings.durationYears);
  const events: ControlEvent[] = [];
  let nextDate = addCalendarMonths(startDate, 3);

  while (compareDates(nextDate, therapyEnd) <= 0) {
    events.push({
      id: `control-${nextDate}`,
      plannedDate: nextDate,
      status: 'planned',
      sequence: events.length + 1,
      includes: ['cystoscopy', 'urine-cytology'],
      createdAt: now,
      updatedAt: now,
    });
    nextDate = addCalendarMonths(nextDate, 3);
  }

  return events.sort(sortControls);
}

export function reconcileControlSchedule(
  generated: ControlEvent[],
  existing: ControlEvent[],
  assessments: ControlAssessment[],
): ControlEvent[] {
  const existingById = new Map(existing.map((event) => [event.id, event]));
  const recordedEventIds = new Set(assessments.map((record) => record.eventId));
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
  return [...merged, ...historical].sort(sortControls);
}

export function completeControlEvent(
  event: ControlEvent,
  actualDate: IsoDate,
  now = new Date().toISOString(),
): { event: ControlEvent; assessment: ControlAssessment } {
  return {
    event: { ...event, status: 'completed', updatedAt: now },
    assessment: {
      id: `control-record-${event.id}`,
      eventId: event.id,
      actualDate,
      includes: ['cystoscopy', 'urine-cytology'],
      createdAt: now,
    },
  };
}

export function changeControlDate(
  event: ControlEvent,
  plannedDate: IsoDate,
  mode: 'rescheduled' | 'edited',
  now = new Date().toISOString(),
): ControlEvent {
  return { ...event, plannedDate, status: mode, updatedAt: now };
}

export function markControlMissed(event: ControlEvent, now = new Date().toISOString()): ControlEvent {
  return { ...event, status: 'missed', updatedAt: now };
}

export function getNextControlEvent(events: ControlEvent[], today: IsoDate): ControlEvent | undefined {
  return [...events]
    .filter(
      (event) =>
        (event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited') &&
        compareDates(event.plannedDate, today) >= 0,
    )
    .sort(sortControls)[0];
}

export function sortControls(left: ControlEvent, right: ControlEvent): number {
  return compareDates(left.plannedDate, right.plannedDate) || left.id.localeCompare(right.id);
}
