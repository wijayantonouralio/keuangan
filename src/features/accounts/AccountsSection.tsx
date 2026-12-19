import type { Account } from '../../domain/account';
import { ACCOUNT_TYPE_LABELS } from '../../domain/account';
import type { AccountBalance } from '../../domain/balances';
import { calculateTotalBalance } from '../../domain/balances';
import { formatRupiah } from '../../domain/money';
import type { Transfer } from '../../domain/transfer';
import { useState } from 'react';

const ACCOUNT_TYPE_ICONS: Record<Account['type'], string> = {
  cash: '💵',
  bank: '🏦',
  'e-wallet': '💳',
  savings: '🐖',
  other: '📌',
};

interface AccountsSectionProps {
  accounts: Account[];
  balances: AccountBalance[];
  transfers: Transfer[];
  onAddAccount: () => void;
  onEditAccount: (account: Account) => void;
  onDeleteAccount: (account: Account) => Promise<void>;
  onDeleteTransfer: (transfer: Transfer) => Promise<void>;
  onTransfer: () => void;
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function AccountsSection({
  accounts,
  balances,
  transfers,
  onAddAccount,
  onEditAccount,
  onDeleteAccount,
  onDeleteTransfer,
  onTransfer,
}: AccountsSectionProps) {
  const [error, setError] = useState('');
  const totalBalance = calculateTotalBalance(balances);

  async function handleDeleteAccount(account: Account) {
    if (!window.confirm(`Hapus akun “${account.name}”? Ini tidak bisa dikembalikan.`)) return;
    setError('');
    try {
      await onDeleteAccount(account);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Akun belum bisa dihapus.');
    }
  }

  async function handleDeleteTransfer(transfer: Transfer) {
    const fromName = accounts.find((account) => account.id === transfer.fromAccountId)?.name ?? 'sumber';
    const toName = accounts.find((account) => account.id === transfer.toAccountId)?.name ?? 'tujuan';
    if (
      !window.confirm(
        `Hapus transfer ${formatRupiah(transfer.amount)} dari ${fromName} ke ${toName}?`,
      )
    ) {
      return;
    }
    setError('');
    try {
      await onDeleteTransfer(transfer);
    } catch {
      setError('Transfer belum bisa dihapus. Coba lagi.');
    }
  }

  return (
    <section className="accounts-panel" aria-labelledby="accounts-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">SALDO</p>
          <h2 id="accounts-title">Tempat uang</h2>
        </div>
        <button className="primary-button" type="button" onClick={onAddAccount}>
          + Akun
        </button>
      </div>

      <div className="balance-summary">
        <div>
          <span>Total saldo</span>
          <strong>{formatRupiah(totalBalance)}</strong>
        </div>
        <button className="secondary-button" type="button" onClick={onTransfer}>
          Transfer
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="empty-transactions">
          <h3>Belum ada akun</h3>
          <p>Tambah akun seperti kas, bank, atau e-wallet untuk mulai melacak saldo.</p>
        </div>
      ) : (
        <div className="account-grid">
          {balances.map((item) => {
            const account = item.account;
            return (
              <article className="account-card" key={account.id}>
                <div className="account-card-top">
                  <span className="account-icon" aria-hidden="true">
                    {ACCOUNT_TYPE_ICONS[account.type]}
                  </span>
                  <div className="account-card-title">
                    <strong>{account.name}</strong>
                    <span>{ACCOUNT_TYPE_LABELS[account.type]}</span>
                  </div>
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => onEditAccount(account)}
                    aria-label={`Ubah akun ${account.name}`}
                  >
                    Ubah
                  </button>
                </div>
                <strong
                  className={`account-balance ${item.balance < 0 ? 'amount-negative' : ''}`}
                >
                  {formatRupiah(item.balance)}
                </strong>
                <div className="account-meta">
                  <span>Saldo awal {formatRupiah(account.openingBalance)}</span>
                  <button
                    className="text-button danger"
                    type="button"
                    onClick={() => void handleDeleteAccount(account)}
                    aria-label={`Hapus akun ${account.name}`}
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {transfers.length > 0 && (
        <div className="transfer-history">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ARAH DANA</p>
              <h3>Transfer bulan ini</h3>
            </div>
          </div>
          <ul className="transfer-list">
            {transfers.map((transfer) => {
              const fromName =
                accounts.find((account) => account.id === transfer.fromAccountId)?.name ?? 'Sumber';
              const toName =
                accounts.find((account) => account.id === transfer.toAccountId)?.name ?? 'Tujuan';

              return (
                <li className="transfer-item" key={transfer.id}>
                  <div className="transfer-main">
                    <strong>
                      {formatDate(transfer.date)} · {fromName} → {toName}
                    </strong>
                    {transfer.note && <span>{transfer.note}</span>}
                  </div>
                  <strong className="transfer-amount">{formatRupiah(transfer.amount)}</strong>
                  <div className="transfer-actions">
                    <button
                      className="text-button danger"
                      type="button"
                      onClick={() => void handleDeleteTransfer(transfer)}
                      aria-label={`Hapus transfer ${formatRupiah(transfer.amount)}`}
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}