import { describe, expect, it } from 'vitest';
import { calculateCategoryBreakdown, calculateMonthlyTrend } from './report';

function transaction(
  type: 'income' | 'expense',
  amount: number,
  category: string,
  date: string,
) {
  return { type, amount, category, date };
}

describe('calculateCategoryBreakdown', () => {
  it('groups and sorts income and expense for the selected month', () => {
    const transactions = [
      transaction('income', 5_000_000, 'Gaji', '2026-12-01'),
      transaction('income', 1_000_000, 'Usaha', '2026-12-02'),
      transaction('expense', 200_000, 'Makanan', '2026-12-03'),
      transaction('expense', 100_000, 'Transportasi', '2026-12-04'),
      transaction('expense', 999_000, 'Tagihan', '2026-11-30'),
    ];

    const breakdown = calculateCategoryBreakdown(transactions, '2026-12');

    expect(breakdown.totalIncome).toBe(6_000_000);
    expect(breakdown.totalExpense).toBe(300_000);
    expect(breakdown.income.map((item) => item.category)).toEqual(['Gaji', 'Usaha']);
    expect(breakdown.income[0].percent).toBeCloseTo(83.333, 2);
    expect(breakdown.expense.map((item) => item.category)).toEqual(['Makanan', 'Transportasi']);
    expect(breakdown.expense[0].percent).toBeCloseTo(66.667, 2);
  });

  it('returns empty arrays when the month has no transactions', () => {
    const breakdown = calculateCategoryBreakdown([], '2026-12');

    expect(breakdown.income).toEqual([]);
    expect(breakdown.expense).toEqual([]);
    expect(breakdown.totalIncome).toBe(0);
    expect(breakdown.totalExpense).toBe(0);
  });
});

describe('calculateMonthlyTrend', () => {
  it('builds a chronological three-month trend', () => {
    const transactions = [
      transaction('income', 3_000_000, 'Gaji', '2026-10-01'),
      transaction('expense', 1_000_000, 'Makanan', '2026-10-02'),
      transaction('income', 4_000_000, 'Gaji', '2026-11-01'),
      transaction('expense', 1_500_000, 'Makanan', '2026-11-02'),
      transaction('income', 5_000_000, 'Gaji', '2026-12-01'),
      transaction('expense', 2_000_000, 'Makanan', '2026-12-02'),
      transaction('income', 99_999_999, 'Gaji', '2026-09-01'),
    ];

    const trend = calculateMonthlyTrend(transactions, '2026-12', 3);

    expect(trend.map((point) => point.monthKey)).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(trend[0]).toMatchObject({ income: 3_000_000, expense: 1_000_000, net: 2_000_000 });
    expect(trend[1]).toMatchObject({ income: 4_000_000, expense: 1_500_000, net: 2_500_000 });
    expect(trend[2]).toMatchObject({ income: 5_000_000, expense: 2_000_000, net: 3_000_000 });
  });
});