import { useState, type FormEvent } from 'react';
import type { AccountBalance } from '../../domain/balances';
import { formatRupiah } from '../../domain/money';
import type { Account } from '../../domain/account';
import type { Transfer } from '../../domain/transfer';

interface TransferFormProps {
  accounts: Account[];
  balances: AccountBalance[];
  defaultDate: string;
  onSave: (transfer: Transfer) => Promise<void>;
  onCancel: () => void;
}

function isValidCalendarDate(value: string): boolean {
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

export function TransferForm({
  accounts,
  balances,
  defaultDate,
  onSave,
  onCancel,
}: TransferFormProps) {
  const [fromAccountId, setFromAccountId] = useState(accounts[0]?.id ?? '');
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? accounts[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const balanceByAccount = new Map(balances.map((item) => [item.account.id, item.balance]));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      setError('Masukkan jumlah transfer lebih dari nol.');
      return;
    }
    if (!isValidCalendarDate(date)) {
      setError('Pilih tanggal yang valid.');
      return;
    }
    if (!fromAccountId || !toAccountId) {
      setError('Pilih akun asal dan tujuan.');
      return;
    }
    if (fromAccountId === toAccountId) {
      setError('Akun asal dan tujuan harus berbeda.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: crypto.randomUUID(),
        amount: parsedAmount,
        date,
        fromAccountId,
        toAccountId,
        note: note.trim() || undefined,
      });
    } catch {
      setError('Transfer belum tersimpan. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  }

  if (accounts.length < 2) {
    return (
      <section className="transaction-form-card" aria-labelledby="transfer-form-title">
        <div className="form-heading">
          <div>
            <p className="eyebrow">PINDHEAN DANA</p>
            <h2 id="transfer-form-title">Transfer butuh dua akun</h2>
          </div>
          <button className="text-button" type="button" onClick={onCancel}>
            Tutup
          </button>
        </div>
        <p className="form-hint">
          Buat minimal satu akun kedua (misalnya bank atau e-wallet) sebelum melakukan transfer.
        </p>
      </section>
    );
  }

  return (
    <section className="transaction-form-card" aria-labelledby="transfer-form-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">PINDAHAN DANA</p>
          <h2 id="transfer-form-title">Transfer antar akun</h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>
          Batal
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <label className="form-field">
            <span>Dari</span>
            <select
              value={fromAccountId}
              onChange={(event) => setFromAccountId(event.target.value)}
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} · {formatRupiah(balanceByAccount.get(account.id) ?? 0)}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Ke</span>
            <select
              value={toAccountId}
              onChange={(event) => setToAccountId(event.target.value)}
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} · {formatRupiah(balanceByAccount.get(account.id) ?? 0)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span>Jumlah (rupiah)</span>
            <input
              autoFocus
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              placeholder="Contoh: 500000"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </label>
          <label className="form-field">
            <span>Tanggal</span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>
        </div>

        <label className="form-field">
          <span>Catatan <em>Opsional</em></span>
          <input
            type="text"
            placeholder="Contoh: Isi kas untuk belanja"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={120}
          />
        </label>

        <p className="form-hint">
          Transfer tidak menghitung sebagai pemasukan atau pengeluaran; saldo kedua akun berubah.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Menyimpan…' : 'Simpan transfer'}
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={onCancel}
            disabled={isSaving}
          >
            Tutup
          </button>
        </div>
      </form>
    </section>
  );
}