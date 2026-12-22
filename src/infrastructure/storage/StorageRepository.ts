import type {
  AppData,
  AppSettings,
  BcgAdministration,
  BcgEvent,
  ControlAssessment,
  ControlEvent,
  QualityOfLifeEntry,
  SymptomEntry,
} from '../../domain/schedule/types';

export const BACKUP_FORMAT = 'bcg-assistant-backup';
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  medicalRulesVersion: string;
  data: AppData;
}

export interface StorageRepository {
  load(): Promise<AppData>;
  saveSchedule(settings: AppSettings, bcgEvents: BcgEvent[], controlEvents: ControlEvent[]): Promise<void>;
  saveBcgEvent(event: BcgEvent, administration?: BcgAdministration): Promise<void>;
  saveControlEvent(event: ControlEvent, assessment?: ControlAssessment): Promise<void>;
  saveControlCompletion(settings: AppSettings, events: ControlEvent[], assessment: ControlAssessment): Promise<void>;
  addSymptomEntry(entry: SymptomEntry): Promise<void>;
  saveQualityOfLifeEntry(entry: QualityOfLifeEntry): Promise<void>;
  exportBackup(): Promise<BackupFile>;
  importBackup(value: unknown): Promise<AppData>;
  clear(): Promise<void>;
}
