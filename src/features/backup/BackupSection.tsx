import { useRef, useState, type ChangeEvent } from 'react';
import {
  applyBackup,
  downloadBackup,
  exportBackup,
  parseBackup,
} from '../../storage/backup';

interface BackupSectionProps {
  onImported: () => Promise<void>;
}

export function BackupSection({ onImported }: BackupSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleExport() {
    setIsBusy(true);
    setError('');
    setMessage('');
    try {
      const data = await exportBackup();
      downloadBackup(data);
      setMessage('Cadangan berhasil diunduh.');
    } catch {
      setError('Cadangan belum bisa dibuat. Coba lagi.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!window.confirm('Impor akan menggantikan semua data sekarang. Lanjutkan?')) {
      event.target.value = '';
      return;
    }

    setIsBusy(true);
    setError('');
    setMessage('');
    try {
      const data = parseBackup(await file.text());
      await applyBackup(data);
      setMessage('Cadangan berhasil diimpor. Semua data telah diganti.');
      await onImported();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Cadangan belum bisa diimpor.');
    } finally {
      setIsBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <section className="backup-panel" aria-labelledby="backup-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">CADANGAN</p>
          <h2 id="backup-title">Backup data</h2>
        </div>
      </div>

      <p className="backup-hint">
        Unduh cadangan JSON secara teratur dan simpan di tempat aman. Cadangan memuat semua data,
        termasuk foto struk. Impor akan menggantikan semua data yang ada.
      </p>

      <div className="backup-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={handleExport}
          disabled={isBusy}
        >
          {isBusy ? 'Menyiapkan…' : 'Unduh cadangan JSON'}
        </button>
        <button
          className="primary-button"
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isBusy}
        >
          Impor cadangan
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden-file-input"
          onChange={handleImport}
        />
      </div>

      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}