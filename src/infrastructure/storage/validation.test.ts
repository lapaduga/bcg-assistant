import { describe, expect, it } from 'vitest';
import { generateBcgSchedule } from '../../domain/schedule/bcg';
import { generateControlSchedule } from '../../domain/schedule/controls';
import { EMPTY_SYMPTOMS } from '../../domain/symptoms/defaults';
import type { AppData, AppSettings, SymptomEntry } from '../../domain/schedule/types';
import { validateAppData } from './validation';

const settings: AppSettings = {
  id: 'app',
  lastTurDate: '2025-12-01',
  inductionStartDate: '2026-01-01',
  durationYears: 1,
  regimen: 'swog',
  notificationsEnabled: false,
  setupCompleted: true,
  updatedAt: '2026-01-01T12:00:00.000Z',
};

const validData: AppData = {
  settings,
  bcgEvents: generateBcgSchedule(settings),
  administrations: [],
  controlEvents: generateControlSchedule(settings),
  controlAssessments: [],
  symptomEntries: [],
};

const validSymptoms: SymptomEntry = {
  ...EMPTY_SYMPTOMS,
  id: 'symptom-1',
  createdAt: '2026-01-02T12:00:00.000Z',
  lowerAbdominalPain: true,
  resultLevel: 'local',
  holdBcg: false,
};

describe('Валидация резервной копии', () => {
  it('принимает корректные настройки без группы риска', () => {
    expect(validateAppData(structuredClone(validData))).toEqual(validData);
  });

  it.each(['previousBcgDate', 'lastControlDate'] as const)('отклоняет пустую дату %s', (key) => {
    const data = structuredClone(validData);
    data.settings = { ...settings, [key]: '' };
    expect(() => validateAppData(data)).toThrow(key);
  });

  it('требует предыдущую дату для ежемесячного режима', () => {
    const data = structuredClone(validData);
    data.settings = { ...settings, regimen: 'monthly' };
    expect(() => validateAppData(data)).toThrow('previousBcgDate');
  });

  it.each([29, 46])('отклоняет температуру вне диапазона формы: %s', (temperature) => {
    const data = structuredClone(validData);
    data.symptomEntries = [{ ...validSymptoms, temperature }];
    expect(() => validateAppData(data)).toThrow('symptoms.temperature');
  });

  it('отклоняет нечисловую температуру и избыточные ночные эпизоды', () => {
    const invalidTemperature = structuredClone(validData);
    invalidTemperature.symptomEntries = [{ ...validSymptoms, temperature: Number.NaN }];
    expect(() => validateAppData(invalidTemperature)).toThrow('symptoms.temperature');

    const invalidNocturia = structuredClone(validData);
    invalidNocturia.symptomEntries = [{ ...validSymptoms, nocturiaEpisodes: 51 }];
    expect(() => validateAppData(invalidNocturia)).toThrow('symptoms.nocturiaEpisodes');
  });
});
