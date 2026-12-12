import type { EventStatus } from '../../domain/schedule/types';

const LABELS: Record<EventStatus, string> = {
  planned: 'Запланировано',
  completed: 'Выполнено',
  rescheduled: 'Перенесено',
  missed: 'Пропущено',
  edited: 'Изменено вручную',
};

export function StatusBadge({ status }: { status: EventStatus }) {
  return <span className={`status status--${status}`}>{LABELS[status]}</span>;
}
