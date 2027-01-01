import { useMemo, useRef, useState, type FormEvent } from 'react';
import { getCategoriesForType } from '../../domain/categories';
import {
  isValidCalendarDate,
  validateRecurringRule,
  type RecurringRule,
} from '../../domain/recurring';
import { getLocalDateString } from '../../domain/month';
import type { Account } from '../../domain/account';
import type { ExpenseCategory } from '../../domain/expenseCategory';

interface RecurringRuleFormProps {
  accounts: Account[];
  expenseCategories: readonly ExpenseCategory[];
  rule?: RecurringRule;
  onSave: (rule: RecurringRule) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
}

export function RecurringRuleForm({
  accounts,
  expenseCategories,
  rule,
  onSave,
  onSaved,
  onCancel,
}: RecurringRuleFormProps) {
  const expenseNames = useMemo(
    () => expenseCategories.map((category) => category.name),
    [expenseCategories],
  );
  const today = getLocalDateString(new Date());
  const [type, setType] = useState<'income' | 'expense'>(rule?.type ?? 'expense');
  const [amount, setAmount] = useState(rule ? String(rule.amount) : '');
  const [category, setCategory] = useState(
    rule?.category ??
      (rule?.type === 'income'
        ? getCategoriesForType('income')[0]
        : getCategoriesForType('expense', expenseNames)[0]),
  );
  const lastCategoryByType = useRef<Record<'income' | 'expense', string>>({
    income:
      rule?.type === 'income' && rule.category
        ? rule.category
        : getCategoriesForType('income')[0],
    expense:
      rule?.type === 'expense' && rule.category
        ? rule.category
        : getCategoriesForType('expense', expenseNames)[0],
  });
  const [accountId, setAccountId] = useState(rule?.accountId ?? accounts[0]?.id ?? '');
  const [dayOfMonth, setDayOfMonth] = useState(
    rule ? String(rule.dayOfMonth) : String(new Date().getDate()),
  );
  const [startDate, setStartDate] = useState(rule?.startDate ?? today);
  const [endDate, setEndDate] = useState(rule?.endDate ?? '');
  const [note, setNote] = useState(rule?.note ?? '');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  if (accounts.length === 0) {
    return (
      <section className="transaction-form-card" aria-labelledby="recurring-form-title">
        <div className="form-heading">
          <div>
            <p className="eyebrow">TRANSAKSI BERULANG</p>
            <h2 id="recurring-form-title">Buat akun dulu</h2>
          </div>
          <button className="text-button" type="button" onClick={onCancel}>
            Tutup
          </button>
        </div>
        <p className="form-hint">
          Transaksi berulang perlu akun tempat uang masuk atau keluar.
        </p>
      </section>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const parsedAmount = Number(amount);
    const parsedDay = Number(dayOfMonth);

    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) {
      setError('Masukkan jumlah rencana yang lebih dari nol.');
      return;
    }
    if (!category.trim()) {
      setError('Pilih kategori.');
      return;
    }
    if (!accounts.some((account) => account.id === accountId)) {
      setError('Pilih akun yang valid.');
      return;
    }
    if (!Number.isInteger(parsedDay) || parsedDay < 1 || parsedDay > 31) {
      setError('Tanggal per bulan harus antara 1 dan 31.');
      return;
    }
    if (!isValidCalendarDate(startDate)) {
      setError('Tanggal mulai tidak valid.');
      return;
    }
    if (endDate && (!isValidCalendarDate(endDate) || endDate < startDate)) {
      setError('Tanggal selesai harus valid dan tidak sebelum tanggal mulai.');
      return;
    }

    const nextRule: RecurringRule = {
      id: rule?.id ?? crypto.randomUUID(),
      type,
      amount: parsedAmount,
      category: category.trim(),
      accountId,
      dayOfMonth: parsedDay,
      startDate,
      endDate: endDate || undefined,
      note: note.trim() || undefined,
    };

    setIsSaving(true);
    try {
      validateRecurringRule(nextRule);
      await onSave(nextRule);
      onSaved();
    } catch {
      setError('Rencana berulang belum tersimpan. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCategoryChange(value: string) {
    setCategory(value);
    lastCategoryByType.current[type] = value;
  }

  function handleTypeChange(nextType: 'income' | 'expense') {
    setType(nextType);
    const options = getCategoriesForType(nextType, expenseNames);
    const nextCategory = lastCategoryByType.current[nextType];
    const resolved = options.includes(nextCategory) ? nextCategory : options[0];
    setCategory(resolved);
    lastCategoryByType.current[nextType] = resolved;
  }

  return (
    <section className="transaction-form-card" aria-labelledby="recurring-form-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">TRANSAKSI BERULANG</p>
          <h2 id="recurring-form-title">{rule ? 'Ubah rencana berulang' : 'Tambah transaksi berulang'}</h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>
          Batal
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <label className="form-field">
            <span>Jenis</span>
            <select
              value={type}
              onChange={(event) => handleTypeChange(event.target.value as 'income' | 'expense')}
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
          </label>
          <label className="form-field">
            <span>Jumlah (rupiah)</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span>Kategori</span>
            <select value={category} onChange={(event) => handleCategoryChange(event.target.value)}>
              {getCategoriesForType(type, expenseNames).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Akun</span>
            <select value={accountId} onChange={(event) => setAccountId(event.target.value)}>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="form-field">
            <span>Tanggal per bulan</span>
            <input
              type="number"
              min="1"
              max="31"
              step="1"
              inputMode="numeric"
              value={dayOfMonth}
              onChange={(event) => setDayOfMonth(event.target.value)}
              required
            />
          </label>
          <label className="form-field">
            <span>Mulai</span>
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
          </label>
        </div>

        <label className="form-field">
          <span>Selesai <em>Opsional</em></span>
          <input
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </label>

        <label className="form-field">
          <span>Catatan <em>Opsional</em></span>
          <input
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={120}
          />
        </label>

        <p className="form-hint">
          Tanggal yang tidak ada di bulan akan memakai tanggal terakhir bulan, misalnya 31
          Februari jadi 28 atau 29. Transaksi untuk masa lalu dan bulan ini dibuat saat aplikasi
          dibuka; bulan depan tampil sebagai proyeksi.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Menyimpan…' : 'Simpan rencana'}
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