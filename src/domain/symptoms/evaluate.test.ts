import { describe, expect, it } from 'vitest';
import { EMPTY_SYMPTOMS } from './defaults';
import { evaluateSymptoms } from './evaluate';
import { GEPAN_DOCTOR_TEXT } from '../medical-content/rules';

describe('Правила симптомов', () => {
  it('рекомендует врача при температуре выше 38 °C, но не при ровно 38 °C', () => {
    expect(evaluateSymptoms({ ...EMPTY_SYMPTOMS, temperature: 38.1 }).level).toBe('doctor');
    expect(evaluateSymptoms({ ...EMPTY_SYMPTOMS, temperature: 38 }).level).toBe('none');
  });

  it.each([
    [{ ...EMPTY_SYMPTOMS, burning: true, burningSeverity: 'severe' as const }],
    [{ ...EMPTY_SYMPTOMS, frequentPainfulUrgency: true }],
    [{ ...EMPTY_SYMPTOMS, weakness: true }],
    [{ ...EMPTY_SYMPTOMS, generalCondition: 'worse' as const }],
  ])('применяет правила обращения к врачу для %o', (input) => {
    const result = evaluateSymptoms(input);
    expect(result.level).toBe('doctor');
    expect(result.recommendations).toContain('Обратитесь к врачу.');
  });

  it('при видимой крови приостанавливает следующую БЦЖ до разрешения врача', () => {
    const result = evaluateSymptoms({ ...EMPTY_SYMPTOMS, visibleBlood: true });
    expect(result.holdBcg).toBe(true);
    expect(result.recommendations).toContain('Не проводите следующую БЦЖ до разрешения врача.');
  });

  it('рекомендует связаться с врачом при болях в суставах', () => {
    expect(evaluateSymptoms({ ...EMPTY_SYMPTOMS, jointPain: true }).recommendations).toContain('Свяжитесь с врачом из-за болей в суставах.');
  });

  it.each([
    [{ ...EMPTY_SYMPTOMS, canUrinate: false }],
    [{ ...EMPTY_SYMPTOMS, breathingDifficulty: true }],
    [{ ...EMPTY_SYMPTOMS, generalCondition: 'severe' as const }],
  ])('даёт экстренную рекомендацию для %o', (input) => {
    expect(evaluateSymptoms(input).level).toBe('emergency');
  });

  it('экстренное правило имеет приоритет над кровью, температурой и местными симптомами', () => {
    const result = evaluateSymptoms({
      ...EMPTY_SYMPTOMS,
      breathingDifficulty: true,
      visibleBlood: true,
      temperature: 39.2,
      lowerAbdominalPain: true,
      jointPain: true,
    });
    expect(result.level).toBe('emergency');
    expect(result.recommendations).toEqual(['Немедленно обратитесь за экстренной медицинской помощью или позвоните 112.']);
    expect(result.recommendations.join(' ')).not.toContain('Гепан');
  });

  it('не предлагает Гепан при высокой температуре даже вместе с местными симптомами', () => {
    const result = evaluateSymptoms({
      ...EMPTY_SYMPTOMS,
      temperature: 39,
      lowerAbdominalPain: true,
      urethralPain: true,
      burning: true,
      burningSeverity: 'moderate',
      visibleBlood: true,
      frequentUrination: true,
      jointPain: true,
    });
    expect(result.level).toBe('doctor');
    expect(result.recommendations).toContain('Обратитесь к врачу.');
    expect(result.recommendations).toContain('Не проводите следующую БЦЖ до разрешения врача.');
    expect(result.holdBcg).toBe(true);
    expect(result.recommendations.join(' ')).not.toContain('Гепан');
  });

  it.each([
    [{ ...EMPTY_SYMPTOMS, lowerAbdominalPain: true }],
    [{ ...EMPTY_SYMPTOMS, urethralPain: true }],
    [{ ...EMPTY_SYMPTOMS, burning: true }],
    [{ ...EMPTY_SYMPTOMS, burning: true, burningSeverity: 'moderate' as const }],
    [{ ...EMPTY_SYMPTOMS, burning: true, burningSeverity: 'severe' as const }],
    [{ ...EMPTY_SYMPTOMS, frequentUrination: true }],
    [{ ...EMPTY_SYMPTOMS, visibleBlood: true }],
  ])('показывает врачебную формулировку о Гепан инстилл без экстренных признаков для %o', (input) => {
    const result = evaluateSymptoms(input);
    expect(result.recommendations).toContain(GEPAN_DOCTOR_TEXT);
  });

  it('не назначает самостоятельное введение, дозу или эффективность Гепана', () => {
    const result = evaluateSymptoms({ ...EMPTY_SYMPTOMS, lowerAbdominalPain: true, burning: true });
    const text = result.recommendations.join(' ');
    expect(text).toContain('это определяет врач');
    expect(text).not.toMatch(/самостоятельно|дозировка|\b\d+\s*мл\b|доказанн\w* эффективн\w*/i);
  });
});
