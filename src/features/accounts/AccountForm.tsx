import { useState, type FormEvent } from 'react';
import {
  ACCOUNT_TYPE_LABELS,
  ACCOUNT_TYPE_OPTIONS,
  type Account,
  type AccountType,
} from '../../domain/account';

interface AccountFormProps {
  account?: Account;
  canDelete?: boolean;
  onSave: (account: Account) => Promise<void>;
  onDelete?: () => Promise<void>;
  onCancel: () => void;
}

export function AccountForm({
  account,
  canDelete,
  onSave,
  onDelete,
  onCancel,
}: AccountFormProps) {
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType>(account?.type ?? 'cash');
  const [openingBalance, setOpeningBalance] = useState(
    account ? String(account.openingBalance) : '0',
  );
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Nama akun tidak boleh kosong.');
      return;
    }

    const parsedBalance = Number(openingBalance);
    if (!Number.isSafeInteger(parsedBalance)) {
      setError('Saldo awal harus berupa angka bulat.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: account?.id ?? crypto.randomUUID(),
        name: name.trim(),
        type,
        openingBalance: parsedBalance,
      });
    } catch {
      setError('Akun belum tersimpan. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!onDelete) return;
    if (!window.confirm(`Hapus akun “${account?.name}”? Ini tidak bisa dikembalikan.`)) return;

    try {
      await onDelete();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Akun belum bisa dihapus.');
    }
  }

  return (
    <section className="transaction-form-card" aria-labelledby="account-form-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">{account ? 'UBAH AKUN' : 'AKUN BARU'}</p>
          <h2 id="account-form-title">{account ? 'Ubah akun' : 'Tambah akun'}</h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>
          Batal
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label className="form-field">
          <span>Nama akun</span>
          <input
            autoFocus
            type="text"
            placeholder="Contoh: Bank BCA, e-wallet, kas kelontong"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
          />
        </label>

        <div className="form-row">
          <label className="form-field">
            <span>Jenis</span>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as AccountType)}
            >
              {ACCOUNT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Saldo awal (rupiah)</span>
            <input
              type="number"
              step="1"
              inputMode="numeric"
              value={openingBalance}
              onChange={(event) => setOpeningBalance(event.target.value)}
              required
            />
          </label>
        </div>

        <p className="form-hint">
          Saldo awal dipakai sebagai titik awal hitung semua saldo. {ACCOUNT_TYPE_LABELS[type]}.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Menyimpan…' : 'Simpan akun'}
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

        {account && canDelete && onDelete && (
          <button
            className="danger-button"
            type="button"
            onClick={handleDelete}
            disabled={isSaving}
          >
            Hapus akun
          </button>
        )}
      </form>
    </section>
  );
}