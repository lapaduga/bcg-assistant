import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ShieldPlus } from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { MEDICAL_DISCLAIMER, PRIVACY_NOTE } from '../../domain/medical-content/rules';
import type { AppSettings } from '../../domain/schedule/types';
import { DurationFields, HistoryFields, RegimenFields, TreatmentDateFields } from './SettingsFields';
import { INITIAL_SETTINGS_DRAFT, draftToSettings, validateDraft } from './settingsDraft';
import type { SettingsDraft, SettingsErrors } from './settingsDraft';

const STEPS = ['Срок БЦЖ-терапии', 'Основные даты', 'Режим поддерживающей терапии', 'Предыдущие процедуры'];

export function Onboarding({ onComplete }: { onComplete: (settings: AppSettings) => Promise<void> }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<SettingsDraft>(INITIAL_SETTINGS_DRAFT);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saving, setSaving] = useState(false);
  const update = <Key extends keyof SettingsDraft>(key: Key, value: SettingsDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const validateStep = () => {
    const nextErrors = validateDraft(draft);
    if (step === 0 || step === 2) return true;
    if (step === 1) {
      setErrors({ lastTurDate: nextErrors.lastTurDate, inductionStartDate: nextErrors.inductionStartDate });
      return !nextErrors.lastTurDate && !nextErrors.inductionStartDate;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submit = async () => {
    if (step < STEPS.length - 1) {
      if (validateStep()) setStep((current) => current + 1);
      return;
    }
    if (!validateStep()) return;
    setSaving(true);
    try {
      await onComplete(draftToSettings(draft));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="onboarding">
      <div className="onboarding__brand">
        <span className="brand-mark"><ShieldPlus aria-hidden="true" /></span>
        <div><h1>БЦЖ-навигатор</h1><p>Личный календарь БЦЖ-терапии</p></div>
      </div>
      <Card className="onboarding__card">
        <div className="step-progress" aria-label={`Шаг ${step + 1} из ${STEPS.length}`}>
          <span>Шаг {step + 1} из {STEPS.length}</span>
          <div className="step-progress__track"><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        </div>
        <h2>{STEPS[step]}</h2>
        <p className="page-lead">
          {step === 0 && 'Выберите срок, который назначил врач: 1 или 3 года.'}
          {step === 1 && 'Укажите дату последней ТУР. Дату начала БЦЖ можно указать сейчас или позже в разделе «Данные».'}
          {step === 2 && 'Выберите режим поддерживающей терапии, который назначил врач.'}
          {step === 3 && 'Укажите уже выполненные процедуры, если они были.'}
        </p>
        <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <div className="form-stack">
            {step === 0 && <DurationFields draft={draft} errors={errors} update={update} />}
            {step === 1 && <TreatmentDateFields draft={draft} errors={errors} update={update} />}
            {step === 2 && <RegimenFields draft={draft} errors={errors} update={update} />}
            {step === 3 && <HistoryFields draft={draft} errors={errors} update={update} />}
          </div>
          <div className="form-actions">
            {step > 0 && <Button variant="secondary" icon={<ArrowLeft size={20} />} onClick={() => setStep((current) => current - 1)}>Назад</Button>}
            <Button type="submit" disabled={saving} icon={step === STEPS.length - 1 ? <Check size={20} /> : <ArrowRight size={20} />}>
              {saving ? 'Сохраняем…' : step === STEPS.length - 1 ? 'Рассчитать график' : 'Продолжить'}
            </Button>
          </div>
        </form>
      </Card>
      <div className="onboarding__notes">
        <p>{MEDICAL_DISCLAIMER}</p>
        <p>{PRIVACY_NOTE}</p>
        <p className="onboarding__legal">
          <a href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>
          {' · '}
          <a href={`${import.meta.env.BASE_URL}terms.html`} target="_blank" rel="noopener noreferrer">Пользовательское соглашение</a>
        </p>
      </div>
    </main>
  );
}
