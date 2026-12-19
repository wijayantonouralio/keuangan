import type { Account } from './account';
import type { Transaction, TransactionType } from './transaction';

export interface TransactionFilters {
  query: string;
  type: 'all' | TransactionType;
  accountId: 'all' | string;
}

export const emptyTransactionFilters: TransactionFilters = {
  query: '',
  type: 'all',
  accountId: 'all',
};

export function filterTransactions(
  transactions: Transaction[],
  accounts: Account[],
  filters: TransactionFilters,
): Transaction[] {
  const query = filters.query.trim().toLocaleLowerCase('id');
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));

  return transactions.filter((transaction) => {
    if (filters.type !== 'all' && transaction.type !== filters.type) return false;
    if (filters.accountId !== 'all' && transaction.accountId !== filters.accountId) {
      return false;
    }
    if (!query) return true;

    const haystack = [
      transaction.merchant,
      transaction.category,
      transaction.note,
      transaction.date,
      accountNames.get(transaction.accountId),
    ]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLocaleLowerCase('id');

    return haystack.includes(query);
  });
}