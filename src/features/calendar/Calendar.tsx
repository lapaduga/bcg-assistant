import { useMemo, useState } from 'react';
import { CalendarClock, Check, ChevronLeft, ChevronRight, CircleAlert, Pencil, XCircle } from 'lucide-react';
import { isUpcoming, markBcgMissed } from '../../domain/schedule/bcg';
import { markControlMissed } from '../../domain/schedule/controls';
import { addCalendarDays, compareDates, dateParts, formatDate, formatShortDate, monthTitle, todayIso } from '../../domain/schedule/dates';
import { DATE_DISCLAIMER } from '../../domain/medical-content/rules';
import type { AppData, BcgAdministration, BcgEvent, ControlAssessment, ControlEvent } from '../../domain/schedule/types';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { StatusBadge } from '../../shared/ui/StatusBadge';
import type { EventAction } from '../dashboard/EventEditor';

interface CalendarProps {
  data: AppData;
  onEdit: (action: EventAction) => void;
  onBcgSave: (event: BcgEvent, administration?: BcgAdministration) => Promise<void>;
  onControlSave: (event: ControlEvent, assessment?: ControlAssessment) => Promise<void>;
}

export function Calendar({ data, onEdit, onBcgSave, onControlSave }: CalendarProps) {
  const today = todayIso();
  const initial = dateParts(today);
  const [visibleMonth, setVisibleMonth] = useState({ year: initial.year, month: initial.month });
  const [selectedDate, setSelectedDate] = useState(today);
  const firstDate = `${visibleMonth.year}-${String(visibleMonth.month).padStart(2, '0')}-01`;
  const offset = (new Date(visibleMonth.year, visibleMonth.month - 1, 1).getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, index) => addCalendarDays(firstDate, index - offset));
  const eventsByDate = useMemo(() => {
    const map = new Map<string, { bcg: BcgEvent[]; controls: ControlEvent[] }>();
    data.bcgEvents.forEach((event) => {
      const item = map.get(event.plannedDate) ?? { bcg: [], controls: [] };
      item.bcg.push(event);
      map.set(event.plannedDate, item);
    });
    data.controlEvents.forEach((event) => {
      const item = map.get(event.plannedDate) ?? { bcg: [], controls: [] };
      item.controls.push(event);
      map.set(event.plannedDate, item);
    });
    return map;
  }, [data.bcgEvents, data.controlEvents]);
  const selected = eventsByDate.get(selectedDate) ?? { bcg: [], controls: [] };

  const moveMonth = (amount: number) => {
    const index = visibleMonth.year * 12 + visibleMonth.month - 1 + amount;
    setVisibleMonth({ year: Math.floor(index / 12), month: (index % 12 + 12) % 12 + 1 });
  };

  return (
    <div className="page-stack">
      <div className="page-heading"><div><p className="eyebrow">План и история</p><h1>Календарь</h1></div></div>
      <div className="info-note">
        <CircleAlert size={18} aria-hidden="true" />
        <p>{DATE_DISCLAIMER}</p>
      </div>
      <Card className="calendar-card">
        <div className="calendar-header">
          <button className="icon-button" onClick={() => moveMonth(-1)} aria-label="Предыдущий месяц"><ChevronLeft aria-hidden="true" /></button>
          <h2>{monthTitle(visibleMonth.year, visibleMonth.month)}</h2>
          <button className="icon-button" onClick={() => moveMonth(1)} aria-label="Следующий месяц"><ChevronRight aria-hidden="true" /></button>
        </div>
        <div className="calendar-weekdays" aria-hidden="true">{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">
          {cells.map((date) => {
            const parts = dateParts(date);
            const dayEvents = eventsByDate.get(date);
            const isSelected = date === selectedDate;
            return (
              <button
                key={date}
                className={`calendar-day ${parts.month !== visibleMonth.month ? 'calendar-day--outside' : ''} ${isSelected ? 'calendar-day--selected' : ''} ${date === today ? 'calendar-day--today' : ''}`}
                onClick={() => {
                  setSelectedDate(date);
                  if (parts.month !== visibleMonth.month) setVisibleMonth({ year: parts.year, month: parts.month });
                }}
                aria-label={`${formatDate(date)}${dayEvents ? `, событий: ${dayEvents.bcg.length + dayEvents.controls.length}` : ''}`}
                aria-pressed={isSelected}
              >
                <span>{parts.day}</span>
                <span className="calendar-day__markers" aria-hidden="true">
                  {dayEvents && dayEvents.bcg.length > 0 && <i className="event-dot event-dot--bcg" />}
                  {dayEvents && dayEvents.controls.length > 0 && <i className="event-dot event-dot--control" />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="calendar-legend"><span><i className="event-dot event-dot--bcg" />БЦЖ</span><span><i className="event-dot event-dot--control" />Обследование</span></div>
      </Card>

      <Card>
        <p className="eyebrow">Выбранный день</p>
        <h2>{formatDate(selectedDate)}</h2>
        {selected.bcg.length === 0 && selected.controls.length === 0 ? (
          <p className="empty-day">На этот день событий нет. Выберите дату со цветной отметкой.</p>
        ) : (
          <div className="day-events">
            {selected.bcg.map((event) => {
              const actual = data.administrations.find((record) => record.eventId === event.id);
              return (
                <article className="day-event" key={event.id}>
                  <div><h3>Введение БЦЖ</h3><StatusBadge status={event.status} /></div>
                  <p>{event.kind === 'induction' ? `Индукция · введение ${event.sequence} из 6` : event.regimen === 'swog' ? `SWOG · месяц ${event.seriesMonth}` : 'Ежемесячное введение'}</p>
                  {actual && <p><strong>Фактически: {formatShortDate(actual.actualDate)}</strong></p>}
                  {isUpcoming(event) && <EventButtons target="bcg" event={event} onEdit={onEdit} onMissed={() => void onBcgSave(markBcgMissed(event))} />}
                </article>
              );
            })}
            {selected.controls.map((event) => {
              const actual = data.controlAssessments.find((record) => record.eventId === event.id);
              return (
                <article className="day-event day-event--control" key={event.id}>
                  <div><h3>Контрольное обследование</h3><StatusBadge status={event.status} /></div>
                  <p>Цистоскопия и цитология мочи</p>
                  {actual && <p><strong>Фактически: {formatShortDate(actual.actualDate)}</strong></p>}
                  {(event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited') && <EventButtons target="control" event={event} onEdit={onEdit} onMissed={() => void onControlSave(markControlMissed(event))} />}
                </article>
              );
            })}
          </div>
        )}
      </Card>
      <UpcomingHistory data={data} today={today} />
    </div>
  );
}

type EventButtonProps = {
  onEdit: (action: EventAction) => void;
  onMissed: () => void;
} & ({ target: 'bcg'; event: BcgEvent } | { target: 'control'; event: ControlEvent });

function EventButtons(props: EventButtonProps) {
  const { onEdit, onMissed } = props;
  const action = (mode: EventAction['mode']): EventAction =>
    props.target === 'bcg'
      ? { target: 'bcg', event: props.event, mode }
      : { target: 'control', event: props.event, mode };
  return (
    <div className="day-event__actions">
      <Button variant="secondary" className="complete-button" icon={<Check size={18} />} onClick={() => onEdit(action('complete'))}>Выполнено</Button>
      <Button variant="ghost" icon={<CalendarClock size={18} />} onClick={() => onEdit(action('reschedule'))}>Перенести</Button>
      <Button variant="ghost" icon={<Pencil size={18} />} onClick={() => onEdit(action('edit'))}>Изменить дату</Button>
      <Button variant="ghost" icon={<XCircle size={18} />} onClick={onMissed}>Пропущено</Button>
    </div>
  );
}

function UpcomingHistory({ data, today }: { data: AppData; today: string }) {
  const completedCount = data.bcgEvents.filter((event) => event.status === 'completed').length + data.controlEvents.filter((event) => event.status === 'completed').length;
  const pastPlanned = data.bcgEvents.filter((event) => isUpcoming(event) && compareDates(event.plannedDate, today) < 0).length + data.controlEvents.filter((event) => (event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited') && compareDates(event.plannedDate, today) < 0).length;
  return (
    <Card className="calendar-summary">
      <h2>Сводка</h2>
      <p><strong>{completedCount}</strong> событий отмечено выполненными</p>
      {pastPlanned > 0 && <p className="warning-text">Есть прошедшие события без отметки: {pastPlanned}. Найдите их в календаре и укажите результат.</p>}
    </Card>
  );
}
