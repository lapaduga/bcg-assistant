import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { BcgDatabase, DexieStorageRepository } from './DexieStorageRepository';
import { BACKUP_FORMAT } from './StorageRepository';
import { generateBcgSchedule, completeBcgEvent } from '../../domain/schedule/bcg';
import { applyControlCompletion, completeControlEvent, generateControlSchedule } from '../../domain/schedule/controls';
import { EMPTY_SYMPTOMS } from '../../domain/symptoms/defaults';
import type { AppSettings, QualityOfLifeEntry, SymptomEntry } from '../../domain/schedule/types';

const names = new Set<string>();
afterEach(async () => {
  await Promise.all([...names].map((name) => BcgDatabase.delete(name)));
  names.clear();
});

function repository(): DexieStorageRepository {
  const name = `bcg-test-${crypto.randomUUID()}`;
  names.add(name);
  return new DexieStorageRepository(new BcgDatabase(name));
}

const settings: AppSettings = {
  id: 'app',
  riskGroup: 'intermediate',
  lastTurDate: '2025-12-01',
  inductionStartDate: '2026-01-01',
  durationYears: 1,
  regimen: 'swog',
  notificationsEnabled: true,
  setupCompleted: true,
  updatedAt: '2026-01-01T12:00:00.000Z',
};

const symptomEntry: SymptomEntry = {
  ...EMPTY_SYMPTOMS,
  id: 'symptom-1',
  createdAt: '2026-01-02T12:00:00.000Z',
  lowerAbdominalPain: true,
  resultLevel: 'local',
  holdBcg: false,
};

const qualityEntry: QualityOfLifeEntry = {
  id: '2026-01-03',
  date: '2026-01-03',
  createdAt: '2026-01-03T18:00:00.000Z',
  mobility: 1,
  selfCare: 2,
  usualActivities: 2,
  painDiscomfort: 3,
  anxietyDepression: 2,
  healthVas: 75,
};

describe('Dexie StorageRepository', () => {
  it('сохраняет данные после закрытия и повторного открытия базы', async () => {
    const first = repository();
    const bcgEvents = generateBcgSchedule(settings);
    const controlEvents = generateControlSchedule(settings);
    await first.saveSchedule(settings, bcgEvents, controlEvents);
    const completed = completeBcgEvent(bcgEvents[0], '2026-01-01');
    await first.saveBcgEvent(completed.event, completed.administration);
    await first.addSymptomEntry(symptomEntry);
    await first.saveQualityOfLifeEntry(qualityEntry);
    const name = first.database.name;
    first.close();

    const reopened = new DexieStorageRepository(new BcgDatabase(name));
    const restored = await reopened.load();
    expect(restored.settings).toEqual(settings);
    expect(restored.bcgEvents.find((event) => event.id === completed.event.id)?.status).toBe('completed');
    expect(restored.administrations).toEqual([completed.administration]);
    expect(restored.symptomEntries).toEqual([symptomEntry]);
    expect(restored.qualityOfLifeEntries).toEqual([qualityEntry]);
    reopened.close();
  });

  it('перезаписывает ответ за тот же день, не создавая дубль', async () => {
    const repo = repository();
    await repo.saveQualityOfLifeEntry(qualityEntry);
    await repo.saveQualityOfLifeEntry({ ...qualityEntry, healthVas: 82, painDiscomfort: 2 });
    const restored = await repo.load();
    expect(restored.qualityOfLifeEntries).toEqual([{ ...qualityEntry, healthVas: 82, painDiscomfort: 2 }]);
    repo.close();
  });

  it('экспортирует и импортирует полную резервную копию', async () => {
    const repo = repository();
    const bcgEvents = generateBcgSchedule(settings);
    await repo.saveSchedule(settings, bcgEvents, generateControlSchedule(settings));
    await repo.addSymptomEntry(symptomEntry);
    await repo.saveQualityOfLifeEntry(qualityEntry);
    const backup = await repo.exportBackup();
    expect(backup.format).toBe(BACKUP_FORMAT);
    expect(backup.medicalRulesVersion).toBe('1.2.1');

    await repo.clear();
    expect((await repo.load()).settings).toBeNull();
    const restored = await repo.importBackup(JSON.parse(JSON.stringify(backup)));
    expect(restored).toEqual(backup.data);
    expect(await repo.load()).toEqual(backup.data);
    repo.close();
  });

  it('отклоняет некорректный импорт и сохраняет текущие данные', async () => {
    const repo = repository();
    await repo.saveSchedule(settings, generateBcgSchedule(settings), generateControlSchedule(settings));
    const before = await repo.load();
    await expect(repo.importBackup({ format: BACKUP_FORMAT, schemaVersion: 1, data: { settings: { riskGroup: 'unknown' } } })).rejects.toThrow();
    expect(await repo.load()).toEqual(before);
    repo.close();
  });

  it('атомарно сохраняет фактический контроль и пересчитанный график', async () => {
    const repo = repository();
    const controlEvents = generateControlSchedule(settings);
    await repo.saveSchedule(settings, generateBcgSchedule(settings), controlEvents);
    const completion = completeControlEvent(controlEvents[0], '2026-01-04');
    const result = applyControlCompletion(settings, controlEvents, [], completion);
    await repo.saveControlCompletion(result.settings, result.controlEvents, completion.assessment);

    const restored = await repo.load();
    expect(restored.settings?.lastControlDate).toBe('2026-01-04');
    expect(restored.controlAssessments).toEqual([completion.assessment]);
    expect(restored.controlEvents.find((event) => event.id === completion.event.id)?.status).toBe('completed');
    repo.close();
  });

  it('полностью удаляет данные', async () => {
    const repo = repository();
    await repo.saveSchedule(settings, generateBcgSchedule(settings), generateControlSchedule(settings));
    await repo.addSymptomEntry(symptomEntry);
    await repo.saveQualityOfLifeEntry(qualityEntry);
    await repo.clear();
    expect(await repo.load()).toEqual({
      settings: null,
      bcgEvents: [],
      administrations: [],
      controlEvents: [],
      controlAssessments: [],
      symptomEntries: [],
      qualityOfLifeEntries: [],
    });
    repo.close();
  });
});
