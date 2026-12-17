import { useEffect, useMemo, useState } from 'react';
import { calculateMonthlySummary } from './domain/summary';
import { getLocalDateString, getLocalMonthKey, shiftMonth } from './domain/month';
import type { Transaction } from './domain/transaction';
import { deleteTransaction, listTransactionsForMonth, saveTransaction } from './storage/transactions';
import { MonthDashboard } from './features/month/MonthDashboard';
import { TransactionForm } from './features/transactions/TransactionForm';
import { TransactionList } from './features/transactions/TransactionList';
import { ReceiptEntry } from './features/receipt/ReceiptEntry';
import { stopReceiptOcr } from './features/receipt/ocr';
import { PlanningPage } from './features/planning/PlanningPage';
import type { PlanningType } from './domain/planning';

export default function App() {
  const [monthKey, setMonthKey] = useState(() => getLocalMonthKey(new Date()));
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const [error, setError] = useState('');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [activeView, setActiveView] = useState<'transactions' | PlanningType>('transactions');

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError('');

    listTransactionsForMonth(monthKey)
      .then((records) => {
        if (isCurrent) setTransactions(records);
      })
      .catch(() => {
        if (isCurrent) setError('Catatan belum bisa dibuka di browser ini. Muat ulang halaman untuk mencoba lagi.');
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [monthKey]);

  useEffect(() => () => {
    void stopReceiptOcr();
  }, []);

  const summary = useMemo(() => calculateMonthlySummary(transactions), [transactions]);
  const today = new Date();
  const defaultDate =
    monthKey === getLocalMonthKey(today) ? getLocalDateString(today) : `${monthKey}-01`;

  function openNewTransaction() {
    setEditingTransaction(undefined);
    setReceiptOpen(false);
    setFormOpen(true);
  }

  function openReceiptEntry() {
    setEditingTransaction(undefined);
    setFormOpen(false);
    setReceiptOpen(true);
  }

  async function refreshMonth() {
    const records = await listTransactionsForMonth(monthKey);
    setTransactions(records);
  }

  async function handleSave(transaction: Transaction) {
    await saveTransaction(transaction);
    const targetMonth = transaction.date.slice(0, 7);
    if (targetMonth === monthKey) {
      await refreshMonth();
    } else {
      setMonthKey(targetMonth);
    }
    setEditingTransaction(undefined);
    setFormOpen(false);
    setReceiptOpen(false);
  }

  async function handleDelete(transaction: Transaction) {
    const name = transaction.merchant || transaction.category;
    if (!window.confirm(`Hapus transaksi “${name}” sebesar ${transaction.amount.toLocaleString('id-ID')}?`)) {
      return;
    }

    try {
      await deleteTransaction(transaction.id);
      await refreshMonth();
      setError('');
    } catch {
      setError('Transaksi belum bisa dihapus. Coba lagi.');
    }
  }

  async function handleDownloadPdf() {
    setIsDownloadingPdf(true);
    setError('');
    try {
      const { downloadMonthlyPdf } = await import('./features/reports/download-monthly-pdf');
      await downloadMonthlyPdf(monthKey, summary, transactions);
    } catch {
      setError('PDF belum bisa dibuat. Coba lagi.');
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="page-heading">
        <div>
          <p className="eyebrow">KEUANGAN PRIBADI</p>
          <h1>Catatan Keuangan</h1>
          <p className="page-intro">
            Satu tempat sederhana untuk melihat ke mana uangmu pergi.
          </p>
        </div>
        <button className="primary-button add-transaction-button" type="button" onClick={openNewTransaction}>
          <span aria-hidden="true">+</span> Tambah transaksi
        </button>
      </header>

      <nav className="app-navigation" aria-label="Navigasi utama">
        <button
          type="button"
          className={activeView === 'transactions' ? 'active' : ''}
          onClick={() => setActiveView('transactions')}
        >
          <span aria-hidden="true">◷</span> Bulanan
        </button>
        <button
          type="button"
          className={activeView === 'saving' ? 'active' : ''}
          onClick={() => setActiveView('saving')}
        >
          <span aria-hidden="true">◒</span> Tabungan
        </button>
        <button
          type="button"
          className={activeView === 'dream' ? 'active' : ''}
          onClick={() => setActiveView('dream')}
        >
          <span aria-hidden="true">☆</span> Impian
        </button>
        <button
          type="button"
          className={activeView === 'plan' ? 'active' : ''}
          onClick={() => setActiveView('plan')}
        >
          <span aria-hidden="true">✓</span> Rencana
        </button>
      </nav>

      {activeView !== 'transactions' ? (
        <PlanningPage type={activeView} />
      ) : (
        <>

      <MonthDashboard
        monthKey={monthKey}
        summary={summary}
        onShiftMonth={(offset) => setMonthKey((current) => shiftMonth(current, offset))}
        onDownloadPdf={handleDownloadPdf}
        isDownloadingPdf={isDownloadingPdf}
      />

      {error && (
        <p className="page-error" role="alert">
          {error}
        </p>
      )}

      <div className="workspace-grid">
        <section className="transactions-panel" aria-labelledby="transactions-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">RIWAYAT</p>
              <h2 id="transactions-title">Transaksi</h2>
            </div>
            <span className="transaction-count">{transactions.length} catatan</span>
          </div>
          {isLoading ? (
            <p className="loading-state" role="status">Memuat catatan…</p>
          ) : (
            <TransactionList
              transactions={transactions}
              onEdit={(transaction) => {
                setEditingTransaction(transaction);
                setReceiptOpen(false);
                setFormOpen(true);
              }}
              onDelete={handleDelete}
            />
          )}
        </section>

        <aside className="entry-column">
          {receiptOpen ? (
            <ReceiptEntry
              defaultDate={defaultDate}
              onSave={handleSave}
              onCancel={() => setReceiptOpen(false)}
            />
          ) : formOpen ? (
            <TransactionForm
              key={editingTransaction?.id ?? 'new-transaction'}
              transaction={editingTransaction}
              defaultDate={defaultDate}
              onSave={handleSave}
              onCancel={() => {
                setFormOpen(false);
                setEditingTransaction(undefined);
              }}
            />
          ) : (
            <div className="entry-prompt">
              <div className="prompt-icon" aria-hidden="true">＋</div>
              <h2>Catat dengan cepat</h2>
              <p>Tambah pemasukan atau pengeluaran. Catatanmu tersimpan di browser ini.</p>
              <button className="secondary-button" type="button" onClick={openNewTransaction}>
                Mulai mencatat
              </button>
              <button className="secondary-button receipt-button" type="button" onClick={openReceiptEntry}>
                Tambah dari foto struk
              </button>
            </div>
          )}
        </aside>
      </div>
        </>
      )}
    </main>
  );
}
