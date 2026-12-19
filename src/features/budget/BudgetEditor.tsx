import { useMemo, useState, type FormEvent } from 'react';
import { EXPENSE_CATEGORIES } from '../../domain/categories';
import { createBudgetId } from '../../domain/budget';
import type { Budget } from '../../domain/budget';
import { formatRupiah } from '../../domain/money';

interface BudgetEditorProps {
  monthKey: string;
  budgets: Budget[];
  onSave: (budgets: Budget[]) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
}

function isValidMonth(monthKey: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey);
}

export function BudgetEditor({
  monthKey,
  budgets,
  onSave,
  onSaved,
  onCancel,
}: BudgetEditorProps) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const budget of budgets) initial[budget.category] = String(budget.amount);
    return initial;
  });
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const previewTotal = useMemo(() => {
    return EXPENSE_CATEGORIES.reduce((total, category) => {
      const amount = Number(values[category] ?? 0);
      return total + (Number.isSafeInteger(amount) && amount > 0 ? amount : 0);
    }, 0);
  }, [values]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!isValidMonth(monthKey)) {
      setError('Bulan anggaran tidak valid.');
      return;
    }

    const nextBudgets: Budget[] = [];
    for (const category of EXPENSE_CATEGORIES) {
      const raw = values[category] ?? '';
      if (raw.trim() === '') continue;

      const amount = Number(raw);
      if (!Number.isSafeInteger(amount) || amount < 0) {
        setError(`Nilai anggaran "${category}" harus angka bulat nol atau lebih.`);
        return;
      }
      if (amount === 0) continue;

      nextBudgets.push({
        id: createBudgetId(monthKey, category),
        monthKey,
        category,
        amount,
      });
    }

    if (nextBudgets.length === 0) {
      setError('Isi minimal satu kategori dengan anggaran lebih dari nol.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(nextBudgets);
      onSaved();
    } catch {
      setError('Anggaran belum tersimpan. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="transaction-form-card" aria-labelledby="budget-editor-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">ANGGARAN BULANAN</p>
          <h2 id="budget-editor-title">Atur anggaran</h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>
          Batal
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <p className="form-hint">
          Isi anggaran per kategori pengeluaran. Kosongkan atau isi nol untuk menghapus anggaran
          kategori tersebut.
        </p>

        <div className="budget-editor-list">
          {EXPENSE_CATEGORIES.map((category) => (
            <label className="form-field budget-editor-row" key={category}>
              <span>{category}</span>
              <input
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={values[category] ?? ''}
                onChange={(event) =>
                  setValues((current) => ({ ...current, [category]: event.target.value }))
                }
              />
            </label>
          ))}
        </div>

        <div className="budget-preview-total">
          <span>Total anggaran</span>
          <strong>{formatRupiah(previewTotal)}</strong>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Menyimpan…' : 'Simpan anggaran'}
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