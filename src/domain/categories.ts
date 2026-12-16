import type { TransactionType } from './transaction';

export const INCOME_CATEGORIES = ['Gaji', 'Usaha', 'Hadiah', 'Investasi', 'Lainnya'] as const;

export const EXPENSE_CATEGORIES = [
  'Makanan',
  'Transportasi',
  'Belanja',
  'Tagihan',
  'Kesehatan',
  'Hiburan',
  'Rumah',
  'Lainnya',
] as const;

export function getCategoriesForType(type: TransactionType): readonly string[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
