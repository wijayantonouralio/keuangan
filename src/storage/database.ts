import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Transaction } from '../domain/transaction';
import type { PlanningItem } from '../domain/planning';

interface KauanganDatabase extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string };
  };
  planning: {
    key: string;
    value: PlanningItem;
    indexes: { 'by-type': PlanningItem['type'] };
  };
}

let databasePromise: Promise<IDBPDatabase<KauanganDatabase>> | undefined;

export function getDatabase(): Promise<IDBPDatabase<KauanganDatabase>> {
  if (!databasePromise) {
    databasePromise = openDB<KauanganDatabase>('kauangan', 2, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('transactions')) {
          const transactions = database.createObjectStore('transactions', {
            keyPath: 'id',
          });
          transactions.createIndex('by-date', 'date');
        }
        if (!database.objectStoreNames.contains('planning')) {
          const planning = database.createObjectStore('planning', {
            keyPath: 'id',
          });
          planning.createIndex('by-type', 'type');
        }
      },
    });
  }

  return databasePromise;
}
