import { describe, expect, it } from 'vitest';
import {
  emptyTransactionFilters,
  filterTransactions,
  type TransactionFilters,
} from './filters';
import type { Transaction } from './transaction';

const accounts = [
  { id: 'kas', name: 'Kas', type: 'cash' as const, openingBalance: 0 },
  { id: 'bank', name: 'Bank', type: 'bank' as const, openingBalance: 0 },
];

const transactions: Transaction[] = [
  {
    id: 't1',
    type: 'expense',
    amount: 25000,
    date: '2026-12-01',
    category: 'Makanan',
    accountId: 'kas',
    merchant: 'Warung Bu Tin',
    note: 'Nasi putih',
  },
  {
    id: 't2',
    type: 'income',
    amount: 8000000,
    date: '2026-12-05',
    category: 'Gaji',
    accountId: 'bank',
  },
  {
    id: 't3',
    type: 'expense',
    amount: 150000,
    date: '2026-12-10',
    category: 'Transportasi',
    accountId: 'kas',
    note: 'Bensin',
  },
];

describe('filterTransactions', () => {
  it('returns everything with empty filters', () => {
    expect(filterTransactions(transactions, accounts, emptyTransactionFilters)).toHaveLength(3);
  });

  it('filters by type and account', () => {
    const filters: TransactionFilters = {
      query: '',
      type: 'expense',
      accountId: 'kas',
    };

    expect(filterTransactions(transactions, accounts, filters).map((item) => item.id)).toEqual([
      't1',
      't3',
    ]);
  });

  it('searches merchant, category, note, account, and date case-insensitively', () => {
    const filters: TransactionFilters = {
      query: 'WARUNG',
      type: 'all',
      accountId: 'all',
    };

    expect(filterTransactions(transactions, accounts, filters).map((item) => item.id)).toEqual([
      't1',
    ]);

    expect(
      filterTransactions(transactions, accounts, {
        ...filters,
        query: 'bank',
      }),
    ).toHaveLength(1);
    expect(
      filterTransactions(transactions, accounts, {
        ...filters,
        query: '2026-12-10',
      }),
    ).toHaveLength(1);
  });

  it('returns an empty list when nothing matches', () => {
    expect(
      filterTransactions(transactions, accounts, {
        ...emptyTransactionFilters,
        query: 'tidak-ada',
      }),
    ).toEqual([]);
  });
});