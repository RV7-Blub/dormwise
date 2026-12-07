# DormWise Web

Versi web dari **DormWise**, aplikasi konsol C untuk **manajemen keuangan bulanan anak kos**: mencatat pengeluaran, memantau anggaran, mengelola stok kebutuhan, dan membuat laporan statistik.

**Coba langsung:** https://rv7-blub.github.io/proyek-baru/

Dibuat dengan React, TypeScript, Tailwind CSS v4, dan Motion. Struktur folder mengikuti shadcn (`src/components/ui`). Tampilannya diadaptasi dari dashboard gratis "Corbel" karya Code and Chill.

## Menjalankan

```bash
npm install
npm run dev      # buka http://localhost:5173
npm run build    # hasil produksi di folder dist/
```

Butuh Node.js 20 atau lebih baru.

Setiap push ke `main` otomatis dibangun dan diterbitkan ke GitHub Pages lewat `.github/workflows/deploy.yml`.

## Halaman

| Halaman | Isi | Menu di versi C |
|---------|-----|-----------------|
| Ringkasan | Angka utama, gauge pemakaian anggaran, grafik per bulan, kalender harian, donat kategori, barang terfavorit, statistik, **impor file** (cadangan `.json` atau katalog `.xlsx`/`.tsv`) | 6, 7, 8 |
| Pengeluaran | Riwayat per bulan atau semua bulan, filter kategori, pencarian, hapus transaksi | 3, 5 |
| Stok | Tambah, ubah, hapus, cari (biner per kode, linear per kata kunci), urutkan, catat pemakaian | 2, 4 |
| Belanja | Daftar belanja dengan perkiraan biaya vs sisa anggaran, isi otomatis dari stok menipis, beli dari daftar | 10 |
| Pengaturan | Anggaran bulanan, bulan aktif, nama, **bahasa (Indonesia/English)**, tema terang/gelap, 4 palet warna, **ekspor** (cadangan `.json`, pengeluaran `.csv`, katalog `.tsv`), kelola data | 1, 9 |

## Fitur dari versi C yang dipertahankan

- **Peringatan anggaran**: kuning saat pengeluaran mencapai 90%, merah saat melewati 100%, plus pratinjau persentase sebelum transaksi disimpan.
- **Peringatan stok minimum**: status Menipis/Habis, saran jumlah beli, dan perkiraan biaya.
- **Validasi input**: kode duplikat, angka negatif, input kosong, format salah (`seribu`, `12.500`, kode berspasi, file dipisah koma).
- **Muat katalog TSV**: baris yang salah dilewati beserta alasannya, lalu pilih *Gabungkan* atau *Ganti semua*. Contoh file (warung kos, minimarket, data salah) sudah tersedia di aplikasi.
- **Pencarian biner** berdasarkan kode (katalog selalu urut menurut kode), dan pencarian linear berdasarkan kata kunci.

## Bahasa (Indonesia / English)

Tampilan tersedia dalam **bahasa Indonesia** dan **English**. Saat pertama dibuka, bahasanya mengikuti bahasa browser (browser berbahasa Indonesia/Melayu → Indonesia, selain itu → English). Bahasa bisa diganti kapan saja di **Pengaturan → Tampilan → Bahasa**, atau lewat tombol **ID / EN** di layar awal. Pilihan disimpan di `localStorage` (`dormwise:bahasa`).

Ikut menyesuaikan: semua teks, nama bulan & hari, format angka (`Rp 12.500` / `Rp 12,500`, `jt`/`rb` → `M`/`K`), label kategori bawaan, dan judul tab. Data yang kamu ketik sendiri (nama barang, keterangan, kategori buatan sendiri) tidak ikut diterjemahkan.

Cara kerjanya (`src/lib/i18n.ts`):

- Teks di kode tetap ditulis dalam bahasa Indonesia, dibungkus `t()`: `t("Simpan")`, `t("Sisa {uang}", { uang })`.
- Terjemahan Inggris ada di `src/lib/i18n-en.ts`, berupa kamus *teks Indonesia → teks Inggris*. Bentuk jamak (`1 item` / `2 items`) ditulis sebagai fungsi.
- Teks yang belum ada di kamus tetap tampil dalam bahasa Indonesia, dan muncul peringatan `[i18n]` di konsol saat `npm run dev`.
- Menambah bahasa lain: salin `i18n-en.ts`, terjemahkan nilainya, lalu daftarkan di `KAMUS` dan `BAHASA_OPSI`.

## Penyimpanan data

Data disimpan otomatis di `localStorage` browser dan tidak dikirim ke server mana pun. Gunakan **Pengaturan → Ekspor → Cadangan lengkap** untuk menyimpan file `.json`, dan **Ringkasan → Impor file** untuk memuatnya lagi.

Saat pertama dibuka, aplikasi berisi data contoh 12 bulan supaya grafik langsung terisi. Hapus lewat **Pengaturan → Hapus semua data**.

## Struktur

```
src/
├── lib/dormwise.ts                  ← logika inti: validasi, statistik, TSV, data contoh
├── lib/i18n.ts, lib/i18n-en.ts      ← ganti bahasa + kamus bahasa Inggris
├── hooks/use-dormwise.ts            ← state + simpan otomatis
└── components/ui/
    ├── dormwise-dashboard.tsx       ← kerangka aplikasi (navigasi, dok, notifikasi)
    └── dormwise/                    ← halaman-halaman dan komponen kecil
```
