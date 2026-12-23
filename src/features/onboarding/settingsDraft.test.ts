import { describe, expect, it } from 'vitest';
import { INITIAL_SETTINGS_DRAFT, draftToSettings, settingsToDraft, validateDraft } from './settingsDraft';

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

  it('позволяет не указывать дату начала БЦЖ при настройке', () => {
    const draft = {
      ...INITIAL_SETTINGS_DRAFT,
      lastTurDate: '2026-01-01',
    };
    expect(validateDraft(draft)).toEqual({});
    const created = draftToSettings(draft);
    expect(created.inductionStartDate).toBeUndefined();
    expect(settingsToDraft(created).inductionStartDate).toBe('');
  });

  it('отклоняет некорректную дату начала БЦЖ', () => {
    const draft = {
      ...INITIAL_SETTINGS_DRAFT,
      lastTurDate: '2026-01-01',
      inductionStartDate: '2026-02-30',
    };
    expect(validateDraft(draft).inductionStartDate).toBe('Проверьте дату начала БЦЖ');
  });
});
