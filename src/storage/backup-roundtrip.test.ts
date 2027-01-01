import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createDefaultExpenseCategories } from '../domain/categories';
import { applyBackup, exportBackup } from './backup';
import { getDatabase } from './database';
import { addExpenseCategory, listExpenseCategories } from './expenseCategories';

async function clearDatabase(): Promise<void> {
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase('kauangan');
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}

describe('backup round-trip', () => {
  it('includes custom expense categories', async () => {
    await clearDatabase();
    const database = await getDatabase();

    await database.put('accounts', {
      id: 'kas',
      name: 'Kas',
      type: 'cash',
      openingBalance: 0,
    });
    await database.put('transactions', {
      id: 't1',
      type: 'expense',
      amount: 50_000,
      date: '2026-12-03',
      category: 'Langganan',
      accountId: 'kas',
    });
    const category = await addExpenseCategory('Langganan');

    const data = await exportBackup();
    expect(data.schemaVersion).toBe(4);
    expect(data.expenseCategories).toEqual([...createDefaultExpenseCategories(), category]);

    await applyBackup(data);

    expect(await listExpenseCategories()).toEqual([
      ...createDefaultExpenseCategories(),
      category,
    ]);
    const transactions = await database.getAll('transactions');
    expect(transactions[0].category).toBe('Langganan');
  });
});