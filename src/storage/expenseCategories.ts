import {
  createDefaultExpenseCategories,
  getExpenseCategoryOptions,
} from '../domain/categories';
import { createBudgetId } from '../domain/budget';
import type { ExpenseCategory } from '../domain/expenseCategory';
import { getDatabase } from './database';

function sameName(left: string, right: string): boolean {
  return left.toLocaleLowerCase('id') === right.toLocaleLowerCase('id');
}

const DEFAULT_CATEGORY_ORDER = new Map(
  createDefaultExpenseCategories().map((category, index) => [category.id, index] as const),
);

function categoryRank(category: ExpenseCategory): number {
  return DEFAULT_CATEGORY_ORDER.get(category.id) ?? Number.POSITIVE_INFINITY;
}

export async function listExpenseCategories(): Promise<ExpenseCategory[]> {
  const database = await getDatabase();
  const categories = await database.getAllFromIndex('expenseCategories', 'by-name');
  return categories.sort((left, right) => {
    const leftRank = categoryRank(left);
    const rightRank = categoryRank(right);
    if (leftRank !== rightRank) return leftRank - rightRank;
    return left.name.localeCompare(right.name, 'id');
  });
}

export async function addExpenseCategory(name: string): Promise<ExpenseCategory> {
  const trimmed = name.trim();
  if (!trimmed) throw new RangeError('Nama kategori tidak boleh kosong.');

  const categories = await listExpenseCategories();
  const options = getExpenseCategoryOptions(categories.map((category) => category.name));
  if (options.some((option) => sameName(option, trimmed))) {
    throw new RangeError('Nama kategori sudah dipakai.');
  }

  const category: ExpenseCategory = { id: crypto.randomUUID(), name: trimmed };
  const database = await getDatabase();
  await database.add('expenseCategories', category);
  return category;
}

export async function renameExpenseCategory(id: string, newName: string): Promise<void> {
  const database = await getDatabase();
  const category = await database.get('expenseCategories', id);
  if (!category) throw new Error('Kategori tidak ditemukan.');

  const trimmed = newName.trim();
  if (!trimmed) throw new RangeError('Nama kategori tidak boleh kosong.');
  if (sameName(category.name, trimmed)) return;

  const categories = await listExpenseCategories();
  const options = getExpenseCategoryOptions(categories.map((item) => item.name));
  if (options.some((option) => sameName(option, trimmed))) {
    throw new RangeError('Nama kategori sudah dipakai.');
  }

  const [transactions, recurringRules, budgets] = await Promise.all([
    database.getAll('transactions'),
    database.getAll('recurringRules'),
    database.getAll('budgets'),
  ]);

  const affectedTransactions = transactions.filter((item) => item.category === category.name);
  const affectedRules = recurringRules.filter((item) => item.category === category.name);
  const affectedBudgets = budgets.filter((item) => item.category === category.name);
  const budgetIds = new Set(budgets.map((item) => item.id));

  for (const budget of affectedBudgets) {
    if (budgetIds.has(createBudgetId(budget.monthKey, trimmed))) {
      throw new RangeError('Nama kategori baru sudah dipakai di anggaran bulan yang sama.');
    }
  }

  const write = database.transaction(
    ['transactions', 'recurringRules', 'budgets', 'expenseCategories'],
    'readwrite',
  );
  const transactionStore = write.objectStore('transactions');
  for (const item of affectedTransactions) {
    await transactionStore.put({ ...item, category: trimmed });
  }

  const ruleStore = write.objectStore('recurringRules');
  for (const item of affectedRules) {
    await ruleStore.put({ ...item, category: trimmed });
  }

  const budgetStore = write.objectStore('budgets');
  for (const item of affectedBudgets) {
    await budgetStore.delete(item.id);
    await budgetStore.put({
      ...item,
      id: createBudgetId(item.monthKey, trimmed),
      category: trimmed,
    });
  }

  await write.objectStore('expenseCategories').put({ ...category, name: trimmed });
  await write.done;
}

export async function deleteExpenseCategory(id: string): Promise<void> {
  const database = await getDatabase();
  const category = await database.get('expenseCategories', id);
  if (!category) throw new Error('Kategori tidak ditemukan.');

  const [transactions, recurringRules, budgets] = await Promise.all([
    database.getAll('transactions'),
    database.getAll('recurringRules'),
    database.getAll('budgets'),
  ]);

  const inUse =
    transactions.some((item) => item.category === category.name) ||
    recurringRules.some((item) => item.category === category.name) ||
    budgets.some((item) => item.category === category.name);

  if (inUse) {
    throw new RangeError('Kategori masih dipakai oleh transaksi, rencana, atau anggaran.');
  }

  const categoryCount = await database.count('expenseCategories');
  if (categoryCount <= 1) {
    throw new RangeError('Tidak bisa menghapus semua kategori.');
  }

  await database.delete('expenseCategories', id);
}