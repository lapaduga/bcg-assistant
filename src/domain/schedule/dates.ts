export type IsoDate = string;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string') return false;
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return (
    year >= 1900 &&
    year <= 2200 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

export function assertIsoDate(value: string): IsoDate {
  if (!isIsoDate(value)) throw new Error(`Некорректная дата: ${value}`);
  return value;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function addCalendarDays(date: IsoDate, amount: number): IsoDate {
  assertIsoDate(date);
  const { year, month, day } = dateParts(date);
  const result = new Date(year, month - 1, day + amount, 12);
  return toIsoDate(result.getFullYear(), result.getMonth() + 1, result.getDate());
}

export function addCalendarMonths(date: IsoDate, amount: number): IsoDate {
  assertIsoDate(date);
  if (!Number.isInteger(amount)) throw new Error('Количество месяцев должно быть целым');
  const { year, month, day } = dateParts(date);
  const monthIndex = year * 12 + (month - 1) + amount;
  const targetYear = Math.floor(monthIndex / 12);
  const targetMonth = (monthIndex % 12 + 12) % 12 + 1;
  const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return toIsoDate(targetYear, targetMonth, targetDay);
}

export function addCalendarYears(date: IsoDate, amount: number): IsoDate {
  return addCalendarMonths(date, amount * 12);
}

export function compareDates(left: IsoDate, right: IsoDate): number {
  return left.localeCompare(right);
}

export function todayIso(now = new Date()): IsoDate {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function formatDate(date: IsoDate, options?: Intl.DateTimeFormatOptions): string {
  assertIsoDate(date);
  const { year, month, day } = dateParts(date);
  const localDate = new Date(year, month - 1, day, 12);
  return new Intl.DateTimeFormat('ru-RU', options ?? {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(localDate);
}

export function formatShortDate(date: IsoDate): string {
  return formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function monthTitle(year: number, month: number): string {
  const title = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, 1, 12),
  );
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function dateParts(date: IsoDate): { year: number; month: number; day: number } {
  assertIsoDate(date);
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

function toIsoDate(year: number, month: number, day: number): IsoDate {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
