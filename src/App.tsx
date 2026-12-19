import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateMonthlySummary } from './domain/summary';
import { getLocalDateString, getLocalMonthKey, shiftMonth } from './domain/month';
import type { Account } from './domain/account';
import type { AccountBalance } from './domain/balances';
import { calculateBalances } from './domain/balances';
import type { Budget } from './domain/budget';
import {
  emptyTransactionFilters,
  filterTransactions,
  type TransactionFilters as TransactionFilterState,
} from './domain/filters';
import type { RecurringRule } from './domain/recurring';
import type { Transaction } from './domain/transaction';
import type { Transfer } from './domain/transfer';
import type { PlanningType } from './domain/planning';
import { deleteAccount as deleteAccountRecord, listAccounts, saveAccount } from './storage/accounts';
import {
  deleteTransfer,
  listAllTransfers,
  listTransfersForMonth,
  saveTransfer,
} from './storage/transfers';
import { listBudgetsForMonth, replaceBudgetsForMonth } from './storage/budgets';
import {
  deleteRecurringRule,
  listRecurringRules,
  saveRecurringRule,
  syncRecurringTransactions,
} from './storage/recurring';
import {
  deleteTransaction,
  listAllTransactions,
  listTransactionsForMonth,
  saveTransaction,
} from './storage/transactions';
import { MonthDashboard } from './features/month/MonthDashboard';
import { TransactionForm } from './features/transactions/TransactionForm';
import { TransactionFilters } from './features/transactions/TransactionFilters';
import { TransactionList } from './features/transactions/TransactionList';
import { ReceiptEntry } from './features/receipt/ReceiptEntry';
import { stopReceiptOcr } from './features/receipt/ocr';
import { PlanningPage } from './features/planning/PlanningPage';
import { AccountsSection } from './features/accounts/AccountsSection';
import { AccountForm } from './features/accounts/AccountForm';
import { TransferForm } from './features/transfers/TransferForm';
import { InstallPwaButton } from './features/install/InstallPwaButton';
import { BudgetSection } from './features/budget/BudgetSection';
import { ReportsPage } from './features/reports/ReportsPage';
import { RecurringPage } from './features/recurring/RecurringPage';
import { ProjectionSection } from './features/recurring/ProjectionSection';
import { BackupSection } from './features/backup/BackupSection';

export default function App() {
  const [monthKey, setMonthKey] = useState(() => getLocalMonthKey(new Date()));
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [transactionFilters, setTransactionFilters] =
    useState<TransactionFilterState>(emptyTransactionFilters);
  const visibleTransactions = useMemo(
    () => filterTransactions(transactions, accounts, transactionFilters),
    [accounts, transactionFilters, transactions],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [accountFormOpen, setAccountFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>();
  const [editingAccount, setEditingAccount] = useState<Account | undefined>();
  const [error, setError] = useState('');
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [activeView, setActiveView] = useState<
    | 'transactions'
    | PlanningType
    | 'reports'
    | 'recurring'
  >('transactions');

  const loadAllData = useCallback(async (targetMonthKey: string) => {
    const rules = await listRecurringRules();
    await syncRecurringTransactions(rules, getLocalDateString(new Date()));

    const [
      accounts,
      allTransactions,
      allTransfers,
      monthTransactions,
      monthTransfers,
      monthBudgets,
    ] = await Promise.all([
      listAccounts(),
      listAllTransactions(),
      listAllTransfers(),
      listTransactionsForMonth(targetMonthKey),
      listTransfersForMonth(targetMonthKey),
      listBudgetsForMonth(targetMonthKey),
    ]);

    setAccounts(accounts);
    setAllTransactions(allTransactions);
    setBalances(calculateBalances(accounts, allTransactions, allTransfers));
    setTransactions(monthTransactions);
    setTransfers(monthTransfers);
    setBudgets(monthBudgets);
    setRules(rules);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError('');

    loadAllData(monthKey)
      .then(() => {
        if (isCurrent) setIsLoading(false);
      })
      .catch(() => {
        if (isCurrent) {
          setError('Catatan belum bisa dibuka di browser ini. Muat ulang halaman untuk mencoba lagi.');
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [loadAllData, monthKey]);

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
    setTransferOpen(false);
    setAccountFormOpen(false);
    setFormOpen(true);
  }

  function openReceiptEntry() {
    setEditingTransaction(undefined);
    setFormOpen(false);
    setTransferOpen(false);
    setAccountFormOpen(false);
    setReceiptOpen(true);
  }

  function openTransfer() {
    setFormOpen(false);
    setReceiptOpen(false);
    setAccountFormOpen(false);
    setTransferOpen(true);
  }

  function openNewAccount() {
    setEditingAccount(undefined);
    setFormOpen(false);
    setReceiptOpen(false);
    setTransferOpen(false);
    setAccountFormOpen(true);
  }

  function openEditAccount(account: Account) {
    setEditingAccount(account);
    setFormOpen(false);
    setReceiptOpen(false);
    setTransferOpen(false);
    setAccountFormOpen(true);
  }

  function navigate(view: 'transactions' | PlanningType | 'reports' | 'recurring') {
    setFormOpen(false);
    setReceiptOpen(false);
    setTransferOpen(false);
    setAccountFormOpen(false);
    setEditingTransaction(undefined);
    setEditingAccount(undefined);
    setActiveView(view);
  }

  async function refresh(targetMonthKey: string) {
    await loadAllData(targetMonthKey);
  }

  async function handleSave(transaction: Transaction) {
    await saveTransaction(transaction);
    const targetMonth = transaction.date.slice(0, 7);
    if (targetMonth !== monthKey) setMonthKey(targetMonth);
    await refresh(targetMonth);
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
      await refresh(monthKey);
      setError('');
    } catch {
      setError('Transaksi belum bisa dihapus. Coba lagi.');
    }
  }

  async function handleSaveAccount(account: Account) {
    await saveAccount(account);
    setAccountFormOpen(false);
    setEditingAccount(undefined);
    await refresh(monthKey);
  }

  async function handleSaveBudgets(budgets: Budget[]) {
    await replaceBudgetsForMonth(monthKey, budgets);
    await refresh(monthKey);
  }

  async function handleSaveRecurring(rule: RecurringRule) {
    await saveRecurringRule(rule);
    const rules = await listRecurringRules();
    await syncRecurringTransactions(rules, getLocalDateString(new Date()));
    await refresh(monthKey);
  }

  async function handleDeleteRecurring(id: string) {
    await deleteRecurringRule(id);
    const rules = await listRecurringRules();
    await syncRecurringTransactions(rules, getLocalDateString(new Date()));
    await refresh(monthKey);
  }

  async function deleteAccount(account: Account) {
    await deleteAccountRecord(account.id);
    if (editingAccount?.id === account.id) {
      setAccountFormOpen(false);
      setEditingAccount(undefined);
    }
    await refresh(monthKey);
  }

  async function handleDeleteAccount(account: Account) {
    await deleteAccount(account);
  }

  async function handleSaveTransfer(transfer: Transfer) {
    await saveTransfer(transfer);
    const targetMonth = transfer.date.slice(0, 7);
    if (targetMonth !== monthKey) setMonthKey(targetMonth);
    await refresh(targetMonth);
    setTransferOpen(false);
  }

  async function handleDeleteTransfer(transfer: Transfer) {
    await deleteTransfer(transfer.id);
    await refresh(monthKey);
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
        <div className="header-actions">
          <button className="secondary-button" type="button" onClick={openTransfer}>
            Transfer
          </button>
          <InstallPwaButton />
          <button className="primary-button add-transaction-button" type="button" onClick={openNewTransaction}>
            <span aria-hidden="true">+</span> Tambah transaksi
          </button>
        </div>
      </header>

      <nav className="app-navigation" aria-label="Navigasi utama">
        <button
          type="button"
          className={activeView === 'transactions' ? 'active' : ''}
          onClick={() => navigate('transactions')}
        >
          <span aria-hidden="true">◷</span> Bulanan
        </button>
        <button
          type="button"
          className={activeView === 'saving' ? 'active' : ''}
          onClick={() => navigate('saving')}
        >
          <span aria-hidden="true">◒</span> Tabungan
        </button>
        <button
          type="button"
          className={activeView === 'dream' ? 'active' : ''}
          onClick={() => navigate('dream')}
        >
          <span aria-hidden="true">☆</span> Impian
        </button>
        <button
          type="button"
          className={activeView === 'plan' ? 'active' : ''}
          onClick={() => navigate('plan')}
        >
          <span aria-hidden="true">✓</span> Rencana
        </button>
        <button
          type="button"
          className={activeView === 'recurring' ? 'active' : ''}
          onClick={() => navigate('recurring')}
        >
          <span aria-hidden="true">⟳</span> Berulang
        </button>
        <button
          type="button"
          className={activeView === 'reports' ? 'active' : ''}
          onClick={() => navigate('reports')}
        >
          <span aria-hidden="true">▤</span> Laporan
        </button>
      </nav>

      {activeView === 'reports' ? (
        <ReportsPage
          monthKey={monthKey}
          transactions={allTransactions}
          rules={rules}
          onShiftMonth={(offset) => setMonthKey((current) => shiftMonth(current, offset))}
        />
      ) : activeView === 'recurring' ? (
        <RecurringPage
          accounts={accounts}
          onSave={handleSaveRecurring}
          onDelete={handleDeleteRecurring}
        />
      ) : activeView === 'transactions' ? (
        <>
          {isLoading ? (
            <p className="loading-state" role="status">
              Memuat catatan…
            </p>
          ) : (
            <>
              <MonthDashboard
                monthKey={monthKey}
                summary={summary}
                onShiftMonth={(offset) => setMonthKey((current) => shiftMonth(current, offset))}
                onDownloadPdf={handleDownloadPdf}
                isDownloadingPdf={isDownloadingPdf}
              />

              <AccountsSection
                accounts={accounts}
                balances={balances}
                transfers={transfers}
                onAddAccount={openNewAccount}
                onEditAccount={openEditAccount}
                onDeleteAccount={handleDeleteAccount}
                onDeleteTransfer={handleDeleteTransfer}
                onTransfer={openTransfer}
              />

              <BudgetSection
                monthKey={monthKey}
                transactions={transactions}
                budgets={budgets}
                onSaveBudgets={handleSaveBudgets}
              />

              <ProjectionSection
                monthKey={monthKey}
                rules={rules}
                transactions={allTransactions}
                accounts={accounts}
                onManage={() => navigate('recurring')}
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
                    <span className="transaction-count">
                      {visibleTransactions.length} catatan
                      {visibleTransactions.length !== transactions.length
                        ? ` dari ${transactions.length}`
                        : ''}
                    </span>
                  </div>
                  {transactions.length > 0 && (
                    <TransactionFilters
                      filters={transactionFilters}
                      accounts={accounts}
                      onChange={setTransactionFilters}
                    />
                  )}
                  {visibleTransactions.length === 0 ? (
                    <div className="empty-transactions">
                      <span className="empty-icon" aria-hidden="true">
                        ◌
                      </span>
                      <h3>
                        {transactions.length === 0
                          ? 'Belum ada transaksi bulan ini'
                          : 'Tidak ada transaksi yang cocok'}
                      </h3>
                      <p>
                        {transactions.length === 0
                          ? 'Catat transaksi pertamamu untuk mulai melihat ringkasan.'
                          : 'Coba ubah kata kunci, jenis, atau akun, lalu reset filter.'}
                      </p>
                      {transactions.length > 0 && (
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => setTransactionFilters(emptyTransactionFilters)}
                        >
                          Reset filter
                        </button>
                      )}
                    </div>
                  ) : (
                    <TransactionList
                      transactions={visibleTransactions}
                      accounts={accounts}
                      onEdit={(transaction) => {
                        setEditingTransaction(transaction);
                        setReceiptOpen(false);
                        setTransferOpen(false);
                        setAccountFormOpen(false);
                        setFormOpen(true);
                      }}
                      onDelete={handleDelete}
                    />
                  )}
                </section>

                <aside className="entry-column">
                  {accountFormOpen ? (
                    <AccountForm
                      account={editingAccount}
                      canDelete={accounts.length > 1}
                      onSave={handleSaveAccount}
                      onDelete={() =>
                        editingAccount ? deleteAccount(editingAccount) : Promise.reject(new Error('Akun tidak ditemukan.'))
                      }
                      onCancel={() => {
                        setAccountFormOpen(false);
                        setEditingAccount(undefined);
                      }}
                    />
                  ) : transferOpen ? (
                    <TransferForm
                      accounts={accounts}
                      balances={balances}
                      defaultDate={defaultDate}
                      onSave={handleSaveTransfer}
                      onCancel={() => setTransferOpen(false)}
                    />
                  ) : receiptOpen ? (
                    <ReceiptEntry
                      accounts={accounts}
                      defaultDate={defaultDate}
                      onSave={handleSave}
                      onCancel={() => setReceiptOpen(false)}
                    />
                  ) : formOpen ? (
                    <TransactionForm
                      key={editingTransaction?.id ?? 'new-transaction'}
                      transaction={editingTransaction}
                      accounts={accounts}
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
                      <button className="text-button" type="button" onClick={openNewAccount}>
                        Kelola akun
                      </button>
                    </div>
                  )}
                </aside>
              </div>

              <BackupSection
                onImported={async () => {
                  await refresh(monthKey);
                }}
              />
            </>
          )}
        </>
      ) : (
        <PlanningPage type={activeView} />
      )}
    </main>
  );
}