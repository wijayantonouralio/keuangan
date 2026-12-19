import type { Transfer } from '../domain/transfer';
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

export async function listTransfersForMonth(monthKey: string): Promise<Transfer[]> {
  const start = `${monthKey}-01`;
  const nextMonthStart = `${shiftMonth(monthKey, 1)}-01`;
  const database = await getDatabase();
  const transfers = await database.getAllFromIndex(
    'transfers',
    'by-date',
    IDBKeyRange.bound(start, nextMonthStart, false, true),
  );

  return transfers.sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));
}

export async function listAllTransfers(): Promise<Transfer[]> {
  const database = await getDatabase();
  const transfers = await database.getAll('transfers');
  return transfers.sort((left, right) => right.date.localeCompare(left.date) || right.id.localeCompare(left.id));
}

export async function saveTransfer(transfer: Transfer): Promise<void> {
  if (!Number.isSafeInteger(transfer.amount) || transfer.amount <= 0) {
    throw new RangeError('Transfer amount must be a positive whole rupiah amount.');
  }
  if (!isValidCalendarDate(transfer.date)) {
    throw new RangeError('Transfer date must be a valid local calendar date.');
  }
  if (transfer.fromAccountId === transfer.toAccountId) {
    throw new RangeError('Transfer accounts must be different.');
  }

  const database = await getDatabase();
  const [fromAccount, toAccount] = await Promise.all([
    database.get('accounts', transfer.fromAccountId),
    database.get('accounts', transfer.toAccountId),
  ]);

  if (!fromAccount || !toAccount) {
    throw new RangeError('Transfer accounts must exist.');
  }

  await database.put('transfers', transfer);
}

export async function deleteTransfer(id: string): Promise<void> {
  const database = await getDatabase();
  await database.delete('transfers', id);
}