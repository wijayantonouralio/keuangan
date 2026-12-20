# Catatan Keuangan

Aplikasi web pribadi untuk mencatat pemasukan dan pengeluaran bulanan. Setiap transaksi menyatu dengan akun (kas, bank, e-wallet, atau tabungan), dan transfer antar akun hanya memindahkan saldo, bukan pengeluaran. Data transaksi dan foto struk disimpan di browser.

## Tampilan

Antarmuka memakai nuansa kertas hangat, huruf serif untuk judul, dan Atkinson Hyperlegible untuk teks agar nyaman dibaca. Hijau tua dipakai untuk tindakan utama dan pemasukan; merah bata untuk pengeluaran dan anggaran yang melebihi. Tampilan sengaja tidak memakai kartu seragam atau gradien tebal, supaya data tetap mudah ditapak dan tidak melelahkan dilihat.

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

Data lama tetap terbuka setelah pembaruan: transaksi yang belum punya akun otomatis masuk ke akun default "Kas", dan database naik ke versi 5 untuk menyimpan rencana transaksi berulang.

## Transaksi berulang

Menu "Berulang" membuat rencana pemasukan atau pengeluaran yang berulang setiap bulan. Isi jenis, jumlah, kategori, akun, tanggal (1–31), tanggal mulai, dan tanggal selesai opsional. Tanggal yang tidak ada di bulan, seperti 31 Februari, otomatis memakai tanggal terakhir bulan.

Saat aplikasi dibuka, rencana untuk masa lalu dan bulan ini dibuat otomatis dan masuk sebagai transaksi biasa; transaksi ini juga terhitung di anggaran. Bulan depan dan seterusnya ditampilkan sebagai proyeksi sampai transaksinya terjadi, sehingga saldo tidak ikut naik atau turun sebelum uang benar-benar masuk/keluar. Hapus rencana untuk menghentikan transaksi masa depan; transaksi yang sudah tercatat tetap ada. Mengubah rencana tidak mengubah transaksi yang sudah tercatat.

## Riwayat transaksi

Daftar transaksi punya pencarian dan filter. Kata kunci mencocokkan kategori, catatan, merchant, nama akun, dan tanggal; filter bisa dipersempit berdasarkan jenis pemasukan/pengeluaran dan akun. Tombol Reset mengembalikan daftar ke semua transaksi bulan itu.

## Anggaran

Anggaran disimpan per bulan dan per kategori pengeluaran. Isi atau ubah lewat "Atur anggaran"/"Ubah anggaran". Kategori tanpa anggaran tapi masih ada pengeluaran ditandai "Belum dianggarkan", sedangkan kategori yang pemakaiannya mencapai 80% anggaran ditandai "Perhatian" dan melewati anggaran ditandai "Melebihi".

## Laporan dan cadangan

Menu "Laporan" menampilkan rincian pemasukan dan pengeluaran per kategori beserta tren tiga bulan terakhir, plus proyeksi transaksi berulang untuk bulan yang dipilih. Bagian "Backup data" mengunduh semua data (termasuk foto struk dan rencana berulang) sebagai JSON dan mengimpor cadangan dengan menggantikan data yang ada. Impor meminta konfirmasi lebih dulu karena data lama akan tertimpa.

## PWA dan offline

Aplikasi didukung PWA: build produksi memasang manifest dan service worker, sehingga bisa dipasang ke layar utama dan tetap membuka shell aplikasinya saat jaringan mati. Di Chrome/Edge pilih “Pasang aplikasi” di header; di iPhone tekan “Cara pasang” dan ikuti Share → Tambahkan ke Layar Utama. Aset OCR ikut dicache setelah pertama kali dipakai. Server dev tidak mendaftarkan service worker; untuk menguji, jalankan `npm run build` lalu `npm run preview`.

Data tetap disimpan di browser. Memunculkan ulang atau menghapus data browser bisa menghapus catatan, jadi jalankan cadangan JSON secara rutin.

## Terbitkan di GitHub Pages

1. Buat repo GitHub dan dorong branch default dari proyek ini.
2. Buka **Settings → Pages** di repo tersebut.
3. Atur **Build and deployment → Source** ke **GitHub Actions**.
4. Setiap push ke branch default akan membangun dan menerbitkan situs. Hasil build menyesuaikan jalur repo, misalnya `https://<user>.github.io/<repo>/`.

Workflow ada di `.github/workflows/deploy-pages.yml`. Situs ini tidak memerlukan backend.

Catatan: GitHub Pages gratis untuk repository publik; repository private butuh paket GitHub yang mendukung Pages. Untuk repo biasa (bukan `<user>.github.io`), situs berjalan di subfolder `<repo>/`, dan build otomatis memakai base path itu. Untuk repo `<user>.github.io`, situs di root. Jalan pertama kali: pastikan Source sudah **GitHub Actions**, lalu cek tab **Actions** sampai job deploy selesai. Data aplikasi tetap disimpan di browser, bukan di GitHub Pages.
