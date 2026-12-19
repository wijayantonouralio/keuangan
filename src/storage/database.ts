import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Account } from '../domain/account';
import type { Budget } from '../domain/budget';
import type { RecurringRule } from '../domain/recurring';
import type { Transfer } from '../domain/transfer';
import type { Transaction } from '../domain/transaction';
import type { PlanningItem } from '../domain/planning';

const DEFAULT_ACCOUNT_ID = 'account-default';

interface KauanganDatabase extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string; 'by-account': string };
  };
  accounts: {
    key: string;
    value: Account;
    indexes: { 'by-name': string };
  };
  transfers: {
    key: string;
    value: Transfer;
    indexes: { 'by-date': string; 'by-from': string; 'by-to': string };
  };
  planning: {
    key: string;
    value: PlanningItem;
    indexes: { 'by-type': PlanningItem['type'] };
  };
  budgets: {
    key: string;
    value: Budget;
    indexes: { 'by-month': string; 'by-category': string };
  };
  recurringRules: {
    key: string;
    value: RecurringRule;
  };
}

let databasePromise: Promise<IDBPDatabase<KauanganDatabase>> | undefined;

async function migrateDatabase(database: IDBPDatabase<KauanganDatabase>): Promise<void> {
  const accounts = await database.getAll('accounts');
  let defaultAccount = accounts.find((account) => account.id === DEFAULT_ACCOUNT_ID);

  if (accounts.length === 0) {
    defaultAccount = { id: DEFAULT_ACCOUNT_ID, name: 'Kas', type: 'cash', openingBalance: 0 };
    await database.add('accounts', defaultAccount);
  }

  const transactions = await database.getAll('transactions');
  let needsUpdate = false;

  for (const transaction of transactions) {
    if (!transaction.accountId) {
      transaction.accountId = defaultAccount?.id ?? accounts[0]?.id ?? DEFAULT_ACCOUNT_ID;
      needsUpdate = true;
    }
  }

  if (!needsUpdate) return;

  const writeTransaction = database.transaction('transactions', 'readwrite');
  await Promise.all(transactions.map((transaction) => writeTransaction.store.put(transaction)));
  await writeTransaction.done;
}

export function getDatabase(): Promise<IDBPDatabase<KauanganDatabase>> {
  if (!databasePromise) {
    databasePromise = openDB<KauanganDatabase>('kauangan', 5, {
      upgrade(database, _oldVersion, _newVersion, transaction) {
        if (!database.objectStoreNames.contains('transactions')) {
          const transactions = database.createObjectStore('transactions', {
            keyPath: 'id',
          });
          transactions.createIndex('by-date', 'date');
        }
        if (!database.objectStoreNames.contains('accounts')) {
          const accounts = database.createObjectStore('accounts', { keyPath: 'id' });
          accounts.createIndex('by-name', 'name');
        }
        if (!database.objectStoreNames.contains('transfers')) {
          const transfers = database.createObjectStore('transfers', { keyPath: 'id' });
          transfers.createIndex('by-date', 'date');
          transfers.createIndex('by-from', 'fromAccountId');
          transfers.createIndex('by-to', 'toAccountId');
        }
        if (!database.objectStoreNames.contains('planning')) {
          const planning = database.createObjectStore('planning', { keyPath: 'id' });
          planning.createIndex('by-type', 'type');
        }
        if (!database.objectStoreNames.contains('budgets')) {
          const budgets = database.createObjectStore('budgets', { keyPath: 'id' });
          budgets.createIndex('by-month', 'monthKey');
          budgets.createIndex('by-category', 'category');
        }
        if (!database.objectStoreNames.contains('recurringRules')) {
          database.createObjectStore('recurringRules', { keyPath: 'id' });
        }

        const transactionsStore = transaction.objectStore('transactions');
        if (!transactionsStore.indexNames.contains('by-account')) {
          transactionsStore.createIndex('by-account', 'accountId');
        }
      },
    }).then(async (database) => {
      await migrateDatabase(database);
      return database;
    });
  }

  return databasePromise;
}