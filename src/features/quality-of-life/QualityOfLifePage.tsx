import { useEffect, useMemo, useState } from 'react';
import { Activity, Check, LockKeyhole, Save } from 'lucide-react';
import { formatDate, todayIso } from '../../domain/schedule/dates';
import type { QualityOfLifeEntry } from '../../domain/schedule/types';
import {
  EMPTY_QOL_DRAFT,
  EQ5D_DIMENSIONS,
  draftToQualityEntry,
  entryToDraft,
  formatEq5dProfile,
  validateQualityDraft,
} from '../../domain/quality-of-life/eq5d5l';
import type { QualityOfLifeDraft, QualityOfLifeErrors } from '../../domain/quality-of-life/eq5d5l';
import { PRIVACY_NOTE } from '../../domain/medical-content/rules';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { Field } from '../../shared/ui/FormControls';

interface QualityOfLifePageProps {
  entries: QualityOfLifeEntry[];
  onSave: (entry: QualityOfLifeEntry) => Promise<void>;
}

export function QualityOfLifePage({ entries, onSave }: QualityOfLifePageProps) {
  const today = todayIso();
  const previousEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.date !== today)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [entries, today],
  );
  const todayEntry = useMemo(() => entries.find((entry) => entry.date === today), [entries, today]);
  const [draft, setDraft] = useState<QualityOfLifeDraft>(() =>
    todayEntry ? entryToDraft(todayEntry) : EMPTY_QOL_DRAFT,
  );
  const [errors, setErrors] = useState<QualityOfLifeErrors>({});
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(!todayEntry);

  useEffect(() => {
    if (todayEntry) setDraft(entryToDraft(todayEntry));
  }, [todayEntry]);

  const set = <Key extends keyof QualityOfLifeDraft>(key: Key, value: QualityOfLifeDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = async () => {
    const nextErrors = validateQualityDraft(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = Object.keys(nextErrors)[0];
      document.getElementById(`qol-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSaving(true);
    try {
      const entry = draftToQualityEntry(draft, today, todayEntry?.createdAt);
      await onSave(entry);
      setShowForm(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const startEdit = () => {
    if (todayEntry) setDraft(entryToDraft(todayEntry));
    setErrors({});
    setShowForm(true);
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div><p className="eyebrow">Ежедневный опрос</p><h1>Качество жизни</h1></div>
        <Activity size={32} aria-hidden="true" />
      </div>
      <p className="page-lead">
        Опросник EQ-5D-5L. Ответьте на вопросы о вашем самочувствии сегодня. Заполнение занимает около минуты.
      </p>
      <div className="privacy-note"><LockKeyhole size={20} aria-hidden="true" /><p>{PRIVACY_NOTE}</p></div>

      {!showForm && todayEntry && (
        <Card tone="green" className="qol-done">
          <div className="qol-done__header">
            <span className="qol-done__check" aria-hidden="true"><Check size={22} /></span>
            <div>
              <h2>Опрос за сегодня заполнен</h2>
              <p className="muted">Спасибо. Вы можете изменить ответы, если хотите.</p>
            </div>
          </div>
          <dl className="qol-summary">
            {EQ5D_DIMENSIONS.map((dimension) => {
              const value = todayEntry[dimension.id];
              const label = dimension.options.find((option) => option.value === value)?.label ?? String(value);
              return (
                <div key={dimension.id} className="qol-summary__row">
                  <dt>{dimension.title}</dt>
                  <dd>{label}</dd>
                </div>
              );
            })}
            <div className="qol-summary__row qol-summary__row--vas">
              <dt>Оценка здоровья сегодня</dt>
              <dd><strong>{todayEntry.healthVas}</strong> из 100</dd>
            </div>
          </dl>
          <p className="muted qol-profile">Профиль: {formatEq5dProfile(todayEntry)}</p>
          <Button variant="secondary" onClick={startEdit}>Изменить ответы за сегодня</Button>
        </Card>
      )}

      {showForm && (
        <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <Card className="qol-intro">
            <p>
              <strong>В каждом разделе отметьте ОДИН вариант</strong>, который лучше всего описывает состояние
              вашего здоровья СЕГОДНЯ.
            </p>
            <p className="muted">
              Сегодня: {formatDate(today, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}
            </p>
          </Card>

          {EQ5D_DIMENSIONS.map((dimension, index) => (
            <Card key={dimension.id} className="qol-dimension">
              <div className="qol-dimension__head">
                <span className="qol-dimension__step">Вопрос {index + 1} из {EQ5D_DIMENSIONS.length}</span>
                <h2>{dimension.title}</h2>
                <p className="muted">{dimension.prompt}</p>
              </div>
              <fieldset className="qol-options" id={`qol-${dimension.id}`}>
                <legend className="visually-hidden">{dimension.title}</legend>
                {dimension.options.map((option) => {
                  const selected = draft[dimension.id] === option.value;
                  return (
                    <label key={option.value} className={`qol-option ${selected ? 'qol-option--selected' : ''}`}>
                      <input
                        type="radio"
                        name={`qol-${dimension.id}`}
                        checked={selected}
                        onChange={() => set(dimension.id, option.value)}
                      />
                      <span className="qol-option__control" aria-hidden="true">{option.value}</span>
                      <span className="qol-option__text">{option.label}</span>
                    </label>
                  );
                })}
              </fieldset>
              {errors[dimension.id] && <p className="field__error" role="alert">{errors[dimension.id]}</p>}
            </Card>
          ))}

          <Card className="qol-vas">
            <span className="qol-dimension__step">Итоговая оценка</span>
            <h2>Насколько хорошее у вас здоровье СЕГОДНЯ?</h2>
            <p>
              Эта шкала от 0 до 100. <strong>100</strong> — наилучшее состояние здоровья, какое вы можете себе
              представить. <strong>0</strong> — наихудшее состояние здоровья, какое вы можете себе представить.
            </p>
            <p className="muted">Передвиньте ползунок, нажмите одну из кнопок или введите число в поле.</p>

            <div className="qol-vas__display" aria-live="polite">
              <span className="qol-vas__value">{draft.healthVas ?? '—'}</span>
              <span className="qol-vas__value-label">из 100</span>
            </div>

            <div className="qol-vas__slider-block">
              <div className="qol-vas__endpoints" aria-hidden="true">
                <span>0 — наихудшее</span>
                <span>100 — наилучшее</span>
              </div>
              <input
                className="qol-vas__slider"
                type="range"
                min="0"
                max="100"
                step="1"
                value={draft.healthVas ?? 50}
                aria-label="Оценка состояния здоровья от 0 до 100"
                onChange={(event) => set('healthVas', Number(event.target.value))}
              />
            </div>

            <div className="qol-vas__controls">
              {[0, 25, 50, 75, 100].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`qol-vas__quick ${draft.healthVas === value ? 'qol-vas__quick--active' : ''}`}
                  onClick={() => set('healthVas', value)}
                  aria-pressed={draft.healthVas === value}
                >
                  {value}
                </button>
              ))}
            </div>

            <div className="qol-vas__input-row">
              <Field
                label="Или введите число (0–100)"
                htmlFor="qol-healthVas"
                error={errors.healthVas}
                hint="Целое число от 0 до 100"
              >
                <input
                  id="qol-healthVas"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="Например: 75"
                  value={draft.healthVas ?? ''}
                  onChange={(event) => {
                    const raw = event.target.value;
                    set('healthVas', raw === '' ? undefined : Number(raw));
                  }}
                />
              </Field>
            </div>
          </Card>

          <div className="form-actions qol-submit">
            {todayEntry && (
              <Button
                variant="secondary"
                onClick={() => {
                  setDraft(entryToDraft(todayEntry));
                  setShowForm(false);
                  setErrors({});
                }}
              >
                Отмена
              </Button>
            )}
            <Button type="submit" disabled={saving} icon={<Save size={20} />}>
              {saving ? 'Сохраняем…' : todayEntry ? 'Сохранить изменения' : 'Сохранить ответы за сегодня'}
            </Button>
          </div>
        </form>
      )}

      <Card>
        <h2>Предыдущие записи</h2>
        {previousEntries.length === 0 ? (
          <p className="muted">
            Предыдущих записей пока нет. Ежедневные ответы помогут вам и врачу видеть динамику самочувствия.
          </p>
        ) : (
          <div className="history-list">
            {previousEntries.slice(0, 14).map((entry) => (
              <div key={entry.id} className="history-list__item">
                <span className="history-indicator history-indicator--qol" aria-hidden="true" />
                <div>
                  <strong>{formatDate(entry.date, { day: 'numeric', month: 'long', year: 'numeric' })}</strong>
                  <span>Оценка здоровья: {entry.healthVas}/100 · Профиль: {formatEq5dProfile(entry)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {previousEntries.length > 0 && (
          <p className="muted qol-history-note">
            Профиль — это 5 цифр по разделам (подвижность, уход, повседневные дела, боль, тревога), где 1 — нет
            проблем, 5 — крайние проблемы.
          </p>
        )}
      </Card>

      <p className="medical-footnote">
        Опросник EQ-5D-5L используется для самооценки качества жизни и не заменяет консультацию врача.
      </p>
    </div>
  );
}
