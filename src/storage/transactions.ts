import type { Transaction } from '../domain/transaction';
import { shiftMonth } from '../domain/month';
import { getDatabase } from './database';

function isValidCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export async function listTransactionsForMonth(monthKey: string): Promise<Transaction[]> {
  const start = `${monthKey}-01`;
  const nextMonthStart = `${shiftMonth(monthKey, 1)}-01`;
  const database = await getDatabase();
  const transactions = await database.getAllFromIndex(
    'transactions',
    'by-date',
    IDBKeyRange.bound(start, nextMonthStart, false, true),
  );

  return transactions.sort(
    (left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id),
  );
}

export async function getTransaction(id: string): Promise<Transaction | undefined> {
  const database = await getDatabase();
  return database.get('transactions', id);
}

export async function listAllTransactions(): Promise<Transaction[]> {
  const database = await getDatabase();
  const transactions = await database.getAll('transactions');
  return transactions.sort(
    (left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id),
  );
}

export async function saveTransaction(transaction: Transaction): Promise<void> {
  if (!Number.isSafeInteger(transaction.amount) || transaction.amount <= 0) {
    throw new RangeError('Transaction amount must be a positive whole rupiah amount.');
  }
  if (!isValidCalendarDate(transaction.date)) {
    throw new RangeError('Transaction date must be a valid local calendar date.');
  }
  if (!transaction.category.trim()) {
    throw new RangeError('Transaction category is required.');
  }
  if (!transaction.accountId) {
    throw new RangeError('Transaction account is required.');
  }

  const database = await getDatabase();
  await database.put('transactions', transaction);
}

export async function deleteTransaction(id: string): Promise<void> {
  const database = await getDatabase();
  await database.delete('transactions', id);
}
