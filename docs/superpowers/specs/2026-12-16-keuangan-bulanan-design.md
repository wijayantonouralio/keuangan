# Rancangan Website Catatan Keuangan Bulanan

Tanggal: 2026-12-16

## Tujuan

Website pribadi yang membantu pengguna mencatat pemasukan dan pengeluaran, lalu memahami arus uang per bulan dengan cepat. Pengguna ingin catatan bulanan yang mudah dipakai; data rupiah tetap berada di browser yang digunakan.

## Sasaran

- Tambah transaksi pemasukan atau pengeluaran dengan tanggal, jumlah rupiah, kategori, dan kolom toko/penyedia serta catatan yang opsional.
- Tambah transaksi pengeluaran dari foto struk atau tagihan, dengan pembacaan otomatis tanggal, nama toko/penyedia, dan total.
- Lihat total pemasukan, total pengeluaran, dan selisih bersih untuk bulan terpilih.
- Tinjau transaksi dalam bulan tersebut, urut dari tanggal terbaru, dan ubah atau hapus transaksi.
- Simpan foto struk/tagihan secara lokal bersama transaksi dan buka kembali dari detail transaksi.
- Berpindah antarbulan tanpa kehilangan catatan yang sudah disimpan.
- Gunakan halaman dari layar ponsel maupun desktop.
- Simpan data secara lokal di browser tanpa akun atau koneksi internet setelah halaman dimuat.
- Deploy sebagai situs statis di GitHub Pages dan buka dengan benar dari alamat proyek.

## Bukan sasaran versi pertama

- Login, banyak pengguna, atau sinkronisasi antarperangkat.
- Backend atau layanan server yang diperlukan agar fitur utama berjalan.
- Koneksi ke bank atau impor transaksi otomatis.
- Pengiriman foto ke layanan OCR cloud.
- Pembacaan daftar setiap barang/jasa pada struk; satu foto membuat satu transaksi berdasarkan total akhir.
- Penganggaran, target tabungan, utang, atau aset.
- Grafik dan laporan ekspor.
- Aplikasi native untuk ponsel.

## Batasan dan keputusan

- Satu pengguna mengelola catatan pada satu profil browser/perangkat.
- Penyimpanan menggunakan kemampuan lokal browser. Menghapus data browser dapat menghapus catatan.
- Foto struk/tagihan dan hasil pembacaannya tetap di browser/perangkat yang digunakan; foto tidak dikirim ke server.
- Website harus dapat dibangun menjadi berkas statis untuk GitHub Pages. Semua aset dan navigasi harus tetap bekerja ketika situs berada di jalur proyek, misalnya `/nama-repo/`, bukan hanya di root domain.
- Penerbitan ke GitHub Pages menggunakan GitHub Actions untuk membangun dan menerbitkan berkas statis.
- Mata uang menggunakan rupiah; nilai transaksi berupa bilangan positif dalam rupiah.
- Kategori awal disediakan untuk pemasukan dan pengeluaran. OCR tidak menebak kategori; transaksi dari foto otomatis memakai “Lainnya”, yang dapat diubah pengguna. Pengelolaan kategori khusus belum menjadi kebutuhan versi pertama.
- Transaksi memakai tanggal kalender tanpa jam. Tanggal lokal yang dipilih menentukan bulan transaksi; konversi zona waktu tidak boleh memindahkan transaksi ke tanggal atau bulan lain.
- Catatan bersifat opsional.

## Pendekatan yang dipertimbangkan

1. **Situs statis dengan OCR lokal di browser (dipilih):** pencatatan, pembacaan foto, dan ringkasan berjalan di browser, dengan transaksi serta foto disimpan lokal. Situs dapat dibangun dan diterbitkan di GitHub Pages tanpa backend. Ini sesuai keputusan awal untuk menyimpan data di browser dan tidak mengirim foto ke server. Pengenalan teks dapat keliru atau gagal pada foto yang buram, jadi hasil perlu diperiksa. Data dan foto tidak otomatis tersedia di perangkat lain.
2. **Aplikasi dengan akun, penyimpanan cloud, dan OCR server:** transaksi disimpan di server dan dapat dibuka dari berbagai perangkat. Layanan OCR server dapat memberi hasil yang lebih baik untuk format yang beragam, tetapi foto dikirim ke layanan luar serta memerlukan backend dan akun. GitHub Pages tidak menjalankan backend aplikasi, jadi pendekatan ini memerlukan layanan hosting tambahan dan tidak dipilih.

Pengguna menyetujui rancangan awal dengan penyimpanan di browser. Karena itu, versi pertama menggunakan pendekatan lokal. Jika sinkronisasi antarperangkat diperlukan sejak awal, rancangan ini perlu diubah sebelum pembangunan.

## Hosting

- Hasil build harus berisi berkas statis yang dapat dilayani GitHub Pages; fitur pencatatan, OCR, dan penyimpanan tidak boleh bergantung pada fungsi server.
- Aset dan navigasi harus berfungsi dari jalur proyek GitHub Pages (`/<nama-repo>/`). Hindari asumsi semua URL dimulai dari root `/`.
- Sertakan workflow GitHub Actions untuk membangun dan menerbitkan situs ke GitHub Pages.
- Website versi pertama berupa satu halaman aplikasi, sehingga URL langsung dan refresh tidak bergantung pada konfigurasi fallback server.

## Perilaku produk

### Ringkasan bulanan

- Bulan berjalan dipilih saat halaman pertama dibuka.
- Pengguna dapat memilih bulan sebelumnya atau berikutnya.
- Tampilkan total pemasukan, total pengeluaran, dan saldo bersih (pemasukan dikurangi pengeluaran) dari transaksi pada bulan terpilih.
- Tampilkan daftar transaksi bulan itu dengan tanggal, jenis, kategori, jumlah, dan catatan jika ada.
- Jika belum ada transaksi, tampilkan keadaan kosong yang mengarahkan pengguna untuk menambah transaksi.

### Tambah dan ubah transaksi

- Formulir meminta jenis transaksi, jumlah, tanggal, dan kategori; toko/penyedia dan catatan opsional.
- Jumlah harus lebih besar dari nol. Formulir tidak disimpan jika jumlah atau tanggal tidak valid atau kategori belum dipilih.
- Pengguna dapat mengubah atau menghapus transaksi dari daftar.
- Setelah perubahan, ringkasan dan daftar langsung mencerminkan data terbaru.

### Tambah pengeluaran dari foto

- Pengguna mengambil atau memilih satu foto struk/tagihan dari perangkat. Satu foto menghasilkan satu transaksi pengeluaran berdasarkan total akhir yang tertera; rincian tiap barang/jasa tidak dibuat menjadi transaksi terpisah.
- OCR berjalan di browser. Aplikasi mencoba membaca tanggal, nama toko/penyedia, dan total akhir. Foto tidak dikirim ke server.
- Sebelum disimpan, tampilkan tanggal, nama toko/penyedia, total, dan kategori untuk diperiksa. Nama toko/penyedia disimpan di kolomnya sendiri dan dapat diedit. Tanggal dan total dapat diedit; pengguna mengonfirmasi untuk membuat transaksi. Kategori otomatis diisi “Lainnya” dan dapat diubah; OCR tidak mencoba mengklasifikasikannya.
- Jika tanggal atau total tidak terbaca, biarkan kolom tersebut kosong dan dapat diisi manual. Tanggal yang valid dan total positif wajib diisi sebelum transaksi dapat disimpan; nama toko/penyedia tetap opsional.
- Simpan foto lokal bersama transaksi supaya bisa dibuka kembali. Penghapusan transaksi juga menghapus lampiran fotonya. Pengguna tetap dapat mencatat transaksi dengan formulir biasa tanpa foto.

### Data

Satu transaksi memuat ID, jenis (`pemasukan` atau `pengeluaran`), jumlah rupiah bilangan bulat positif, tanggal kalender, kategori, toko/penyedia opsional, catatan opsional, dan lampiran foto opsional. Data transaksi dan foto disimpan di browser dan dimuat lagi saat website dibuka. Simpan foto dengan penyimpanan browser yang mendukung berkas gambar, seperti IndexedDB. Semua perhitungan bulanan menggunakan tanggal transaksi dan jenisnya.

## Yang diputuskan oleh pembuat

- Teknologi frontend dan bentuk penyimpanan lokal yang cocok dengan keadaan workspace.
- Pilihan kategori awal yang wajar dan format rupiah yang mudah dibaca.
- Library OCR lokal dan batasan format/ukuran gambar yang cocok untuk browser serta perangkat sasaran.
- Rincian visual seperti warna, ikon, dan susunan kontrol, dengan prioritas pada keterbacaan dan kemudahan di ponsel.
- Pesan validasi dan konfirmasi penghapusan yang jelas.
