import type { QualityOfLifeEntry } from '../schedule/types';
import { EQ5D_DIMENSIONS } from './eq5d5l';
import type { Eq5dDimension } from './eq5d5l';

export const SEVERE_EQ5D_LEVEL = 4;
export const LOW_HEALTH_VAS = 40;

export interface QualityOfLifeAssessment {
  recommendDoctor: boolean;
}

export function evaluateQualityOfLife(
  answers: Pick<QualityOfLifeEntry, Eq5dDimension | 'healthVas'>,
): QualityOfLifeAssessment {
  const hasSevereDimension = EQ5D_DIMENSIONS.some((dimension) => answers[dimension.id] >= SEVERE_EQ5D_LEVEL);
  return {
    recommendDoctor: hasSevereDimension || answers.healthVas <= LOW_HEALTH_VAS,
  };
}
