import type { Account } from '../../domain/account';
import {
  emptyTransactionFilters,
  type TransactionFilters,
} from '../../domain/filters';

interface TransactionFiltersProps {
  filters: TransactionFilters;
  accounts: Account[];
  onChange: (filters: TransactionFilters) => void;
}

export function TransactionFilters({ filters, accounts, onChange }: TransactionFiltersProps) {
  const hasFilters =
    filters.query !== '' || filters.type !== 'all' || filters.accountId !== 'all';

  function update(patch: Partial<TransactionFilters>) {
    onChange({ ...filters, ...patch });
  }

  return (
    <div className="transaction-filters">
      <label className="filter-field filter-search">
        <span>Cari</span>
        <input
          type="search"
          value={filters.query}
          placeholder="Kategori, catatan, merchant, akun, tanggal"
          onChange={(event) => update({ query: event.target.value })}
        />
      </label>

      <label className="filter-field">
        <span>Jenis</span>
        <select
          value={filters.type}
          onChange={(event) => update({ type: event.target.value as 'all' | 'income' | 'expense' })}
        >
          <option value="all">Semua</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
        </select>
      </label>

      <label className="filter-field">
        <span>Akun</span>
        <select
          value={filters.accountId}
          onChange={(event) => update({ accountId: event.target.value })}
        >
          <option value="all">Semua</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </label>

      <button
        className="text-button filter-reset"
        type="button"
        onClick={() => onChange(emptyTransactionFilters)}
        disabled={!hasFilters}
      >
        Reset
      </button>
    </div>
  );
}