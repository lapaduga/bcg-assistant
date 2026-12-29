import { useRef, useState } from 'react';
import { Bell, Database, Download, FileJson, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { MEDICAL_DISCLAIMER, MEDICAL_RULES_VERSION, PRIVACY_NOTE } from '../../domain/medical-content/rules';
import type { AppSettings } from '../../domain/schedule/types';
import { notificationAvailabilityText } from '../../infrastructure/notifications';
import type { NotificationPermission } from '../../infrastructure/notifications/types';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { DurationFields, HistoryFields, RegimenFields, TreatmentDateFields } from '../onboarding/SettingsFields';
import { draftToSettings, settingsToDraft, validateDraft } from '../onboarding/settingsDraft';
import type { SettingsDraft, SettingsErrors } from '../onboarding/settingsDraft';

interface SettingsPageProps {
  settings: AppSettings;
  permission: NotificationPermission;
  onSave: (settings: AppSettings) => Promise<void>;
  onEnableNotifications: () => void;
  onExport: () => Promise<void>;
  onImport: (value: unknown) => Promise<void>;
  onClear: () => Promise<void>;
}

export function SettingsPage({ settings, permission, onSave, onEnableNotifications, onExport, onImport, onClear }: SettingsPageProps) {
  const [draft, setDraft] = useState<SettingsDraft>(() => settingsToDraft(settings));
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saving, setSaving] = useState(false);
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const update = <Key extends keyof SettingsDraft>(key: Key, value: SettingsDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const save = async () => {
    const nextErrors = validateDraft(draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSaving(true);
    try {
      await onSave(draftToSettings(draft, settings));
    } finally {
      setSaving(false);
    }
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setImportError('');
    if (file.size > 5 * 1024 * 1024) {
      setImportError('Файл слишком большой. Максимальный размер — 5 МБ.');
      return;
    }
    try {
      const value: unknown = JSON.parse(await file.text());
      if (!window.confirm('Импорт заменит все текущие данные приложения содержимым резервной копии. Продолжить?')) return;
      await onImport(value);
    } catch (error) {
      setImportError(error instanceof SyntaxError ? 'Не удалось прочитать JSON. Выберите файл резервной копии приложения.' : error instanceof Error ? error.message : 'Не удалось импортировать данные.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading"><div><p className="eyebrow">Локальное хранилище</p><h1>Данные и настройки</h1></div><Database size={32} aria-hidden="true" /></div>
      <div className="privacy-note"><ShieldCheck size={22} aria-hidden="true" /><p>{PRIVACY_NOTE} Синхронизации между устройствами нет.</p></div>

      <Card>
        <div className="card-heading"><div><p className="eyebrow">Назначения врача</p><h2>Параметры графика</h2></div></div>
        <p className="muted">При изменении режима история выполненных и вручную изменённых событий сохраняется. Для перехода на ежемесячный режим подтвердите дату предыдущего введения.</p>
        <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <div className="settings-sections">
            <section><h3>Основные даты</h3><TreatmentDateFields draft={draft} errors={errors} update={update} /></section>
            <section><h3>Срок лечения и режим поддерживающей терапии</h3><DurationFields draft={draft} errors={errors} update={update} /><RegimenFields draft={draft} errors={errors} update={update} /></section>
            <section><h3>Предыдущие процедуры</h3><HistoryFields draft={draft} errors={errors} update={update} /></section>
          </div>
          <Button type="submit" disabled={saving} icon={<Save size={20} />}>{saving ? 'Сохраняем…' : 'Сохранить и пересчитать'}</Button>
        </form>
      </Card>

      <Card>
        <div className="card-heading"><div><p className="eyebrow">Напоминания</p><h2>Уведомления</h2></div><Bell aria-hidden="true" /></div>
        <p>{settings.notificationsEnabled && permission === 'granted' ? 'Уведомления включены.' : 'Уведомления выключены или не разрешены системой.'} Предстоящие события всегда доступны на главном экране.</p>
        <p className="muted">{notificationAvailabilityText}</p>
        {permission === 'prompt' && <Button variant="secondary" icon={<Bell size={20} />} onClick={onEnableNotifications}>Включить напоминания</Button>}
        {settings.notificationsEnabled && permission === 'granted' && <Button variant="secondary" onClick={onEnableNotifications}>Обновить напоминания</Button>}
      </Card>

      <Card>
        <div className="card-heading"><div><p className="eyebrow">Резервная копия</p><h2>Экспорт и импорт</h2></div><FileJson aria-hidden="true" /></div>
        <p>Сохраните JSON-файл, чтобы перенести или восстановить данные. В копию входят настройки, график, фактические события, записи симптомов и ежедневный опрос о качестве жизни.</p>
        <div className="backup-actions">
          <Button icon={<Download size={20} />} onClick={() => {
            if (window.confirm('Файл резервной копии содержит сведения о вашем здоровье. Храните его в защищённом месте. Удаление данных в приложении не удаляет уже сохранённые копии. Продолжить экспорт?')) void onExport();
          }}>Экспортировать JSON</Button>
          <Button variant="secondary" icon={<Upload size={20} />} onClick={() => fileRef.current?.click()}>Импортировать JSON</Button>
          <input ref={fileRef} className="visually-hidden" type="file" accept="application/json,.json" aria-label="Файл резервной копии" onChange={(event) => void importFile(event.target.files?.[0])} />
        </div>
        {importError && <p className="field__error" role="alert">{importError}</p>}
        <div className="storage-warning"><strong>Храните резервную копию отдельно.</strong><p>Файл копии содержит медицинские данные — не отправляйте его посторонним. Очистка данных браузера без резервной копии приведёт к потере записей. Данные не синхронизируются между устройствами.</p></div>
      </Card>

      <Card tone="danger" className="danger-zone">
        <h2>Удаление данных</h2>
        <p>Полностью удалить настройки, график, историю, дневник симптомов и ответы опроса о качестве жизни с этого устройства. Действие нельзя отменить.</p>
        <Button variant="danger" icon={<Trash2 size={20} />} onClick={() => {
          if (window.confirm('Удалить все данные без возможности восстановления? Сначала рекомендуем экспортировать резервную копию.')) void onClear();
        }}>Удалить все данные</Button>
      </Card>

      <Card className="legal-card">
        <h2>Документы</h2>
        <p>Правила использования приложения и информация об обработке данных.</p>
        <div className="legal-links">
          <a className="button button--secondary" href={`${import.meta.env.BASE_URL}privacy.html`} target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>
          <a className="button button--secondary" href={`${import.meta.env.BASE_URL}terms.html`} target="_blank" rel="noopener noreferrer">Пользовательское соглашение</a>
        </div>
      </Card>

      <Card className="about-card">
        <h2>О медицинских правилах</h2>
        <p>{MEDICAL_DISCLAIMER}</p>
        <p>Версия медицинских правил: <strong>{MEDICAL_RULES_VERSION}</strong></p>
        <p>Все решения о лечении принимает врач.</p>
      </Card>
    </div>
  );
}
