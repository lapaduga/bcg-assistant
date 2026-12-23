import { useState } from 'react';
import { CalendarDays, LayoutDashboard } from 'lucide-react';
import { todayIso } from '../../domain/schedule/dates';
import type { AppData, BcgAdministration, BcgEvent, ControlAssessment, ControlEvent } from '../../domain/schedule/types';
import type { NotificationPermission } from '../../infrastructure/notifications/types';
import { Calendar } from '../calendar/Calendar';
import { Dashboard } from './Dashboard';
import { EventEditor } from './EventEditor';
import type { EventAction } from './EventEditor';

interface SchedulePageProps {
  data: AppData;
  permission: NotificationPermission;
  onEnableNotifications: () => void;
  onBcgSave: (event: BcgEvent, administration?: BcgAdministration) => Promise<void>;
  onControlSave: (event: ControlEvent, assessment?: ControlAssessment) => Promise<void>;
  onSymptoms: () => void;
  onQualityOfLife: () => void;
  onOpenData: () => void;
}

export function SchedulePage(props: SchedulePageProps) {
  const [view, setView] = useState<'dashboard' | 'calendar'>('dashboard');
  const [action, setAction] = useState<EventAction | null>(null);
  const today = todayIso();

  return (
    <>
      <div className="view-switch" role="group" aria-label="Представление сроков">
        <button className={view === 'dashboard' ? 'selected' : ''} onClick={() => setView('dashboard')} aria-pressed={view === 'dashboard'}><LayoutDashboard size={19} aria-hidden="true" />Главная</button>
        <button className={view === 'calendar' ? 'selected' : ''} onClick={() => setView('calendar')} aria-pressed={view === 'calendar'}><CalendarDays size={19} aria-hidden="true" />Календарь</button>
      </div>
      {view === 'dashboard' ? (
        <Dashboard {...props} today={today} onEdit={setAction} onOpenCalendar={() => setView('calendar')} />
      ) : (
        <Calendar data={props.data} onEdit={setAction} onBcgSave={props.onBcgSave} onControlSave={props.onControlSave} />
      )}
      {action && <EventEditor action={action} today={today} onClose={() => setAction(null)} onBcgSave={props.onBcgSave} onControlSave={props.onControlSave} />}
    </>
  );
}
