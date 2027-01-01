import type { ExpenseCategory } from './expenseCategory';
import type { TransactionType } from './transaction';

export const INCOME_CATEGORIES = ['Gaji', 'Usaha', 'Hadiah', 'Investasi', 'Lainnya'] as const;

export const EXPENSE_CATEGORIES = [
  'Makanan',
  'Transportasi',
  'Belanja',
  'Tagihan',
  'Kesehatan',
  'Hiburan',
  'Rumah',
  'Lainnya',
] as const;

export function createDefaultExpenseCategories(): ExpenseCategory[] {
  return EXPENSE_CATEGORIES.map((name, index) => ({ id: `default-${index}`, name }));
}

export function getExpenseCategoryOptions(categoryNames: readonly string[]): readonly string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const name of categoryNames) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase('id');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

export function getCategoriesForType(
  type: TransactionType,
  expenseCategoryNames: readonly string[] = [],
): readonly string[] {
  return type === 'income'
    ? INCOME_CATEGORIES
    : getExpenseCategoryOptions(expenseCategoryNames);
}
