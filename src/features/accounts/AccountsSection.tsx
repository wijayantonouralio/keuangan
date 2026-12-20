import type { Account } from '../../domain/account';
import { ACCOUNT_TYPE_LABELS } from '../../domain/account';
import type { AccountBalance } from '../../domain/balances';
import { calculateTotalBalance } from '../../domain/balances';
import { formatRupiah } from '../../domain/money';
import type { Transfer } from '../../domain/transfer';
import { useState } from 'react';

function AccountIcon({ type }: { type: Account['type'] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {type === 'cash' && (
        <>
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.4" />
          <path d="M6 9v.01M18 15v.01" />
        </>
      )}
      {type === 'bank' && (
        <>
          <path d="M3 10.5 12 4l9 6.5" />
          <path d="M5 10v9M12 10v9M19 10v9M3 20h18" />
          <path d="M8.5 10v9M15.5 10v9" />
        </>
      )}
      {type === 'e-wallet' && (
        <>
          <rect x="2.5" y="5" width="19" height="14" rx="2" />
          <path d="M2.5 10h19M6 15h4" />
        </>
      )}
      {type === 'savings' && (
        <>
          <path d="M4 17.5h16" />
          <path d="M6.5 17.5v-4a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 17.5 13.5v4" />
          <path d="M9 11V7.5A1.5 1.5 0 0 1 10.5 6h3A1.5 1.5 0 0 1 15 7.5V11" />
        </>
      )}
      {type === 'other' && (
        <>
          <path d="M6 4.5h12v16l-6-4-6 4z" />
          <path d="M6 4.5v6" />
        </>
      )}
    </svg>
  );
}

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
          <button className="primary-button" type="button" onClick={onAddAccount}>
            Tambah akun
          </button>
        </div>
      ) : (
        <ul className="account-list">
          {balances.map((item) => {
            const account = item.account;
            return (
              <li className="account-row" key={account.id}>
                <span className="account-icon">
                  <AccountIcon type={account.type} />
                </span>
                <div className="account-row-main">
                  <strong>{account.name}</strong>
                  <span>
                    {ACCOUNT_TYPE_LABELS[account.type]} · saldo awal{' '}
                    {formatRupiah(account.openingBalance)}
                  </span>
                </div>
                <strong
                  className={`account-balance ${item.balance < 0 ? 'amount-negative' : ''}`}
                >
                  {formatRupiah(item.balance)}
                </strong>
                <div className="account-actions">
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => onEditAccount(account)}
                    aria-label={`Ubah akun ${account.name}`}
                  >
                    Ubah
                  </button>
                  <button
                    className="text-button danger"
                    type="button"
                    onClick={() => void handleDeleteAccount(account)}
                    aria-label={`Hapus akun ${account.name}`}
                  >
                    Hapus
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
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