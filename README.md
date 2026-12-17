# Umrah One — Kalkulator HPP & Harga Jual

Aplikasi statis HTML, CSS dan JavaScript. Versi ini mencakup vaksin meningitis Rp305.000 dan vaksin polio Rp250.000 sebagai anggaran awal per jamaah. Seluruh nilai dapat diubah dalam aplikasi.

## Deploy ke Vercel melalui GitHub
1. Ekstrak ZIP ini. Buat repository GitHub baru (disarankan private).
2. Unggah semua isi folder hasil ekstraksi ke root repository. Pastikan vercel.json dan folder public berada di root.
3. Masuk https://vercel.com/new, import repository.
4. Framework Preset: Other. Build Command: kosong, Output Directory: public (sudah ada di vercel.json).
5. Klik Deploy. Tidak perlu environment variable, API key, database atau instalasi dependensi.

## Jalankan lokal
Buka public/index.html melalui browser, atau dari root jalankan:
```sh
python -m http.server 8000 --directory public
```
Kemudian buka http://localhost:8000.

## Alternatif Vercel CLI
Dari folder root, jika Node.js tersedia, jalankan `npx vercel`, ikuti penyiapan proyek, kemudian `npx vercel --prod`.

## Catatan
- Data simulasi disimpan di localStorage browser, bukan di server. Data pada domain ChatGPT Sites tidak otomatis ikut berpindah ke domain Vercel.
- Tidak ada login pada aplikasi ini. Repository private tidak otomatis membuat situs hasil deployment private. Atur Deployment Protection pada Vercel jika ingin membatasi akses ke data tarif internal.
- Harga awal hotel, visa dan vaksin merupakan estimasi perencanaan, bukan kontrak. Konfirmasi biaya dan satuan sebelum publikasi harga jual.
- Pengujian logika awal: 39 jamaah dan 1 TL, HPP Rp33.470.585/pax, rekomendasi Quad Rp36.400.000 pada target margin 7%.
- Laporan CSV tersedia melalui aplikasi.
