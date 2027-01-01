import { useMemo, useState, type FormEvent } from 'react';
import { getExpenseCategoryOptions } from '../../domain/categories';
import { buildBudgets, type Budget } from '../../domain/budget';
import { formatRupiah } from '../../domain/money';

interface BudgetEditorProps {
  monthKey: string;
  budgets: Budget[];
  expenseCategories: readonly string[];
  onSave: (budgets: Budget[]) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
}

interface BudgetDraftRow {
  key: string;
  category: string;
  amount: string;
}

function isValidMonth(monthKey: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey);
}

function createRows(budgets: Budget[]): BudgetDraftRow[] {
  return budgets.map((budget) => ({
    key: budget.id,
    category: budget.category,
    amount: String(budget.amount),
  }));
}

function categoryOptions(current: string, options: readonly string[]): string[] {
  return options.includes(current) ? [...options] : [current, ...options];
}

export function BudgetEditor({
  monthKey,
  budgets,
  expenseCategories,
  onSave,
  onSaved,
  onCancel,
}: BudgetEditorProps) {
  const [rows, setRows] = useState<BudgetDraftRow[]>(() => createRows(budgets));
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const options = useMemo(
    () => getExpenseCategoryOptions(expenseCategories),
    [expenseCategories],
  );
  const usedCategories = new Set(rows.map((row) => row.category));
  const hasFreeCategory = options.some((category) => !usedCategories.has(category));

  const previewTotal = useMemo(() => {
    return rows.reduce((total, row) => {
      const amount = Number(row.amount);
      const isValid =
        row.amount.trim() !== '' && Number.isSafeInteger(amount) && amount > 0;
      return total + (isValid ? amount : 0);
    }, 0);
  }, [rows]);

  function updateRow(key: string, patch: Partial<BudgetDraftRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function removeRow(key: string) {
    setRows((current) => current.filter((row) => row.key !== key));
  }

  function addRow() {
    const used = new Set(rows.map((row) => row.category));
    const next = options.find((category) => !used.has(category));
    if (!next) return;

    setRows((current) => [
      ...current,
      { key: `new-${crypto.randomUUID()}`, category: next, amount: '' },
    ]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!isValidMonth(monthKey)) {
      setError('Bulan anggaran tidak valid.');
      return;
    }

    let nextBudgets: Budget[];
    try {
      nextBudgets = buildBudgets(monthKey, rows);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Anggaran belum bisa disimpan.');
      return;
    }

    if (nextBudgets.length === 0) {
      if (budgets.length === 0) {
        setError('Isi minimal satu kategori dengan anggaran lebih dari nol.');
        return;
      }
      if (!window.confirm('Semua anggaran bulan ini akan dihapus. Lanjutkan?')) return;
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
          Ubah kategori atau jumlah pada baris yang ada. Kosongkan jumlah atau tekan
          Hapus untuk menghapus anggaran kategori tersebut. Untuk kategori baru, buka
          Kelola kategori.
        </p>

        <div className="budget-editor-list">
          {rows.map((row) => (
            <div className="budget-editor-row" key={row.key}>
              <label className="form-field budget-editor-field">
                <span>Kategori</span>
                <select
                  value={row.category}
                  onChange={(event) => updateRow(row.key, { category: event.target.value })}
                >
                  {categoryOptions(row.category, options).map((category) => (
                    <option value={category} key={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="form-field budget-editor-field">
                <span>Jumlah (rupiah)</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={row.amount}
                  onChange={(event) => updateRow(row.key, { amount: event.target.value })}
                  aria-label={`Jumlah anggaran ${row.category}`}
                />
              </label>

              <button
                className="secondary-button budget-editor-remove"
                type="button"
                onClick={() => removeRow(row.key)}
                aria-label={`Hapus anggaran ${row.category}`}
              >
                Hapus
              </button>
            </div>
          ))}
        </div>

        <div className="budget-editor-footer">
          <button
            className="secondary-button"
            type="button"
            onClick={addRow}
            disabled={!hasFreeCategory || isSaving}
          >
            + Tambah anggaran
          </button>
          {!hasFreeCategory && (
            <span className="form-hint">
              Semua kategori sudah punya anggaran. Tambah kategori lewat Kelola kategori.
            </span>
          )}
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