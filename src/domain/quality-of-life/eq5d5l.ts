import type { IsoDate } from '../schedule/dates';
import type { Eq5dLevel, QualityOfLifeEntry } from '../schedule/types';

export type Eq5dDimension = 'mobility' | 'selfCare' | 'usualActivities' | 'painDiscomfort' | 'anxietyDepression';
export type QualityOfLifeField = Eq5dDimension | 'healthVas';
export type QualityOfLifeErrors = Partial<Record<QualityOfLifeField, string>>;

interface Eq5dOption {
  value: Eq5dLevel;
  label: string;
}

interface Eq5dDimensionDef {
  id: Eq5dDimension;
  title: string;
  prompt: string;
  options: Eq5dOption[];
}

const DEFAULT_PROMPT = 'Выберите один вариант, который лучше всего описывает ваше состояние сегодня.';

export const EQ5D_DIMENSIONS: Eq5dDimensionDef[] = [
  {
    id: 'mobility',
    title: 'Подвижность',
    prompt: DEFAULT_PROMPT,
    options: [
      { value: 1, label: 'У меня нет проблем при ходьбе' },
      { value: 2, label: 'У меня незначительные проблемы при ходьбе' },
      { value: 3, label: 'У меня умеренные проблемы при ходьбе' },
      { value: 4, label: 'У меня серьёзные проблемы при ходьбе' },
      { value: 5, label: 'Я не могу ходить' },
    ],
  },
  {
    id: 'selfCare',
    title: 'Уход за собой',
    prompt: DEFAULT_PROMPT,
    options: [
      { value: 1, label: 'У меня нет проблем с умыванием или одеванием' },
      { value: 2, label: 'У меня незначительные проблемы с умыванием или одеванием' },
      { value: 3, label: 'У меня умеренные проблемы с умыванием или одеванием' },
      { value: 4, label: 'У меня серьёзные проблемы с умыванием или одеванием' },
      { value: 5, label: 'Я не могу умыться или одеться самостоятельно' },
    ],
  },
  {
    id: 'usualActivities',
    title: 'Повседневная деятельность',
    prompt: 'Выберите один вариант, который лучше всего описывает ваше состояние сегодня. Например: работа, учёба, домашние дела, семейные занятия или досуг.',
    options: [
      { value: 1, label: 'У меня нет проблем с выполнением повседневных дел' },
      { value: 2, label: 'У меня незначительные проблемы с выполнением повседневных дел' },
      { value: 3, label: 'У меня умеренные проблемы с выполнением повседневных дел' },
      { value: 4, label: 'У меня серьёзные проблемы с выполнением повседневных дел' },
      { value: 5, label: 'Я не могу выполнять повседневные дела' },
    ],
  },
  {
    id: 'painDiscomfort',
    title: 'Боль / дискомфорт',
    prompt: DEFAULT_PROMPT,
    options: [
      { value: 1, label: 'У меня нет боли или дискомфорта' },
      { value: 2, label: 'У меня незначительная боль или дискомфорт' },
      { value: 3, label: 'У меня умеренная боль или дискомфорт' },
      { value: 4, label: 'У меня сильная боль или дискомфорт' },
      { value: 5, label: 'У меня крайне сильная боль или дискомфорт' },
    ],
  },
  {
    id: 'anxietyDepression',
    title: 'Тревога / депрессия',
    prompt: DEFAULT_PROMPT,
    options: [
      { value: 1, label: 'Я не испытываю тревоги или депрессии' },
      { value: 2, label: 'Я испытываю незначительную тревогу или депрессию' },
      { value: 3, label: 'Я испытываю умеренную тревогу или депрессию' },
      { value: 4, label: 'Я испытываю выраженную тревогу или депрессию' },
      { value: 5, label: 'Я испытываю крайне выраженную тревогу или депрессию' },
    ],
  },
];

export interface QualityOfLifeDraft {
  mobility?: Eq5dLevel;
  selfCare?: Eq5dLevel;
  usualActivities?: Eq5dLevel;
  painDiscomfort?: Eq5dLevel;
  anxietyDepression?: Eq5dLevel;
  healthVas?: number;
}

export const EMPTY_QOL_DRAFT: QualityOfLifeDraft = {};

export function isEq5dLevel(value: unknown): value is Eq5dLevel {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function validateQualityDraft(draft: QualityOfLifeDraft): QualityOfLifeErrors {
  const errors: QualityOfLifeErrors = {};
  for (const dimension of EQ5D_DIMENSIONS) {
    if (!isEq5dLevel(draft[dimension.id])) errors[dimension.id] = 'Выберите один вариант';
  }
  const healthVas = draft.healthVas;
  if (typeof healthVas !== 'number' || Number.isNaN(healthVas)) {
    errors.healthVas = 'Укажите число от 0 до 100';
  } else if (!Number.isInteger(healthVas) || healthVas < 0 || healthVas > 100) {
    errors.healthVas = 'Введите целое число от 0 до 100';
  }
  return errors;
}

function assertCompleteDraft(draft: QualityOfLifeDraft): asserts draft is Required<QualityOfLifeDraft> {
  if (Object.keys(validateQualityDraft(draft)).length > 0) {
    throw new Error('Опросник заполнен не полностью');
  }
}

export function draftToQualityEntry(
  draft: QualityOfLifeDraft,
  date: IsoDate,
  createdAt = new Date().toISOString(),
): QualityOfLifeEntry {
  assertCompleteDraft(draft);
  return {
    id: date,
    date,
    createdAt,
    mobility: draft.mobility,
    selfCare: draft.selfCare,
    usualActivities: draft.usualActivities,
    painDiscomfort: draft.painDiscomfort,
    anxietyDepression: draft.anxietyDepression,
    healthVas: draft.healthVas,
  };
}

export function entryToDraft(entry: QualityOfLifeEntry): QualityOfLifeDraft {
  return {
    mobility: entry.mobility,
    selfCare: entry.selfCare,
    usualActivities: entry.usualActivities,
    painDiscomfort: entry.painDiscomfort,
    anxietyDepression: entry.anxietyDepression,
    healthVas: entry.healthVas,
  };
}

export function formatEq5dProfile(entry: Pick<QualityOfLifeEntry, 'mobility' | 'selfCare' | 'usualActivities' | 'painDiscomfort' | 'anxietyDepression'>): string {
  return `${entry.mobility}${entry.selfCare}${entry.usualActivities}${entry.painDiscomfort}${entry.anxietyDepression}`;
}
