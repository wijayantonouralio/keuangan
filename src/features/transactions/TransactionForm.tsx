import { useEffect, useState, type FormEvent } from 'react';
import { getCategoriesForType } from '../../domain/categories';
import { getLocalDateString } from '../../domain/month';
import type { Account } from '../../domain/account';
import type { Transaction, TransactionType } from '../../domain/transaction';

interface TransactionFormProps {
  transaction?: Transaction;
  accounts: Account[];
  defaultDate: string;
  onSave: (transaction: Transaction) => Promise<void>;
  onCancel: () => void;
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function TransactionForm({
  transaction,
  accounts,
  defaultDate,
  onSave,
  onCancel,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>(transaction?.type ?? 'expense');
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '');
  const [date, setDate] = useState(transaction?.date ?? defaultDate ?? getLocalDateString(new Date()));
  const [category, setCategory] = useState(
    transaction?.category ?? getCategoriesForType('expense')[0],
  );
  const [accountId, setAccountId] = useState(
    transaction?.accountId ?? accounts[0]?.id ?? '',
  );
  const [merchant, setMerchant] = useState(transaction?.merchant ?? '');
  const [note, setNote] = useState(transaction?.note ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const nextType = transaction?.type ?? 'expense';
    setType(nextType);
    setAmount(transaction ? String(transaction.amount) : '');
    setDate(transaction?.date ?? defaultDate);
    setCategory(transaction?.category ?? getCategoriesForType(nextType)[0]);
    setMerchant(transaction?.merchant ?? '');
    setNote(transaction?.note ?? '');
    setAccountId(transaction?.accountId ?? accounts[0]?.id ?? '');
    setError('');
  }, [transaction, accounts]);

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    if (!getCategoriesForType(nextType).includes(category)) {
      setCategory(getCategoriesForType(nextType)[0]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      setError('Masukkan jumlah rupiah lebih dari nol.');
      return;
    }
    if (!isValidDate(date)) {
      setError('Pilih tanggal yang valid.');
      return;
    }
    if (!category.trim()) {
      setError('Pilih kategori transaksi.');
      return;
    }
    if (!accountId) {
      setError('Pilih akun asal uang.');
      return;
    }

    const savedTransaction: Transaction = {
      id: transaction?.id ?? crypto.randomUUID(),
      type,
      amount: parsedAmount,
      date,
      category,
      accountId,
      merchant: merchant.trim() || undefined,
      note: note.trim() || undefined,
      receiptImage: transaction?.receiptImage,
    };

    setIsSaving(true);
    try {
      await onSave(savedTransaction);
    } catch {
      setError('Transaksi belum tersimpan. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="transaction-form-card" aria-labelledby="transaction-form-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">CATAT TRANSAKSI</p>
          <h2 id="transaction-form-title">
            {transaction ? 'Ubah transaksi' : 'Transaksi baru'}
          </h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>
          Batal
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="type-toggle">
          <legend>Jenis transaksi</legend>
          <button
            className={type === 'expense' ? 'type-option selected' : 'type-option'}
            type="button"
            aria-pressed={type === 'expense'}
            onClick={() => handleTypeChange('expense')}
          >
            Pengeluaran
          </button>
          <button
            className={type === 'income' ? 'type-option selected' : 'type-option'}
            type="button"
            aria-pressed={type === 'income'}
            onClick={() => handleTypeChange('income')}
          >
            Pemasukan
          </button>
        </fieldset>

        <label className="form-field">
          <span>Jumlah (rupiah)</span>
          <input
            autoFocus
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            placeholder="Contoh: 50000"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </label>

        <div className="form-row">
          <label className="form-field">
            <span>Asal uang</span>
            <select value={accountId} onChange={(event) => setAccountId(event.target.value)} required>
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
          <select value={category} onChange={(event) => setCategory(event.target.value)} required>
            {getCategoriesForType(type).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="form-field">
          <span>Toko atau sumber <em>Opsional</em></span>
          <input
            type="text"
            placeholder="Contoh: Warung dekat rumah"
            value={merchant}
            onChange={(event) => setMerchant(event.target.value)}
            maxLength={120}
          />
        </label>

        <label className="form-field">
          <span>Catatan <em>Opsional</em></span>
          <textarea
            placeholder="Tambahkan detail kalau perlu"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={500}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Menyimpan…' : transaction ? 'Simpan perubahan' : 'Simpan transaksi'}
          </button>
          <button className="secondary-button" type="button" onClick={onCancel} disabled={isSaving}>
            Tutup
          </button>
        </div>
      </form>
    </section>
  );
}
