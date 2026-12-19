import { shiftMonth } from './month';
import type { TransactionType } from './transaction';

export interface RecurringRule {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  accountId: string;
  dayOfMonth: number;
  startDate: string;
  endDate?: string;
  note?: string;
}

export interface RecurringOccurrence {
  date: string;
  monthKey: string;
  day: number;
}

export interface RecurringProjectionItem {
  ruleId: string;
  type: TransactionType;
  amount: number;
  category: string;
  accountId: string;
  date: string;
  note?: string;
}

export interface RecurringProjection {
  items: RecurringProjectionItem[];
  income: number;
  expense: number;
  net: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function daysInMonth(monthKey: string): number {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month, 0).getDate();
}

export function clampedDayOfMonth(monthKey: string, dayOfMonth: number): number {
  return Math.min(dayOfMonth, daysInMonth(monthKey));
}

export function recurringOccurrenceDate(
  rule: RecurringRule,
  monthKey: string,
): string | null {
  if (
    !Number.isInteger(rule.dayOfMonth) ||
    rule.dayOfMonth < 1 ||
    rule.dayOfMonth > 31
  ) {
    return null;
  }

  const day = clampedDayOfMonth(monthKey, rule.dayOfMonth);
  const date = `${monthKey}-${pad2(day)}`;

  if (date < rule.startDate) return null;
  if (rule.endDate && date > rule.endDate) return null;

  return date;
}

export function recurringOccurrencesThrough(
  rule: RecurringRule,
  throughDate: string,
): RecurringOccurrence[] {
  if (!isValidCalendarDate(throughDate)) {
    throw new RangeError('Through date must be a valid calendar date.');
  }

  const startMonth = rule.startDate.slice(0, 7);
  const throughMonth = throughDate.slice(0, 7);
  if (startMonth > throughMonth) return [];

  const occurrences: RecurringOccurrence[] = [];
  let month = startMonth;

  while (month <= throughMonth) {
    const date = recurringOccurrenceDate(rule, month);
    if (date) {
      occurrences.push({
        date,
        monthKey: month,
        day: Number(date.slice(8, 10)),
      });
    }
    month = shiftMonth(month, 1);
  }

  return occurrences.filter((occurrence) => occurrence.date <= throughDate);
}

export function createRecurringTransactionId(ruleId: string, date: string): string {
  return `${ruleId}::${date}`;
}

export function nextRecurringOccurrence(
  rule: RecurringRule,
  fromDate: string,
): string | null {
  if (!isValidCalendarDate(fromDate)) return null;

  let month = fromDate.slice(0, 7);
  for (let index = 0; index < 240; index += 1) {
    const date = recurringOccurrenceDate(rule, month);
    if (date && date >= fromDate) return date;
    month = shiftMonth(month, 1);
  }

  return null;
}

export function calculateRecurringProjection(
  rules: RecurringRule[],
  monthKey: string,
  transactions: { id: string; type: TransactionType; amount: number; date: string }[],
): RecurringProjection {
  const existingIds = new Set(transactions.map((transaction) => transaction.id));
  const items: RecurringProjectionItem[] = [];

  for (const rule of rules) {
    const date = recurringOccurrenceDate(rule, monthKey);
    if (!date) continue;
    if (existingIds.has(createRecurringTransactionId(rule.id, date))) continue;

    items.push({
      ruleId: rule.id,
      type: rule.type,
      amount: rule.amount,
      category: rule.category,
      accountId: rule.accountId,
      date,
      note: rule.note,
    });
  }

  items.sort(
    (left, right) =>
      left.date.localeCompare(right.date) ||
      left.category.localeCompare(right.category, 'id'),
  );

  const income = items
    .filter((item) => item.type === 'income')
    .reduce((total, item) => total + item.amount, 0);
  const expense = items
    .filter((item) => item.type === 'expense')
    .reduce((total, item) => total + item.amount, 0);

  return { items, income, expense, net: income - expense };
}

export function validateRecurringRule(rule: RecurringRule): void {
  if (rule.type !== 'income' && rule.type !== 'expense') {
    throw new RangeError('Recurring type must be income or expense.');
  }
  if (!Number.isSafeInteger(rule.amount) || rule.amount <= 0) {
    throw new RangeError('Recurring amount must be a positive whole rupiah amount.');
  }
  if (!rule.category.trim()) {
    throw new RangeError('Recurring category is required.');
  }
  if (!rule.accountId) {
    throw new RangeError('Recurring account is required.');
  }
  if (!Number.isInteger(rule.dayOfMonth) || rule.dayOfMonth < 1 || rule.dayOfMonth > 31) {
    throw new RangeError('Recurring day must be between 1 and 31.');
  }
  if (!isValidCalendarDate(rule.startDate)) {
    throw new RangeError('Recurring start date must be a valid calendar date.');
  }
  if (rule.endDate !== undefined && (!isValidCalendarDate(rule.endDate) || rule.endDate < rule.startDate)) {
    throw new RangeError('Recurring end date must be valid and not before the start date.');
  }
}