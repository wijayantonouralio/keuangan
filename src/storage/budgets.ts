import type { Budget } from '../domain/budget';
import { getDatabase } from './database';

export async function listBudgetsForMonth(monthKey: string): Promise<Budget[]> {
  const database = await getDatabase();
  const budgets = await database.getAllFromIndex('budgets', 'by-month', monthKey);
  return budgets.sort((left, right) => left.category.localeCompare(right.category, 'id'));
}

export async function listAllBudgets(): Promise<Budget[]> {
  const database = await getDatabase();
  const budgets = await database.getAll('budgets');
  return budgets.sort(
    (left, right) =>
      right.monthKey.localeCompare(left.monthKey) ||
      left.category.localeCompare(right.category, 'id'),
  );
}

export async function replaceBudgetsForMonth(
  monthKey: string,
  budgets: Budget[],
): Promise<void> {
  for (const budget of budgets) {
    if (budget.monthKey !== monthKey) {
      throw new RangeError('Budget month does not match the selected month.');
    }
    if (!budget.category.trim()) {
      throw new RangeError('Budget category is required.');
    }
    if (!Number.isSafeInteger(budget.amount) || budget.amount <= 0) {
      throw new RangeError('Budget amount must be a positive whole rupiah amount.');
    }
  }

  const database = await getDatabase();
  const existing = await database.getAllFromIndex('budgets', 'by-month', monthKey);
  const incomingIds = new Set(budgets.map((budget) => budget.id));
  const transaction = database.transaction('budgets', 'readwrite');
  const store = transaction.objectStore('budgets');

  for (const budget of existing) {
    if (!incomingIds.has(budget.id)) await store.delete(budget.id);
  }
  for (const budget of budgets) await store.put(budget);

  await transaction.done;
}