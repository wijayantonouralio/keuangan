import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { getDatabase } from './database';
import { listRecurringRules } from './recurring';

function openV4(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('kauangan', 4);
    request.onupgradeneeded = () => {
      const database = request.result;
      const accounts = database.createObjectStore('accounts', { keyPath: 'id' });
      accounts.createIndex('by-name', 'name');
      const transactions = database.createObjectStore('transactions', { keyPath: 'id' });
      transactions.createIndex('by-date', 'date');
      transactions.createIndex('by-account', 'accountId');
      const transfers = database.createObjectStore('transfers', { keyPath: 'id' });
      transfers.createIndex('by-date', 'date');
      transfers.createIndex('by-from', 'fromAccountId');
      transfers.createIndex('by-to', 'toAccountId');
      const planning = database.createObjectStore('planning', { keyPath: 'id' });
      planning.createIndex('by-type', 'type');
      const budgets = database.createObjectStore('budgets', { keyPath: 'id' });
      budgets.createIndex('by-month', 'monthKey');
      budgets.createIndex('by-category', 'category');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function seedV4(database: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(
      ['accounts', 'transactions', 'budgets'],
      'readwrite',
    );
    transaction.objectStore('accounts').put({
      id: 'kas-v4',
      name: 'Kas',
      type: 'cash',
      openingBalance: 0,
    });
    transaction.objectStore('transactions').put({
      id: 't-v4',
      type: 'expense',
      amount: 25000,
      date: '2026-12-01',
      category: 'Makanan',
      accountId: 'kas-v4',
    });
    transaction.objectStore('budgets').put({
      id: '2026-12::Makanan',
      monthKey: '2026-12',
      category: 'Makanan',
      amount: 100000,
    });
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

async function seedV4Database(): Promise<void> {
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase('kauangan');
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });

  const database = await openV4();
  await seedV4(database);
}

describe('database migration', () => {
  it('upgrades a v4 database to the current version', async () => {
    await seedV4Database();

    const database = await getDatabase();

    expect(database.version).toBe(7);
    expect(database.objectStoreNames.contains('recurringRules')).toBe(true);
    expect(database.objectStoreNames.contains('expenseCategories')).toBe(true);
    expect(await database.count('accounts')).toBe(1);
    expect(await database.count('transactions')).toBe(1);
    expect(await database.count('budgets')).toBe(1);

    const categories = await database.getAll('expenseCategories');
    expect(categories.map((category) => category.name)).toEqual([
      'Makanan',
      'Transportasi',
      'Belanja',
      'Tagihan',
      'Kesehatan',
      'Hiburan',
      'Rumah',
      'Lainnya',
    ]);
    expect(await listRecurringRules()).toEqual([]);

    await database.close();
  });
});