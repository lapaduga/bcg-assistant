import { Field } from '../../shared/ui/FormControls';
import type { SettingsDraft, SettingsErrors } from './settingsDraft';

interface FieldsProps {
  draft: SettingsDraft;
  errors: SettingsErrors;
  update: <Key extends keyof SettingsDraft>(key: Key, value: SettingsDraft[Key]) => void;
}

export function RiskFields({ draft, update }: FieldsProps) {
  return (
    <fieldset className="choice-fieldset">
      <legend>Группа риска, определённая врачом</legend>
      <label className={`choice-card ${draft.riskGroup === 'intermediate' ? 'choice-card--selected' : ''}`}>
        <input
          type="radio"
          name="risk"
          checked={draft.riskGroup === 'intermediate'}
          onChange={() => update('riskGroup', 'intermediate')}
        />
        <span><strong>Промежуточный</strong><small>Промежуточная группа риска</small></span>
      </label>
      <label className={`choice-card ${draft.riskGroup === 'high' ? 'choice-card--selected' : ''}`}>
        <input
          type="radio"
          name="risk"
          checked={draft.riskGroup === 'high'}
          onChange={() => update('riskGroup', 'high')}
        />
        <span><strong>Высокий</strong><small>Высокая группа риска</small></span>
      </label>
    </fieldset>
  );
}

export function TreatmentDateFields({ draft, errors, update }: FieldsProps) {
  return (
    <>
      <Field label="Дата последней ТУР" htmlFor="last-tur" error={errors.lastTurDate}>
        <input id="last-tur" type="date" value={draft.lastTurDate} onChange={(event) => update('lastTurDate', event.target.value)} />
      </Field>
      <Field
        label="Дата начала индукционного курса БЦЖ (D0)"
        htmlFor="induction-start"
        hint="Введите фактическую дату, указанную врачом. Она не рассчитывается от даты ТУР."
        error={errors.inductionStartDate}
      >
        <input id="induction-start" type="date" value={draft.inductionStartDate} onChange={(event) => update('inductionStartDate', event.target.value)} />
      </Field>
    </>
  );
}

export function RegimenFields({ draft, update }: FieldsProps) {
  return (
    <>
      <fieldset className="choice-fieldset">
        <legend>Длительность лечения</legend>
        <div className="segmented">
          <label className={draft.durationYears === 1 ? 'selected' : ''}>
            <input type="radio" name="duration" checked={draft.durationYears === 1} onChange={() => update('durationYears', 1)} />
            1 год
          </label>
          <label className={draft.durationYears === 3 ? 'selected' : ''}>
            <input type="radio" name="duration" checked={draft.durationYears === 3} onChange={() => update('durationYears', 3)} />
            3 года
          </label>
        </div>
      </fieldset>
      <fieldset className="choice-fieldset">
        <legend>Назначенный режим</legend>
        <label className={`choice-card ${draft.regimen === 'swog' ? 'choice-card--selected' : ''}`}>
          <input type="radio" name="regimen" checked={draft.regimen === 'swog'} onChange={() => update('regimen', 'swog')} />
          <span><strong>SWOG</strong><small>Поддерживающие серии из трёх введений</small></span>
        </label>
        <label className={`choice-card ${draft.regimen === 'monthly' ? 'choice-card--selected' : ''}`}>
          <input type="radio" name="regimen" checked={draft.regimen === 'monthly'} onChange={() => update('regimen', 'monthly')} />
          <span><strong>Ежемесячное введение</strong><small>Одно введение каждый календарный месяц</small></span>
        </label>
      </fieldset>
    </>
  );
}

export function HistoryFields({ draft, errors, update }: FieldsProps) {
  return (
    <>
      <Field
        label={draft.regimen === 'monthly' ? 'Подтверждённая дата предыдущего введения БЦЖ' : 'Дата предыдущего введения БЦЖ'}
        htmlFor="previous-bcg"
        hint={draft.regimen === 'monthly'
          ? 'Обязательно для расчёта: следующее введение будет через календарный месяц после этой даты.'
          : 'Необязательно. Заполните, если введение уже было.'}
        error={errors.previousBcgDate}
      >
        <input id="previous-bcg" type="date" value={draft.previousBcgDate} onChange={(event) => update('previousBcgDate', event.target.value)} />
      </Field>
      <Field
        label="Дата последнего контрольного обследования"
        htmlFor="last-control"
        hint="Необязательно. Следующий контроль будет рассчитан через 3 календарных месяца после этой фактической даты."
        error={errors.lastControlDate}
      >
        <input id="last-control" type="date" value={draft.lastControlDate} onChange={(event) => update('lastControlDate', event.target.value)} />
      </Field>
    </>
  );
}
