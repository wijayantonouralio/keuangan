import type { Transaction } from './transaction';

export interface MonthlySummary {
  income: number;
  expense: number;
  net: number;
}

export function calculateMonthlySummary(transactions: Transaction[]): MonthlySummary {
  const income = transactions.reduce(
    (total, transaction) =>
      transaction.type === 'income' ? total + transaction.amount : total,
    0,
  );
  const expense = transactions.reduce(
    (total, transaction) =>
      transaction.type === 'expense' ? total + transaction.amount : total,
    0,
  );

  return { income, expense, net: income - expense };
}
