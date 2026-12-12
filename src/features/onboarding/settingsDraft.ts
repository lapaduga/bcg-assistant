import { isIsoDate } from '../../domain/schedule/dates';
import type { AppSettings, Regimen, RiskGroup, TreatmentDuration } from '../../domain/schedule/types';

export interface SettingsDraft {
  riskGroup: RiskGroup;
  lastTurDate: string;
  inductionStartDate: string;
  durationYears: TreatmentDuration;
  regimen: Regimen;
  previousBcgDate: string;
  lastControlDate: string;
}

export const INITIAL_SETTINGS_DRAFT: SettingsDraft = {
  riskGroup: 'intermediate',
  lastTurDate: '',
  inductionStartDate: '',
  durationYears: 1,
  regimen: 'swog',
  previousBcgDate: '',
  lastControlDate: '',
};

export type SettingsErrors = Partial<Record<keyof SettingsDraft, string>>;

export function settingsToDraft(settings: AppSettings): SettingsDraft {
  return {
    riskGroup: settings.riskGroup,
    lastTurDate: settings.lastTurDate,
    inductionStartDate: settings.inductionStartDate,
    durationYears: settings.durationYears,
    regimen: settings.regimen,
    previousBcgDate: settings.previousBcgDate ?? '',
    lastControlDate: settings.lastControlDate ?? '',
  };
}

export function validateDraft(draft: SettingsDraft): SettingsErrors {
  const errors: SettingsErrors = {};
  if (!isIsoDate(draft.lastTurDate)) errors.lastTurDate = 'Укажите дату последней ТУР';
  if (!isIsoDate(draft.inductionStartDate)) errors.inductionStartDate = 'Укажите фактическую дату начала БЦЖ';
  if (draft.previousBcgDate && !isIsoDate(draft.previousBcgDate)) {
    errors.previousBcgDate = 'Проверьте дату предыдущего введения';
  }
  if (draft.regimen === 'monthly' && !draft.previousBcgDate) {
    errors.previousBcgDate = 'Для первого ежемесячного расчёта эта дата обязательна';
  }
  if (draft.lastControlDate && !isIsoDate(draft.lastControlDate)) {
    errors.lastControlDate = 'Проверьте дату последнего обследования';
  }
  return errors;
}

export function draftToSettings(draft: SettingsDraft, current?: AppSettings): AppSettings {
  return {
    id: 'app',
    ...draft,
    previousBcgDate: draft.previousBcgDate || undefined,
    lastControlDate: draft.lastControlDate || undefined,
    notificationsEnabled: current?.notificationsEnabled ?? false,
    setupCompleted: true,
    updatedAt: new Date().toISOString(),
  };
}
