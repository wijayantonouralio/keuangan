import { useEffect, useState, type ChangeEvent } from 'react';
import type { Account } from '../../domain/account';
import type { ExpenseCategory } from '../../domain/expenseCategory';
import type { Transaction } from '../../domain/transaction';
import type { ReceiptFields } from './parse-receipt';
import { prepareReceiptOcr, readReceipt } from './ocr';
import { ReceiptReviewForm } from './ReceiptReviewForm';

interface ReceiptEntryProps {
  accounts: Account[];
  expenseCategories: readonly ExpenseCategory[];
  defaultDate: string;
  onSave: (transaction: Transaction) => Promise<void>;
  onCancel: () => void;
}

export function ReceiptEntry({
  accounts,
  expenseCategories,
  defaultDate,
  onSave,
  onCancel,
}: ReceiptEntryProps) {
  const [ocrReady, setOcrReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [isReading, setIsReading] = useState(false);
  const [image, setImage] = useState<File | undefined>();
  const [previewUrl, setPreviewUrl] = useState('');
  const [fields, setFields] = useState<ReceiptFields | undefined>();

  useEffect(() => {
    prepareReceiptOcr(setProgress)
      .then(() => setOcrReady(true))
      .catch(() => setError('Pembaca foto belum siap. Kamu tetap dapat mencatat transaksi secara manual.'));
  }, []);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
    setIsReading(true);

    try {
      const receiptFields = await readReceipt(file);
      setFields(receiptFields);
    } catch {
      setFields({ rawText: '' });
      setError('Foto tidak terbaca. Periksa dan isi tanggal serta total secara manual.');
    } finally {
      setIsReading(false);
    }
  }

  function backToPicker() {
    setFields(undefined);
    setImage(undefined);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
  }

  if (fields && image) {
    return (
      <ReceiptReviewForm
        fields={fields}
        accounts={accounts}
        expenseCategories={expenseCategories}
        image={image}
        defaultDate={defaultDate}
        onSave={onSave}
        onCancel={onCancel}
        onBack={backToPicker}
      />
    );
  }

  return (
    <section className="transaction-form-card" aria-labelledby="receipt-entry-title">
      <div className="form-heading">
        <div>
          <p className="eyebrow">DARI FOTO</p>
          <h2 id="receipt-entry-title">Tambah struk</h2>
        </div>
        <button className="text-button" type="button" onClick={onCancel}>Batal</button>
      </div>

      {previewUrl && (
        <img className="receipt-preview" src={previewUrl} alt="Pratinjau struk yang dipilih" />
      )}

      <label className={`receipt-dropzone ${!ocrReady ? 'disabled' : ''}`}>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          disabled={!ocrReady || isReading}
          onChange={handleFile}
        />
        <span className="prompt-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h9l4 4v14H6z" />
            <path d="M14 3v5h5M9 13h6M9 17h4" />
          </svg>
        </span>
        <strong>{isReading ? `Membaca foto… ${progress}%` : 'Ambil atau pilih foto struk'}</strong>
        <small>Foto diproses di perangkat dan tidak dikirim ke server.</small>
      </label>

      {!ocrReady && !error && (
        <p className="receipt-status" role="status">Menyiapkan pembaca foto… {progress}%</p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}

      {ocrReady && !isReading && (
        <button className="secondary-button receipt-cancel" type="button" onClick={onCancel}>
          Gunakan transaksi manual
        </button>
      )}
    </section>
  );
}
