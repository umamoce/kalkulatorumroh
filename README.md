# Kalkulator HPP & Harga Jual Umroh — Universal

Aplikasi statis HTML, CSS, dan JavaScript untuk berbagai travel, maskapai, hotel, dan paket umroh. Nama travel, nama paket, maskapai utama, tanggal perjalanan, hotel, dan semua nama komponen biaya dapat disesuaikan. Jadwal penerbangan mendukung banyak segmen, masing-masing dengan maskapai, nomor penerbangan, rute, tanggal dan jam keberangkatan/kedatangan. Jadwal juga tercakup di laporan cetak dan CSV.

## Deploy atau update Vercel
1. Ekstrak ZIP ini. Buat repository GitHub atau gunakan repository yang telah menampung versi sebelumnya.
2. Salin seluruh isi ZIP ke root repository, mengganti file versi lama. Pastikan vercel.json dan folder public berada di root.
3. Jika baru, buka https://vercel.com/new dan import repository. Jika sudah terhubung ke Vercel, commit dan push perubahan untuk memicu deployment baru.
4. Framework Preset: Other. Build Command: kosong; Output Directory: public (sudah diatur di vercel.json).
5. Tidak membutuhkan environment variable, API key, database, atau instalasi dependensi.

## Uji lokal
Buka public/index.html melalui browser, atau jalankan:
```sh
python -m http.server 8000 --directory public
```
Buka http://localhost:8000.

## Penggunaan
- Isi identitas paket dan nama hotel. Tambahkan segmen penerbangan sesuai jadwal; waktu yang dimasukkan adalah waktu lokal bandara. Jadwal bersifat manual dan tidak menghitung harga tiket maupun durasi hotel secara otomatis.
- Masukkan jumlah jamaah per tipe kamar, tarif tiket, hotel, kurs, biaya petugas dan biaya operasional. Semua nama dan biaya dapat diganti, ditambah, atau dihapus.
- Harga rekomendasi memperhitungkan cadangan biaya, saving, dan target margin terhadap omzet.
- Seluruh angka bawaan adalah contoh anggaran yang dapat diubah (termasuk vaksin), bukan penawaran dari pemasok.
- Data tersimpan di localStorage. Pada origin/browser yang sama, versi ini mempertahankan data versi terdahulu, menetralkan label biaya bawaan tertentu, dan memigrasikan jadwal paket asli jika maskapai/tanggal lama masih cocok. Klik Reset data untuk kembali ke template netral (menghapus simulasi lokal saat dikonfirmasi).
- Data tidak otomatis berpindah antar perangkat atau domain. Tidak ada login atau database terpusat. Aktifkan proteksi deployment di Vercel jika diperlukan untuk tarif internal.

## Cetak laporan A4
Pilih **Pratinjau & cetak** pada bagian Laporan proyeksi grup. Aplikasi membuat dokumen laporan tersendiri dari data terbaru: identitas, jadwal, hotel, strategi harga, proyeksi finansial dan seluruh rincian biaya. Pilih **Cetak / Simpan PDF** di pratinjau. Gunakan kertas A4, skala 100% (atau default), dan nonaktifkan header/footer bawaan browser agar hasil lebih bersih. Rincian biaya dimulai di halaman berikutnya; tabel panjang dapat melanjutkan ke halaman tambahan. Navigasi, form, tombol, dan dashboard tidak dicetak.

## Analisis biaya & AI (baru)
Bagian **Analis biaya & AI** memiliki dua mode.
- **Analisis lokal gratis:** audit berbasis aturan, bukan model generatif. Mengklasifikasikan tiap komponen (inti, cek/negosiasi, terpisah bersyarat, opsional bersyarat, belum dikenal); menampilkan prioritas biaya dan indikasi duplikasi yang perlu diperiksa. Simulasi contoh memakai angka hipotesis, bukan hasil negosiasi.
- Atur potongan tiket/hotel dan persentase komponen yang memenuhi syarat. Pengalihan biaya di luar paket dilaporkan terpisah; dokumen kesehatan dan kewajiban tetap dipenuhi. Simulasi tidak mengubah HPP asli dan kembali ke nol jika data paket berubah. Masukkan target harga Quad untuk melihat selisih.
- Benchmark adalah snapshot penawaran publik 22 Desember 2026: sumber ditautkan di aplikasi. Termasuk penawaran historis yang bukan ketersediaan saat ini. Bukan HPP pesaing, tidak otomatis refresh, bukan paket identik dengan Syawal 2027.

### Mengaktifkan AI generatif opsional di Vercel
Kalkulator tetap berfungsi tanpa konfigurasi ini. API AI memakai kuota berbayar sesuai tarif penyedia, berbeda dengan langganan ChatGPT.
1. Di Vercel Project Settings > Environment Variables, tambahkan `OPENAI_API_KEY` (buat dari akun API OpenAI dengan billing aktif), dan `AI_ACCESS_CODE` (kode rahasia internal acak minimal 16 karakter; gunakan 32+ karakter). Jangan masukkan ke GitHub, HTML atau bagikan ke publik. Atur `OPENAI_MODEL` bila model default `gpt-6-luna` tidak tersedia di akun.
2. Redeploy. Fungsi Node.js `/api/analyze` menggunakan API key hanya di server. Fitur dinonaktifkan bila variabel tidak lengkap; tidak menyimpan kode akses di browser. Input dan output dibatasi; API tidak menerima panggilan tanpa kode yang benar.
3. Untuk penggunaan internal, aktifkan Deployment Protection jika tersedia, batasi akses, serta tetapkan budget/alert dan rate limit pada penyedia API. Kode akses bukan pengganti autentikasi multi-user maupun rate limit terdistribusi.
4. Klik **Analisis dengan AI**, berikan kode dan konfirmasi. Ringkasan biaya (termasuk nama komponen dan tarif), asumsi dan benchmark dikirim ke OpenAI API dengan `store:false`; jangan memasukkan informasi pribadi atau rahasia yang tidak boleh dikirim. Hasil naratif tidak mengubah data. Analisis model dapat keliru dan perlu pemeriksaan manusia.
5. Jika tidak ingin biaya API atau pengiriman data, jangan aktifkan variabel; gunakan mode lokal. Tidak ada API yang dipanggil otomatis.
 
Referensi teknis: https://vercel.com/docs/functions/runtimes/node-js dan https://developers.openai.com/api/reference/resources/responses/methods/create.
