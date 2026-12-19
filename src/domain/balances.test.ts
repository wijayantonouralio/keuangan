import { describe, expect, it } from 'vitest';
import type { Account } from './account';
import type { Transfer } from './transfer';
import type { Transaction } from './transaction';
import { calculateBalances, calculateTotalBalance } from './balances';

const kas: Account = { id: 'kas', name: 'Kas', type: 'cash', openingBalance: 500_000 };
const bank: Account = { id: 'bank', name: 'Bank', type: 'bank', openingBalance: 0 };

function transaction(overrides: Partial<Transaction> & Pick<Transaction, 'id' | 'type' | 'amount' | 'date' | 'category' | 'accountId'>): Transaction {
  return {
    merchant: undefined,
    note: undefined,
    ...overrides,
  };
}

describe('calculateBalances', () => {
  it('starts from the opening balance', () => {
    const balances = calculateBalances([kas], [], []);

    expect(balances[0].balance).toBe(500_000);
  });

  it('adds income and subtracts expenses per account', () => {
    const transactions = [
      transaction({ id: 't1', type: 'income', amount: 5_000_000, date: '2026-12-01', category: 'Gaji', accountId: 'bank' }),
      transaction({ id: 't2', type: 'expense', amount: 250_000, date: '2026-12-02', category: 'Makanan', accountId: 'kas' }),
    ];

    const balances = calculateBalances([kas, bank], transactions, []);

    expect(balances.find((item) => item.account.id === 'kas')?.balance).toBe(250_000);
    expect(balances.find((item) => item.account.id === 'bank')?.balance).toBe(5_000_000);
    expect(calculateTotalBalance(balances)).toBe(5_250_000);
  });

  it('moves money between accounts without changing the total', () => {
    const transfers: Transfer[] = [
      {
        id: 'tr1',
        amount: 300_000,
        date: '2026-12-03',
        fromAccountId: 'bank',
        toAccountId: 'kas',
      },
    ];

    const balances = calculateBalances([kas, bank], [], transfers);

    expect(balances.find((item) => item.account.id === 'kas')?.balance).toBe(800_000);
    expect(balances.find((item) => item.account.id === 'bank')?.balance).toBe(-300_000);
    expect(calculateTotalBalance(balances)).toBe(500_000);
  });

  it('combines activity, transfers and multiple accounts', () => {
    const transactions = [
      transaction({ id: 't1', type: 'income', amount: 1_000_000, date: '2026-12-01', category: 'Gaji', accountId: 'bank' }),
      transaction({ id: 't2', type: 'expense', amount: 100_000, date: '2026-12-02', category: 'Transportasi', accountId: 'kas' }),
    ];
    const transfers: Transfer[] = [
      { id: 'tr1', amount: 200_000, date: '2026-12-03', fromAccountId: 'bank', toAccountId: 'kas' },
    ];

    const balances = calculateBalances([kas, bank], transactions, transfers);

    expect(balances.find((item) => item.account.id === 'kas')?.balance).toBe(600_000);
    expect(balances.find((item) => item.account.id === 'bank')?.balance).toBe(800_000);
    expect(calculateTotalBalance(balances)).toBe(1_400_000);
  });
});