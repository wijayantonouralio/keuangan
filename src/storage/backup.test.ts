import { describe, expect, it } from 'vitest';
import { createDefaultExpenseCategories } from '../domain/categories';
import { parseBackup } from './backup';

const defaultCategories = createDefaultExpenseCategories();

const validBackup = {
  app: 'kauangan',
  schemaVersion: 4,
  exportedAt: '2026-12-19T00:00:00.000Z',
  accounts: [{ id: 'kas', name: 'Kas', type: 'cash', openingBalance: 0 }],
  transactions: [
    {
      id: 't1',
      type: 'expense',
      amount: 25000,
      date: '2026-12-01',
      category: 'Makanan',
      accountId: 'kas',
    },
  ],
  transfers: [],
  planning: [],
  budgets: [],
  recurringRules: [
    {
      id: 'rule-food',
      type: 'expense',
      amount: 50000,
      category: 'Makanan',
      accountId: 'kas',
      dayOfMonth: 15,
      startDate: '2026-12-01',
    },
  ],
  expenseCategories: [...defaultCategories, { id: 'cat-1', name: 'Langganan' }],
};

const withoutRecurringRules = ({
  recurringRules: _recurringRules,
  ...backup
}: typeof validBackup) => backup;

const withoutExpenseCategories = ({
  expenseCategories: _expenseCategories,
  ...backup
}: typeof validBackup) => backup;

describe('parseBackup', () => {
  it('parses a complete backup', () => {
    const data = parseBackup(JSON.stringify(validBackup));

    expect(data.app).toBe('kauangan');
    expect(data.accounts).toHaveLength(1);
    expect(data.transactions).toHaveLength(1);
    expect(data.transactions[0].amount).toBe(25000);
    expect(data.schemaVersion).toBe(4);
    expect(data.recurringRules).toHaveLength(1);
    expect(data.recurringRules[0].category).toBe('Makanan');
    expect(data.expenseCategories).toEqual(validBackup.expenseCategories);
  });

  it('accepts an older backup without recurring rules', () => {
    const data = parseBackup(
      JSON.stringify({ ...withoutRecurringRules(validBackup), schemaVersion: 1 }),
    );

    expect(data.schemaVersion).toBe(4);
    expect(data.recurringRules).toEqual([]);
    expect(data.expenseCategories).toEqual(validBackup.expenseCategories);
  });

  it('restores defaults for a backup without categories', () => {
    const data = parseBackup(
      JSON.stringify({ ...withoutExpenseCategories(validBackup), schemaVersion: 1 }),
    );

    expect(data.schemaVersion).toBe(4);
    expect(data.expenseCategories).toEqual(defaultCategories);
  });

  it('accepts a schema-3 backup without categories and restores defaults', () => {
    const data = parseBackup(
      JSON.stringify({ ...withoutExpenseCategories(validBackup), schemaVersion: 3 }),
    );

    expect(data.schemaVersion).toBe(4);
    expect(data.expenseCategories).toEqual(defaultCategories);
  });

  it('rejects a schema-4 backup without expense categories', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({ ...withoutExpenseCategories(validBackup), schemaVersion: 4 }),
      ),
    ).toThrow(/tidak lengkap/);
  });

  it('rejects duplicate custom category names', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...validBackup,
          expenseCategories: [
            ...defaultCategories,
            { id: 'cat-1', name: 'Langganan' },
            { id: 'cat-2', name: 'langganan' },
          ],
        }),
      ),
    ).toThrow(/duplikat/);
  });

  it('accepts receipt data URLs', () => {
    const data = parseBackup(
      JSON.stringify({
        ...validBackup,
        transactions: [
          {
            ...validBackup.transactions[0],
            receiptImage: 'data:image/png;base64,iVBORw0KGgo=',
          },
        ],
      }),
    );

    expect(data.transactions[0].receiptImage).toContain('data:image/png;base64,');
  });

  it('rejects a file from another app', () => {
    expect(() => parseBackup(JSON.stringify({ ...validBackup, app: 'other' }))).toThrow(
      /bukan cadangan/,
    );
  });

  it('rejects transactions with unknown accounts', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({ ...validBackup, transactions: [{ ...validBackup.transactions[0], accountId: 'bank' }] }),
      ),
    ).toThrow(/akun yang tidak ada/);
  });

  it('rejects invalid dates', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({ ...validBackup, transactions: [{ ...validBackup.transactions[0], date: '2026-02-30' }] }),
      ),
    ).toThrow(/tidak valid/);
  });

  it('rejects recurring rules with an end date before the start date', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...validBackup,
          recurringRules: [
            {
              ...validBackup.recurringRules[0],
              startDate: '2026-12-20',
              endDate: '2026-12-01',
            },
          ],
        }),
      ),
    ).toThrow(/endDate/);
  });

  it('rejects recurring rules with unknown accounts', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...validBackup,
          recurringRules: [{ ...validBackup.recurringRules[0], accountId: 'bank' }],
        }),
      ),
    ).toThrow(/akun yang tidak ada/);
  });

  it('rejects a schema-2 backup without recurring rules', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({ ...withoutRecurringRules(validBackup), schemaVersion: 2 }),
      ),
    ).toThrow(/tidak lengkap/);
  });
});