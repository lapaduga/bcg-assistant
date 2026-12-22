import Dexie from 'dexie';
import type { Table } from 'dexie';
import { MEDICAL_RULES_VERSION } from '../../domain/medical-content/rules';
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
import type { BackupFile, StorageRepository } from './StorageRepository';
import { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION } from './StorageRepository';
import { parseBackup } from './validation';

export class BcgDatabase extends Dexie {
  settings!: Table<AppSettings, string>;
  bcgEvents!: Table<BcgEvent, string>;
  administrations!: Table<BcgAdministration, string>;
  controlEvents!: Table<ControlEvent, string>;
  controlAssessments!: Table<ControlAssessment, string>;
  symptomEntries!: Table<SymptomEntry, string>;
  qualityOfLifeEntries!: Table<QualityOfLifeEntry, string>;

  constructor(name = 'bcg-assistant') {
    super(name);
    this.version(1).stores({
      settings: 'id',
      bcgEvents: 'id, plannedDate, status',
      administrations: 'id, eventId, actualDate',
      controlEvents: 'id, plannedDate, status',
      controlAssessments: 'id, eventId, actualDate',
      symptomEntries: 'id, createdAt',
    });
    this.version(2).stores({
      qualityOfLifeEntries: 'id, date, createdAt',
    });
  }
}

export class DexieStorageRepository implements StorageRepository {
  constructor(readonly database: BcgDatabase = new BcgDatabase()) {}

  async load(): Promise<AppData> {
    const [settings, bcgEvents, administrations, controlEvents, controlAssessments, symptomEntries, qualityOfLifeEntries] =
      await Promise.all([
        this.database.settings.get('app'),
        this.database.bcgEvents.toArray(),
        this.database.administrations.toArray(),
        this.database.controlEvents.toArray(),
        this.database.controlAssessments.toArray(),
        this.database.symptomEntries.toArray(),
        this.database.qualityOfLifeEntries.toArray(),
      ]);
    return {
      settings: settings ?? null,
      bcgEvents,
      administrations,
      controlEvents,
      controlAssessments,
      symptomEntries,
      qualityOfLifeEntries,
    };
  }

  async saveSchedule(
    settings: AppSettings,
    bcgEvents: BcgEvent[],
    controlEvents: ControlEvent[],
  ): Promise<void> {
    await this.database.transaction(
      'rw',
      [this.database.settings, this.database.bcgEvents, this.database.controlEvents],
      async () => {
        await this.database.settings.put(settings);
        await this.database.bcgEvents.clear();
        await this.database.bcgEvents.bulkPut(bcgEvents);
        await this.database.controlEvents.clear();
        await this.database.controlEvents.bulkPut(controlEvents);
      },
    );
  }

  async saveBcgEvent(event: BcgEvent, administration?: BcgAdministration): Promise<void> {
    await this.database.transaction(
      'rw',
      [this.database.bcgEvents, this.database.administrations],
      async () => {
        await this.database.bcgEvents.put(event);
        if (administration) await this.database.administrations.put(administration);
      },
    );
  }

  async saveControlEvent(event: ControlEvent, assessment?: ControlAssessment): Promise<void> {
    await this.database.transaction(
      'rw',
      [this.database.controlEvents, this.database.controlAssessments],
      async () => {
        await this.database.controlEvents.put(event);
        if (assessment) await this.database.controlAssessments.put(assessment);
      },
    );
  }

  async saveControlCompletion(
    settings: AppSettings,
    events: ControlEvent[],
    assessment: ControlAssessment,
  ): Promise<void> {
    await this.database.transaction(
      'rw',
      [this.database.settings, this.database.controlEvents, this.database.controlAssessments],
      async () => {
        await this.database.settings.put(settings);
        await this.database.controlEvents.clear();
        await this.database.controlEvents.bulkPut(events);
        await this.database.controlAssessments.put(assessment);
      },
    );
  }

  async addSymptomEntry(entry: SymptomEntry): Promise<void> {
    await this.database.symptomEntries.add(entry);
  }

  async saveQualityOfLifeEntry(entry: QualityOfLifeEntry): Promise<void> {
    await this.database.qualityOfLifeEntries.put(entry);
  }

  async exportBackup(): Promise<BackupFile> {
    return {
      format: BACKUP_FORMAT,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      medicalRulesVersion: MEDICAL_RULES_VERSION,
      data: await this.load(),
    };
  }

  async importBackup(value: unknown): Promise<AppData> {
    const backup = parseBackup(value);
    const { data } = backup;
    await this.database.transaction('rw', this.database.tables, async () => {
      await Promise.all(this.database.tables.map((table) => table.clear()));
      if (data.settings) await this.database.settings.put(data.settings);
      await this.database.bcgEvents.bulkPut(data.bcgEvents);
      await this.database.administrations.bulkPut(data.administrations);
      await this.database.controlEvents.bulkPut(data.controlEvents);
      await this.database.controlAssessments.bulkPut(data.controlAssessments);
      await this.database.symptomEntries.bulkPut(data.symptomEntries);
      await this.database.qualityOfLifeEntries.bulkPut(data.qualityOfLifeEntries);
    });
    return data;
  }

  async clear(): Promise<void> {
    await this.database.transaction('rw', this.database.tables, async () => {
      await Promise.all(this.database.tables.map((table) => table.clear()));
    });
  }

  close(): void {
    this.database.close();
  }
}
