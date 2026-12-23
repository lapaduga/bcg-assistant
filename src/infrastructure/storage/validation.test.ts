import { describe, expect, it } from 'vitest';
import { generateBcgSchedule } from '../../domain/schedule/bcg';
import { generateControlSchedule } from '../../domain/schedule/controls';
import { EMPTY_SYMPTOMS } from '../../domain/symptoms/defaults';
import type { AppData, AppSettings, QualityOfLifeEntry, SymptomEntry } from '../../domain/schedule/types';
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
  qualityOfLifeEntries: [],
};

const validQuality: QualityOfLifeEntry = {
  id: 'qol-1',
  date: '2026-01-03',
  createdAt: '2026-01-03T18:00:00.000Z',
  mobility: 1,
  selfCare: 2,
  usualActivities: 3,
  painDiscomfort: 4,
  anxietyDepression: 5,
  healthVas: 60,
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

  it('принимает настройки без даты начала БЦЖ', () => {
    const data = structuredClone(validData);
    if (data.settings) delete data.settings.inductionStartDate;
    expect(validateAppData(data).settings?.inductionStartDate).toBeUndefined();
  });

  it('отклоняет некорректную дату начала БЦЖ', () => {
    const data = structuredClone(validData);
    if (data.settings) data.settings.inductionStartDate = '2026-02-30';
    expect(() => validateAppData(data)).toThrow('inductionStartDate');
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

  it('принимает корректные ответы EQ-5D-5L', () => {
    const data = structuredClone(validData);
    data.qualityOfLifeEntries = [validQuality];
    expect(validateAppData(data).qualityOfLifeEntries).toEqual([validQuality]);
  });

  it('принимает старую резервную копию без опроса о качестве жизни', () => {
    const legacy = structuredClone(validData) as Partial<AppData>;
    delete legacy.qualityOfLifeEntries;
    expect(validateAppData(legacy).qualityOfLifeEntries).toEqual([]);
  });

  it.each([
    ['mobility', 0],
    ['selfCare', 6],
    ['usualActivities', 2.5],
    ['painDiscomfort', '3'],
    ['anxietyDepression', null],
  ])('отклоняет некорректный уровень %s', (key, value) => {
    const data = structuredClone(validData);
    data.qualityOfLifeEntries = [{ ...validQuality, [key]: value } as unknown as QualityOfLifeEntry];
    expect(() => validateAppData(data)).toThrow(`qualityOfLife.${key}`);
  });

  it.each([-1, 101, 50.5, Number.NaN])('отклоняет некорректную оценку здоровья %s', (healthVas) => {
    const data = structuredClone(validData);
    data.qualityOfLifeEntries = [{ ...validQuality, healthVas }];
    expect(() => validateAppData(data)).toThrow('qualityOfLife.healthVas');
  });
});
