import { describe, expect, it } from 'vitest';
import {
  createDefaultExpenseCategories,
  EXPENSE_CATEGORIES,
  getExpenseCategoryOptions,
} from './categories';

describe('createDefaultExpenseCategories', () => {
  it('creates stable defaults in template order', () => {
    const defaults = createDefaultExpenseCategories();

    expect(defaults.map((category) => category.name)).toEqual(EXPENSE_CATEGORIES);
    expect(new Set(defaults.map((category) => category.id)).size).toBe(defaults.length);
  });
});

describe('getExpenseCategoryOptions', () => {
  it('keeps the provided order and removes duplicates without adding defaults', () => {
    const options = getExpenseCategoryOptions(['Langganan', 'makanan', '', 'Makanan']);

    expect(options).toEqual(['Langganan', 'makanan']);
    expect(options).not.toContain('Transportasi');
  });
});