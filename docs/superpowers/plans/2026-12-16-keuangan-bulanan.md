# Monthly Finance Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a responsive Indonesian-language monthly finance website that stores transactions and receipt photos locally, reads receipts in the browser, and publishes as a static GitHub Pages site.

**Architecture:** A single-page React application is built with Vite and served as static files. Transaction data and receipt image blobs live together in IndexedDB. Tesseract.js runs locally in a Web Worker using self-hosted Indonesian and English OCR assets; the receipt image is never sent to a server. A GitHub Actions workflow builds the app with the repository path as Vite's base and deploys the `dist` artifact to GitHub Pages.

**Tech Stack:** React, TypeScript, Vite 8.4.4, `idb` 8.0.4, Tesseract.js 7.0.0, Tesseract `tessdata_fast` 4.1.0 (`ind` and `eng` models), npm, GitHub Actions.

**Spec:** [docs/superpowers/specs/2026-12-16-keuangan-bulanan-design.md](../specs/2026-12-16-keuangan-bulanan-design.md)

## Global Constraints

- Satu pengguna mengelola catatan pada satu profil browser/perangkat.
- Penyimpanan menggunakan kemampuan lokal browser. Menghapus data browser dapat menghapus catatan.
- Foto struk/tagihan dan hasil pembacaannya tetap di browser/perangkat yang digunakan; foto tidak dikirim ke server.
- Website harus dapat dibangun menjadi berkas statis untuk GitHub Pages. Semua aset dan navigasi harus tetap bekerja ketika situs berada di jalur proyek, misalnya `/nama-repo/`, bukan hanya di root domain.
- Penerbitan ke GitHub Pages menggunakan GitHub Actions untuk membangun dan menerbitkan berkas statis.
- Mata uang menggunakan rupiah; nilai transaksi berupa bilangan positif dalam rupiah.
- Kategori awal disediakan untuk pemasukan dan pengeluaran. OCR tidak menebak kategori; transaksi dari foto otomatis memakai “Lainnya”, yang dapat diubah pengguna. Pengelolaan kategori khusus belum menjadi kebutuhan versi pertama.
- Transaksi memakai tanggal kalender tanpa jam. Tanggal lokal yang dipilih menentukan bulan transaksi; konversi zona waktu tidak boleh memindahkan transaksi ke tanggal atau bulan lain.
- Satu foto membuat satu transaksi berdasarkan total akhir; rincian barang/jasa tidak dipecah menjadi transaksi.
- Tidak ada login, backend, OCR cloud, atau sinkronisasi antarperangkat.

## Review Focus

- Nominal OCR berbentuk rupiah seperti `Rp 32.500`, `32,500`, atau angka dengan spasi harus menghasilkan bilangan rupiah positif yang masuk akal.
- Foto yang gagal menghasilkan tanggal atau total harus membuka kolom kosong yang bisa diedit; transaksi tidak tersimpan sampai tanggal valid dan total positif tersedia.
- Tanggal di sekitar awal/akhir bulan dan tahun kabisat harus tetap berada pada bulan lokal yang dipilih, tanpa pergeseran UTC.
- Foto tersimpan bersama transaksi setelah halaman dimuat ulang dan ikut terhapus ketika transaksi dihapus.
- Build dari alamat proyek `/<nama-repo>/` harus memuat semua JavaScript, CSS, dan aset OCR dari jalur yang sama tanpa permintaan ke CDN saat OCR dijalankan.

---

### Task 1: Scaffold aplikasi statis dan siapkan GitHub Pages

**Files:**
- Create: `package.json`
- Create: `package-lock.json`
- Create: `.gitignore`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `src/main.tsx`
- Create: `src/vite-env.d.ts`
- Create: `src/App.tsx`
- Create: `src/styles.css`
- Create: `.github/workflows/deploy-pages.yml`
- Create: `README.md`

**Interfaces:**
- Produces: `App` in `src/App.tsx` as the single page root; `import.meta.env.BASE_URL` as the base for runtime assets.

- [ ] Create a Vite React TypeScript scaffold in the workspace root. Use npm and commit the exact resolved package versions to `package-lock.json`; add `idb@8.0.4` and `tesseract.js@7.0.0` as runtime dependencies.
- [ ] In `vite.config.ts`, set `base` to `/<repo>/` for GitHub project sites using `GITHUB_REPOSITORY`; use `/` for local development and `<owner>.github.io` user sites.
- [ ] Add a GitHub Actions workflow that runs on pushes and manual dispatch, uses Node 22, runs `npm ci` and `npm run build`, uploads `dist/` with `actions/upload-pages-artifact@v4`, and publishes with `actions/deploy-pages@v4`. Grant only `contents: read`, `pages: write`, and `id-token: write`; deploy only from the repository's default branch.
- [ ] Add `actions/configure-pages@v5` to the workflow and document in `README.md` that the repository's Pages source must be set to **GitHub Actions**.
- [ ] Run `npm run build`; confirm Vite writes a static `dist/` directory. Rebuild with `GITHUB_ACTIONS=true GITHUB_REPOSITORY=example/kauangan` and confirm generated script/style URLs begin with `/kauangan/`.

### Task 2: Define transactions, month helpers, and local database

**Files:**
- Create: `src/domain/transaction.ts`
- Create: `src/domain/month.ts`
- Create: `src/domain/summary.ts`
- Create: `src/domain/categories.ts`
- Create: `src/domain/money.ts`
- Create: `src/storage/database.ts`
- Create: `src/storage/transactions.ts`

**Interfaces:**
- Produces: `TransactionType = 'income' | 'expense'`.
- Produces: `Transaction = { id: string; type: TransactionType; amount: number; date: string; category: string; merchant?: string; note?: string; receiptImage?: Blob }`, with `date` in local `YYYY-MM-DD` form and `amount` a positive integer in rupiah.
- Produces: `listTransactionsForMonth(monthKey: string): Promise<Transaction[]>`, `getTransaction(id: string): Promise<Transaction | undefined>`, `saveTransaction(transaction: Transaction): Promise<void>`, and `deleteTransaction(id: string): Promise<void>`.
- Produces: `getLocalDateString(date: Date): string`, `getLocalMonthKey(date: Date): string`, `shiftMonth(monthKey: string, offset: number): string`, and `calculateMonthlySummary(transactions: Transaction[]): { income: number; expense: number; net: number }`.

- [ ] Define the transaction type with separate `merchant` and `note` fields and an optional `receiptImage` Blob.
- [ ] Create an `idb` schema named `kauangan` at version 1 with a `transactions` object store keyed by `id` and a `by-date` index on `date`.
- [ ] Implement the four repository functions. Query a month using its local `YYYY-MM` date range, sort results newest first, and store/delete the image in the same transaction record as its finance data.
- [ ] Implement month helpers using local calendar fields rather than `toISOString()` so a date cannot move to another day/month through UTC conversion. Implement income, expense, and net totals from the selected month's records.
- [ ] Add Indonesian default categories for income and expenses, with `Lainnya` as the image-entry default. Add `formatRupiah(amount: number): string` using `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`.
- [ ] Run `npm run build` and confirm TypeScript and Vite accept the domain and storage interfaces.

### Task 3: Build monthly dashboard and manual transaction flow

**Files:**
- Create: `src/features/month/MonthDashboard.tsx`
- Create: `src/features/transactions/TransactionForm.tsx`
- Create: `src/features/transactions/TransactionList.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

**Interfaces:**
- Consumes: `Transaction`, repository functions, month helpers, category constants, and `formatRupiah` from Task 2.
- Produces: `TransactionForm` for creating/editing one transaction and `TransactionList` for displaying the selected month's saved transactions.

- [ ] Build the dashboard with previous/next month controls, the month label, totals for income/expenses/net, and a newest-first transaction list.
- [ ] Build the manual form for type, positive rupiah amount, local calendar date, category, optional merchant, and optional note. Show clear validation before saving.
- [ ] Connect create, edit, and delete actions to IndexedDB. Refresh the dashboard after every successful change and reload saved data when the page opens.
- [ ] Show an empty state for a month with no transactions. Keep summary cards, forms, and list readable on narrow mobile screens and desktop.
- [ ] Run `npm run build` and manually check add/edit/delete, month navigation, empty state, and persistence after a browser reload.

### Task 4: Add local OCR worker, language assets, and receipt parsing

**Files:**
- Create: `scripts/prepare-ocr-assets.mjs`
- Create: `src/features/receipt/ocr.ts`
- Create: `src/features/receipt/parse-receipt.ts`
- Modify: `package.json`
- Generate during build: `public/ocr/worker.min.js`, the baseline/SIMD/relaxed-SIMD LSTM JavaScript and WebAssembly runtime pairs, license notices, and `public/ocr/lang/{eng,ind}.traineddata.gz`

**Interfaces:**
- Produces: `ReceiptFields = { date?: string; merchant?: string; amount?: number; rawText: string }`.
- Produces: `prepareReceiptOcr(onProgress: (progress: number) => void): Promise<void>`, `readReceipt(file: File): Promise<ReceiptFields>`, and `stopReceiptOcr(): Promise<void>`.
- Produces: `parseReceiptText(text: string): ReceiptFields`.

- [ ] Add a build preparation script that copies Tesseract.js 7.0.0's worker and the baseline, SIMD, and relaxed-SIMD LSTM JavaScript/WebAssembly runtime pairs into `public/ocr/`, downloads `eng` and `ind` LSTM models from the pinned `tessdata_fast` 4.1.0 release, writes compressed model files into `public/ocr/lang/`, and copies the Apache license notices for the redistributed worker/core/models.
- [ ] Add `prepare:ocr` and make it run before `vite build`, so local and GitHub Actions builds create the same self-hosted OCR assets.
- [ ] Initialize one browser worker for `['ind', 'eng']` when the app starts, using `workerPath`, `corePath`, and `langPath` built from `import.meta.env.BASE_URL`; surface progress and errors to the caller. Mark receipt OCR ready only after the worker and both language models have loaded, so OCR needs no network after app startup. Do not use default CDN URLs.
- [ ] Implement `parseReceiptText(text: string): ReceiptFields`: prefer explicit final-total labels (`TOTAL BAYAR`, `GRAND TOTAL`, `TOTAL`, `JUMLAH BAYAR`), parse Indonesian rupiah separators into a positive integer, parse common calendar dates, and return a merchant candidate separately. Leave fields undefined when parsing is ambiguous; do not guess a category.
- [ ] Run `npm run build`; inspect `dist/ocr/` and confirm worker, core LSTM runtime pairs, license notices, and both model files are emitted. Task 5 verifies the assembled runtime paths from the production bundle under the GitHub project base.

### Task 5: Connect photo upload, review, saving, and final Pages handoff

**Files:**
- Create: `src/features/receipt/ReceiptEntry.tsx`
- Create: `src/features/receipt/ReceiptReviewForm.tsx`
- Modify: `src/features/transactions/TransactionList.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`
- Modify: `README.md`

**Interfaces:**
- Consumes: `ReceiptFields`, `prepareReceiptOcr`, `readReceipt`, `stopReceiptOcr`, and Task 2 transaction repository.
- Produces: `ReceiptEntry` that returns a saved `Transaction` after the user confirms a review form.

- [ ] Add a mobile-friendly camera/file input for one receipt or bill image. Disable it until the startup OCR worker is ready; keep the selected image in memory while OCR runs and show processing progress.
- [ ] Show an editable review form prefilled with OCR date, merchant, and total. Default category to `Lainnya`; do not run category prediction. Require a valid date and positive total before confirmation; leave missing OCR values editable, with merchant optional.
- [ ] On confirmation, save one expense transaction with the separate merchant field and receipt Blob. If OCR fails, retain the normal manual-entry path and show a clear error. Never upload the photo.
- [ ] Show an image preview from the saved transaction. Deleting a transaction must delete its attached image because both are stored in the same IndexedDB record.
- [ ] Run `npm run build`. Manually exercise receipt upload/review/correction/save/reopen/delete with an Indonesian receipt image, including a case where OCR leaves a required field blank.
- [ ] Follow `README.md` to select **GitHub Actions** as the Pages source. Confirm the workflow publishes the static artifact and the deployed project URL loads the dashboard and its OCR assets under `/<repo>/`.

## Implementation references

- Vite documents the GitHub Pages `base` path for project sites as `/<REPO>/`: [Vite static deployment guide](https://vite.dev/guide/static-deploy.html).
- GitHub Pages custom workflows build static files, upload a Pages artifact, and deploy it with the Pages actions: [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
- Tesseract.js supports local `workerPath`, `corePath`, and `langPath` values, which are needed to keep OCR runtime files self-hosted: [Tesseract.js local installation](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md).
- Tesseract's language files include Indonesian `ind` and English `eng`; the fast model set is intended for everyday OCR: [Tesseract language data](https://tesseract-ocr.github.io/tessdoc/Data-Files.html).
- `idb` offers a typed Promise-based wrapper around browser IndexedDB: [idb README](https://github.com/jakearchibald/idb).

## Plan notes

- The workspace currently contains no application code and is not a Git repository. The plan creates the app and deploy workflow; a live GitHub Pages URL becomes available after the files are pushed to a GitHub repository and Pages is enabled there.
- No separate plans are needed: transaction entry, local receipt OCR, and static deployment are parts of this one integrated website.
