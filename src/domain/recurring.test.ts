import { describe, expect, it } from 'vitest';
import {
  calculateRecurringProjection,
  createRecurringTransactionId,
  nextRecurringOccurrence,
  recurringOccurrencesThrough,
  recurringOccurrenceDate,
  validateRecurringRule,
  type RecurringRule,
} from './recurring';

function rule(overrides: Partial<RecurringRule> = {}): RecurringRule {
  return {
    id: 'rule-food',
    type: 'expense',
    amount: 50000,
    category: 'Makanan',
    accountId: 'kas',
    dayOfMonth: 15,
    startDate: '2026-12-01',
    ...overrides,
  };
}

describe('recurring rules', () => {
  it('clamps day 31 to the last day of shorter months', () => {
    const monthly = rule({ dayOfMonth: 31, startDate: '2026-01-01' });

    expect(recurringOccurrenceDate(monthly, '2026-01')).toBe('2026-01-31');
    expect(recurringOccurrenceDate(monthly, '2026-02')).toBe('2026-02-28');
    expect(recurringOccurrenceDate(monthly, '2026-03')).toBe('2026-03-31');
  });

  it('skips months before the start date and stops at the end date', () => {
    const monthly = rule({
      dayOfMonth: 15,
      startDate: '2026-12-20',
      endDate: '2027-02-10',
    });

    expect(recurringOccurrenceDate(monthly, '2026-12')).toBeNull();
    expect(recurringOccurrenceDate(monthly, '2027-01')).toBe('2027-01-15');
    expect(recurringOccurrenceDate(monthly, '2027-02')).toBeNull();
  });

  it('lists occurrences through a date without leaking future months', () => {
    const monthly = rule({ dayOfMonth: 15, startDate: '2026-12-01' });

    expect(recurringOccurrencesThrough(monthly, '2027-01-31').map((item) => item.date)).toEqual([
      '2026-12-15',
      '2027-01-15',
    ]);
    expect(recurringOccurrencesThrough(monthly, '2026-12-14')).toEqual([]);
  });

  it('finds the next occurrence after a date', () => {
    const monthly = rule({ dayOfMonth: 25, startDate: '2026-12-01' });

    expect(nextRecurringOccurrence(monthly, '2026-12-19')).toBe('2026-12-25');
    expect(nextRecurringOccurrence(monthly, '2026-12-26')).toBe('2027-01-25');
  });

  it('projects ungenerated occurrences and excludes ones already in the ledger', () => {
    const monthly = rule({ dayOfMonth: 15, startDate: '2026-12-01' });
    const existingId = createRecurringTransactionId(monthly.id, '2026-12-15');
    const transactions = [
      {
        id: existingId,
        type: 'expense' as const,
        amount: 50000,
        date: '2026-12-15',
      },
    ];

    const december = calculateRecurringProjection([monthly], '2026-12', transactions);
    const january = calculateRecurringProjection([monthly], '2027-01', transactions);

    expect(december.items).toEqual([]);
    expect(december.expense).toBe(0);
    expect(january.items).toHaveLength(1);
    expect(january.expense).toBe(50000);
    expect(january.net).toBe(-50000);
  });

  it('sums income and expense projections separately', () => {
    const income = rule({
      id: 'rule-salary',
      type: 'income',
      amount: 8000000,
      category: 'Gaji',
      dayOfMonth: 1,
      startDate: '2026-12-01',
    });
    const expense = rule({ id: 'rule-food', dayOfMonth: 15, startDate: '2026-12-01' });

    const projection = calculateRecurringProjection(
      [income, expense],
      '2026-12',
      [],
    );

    expect(projection.income).toBe(8000000);
    expect(projection.expense).toBe(50000);
    expect(projection.net).toBe(7950000);
    expect(projection.items).toHaveLength(2);
  });

  it('rejects an end date before the start date', () => {
    expect(() =>
      validateRecurringRule(rule({ startDate: '2026-12-20', endDate: '2026-12-01' })),
    ).toThrow(/end date/);
  });
});