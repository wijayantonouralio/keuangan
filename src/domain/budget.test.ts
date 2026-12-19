import { describe, expect, it } from 'vitest';
import { calculateBudgetSummary } from './budget';

function transaction(
  type: 'income' | 'expense',
  amount: number,
  category: string,
  date: string,
) {
  return { type, amount, category, date };
}

function budget(monthKey: string, category: string, amount: number) {
  return { monthKey, category, amount };
}

describe('calculateBudgetSummary', () => {
  it('returns an empty summary when there is no budget or spending', () => {
    const summary = calculateBudgetSummary('2026-12', [], []);

    expect(summary.rows).toEqual([]);
    expect(summary.totalBudgeted).toBe(0);
    expect(summary.totalActual).toBe(0);
    expect(summary.overCount).toBe(0);
  });

  it('marks on-track, warning, over, and unbudgeted categories', () => {
    const transactions = [
      transaction('expense', 85_000, 'Makanan', '2026-12-03'),
      transaction('expense', 120_000, 'Transportasi', '2026-12-04'),
      transaction('expense', 50_000, 'Belanja', '2026-12-05'),
      transaction('income', 9_000_000, 'Gaji', '2026-12-01'),
      transaction('expense', 999_000, 'Tagihan', '2026-11-30'),
    ];
    const budgets = [
      budget('2026-12', 'Makanan', 100_000),
      budget('2026-12', 'Transportasi', 100_000),
      budget('2026-12', 'Belanja', 0),
    ];

    const summary = calculateBudgetSummary('2026-12', transactions, budgets);

    expect(summary.rows).toHaveLength(3);
    expect(summary.rows.find((row) => row.category === 'Makanan')?.state).toBe('warning');
    expect(summary.rows.find((row) => row.category === 'Transportasi')?.state).toBe('over');
    expect(summary.rows.find((row) => row.category === 'Belanja')?.state).toBe('unbudgeted');
    expect(summary.overCount).toBe(1);
    expect(summary.totalBudgeted).toBe(200_000);
    expect(summary.totalActual).toBe(255_000);
    expect(summary.totalRemaining).toBe(-55_000);
  });

  it('only uses the selected month and expense transactions', () => {
    const transactions = [
      transaction('expense', 500_000, 'Makanan', '2026-11-30'),
      transaction('income', 5_000_000, 'Gaji', '2026-12-01'),
    ];
    const budgets = [budget('2026-12', 'Makanan', 1_000_000)];

    const summary = calculateBudgetSummary('2026-12', transactions, budgets);

    expect(summary.rows).toHaveLength(1);
    expect(summary.rows[0].actual).toBe(0);
    expect(summary.rows[0].state).toBe('on-track');
    expect(summary.totalActual).toBe(0);
  });
});