import type { IsoDate } from './dates';

export type RiskGroup = 'intermediate' | 'high';
export type TreatmentDuration = 1 | 3;
export type Regimen = 'swog' | 'monthly';
export type EventStatus = 'planned' | 'completed' | 'rescheduled' | 'missed' | 'edited';

export interface AppSettings {
  id: 'app';
  riskGroup?: RiskGroup;
  lastTurDate: IsoDate;
  inductionStartDate?: IsoDate;
  durationYears: TreatmentDuration;
  regimen: Regimen;
  previousBcgDate?: IsoDate;
  lastControlDate?: IsoDate;
  notificationsEnabled: boolean;
  setupCompleted: boolean;
  updatedAt: string;
}

export interface BcgEvent {
  id: string;
  kind: 'induction' | 'maintenance';
  regimen: Regimen;
  plannedDate: IsoDate;
  status: EventStatus;
  seriesId: string;
  seriesMonth?: number;
  sequence: number;
  createdAt: string;
  updatedAt: string;
}

export interface BcgAdministration {
  id: string;
  eventId: string;
  actualDate: IsoDate;
  createdAt: string;
}

export interface ControlEvent {
  id: string;
  plannedDate: IsoDate;
  status: EventStatus;
  sequence: number;
  includes: ['cystoscopy', 'urine-cytology'];
  createdAt: string;
  updatedAt: string;
}

export interface ControlAssessment {
  id: string;
  eventId: string;
  actualDate: IsoDate;
  includes: ['cystoscopy', 'urine-cytology'];
  createdAt: string;
}

export type GeneralCondition = 'normal' | 'worse' | 'severe';
export type BurningSeverity = 'mild' | 'moderate' | 'severe';
export type Eq5dLevel = 1 | 2 | 3 | 4 | 5;

export interface SymptomEntry {
  id: string;
  createdAt: string;
  lowerAbdominalPain: boolean;
  urethralPain: boolean;
  burning: boolean;
  burningSeverity?: BurningSeverity;
  visibleBlood: boolean;
  frequentUrination: boolean;
  nocturia: boolean;
  nocturiaEpisodes?: number;
  suddenUrgency: boolean;
  falseUrgency: boolean;
  frequentPainfulUrgency: boolean;
  temperature?: number;
  weakness: boolean;
  generalCondition: GeneralCondition;
  jointPain: boolean;
  canUrinate: boolean;
  breathingDifficulty: boolean;
  resultLevel: 'none' | 'local' | 'contact' | 'doctor' | 'emergency';
  holdBcg: boolean;
}

export interface QualityOfLifeEntry {
  /** Один ответ в день; id совпадает с date. */
  id: string;
  date: IsoDate;
  createdAt: string;
  mobility: Eq5dLevel;
  selfCare: Eq5dLevel;
  usualActivities: Eq5dLevel;
  painDiscomfort: Eq5dLevel;
  anxietyDepression: Eq5dLevel;
  /** Оценка здоровья по шкале 0–100 (EQ VAS). */
  healthVas: number;
}

export interface AppData {
  settings: AppSettings | null;
  bcgEvents: BcgEvent[];
  administrations: BcgAdministration[];
  controlEvents: ControlEvent[];
  controlAssessments: ControlAssessment[];
  symptomEntries: SymptomEntry[];
  qualityOfLifeEntries: QualityOfLifeEntry[];
}

export const EMPTY_APP_DATA: AppData = {
  settings: null,
  bcgEvents: [],
  administrations: [],
  controlEvents: [],
  controlAssessments: [],
  symptomEntries: [],
  qualityOfLifeEntries: [],
};
