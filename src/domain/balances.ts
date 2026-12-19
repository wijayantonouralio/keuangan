import type { Account } from './account';
import type { Transfer } from './transfer';
import type { Transaction } from './transaction';

export interface AccountBalance {
  account: Account;
  income: number;
  expense: number;
  transferredIn: number;
  transferredOut: number;
  balance: number;
}

/**
 * Balances are derived, never stored: opening balance plus income minus expenses,
 * plus transfers in, minus transfers out.
 */
export function calculateBalances(
  accounts: Account[],
  transactions: Transaction[],
  transfers: Transfer[],
): AccountBalance[] {
  const incomeByAccount = new Map<string, number>();
  const expenseByAccount = new Map<string, number>();
  const transferredInByAccount = new Map<string, number>();
  const transferredOutByAccount = new Map<string, number>();

  for (const transaction of transactions) {
    if (transaction.type === 'income') {
      incomeByAccount.set(
        transaction.accountId,
        (incomeByAccount.get(transaction.accountId) ?? 0) + transaction.amount,
      );
    } else {
      expenseByAccount.set(
        transaction.accountId,
        (expenseByAccount.get(transaction.accountId) ?? 0) + transaction.amount,
      );
    }
  }

  for (const transfer of transfers) {
    transferredOutByAccount.set(
      transfer.fromAccountId,
      (transferredOutByAccount.get(transfer.fromAccountId) ?? 0) + transfer.amount,
    );
    transferredInByAccount.set(
      transfer.toAccountId,
      (transferredInByAccount.get(transfer.toAccountId) ?? 0) + transfer.amount,
    );
  }

  return accounts
    .map((account) => {
      const income = incomeByAccount.get(account.id) ?? 0;
      const expense = expenseByAccount.get(account.id) ?? 0;
      const transferredIn = transferredInByAccount.get(account.id) ?? 0;
      const transferredOut = transferredOutByAccount.get(account.id) ?? 0;

      return {
        account,
        income,
        expense,
        transferredIn,
        transferredOut,
        balance: account.openingBalance + income - expense + transferredIn - transferredOut,
      };
    })
    .sort((left, right) => left.account.name.localeCompare(right.account.name, 'id'));
}

export function calculateTotalBalance(balances: AccountBalance[]): number {
  return balances.reduce((total, item) => total + item.balance, 0);
}