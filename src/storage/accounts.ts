import type { Account } from '../domain/account';
import { getDatabase } from './database';

export async function listAccounts(): Promise<Account[]> {
  const database = await getDatabase();
  const accounts = await database.getAll('accounts');
  return accounts.sort((left, right) => left.name.localeCompare(right.name, 'id'));
}

export async function saveAccount(account: Account): Promise<void> {
  if (!account.name.trim()) {
    throw new RangeError('Account name is required.');
  }
  if (!Number.isSafeInteger(account.openingBalance)) {
    throw new RangeError('Account opening balance must be a whole number.');
  }

  const database = await getDatabase();
  await database.put('accounts', account);
}

export async function deleteAccount(id: string): Promise<void> {
  const database = await getDatabase();
  const accounts = await database.getAll('accounts');

  if (accounts.length <= 1) {
    throw new Error('At least one account is required.');
  }

  const [transactions, sentTransfers, receivedTransfers] = await Promise.all([
    database.countFromIndex('transactions', 'by-account', id),
    database.countFromIndex('transfers', 'by-from', id),
    database.countFromIndex('transfers', 'by-to', id),
  ]);
  const recurringRules = await database.getAll('recurringRules');

  if (transactions + sentTransfers + receivedTransfers > 0) {
    throw new Error('Akun masih dipakai transaksi atau transfer.');
  }
  if (recurringRules.some((rule) => rule.accountId === id)) {
    throw new Error('Akun masih dipakai rencana berulang.');
  }

  await database.delete('accounts', id);
}