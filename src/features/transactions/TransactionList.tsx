import type { Account } from '../../domain/account';
import type { Transaction } from '../../domain/transaction';
import { formatRupiah } from '../../domain/money';
import { useEffect, useState } from 'react';

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

function formatDateParts(value: string): { day: string; month: string } {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return {
    day: new Intl.NumberFormat('id-ID').format(day),
    month: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date),
  };
}

function ReceiptThumbnail({ image }: { image: Blob }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const nextUrl = URL.createObjectURL(image);
    setUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [image]);

  if (!url) return null;
  return (
    <a className="receipt-thumbnail" href={url} target="_blank" rel="noreferrer">
      <img src={url} alt="Foto struk" />
    </a>
  );
}

export function TransactionList({
  transactions,
  accounts,
  onEdit,
  onDelete,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="empty-transactions">
        <span className="empty-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 8.5v7M8.5 12h7" />
          </svg>
        </span>
        <h3>Belum ada transaksi bulan ini</h3>
        <p>Catat transaksi pertamamu untuk mulai melihat ringkasan.</p>
      </div>
    );
  }

  return (
    <ul className="transaction-list">
      {transactions.map((transaction) => {
        const title = transaction.merchant || transaction.category;
        const accountName = accounts.find((account) => account.id === transaction.accountId)?.name;
        const { day, month } = formatDateParts(transaction.date);
        return (
          <li className={`transaction-item ${transaction.type}`} key={transaction.id}>
            <time className="transaction-date" dateTime={transaction.date}>
              <span className="date-day">{day}</span>
              <span className="date-month">{month}</span>
            </time>
            <span className={`type-dot ${transaction.type}`} aria-hidden="true" />
            <div className="transaction-description">
              <strong>{title}</strong>
              <span>
                {transaction.category}
                {accountName ? ` · ${accountName}` : ''}
                {transaction.note ? ` · ${transaction.note}` : ''}
              </span>
              {transaction.receiptImage && (
                <ReceiptThumbnail image={transaction.receiptImage} />
              )}
            </div>
            <strong className={`transaction-amount ${transaction.type}`}>
              {transaction.type === 'income' ? '+' : '−'} {formatRupiah(transaction.amount)}
            </strong>
            <div className="transaction-actions">
              <button type="button" onClick={() => onEdit(transaction)}>
                Ubah
              </button>
              <button type="button" onClick={() => onDelete(transaction)}>
                Hapus
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
