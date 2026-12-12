import { describe, expect, it } from 'vitest';
import { generateControlSchedule } from './controls';
import type { AppSettings } from './types';

const NOW = '2026-01-01T12:00:00.000Z';

function settings(overrides: Partial<AppSettings> = {}): AppSettings {
  return {
    id: 'app',
    riskGroup: 'intermediate',
    lastTurDate: '2023-10-15',
    inductionStartDate: '2024-01-01',
    durationYears: 1,
    regimen: 'swog',
    notificationsEnabled: false,
    setupCompleted: true,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('Контрольные обследования', () => {
  it('создаёт контроль каждые 3 месяца после ТУР только в период терапии', () => {
    const events = generateControlSchedule(settings(), NOW);
    expect(events.map((event) => event.plannedDate)).toEqual([
      '2024-01-15', '2024-04-15', '2024-07-15', '2024-10-15',
    ]);
    expect(events.every((event) => event.includes.join(',') === 'cystoscopy,urine-cytology')).toBe(true);
  });

  it('использует предыдущий фактический контроль и правила конца месяца', () => {
    const events = generateControlSchedule(settings({
      lastTurDate: '2023-10-01',
      lastControlDate: '2024-01-31',
      durationYears: 3,
    }), NOW);
    expect(events.slice(0, 5).map((event) => event.plannedDate)).toEqual([
      '2024-04-30', '2024-07-30', '2024-10-30', '2025-01-30', '2025-04-30',
    ]);
  });

  it('даёт одинаковые правила для промежуточной и высокой групп риска', () => {
    expect(generateControlSchedule(settings({ riskGroup: 'high' }), NOW)).toEqual(
      generateControlSchedule(settings({ riskGroup: 'intermediate' }), NOW),
    );
  });
});
