import { shiftMonth } from './month';

export interface CategoryTotal {
  category: string;
  amount: number;
  percent: number;
}

export interface CategoryBreakdown {
  monthKey: string;
  income: CategoryTotal[];
  expense: CategoryTotal[];
  totalIncome: number;
  totalExpense: number;
}

function groupByCategory(
  transactions: { type: 'income' | 'expense'; amount: number; category: string; date: string }[],
  monthKey: string,
  type: 'income' | 'expense',
): CategoryTotal[] {
  const totals = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.type !== type || !transaction.date.startsWith(monthKey)) continue;
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  }

  const grandTotal = [...totals.values()].reduce((total, amount) => total + amount, 0);

  return [...totals.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      percent: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
    }))
    .sort((left, right) => right.amount - left.amount || left.category.localeCompare(right.category));
}

export function calculateCategoryBreakdown(
  transactions: { type: 'income' | 'expense'; amount: number; category: string; date: string }[],
  monthKey: string,
): CategoryBreakdown {
  const income = groupByCategory(transactions, monthKey, 'income');
  const expense = groupByCategory(transactions, monthKey, 'expense');

  return {
    monthKey,
    income,
    expense,
    totalIncome: income.reduce((total, item) => total + item.amount, 0),
    totalExpense: expense.reduce((total, item) => total + item.amount, 0),
  };
}

export interface MonthlyPoint {
  monthKey: string;
  income: number;
  expense: number;
  net: number;
}

export function calculateMonthlyTrend(
  transactions: { type: 'income' | 'expense'; amount: number; category: string; date: string }[],
  endMonthKey: string,
  monthCount = 3,
): MonthlyPoint[] {
  const count = Number.isInteger(monthCount) && monthCount > 0 ? monthCount : 3;
  const points: MonthlyPoint[] = [];
  let currentMonth = endMonthKey;

  for (let index = 0; index < count; index += 1) {
    let income = 0;
    let expense = 0;

    for (const transaction of transactions) {
      if (!transaction.date.startsWith(currentMonth)) continue;
      if (transaction.type === 'income') income += transaction.amount;
      else expense += transaction.amount;
    }

    points.push({ monthKey: currentMonth, income, expense, net: income - expense });
    currentMonth = shiftMonth(currentMonth, -1);
  }

  return points.reverse();
}