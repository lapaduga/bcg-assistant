import { describe, expect, it } from 'vitest';
import { applyControlCompletion, changeControlDate, completeControlEvent, generateControlSchedule } from './controls';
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
  it('не строит контрольные обследования, пока не указана дата начала БЦЖ', () => {
    expect(generateControlSchedule(settings({ inductionStartDate: undefined }), NOW)).toEqual([]);
  });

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

  it('не создаёт обследования раньше начала БЦЖ-терапии', () => {
    const events = generateControlSchedule(settings({
      lastTurDate: '2023-01-15',
      inductionStartDate: '2024-01-01',
    }), NOW);
    expect(events.map((event) => event.plannedDate)).toEqual([
      '2024-01-15', '2024-04-15', '2024-07-15', '2024-10-15',
    ]);
    expect(events.every((event) => event.plannedDate >= '2024-01-01')).toBe(true);
  });

  it('пересчитывает автоматические контроли от фактической даты и сохраняет ручные события', () => {
    const config = settings();
    const events = generateControlSchedule(config, NOW);
    const edited = changeControlDate(events[1], '2024-04-18', 'edited', NOW);
    const existing = events.map((event) => event.id === edited.id ? edited : event);
    const completion = completeControlEvent(events[0], '2024-01-20', NOW);
    const result = applyControlCompletion(config, existing, [], completion, NOW);

    expect(result.settings.lastControlDate).toBe('2024-01-20');
    expect(result.controlAssessments).toEqual([completion.assessment]);
    expect(result.controlEvents.find((event) => event.id === completion.event.id)?.status).toBe('completed');
    expect(result.controlEvents.find((event) => event.id === edited.id)?.plannedDate).toBe('2024-04-18');
    expect(result.controlEvents.filter((event) => event.status === 'planned').map((event) => event.plannedDate)).toEqual([
      '2024-04-20', '2024-07-20', '2024-10-20',
    ]);
  });

  it('не откатывает график от более ранней фактической даты', () => {
    const config = settings({ lastControlDate: '2024-06-30' });
    const events = generateControlSchedule(config, NOW);
    const completion = completeControlEvent(events[0], '2024-01-20', NOW);
    const result = applyControlCompletion(config, events, [], completion, NOW);
    expect(result.settings.lastControlDate).toBe('2024-06-30');
  });

  it('даёт одинаковые правила для промежуточной и высокой групп риска', () => {
    expect(generateControlSchedule(settings({ riskGroup: 'high' }), NOW)).toEqual(
      generateControlSchedule(settings({ riskGroup: 'intermediate' }), NOW),
    );
  });
});
