import { describe, expect, it } from 'vitest';
import { parseBackup } from './backup';

const validBackup = {
  app: 'kauangan',
  schemaVersion: 1,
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
};

describe('parseBackup', () => {
  it('parses a complete backup', () => {
    const data = parseBackup(JSON.stringify(validBackup));

    expect(data.app).toBe('kauangan');
    expect(data.accounts).toHaveLength(1);
    expect(data.transactions).toHaveLength(1);
    expect(data.transactions[0].amount).toBe(25000);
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
        JSON.stringify({
          ...validBackup,
          transactions: [{ ...validBackup.transactions[0], accountId: 'bank' }],
        }),
      ),
    ).toThrow(/akun yang tidak ada/);
  });

  it('rejects invalid dates', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...validBackup,
          transactions: [{ ...validBackup.transactions[0], date: '2026-02-30' }],
        }),
      ),
    ).toThrow(/tidak valid/);
  });
});