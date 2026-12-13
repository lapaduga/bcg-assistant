import { useState } from 'react';
import { AlertTriangle, Check, HeartPulse, LockKeyhole, RotateCcw, Save } from 'lucide-react';
import { EMPTY_SYMPTOMS } from '../../domain/symptoms/defaults';
import { evaluateSymptoms } from '../../domain/symptoms/evaluate';
import type { SymptomAssessment, SymptomInput } from '../../domain/symptoms/evaluate';
import { GEPAN_DOCTOR_TEXT, GEPAN_SCHEDULE_ITEMS, PRIVACY_NOTE } from '../../domain/medical-content/rules';
import type { SymptomEntry } from '../../domain/schedule/types';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Field, Toggle } from '../../shared/ui/FormControls';

interface SymptomsPageProps {
  entries: SymptomEntry[];
  onSave: (entry: SymptomEntry) => Promise<void>;
}

export function SymptomsPage({ entries, onSave }: SymptomsPageProps) {
  const [form, setForm] = useState<SymptomInput>({ ...EMPTY_SYMPTOMS });
  const [assessment, setAssessment] = useState<SymptomAssessment | null>(null);
  const [saving, setSaving] = useState(false);
  const set = <Key extends keyof SymptomInput>(key: Key, value: SymptomInput[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setAssessment(null);
  };

  const submit = async () => {
    const result = evaluateSymptoms(form);
    const now = new Date().toISOString();
    const entry: SymptomEntry = {
      ...form,
      id: crypto.randomUUID(),
      createdAt: now,
      resultLevel: result.level,
      holdBcg: result.holdBcg,
    };
    setSaving(true);
    try {
      await onSave(entry);
      setAssessment(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading"><div><p className="eyebrow">Дневник самочувствия</p><h1>Проверить симптомы</h1></div><HeartPulse size={32} aria-hidden="true" /></div>
      <p className="page-lead">Ответьте на вопросы в удобное время. Опрос не обязателен для открытия приложения.</p>
      <div className="privacy-note"><LockKeyhole size={20} aria-hidden="true" /><p>{PRIVACY_NOTE}</p></div>

      {assessment && <AssessmentResult assessment={assessment} />}

      <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <Card>
          <h2>Местные симптомы</h2>
          <div className="toggle-list">
            <Toggle id="lower-pain" label="Боль внизу живота" checked={form.lowerAbdominalPain} onChange={(value) => set('lowerAbdominalPain', value)} />
            <Toggle id="urethral-pain" label="Боль в мочеиспускательном канале" checked={form.urethralPain} onChange={(value) => set('urethralPain', value)} />
            <Toggle id="burning" label="Рези при мочеиспускании" checked={form.burning} onChange={(value) => set('burning', value)} />
          </div>
          {form.burning && (
            <Field label="Выраженность резей" htmlFor="burning-severity">
              <select id="burning-severity" value={form.burningSeverity} onChange={(event) => set('burningSeverity', event.target.value as SymptomInput['burningSeverity'])}>
                <option value="mild">Незначительные</option>
                <option value="moderate">Умеренные</option>
                <option value="severe">Выраженные</option>
              </select>
            </Field>
          )}
          <div className="toggle-list">
            <Toggle id="visible-blood" label="Видимая кровь в моче" checked={form.visibleBlood} onChange={(value) => set('visibleBlood', value)} />
            <Toggle id="frequent-urination" label="Учащённое мочеиспускание" checked={form.frequentUrination} onChange={(value) => set('frequentUrination', value)} />
            <Toggle id="nocturia" label="Ночное мочеиспускание" checked={form.nocturia} onChange={(value) => set('nocturia', value)} />
          </div>
          {form.nocturia && (
            <Field label="Количество эпизодов за ночь" htmlFor="nocturia-episodes">
              <input id="nocturia-episodes" type="number" inputMode="numeric" min="0" max="50" required value={form.nocturiaEpisodes ?? 0} onChange={(event) => set('nocturiaEpisodes', Number(event.target.value))} />
            </Field>
          )}
          <div className="toggle-list">
            <Toggle id="sudden-urgency" label="Внезапные позывы" checked={form.suddenUrgency} onChange={(value) => set('suddenUrgency', value)} />
            <Toggle id="false-urgency" label="Ложные позывы" checked={form.falseUrgency} onChange={(value) => set('falseUrgency', value)} />
            <Toggle id="painful-urgency" label="Частые болезненные позывы" checked={form.frequentPainfulUrgency} onChange={(value) => set('frequentPainfulUrgency', value)} />
          </div>
        </Card>

        <Card>
          <h2>Общее состояние</h2>
          <Field label="Температура тела, °C" htmlFor="temperature" hint="Необязательно. Например: 38.5">
            <input id="temperature" type="number" inputMode="decimal" min="30" max="45" step="0.1" placeholder="Не указана" value={form.temperature ?? ''} onChange={(event) => set('temperature', event.target.value === '' ? undefined : Number(event.target.value))} />
          </Field>
          <div className="toggle-list">
            <Toggle id="weakness" label="Слабость" checked={form.weakness} onChange={(value) => set('weakness', value)} />
            <Toggle id="joint-pain" label="Боли в суставах" checked={form.jointPain} onChange={(value) => set('jointPain', value)} />
            <Toggle id="breathing" label="Затруднение дыхания" checked={form.breathingDifficulty} onChange={(value) => set('breathingDifficulty', value)} />
          </div>
          <Field label="Общее состояние" htmlFor="general-condition">
            <select id="general-condition" value={form.generalCondition} onChange={(event) => set('generalCondition', event.target.value as SymptomInput['generalCondition'])}>
              <option value="normal">Без ухудшения</option>
              <option value="worse">Ухудшилось</option>
              <option value="severe">Резко ухудшилось</option>
            </select>
          </Field>
          <fieldset className="choice-fieldset">
            <legend>Можете ли вы нормально помочиться?</legend>
            <div className="segmented">
              <label className={form.canUrinate ? 'selected' : ''}><input type="radio" name="can-urinate" checked={form.canUrinate} onChange={() => set('canUrinate', true)} />Да</label>
              <label className={!form.canUrinate ? 'selected' : ''}><input type="radio" name="can-urinate" checked={!form.canUrinate} onChange={() => set('canUrinate', false)} />Нет</label>
            </div>
          </fieldset>
        </Card>

        <div className="form-actions symptoms-submit">
          <Button variant="secondary" icon={<RotateCcw size={20} />} onClick={() => { setForm({ ...EMPTY_SYMPTOMS }); setAssessment(null); }}>Очистить</Button>
          <Button type="submit" disabled={saving} icon={<Save size={20} />}>{saving ? 'Сохраняем…' : 'Проверить и сохранить'}</Button>
        </div>
      </form>

      <Card>
        <h2>Последние записи</h2>
        {entries.length === 0 ? <p className="muted">Записей пока нет. После сохранения они появятся здесь.</p> : (
          <div className="history-list">
            {[...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10).map((entry) => (
              <div key={entry.id} className="history-list__item">
                <span className={`history-indicator history-indicator--${entry.resultLevel}`} aria-hidden="true" />
                <div><strong>{new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.createdAt))}</strong><span>{entry.resultLevel === 'emergency' ? 'Экстренная рекомендация' : entry.resultLevel === 'doctor' ? 'Рекомендовано обратиться к врачу' : entry.resultLevel === 'none' ? 'Экстренных признаков не отмечено' : 'Симптомы записаны'}</span></div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <p className="medical-footnote"><AlertTriangle size={18} aria-hidden="true" />Приложение не ставит диагнозы. При сомнениях или усилении симптомов обратитесь к врачу.</p>
    </div>
  );
}

export function AssessmentResult({ assessment }: { assessment: SymptomAssessment }) {
  return (
    <Card tone={assessment.emergency ? 'danger' : assessment.level === 'none' ? 'green' : 'warning'} className="assessment" aria-live="assertive">
      {assessment.emergency ? <AlertTriangle size={32} aria-hidden="true" /> : <Check size={32} aria-hidden="true" />}
      <div>
        <h2>{assessment.title}</h2>
        <ul>{assessment.recommendations.map((recommendation) => <li key={recommendation}>{recommendation}</li>)}</ul>
        {assessment.recommendations.includes(GEPAN_DOCTOR_TEXT) && (
          <section className="gepan-schedule" aria-labelledby="gepan-schedule-title">
            <h3 id="gepan-schedule-title">Если врач назначил Гепан инстилл</h3>
            <p>Схема приведена для информации. Назначение, введение и продолжительность лечения определяет врач.</p>
            <ol>
              {GEPAN_SCHEDULE_ITEMS.map((item) => <li key={item.id}><strong>{item.title}</strong><span>{item.text}</span></li>)}
            </ol>
          </section>
        )}
        {assessment.emergency && <a className="button button--danger emergency-call" href="tel:112">Позвонить 112</a>}
      </div>
    </Card>
  );
}
