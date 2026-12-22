# DormWise Web

Versi web dari **DormWise**, aplikasi konsol C untuk **manajemen keuangan bulanan anak kos**: mencatat pengeluaran, memantau anggaran, mengelola stok kebutuhan, dan membuat laporan statistik.

**Coba langsung:** https://rv7-blub.github.io/dormwise/

Dibuat dengan React, TypeScript, Tailwind CSS v4, dan Motion. Struktur folder mengikuti shadcn (`src/components/ui`). Tampilannya diadaptasi dari dashboard gratis "Corbel" karya Code and Chill.

## Masalah yang diselesaikan

Uang bulanan anak kos sering habis sebelum akhir bulan tanpa jelas larinya ke mana. DormWise membantu
mengatasi masalah-masalah ini:

| Masalah | Cara DormWise menyelesaikannya |
|---|---|
| Uang habis di tengah bulan tanpa terasa | Anggaran bulanan dengan peringatan kuning di 90% dan merah saat terlampaui, plus pratinjau sisa anggaran sebelum transaksi disimpan |
| Tidak tahu sebenarnya uang masih sisa berapa | Catat pemasukan (kiriman orang tua, beasiswa, kerja paruh waktu), lalu kartu **Arus kas** menghitung pemasukan − pengeluaran bulan ini |
| Lupa bayar kos, wifi, atau iuran | **Tagihan rutin** bulanan/mingguan: diingatkan saat jatuh tempo (di Ringkasan dan lonceng), tinggal tekan *Sudah bayar* (otomatis tercatat sebagai pengeluaran) atau *Lewati*, plus sisa tagihan sampai akhir bulan |
| Satu kategori (misalnya jajan) diam-diam menghabiskan anggaran | **Anggaran per kategori**: batas bulanan tiap kategori dengan saran dari rata-rata 3 bulan, bar terpakai vs batas, perkiraan akhir bulan, dan peringatan di 90% / lewat batas |
| Susah menabung untuk barang impian | **Target tabungan** dengan tenggat: hitungan perlu per bulan/minggu/hari, laju setoran, perkiraan tanggal tercapai, dan cek realistis dibanding rata-rata sisa uang 3 bulan terakhir |
| Lupa siapa yang belum bayar patungan | **Utang & patungan**: catat utang-piutang dengan tenggat, bagi rata patungan, cicil atau tandai **Lunas**, dan lonceng saat tenggat tiba |
| Tidak tahu uang paling banyak habis untuk apa | Grafik per bulan, kalender harian, dan donat per kategori di halaman Ringkasan |
| Kehabisan mi, sabun, atau galon di saat tidak terduga | Stok barang dengan batas minimum, status Menipis/Habis, dan saran jumlah beli |
| Belanja berlebihan atau lupa barang yang perlu dibeli | Daftar belanja yang terisi otomatis dari stok menipis, lengkap dengan perkiraan biaya dibanding sisa anggaran |
| Malas mencatat karena ribet | Catat pengeluaran cukup beberapa ketukan, dan barang dari katalog bisa langsung dipilih |
| Takut data pribadi tersebar | Data hanya tersimpan di browser sendiri, tidak dikirim ke server mana pun, dan bisa dicadangkan ke file |

## Panduan singkat pemakaian

1. **Buka aplikasinya** di https://rv7-blub.github.io/dormwise/. Saat pertama dibuka, isi nama panggilan
   (boleh dikosongkan), lalu pilih **Muat data dari file** kalau sudah punya cadangan atau katalog Excel,
   atau **Biarkan saja** untuk mulai dari kosong.
2. **Atur anggaran**: buka **Pengaturan** → **Anggaran bulanan**, isi uang bulananmu. Mau lebih rinci? Tekan
   **Atur batas** di bagian *Anggaran per kategori* untuk membatasi tiap kategori (misalnya Makan, Transportasi).
3. **Isi stok barang**: di halaman **Stok**, tekan **Tambah barang**, isi kode, nama, harga, stok sekarang,
   dan stok minimum. Biar tidak mulai dari nol, pakai **Pengaturan** → **Muat data contoh** → **Template stok**
   (pilih *Dasar anak kos*, *Suka masak sendiri*, atau *Praktis tanpa dapur*), lalu sesuaikan harga dan stoknya.
4. **Catat setiap pengeluaran**: tekan **Catat pengeluaran**, pilih barang dari katalog atau
   **Pengeluaran lain** (makan, ojek, dan lain-lain), isi nominalnya, lalu **Simpan**.
   Salah ketik? Buka transaksinya di **Pengeluaran**, lalu tekan **Ubah**.
   Dapat kiriman atau gaji? Tekan **Catat pemasukan** di kartu **Arus kas** (Ringkasan).
   Lagi menabung? Buat **Target baru** di kartu **Target tabungan**, lalu tekan **Setor** tiap menyisihkan uang.
   Bayar galon bareng teman? Tekan **Patungan** di kartu **Utang & patungan**; bagianmu masuk pengeluaran, bagian teman jadi piutang.
   Punya tagihan tetap (kos, wifi, iuran)? Tambahkan di kartu **Tagihan rutin**; saat jatuh tempo tinggal tekan **Sudah bayar**.
5. **Saat memakai barang**: di **Stok**, tekan **Pakai 1** supaya stoknya berkurang. Barang yang menipis
   akan diberi tanda.
6. **Sebelum belanja**: buka **Belanja** → **Isi dari stok menipis**, cek perkiraan biayanya, lalu beli dari
   daftar.
7. **Pantau keuangan**: halaman **Ringkasan** menampilkan sisa anggaran, grafik, dan statistik pengeluaran.
8. **Jangan lupa cadangkan**: **Pengaturan** → **Ekspor** → **Cadangan lengkap**, terutama sebelum ganti HP
   atau menghapus data browser.

Mau mencoba dulu tanpa mengisi apa-apa? Buka **Pengaturan** → **Muat data contoh** → **Data demo** untuk melihat
aplikasinya terisi data 12 bulan.

## Menjalankan

```bash
npm install
npm run dev      # buka http://localhost:5173
npm run build    # hasil produksi di folder dist/
```

Butuh Node.js 20 atau lebih baru.

Setiap push ke `main` otomatis dibangun dan diterbitkan ke GitHub Pages lewat `.github/workflows/deploy.yml`.

## Versi desktop (Windows)

Versi desktop ada di folder terpisah, [`desktop/`](desktop), dengan `package.json` sendiri. Web di folder
akar tidak memakai Electron sama sekali. Saat dibangun, `desktop/` memanggil build web lalu membungkus hasilnya
(`desktop/web/`) jadi aplikasi Windows memakai [Electron](https://www.electronjs.org/). Semua fitur web ikut,
dan bisa dipakai tanpa internet (font ikut dibundel).

```bash
cd desktop
npm install
npm start      # build web lalu buka jendela DormWise
npm run dist   # buat installer di desktop/release/
```

(`npm install` di folder akar juga harus sudah dijalankan, karena build web memakai dependensinya.)

Hasil `npm run dist` (folder `desktop/release/`):

| File | Keterangan |
|---|---|
| `DormWise-Setup-<versi>.exe` | Installer: pilih folder, buat shortcut desktop & Start Menu, ada uninstaller |
| `DormWise-Portable-<versi>.exe` | Tanpa install, langsung jalan (misalnya dari flashdisk) |

Bedanya dengan versi web:

- Data disimpan di `%APPDATA%\DormWise`, bukan di browser, jadi tidak ikut hilang saat membersihkan data browser.
  Data web dan desktop terpisah; pindahkan lewat **Ekspor → Cadangan lengkap (.json)** lalu **Impor file**.
- **Cadangan otomatis** (nyala dari awal, bisa dimatikan di **Pengaturan → Data**): data disalin ke
  `Dokumen\DormWise\Cadangan\dormwise-cadangan-<tanggal>.json` saat aplikasi ditutup dan tiap 10 menit kalau ada
  perubahan. Satu file per hari, disimpan 7 hari terakhir. Ada juga tombol *Cadangkan sekarang* dan *Buka folder*.
  Formatnya sama dengan *Cadangan lengkap (.json)*, jadi dipulihkan lewat **Impor file** di Ringkasan.
  Kode: `desktop/electron/cadangan.cjs`, `desktop/electron/preload.cjs`, `src/components/ui/dormwise/cadangan-desktop.tsx`
  (bagian ini hanya tampil kalau `window.dormwiseDesktop` ada, yaitu di aplikasi desktop).
- Ekspor membuka dialog *Simpan sebagai* (mulai dari folder Dokumen).
- Bahasa awal selalu Indonesia (bisa diganti di Pengaturan).
- Cuma satu jendela; membuka DormWise lagi memunculkan jendela yang sudah ada.
- Installer belum ditandatangani (code signing), jadi Windows SmartScreen bisa menampilkan
  "Windows protected your PC": klik **More info → Run anyway**.

## Halaman

| Halaman | Isi | Menu di versi C |
|---------|-----|-----------------|
| Ringkasan | Angka utama, **arus kas** (pemasukan, pengeluaran, sisa uang), **tagihan rutin** (jatuh tempo + sisa bulan ini), **target tabungan** (progres, kalkulasi, setor/ambil), **utang & patungan** (total harus dibayar dan belum kembali, cicil, lunas), **anggaran per kategori** (terpakai vs batas, perkiraan akhir bulan), gauge pemakaian anggaran, grafik per bulan, kalender harian, donat kategori, barang terfavorit, statistik, **impor file** (cadangan `.json` atau katalog `.xlsx`/`.tsv`) | 6, 7, 8 |
| Pengeluaran | Riwayat per bulan atau semua bulan, filter kategori, pencarian, ubah dan hapus transaksi. Tab **Pemasukan** untuk melihat, mengubah, dan menghapus pemasukan. Tab **Rutin** untuk mengelola tagihan rutin | 3, 5 |
| Stok | Tambah, ubah, hapus, cari (biner per kode, linear per kata kunci), urutkan, catat pemakaian | 2, 4 |
| Belanja | Daftar belanja dengan perkiraan biaya vs sisa anggaran, isi otomatis dari stok menipis, beli dari daftar | 10 |
| Pengaturan | Anggaran bulanan, **batas per kategori**, bulan aktif, nama, **bahasa (Indonesia/English)**, tema terang/gelap, 4 palet warna, **ekspor** (cadangan `.json`, pengeluaran `.csv`, pemasukan `.csv`, katalog `.tsv`), kelola data | 1, 9 |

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

Pemasukan disimpan di `pemasukan` dan tagihan rutin di `rutin` dalam file cadangan. Cadangan lama yang belum punya bagian ini tetap bisa dimuat (dianggap kosong). Target tabungan disimpan di `tabungan` (tiap target punya riwayat `setoran`; jumlah negatif = diambil) dan kalkulasinya ada di `src/lib/tabungan.ts`. Uang yang ditabung bulan ini mengurangi *Sisa uang* di Arus kas. Utang-piutang disimpan di `utang` (tiap catatan punya riwayat `bayar`) dan rumusnya ada di `src/lib/utang.ts`. Memberi pinjaman atau talangan mengurangi *Sisa uang* sampai teman membayar; meminjam menambahnya sampai dikembalikan. Pembayaran utang bukan pengeluaran. Batas per kategori disimpan di `pengaturan.anggaranKategori` dan statistiknya dihitung di `src/lib/anggaran-kategori.ts`. Jadwal tagihan rutin dihitung di `src/lib/rutin.ts`: setiap jadwal yang dicatat atau dilewati memajukan `terakhir`, jadi tidak ditagih dua kali.

Data disimpan otomatis di `localStorage` browser dan tidak dikirim ke server mana pun. Gunakan **Pengaturan → Ekspor → Cadangan lengkap** untuk menyimpan file `.json`, dan **Ringkasan → Impor file** untuk memuatnya lagi.

Saat pertama dibuka, muncul pop-up untuk memuat data dari file atau mulai dari kosong. Lewat **Pengaturan → Muat data contoh** ada dua pilihan: **Data demo** (katalog + 12 bulan transaksi & pemasukan, mengganti semua data) atau **Template stok** (3 katalog awal di `src/lib/template-stok.ts`, digabung atau mengganti katalog saja; transaksi, pemasukan, dan anggaran tidak diubah). Semua data bisa dihapus lewat **Pengaturan → Hapus semua data**.

- **Ganti bulan**: saat bulan kalender berganti, bulan aktif otomatis pindah ke bulan ini. Form catat pengeluaran selalu mulai dari tanggal hari ini.
- **Beberapa tab**: perubahan di satu tab langsung diikuti tab lain, jadi catatan tidak saling menimpa.
- **Data tidak terbaca**: salinan aslinya disimpan (`dormwise:data:rusak`) dan bisa diunduh dari layar awal atau **Pengaturan → Data**.

## Struktur

```
src/
├── lib/dormwise.ts                  ← logika inti: validasi, statistik, TSV, data contoh
├── lib/i18n.ts, lib/i18n-en.ts      ← ganti bahasa + kamus bahasa Inggris
├── hooks/use-dormwise.ts            ← state + simpan otomatis
└── components/ui/
    ├── dormwise-dashboard.tsx       ← kerangka aplikasi (navigasi, dok, notifikasi)
    └── dormwise/                    ← halaman-halaman dan komponen kecil
desktop/                             ← versi desktop Windows (Electron), package.json sendiri
├── electron/main.cjs                ← jendela aplikasi, menu, dialog simpan
├── electron/cadangan.cjs            ← cadangan otomatis ke Dokumen\DormWise\Cadangan
├── electron/preload.cjs             ← jembatan fitur desktop ke halaman web
└── build/icon.png                   ← ikon aplikasi
```
