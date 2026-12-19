export type AccountType = 'cash' | 'bank' | 'e-wallet' | 'savings' | 'other';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Balance at the start of the record, in whole rupiah. */
  openingBalance: number;
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: 'Kas',
  bank: 'Bank',
  'e-wallet': 'E-wallet',
  savings: 'Tabungan',
  other: 'Lainnya',
};

export const ACCOUNT_TYPE_OPTIONS: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Kas' },
  { value: 'bank', label: 'Bank' },
  { value: 'e-wallet', label: 'E-wallet' },
  { value: 'savings', label: 'Tabungan' },
  { value: 'other', label: 'Lainnya' },
];