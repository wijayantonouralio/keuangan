import { useMemo } from 'react';
import { calculateRecurringProjection } from '../../domain/recurring';
import type { RecurringRule } from '../../domain/recurring';
import { getLocalMonthKey, shiftMonth } from '../../domain/month';
import type { Account } from '../../domain/account';
import { formatRupiah } from '../../domain/money';
import type { Transaction } from '../../domain/transaction';

interface ProjectionSectionProps {
  monthKey: string;
  rules: RecurringRule[];
  transactions: Transaction[];
  accounts: Account[];
  onManage: () => void;
}

function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

function ProjectionCard({
  title,
  projection,
  emptyLabel,
  accountNames,
}: {
  title: string;
  projection: ReturnType<typeof calculateRecurringProjection>;
  emptyLabel: string;
  accountNames: Map<string, string>;
}) {
  return (
    <div className="projection-card">
      <div className="projection-card-heading">
        <h3>{title}</h3>
        <span>Perkiraan</span>
      </div>

      <div className="projection-totals">
        <div>
          <span>Masuk</span>
          <strong>{formatRupiah(projection.income)}</strong>
        </div>
        <div>
          <span>Keluar</span>
          <strong>{formatRupiah(projection.expense)}</strong>
        </div>
        <div>
          <span>Bersih</span>
          <strong className={projection.net < 0 ? 'amount-negative' : ''}>
            {formatRupiah(projection.net)}
          </strong>
        </div>
      </div>

      {projection.items.length === 0 ? (
        <p className="projection-empty">{emptyLabel}</p>
      ) : (
        <ul className="projection-list">
          {projection.items.map((item) => (
            <li className="projection-item" key={`${item.ruleId}-${item.date}`}>
              <div className="projection-item-top">
                <span className={`projection-type ${item.type}`}>
                  {item.type === 'income' ? 'Masuk' : 'Keluar'}
                </span>
                <span>{item.category}</span>
                <strong>{formatRupiah(item.amount)}</strong>
              </div>
              <div className="projection-item-meta">
                {formatDate(item.date)} · {accountNames.get(item.accountId) ?? item.accountId}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProjectionSection({
  monthKey,
  rules,
  transactions,
  accounts,
  onManage,
}: ProjectionSectionProps) {
  const current = useMemo(
    () => calculateRecurringProjection(rules, monthKey, transactions),
    [rules, monthKey, transactions],
  );
  const nextMonth = shiftMonth(monthKey, 1);
  const next = useMemo(
    () => calculateRecurringProjection(rules, nextMonth, transactions),
    [rules, nextMonth, transactions],
  );
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  const currentMonth = getLocalMonthKey(new Date());
  const currentTitle =
    monthKey === currentMonth ? `Sisa ${formatMonth(monthKey)}` : formatMonth(monthKey);

  if (rules.length === 0) {
    return (
      <section className="projection-panel" aria-labelledby="projection-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PROYEKSI</p>
            <h2 id="projection-title">Perkiraan transaksi berulang</h2>
          </div>
          <button className="secondary-button" type="button" onClick={onManage}>
            Atur berulang
          </button>
        </div>
        <div className="empty-transactions">
          <h3>Belum ada transaksi berulang</h3>
          <p>Buat rencana pemasukan atau pengeluaran bulanan untuk melihat proyeksi.</p>
          <button className="primary-button" type="button" onClick={onManage}>
            Tambah transaksi berulang
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="projection-panel" aria-labelledby="projection-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PROYEKSI</p>
          <h2 id="projection-title">Perkiraan transaksi berulang</h2>
        </div>
        <button className="secondary-button" type="button" onClick={onManage}>
          Kelola berulang
        </button>
      </div>

      <div className="projection-grid">
        <ProjectionCard
          title={currentTitle}
          projection={current}
          emptyLabel="Belum ada perkiraan untuk periode ini."
          accountNames={accountNames}
        />
        <ProjectionCard
          title={formatMonth(nextMonth)}
          projection={next}
          emptyLabel="Belum ada perkiraan untuk periode ini."
          accountNames={accountNames}
        />
      </div>
    </section>
  );
}