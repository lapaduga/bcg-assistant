import { describe, expect, it } from 'vitest';
import { INITIAL_SETTINGS_DRAFT, draftToSettings, settingsToDraft } from './settingsDraft';

describe('Настройки без запроса группы риска', () => {
  it('не создаёт группу риска для нового пациента и сохраняет её в старых данных', () => {
    const draft = {
      ...INITIAL_SETTINGS_DRAFT,
      lastTurDate: '2026-01-01',
      inductionStartDate: '2026-02-01',
    };
    const created = draftToSettings(draft);
    expect(created).not.toHaveProperty('riskGroup');
    expect(settingsToDraft(created)).not.toHaveProperty('riskGroup');

    const existing = { ...created, riskGroup: 'high' as const };
    expect(draftToSettings(draft, existing).riskGroup).toBe('high');
  });
});
