import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Onboarding } from './Onboarding';

describe('Первый экран настройки', () => {
  it('сразу спрашивает срок терапии и не показывает группу риска', () => {
    const html = renderToStaticMarkup(createElement(Onboarding, { onComplete: async () => {} }));
    expect(html).toContain('Календарь БЦЖ-терапии пациента');
    expect(html).toContain('На какой срок Вам назначена БЦЖ-терапия?');
    expect(html).toContain('1 год');
    expect(html).toContain('3 года');
    expect(html).not.toContain('Группа риска');
  });
});
