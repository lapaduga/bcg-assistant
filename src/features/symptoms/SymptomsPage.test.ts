import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EMPTY_SYMPTOMS } from '../../domain/symptoms/defaults';
import { evaluateSymptoms } from '../../domain/symptoms/evaluate';
import { AssessmentResult } from './SymptomsPage';

describe('Справка о Гепан инстилл в результате симптомов', () => {
  it('показывает схему при местных симптомах без высокой температуры', () => {
    const assessment = evaluateSymptoms({ ...EMPTY_SYMPTOMS, lowerAbdominalPain: true });
    const html = renderToStaticMarkup(createElement(AssessmentResult, { assessment }));
    expect(html).toContain('Если врач назначил Гепан инстилл');
    expect(html).toContain('30 минут');
    expect(html).toContain('Первые 4 недели');
    expect(html).toContain('Ежемесячно');
    expect(html).not.toMatch(/\d+\s*мл/i);
  });

  it('скрывает Гепан и его схему при высокой температуре даже с местными симптомами', () => {
    const assessment = evaluateSymptoms({
      ...EMPTY_SYMPTOMS,
      temperature: 39,
      lowerAbdominalPain: true,
      burning: true,
    });
    const html = renderToStaticMarkup(createElement(AssessmentResult, { assessment }));
    expect(html).toContain('Обратитесь к врачу.');
    expect(html).not.toContain('Гепан');
    expect(html).not.toContain('30 минут');
  });
});
