import { useState } from 'react';
import { Check } from 'lucide-react';
import { isIsoDate } from '../../domain/schedule/dates';
import { changeBcgDate, completeBcgEvent } from '../../domain/schedule/bcg';
import { changeControlDate, completeControlEvent } from '../../domain/schedule/controls';
import type { BcgAdministration, BcgEvent, ControlAssessment, ControlEvent } from '../../domain/schedule/types';
import { Button } from '../../shared/ui/Button';
import { Field } from '../../shared/ui/FormControls';
import { Modal } from '../../shared/ui/Modal';

export type EventAction = (
  | { target: 'bcg'; event: BcgEvent }
  | { target: 'control'; event: ControlEvent }
) & { mode: 'complete' | 'reschedule' | 'edit' };

interface EventEditorProps {
  action: EventAction;
  today: string;
  onClose: () => void;
  onBcgSave: (event: BcgEvent, administration?: BcgAdministration) => Promise<void>;
  onControlSave: (event: ControlEvent, assessment?: ControlAssessment) => Promise<void>;
}

export function EventEditor({ action, today, onClose, onBcgSave, onControlSave }: EventEditorProps) {
  const [date, setDate] = useState(action.mode === 'complete' ? today : action.event.plannedDate);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isComplete = action.mode === 'complete';
  const title = isComplete ? 'Отметить выполнено' : action.mode === 'reschedule' ? 'Перенести событие' : 'Изменить дату';

  const save = async () => {
    if (!isIsoDate(date)) {
      setError('Укажите корректную дату');
      return;
    }
    setSaving(true);
    try {
      if (action.target === 'bcg') {
        if (isComplete) {
          const result = completeBcgEvent(action.event, date);
          await onBcgSave(result.event, result.administration);
        } else {
          await onBcgSave(changeBcgDate(action.event, date, action.mode === 'reschedule' ? 'rescheduled' : 'edited'));
        }
      } else {
        if (isComplete) {
          const result = completeControlEvent(action.event, date);
          await onControlSave(result.event, result.assessment);
        } else {
          await onControlSave(changeControlDate(action.event, date, action.mode === 'reschedule' ? 'rescheduled' : 'edited'));
        }
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <p className="modal__description">
          {action.target === 'bcg'
            ? action.event.kind === 'induction' ? `Индукционное введение ${action.event.sequence} из 6` : 'Введение БЦЖ'
            : 'Цистоскопия и цитология мочи'}
        </p>
        <Field
          label={isComplete ? 'Фактическая дата' : 'Новая дата'}
          htmlFor="event-date"
          hint={isComplete ? 'Дата и сведения о выполнении сохранятся отдельно от плана.' : 'Изменится только это событие. Остальные даты останутся прежними.'}
          error={error}
        >
          <input id="event-date" type="date" max={isComplete ? today : undefined} value={date} onChange={(event) => { setDate(event.target.value); setError(''); }} />
        </Field>
        <div className="form-actions">
          <Button variant="secondary" onClick={onClose}>Отмена</Button>
          <Button type="submit" disabled={saving} icon={<Check size={20} />}>{saving ? 'Сохраняем…' : 'Сохранить'}</Button>
        </div>
      </form>
    </Modal>
  );
}
