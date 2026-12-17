import { formatRupiah } from '../../domain/money';
import type { MonthlySummary } from '../../domain/summary';

interface MonthDashboardProps {
  monthKey: string;
  summary: MonthlySummary;
  onShiftMonth: (offset: number) => void;
  onDownloadPdf: () => void;
  isDownloadingPdf: boolean;
}

function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

export function MonthDashboard({
  monthKey,
  summary,
  onShiftMonth,
  onDownloadPdf,
  isDownloadingPdf,
}: MonthDashboardProps) {
  return (
    <section className="monthly-overview" aria-labelledby="month-title">
      <div className="month-toolbar">
        <div>
          <p className="eyebrow">RINGKASAN BULANAN</p>
          <h2 id="month-title" className="month-title">
            {formatMonth(monthKey)}
          </h2>
        </div>
        <div className="month-navigation" aria-label="Pilih bulan">
          <button
            className="secondary-button pdf-button"
            type="button"
            onClick={onDownloadPdf}
            disabled={isDownloadingPdf}
          >
            {isDownloadingPdf ? 'Menyiapkan PDF…' : 'Unduh PDF'}
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={() => onShiftMonth(-1)}
          >
            ←
          </button>
          <button
            className="icon-button"
            type="button"
            aria-label="Bulan berikutnya"
            onClick={() => onShiftMonth(1)}
          >
            →
          </button>
        </div>
      </div>

      <div className="summary-grid">
        <article className="summary-card income-card">
          <span className="summary-label">Pemasukan</span>
          <strong>{formatRupiah(summary.income)}</strong>
        </article>
        <article className="summary-card expense-card">
          <span className="summary-label">Pengeluaran</span>
          <strong>{formatRupiah(summary.expense)}</strong>
        </article>
        <article className="summary-card net-card">
          <span className="summary-label">Selisih bersih</span>
          <strong className={summary.net < 0 ? 'amount-negative' : ''}>
            {formatRupiah(summary.net)}
          </strong>
          <span className="summary-caption">Pemasukan dikurangi pengeluaran</span>
        </article>
      </div>
    </section>
  );
}
