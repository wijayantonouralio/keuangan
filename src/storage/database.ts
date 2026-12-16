import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Transaction } from '../domain/transaction';

interface KauanganDatabase extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string };
  };
}

let databasePromise: Promise<IDBPDatabase<KauanganDatabase>> | undefined;

export function getDatabase(): Promise<IDBPDatabase<KauanganDatabase>> {
  if (!databasePromise) {
    databasePromise = openDB<KauanganDatabase>('kauangan', 1, {
      upgrade(database) {
        const transactions = database.createObjectStore('transactions', {
          keyPath: 'id',
        });
        transactions.createIndex('by-date', 'date');
      },
    });
  }

  return databasePromise;
}
