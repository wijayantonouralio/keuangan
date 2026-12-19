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

Data lama tetap terbuka setelah pembaruan: transaksi yang belum punya akun otomatis masuk ke akun default "Kas", dan database naik ke versi 4 untuk menyimpan anggaran bulanan.

## Anggaran

Anggaran disimpan per bulan dan per kategori pengeluaran. Isi atau ubah lewat "Atur anggaran"/"Ubah anggaran". Kategori tanpa anggaran tapi masih ada pengeluaran ditandai "Belum dianggarkan", sedangkan kategori yang pemakaiannya mencapai 80% anggaran ditandai "Perhatian" dan melewati anggaran ditandai "Melebihi".

## Laporan dan cadangan

Menu "Laporan" menampilkan rincian pemasukan dan pengeluaran per kategori beserta tren tiga bulan terakhir. Bagian "Backup data" mengunduh semua data (termasuk foto struk) sebagai JSON dan mengimpor cadangan dengan menggantikan data yang ada. Impor meminta konfirmasi lebih dulu karena data lama akan tertimpa.

## Terbitkan di GitHub Pages

1. Buat repo GitHub dan dorong branch default dari proyek ini.
2. Buka **Settings → Pages** di repo tersebut.
3. Atur **Build and deployment → Source** ke **GitHub Actions**.
4. Setiap push ke branch default akan membangun dan menerbitkan situs. Hasil build menyesuaikan jalur repo, misalnya `https://<user>.github.io/<repo>/`.

Workflow ada di `.github/workflows/deploy-pages.yml`. Situs ini tidak memerlukan backend.
