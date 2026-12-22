import { describe, expect, it } from 'vitest';
import {
  EMPTY_QOL_DRAFT,
  EQ5D_DIMENSIONS,
  draftToQualityEntry,
  entryToDraft,
  formatEq5dProfile,
  validateQualityDraft,
} from './eq5d5l';
import type { QualityOfLifeDraft } from './eq5d5l';

const complete: QualityOfLifeDraft = {
  mobility: 1,
  selfCare: 2,
  usualActivities: 3,
  painDiscomfort: 4,
  anxietyDepression: 5,
  healthVas: 70,
};

describe('Опросник EQ-5D-5L', () => {
  it('содержит 5 разделов по 5 вариантов ответа', () => {
    expect(EQ5D_DIMENSIONS).toHaveLength(5);
    EQ5D_DIMENSIONS.forEach((dimension) => {
      expect(dimension.options.map((option) => option.value)).toEqual([1, 2, 3, 4, 5]);
    });
  });

  it('требует ответ каждый раздел и оценку 0–100', () => {
    const errors = validateQualityDraft({ ...EMPTY_QOL_DRAFT });
    expect(Object.keys(errors).sort()).toEqual([
      'anxietyDepression',
      'healthVas',
      'mobility',
      'painDiscomfort',
      'selfCare',
      'usualActivities',
    ]);
    expect(errors.healthVas).toBe('Укажите число от 0 до 100');
  });

  it.each([-1, 101, 50.5])('отклоняет оценку здоровья %s', (healthVas) => {
    expect(validateQualityDraft({ ...complete, healthVas }).healthVas).toBe('Введите целое число от 0 до 100');
  });

  it('принимает крайние значения 0 и 100', () => {
    expect(validateQualityDraft({ ...complete, healthVas: 0 })).toEqual({});
    expect(validateQualityDraft({ ...complete, healthVas: 100 })).toEqual({});
  });

  it('требует оценку здоровья, если поле пустое', () => {
    expect(validateQualityDraft({ ...complete, healthVas: undefined }).healthVas).toBe('Укажите число от 0 до 100');
  });

  it('преобразует черновик в запись и обратно, сохраняя дату как id и createdAt', () => {
    const createdAt = '2026-01-03T18:00:00.000Z';
    const entry = draftToQualityEntry(complete, '2026-01-03', createdAt);
    expect(entry.id).toBe('2026-01-03');
    expect(entry.date).toBe('2026-01-03');
    expect(entry.createdAt).toBe(createdAt);
    expect(entryToDraft(entry)).toEqual(complete);
    expect(formatEq5dProfile(entry)).toBe('12345');
  });

  it('не создаёт запись из неполного черновика', () => {
    expect(() => draftToQualityEntry({ ...complete, healthVas: undefined }, '2026-01-03')).toThrow(
      'Опросник заполнен не полностью',
    );
  });
});
