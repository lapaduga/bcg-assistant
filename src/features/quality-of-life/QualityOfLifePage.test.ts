import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { addCalendarDays, todayIso } from '../../domain/schedule/dates';
import type { QualityOfLifeEntry } from '../../domain/schedule/types';
import { QualityOfLifePage } from './QualityOfLifePage';

describe('Страница опроса о качестве жизни', () => {
  it('показывает вопросы по одному на экран с кнопкой «Далее»', () => {
    const html = renderToStaticMarkup(createElement(QualityOfLifePage, { entries: [], onSave: async () => undefined }));
    expect(html).toContain('Вопрос 1 из 5');
    expect(html).toContain('Шаг 1 из 6');
    expect(html).toContain('Подвижность');
    expect((html.match(/class="qol-option /g) ?? []).length).toBe(5);
    expect(html).toContain('Я не могу ходить');
    expect(html).toContain('Далее');
    expect(html).not.toContain('Уход за собой');
    expect(html).not.toContain('Повседневная деятельность');
    expect(html).not.toContain('Тревога / депрессия');
    expect(html).not.toContain('100 — наилучшее');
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
    expect(html).not.toContain('Рекомендуем связаться с врачом');
    expect(html).not.toContain('history-list__item');
  });

  it('рекомендует связаться с врачом при плохих результатах', () => {
    const today = todayIso();
    const entry: QualityOfLifeEntry = {
      id: today,
      date: today,
      createdAt: new Date().toISOString(),
      mobility: 2,
      selfCare: 2,
      usualActivities: 3,
      painDiscomfort: 4,
      anxietyDepression: 2,
      healthVas: 55,
    };
    const html = renderToStaticMarkup(createElement(QualityOfLifePage, { entries: [entry], onSave: async () => undefined }));
    expect(html).toContain('Рекомендуем связаться с врачом');
    expect(html).toContain('Это не диагноз');
  });

  it('рекомендует связаться с врачом при низкой оценке здоровья', () => {
    const today = todayIso();
    const entry: QualityOfLifeEntry = {
      id: today,
      date: today,
      createdAt: new Date().toISOString(),
      mobility: 1,
      selfCare: 1,
      usualActivities: 1,
      painDiscomfort: 1,
      anxietyDepression: 1,
      healthVas: 35,
    };
    const html = renderToStaticMarkup(createElement(QualityOfLifePage, { entries: [entry], onSave: async () => undefined }));
    expect(html).toContain('Рекомендуем связаться с врачом');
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
