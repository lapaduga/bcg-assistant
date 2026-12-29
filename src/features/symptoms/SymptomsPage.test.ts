import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SymptomsPage } from './SymptomsPage';

describe('Дневник симптомов', () => {
  it('не оценивает симптомы автоматически и показывает справочное предупреждение', () => {
    const html = renderToStaticMarkup(createElement(SymptomsPage, { entries: [], onSave: async () => undefined }));
    expect(html).toContain('Дневник не оценивает симптомы');
    expect(html).toContain('При резком ухудшении состояния или угрозе жизни звоните 112');
    expect(html).toContain('Записи не просматриваются врачом');
    expect(html).not.toContain('Проверить и сохранить');
    expect(html).not.toContain('Экстренных признаков не отмечено');
  });

  it('показывает справочный блок о Гепан инстилл без автоматической привязки к симптомам', () => {
    const html = renderToStaticMarkup(createElement(SymptomsPage, { entries: [], onSave: async () => undefined }));
    expect(html).toContain('Справочно: если врач назначил Гепан инстилл');
    expect(html).toContain('30 минут');
    expect(html).not.toMatch(/\d+\s*мл/i);
  });
});
