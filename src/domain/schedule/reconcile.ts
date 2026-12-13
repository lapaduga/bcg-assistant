import { compareDates } from './dates';
import type { IsoDate } from './dates';
import type { EventStatus } from './types';

interface PlannedEvent {
  id: string;
  plannedDate: IsoDate;
  status: EventStatus;
  createdAt: string;
}

interface EventRecord {
  eventId: string;
}

export function reconcilePlannedEvents<Event extends PlannedEvent>(
  generated: Event[],
  existing: Event[],
  records: EventRecord[],
): Event[] {
  const existingById = new Map(existing.map((event) => [event.id, event]));
  const recordedEventIds = new Set(records.map((record) => record.eventId));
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

  return [...merged, ...historical].sort(
    (left, right) => compareDates(left.plannedDate, right.plannedDate) || left.id.localeCompare(right.id),
  );
}
