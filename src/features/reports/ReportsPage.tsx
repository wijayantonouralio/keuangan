import { useMemo } from 'react';
import { calculateCategoryBreakdown, calculateMonthlyTrend } from '../../domain/report';
import { calculateRecurringProjection, type RecurringRule } from '../../domain/recurring';
import { formatRupiah } from '../../domain/money';
import type { Transaction } from '../../domain/transaction';

interface ReportsPageProps {
  monthKey: string;
  transactions: Transaction[];
  rules: RecurringRule[];
  onShiftMonth: (offset: number) => void;
}

function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

function formatShortMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'short',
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

function ReportBars({
  items,
  emptyLabel,
}: {
  items: { category: string; amount: number; percent: number }[];
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return <p className="report-empty">{emptyLabel}</p>;
  }

  return (
    <ul className="report-list">
      {items.map((item) => (
        <li className="report-row" key={item.category}>
          <div className="report-row-top">
            <span>{item.category}</span>
            <strong>{formatRupiah(item.amount)}</strong>
          </div>
          <div className="report-track">
            <span style={{ width: `${Math.min(100, item.percent)}%` }} />
          </div>
          <span className="report-percent">{Math.round(item.percent)}%</span>
        </li>
      ))}
    </ul>
  );
}

export function ReportsPage({
  monthKey,
  transactions,
  rules,
  onShiftMonth,
}: ReportsPageProps) {
  const breakdown = useMemo(
    () => calculateCategoryBreakdown(transactions, monthKey),
    [transactions, monthKey],
  );
  const trend = useMemo(
    () => calculateMonthlyTrend(transactions, monthKey, 3),
    [transactions, monthKey],
  );
  const projection = useMemo(
    () => calculateRecurringProjection(rules, monthKey, transactions),
    [rules, monthKey, transactions],
  );

  return (
    <section className="reports-page" aria-labelledby="reports-title">
      <div className="section-heading report-heading">
        <div>
          <p className="eyebrow">LAPORAN</p>
          <h2 id="reports-title">Laporan {formatMonth(monthKey)}</h2>
        </div>
        <div className="month-navigation" aria-label="Pilih bulan laporan">
          <button className="secondary-button" type="button" onClick={() => onShiftMonth(-1)}>
            ← Bulan lalu
          </button>
          <button className="secondary-button" type="button" onClick={() => onShiftMonth(1)}>
            Bulan depan →
          </button>
        </div>
      </div>

      <div className="report-grid">
        <article className="report-card">
          <h3>Pengeluaran per kategori</h3>
          <ReportBars
            items={breakdown.expense}
            emptyLabel="Belum ada pengeluaran bulan ini."
          />
          <div className="report-total">
            <span>Total pengeluaran</span>
            <strong>{formatRupiah(breakdown.totalExpense)}</strong>
          </div>
        </article>

        <article className="report-card">
          <h3>Pemasukan per kategori</h3>
          <ReportBars
            items={breakdown.income}
            emptyLabel="Belum ada pemasukan bulan ini."
          />
          <div className="report-total">
            <span>Total pemasukan</span>
            <strong>{formatRupiah(breakdown.totalIncome)}</strong>
          </div>
        </article>
      </div>

      <article className="report-card trend-card">
        <div className="report-card-heading">
          <h3>Tren 3 bulan</h3>
          <span>Pemasukan, pengeluaran, dan saldo bersih per bulan.</span>
        </div>
        <div className="trend-grid">
          {trend.map((point) => (
            <div className="trend-month" key={point.monthKey}>
              <strong>{formatShortMonth(point.monthKey)}</strong>
              <div>
                <span>Pemasukan</span>
                <strong>{formatRupiah(point.income)}</strong>
              </div>
              <div>
                <span>Pengeluaran</span>
                <strong>{formatRupiah(point.expense)}</strong>
              </div>
              <div>
                <span>Saldo bersih</span>
                <strong className={point.net < 0 ? 'amount-negative' : ''}>
                  {formatRupiah(point.net)}
                </strong>
              </div>
            </div>
          ))}
        </div>
      </article>

      <article className="report-card projection-card">
        <div className="report-card-heading">
          <h3>Proyeksi {formatMonth(monthKey)}</h3>
          <span>Transaksi berulang yang belum tercatat.</span>
        </div>
        {projection.items.length === 0 ? (
          <p className="report-empty">
            {rules.length === 0
              ? 'Belum ada transaksi berulang.'
              : 'Semua transaksi berulang periode ini sudah tercatat.'}
          </p>
        ) : (
          <ul className="report-list">
            {projection.items.map((item) => (
              <li className="report-row" key={`${item.ruleId}-${item.date}`}>
                <div className="report-row-top">
                  <span>{formatDate(item.date)} · {item.category}</span>
                  <strong>{formatRupiah(item.amount)}</strong>
                </div>
                <div className="report-track">
                  <span style={{ width: '100%' }} />
                </div>
                <span className="report-percent">
                  {item.type === 'income' ? 'Masuk' : 'Keluar'}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="report-total">
          <span>Perkiraan bersih</span>
          <strong className={projection.net < 0 ? 'amount-negative' : ''}>
            {formatRupiah(projection.net)}
          </strong>
        </div>
      </article>
    </section>
  );
}