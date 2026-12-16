import { useEffect, useMemo, useState } from 'react';
import { calculateMonthlySummary } from './domain/summary';
import { getLocalDateString, getLocalMonthKey, shiftMonth } from './domain/month';
import type { Transaction } from './domain/transaction';
import { deleteTransaction, listTransactionsForMonth, saveTransaction } from './storage/transactions';
import { MonthDashboard } from './features/month/MonthDashboard';
import { TransactionForm } from './features/transactions/TransactionForm';
import { TransactionList } from './features/transactions/TransactionList';

export default function App() {
  const [monthKey, setMonthKey] = useState(() => getLocalMonthKey(new Date()));
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const [error, setError] = useState('');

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

  const summary = useMemo(() => calculateMonthlySummary(transactions), [transactions]);
  const today = new Date();
  const defaultDate =
    monthKey === getLocalMonthKey(today) ? getLocalDateString(today) : `${monthKey}-01`;

  function openNewTransaction() {
    setEditingTransaction(undefined);
    setFormOpen(true);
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

      <MonthDashboard
        monthKey={monthKey}
        summary={summary}
        onShiftMonth={(offset) => setMonthKey((current) => shiftMonth(current, offset))}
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
                setFormOpen(true);
              }}
              onDelete={handleDelete}
            />
          )}
        </section>

        <aside className="entry-column">
          {formOpen ? (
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
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
