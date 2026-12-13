import { GEPAN_DOCTOR_TEXT } from '../medical-content/rules';
import type { SymptomEntry } from '../schedule/types';

export type SymptomInput = Omit<SymptomEntry, 'id' | 'createdAt' | 'resultLevel' | 'holdBcg'>;
export type SymptomLevel = SymptomEntry['resultLevel'];

export interface SymptomAssessment {
  level: SymptomLevel;
  title: string;
  recommendations: string[];
  holdBcg: boolean;
  emergency: boolean;
}

export function evaluateSymptoms(input: SymptomInput): SymptomAssessment {
  if (!input.canUrinate || input.breathingDifficulty || input.generalCondition === 'severe') {
    return {
      level: 'emergency',
      title: 'Нужна экстренная медицинская помощь',
      recommendations: [
        'Немедленно обратитесь за экстренной медицинской помощью или позвоните 112.',
      ],
      holdBcg: true,
      emergency: true,
    };
  }

  const recommendations: string[] = [];
  const hasHighTemperature = input.temperature !== undefined && input.temperature > 38;
  const needsDoctor =
    hasHighTemperature ||
    (input.burning && input.burningSeverity === 'severe') ||
    input.frequentPainfulUrgency ||
    input.weakness ||
    input.generalCondition === 'worse';

  if (needsDoctor) recommendations.push('Обратитесь к врачу.');

  if (input.visibleBlood) {
    if (!needsDoctor) recommendations.push('Обратитесь к врачу.');
    recommendations.push('Не проводите следующую БЦЖ до разрешения врача.');
  }

  if (input.jointPain) recommendations.push('Свяжитесь с врачом из-за болей в суставах.');

  const hasLocalSymptoms =
    input.lowerAbdominalPain ||
    input.urethralPain ||
    input.burning ||
    input.visibleBlood ||
    input.frequentUrination;

  if (hasLocalSymptoms && !hasHighTemperature) recommendations.push(GEPAN_DOCTOR_TEXT);

  let level: SymptomLevel = 'none';
  let title = 'Экстренных признаков не отмечено';
  if (recommendations.length > 0) {
    level = hasLocalSymptoms ? 'local' : 'contact';
    title = 'Рекомендации по вашим симптомам';
  }
  if (input.jointPain) {
    level = 'contact';
    title = 'Рекомендуем связаться с врачом';
  }
  if (needsDoctor || input.visibleBlood) {
    level = 'doctor';
    title = 'Рекомендуем обратиться к врачу';
  }
  if (level === 'none') {
    recommendations.push('Продолжайте наблюдение. При появлении или усилении симптомов обратитесь к врачу.');
  }

  return {
    level,
    title,
    recommendations,
    holdBcg: input.visibleBlood,
    emergency: false,
  };
}
