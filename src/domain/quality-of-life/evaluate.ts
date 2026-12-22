import type { QualityOfLifeEntry } from '../schedule/types';
import { EQ5D_DIMENSIONS } from './eq5d5l';
import type { Eq5dDimension } from './eq5d5l';

export const SEVERE_EQ5D_LEVEL = 4;
export const LOW_HEALTH_VAS = 40;

export interface QualityOfLifeAssessment {
  recommendDoctor: boolean;
  severeDimensions: Eq5dDimension[];
  lowHealthVas: boolean;
}

export function evaluateQualityOfLife(
  answers: Pick<QualityOfLifeEntry, Eq5dDimension | 'healthVas'>,
): QualityOfLifeAssessment {
  const severeDimensions = EQ5D_DIMENSIONS
    .filter((dimension) => answers[dimension.id] >= SEVERE_EQ5D_LEVEL)
    .map((dimension) => dimension.id);
  const lowHealthVas = answers.healthVas <= LOW_HEALTH_VAS;
  return {
    recommendDoctor: severeDimensions.length > 0 || lowHealthVas,
    severeDimensions,
    lowHealthVas,
  };
}
