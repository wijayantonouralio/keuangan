import { useEffect, useMemo, useState } from 'react';
import { calculateBudgetSummary, type Budget } from '../../domain/budget';
import { formatRupiah } from '../../domain/money';
import type { ExpenseCategory } from '../../domain/expenseCategory';
import type { Transaction } from '../../domain/transaction';
import { BudgetEditor } from './BudgetEditor';
import { CategoryManager } from './CategoryManager';

interface BudgetSectionProps {
  monthKey: string;
  transactions: Transaction[];
  budgets: Budget[];
  categories: ExpenseCategory[];
  onSaveBudgets: (budgets: Budget[]) => Promise<void>;
  onAddCategory: (name: string) => Promise<void>;
  onRenameCategory: (id: string, name: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

const stateLabels: Record<string, string> = {
  'on-track': 'Aman',
  warning: 'Perhatian',
  over: 'Melebihi',
  unbudgeted: 'Belum dianggarkan',
};

function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

export function BudgetSection({
  monthKey,
  transactions,
  budgets,
  categories,
  onSaveBudgets,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}: BudgetSectionProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);

  useEffect(() => {
    setEditorOpen(false);
    setManagerOpen(false);
  }, [monthKey]);

  const summary = useMemo(
    () => calculateBudgetSummary(monthKey, transactions, budgets),
    [monthKey, transactions, budgets],
  );

  if (editorOpen) {
    return (
      <section className="budget-panel" aria-labelledby="budget-editor-title">
        <BudgetEditor
          monthKey={monthKey}
          budgets={budgets}
          expenseCategories={categories.map((category) => category.name)}
          onSave={onSaveBudgets}
          onSaved={() => setEditorOpen(false)}
          onCancel={() => setEditorOpen(false)}
        />
      </section>
    );
  }

  return (
    <section className="budget-panel" aria-labelledby="budget-title">
      {managerOpen && (
        <CategoryManager
          categories={categories}
          onAdd={onAddCategory}
          onRename={onRenameCategory}
          onDelete={onDeleteCategory}
          onClose={() => setManagerOpen(false)}
        />
      )}

      <div className="section-heading">
        <div>
          <p className="eyebrow">ANGGARAN</p>
          <h2 id="budget-title">Anggaran {formatMonth(monthKey)}</h2>
        </div>
        <div className="budget-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => setManagerOpen((current) => !current)}
          >
            {managerOpen ? 'Tutup kategori' : 'Kelola kategori'}
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => {
              setManagerOpen(false);
              setEditorOpen(true);
            }}
          >
            {budgets.length === 0 ? 'Atur anggaran' : 'Ubah anggaran'}
          </button>
        </div>
      </div>

      {summary.rows.length === 0 ? (
        <div className="empty-transactions">
          <h3>Belum ada anggaran atau pengeluaran</h3>
          <p>Atur anggaran per kategori untuk melihat apakah pengeluaranmu masih dalam batas.</p>
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setManagerOpen(false);
              setEditorOpen(true);
            }}
          >
            Atur anggaran
          </button>
        </div>
      ) : (
        <>
          <div className="budget-summary-grid">
            <div>
              <span>Total anggaran</span>
              <strong>{formatRupiah(summary.totalBudgeted)}</strong>
            </div>
            <div>
              <span>Realisasi</span>
              <strong>{formatRupiah(summary.totalActual)}</strong>
            </div>
            <div>
              <span>Sisa</span>
              <strong className={summary.totalRemaining < 0 ? 'amount-negative' : ''}>
                {formatRupiah(summary.totalRemaining)}
              </strong>
            </div>
            <div>
              <span>Kategori melewati</span>
              <strong>{summary.overCount}</strong>
            </div>
          </div>

          <ul className="budget-list">
            {summary.rows.map((row) => (
              <li className={`budget-item ${row.state}`} key={row.category}>
                <div className="budget-row-top">
                  <div className="budget-row-title">
                    <strong>{row.category}</strong>
                    <span>{stateLabels[row.state]}</span>
                  </div>
                  <div className="budget-row-amounts">
                    <strong>{formatRupiah(row.actual)}</strong>
                    <span>
                      {row.budgeted > 0
                        ? `dari ${formatRupiah(row.budgeted)}`
                        : 'belum dianggarkan'}
                    </span>
                  </div>
                </div>
                <div className="budget-track">
                  <span
                    className={`budget-fill ${row.state}`}
                    style={{ width: `${Math.min(100, row.percent)}%` }}
                  />
                </div>
                <div className="budget-row-meta">
                  <span>Sisa {formatRupiah(row.remaining)}</span>
                  <span>{Math.round(row.percent)}%</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}