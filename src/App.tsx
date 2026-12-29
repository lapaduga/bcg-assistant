import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, CloudOff, LockKeyhole, ShieldPlus } from 'lucide-react';
import { generateBcgSchedule, reconcileBcgSchedule } from './domain/schedule/bcg';
import { applyControlCompletion, generateControlSchedule, reconcileControlSchedule } from './domain/schedule/controls';
import { todayIso } from './domain/schedule/dates';
import { EMPTY_APP_DATA } from './domain/schedule/types';
import type { AppData, AppSettings, BcgAdministration, BcgEvent, ControlAssessment, ControlEvent, QualityOfLifeEntry, SymptomEntry } from './domain/schedule/types';
import { DexieStorageRepository } from './infrastructure/storage/DexieStorageRepository';
import { createNotificationService } from './infrastructure/notifications/NotificationService';
import { buildReminders } from './infrastructure/notifications/reminders';
import type { NotificationPermission } from './infrastructure/notifications/types';
import { Onboarding } from './features/onboarding/Onboarding';
import { SchedulePage } from './features/dashboard/SchedulePage';
import { SymptomsPage } from './features/symptoms/SymptomsPage';
import { QualityOfLifePage } from './features/quality-of-life/QualityOfLifePage';
import { PreparationPage } from './features/preparation/PreparationPage';
import { AftercarePage } from './features/aftercare/AftercarePage';
import { SettingsPage } from './features/settings/SettingsPage';
import { BottomNavigation } from './shared/ui/BottomNavigation';
import { PartnerFooter } from './shared/ui/PartnerFooter';
import type { AppTab } from './shared/ui/BottomNavigation';

export default function App() {
  const repositoryRef = useRef<DexieStorageRepository | null>(null);
  const notificationsRef = useRef<ReturnType<typeof createNotificationService> | null>(null);
  if (!repositoryRef.current) repositoryRef.current = new DexieStorageRepository();
  if (!notificationsRef.current) notificationsRef.current = createNotificationService();
  const repository = repositoryRef.current;
  const notifications = notificationsRef.current;
  const [data, setData] = useState<AppData>(EMPTY_APP_DATA);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<AppTab>('schedule');
  const [permission, setPermission] = useState<NotificationPermission>('prompt');
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    let active = true;
    Promise.all([repository.load(), notifications.getPermission()])
      .then(([savedData, currentPermission]) => {
        if (!active) return;
        setData(savedData);
        setPermission(currentPermission);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Не удалось открыть локальную базу данных');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [notifications, repository]);

  useEffect(() => {
    if (loading) return;
    const enabled = data.settings?.notificationsEnabled ?? false;
    if (enabled && permission === 'granted') {
      void notifications.synchronize(buildReminders(data)).catch(() => setToast('Не удалось обновить системные напоминания. Проверьте события внутри приложения.'));
    } else {
      void notifications.cancelAll();
    }
  }, [data, loading, notifications, permission]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  const refresh = async () => setData(await repository.load());

  const saveSchedule = async (settings: AppSettings) => {
    const now = new Date().toISOString();
    const generatedBcg = generateBcgSchedule(settings, now);
    const generatedControls = generateControlSchedule(settings, now);
    const bcgEvents = reconcileBcgSchedule(generatedBcg, data.bcgEvents, data.administrations);
    const controlEvents = reconcileControlSchedule(generatedControls, data.controlEvents, data.controlAssessments);
    await repository.saveSchedule(settings, bcgEvents, controlEvents);
    await refresh();
    setTab('schedule');
    setToast('Настройки сохранены, график и напоминания обновлены');
  };

  const saveBcgEvent = async (event: BcgEvent, administration?: BcgAdministration) => {
    await repository.saveBcgEvent(event, administration);
    await refresh();
    setToast(administration
      ? 'Выполнение сохранено'
      : event.status === 'missed'
        ? 'Событие отмечено как пропущенное'
        : 'Дата обновлена. Остальные события не изменились');
  };

  const saveControlEvent = async (event: ControlEvent, assessment?: ControlAssessment) => {
    if (assessment && data.settings) {
      const result = applyControlCompletion(
        data.settings,
        data.controlEvents,
        data.controlAssessments,
        { event, assessment },
      );
      await repository.saveControlCompletion(result.settings, result.controlEvents, assessment);
    } else {
      await repository.saveControlEvent(event, assessment);
    }
    await refresh();
    setToast(assessment
      ? 'Обследование отмечено. Следующие автоматические контроли рассчитаны от фактической даты'
      : event.status === 'missed'
        ? 'Обследование отмечено как пропущенное'
        : 'Дата обследования обновлена. График БЦЖ не изменился');
  };

  const saveSymptoms = async (entry: SymptomEntry) => {
    await repository.addSymptomEntry(entry);
    await refresh();
    setToast('Запись симптомов сохранена на устройстве');
  };

  const saveQualityOfLife = async (entry: QualityOfLifeEntry) => {
    await repository.saveQualityOfLifeEntry(entry);
    await refresh();
    setToast('Ответы о качестве жизни сохранены на устройстве');
  };

  const enableNotifications = async () => {
    const nextPermission = await notifications.requestPermission();
    setPermission(nextPermission);
    if (nextPermission === 'granted' && data.settings) {
      const settings = { ...data.settings, notificationsEnabled: true, updatedAt: new Date().toISOString() };
      await repository.saveSchedule(settings, data.bcgEvents, data.controlEvents);
      await refresh();
      setToast('Напоминания включены и обновлены');
    } else if (nextPermission === 'denied') {
      setToast('Уведомления запрещены в настройках. Предстоящие события доступны в приложении.');
    } else if (nextPermission === 'unsupported') {
      setToast('Браузер не поддерживает системные уведомления. Используйте список событий в приложении.');
    }
  };

  const exportData = async () => {
    const backup = await repository.exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bcg-backup-${todayIso()}.json`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
      link.remove();
    }, 60000);
    setToast('Резервная копия JSON сформирована');
  };

  const importData = async (value: unknown) => {
    const imported = await repository.importBackup(value);
    setData(imported);
    setTab('schedule');
    setToast('Данные импортированы, напоминания обновлены');
  };

  const clearData = async () => {
    await notifications.cancelAll();
    await repository.clear();
    setData(EMPTY_APP_DATA);
    setTab('schedule');
    setToast('Все данные удалены с устройства');
  };

  if (loading) {
    return <main className="app-loading"><ShieldPlus size={48} aria-hidden="true" /><h1>БЦЖ-навигатор</h1><p>Открываем ваши данные…</p></main>;
  }

  if (loadError) {
    return <main className="app-loading"><h1>Не удалось открыть данные</h1><p>{loadError}</p><p>Проверьте, доступно ли хранилище IndexedDB в браузере.</p></main>;
  }

  if (!data.settings?.setupCompleted) return <Onboarding onComplete={saveSchedule} />;

  const settings = data.settings;
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">К основному содержимому</a>
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-brand"><span className="brand-mark"><ShieldPlus aria-hidden="true" /></span><div><strong>БЦЖ-навигатор</strong><span>Личный календарь БЦЖ-терапии</span></div></div>
          <span className="local-label"><LockKeyhole size={17} aria-hidden="true" />Только на устройстве</span>
        </div>
      </header>
      {!online && <div className="offline-banner" role="status"><CloudOff size={18} aria-hidden="true" />Офлайн. Основные функции и данные доступны на этом устройстве.</div>}
      <main id="main-content" className="app-content">
        {tab === 'schedule' && <SchedulePage data={data} permission={permission} onEnableNotifications={() => void enableNotifications()} onBcgSave={saveBcgEvent} onControlSave={saveControlEvent} onSymptoms={() => setTab('symptoms')} onQualityOfLife={() => setTab('quality')} onOpenData={() => setTab('data')} />}
        {tab === 'symptoms' && <SymptomsPage entries={data.symptomEntries} onSave={saveSymptoms} />}
        {tab === 'quality' && <QualityOfLifePage entries={data.qualityOfLifeEntries} onSave={saveQualityOfLife} />}
        {tab === 'preparation' && <PreparationPage events={data.bcgEvents} />}
        {tab === 'aftercare' && <AftercarePage />}
        {tab === 'data' && <SettingsPage key={settings.updatedAt} settings={settings} permission={permission} onSave={saveSchedule} onEnableNotifications={() => void enableNotifications()} onExport={exportData} onImport={importData} onClear={clearData} />}
        <PartnerFooter />
      </main>
      <BottomNavigation active={tab} onChange={setTab} />
      {toast && <div className="toast" role="status"><CheckCircle2 size={21} aria-hidden="true" />{toast}</div>}
    </div>
  );
}
