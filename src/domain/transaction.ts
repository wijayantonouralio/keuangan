export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  /** Local calendar date in YYYY-MM-DD format. */
  date: string;
  category: string;
  accountId: string;
  merchant?: string;
  note?: string;
  receiptImage?: Blob;
}

export type TransactionDraft = Omit<Transaction, 'id'>;
