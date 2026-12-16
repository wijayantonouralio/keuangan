import Tesseract from 'tesseract.js';
import { parseReceiptText, type ReceiptFields } from './parse-receipt';

let worker: Tesseract.Worker | undefined;
let workerPromise: Promise<void> | undefined;

export function prepareReceiptOcr(onProgress: (progress: number) => void): Promise<void> {
  if (worker) {
    onProgress(100);
    return Promise.resolve();
  }
  if (workerPromise) return workerPromise;

  const basePath = import.meta.env.BASE_URL;
  const assetPath = `${basePath}ocr`;

  workerPromise = Tesseract.createWorker(['ind', 'eng'], Tesseract.OEM.LSTM_ONLY, {
    workerPath: `${assetPath}/worker.min.js`,
    corePath: assetPath,
    langPath: `${assetPath}/lang`,
    workerBlobURL: false,
    gzip: true,
    logger: (message) => onProgress(Math.round(message.progress * 100)),
  })
    .then((createdWorker) => {
      worker = createdWorker;
      onProgress(100);
    })
    .catch((error: unknown) => {
      workerPromise = undefined;
      throw error;
    });

  return workerPromise;
}

export async function readReceipt(file: File): Promise<ReceiptFields> {
  if (!worker) {
    throw new Error('Receipt OCR is not ready yet.');
  }

  const result = await worker.recognize(file, { rotateAuto: true });
  return parseReceiptText(result.data.text);
}

export async function stopReceiptOcr(): Promise<void> {
  const pendingWorker = workerPromise;
  try {
    await pendingWorker;
  } catch {
    // The app can still shut down cleanly when the initial OCR asset load fails.
  }

  const activeWorker = worker;
  worker = undefined;
  workerPromise = undefined;
  if (activeWorker) await activeWorker.terminate();
}
