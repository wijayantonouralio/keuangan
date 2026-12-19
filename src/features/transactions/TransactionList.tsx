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

function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(year, month - 1, day));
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
          ◌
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
        return (
          <li className="transaction-item" key={transaction.id}>
            <time className="transaction-date" dateTime={transaction.date}>
              {formatDate(transaction.date)}
            </time>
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
