import { Activity, AlertTriangle, Bell, BellOff, CalendarClock, Check, CircleAlert, HeartPulse, Pencil, Stethoscope } from 'lucide-react';
import { getNextBcgEvent, isUpcoming, sortEvents } from '../../domain/schedule/bcg';
import { getNextControlEvent } from '../../domain/schedule/controls';
import { evaluateQualityOfLife } from '../../domain/quality-of-life/evaluate';
import { DATE_DISCLAIMER } from '../../domain/medical-content/rules';
import { compareDates, formatDate } from '../../domain/schedule/dates';
import type { AppData, BcgEvent } from '../../domain/schedule/types';
import type { NotificationPermission } from '../../infrastructure/notifications/types';
import { notificationAvailabilityText } from '../../infrastructure/notifications';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { EmptyState } from '../../shared/ui/EmptyState';
import { StatusBadge } from '../../shared/ui/StatusBadge';
import type { EventAction } from './EventEditor';

interface DashboardProps {
  data: AppData;
  today: string;
  permission: NotificationPermission;
  onEnableNotifications: () => void;
  onEdit: (action: EventAction) => void;
  onSymptoms: () => void;
  onQualityOfLife: () => void;
  onOpenCalendar: () => void;
  onOpenData: () => void;
}

export function Dashboard({ data, today, permission, onEnableNotifications, onEdit, onSymptoms, onQualityOfLife, onOpenCalendar, onOpenData }: DashboardProps) {
  const settings = data.settings;
  const todayQuality = data.qualityOfLifeEntries.find((entry) => entry.date === today);
  const todayQualityNeedsDoctor = todayQuality ? evaluateQualityOfLife(todayQuality).recommendDoctor : false;
  const nextBcg = getNextBcgEvent(data.bcgEvents, today);
  const nextControl = getNextControlEvent(data.controlEvents, today);
  const currentSeries = nextBcg
    ? data.bcgEvents.filter((event) => event.seriesId === nextBcg.seriesId && isUpcoming(event) && compareDates(event.plannedDate, today) >= 0).sort(sortEvents)
    : [];
  const upcoming = [
    ...data.bcgEvents.filter(isUpcoming).map((event) => ({ id: event.id, date: event.plannedDate, title: 'Введение БЦЖ', type: 'bcg' })),
    ...data.controlEvents.filter((event) => event.status === 'planned' || event.status === 'rescheduled' || event.status === 'edited').map((event) => ({ id: event.id, date: event.plannedDate, title: 'Цистоскопия и цитология', type: 'control' })),
  ].filter((event) => compareDates(event.date, today) >= 0).sort((a, b) => compareDates(a.date, b.date)).slice(0, 4);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div><p className="eyebrow">Ваш план лечения</p><h1>Ближайшие сроки</h1></div>
        <span className="regimen-label">{settings?.regimen === 'swog' ? 'SWOG' : 'Ежемесячно'} · {settings?.durationYears} {settings?.durationYears === 1 ? 'год' : 'года'}</span>
      </div>
      <div className="info-note">
        <CircleAlert size={18} aria-hidden="true" />
        <p>{DATE_DISCLAIMER}</p>
      </div>

      {(!settings?.notificationsEnabled || permission !== 'granted') && (
        <Card tone={permission === 'unsupported' ? 'blue' : 'warning'} className="notification-banner">
          {permission === 'unsupported' ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />}
          <div>
            <h2>{permission === 'unsupported' ? 'Напоминания внутри приложения' : permission === 'denied' ? 'Уведомления выключены в настройках' : 'Напоминания выключены'}</h2>
            <p>{permission === 'unsupported'
              ? 'Этот браузер не поддерживает системные уведомления. Все даты сохранены, а предстоящие события показаны ниже.'
              : permission === 'denied'
                ? 'Разрешите уведомления в настройках браузера или операционной системы. События также доступны внутри приложения.'
                : 'Включите напоминания, чтобы не пропустить назначенные события.'}</p>
            {permission === 'unsupported' && (
              <details className="notification-help">
                <summary>Как проверить уведомления на iPhone</summary>
                <p>Откройте сайт в Safari, выберите «Поделиться» → «На экран “Домой”», затем запустите приложение с созданной иконки. Проверьте раздел «Данные» → «Уведомления». Если системная функция останется недоступной, используйте список событий в приложении.</p>
              </details>
            )}
            {permission !== 'unsupported' && permission !== 'denied' && <Button variant="secondary" icon={<Bell size={19} />} onClick={onEnableNotifications}>Включить напоминания</Button>}
          </div>
        </Card>
      )}

      {nextBcg ? (
        <Card tone="green" className="next-event">
          <div className="next-event__label"><CalendarClock aria-hidden="true" /><span>Ближайшее введение БЦЖ</span></div>
          <h2>{formatDate(nextBcg.plannedDate)}</h2>
          <div className="event-meta">
            <StatusBadge status={nextBcg.status} />
            <span>{nextBcg.kind === 'induction' ? `Индукция · ${nextBcg.sequence} из 6` : nextBcg.regimen === 'swog' ? `Поддерживающая серия · месяц ${nextBcg.seriesMonth}` : 'Ежемесячное введение'}</span>
          </div>
          <div className="event-actions">
            <Button variant="secondary" className="complete-button" icon={<Check size={20} />} onClick={() => onEdit({ target: 'bcg', event: nextBcg, mode: 'complete' })}>Отметить выполнено</Button>
            <Button variant="secondary" icon={<CalendarClock size={20} />} onClick={() => onEdit({ target: 'bcg', event: nextBcg, mode: 'reschedule' })}>Перенести</Button>
            <Button variant="ghost" icon={<Pencil size={19} />} onClick={() => onEdit({ target: 'bcg', event: nextBcg, mode: 'edit' })}>Изменить дату</Button>
          </div>
        </Card>
      ) : (
        <Card>
          <EmptyState
            title="Нет предстоящих введений"
            text={settings?.inductionStartDate
              ? 'Проверьте календарь или обновите назначенный врачом график на вкладке «Данные».'
              : 'Дата начала БЦЖ пока не указана. Добавьте её на вкладке «Данные», чтобы рассчитать график.'}
            action={settings?.inductionStartDate
              ? <Button variant="secondary" onClick={onOpenCalendar}>Открыть календарь</Button>
              : <Button variant="secondary" onClick={onOpenData}>Указать дату начала БЦЖ</Button>}
          />
        </Card>
      )}

      <Button className="symptoms-cta" fullWidth icon={<HeartPulse size={25} />} onClick={onSymptoms}>Дневник симптомов</Button>

      {todayQuality ? (
        <Card tone={todayQualityNeedsDoctor ? 'warning' : 'green'} className="qol-dashboard-card">
          <div className="next-event__label"><Activity aria-hidden="true" /><span>Ежедневный опрос о качестве жизни</span></div>
          <h2>Заполнен за сегодня</h2>
          <p className="muted">Оценка здоровья: {todayQuality.healthVas} из 100</p>
          {todayQualityNeedsDoctor && (
            <p className="qol-dashboard-warning">
              <AlertTriangle size={18} aria-hidden="true" />
              По результатам опроса рекомендуем связаться с врачом.
            </p>
          )}
          <div className="event-actions">
            <Button variant="secondary" icon={<Activity size={19} />} onClick={onQualityOfLife}>Открыть ответы</Button>
          </div>
        </Card>
      ) : (
        <Button className="symptoms-cta qol-cta" fullWidth icon={<Activity size={25} />} onClick={onQualityOfLife}>
          Опрос о качестве жизни
        </Button>
      )}

      <div className="dashboard-grid">
        {currentSeries.length > 0 && (
          <Card>
            <div className="card-heading"><div><p className="eyebrow">Текущая серия</p><h2>Ближайшие введения БЦЖ</h2></div></div>
            <div className="compact-list">
              {currentSeries.map((event) => <EventLine key={event.id} event={event} />)}
            </div>
          </Card>
        )}
        <Card tone="blue">
          <div className="next-event__label"><Stethoscope aria-hidden="true" /><span>Контрольное обследование</span></div>
          {nextControl ? (
            <>
              <h2 className="card-date">{formatDate(nextControl.plannedDate)}</h2>
              <p>Цистоскопия и цитология мочи</p>
              <StatusBadge status={nextControl.status} />
              <div className="event-actions event-actions--compact">
                <Button variant="secondary" className="complete-button" icon={<Check size={19} />} onClick={() => onEdit({ target: 'control', event: nextControl, mode: 'complete' })}>Отметить выполнено</Button>
                <Button variant="ghost" icon={<Pencil size={19} />} onClick={() => onEdit({ target: 'control', event: nextControl, mode: 'edit' })}>Изменить дату</Button>
              </div>
            </>
          ) : (
            <p className="muted">
              {settings?.inductionStartDate
                ? 'На период терапии контрольных обследований не запланировано.'
                : 'Укажите дату начала БЦЖ на вкладке «Данные», чтобы рассчитать контрольные обследования.'}
            </p>
          )}
        </Card>
      </div>

      <Card>
        <div className="card-heading"><div><p className="eyebrow">Внутри приложения</p><h2>Предстоящие события</h2></div><Bell aria-hidden="true" /></div>
        <p className="muted notification-explanation">{notificationAvailabilityText}</p>
        {upcoming.length > 0 ? (
          <div className="upcoming-list">
            {upcoming.map((event) => (
              <div key={`${event.type}-${event.id}`} className="upcoming-list__item">
                <span className={`event-dot event-dot--${event.type}`} aria-hidden="true" />
                <div><strong>{event.title}</strong><span>{formatDate(event.date)}</span></div>
              </div>
            ))}
          </div>
        ) : <p className="muted">Предстоящих событий нет.</p>}
      </Card>
      <p className="medical-footnote"><CircleAlert size={18} aria-hidden="true" />Приложение носит справочный характер. В экстренной ситуации звоните 112.</p>
    </div>
  );
}

function EventLine({ event }: { event: BcgEvent }) {
  return (
    <div className="compact-list__item">
      <span className="series-number">{event.sequence}</span>
      <div><strong>{formatDate(event.plannedDate)}</strong><StatusBadge status={event.status} /></div>
    </div>
  );
}
