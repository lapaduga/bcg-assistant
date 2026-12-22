import { describe, expect, it } from 'vitest';
import { buildReminders, futureReminders, notificationTime, reminderId } from './reminders';
import { generateBcgSchedule } from '../../domain/schedule/bcg';
import { generateControlSchedule } from '../../domain/schedule/controls';
import type { AppSettings } from '../../domain/schedule/types';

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
    }, '2025-12-31');

    expect(reminders.map((reminder) => ({ date: reminder.date, hour: reminder.hour }))).toEqual([
      { date: '2025-12-31', hour: 18 },
      { date: '2026-01-01', hour: 9 },
    ]);
    expect(new Set(reminders.map((reminder) => reminder.id)).size).toBe(2);
    expect(futureReminders(reminders, new Date(2025, 11, 31, 18, 30))).toHaveLength(1);
    expect(futureReminders(reminders, new Date(2025, 11, 31, 18, 30))[0].hour).toBe(9);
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
    const reminder = buildReminders({
      settings,
      bcgEvents: generateBcgSchedule(settings).slice(0, 1),
      administrations: [],
      controlEvents: [],
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [],
    }, '2025-12-31')[0];
    expect(reminder).toBeDefined();
    expect(`${reminder.title} ${reminder.body}`).not.toMatch(/рак|опухол|температур|кровь|боль/i);
  });
});
