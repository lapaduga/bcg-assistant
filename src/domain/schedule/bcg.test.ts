import { describe, expect, it } from 'vitest';
import { addCalendarDays, addCalendarMonths, addCalendarYears, isIsoDate } from './dates';
import { changeBcgDate, completeBcgEvent, generateBcgSchedule, reconcileBcgSchedule } from './bcg';
import { generateControlSchedule } from './controls';
import type { AppSettings } from './types';

const NOW = '2026-01-01T12:00:00.000Z';

function settings(overrides: Partial<AppSettings> = {}): AppSettings {
  return {
    id: 'app',
    riskGroup: 'high',
    lastTurDate: '2023-12-01',
    inductionStartDate: '2024-01-01',
    durationYears: 1,
    regimen: 'swog',
    notificationsEnabled: false,
    setupCompleted: true,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('Календарные даты', () => {
  it('использует календарные месяцы и ограничивает день концом месяца', () => {
    expect(addCalendarMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addCalendarMonths('2023-01-31', 1)).toBe('2023-02-28');
    expect(addCalendarMonths('2024-01-31', 3)).toBe('2024-04-30');
    expect(addCalendarMonths('2024-02-29', 1)).toBe('2024-03-29');
    expect(addCalendarYears('2024-02-29', 1)).toBe('2025-02-28');
  });

  it('не приравнивает месяц к 30 дням и не допускает несуществующие даты', () => {
    expect(addCalendarMonths('2024-02-01', 1)).toBe('2024-03-01');
    expect(addCalendarDays('2024-02-01', 30)).toBe('2024-03-02');
    expect(isIsoDate('2023-02-29')).toBe(false);
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2024-02-30')).toBe(false);
  });
});

describe('Индукция и SWOG', () => {
  it('не строит график, пока не указана дата начала БЦЖ', () => {
    expect(generateBcgSchedule(settings({ inductionStartDate: undefined }), NOW)).toEqual([]);
    expect(generateBcgSchedule(settings({ inductionStartDate: undefined, regimen: 'monthly' }), NOW)).toEqual([]);
  });

  it('создаёт ровно 6 еженедельных дат индукции', () => {
    const events = generateBcgSchedule(settings(), NOW);
    expect(events.filter((event) => event.kind === 'induction').map((event) => event.plannedDate)).toEqual([
      '2024-01-01', '2024-01-08', '2024-01-15', '2024-01-22', '2024-01-29', '2024-02-05',
    ]);
  });

  it('создаёт S3, S6 и S12 для одного года, по 3 введения в серии', () => {
    const events = generateBcgSchedule(settings(), NOW);
    expect(events).toHaveLength(15);
    for (const [month, firstDate] of [[3, '2024-04-01'], [6, '2024-07-01'], [12, '2025-01-01']] as const) {
      const series = events.filter((event) => event.seriesId === `swog-${month}`);
      expect(series.map((event) => event.plannedDate)).toEqual([
        firstDate,
        addCalendarDays(firstDate, 7),
        addCalendarDays(firstDate, 14),
      ]);
    }
  });

  it('создаёт S3–S36 для трёх лет, включая три даты S36', () => {
    const events = generateBcgSchedule(settings({ durationYears: 3 }), NOW);
    expect(events).toHaveLength(27);
    const months = events.filter((event) => event.seriesMonth !== undefined).map((event) => event.seriesMonth);
    expect(new Set(months)).toEqual(new Set([3, 6, 12, 18, 24, 30, 36]));
    const s36 = events.filter((event) => event.seriesId === 'swog-36');
    expect(s36.map((event) => event.plannedDate)).toEqual(['2027-01-01', '2027-01-08', '2027-01-15']);
    for (const month of [3, 6, 12, 18, 24, 30, 36]) {
      expect(events.filter((event) => event.seriesId === `swog-${month}`)).toHaveLength(3);
    }
  });
});

describe('Ежемесячный режим', () => {
  it('начинает расчёт от подтверждённой предыдущей даты и ограничивает график сроком от D0', () => {
    const events = generateBcgSchedule(settings({
      regimen: 'monthly',
      previousBcgDate: '2024-02-05',
      durationYears: 1,
    }), NOW);
    const monthly = events.filter((event) => event.regimen === 'monthly' && event.kind === 'maintenance');
    expect(monthly[0].plannedDate).toBe('2024-03-05');
    expect(monthly.slice(0, 3).map((event) => event.plannedDate)).toEqual(['2024-03-05', '2024-04-05', '2024-05-05']);
    expect(monthly.at(-1)?.plannedDate).toBe('2024-12-05');
    expect(monthly.every((event) => event.plannedDate <= '2025-01-01')).toBe(true);
  });

  it('требует предыдущую дату для первого расчёта', () => {
    expect(() => generateBcgSchedule(settings({ regimen: 'monthly' }), NOW)).toThrow(/предыдущего введения/);
  });

  it('сохраняет историю и ручные даты при переходе со SWOG', () => {
    const originalSettings = settings();
    const original = generateBcgSchedule(originalSettings, NOW);
    const completed = completeBcgEvent(original.find((event) => event.id === 'swog-3-1')!, '2024-04-02', NOW);
    const edited = changeBcgDate(original.find((event) => event.id === 'swog-6-1')!, '2024-07-03', 'edited', NOW);
    const existing = original.map((event) => event.id === completed.event.id ? completed.event : event.id === edited.id ? edited : event);
    const nextSettings = settings({ regimen: 'monthly', previousBcgDate: '2024-04-02' });
    const result = reconcileBcgSchedule(
      generateBcgSchedule(nextSettings, NOW),
      existing,
      [completed.administration],
    );

    expect(result.find((event) => event.id === completed.event.id)).toEqual(completed.event);
    expect(result.find((event) => event.id === edited.id)?.plannedDate).toBe('2024-07-03');
    expect(result.find((event) => event.id === 'swog-6-2')).toBeUndefined();
    expect(result.find((event) => event.id === 'monthly-2024-05-02')?.plannedDate).toBe('2024-05-02');
  });
});

describe('Независимое изменение событий', () => {
  it('меняет только выбранную дату вручную', () => {
    const original = generateBcgSchedule(settings(), NOW);
    const changed = changeBcgDate(original[1], '2024-01-10', 'edited', NOW);
    const result = original.map((event) => event.id === changed.id ? changed : event);
    expect(result.map((event) => event.plannedDate)).toEqual(original.map((event, index) => index === 1 ? '2024-01-10' : event.plannedDate));
    expect(changed.status).toBe('edited');
  });

  it('переносит БЦЖ без изменения контрольного обследования', () => {
    const config = settings();
    const bcg = generateBcgSchedule(config, NOW);
    const controls = generateControlSchedule(config, NOW);
    const controlsBefore = structuredClone(controls);
    const moved = changeBcgDate(bcg.find((event) => event.id === 'swog-3-1')!, '2024-04-05', 'rescheduled', NOW);
    const nextBcg = bcg.map((event) => event.id === moved.id ? moved : event);

    expect(nextBcg.find((event) => event.id === moved.id)?.plannedDate).toBe('2024-04-05');
    expect(controls).toEqual(controlsBefore);
  });
});
