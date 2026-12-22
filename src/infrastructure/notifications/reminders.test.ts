import { describe, expect, it } from 'vitest';
import { buildReminders, futureReminders, notificationTime, reminderId } from './reminders';
import { generateBcgSchedule } from '../../domain/schedule/bcg';
import { generateControlSchedule } from '../../domain/schedule/controls';
import type { AppSettings, QualityOfLifeEntry } from '../../domain/schedule/types';

const settings: AppSettings = {
  id: 'app',
  riskGroup: 'high',
  lastTurDate: '2025-10-01',
  inductionStartDate: '2026-01-01',
  durationYears: 1,
  regimen: 'swog',
  notificationsEnabled: true,
  setupCompleted: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const qualityEntry: QualityOfLifeEntry = {
  id: '2026-01-02',
  date: '2026-01-02',
  createdAt: '2026-01-02T09:00:00.000Z',
  mobility: 1,
  selfCare: 1,
  usualActivities: 1,
  painDiscomfort: 1,
  anxietyDepression: 1,
  healthVas: 80,
};

describe('Напоминания', () => {
  it('не создаёт напоминания о прошедших событиях', () => {
    const reminders = buildReminders({
      settings,
      bcgEvents: generateBcgSchedule(settings, '2026-01-01T00:00:00.000Z'),
      administrations: [],
      controlEvents: generateControlSchedule(settings, '2026-01-01T00:00:00.000Z'),
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [],
    }, '2026-01-02');
    expect(reminders.some((reminder) => reminder.date < '2026-01-02')).toBe(false);
    expect(reminders.some((reminder) => reminder.id.startsWith('bcg-induction-1-'))).toBe(false);
  });

  it('отбрасывает время уведомления, которое уже прошло сегодня', () => {
    const reminders = [{ id: 'one', date: '2026-01-01', hour: 9, title: 'Напоминание', body: 'Процедура' }];
    expect(futureReminders(reminders, new Date(2026, 0, 1, 8, 0))).toHaveLength(1);
    expect(futureReminders(reminders, new Date(2026, 0, 1, 10, 0))).toHaveLength(0);
    expect(notificationTime('2026-01-01').getHours()).toBe(9);
  });

  it('создаёт напоминания за день в 18:00 и в день процедуры в 09:00', () => {
    const reminders = buildReminders({
      settings,
      bcgEvents: generateBcgSchedule(settings).slice(0, 1),
      administrations: [],
      controlEvents: [],
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [],
    }, '2025-12-31').filter((reminder) => reminder.id.startsWith('bcg-') || reminder.id.startsWith('control-'));

    expect(reminders.map((reminder) => ({ date: reminder.date, hour: reminder.hour }))).toEqual([
      { date: '2025-12-31', hour: 18 },
      { date: '2026-01-01', hour: 9 },
    ]);
    expect(new Set(reminders.map((reminder) => reminder.id)).size).toBe(2);
    expect(futureReminders(reminders, new Date(2025, 11, 31, 18, 30))).toHaveLength(1);
    expect(futureReminders(reminders, new Date(2025, 11, 31, 18, 30))[0].hour).toBe(9);
  });

  it('создаёт ежедневные напоминания об опросе на 7 дней в 10:00', () => {
    const reminders = buildReminders({
      settings,
      bcgEvents: [],
      administrations: [],
      controlEvents: [],
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [],
    }, '2026-01-02');

    expect(reminders.map((reminder) => reminder.date)).toEqual([
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
      '2026-01-05',
      '2026-01-06',
      '2026-01-07',
      '2026-01-08',
    ]);
    expect(reminders.every((reminder) => reminder.hour === 10)).toBe(true);
    expect(reminders.every((reminder) => reminder.id.startsWith('qol-'))).toBe(true);
    expect(reminders[0].title).toBe('Ежедневный опрос о качестве жизни');
  });

  it('не создаёт напоминание об опросе на день, который уже заполнен', () => {
    const reminders = buildReminders({
      settings,
      bcgEvents: [],
      administrations: [],
      controlEvents: [],
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [qualityEntry],
    }, '2026-01-02');

    expect(reminders).toHaveLength(6);
    expect(reminders[0].date).toBe('2026-01-03');
    expect(reminders.some((reminder) => reminder.date === '2026-01-02')).toBe(false);
  });

  it('создаёт целые идентификаторы в допустимом диапазоне', () => {
    for (const value of ['first', 'bcg-induction-1-2026-01-01-day-before', 'контроль', 'x'.repeat(1000)]) {
      const id = reminderId(value);
      expect(Number.isInteger(id)).toBe(true);
      expect(id).toBeGreaterThanOrEqual(1);
      expect(id).toBeLessThanOrEqual(2_147_483_647);
    }
  });

  it('не выводит диагноз или симптомы в тексте уведомления', () => {
    const reminders = buildReminders({
      settings,
      bcgEvents: generateBcgSchedule(settings).slice(0, 1),
      administrations: [],
      controlEvents: [],
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [],
    }, '2025-12-31');
    const eventReminder = reminders.find((reminder) => reminder.id.startsWith('bcg-'));
    const qualityReminder = reminders.find((reminder) => reminder.id.startsWith('qol-'));
    expect(eventReminder).toBeDefined();
    expect(qualityReminder).toBeDefined();
    for (const reminder of [eventReminder!, qualityReminder!]) {
      expect(`${reminder.title} ${reminder.body}`).not.toMatch(/рак|опухол|температур|кровь|боль/i);
    }
  });
});
