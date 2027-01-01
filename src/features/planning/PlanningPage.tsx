import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { PlanningItem, PlanningType, PlanStatus } from '../../domain/planning';
import { formatRupiah } from '../../domain/money';
import { deletePlanning, listPlanning, savePlanning, addSavedAmount } from '../../storage/planning';

interface PlanningPageProps {
  type: PlanningType;
}

const labels: Record<PlanningType, { title: string; eyebrow: string; add: string }> = {
  saving: { title: 'Tabungan', eyebrow: 'TABUNGAN', add: 'Tambah tabungan' },
  dream: { title: 'Impian', eyebrow: 'IMPIAN', add: 'Tambah impian' },
  plan: { title: 'Rencana', eyebrow: 'RENCANA', add: 'Tambah rencana' },
};

function statusLabel(status?: PlanStatus): string {
  if (status === 'done') return 'Selesai';
  if (status === 'progress') return 'Berjalan';
  return 'Direncanakan';
}

export function PlanningPage({ type }: PlanningPageProps) {
  const [items, setItems] = useState<PlanningItem[]>([]);
  const [editing, setEditing] = useState<PlanningItem | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [status, setStatus] = useState<PlanStatus>('planned');
  const [note, setNote] = useState('');
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addAmount, setAddAmount] = useState('');
  const [addError, setAddError] = useState('');
  const [isAddingAmount, setIsAddingAmount] = useState(false);
  const [error, setError] = useState('');

  async function refresh() {
    setItems(await listPlanning(type));
  }

  useEffect(() => {
    setEditing(undefined);
    setFormOpen(false);
    setAddingId(null);
    setAddAmount('');
    setAddError('');
    setError('');
    void refresh();
  }, [type]);

  function openNew() {
    setEditing(undefined);
    setTitle('');
    setTargetAmount('');
    setSavedAmount('');
    setTargetDate('');
    setStatus('planned');
    setNote('');
    setAddingId(null);
    setAddAmount('');
    setAddError('');
    setError('');
    setFormOpen(true);
  }

  function openEdit(item: PlanningItem) {
    setAddingId(null);
    setAddAmount('');
    setAddError('');
    setEditing(item);
    setTitle(item.title);
    setTargetAmount(item.targetAmount ? String(item.targetAmount) : '');
    setSavedAmount(item.savedAmount ? String(item.savedAmount) : '');
    setTargetDate(item.targetDate ?? '');
    setStatus(item.status ?? 'planned');
    setNote(item.note ?? '');
    setError('');
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Nama tidak boleh kosong.');
      return;
    }

    let parsedTarget: number | undefined;
    if (type === 'saving' || type === 'dream') {
      parsedTarget = Number(targetAmount);
      if (!Number.isSafeInteger(parsedTarget) || parsedTarget <= 0) {
        setError('Masukkan target jumlah yang positif.');
        return;
      }
    }

    const parsedSaved = type === 'saving' ? Number(savedAmount || 0) : undefined;
    if (parsedSaved !== undefined &&
      (!Number.isSafeInteger(parsedSaved) || parsedSaved < 0)) {
      setError('Masukkan jumlah tabungan yang valid.');
      return;
    }

    try {
      await savePlanning({
        id: editing?.id ?? crypto.randomUUID(),
        type,
        title: title.trim(),
        targetAmount: parsedTarget,
        savedAmount: parsedSaved,
        targetDate: targetDate || undefined,
        status: type === 'plan' ? status : undefined,
        note: note.trim() || undefined,
      });
      await refresh();
      setFormOpen(false);
      setEditing(undefined);
    } catch {
      setError('Data belum tersimpan. Coba lagi.');
    }
  }

  async function handleDelete(item: PlanningItem) {
    if (!window.confirm(`Hapus “${item.title}”?`)) return;
    await deletePlanning(item.id);
    await refresh();
  }

  function startAdding(item: PlanningItem) {
    setAddingId(item.id);
    setAddAmount('');
    setAddError('');
  }

  function cancelAdding() {
    setAddingId(null);
    setAddAmount('');
    setAddError('');
  }

  async function handleAddAmount(item: PlanningItem) {
    const amount = Number(addAmount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setAddError('Masukkan jumlah tambahan yang positif.');
      return;
    }

    setIsAddingAmount(true);
    setAddError('');
    try {
      await addSavedAmount(item.id, amount);
      await refresh();
      setAddingId(null);
      setAddAmount('');
    } catch {
      setAddError('Tabungan belum diperbarui. Coba lagi.');
    } finally {
      setIsAddingAmount(false);
    }
  }

  const label = labels[type];
  const totalTarget = useMemo(
    () => items.reduce((total, item) => total + (item.targetAmount ?? 0), 0),
    [items],
  );
  const totalSaved = useMemo(
    () => items.reduce((total, item) => total + (item.savedAmount ?? 0), 0),
    [items],
  );

  return (
    <div className="planning-layout">
      <section className="planning-panel" aria-labelledby="planning-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{label.eyebrow}</p>
            <h2 id="planning-title">{label.title}</h2>
          </div>
          <button className="primary-button" type="button" onClick={openNew}>
            + {label.add}
          </button>
        </div>

        {(type === 'saving' || type === 'dream') && items.length > 0 && (
          <div className="planning-summary">
            {type === 'saving' ? (
              <>
                <div><span>Sudah ditabung</span><strong>{formatRupiah(totalSaved)}</strong></div>
                <div><span>Total target</span><strong>{formatRupiah(totalTarget)}</strong></div>
              </>
            ) : (
              <div><span>Total impian</span><strong>{formatRupiah(totalTarget)}</strong></div>
            )}
          </div>
        )}

        {items.length === 0 ? (
          <div className="empty-transactions">
            <span className="empty-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 8.5v7M8.5 12h7" />
            </svg>
          </span>
            <h3>Belum ada {label.title.toLowerCase()}</h3>
            <p>Tambahkan yang pertama untuk mulai melacaknya.</p>
          </div>
        ) : (
          <ul className="planning-list">
            {items.map((item) => {
              const progress = type === 'saving' && item.targetAmount
                ? Math.min(100, Math.round(((item.savedAmount ?? 0) / item.targetAmount) * 100))
                : 0;
              return (
                <li className="planning-item" key={item.id}>
                  <div className="planning-item-main">
                    <strong>{item.title}</strong>
                    {item.note && <span>{item.note}</span>}
                    {item.targetDate && (
                      <time dateTime={item.targetDate}>Target {item.targetDate}</time>
                    )}
                  </div>
                  {type === 'saving' && (
                    <div className="planning-progress">
                      <div className="progress-copy">
                        <span>{formatRupiah(item.savedAmount ?? 0)} dari {formatRupiah(item.targetAmount ?? 0)}</span>
                        <strong>{progress}%</strong>
                      </div>
                      <div className="progress-track">
                        <span style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}
                  {type === 'saving' && addingId === item.id && (
                    <div className="saving-add">
                      <label className="form-field saving-add-field">
                        <span>Jumlah tambahan (rupiah)</span>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          inputMode="numeric"
                          value={addAmount}
                          onChange={(event) => {
                            setAddAmount(event.target.value);
                            setAddError('');
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              void handleAddAmount(item);
                            }
                          }}
                          autoFocus
                          aria-label={`Jumlah tambahan untuk ${item.title}`}
                        />
                      </label>
                      <div className="saving-add-actions">
                        <button
                          className="primary-button"
                          type="button"
                          onClick={() => void handleAddAmount(item)}
                          disabled={isAddingAmount}
                        >
                          {isAddingAmount ? 'Menyimpan…' : 'Tambah'}
                        </button>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={cancelAdding}
                          disabled={isAddingAmount}
                        >
                          Batal
                        </button>
                      </div>
                      {addError && (
                        <p className="form-error saving-add-error" role="alert">
                          {addError}
                        </p>
                      )}
                    </div>
                  )}
                  {type === 'dream' && item.targetAmount && (
                    <strong className="planning-amount">{formatRupiah(item.targetAmount)}</strong>
                  )}
                  {type === 'plan' && (
                    <span className={`status-pill ${item.status ?? 'planned'}`}>
                      {statusLabel(item.status)}
                    </span>
                  )}
                  <div className="planning-actions">
                    {type === 'saving' && (
                      <button type="button" onClick={() => startAdding(item)}>
                        Tambah
                      </button>
                    )}
                    <button type="button" onClick={() => openEdit(item)}>Ubah</button>
                    <button type="button" onClick={() => void handleDelete(item)}>Hapus</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {formOpen && (
        <aside className="planning-form entry-column">
          <section className="transaction-form-card">
            <div className="form-heading">
              <div>
                <p className="eyebrow">{editing ? 'UBAH DATA' : 'DATA BARU'}</p>
                <h2>{editing ? `Ubah ${label.title.toLowerCase()}` : label.add}</h2>
              </div>
              <button className="text-button" type="button" onClick={() => setFormOpen(false)}>Batal</button>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <label className="form-field">
                <span>Nama</span>
                <input
                  autoFocus
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                  placeholder={type === 'saving' ? 'Contoh: Dana darurat' : type === 'dream' ? 'Contoh: Liburan ke Jepang' : 'Contoh: Renovasi dapur'}
                  required
                />
              </label>

              {(type === 'saving' || type === 'dream') && (
                <div className={type === 'saving' ? 'form-row' : undefined}>
                  <label className="form-field">
                    <span>Target jumlah (rupiah)</span>
                    <input type="number" min="1" step="1" inputMode="numeric" value={targetAmount} onChange={(event) => setTargetAmount(event.target.value)} required />
                  </label>
                  {type === 'saving' && (
                    <label className="form-field">
                      <span>Total sudah ditabung</span>
                      <input type="number" min="0" step="1" inputMode="numeric" value={savedAmount} onChange={(event) => setSavedAmount(event.target.value)} />
                    </label>
                  )}
                </div>
              )}

              <label className="form-field">
                <span>Tanggal target <em>Opsional</em></span>
                <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
              </label>

              {type === 'plan' && (
                <label className="form-field">
                  <span>Status</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value as PlanStatus)}>
                    <option value="planned">Direncanakan</option>
                    <option value="progress">Berjalan</option>
                    <option value="done">Selesai</option>
                  </select>
                </label>
              )}

              <label className="form-field">
                <span>Catatan <em>Opsional</em></span>
                <textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
              </label>

              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="form-actions">
                <button className="primary-button" type="submit">Simpan</button>
                <button className="secondary-button" type="button" onClick={() => setFormOpen(false)}>Tutup</button>
              </div>
            </form>
          </section>
        </aside>
      )}
    </div>
  );
}
