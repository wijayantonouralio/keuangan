import { useMemo, useState, type FormEvent } from 'react';
import { getExpenseCategoryOptions } from '../../domain/categories';
import type { Account } from '../../domain/account';
import type { ExpenseCategory } from '../../domain/expenseCategory';
import type { Transaction } from '../../domain/transaction';

interface ReceiptReviewFormProps {
  fields: {
    date?: string;
    merchant?: string;
    amount?: number;
  };
  accounts: Account[];
  expenseCategories: readonly ExpenseCategory[];
  image: Blob;
  defaultDate: string;
  onSave: (transaction: Transaction) => Promise<void>;
  onCancel: () => void;
  onBack: () => void;
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
}

export function ReceiptReviewForm({
  fields,
  accounts,
  expenseCategories,
  image,
  defaultDate,
  onSave,
  onCancel,
  onBack,
}: ReceiptReviewFormProps) {
  const categoryOptions = useMemo(
    () => getExpenseCategoryOptions(expenseCategories.map((category) => category.name)),
    [expenseCategories],
  );
  const defaultCategory =
    categoryOptions.includes('Lainnya') ? 'Lainnya' : (categoryOptions[0] ?? 'Lainnya');
  const [amount, setAmount] = useState(fields.amount ? String(fields.amount) : '');
  const [date, setDate] = useState(fields.date ?? defaultDate);
  const [merchant, setMerchant] = useState(fields.merchant ?? '');
  const [category, setCategory] = useState(defaultCategory);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      setError('Masukkan total struk yang positif.');
      return;
    }
    if (!isValidDate(date)) {
      setError('Pilih tanggal struk yang valid.');
      return;
    }
    if (!accountId) {
      setError('Pilih akun asal uang.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: crypto.randomUUID(),
        type: 'expense',
        amount: parsedAmount,
        date,
        category,
        accountId,
        merchant: merchant.trim() || undefined,
        note: note.trim() || undefined,
        receiptImage: image,
      });
    } catch {
      setError('Transaksi foto belum tersimpan. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="transaction-form-card" aria-labelledby="receipt-review-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">TINJAU HASIL FOTO</p>
          <h2 id="receipt-review-title">Konfirmasi pengeluaran</h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>Batal</button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label className="form-field">
          <span>Total struk (rupiah)</span>
          <input
            autoFocus
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </label>

        <div className="form-row">
          <label className="form-field">
            <span>Asal uang</span>
            <select value={accountId} onChange={(event) => setAccountId(event.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Tanggal</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
        </div>

        <label className="form-field">
          <span>Kategori</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categoryOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>Toko atau penyedia <em>Opsional</em></span>
          <input
            type="text"
            value={merchant}
            onChange={(event) => setMerchant(event.target.value)}
            maxLength={120}
          />
        </label>

        <label className="form-field">
          <span>Catatan <em>Opsional</em></span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={500}
          />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Menyimpan…' : 'Simpan pengeluaran'}
          </button>
          <button className="secondary-button" type="button" onClick={onBack} disabled={isSaving}>
            Pilih foto lain
          </button>
        </div>
      </form>
    </section>
  );
}
