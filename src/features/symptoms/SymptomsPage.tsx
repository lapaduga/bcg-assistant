import { useState } from 'react';
import { AlertTriangle, Check, HeartPulse, LockKeyhole, RotateCcw, Save } from 'lucide-react';
import { EMPTY_SYMPTOMS } from '../../domain/symptoms/defaults';
import { GEPAN_DOCTOR_TEXT, GEPAN_SCHEDULE_ITEMS, PRIVACY_NOTE, SYMPTOM_DIARY_NOTE } from '../../domain/medical-content/rules';
import type { SymptomEntry, SymptomInput } from '../../domain/schedule/types';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Field, Toggle } from '../../shared/ui/FormControls';

interface SymptomsPageProps {
  entries: SymptomEntry[];
  onSave: (entry: SymptomEntry) => Promise<void>;
}

export function SymptomsPage({ entries, onSave }: SymptomsPageProps) {
  const [form, setForm] = useState<SymptomInput>({ ...EMPTY_SYMPTOMS });
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <Key extends keyof SymptomInput>(key: Key, value: SymptomInput[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const submit = async () => {
    const entry: SymptomEntry = {
      ...form,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setSaving(true);
    try {
      await onSave(entry);
      setSaved(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading"><div><p className="eyebrow">Дневник самочувствия</p><h1>Дневник симптомов</h1></div><HeartPulse size={32} aria-hidden="true" /></div>
      <p className="page-lead">Записывайте симптомы в удобное время. Дневник не оценивает состояние и не заменяет врача.</p>
      <div className="privacy-note"><LockKeyhole size={20} aria-hidden="true" /><p>{PRIVACY_NOTE}</p></div>

      <Card tone="blue" className="symptom-note">
        <AlertTriangle size={26} aria-hidden="true" />
        <div>
          <p><strong>{SYMPTOM_DIARY_NOTE}</strong></p>
          <p className="muted">Записи не просматриваются врачом и не передаются в клинику.</p>
          <a className="button button--danger emergency-call" href="tel:112">Позвонить 112</a>
        </div>
      </Card>

      {saved && (
        <Card tone="green" className="assessment" aria-live="polite">
          <Check size={28} aria-hidden="true" />
          <div>
            <h2>Запись сохранена</h2>
            <p>Она сохранена только на этом устройстве.</p>
          </div>
        </Card>
      )}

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
          {form.visibleBlood && (
            <p className="symptom-inline-note" role="note">
              Сообщите врачу о появлении крови в моче до следующей процедуры. Решение о проведении БЦЖ принимает врач.
            </p>
          )}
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
          <Button variant="secondary" icon={<RotateCcw size={20} />} onClick={() => { setForm({ ...EMPTY_SYMPTOMS }); setSaved(false); }}>Очистить</Button>
          <Button type="submit" disabled={saving} icon={<Save size={20} />}>{saving ? 'Сохраняем…' : 'Сохранить запись'}</Button>
        </div>
      </form>

      <Card>
        <details className="reference-details">
          <summary>Справочно: если врач назначил Гепан инстилл</summary>
          <p>{GEPAN_DOCTOR_TEXT}</p>
          <p>Схема приведена для информации. Назначение, введение и продолжительность лечения определяет врач.</p>
          <ol>
            {GEPAN_SCHEDULE_ITEMS.map((item) => <li key={item.id}><strong>{item.title}</strong><span>{item.text}</span></li>)}
          </ol>
        </details>
      </Card>

      <Card>
        <h2>Последние записи</h2>
        {entries.length === 0 ? <p className="muted">Записей пока нет. После сохранения они появятся здесь.</p> : (
          <div className="history-list">
            {[...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10).map((entry) => (
              <div key={entry.id} className="history-list__item">
                <span className="history-indicator" aria-hidden="true" />
                <div><strong>{new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.createdAt))}</strong><span>Запись дневника симптомов</span></div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <p className="medical-footnote"><AlertTriangle size={18} aria-hidden="true" />Приложение носит справочный характер и не ставит диагнозы. При ухудшении состояния обратитесь к врачу; при угрозе жизни звоните 112.</p>
    </div>
  );
}
