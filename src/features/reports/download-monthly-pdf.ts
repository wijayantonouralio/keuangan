import { jsPDF } from 'jspdf';
import { formatRupiah } from '../../domain/money';
import type { MonthlySummary } from '../../domain/summary';
import type { Transaction } from '../../domain/transaction';

function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export async function downloadMonthlyPdf(
  monthKey: string,
  summary: MonthlySummary,
  transactions: Transaction[],
): Promise<void> {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const monthLabel = formatMonth(monthKey);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text('Catatan Keuangan', 14, 18);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.text(`Periode: ${monthLabel}`, 14, 27);

  pdf.setDrawColor(220, 226, 220);
  pdf.line(14, 32, 196, 32);

  pdf.setFont('helvetica', 'bold');
  pdf.text(`Pemasukan: ${formatRupiah(summary.income)}`, 14, 42);
  pdf.text(`Pengeluaran: ${formatRupiah(summary.expense)}`, 14, 50);
  pdf.text(`Selisih bersih: ${formatRupiah(summary.net)}`, 14, 58);

  pdf.setFontSize(12);
  pdf.text('Daftar transaksi', 14, 70);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');

  let y = 80;
  if (transactions.length === 0) {
    pdf.text('Belum ada transaksi pada bulan ini.', 14, y);
  } else {
    for (const transaction of transactions) {
      if (y > 270) {
        pdf.addPage();
        y = 20;
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Catatan Keuangan - ${monthLabel}`, 14, y);
        y += 12;
        pdf.setFont('helvetica', 'normal');
      }

      const typeLabel = transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
      const title = transaction.merchant || transaction.category;
      const amount = `${transaction.type === 'income' ? '+' : '-'} ${formatRupiah(transaction.amount)}`;

      pdf.setFont('helvetica', 'bold');
      pdf.text(formatDate(transaction.date), 14, y);
      pdf.text(title.slice(0, 42), 48, y);
      pdf.setFont('helvetica', 'normal');
      pdf.text(amount, 196, y, { align: 'right' });
      y += 6;

      const detail = `${typeLabel} - ${transaction.category}${transaction.note ? ` - ${transaction.note}` : ''}`;
      pdf.setTextColor(100, 112, 105);
      const detailLines = pdf.splitTextToSize(detail, 148);
      pdf.text(detailLines, 48, y);
      pdf.setTextColor(28, 40, 36);
      y += Math.max(7, detailLines.length * 5);
      pdf.setDrawColor(238, 241, 235);
      pdf.line(14, y - 2, 196, y - 2);
    }
  }

  pdf.save(`catatan-keuangan-${monthKey}.pdf`);
}
