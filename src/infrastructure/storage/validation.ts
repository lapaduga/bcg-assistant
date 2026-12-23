import { isIsoDate } from '../../domain/schedule/dates';
import { isEq5dLevel } from '../../domain/quality-of-life/eq5d5l';
import type {
  AppData,
  AppSettings,
  BcgAdministration,
  BcgEvent,
  ControlAssessment,
  ControlEvent,
  Eq5dLevel,
  EventStatus,
  QualityOfLifeEntry,
  SymptomEntry,
} from '../../domain/schedule/types';
import { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION } from './StorageRepository';
import type { BackupFile } from './StorageRepository';

const STATUSES: EventStatus[] = ['planned', 'completed', 'rescheduled', 'missed', 'edited'];

export function parseBackup(value: unknown): BackupFile {
  const backup = asRecord(value, 'резервная копия');
  if (backup.format !== BACKUP_FORMAT || backup.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error('Файл имеет неподдерживаемый формат или версию');
  }
  if (typeof backup.exportedAt !== 'string' || typeof backup.medicalRulesVersion !== 'string') {
    throw new Error('В файле отсутствуют сведения о версии');
  }
  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: backup.exportedAt,
    medicalRulesVersion: backup.medicalRulesVersion,
    data: validateAppData(backup.data),
  };
}

export function validateAppData(value: unknown): AppData {
  const data = asRecord(value, 'данные');
  return {
    settings: data.settings === null ? null : validateSettings(data.settings),
    bcgEvents: asArray(data.bcgEvents, 'bcgEvents').map(validateBcgEvent),
    administrations: asArray(data.administrations, 'administrations').map(validateAdministration),
    controlEvents: asArray(data.controlEvents, 'controlEvents').map(validateControlEvent),
    controlAssessments: asArray(data.controlAssessments, 'controlAssessments').map(validateAssessment),
    symptomEntries: asArray(data.symptomEntries, 'symptomEntries').map(validateSymptoms),
    qualityOfLifeEntries: asArray(data.qualityOfLifeEntries ?? [], 'qualityOfLifeEntries').map(validateQualityOfLife),
  };
}

function validateSettings(value: unknown): AppSettings {
  const item = asRecord(value, 'settings');
  if (item.id !== 'app') fail('settings.id');
  if (item.riskGroup !== undefined && item.riskGroup !== 'intermediate' && item.riskGroup !== 'high') fail('riskGroup');
  if (item.durationYears !== 1 && item.durationYears !== 3) fail('durationYears');
  if (item.regimen !== 'swog' && item.regimen !== 'monthly') fail('regimen');
  date(item.lastTurDate, 'lastTurDate');
  optionalDate(item.inductionStartDate, 'inductionStartDate');
  optionalDate(item.previousBcgDate, 'previousBcgDate');
  optionalDate(item.lastControlDate, 'lastControlDate');
  if (item.regimen === 'monthly' && item.previousBcgDate === undefined) fail('previousBcgDate');
  bool(item.notificationsEnabled, 'notificationsEnabled');
  bool(item.setupCompleted, 'setupCompleted');
  text(item.updatedAt, 'updatedAt');
  return item as unknown as AppSettings;
}

function validateBcgEvent(value: unknown): BcgEvent {
  const item = asRecord(value, 'bcgEvent');
  text(item.id, 'bcgEvent.id');
  date(item.plannedDate, 'bcgEvent.plannedDate');
  if (item.kind !== 'induction' && item.kind !== 'maintenance') fail('bcgEvent.kind');
  if (item.regimen !== 'swog' && item.regimen !== 'monthly') fail('bcgEvent.regimen');
  if (!STATUSES.includes(item.status as EventStatus)) fail('bcgEvent.status');
  text(item.seriesId, 'bcgEvent.seriesId');
  integer(item.sequence, 'bcgEvent.sequence');
  optionalInteger(item.seriesMonth, 'bcgEvent.seriesMonth');
  text(item.createdAt, 'bcgEvent.createdAt');
  text(item.updatedAt, 'bcgEvent.updatedAt');
  return item as unknown as BcgEvent;
}

function validateAdministration(value: unknown): BcgAdministration {
  const item = asRecord(value, 'administration');
  text(item.id, 'administration.id');
  text(item.eventId, 'administration.eventId');
  date(item.actualDate, 'administration.actualDate');
  text(item.createdAt, 'administration.createdAt');
  return item as unknown as BcgAdministration;
}

function validateControlEvent(value: unknown): ControlEvent {
  const item = asRecord(value, 'controlEvent');
  text(item.id, 'controlEvent.id');
  date(item.plannedDate, 'controlEvent.plannedDate');
  if (!STATUSES.includes(item.status as EventStatus)) fail('controlEvent.status');
  integer(item.sequence, 'controlEvent.sequence');
  if (!Array.isArray(item.includes) || item.includes.join(',') !== 'cystoscopy,urine-cytology') {
    fail('controlEvent.includes');
  }
  text(item.createdAt, 'controlEvent.createdAt');
  text(item.updatedAt, 'controlEvent.updatedAt');
  return item as unknown as ControlEvent;
}

function validateAssessment(value: unknown): ControlAssessment {
  const item = asRecord(value, 'assessment');
  text(item.id, 'assessment.id');
  text(item.eventId, 'assessment.eventId');
  date(item.actualDate, 'assessment.actualDate');
  if (!Array.isArray(item.includes) || item.includes.join(',') !== 'cystoscopy,urine-cytology') {
    fail('assessment.includes');
  }
  text(item.createdAt, 'assessment.createdAt');
  return item as unknown as ControlAssessment;
}

function validateSymptoms(value: unknown): SymptomEntry {
  const item = asRecord(value, 'symptoms');
  text(item.id, 'symptoms.id');
  text(item.createdAt, 'symptoms.createdAt');
  const booleans = [
    'lowerAbdominalPain', 'urethralPain', 'burning', 'visibleBlood', 'frequentUrination',
    'nocturia', 'suddenUrgency', 'falseUrgency', 'frequentPainfulUrgency', 'weakness',
    'jointPain', 'canUrinate', 'breathingDifficulty', 'holdBcg',
  ];
  booleans.forEach((key) => bool(item[key], `symptoms.${key}`));
  if (item.burningSeverity !== undefined && !['mild', 'moderate', 'severe'].includes(String(item.burningSeverity))) {
    fail('symptoms.burningSeverity');
  }
  if (item.generalCondition !== 'normal' && item.generalCondition !== 'worse' && item.generalCondition !== 'severe') {
    fail('symptoms.generalCondition');
  }
  if (!['none', 'local', 'contact', 'doctor', 'emergency'].includes(String(item.resultLevel))) {
    fail('symptoms.resultLevel');
  }
  if (
    item.temperature !== undefined &&
    (typeof item.temperature !== 'number' || !Number.isFinite(item.temperature) || item.temperature < 30 || item.temperature > 45)
  ) {
    fail('symptoms.temperature');
  }
  if (item.nocturiaEpisodes !== undefined) {
    integer(item.nocturiaEpisodes, 'symptoms.nocturiaEpisodes');
    if (item.nocturiaEpisodes > 50) fail('symptoms.nocturiaEpisodes');
  }
  return item as unknown as SymptomEntry;
}

function validateQualityOfLife(value: unknown): QualityOfLifeEntry {
  const item = asRecord(value, 'qualityOfLife');
  text(item.id, 'qualityOfLife.id');
  date(item.date, 'qualityOfLife.date');
  text(item.createdAt, 'qualityOfLife.createdAt');
  eq5dLevel(item.mobility, 'qualityOfLife.mobility');
  eq5dLevel(item.selfCare, 'qualityOfLife.selfCare');
  eq5dLevel(item.usualActivities, 'qualityOfLife.usualActivities');
  eq5dLevel(item.painDiscomfort, 'qualityOfLife.painDiscomfort');
  eq5dLevel(item.anxietyDepression, 'qualityOfLife.anxietyDepression');
  integer(item.healthVas, 'qualityOfLife.healthVas');
  if (item.healthVas < 0 || item.healthVas > 100) fail('qualityOfLife.healthVas');
  return item as unknown as QualityOfLifeEntry;
}

function asRecord(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(name);
  return value as Record<string, unknown>;
}

function asArray(value: unknown, name: string): unknown[] {
  if (!Array.isArray(value) || value.length > 10000) fail(name);
  return value;
}

function date(value: unknown, name: string): void {
  if (!isIsoDate(value)) fail(name);
}

function optionalDate(value: unknown, name: string): void {
  if (value !== undefined) date(value, name);
}

function text(value: unknown, name: string): void {
  if (typeof value !== 'string' || value.length === 0 || value.length > 500) fail(name);
}

function bool(value: unknown, name: string): void {
  if (typeof value !== 'boolean') fail(name);
}

function integer(value: unknown, name: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) fail(name);
}

function optionalInteger(value: unknown, name: string): void {
  if (value !== undefined) integer(value, name);
}

function eq5dLevel(value: unknown, name: string): asserts value is Eq5dLevel {
  if (!isEq5dLevel(value)) fail(name);
}

function fail(name: string): never {
  throw new Error(`Некорректные данные в поле ${name}`);
}
