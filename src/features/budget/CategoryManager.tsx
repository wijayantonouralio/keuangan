import { useState, type FormEvent } from 'react';
import type { ExpenseCategory } from '../../domain/expenseCategory';

interface CategoryManagerProps {
  categories: ExpenseCategory[];
  onAdd: (name: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function CategoryManager({
  categories,
  onAdd,
  onRename,
  onDelete,
  onClose,
}: CategoryManagerProps) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!newName.trim()) {
      setError('Nama kategori tidak boleh kosong.');
      return;
    }

    setIsBusy(true);
    try {
      await onAdd(newName);
      setNewName('');
    } catch (caught) {
      setError(errorMessage(caught, 'Kategori belum tersimpan. Coba lagi.'));
    } finally {
      setIsBusy(false);
    }
  }

  function startRename(category: ExpenseCategory) {
    setEditingId(category.id);
    setEditName(category.name);
    setError('');
  }

  function cancelRename() {
    setEditingId(null);
    setEditName('');
    setError('');
  }

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;

    setError('');
    if (!editName.trim()) {
      setError('Nama kategori tidak boleh kosong.');
      return;
    }

    setIsBusy(true);
    try {
      await onRename(editingId, editName);
      setEditingId(null);
      setEditName('');
    } catch (caught) {
      setError(errorMessage(caught, 'Kategori belum diperbarui. Coba lagi.'));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete(category: ExpenseCategory) {
    setError('');
    setIsBusy(true);
    try {
      await onDelete(category.id);
    } catch (caught) {
      setError(errorMessage(caught, 'Kategori belum dihapus. Coba lagi.'));
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <section className="category-manager" aria-labelledby="category-manager-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">KATEGORI</p>
          <h3 id="category-manager-title">Kategori pengeluaran</h3>
        </div>
        <button className="text-button" type="button" onClick={onClose}>
          Tutup
        </button>
      </div>

      <p className="form-hint">
        Kategori bawaan dan kustom bisa ditambah, diganti namanya, atau dihapus kalau tidak
        dipakai. Kategori yang masih dipakai transaksi, rencana, atau anggaran tidak bisa
        dihapus.
      </p>

      <form className="category-add" onSubmit={handleAdd}>
        <input
          value={newName}
          onChange={(event) => {
            setNewName(event.target.value);
            setError('');
          }}
          placeholder="Nama kategori baru, misalnya Langganan"
          maxLength={80}
          aria-label="Nama kategori baru"
          disabled={isBusy}
        />
        <button className="primary-button" type="submit" disabled={isBusy}>
          {isBusy ? 'Menyimpan…' : 'Tambah'}
        </button>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {categories.length === 0 ? (
        <p className="form-hint">Belum ada kategori kustom.</p>
      ) : (
        <ul className="category-manager-list">
          {categories.map((category) => (
            <li key={category.id}>
              {editingId === category.id ? (
                <form className="category-rename" onSubmit={handleRename}>
                  <input
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    aria-label={`Nama kategori ${category.name}`}
                    maxLength={80}
                    disabled={isBusy}
                    autoFocus
                  />
                  <button className="primary-button" type="submit" disabled={isBusy}>
                    Simpan
                  </button>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={cancelRename}
                    disabled={isBusy}
                  >
                    Batal
                  </button>
                </form>
              ) : (
                <div className="category-manager-row">
                  <span>{category.name}</span>
                  <div className="category-manager-actions">
                    <button
                      type="button"
                      onClick={() => startRename(category)}
                      disabled={isBusy}
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(category)}
                      disabled={isBusy}
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}