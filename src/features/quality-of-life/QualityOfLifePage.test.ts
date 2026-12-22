import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { addCalendarDays, todayIso } from '../../domain/schedule/dates';
import type { QualityOfLifeEntry } from '../../domain/schedule/types';
import { QualityOfLifePage } from './QualityOfLifePage';

describe('Страница опроса о качестве жизни', () => {
  it('показывает все 5 разделов и 5 вариантов ответа для нового пациента', () => {
    const html = renderToStaticMarkup(createElement(QualityOfLifePage, { entries: [], onSave: async () => undefined }));
    expect(html).toContain('Подвижность');
    expect(html).toContain('Уход за собой');
    expect(html).toContain('Повседневная деятельность');
    expect(html).toContain('Боль / дискомфорт');
    expect(html).toContain('Тревога / депрессия');
    expect((html.match(/class="qol-option /g) ?? []).length).toBe(25);
    expect(html).toContain('Я не могу ходить');
    expect(html).toContain('У меня крайне сильная боль или дискомфорт');
    expect(html).toContain('100 — наилучшее');
    expect(html).toContain('0 — наихудшее');
  });

  it('показывает итог за сегодня и не дублирует его в истории', () => {
    const today = todayIso();
    const entry: QualityOfLifeEntry = {
      id: today,
      date: today,
      createdAt: new Date().toISOString(),
      mobility: 1,
      selfCare: 2,
      usualActivities: 2,
      painDiscomfort: 3,
      anxietyDepression: 2,
      healthVas: 78,
    };
    const html = renderToStaticMarkup(createElement(QualityOfLifePage, { entries: [entry], onSave: async () => undefined }));
    expect(html).toContain('Опрос за сегодня заполнен');
    expect(html).toContain('78');
    expect(html).toContain('из 100');
    expect(html).toContain('Профиль: 12232');
    expect(html).toContain('Изменить ответы за сегодня');
    expect(html).not.toContain('history-list__item');
  });

  it('показывает предыдущие дни в истории', () => {
    const yesterday = addCalendarDays(todayIso(), -1);
    const entry: QualityOfLifeEntry = {
      id: yesterday,
      date: yesterday,
      createdAt: `${yesterday}T18:00:00.000Z`,
      mobility: 1,
      selfCare: 1,
      usualActivities: 1,
      painDiscomfort: 1,
      anxietyDepression: 1,
      healthVas: 90,
    };
    const html = renderToStaticMarkup(
      createElement(QualityOfLifePage, { entries: [entry], onSave: async () => undefined }),
    );
    expect(html).toContain('history-list__item');
    expect(html).toContain('Оценка здоровья: 90/100');
  });
});
