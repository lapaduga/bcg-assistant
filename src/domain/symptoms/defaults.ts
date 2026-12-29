import type { SymptomInput } from '../schedule/types';

export const EMPTY_SYMPTOMS: SymptomInput = {
  lowerAbdominalPain: false,
  urethralPain: false,
  burning: false,
  burningSeverity: 'mild',
  visibleBlood: false,
  frequentUrination: false,
  nocturia: false,
  nocturiaEpisodes: 0,
  suddenUrgency: false,
  falseUrgency: false,
  frequentPainfulUrgency: false,
  temperature: undefined,
  weakness: false,
  generalCondition: 'normal',
  jointPain: false,
  canUrinate: true,
  breathingDifficulty: false,
};
