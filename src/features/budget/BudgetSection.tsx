import { useEffect, useMemo, useState } from 'react';
import { calculateBudgetSummary, type Budget } from '../../domain/budget';
import { formatRupiah } from '../../domain/money';
import type { Transaction } from '../../domain/transaction';
import { BudgetEditor } from './BudgetEditor';

interface BudgetSectionProps {
  monthKey: string;
  transactions: Transaction[];
  budgets: Budget[];
  onSaveBudgets: (budgets: Budget[]) => Promise<void>;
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
  onSaveBudgets,
}: BudgetSectionProps) {
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    setEditorOpen(false);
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
          onSave={onSaveBudgets}
          onSaved={() => setEditorOpen(false)}
          onCancel={() => setEditorOpen(false)}
        />
      </section>
    );
  }

  return (
    <section className="budget-panel" aria-labelledby="budget-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">ANGGARAN</p>
          <h2 id="budget-title">Anggaran {formatMonth(monthKey)}</h2>
        </div>
        <button className="secondary-button" type="button" onClick={() => setEditorOpen(true)}>
          {budgets.length === 0 ? 'Atur anggaran' : 'Ubah anggaran'}
        </button>
      </div>

      {summary.rows.length === 0 ? (
        <div className="empty-transactions">
          <h3>Belum ada anggaran atau pengeluaran</h3>
          <p>Atur anggaran per kategori untuk melihat apakah pengeluaranmu masih dalam batas.</p>
          <button className="primary-button" type="button" onClick={() => setEditorOpen(true)}>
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