export interface Transfer {
  id: string;
  amount: number;
  /** Local calendar date in YYYY-MM-DD format. */
  date: string;
  fromAccountId: string;
  toAccountId: string;
  note?: string;
}