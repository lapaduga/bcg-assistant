import { addCalendarMonths, addCalendarYears, compareDates } from './dates';
import type { IsoDate } from './dates';
import type { AppSettings, ControlAssessment, ControlEvent } from './types';
import { reconcilePlannedEvents } from './reconcile';

export function generateControlSchedule(
  settings: AppSettings,
  now = new Date().toISOString(),
): ControlEvent[] {
  const inductionStartDate = settings.inductionStartDate;
  if (!inductionStartDate) return [];
  const startDate = settings.lastControlDate ?? settings.lastTurDate;
  const therapyEnd = addCalendarYears(inductionStartDate, settings.durationYears);
  const events: ControlEvent[] = [];
  let nextDate = addCalendarMonths(startDate, 3);

  while (compareDates(nextDate, therapyEnd) <= 0) {
    if (compareDates(nextDate, inductionStartDate) >= 0) {
      events.push({
        id: `control-${nextDate}`,
        plannedDate: nextDate,
        status: 'planned',
        sequence: events.length + 1,
        includes: ['cystoscopy', 'urine-cytology'],
        createdAt: now,
        updatedAt: now,
      });
    }
    nextDate = addCalendarMonths(nextDate, 3);
  }

  return events.sort(sortControls);
}

export function reconcileControlSchedule(
  generated: ControlEvent[],
  existing: ControlEvent[],
  assessments: ControlAssessment[],
): ControlEvent[] {
  return reconcilePlannedEvents(generated, existing, assessments);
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

export function applyControlCompletion(
  settings: AppSettings,
  existingEvents: ControlEvent[],
  existingAssessments: ControlAssessment[],
  completion: { event: ControlEvent; assessment: ControlAssessment },
  now = new Date().toISOString(),
): { settings: AppSettings; controlEvents: ControlEvent[]; controlAssessments: ControlAssessment[] } {
  const controlAssessments = [
    ...existingAssessments.filter((record) => record.eventId !== completion.assessment.eventId),
    completion.assessment,
  ];
  const latestActualDate = controlAssessments.reduce(
    (latest, record) => compareDates(record.actualDate, latest) > 0 ? record.actualDate : latest,
    settings.lastControlDate ?? completion.assessment.actualDate,
  );
  const nextSettings = { ...settings, lastControlDate: latestActualDate, updatedAt: now };
  const existingWithCompletion = existingEvents.map((event) =>
    event.id === completion.event.id ? completion.event : event,
  );
  const generated = generateControlSchedule(nextSettings, now);
  return {
    settings: nextSettings,
    controlEvents: reconcileControlSchedule(generated, existingWithCompletion, controlAssessments),
    controlAssessments,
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
