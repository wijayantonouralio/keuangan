import { useEffect, useState } from 'react';
import {
  nextRecurringOccurrence,
  type RecurringRule,
} from '../../domain/recurring';
import { getLocalDateString } from '../../domain/month';
import { formatRupiah } from '../../domain/money';
import type { Account } from '../../domain/account';
import type { ExpenseCategory } from '../../domain/expenseCategory';
import { listRecurringRules } from '../../storage/recurring';
import { RecurringRuleForm } from './RecurringRuleForm';

interface RecurringPageProps {
  accounts: Account[];
  expenseCategories: readonly ExpenseCategory[];
  onSave: (rule: RecurringRule) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function RecurringPage({
  accounts,
  expenseCategories,
  onSave,
  onDelete,
}: RecurringPageProps) {
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringRule | undefined>();
  const today = getLocalDateString(new Date());

  async function refresh() {
    setRules(await listRecurringRules());
  }

  useEffect(() => {
    void refresh();
  }, []);

  function openNew() {
    setEditing(undefined);
    setFormOpen(true);
  }

  function openEdit(rule: RecurringRule) {
    setEditing(rule);
    setFormOpen(true);
  }

  async function handleSaved() {
    await refresh();
    setFormOpen(false);
    setEditing(undefined);
  }

  async function handleDelete(rule: RecurringRule) {
    const label = `${rule.category} ${formatRupiah(rule.amount)}`;
    if (!window.confirm(`Hapus rencana berulang “${label}”? Transaksi yang sudah tercatat tidak akan dihapus.`)) {
      return;
    }

    await onDelete(rule.id);
    await refresh();
  }

  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));

  return (
    <div className="recurring-layout">
      <section className="recurring-panel" aria-labelledby="recurring-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">TRANSAKSI BERULANG</p>
            <h2 id="recurring-title">Rencana bulanan</h2>
          </div>
          <button className="primary-button" type="button" onClick={openNew}>
            + Tambah berulang
          </button>
        </div>

        <p className="panel-hint">
          Rencana ini dibuat otomatis untuk masa lalu dan bulan ini saat aplikasi dibuka.
          Bulan depan dan seterusnya tampil sebagai proyeksi sampai transaksinya terjadi.
        </p>

        {rules.length === 0 ? (
          <div className="empty-transactions">
            <h3>Belum ada transaksi berulang</h3>
            <p>Tambahkan tagihan, gaji, atau pengeluaran tetap yang berulang setiap bulan.</p>
            <button className="primary-button" type="button" onClick={openNew}>
              Tambah transaksi berulang
            </button>
          </div>
        ) : (
          <ul className="recurring-list">
            {rules.map((rule) => {
              const nextDate = nextRecurringOccurrence(rule, today);
              return (
                <li className="recurring-item" key={rule.id}>
                  <div className="recurring-item-main">
                    <div className="recurring-item-title">
                      <strong>{rule.category}</strong>
                      <span className={`recurring-type ${rule.type}`}>
                        {rule.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </div>
                    <div className="recurring-item-amounts">
                      <strong>{formatRupiah(rule.amount)}</strong>
                      <span>per bulan</span>
                    </div>
                    <p>
                      Setiap tanggal {rule.dayOfMonth} · {accountNames.get(rule.accountId) ?? rule.accountId}
                    </p>
                    {rule.note && <p className="recurring-item-note">{rule.note}</p>}
                    <div className="recurring-item-meta">
                      Mulai {formatDate(rule.startDate)}
                      {rule.endDate ? ` · Selesai ${formatDate(rule.endDate)}` : ''}
                      {' · '}
                      {nextDate ? `Berikutnya ${formatDate(nextDate)}` : 'Selesai'}
                    </div>
                  </div>
                  <div className="recurring-item-actions">
                    <button type="button" onClick={() => openEdit(rule)}>
                      Ubah
                    </button>
                    <button type="button" onClick={() => void handleDelete(rule)}>
                      Hapus
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {formOpen && (
        <aside className="recurring-form entry-column">
          <RecurringRuleForm
            key={editing?.id ?? 'new-recurring-rule'}
            accounts={accounts}
            expenseCategories={expenseCategories}
            rule={editing}
            onSave={onSave}
            onSaved={handleSaved}
            onCancel={() => {
              setFormOpen(false);
              setEditing(undefined);
            }}
          />
        </aside>
      )}
    </div>
  );
}