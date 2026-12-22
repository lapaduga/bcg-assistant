import { describe, expect, it } from 'vitest';
import { evaluateQualityOfLife, LOW_HEALTH_VAS, SEVERE_EQ5D_LEVEL } from './evaluate';

const goodAnswers = {
  mobility: 1 as const,
  selfCare: 1 as const,
  usualActivities: 2 as const,
  painDiscomfort: 3 as const,
  anxietyDepression: 2 as const,
  healthVas: 70,
};

describe('Оценка результатов EQ-5D-5L', () => {
  it('не рекомендует врача при умеренных ответах и оценке выше порога', () => {
    expect(evaluateQualityOfLife(goodAnswers).recommendDoctor).toBe(false);
  });

  it.each(['mobility', 'selfCare', 'usualActivities', 'painDiscomfort', 'anxietyDepression'] as const)(
    'рекомендует врача при уровне %s 4 и выше',
    (dimension) => {
      expect(evaluateQualityOfLife({ ...goodAnswers, [dimension]: SEVERE_EQ5D_LEVEL }).recommendDoctor).toBe(true);
      expect(evaluateQualityOfLife({ ...goodAnswers, [dimension]: 5 }).recommendDoctor).toBe(true);
    },
  );

  it('рекомендует врача при низкой оценке здоровья по шкале VAS', () => {
    expect(evaluateQualityOfLife({ ...goodAnswers, healthVas: LOW_HEALTH_VAS }).recommendDoctor).toBe(true);
    expect(evaluateQualityOfLife({ ...goodAnswers, healthVas: 0 }).recommendDoctor).toBe(true);
  });

  it('не рекомендует врача при оценке VAS чуть выше порога', () => {
    expect(evaluateQualityOfLife({ ...goodAnswers, healthVas: LOW_HEALTH_VAS + 1 }).recommendDoctor).toBe(false);
  });
});
