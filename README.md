# Catatan Keuangan

Aplikasi web pribadi untuk mencatat pemasukan dan pengeluaran bulanan. Setiap transaksi menyatu dengan akun (kas, bank, e-wallet, atau tabungan), dan transfer antar akun hanya memindahkan saldo, bukan pengeluaran. Data transaksi dan foto struk disimpan di browser.

## Jalankan secara lokal

```bash
npm ci
npm run dev
```

## Uji dan build

```bash
npm test
npm run typecheck
npm run build
```

Data lama tetap terbuka setelah pembaruan: transaksi yang belum punya akun otomatis masuk ke akun default "Kas".

## Terbitkan di GitHub Pages

1. Buat repo GitHub dan dorong branch default dari proyek ini.
2. Buka **Settings → Pages** di repo tersebut.
3. Atur **Build and deployment → Source** ke **GitHub Actions**.
4. Setiap push ke branch default akan membangun dan menerbitkan situs. Hasil build menyesuaikan jalur repo, misalnya `https://<user>.github.io/<repo>/`.

Workflow ada di `.github/workflows/deploy-pages.yml`. Situs ini tidak memerlukan backend.
