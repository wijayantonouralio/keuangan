import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { getDatabase } from './database';
import {
  listRecurringRules,
  saveRecurringRule,
  syncRecurringTransactions,
} from './recurring';

async function clearDatabase(): Promise<void> {
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase('kauangan');
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}

describe('recurring storage', () => {
  it('creates only occurrences through the given date and never duplicates them', async () => {
    await clearDatabase();
    const database = await getDatabase();

    await database.put('accounts', {
      id: 'kas',
      name: 'Kas',
      type: 'cash',
      openingBalance: 0,
    });
    await saveRecurringRule({
      id: 'rule-food',
      type: 'expense',
      amount: 50000,
      category: 'Makanan',
      accountId: 'kas',
      dayOfMonth: 15,
      startDate: '2026-12-01',
    });
    await saveRecurringRule({
      id: 'rule-future',
      type: 'expense',
      amount: 1000000,
      category: 'Tagihan',
      accountId: 'kas',
      dayOfMonth: 5,
      startDate: '2027-01-01',
    });

    const rules = await listRecurringRules();
    expect(await syncRecurringTransactions(rules, '2026-12-19')).toBe(1);

    const transactions = await database.getAll('transactions');
    expect(transactions).toHaveLength(1);
    expect(transactions[0].date).toBe('2026-12-15');

    expect(await syncRecurringTransactions(rules, '2026-12-19')).toBe(0);

    expect(await syncRecurringTransactions(rules, '2027-01-31')).toBe(2);
    expect(await database.count('transactions')).toBe(3);

    await database.close();
  });
});