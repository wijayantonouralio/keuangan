import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { EXPENSE_CATEGORIES } from '../domain/categories';
import { getDatabase, resetDatabase } from './database';
import {
  addExpenseCategory,
  deleteExpenseCategory,
  listExpenseCategories,
  renameExpenseCategory,
} from './expenseCategories';

async function clearDatabase(): Promise<void> {
  await resetDatabase();
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase('kauangan');
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}

async function seedAccountAndKas(): Promise<Awaited<ReturnType<typeof getDatabase>>> {
  const database = await getDatabase();
  await database.put('accounts', {
    id: 'kas',
    name: 'Kas',
    type: 'cash',
    openingBalance: 0,
  });
  return database;
}

describe('expense categories', () => {
  it('keeps defaults first, then custom categories, and renames a custom category everywhere', async () => {
    await clearDatabase();
    const database = await seedAccountAndKas();

    await database.put('transactions', {
      id: 't1',
      type: 'expense',
      amount: 50_000,
      date: '2026-12-03',
      category: 'Langganan',
      accountId: 'kas',
    });
    await database.put('budgets', {
      id: '2026-12::Langganan',
      monthKey: '2026-12',
      category: 'Langganan',
      amount: 200_000,
    });
    await database.put('recurringRules', {
      id: 'rule-1',
      type: 'expense',
      amount: 100_000,
      category: 'Langganan',
      accountId: 'kas',
      dayOfMonth: 10,
      startDate: '2026-12-01',
    });

    const category = await addExpenseCategory('Langganan');
    expect((await listExpenseCategories()).map((item) => item.name)).toEqual([
      ...EXPENSE_CATEGORIES,
      'Langganan',
    ]);

    await renameExpenseCategory(category.id, 'Langganan Digital');

    const transactions = await database.getAll('transactions');
    const budgets = await database.getAll('budgets');
    const rules = await database.getAll('recurringRules');

    expect(transactions[0].category).toBe('Langganan Digital');
    expect(
      budgets.find((budget) => budget.id === '2026-12::Langganan Digital')?.category,
    ).toBe('Langganan Digital');
    expect(budgets.some((budget) => budget.id === '2026-12::Langganan')).toBe(false);
    expect(rules[0].category).toBe('Langganan Digital');
    expect((await listExpenseCategories()).map((item) => item.name)).toEqual([
      ...EXPENSE_CATEGORIES,
      'Langganan Digital',
    ]);

    await expect(renameExpenseCategory(category.id, 'Makanan')).rejects.toThrow(
      /sudah dipakai/,
    );
    await expect(addExpenseCategory('langganan digital')).rejects.toThrow(/sudah dipakai/);
    await expect(deleteExpenseCategory(category.id)).rejects.toThrow(/masih dipakai/);

    const spare = await addExpenseCategory('Kupon');
    await deleteExpenseCategory(spare.id);
    expect((await listExpenseCategories()).map((item) => item.name)).toEqual([
      ...EXPENSE_CATEGORIES,
      'Langganan Digital',
    ]);

    await database.close();
  });

  it('renames and deletes an unused default category', async () => {
    await clearDatabase();
    const database = await seedAccountAndKas();

    const lain = (await listExpenseCategories()).find((category) => category.name === 'Lainnya');
    expect(lain).toBeDefined();

    await renameExpenseCategory(lain!.id, 'Lain-lain');
    expect((await listExpenseCategories()).map((item) => item.name)).toEqual([
      ...EXPENSE_CATEGORIES.slice(0, 7),
      'Lain-lain',
    ]);

    await deleteExpenseCategory(lain!.id);
    expect((await listExpenseCategories()).map((item) => item.name)).toEqual([
      ...EXPENSE_CATEGORIES.slice(0, 7),
    ]);

    await expect(addExpenseCategory('Makanan')).rejects.toThrow(/sudah dipakai/);

    await database.close();
  });

  it('blocks deleting a default category that is used, but renames it across transactions', async () => {
    await clearDatabase();
    const database = await seedAccountAndKas();

    await database.put('transactions', {
      id: 't1',
      type: 'expense',
      amount: 50_000,
      date: '2026-12-03',
      category: 'Makanan',
      accountId: 'kas',
    });

    const makanan = (await listExpenseCategories()).find((category) => category.name === 'Makanan');
    expect(makanan).toBeDefined();

    await expect(deleteExpenseCategory(makanan!.id)).rejects.toThrow(/masih dipakai/);

    await renameExpenseCategory(makanan!.id, 'Dapur');
    expect((await database.getAll('transactions'))[0].category).toBe('Dapur');
    expect((await listExpenseCategories()).some((category) => category.name === 'Dapur')).toBe(
      true,
    );

    await database.close();
  });

  it('blocks deleting the last category', async () => {
    await clearDatabase();
    const database = await seedAccountAndKas();

    const categories = await listExpenseCategories();
    expect(categories).toHaveLength(8);

    for (const category of categories.slice(0, 7)) {
      await deleteExpenseCategory(category.id);
    }
    expect(await listExpenseCategories()).toHaveLength(1);

    await expect(deleteExpenseCategory(categories[7].id)).rejects.toThrow(/semua kategori/);
    expect(await listExpenseCategories()).toHaveLength(1);

    await database.close();
  });
});