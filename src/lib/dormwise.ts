/* =========================================================================
   DormWise: logika inti (tanpa UI). Diterjemahkan dari dormwise.c:
   anggaran + peringatan, stok minimum, statistik, validasi input,
   muat katalog TSV, pencarian biner, dan daftar belanja.
   ========================================================================= */
import { bahasaAktif, lokal, t } from "./i18n";

export type Tema = "light" | "dark";
export type Palet = "mono" | "pastel" | "ocean" | "sage";

export interface Barang {
  kode: string;
  nama: string;
  kategori: string;
  harga: number;
  stok: number;
  stokMin: number;
}

export interface Transaksi {
  id: string;
  /** YYYY-MM-DD */
  tanggal: string;
  /** Kosong untuk pengeluaran lain (makan, transport, listrik ...). */
  kode: string;
  nama: string;
  kategori: string;
  jumlah: number;
  hargaSatuan: number;
  total: number;
  keterangan: string;
}

export interface ItemBelanja {
  kode: string;
  jumlah: number;
  catatan: string;
}

/** Uang masuk: kiriman orang tua, beasiswa, gaji kerja paruh waktu ... */
export interface Pemasukan {
  id: string;
  /** YYYY-MM-DD */
  tanggal: string;
  sumber: string;
  jumlah: number;
  keterangan: string;
}

/** Pengeluaran rutin: tagihan yang berulang tiap bulan atau tiap minggu (kos, wifi, iuran ...). */
export interface Rutin {
  id: string;
  nama: string;
  kategori: string;
  nominal: number;
  frekuensi: "bulanan" | "mingguan";
  /** bulanan: tanggal 1–31 (bulan pendek memakai hari terakhirnya). mingguan: 0 = Senin … 6 = Minggu. */
  hari: number;
  /** YYYY-MM-DD: jadwal dihitung mulai tanggal ini. */
  mulai: string;
  /** YYYY-MM-DD jadwal terakhir yang sudah dicatat atau dilewati; "" = belum pernah. */
  terakhir: string;
  aktif: boolean;
}

/** Satu setoran ke target tabungan. jumlah negatif = uang diambil dari tabungan. */
export interface Setoran {
  id: string;
  /** YYYY-MM-DD */
  tanggal: string;
  jumlah: number;
  catatan: string;
  /** true = uang yang sudah terkumpul sebelum target dibuat: tidak mengurangi arus kas dan tidak dihitung sebagai laju. */
  awal?: boolean;
}

/** Target tabungan, misalnya laptop baru atau dana darurat. */
export interface TargetTabungan {
  id: string;
  nama: string;
  target: number;
  /** YYYY-MM-DD; "" = tanpa tenggat. */
  tenggat: string;
  /** YYYY-MM-DD saat target dibuat. */
  dibuat: string;
  setoran: Setoran[];
}

/** Satu pembayaran atau cicilan utang. */
export interface BayarUtang {
  id: string;
  /** YYYY-MM-DD */
  tanggal: string;
  jumlah: number;
  catatan: string;
}

/** Utang-piutang dengan teman, termasuk bagian teman dari patungan. */
export interface Utang {
  id: string;
  /** utang = aku harus membayar teman. piutang = teman harus membayar aku. */
  arah: "utang" | "piutang";
  /** Nama teman. */
  nama: string;
  jumlah: number;
  /** YYYY-MM-DD */
  tanggal: string;
  /** YYYY-MM-DD; "" = tanpa tenggat. */
  tenggat: string;
  keterangan: string;
  bayar: BayarUtang[];
}

export interface Pengaturan {
  /** Anggaran per bulan, dalam rupiah. */
  anggaran: number;
  /** Batas per kategori per bulan (rupiah). Kategori yang tidak ada di sini = tanpa batas. */
  anggaranKategori: Record<string, number>;
  /** YYYY-MM */
  bulanAktif: string;
  nama: string;
  tema: Tema;
  palet: Palet;
}

export interface DataDormWise {
  versi: 1;
  barang: Barang[];
  transaksi: Transaksi[];
  belanja: ItemBelanja[];
  /** Cadangan lama (sebelum fitur pemasukan) tidak punya ini; dianggap kosong. */
  pemasukan: Pemasukan[];
  /** Cadangan lama (sebelum fitur rutin) tidak punya ini; dianggap kosong. */
  rutin: Rutin[];
  /** Cadangan lama (sebelum fitur tabungan) tidak punya ini; dianggap kosong. */
  tabungan: TargetTabungan[];
  /** Cadangan lama (sebelum fitur utang) tidak punya ini; dianggap kosong. */
  utang: Utang[];
  pengaturan: Pengaturan;
}

export const KATEGORI_BARANG = ["Makanan", "Minuman", "Kebersihan", "Perlengkapan"];
export const KATEGORI_LAIN = ["Makan", "Transportasi", "Listrik & Air", "Pulsa & Internet", "Laundry", "Kuliah", "Lainnya"];
export const SUMBER_PEMASUKAN = ["Kiriman orang tua", "Beasiswa", "Kerja paruh waktu", "Lainnya"];
/** Kategori bawaan disimpan dalam bahasa Indonesia; yang tampil diterjemahkan. Kategori buatan sendiri tampil apa adanya. */
export const labelKategori = (k: string) => ([...KATEGORI_BARANG, ...KATEGORI_LAIN, ...SUMBER_PEMASUKAN].includes(k) ? t(k) : k);

/* ── format ─────────────────────────────────────────────────────────────── */
/** Angka desimal dengan pemisah sesuai bahasa: 1,5 (Indonesia) atau 1.5 (Inggris). */
export const desimal = (n: number, d = 1) => (bahasaAktif() === "id" ? n.toFixed(d).replace(".", ",") : n.toFixed(d));
export const rupiah = (n: number) => `${n < 0 ? "−" : ""}Rp ${Math.abs(Math.round(n)).toLocaleString(lokal())}`;
export function rupiahRingkas(n: number) {
  const a = Math.abs(n);
  const s = n < 0 ? "−" : "";
  /* dibulatkan dulu baru dipilih satuannya: 999.500 jadi "1,0 jt", bukan "1000 rb" */
  if (a >= 1e6 || Math.round(a / 1e3) >= 1000) {
    const jt = a / 1e6;
    return `${s}Rp ${desimal(jt, Math.round(jt * 10) / 10 >= 10 ? 0 : 1)}${t(" jt")}`;
  }
  if (a >= 1e3) return `${s}Rp ${Math.round(a / 1e3)}${t(" rb")}`;
  return rupiah(n);
}
export const angka = (n: number) => Math.round(n).toLocaleString(lokal());
export const persen = (r: number, d = 0) => `${desimal(r * 100, d)}%`;
export const inisial = (s: string) =>
  s.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") || "?";

export function hueKategori(k: string): number {
  const peta: Record<string, number> = {
    Makanan: 28, Minuman: 200, Kebersihan: 168, Perlengkapan: 262, Makan: 12, Transportasi: 222,
    "Listrik & Air": 48, "Pulsa & Internet": 285, Laundry: 188, Kuliah: 138, Lainnya: 330,
  };
  if (k in peta) return peta[k];
  let h = 0;
  for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

/* ── tanggal ────────────────────────────────────────────────────────────── */
const NAMA: Record<"id" | "en", { bulan: string[]; pendek: string[]; hari: string[] }> = {
  id: {
    bulan: ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"],
    pendek: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
    hari: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
  },
  en: {
    bulan: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    pendek: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    hari: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  },
};
/** Nama bulan & hari mengikuti bahasa aktif. */
export const namaBulan = (pendek = false) => NAMA[bahasaAktif()][pendek ? "pendek" : "bulan"];
export const hariPendek = () => NAMA[bahasaAktif()].hari;
export const pad = (n: number) => String(n).padStart(2, "0");
export const keTanggal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hariIni = () => keTanggal(new Date());
export const bulanIni = () => hariIni().slice(0, 7);
const pecah = (s: string) => s.split("-").map(Number);
export function geserBulan(ym: string, n: number) {
  const [y, m] = pecah(ym);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}
export function jumlahHari(ym: string) {
  const [y, m] = pecah(ym);
  return new Date(y, m, 0).getDate();
}
export function labelBulan(ym: string, pendek = false) {
  const [y, m] = pecah(ym);
  return `${namaBulan(pendek)[m - 1]} ${y}`;
}
export function labelTanggal(t: string, tahun = true) {
  const [y, m, d] = pecah(t);
  return `${d} ${namaBulan(true)[m - 1]}${tahun ? ` ${y}` : ""}`;
}
/** 0 = Senin … 6 = Minggu */
export function hariKe(t: string) {
  const [y, m, d] = pecah(t);
  return (new Date(y, m - 1, d).getDay() + 6) % 7;
}
export function tanggalValid(t: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const [y, m, d] = pecah(t);
  if (y < 2000 || y > 2100 || m < 1 || m > 12) return false;
  return d >= 1 && d <= new Date(y, m, 0).getDate();
}
export const bulanValid = (ym: string) => /^\d{4}-\d{2}$/.test(ym) && tanggalValid(`${ym}-01`);

/* ── validasi input (uraikanAngka, cekKode, cekTeks di versi C) ─────────── */
export type HasilAngka = { ok: true; nilai: number } | { ok: false; pesan: string };
export function uraikanAngka(teks: string, opsi: { bolehNol?: boolean; wajib?: boolean } = {}): HasilAngka {
  const { bolehNol = true } = opsi;
  const s = teks.trim();
  if (!s) return { ok: false, pesan: t("Wajib diisi") };
  if (/^-\s*\d/.test(s)) return { ok: false, pesan: t("Tidak boleh negatif") };
  if (!/^\d+$/.test(s)) return { ok: false, pesan: t("Tulis angka bulat tanpa titik atau huruf, misalnya 12500") };
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n > 1_000_000_000) return { ok: false, pesan: t("Angka terlalu besar") };
  if (!bolehNol && n === 0) return { ok: false, pesan: t("Harus lebih dari 0") };
  return { ok: true, nilai: n };
}
export function cekKode(kode: string): string | null {
  const s = kode.trim();
  if (!s) return t("Kode wajib diisi");
  if (/\s/.test(s)) return t("Kode tidak boleh berspasi");
  if (s.length > 10) return t("Maksimal {n} karakter", { n: 10 });
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return t("Hanya huruf, angka, - dan _");
  return null;
}
export function cekTeks(teks: string, maks = 40): string | null {
  const s = teks.trim();
  if (!s) return t("Wajib diisi");
  if (s.length > maks) return t("Maksimal {n} karakter", { n: maks });
  if (/[\t\n]/.test(teks)) return t("Tidak boleh berisi TAB atau baris baru");
  return null;
}

/* ── stok ───────────────────────────────────────────────────────────────── */
export type StatusStok = "aman" | "menipis" | "habis";
export const statusStok = (b: Barang): StatusStok => (b.stok <= 0 ? "habis" : b.stok <= b.stokMin ? "menipis" : "aman");
export const labelStok = (s: StatusStok) => ({ aman: t("Aman"), menipis: t("Menipis"), habis: t("Habis") })[s];
export const perluBeli = (b: Barang) => b.stok <= b.stokMin;
export const saranJumlahBeli = (b: Barang) => Math.max(1, b.stokMin * 2 - b.stok);
export const urutKode = (a: Barang, b: Barang) => (a.kode < b.kode ? -1 : a.kode > b.kode ? 1 : 0);

/** Pencarian biner berdasarkan kode: daftar barang selalu urut menurut kode. */
export function cariBiner(barang: Barang[], kode: string) {
  const k = kode.trim().toUpperCase();
  let lo = 0;
  let hi = barang.length - 1;
  let langkah = 0;
  while (lo <= hi) {
    langkah++;
    const mid = (lo + hi) >> 1;
    const c = barang[mid].kode;
    if (c === k) return { indeks: mid, langkah };
    if (c < k) lo = mid + 1;
    else hi = mid - 1;
  }
  return { indeks: -1, langkah };
}

/* ── anggaran ───────────────────────────────────────────────────────────── */
export type LevelAnggaran = "aman" | "waspada" | "lewat";
export function statusAnggaran(total: number, anggaran: number) {
  const rasio = anggaran > 0 ? total / anggaran : 0;
  const level: LevelAnggaran = anggaran > 0 && total > anggaran ? "lewat" : rasio >= 0.9 ? "waspada" : "aman";
  return { rasio, level, sisa: anggaran - total };
}
export function pesanAnggaran(total: number, anggaran: number): [string, string] {
  const s = statusAnggaran(total, anggaran);
  if (anggaran <= 0) return [t("Anggaran belum diatur"), t("Atur nominal anggaran bulanan supaya DormWise bisa memberi peringatan.")];
  if (s.level === "lewat") return [t("Anggaran terlampaui!"), t("Pengeluaran melebihi anggaran sebesar {uang}. Tahan dulu belanja yang tidak mendesak.", { uang: rupiah(-s.sisa) })];
  if (s.level === "waspada") return [t("Peringatan: hampir habis"), t("Pengeluaran sudah mencapai {persen} dari anggaran. Sisa {uang}.", { persen: persen(s.rasio), uang: rupiah(s.sisa) })];
  return [t("Masih aman"), t("Baru terpakai {persen} dari anggaran. Sisa {uang} untuk bulan ini.", { persen: persen(s.rasio), uang: rupiah(s.sisa) })];
}

/* ── statistik ──────────────────────────────────────────────────────────── */
export const trxBulan = (trx: Transaksi[], ym: string) => trx.filter((t) => t.tanggal.startsWith(ym));
export const totalDari = (l: Transaksi[]) => l.reduce((s, t) => s + t.total, 0);
/* ── pemasukan ──────────────────────────────────────────────────────────── */
export const masukBulan = (l: Pemasukan[], ym: string) => l.filter((m) => m.tanggal.startsWith(ym));
export const totalMasuk = (l: Pemasukan[]) => l.reduce((s, m) => s + m.jumlah, 0);
/** Total bersih yang ditabung di bulan ym (setoran dikurangi pengambilan), semua target. */
export const ditabungBulan = (l: TargetTabungan[], ym: string) =>
  l.reduce((s, tg) => s + tg.setoran.filter((x) => !x.awal && x.tanggal.startsWith(ym)).reduce((a, x) => a + x.jumlah, 0), 0);
/** Uang tunai bersih dari utang-piutang di bulan ym. Meminjam dan dibayar teman = masuk (+); meminjamkan dan membayar utang = keluar (−). */
export const kasUtangBulan = (l: Utang[], ym: string) =>
  l.reduce((s, u) => {
    const dibayar = u.bayar.filter((x) => x.tanggal.startsWith(ym)).reduce((a, x) => a + x.jumlah, 0);
    const bersih = (u.tanggal.startsWith(ym) ? u.jumlah : 0) - dibayar;
    return s + (u.arah === "utang" ? bersih : -bersih);
  }, 0);
/** Arus kas sebulan: pemasukan dikurangi pengeluaran dan uang yang ditabung, ditambah uang bersih dari utang-piutang di bulan itu. */
export function arusKas(d: Pick<DataDormWise, "transaksi" | "pemasukan"> & { tabungan?: TargetTabungan[]; utang?: Utang[] }, ym: string) {
  const masuk = totalMasuk(masukBulan(d.pemasukan, ym));
  const keluar = totalDari(trxBulan(d.transaksi, ym));
  const ditabung = ditabungBulan(d.tabungan ?? [], ym);
  const utang = kasUtangBulan(d.utang ?? [], ym);
  return { masuk, keluar, ditabung, utang, saldo: masuk - keluar - ditabung + utang };
}
export function perBulan(trx: Transaksi[], tahun: number) {
  const total = Array<number>(12).fill(0);
  const jumlah = Array<number>(12).fill(0);
  for (const t of trx) {
    if (!t.tanggal.startsWith(`${tahun}-`)) continue;
    const i = Number(t.tanggal.slice(5, 7)) - 1;
    total[i] += t.total;
    jumlah[i] += 1;
  }
  return { total, jumlah };
}
export function perHari(trx: Transaksi[], ym: string) {
  const a = Array<number>(jumlahHari(ym)).fill(0);
  for (const t of trxBulan(trx, ym)) a[Number(t.tanggal.slice(8, 10)) - 1] += t.total;
  return a;
}
export function perKategori(l: Transaksi[]) {
  const m = new Map<string, number>();
  for (const t of l) m.set(t.kategori, (m.get(t.kategori) ?? 0) + t.total);
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
export function barangFavorit(l: Transaksi[], n = 5) {
  const m = new Map<string, { kode: string; nama: string; kategori: string; kali: number; jumlah: number; total: number }>();
  for (const t of l) {
    if (!t.kode) continue;
    const x = m.get(t.kode) ?? { kode: t.kode, nama: t.nama, kategori: t.kategori, kali: 0, jumlah: 0, total: 0 };
    x.kali += 1;
    x.jumlah += t.jumlah;
    x.total += t.total;
    m.set(t.kode, x);
  }
  return [...m.values()].sort((a, b) => b.kali - a.kali || b.jumlah - a.jumlah).slice(0, n);
}
/** Hari yang sudah berjalan di bulan itu (untuk rata-rata per hari). */
export function hariBerjalan(ym: string) {
  const kini = bulanIni();
  if (ym > kini) return 0;
  if (ym < kini) return jumlahHari(ym);
  return Number(hariIni().slice(8, 10));
}

/** Pembanding bulan ym. Bulan yang masih berjalan dibandingkan dengan tanggal 1 s.d. hari yang sama di bulan lalu, bukan sebulan penuh. */
export function pembandingBulan(trx: Transaksi[], ym: string) {
  const lalu = geserBulan(ym, -1);
  const hari = ym === bulanIni() ? Math.min(hariBerjalan(ym), jumlahHari(lalu)) : jumlahHari(lalu);
  const total = totalDari(trxBulan(trx, lalu).filter((x) => Number(x.tanggal.slice(8, 10)) <= hari));
  return { ym: lalu, hari, total, rataHari: total / hari };
}

/* ── file: katalog TSV ──────────────────────────────────────────────────── */
export interface BarangMasuk { kode: string; nama: string; kategori: string; harga: number; stok?: number; stokMin?: number }
export interface BarisSalah { baris: number; isi: string; alasan: string }
export function bacaKatalogTSV(teks: string) {
  const valid: BarangMasuk[] = [];
  const salah: BarisSalah[] = [];
  const dilihat = new Set<string>();
  teks.replace(/^﻿/, "").split(/\r?\n/).forEach((mentah, i) => {
    const baris = i + 1;
    const isi = mentah.replace(/\s+$/, "");
    if (!isi.trim() || isi.trimStart().startsWith("#")) return;
    const kol = isi.split("\t").map((s) => s.trim());
    if (kol[0].toLowerCase() === "kode" || kol[0].toLowerCase() === "code") return;
    const tolak = (alasan: string) => { salah.push({ baris, isi: isi.replace(/\t/g, " → ").slice(0, 90), alasan }); };
    if (kol.length < 2 && isi.includes(",")) return tolak(t("Dipisah koma, seharusnya dipisah TAB"));
    if (kol.length < 4) return tolak(t("Kolom kurang: wajib kode, nama, kategori, harga"));
    const [kode, nama, kategori, hargaT, stokT, minT] = kol;
    const eKode = cekKode(kode);
    if (eKode) return tolak(`${t("Kode")}: ${eKode}`);
    const K = kode.toUpperCase();
    if (dilihat.has(K)) return tolak(t("Kode {kode} muncul dua kali", { kode: K }));
    const eNama = cekTeks(nama);
    if (eNama) return tolak(`${t("Nama")}: ${eNama}`);
    const eKat = cekTeks(kategori, 20);
    if (eKat) return tolak(`${t("Kategori")}: ${eKat}`);
    const h = uraikanAngka(hargaT, { bolehNol: false });
    if (!h.ok) return tolak(`${t("Harga")}: ${h.pesan}`);
    let stok: number | undefined;
    let stokMin: number | undefined;
    if (stokT !== undefined && stokT !== "") {
      const s = uraikanAngka(stokT);
      if (!s.ok) return tolak(`${t("Stok")}: ${s.pesan}`);
      stok = s.nilai;
    }
    if (minT !== undefined && minT !== "") {
      const s = uraikanAngka(minT);
      if (!s.ok) return tolak(`${t("Stok minimum")}: ${s.pesan}`);
      stokMin = s.nilai;
    }
    dilihat.add(K);
    valid.push({ kode: K, nama, kategori, harga: h.nilai, stok, stokMin });
  });
  return { valid, salah };
}

export function gabungKatalog(lama: Barang[], baru: BarangMasuk[], mode: "gabung" | "ganti") {
  const perubahanHarga: { nama: string; dari: number; ke: number }[] = [];
  if (mode === "ganti") {
    const barang = baru.map((b) => ({ ...b, stok: b.stok ?? 0, stokMin: b.stokMin ?? 1 })).sort(urutKode);
    return { barang, ditambah: barang.length, diperbarui: 0, perubahanHarga };
  }
  const peta = new Map(lama.map((b) => [b.kode, { ...b }]));
  let ditambah = 0;
  let diperbarui = 0;
  for (const b of baru) {
    const ada = peta.get(b.kode);
    if (ada) {
      if (ada.harga !== b.harga) perubahanHarga.push({ nama: b.nama, dari: ada.harga, ke: b.harga });
      ada.nama = b.nama;
      ada.kategori = b.kategori;
      ada.harga = b.harga;
      if (b.stokMin !== undefined) ada.stokMin = b.stokMin;
      diperbarui++;
    } else {
      peta.set(b.kode, { ...b, stok: b.stok ?? 0, stokMin: b.stokMin ?? 1 });
      ditambah++;
    }
  }
  return { barang: [...peta.values()].sort(urutKode), ditambah, diperbarui, perubahanHarga };
}

export const keTSV = (barang: Barang[]) =>
  ["kode\tnama\tkategori\tharga\tstok\tstok_min", ...barang.map((b) => [b.kode, b.nama, b.kategori, b.harga, b.stok, b.stokMin].join("\t"))].join("\n") + "\n";

export function keCSV(trx: Transaksi[]) {
  const esc = (v: string | number) => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const rows: (string | number)[][] = [
    ["tanggal", "kode", "nama", "kategori", "jumlah", "harga_satuan", "total", "keterangan"],
    ...trx.map((t) => [t.tanggal, t.kode, t.nama, t.kategori, t.jumlah, t.hargaSatuan, t.total, t.keterangan]),
  ];
  return rows.map((r) => r.map(esc).join(",")).join("\n") + "\n";
}

export function keCSVPemasukan(l: Pemasukan[]) {
  const esc = (v: string | number) => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const rows: (string | number)[][] = [["tanggal", "sumber", "jumlah", "keterangan"], ...l.map((m) => [m.tanggal, m.sumber, m.jumlah, m.keterangan])];
  return rows.map((r) => r.map(esc).join(",")).join("\n") + "\n";
}

export function unduh(namaFile: string, isi: string, tipe: string) {
  try {
    const url = URL.createObjectURL(new Blob([isi], { type: tipe }));
    const a = document.createElement("a");
    a.href = url;
    a.download = namaFile;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

/** Simpan salinan data yang tidak terbaca ke file, apa adanya. */
export const unduhRusak = (raw: string) => unduh(`dormwise-${t("data-rusak")}-${hariIni()}.json`, raw, "application/json");

/* ── cadangan / penyimpanan ─────────────────────────────────────────────── */
export const PENGATURAN_AWAL: Pengaturan = { anggaran: 900000, anggaranKategori: {}, bulanAktif: bulanIni(), nama: "Anak Kos", tema: "light", palet: "pastel" };

/** Kanvas kosong: belum ada barang, transaksi, maupun anggaran. */
export function dataKosong(p: Partial<Pengaturan> = {}): DataDormWise {
  return { versi: 1, barang: [], transaksi: [], belanja: [], pemasukan: [], rutin: [], tabungan: [], utang: [], pengaturan: { ...PENGATURAN_AWAL, anggaran: 0, bulanAktif: bulanIni(), nama: t(PENGATURAN_AWAL.nama), ...p } };
}

export function validasiCadangan(x: unknown): DataDormWise | null {
  if (!x || typeof x !== "object") return null;
  const d = x as Record<string, unknown>;
  if (!Array.isArray(d.barang) || !Array.isArray(d.transaksi) || !Array.isArray(d.belanja) || !d.pengaturan || typeof d.pengaturan !== "object") return null;
  const nonNeg = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const str = (v: unknown): v is string => typeof v === "string";
  const barang: Barang[] = (d.barang as Record<string, unknown>[])
    .filter((b) => b && str(b.kode) && !cekKode(b.kode) && str(b.nama) && str(b.kategori) && nonNeg(b.harga) && nonNeg(b.stok) && nonNeg(b.stokMin))
    .map((b) => ({ kode: (b.kode as string).toUpperCase(), nama: b.nama as string, kategori: b.kategori as string, harga: b.harga as number, stok: b.stok as number, stokMin: b.stokMin as number }));
  const kodeUnik = new Set<string>();
  const barangUnik = barang.filter((b) => (kodeUnik.has(b.kode) ? false : (kodeUnik.add(b.kode), true))).sort(urutKode);
  const transaksi: Transaksi[] = (d.transaksi as Record<string, unknown>[])
    .filter((t) => t && str(t.id) && str(t.tanggal) && tanggalValid(t.tanggal) && str(t.nama) && str(t.kategori) && nonNeg(t.jumlah) && nonNeg(t.hargaSatuan) && nonNeg(t.total))
    .map((t) => ({
      id: t.id as string, tanggal: t.tanggal as string, kode: str(t.kode) ? t.kode : "", nama: t.nama as string, kategori: t.kategori as string,
      jumlah: t.jumlah as number, hargaSatuan: t.hargaSatuan as number, total: t.total as number, keterangan: str(t.keterangan) ? t.keterangan : "",
    }));
  const belanja: ItemBelanja[] = (d.belanja as Record<string, unknown>[])
    .filter((i) => i && str(i.kode) && kodeUnik.has(i.kode) && nonNeg(i.jumlah) && (i.jumlah as number) > 0)
    .map((i) => ({ kode: i.kode as string, jumlah: i.jumlah as number, catatan: str(i.catatan) ? i.catatan : "" }));
  const pemasukan: Pemasukan[] = (Array.isArray(d.pemasukan) ? (d.pemasukan as Record<string, unknown>[]) : [])
    .filter((m) => m && str(m.id) && str(m.tanggal) && tanggalValid(m.tanggal) && str(m.sumber) && m.sumber.trim() !== "" && nonNeg(m.jumlah))
    .map((m) => ({ id: m.id as string, tanggal: m.tanggal as string, sumber: m.sumber as string, jumlah: m.jumlah as number, keterangan: str(m.keterangan) ? m.keterangan : "" }));
  const rutin: Rutin[] = (Array.isArray(d.rutin) ? (d.rutin as Record<string, unknown>[]) : [])
    .filter((r) => r && str(r.id) && str(r.nama) && r.nama.trim() !== "" && str(r.kategori) && nonNeg(r.nominal) && (r.nominal as number) > 0
      && (r.frekuensi === "bulanan" || r.frekuensi === "mingguan") && Number.isInteger(r.hari)
      && (r.frekuensi === "bulanan" ? (r.hari as number) >= 1 && (r.hari as number) <= 31 : (r.hari as number) >= 0 && (r.hari as number) <= 6)
      && str(r.mulai) && tanggalValid(r.mulai))
    .map((r) => ({
      id: r.id as string, nama: r.nama as string, kategori: r.kategori as string, nominal: r.nominal as number,
      frekuensi: r.frekuensi as Rutin["frekuensi"], hari: r.hari as number, mulai: r.mulai as string,
      terakhir: str(r.terakhir) && tanggalValid(r.terakhir) ? r.terakhir : "", aktif: r.aktif !== false,
    }));
  const tabungan: TargetTabungan[] = (Array.isArray(d.tabungan) ? (d.tabungan as Record<string, unknown>[]) : [])
    .filter((tg) => tg && str(tg.id) && str(tg.nama) && tg.nama.trim() !== "" && nonNeg(tg.target) && (tg.target as number) > 0
      && str(tg.dibuat) && tanggalValid(tg.dibuat) && (tg.tenggat === undefined || tg.tenggat === "" || (str(tg.tenggat) && tanggalValid(tg.tenggat))))
    .map((tg) => ({
      id: tg.id as string, nama: tg.nama as string, target: tg.target as number, tenggat: str(tg.tenggat) ? tg.tenggat : "", dibuat: tg.dibuat as string,
      setoran: (Array.isArray(tg.setoran) ? (tg.setoran as Record<string, unknown>[]) : [])
        .filter((x) => x && str(x.id) && str(x.tanggal) && tanggalValid(x.tanggal) && typeof x.jumlah === "number" && Number.isFinite(x.jumlah) && x.jumlah !== 0)
        .map((x) => ({ id: x.id as string, tanggal: x.tanggal as string, jumlah: x.jumlah as number, catatan: str(x.catatan) ? x.catatan : "", ...(x.awal === true ? { awal: true } : {}) })),
    }));
  const utang: Utang[] = (Array.isArray(d.utang) ? (d.utang as Record<string, unknown>[]) : [])
    .filter((u) => u && str(u.id) && (u.arah === "utang" || u.arah === "piutang") && str(u.nama) && u.nama.trim() !== "" && nonNeg(u.jumlah) && (u.jumlah as number) > 0
      && str(u.tanggal) && tanggalValid(u.tanggal) && (u.tenggat === undefined || u.tenggat === "" || (str(u.tenggat) && tanggalValid(u.tenggat))))
    .map((u) => ({
      id: u.id as string, arah: u.arah as Utang["arah"], nama: u.nama as string, jumlah: u.jumlah as number, tanggal: u.tanggal as string,
      tenggat: str(u.tenggat) ? u.tenggat : "", keterangan: str(u.keterangan) ? u.keterangan : "",
      bayar: (Array.isArray(u.bayar) ? (u.bayar as Record<string, unknown>[]) : [])
        .filter((x) => x && str(x.id) && str(x.tanggal) && tanggalValid(x.tanggal) && nonNeg(x.jumlah) && (x.jumlah as number) > 0)
        .map((x) => ({ id: x.id as string, tanggal: x.tanggal as string, jumlah: x.jumlah as number, catatan: str(x.catatan) ? x.catatan : "" })),
    }));
  const p = d.pengaturan as Record<string, unknown>;
  const pengaturan: Pengaturan = {
    anggaran: nonNeg(p.anggaran) ? p.anggaran : PENGATURAN_AWAL.anggaran,
    anggaranKategori: Object.fromEntries(
      Object.entries(p.anggaranKategori && typeof p.anggaranKategori === "object" ? (p.anggaranKategori as Record<string, unknown>) : {})
        .filter((e): e is [string, number] => e[0].trim() !== "" && nonNeg(e[1]) && e[1] > 0),
    ),
    bulanAktif: str(p.bulanAktif) && bulanValid(p.bulanAktif) ? p.bulanAktif : bulanIni(),
    nama: str(p.nama) && p.nama.trim() ? p.nama.slice(0, 24) : PENGATURAN_AWAL.nama,
    tema: p.tema === "dark" ? "dark" : "light",
    palet: p.palet === "mono" || p.palet === "ocean" || p.palet === "sage" ? p.palet : "pastel",
  };
  return { versi: 1, barang: barangUnik, transaksi, belanja, pemasukan, rutin, tabungan, utang, pengaturan };
}

/* ── data contoh ────────────────────────────────────────────────────────── */
export const CONTOH_TSV: Record<string, { label: string; isi: string }> = {
  warung: {
    label: "Katalog warung kos",
    isi: `kode	nama	kategori	harga	stok	stok_min
MIE01	Indomie Goreng	Makanan	3500	10	5
BRS01	Beras 5 kg	Makanan	72000	1	1
TLR01	Telur Ayam 1 kg	Makanan	29000	0	1
GLN01	Air Galon Isi Ulang	Minuman	7000	1	1
KOP01	Kopi Sachet	Minuman	1500	12	4
SBN01	Sabun Mandi	Kebersihan	4500	2	1
SHP01	Shampo Sachet	Kebersihan	1000	6	3
PGG01	Pasta Gigi	Kebersihan	12000	1	1
DTJ01	Deterjen 800 g	Kebersihan	18000	1	1
MNY01	Minyak Goreng 1 L	Makanan	17000	1	1
TSU01	Tisu Gulung	Kebersihan	5000	3	2
`,
  },
  minimarket: {
    label: "Katalog minimarket",
    isi: `kode	nama	kategori	harga
# Harga minimarket - tanpa kolom stok, jadi stok lama tetap dipakai
MIE01	Indomie Goreng	Makanan	3800
BRS01	Beras Premium 5 kg	Makanan	78500
TLR01	Telur Ayam 1 kg	Makanan	31000
KOP01	Kopi Sachet	Minuman	1700
SBN01	Sabun Mandi	Kebersihan	4900
PGG01	Pasta Gigi	Kebersihan	13500
ROT01	Roti Tawar	Makanan	16000
SUS01	Susu UHT 1 L	Minuman	19500
GUL01	Gula Pasir 1 kg	Makanan	18000
`,
  },
  salah: {
    label: "Contoh data salah",
    isi: `kode	nama	kategori	harga	stok	stok_min
# File ini sengaja berisi kesalahan untuk demo fitur validasi
MIE01	Indomie Goreng	Makanan	3500	10	5
MIE01	Indomie Soto	Makanan	3500	5	2
BRS01	Beras 5 kg	Makanan	-72000	1	1
TLR01		Makanan	29000	0	1
KOP01	Kopi Sachet	Minuman	seribu	5	2
SBN01	Sabun Mandi	Kebersihan	4500	-3	1
SHP 01	Shampo Sachet	Kebersihan	1000	6	3
PGG01,Pasta Gigi,Kebersihan,12000
DTJ01	Deterjen
GLN01	Air Galon Isi Ulang	Minuman	0	1	1
TSU01	Tisu Gulung	Kebersihan	5000	3	2
`,
  },
};

function prng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Data contoh: katalog warung kos + 12 bulan transaksi yang masuk akal. */
export function buatDataContoh(hari = hariIni()): DataDormWise {
  const r = prng(20260);
  const katalog = bacaKatalogTSV(CONTOH_TSV.warung.isi).valid.map((b) => ({ ...b, stok: b.stok ?? 0, stokMin: b.stokMin ?? 1 })).sort(urutKode);
  const cari = (k: string) => katalog.find((b) => b.kode === k)!;
  const trx: Transaksi[] = [];
  let n = 0;
  const ymAkhir = hari.slice(0, 7);
  const tambah = (tanggal: string, kode: string, nama: string, kategori: string, jumlah: number, harga: number, ket = "") =>
    trx.push({ id: `c${++n}`, tanggal, kode, nama, kategori, jumlah, hargaSatuan: harga, total: jumlah * harga, keterangan: ket });
  const beli = (tgl: string, kode: string, jumlah: number) => {
    const b = cari(kode);
    tambah(tgl, kode, b.nama, b.kategori, jumlah, b.harga);
  };
  const masuk: Pemasukan[] = [];
  const MAKAN = ["Nasi padang", "Ayam geprek", "Bakso", "Mie ayam", "Nasi goreng", "Warteg", "Soto ayam", "Pecel lele"];
  for (let k = 11; k >= 0; k--) {
    const ym = geserBulan(ymAkhir, -k);
    const maks = ym === ymAkhir ? Number(hari.slice(8, 10)) : jumlahHari(ym);
    const ada = (d: number) => d <= maks;
    const tgl = (d: number) => `${ym}-${pad(d)}`;
    const faktor = 0.8 + r() * 0.45;
    if (ada(1)) masuk.push({ id: `m${k}a`, tanggal: tgl(1), sumber: "Kiriman orang tua", jumlah: 1000000, keterangan: "" });
    if (k % 2 === 0 && ada(20)) masuk.push({ id: `m${k}b`, tanggal: tgl(20), sumber: "Kerja paruh waktu", jumlah: 150000 + ((k * 7) % 4) * 50000, keterangan: "Jaga stan" });
    if (ada(1)) tambah(tgl(1), "", "Token listrik", "Listrik & Air", 1, 100000);
    if (ada(2)) beli(tgl(2), "BRS01", 1);
    for (const d of [3, 10, 17, 24]) if (ada(d)) beli(tgl(d), "GLN01", 1);
    for (const d of [4, 14, 25]) if (ada(d)) beli(tgl(d), "MIE01", 5);
    for (const d of [5, 19]) if (ada(d)) beli(tgl(d), "TLR01", 1);
    for (const d of [6, 20]) if (ada(d)) beli(tgl(d), "KOP01", 10);
    if (ada(8)) { beli(tgl(8), "SBN01", 2); beli(tgl(8), "SHP01", 6); }
    if (ada(9)) beli(tgl(9), "MNY01", 1);
    if (ada(12)) beli(tgl(12), "DTJ01", 1);
    if (ada(15)) beli(tgl(15), "PGG01", 1);
    if (ada(21)) beli(tgl(21), "TSU01", 2);
    if (ada(7)) tambah(tgl(7), "", "Paket data", "Pulsa & Internet", 1, r() < 0.5 ? 50000 : 75000);
    for (const d of [11, 26]) if (ada(d)) tambah(tgl(d), "", "Laundry kiloan", "Laundry", 1, 25000);
    const kaliMakan = Math.round(8 * faktor + r() * 5);
    for (let i = 0; i < kaliMakan; i++) {
      const d = 1 + Math.floor(r() * 28);
      if (ada(d)) tambah(tgl(d), "", MAKAN[Math.floor(r() * MAKAN.length)], "Makan", 1, 12000 + Math.floor(r() * 9) * 1000);
    }
    const kaliOjek = 3 + Math.floor(r() * 4 * faktor);
    for (let i = 0; i < kaliOjek; i++) {
      const d = 1 + Math.floor(r() * 28);
      if (ada(d)) tambah(tgl(d), "", "Ojek online", "Transportasi", 1, 8000 + Math.floor(r() * 12) * 1000, "Ke kampus");
    }
    if (k > 0 && ada(15)) tambah(tgl(15), "", "Iuran kebersihan kos", "Lainnya", 1, 20000, "Rutin");
    if (k % 3 === 1 && ada(16)) tambah(tgl(16), "", "Fotokopi & print tugas", "Kuliah", 1, 15000 + Math.floor(r() * 5) * 5000);
  }
  trx.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  /* jadwal bulanan terakhir yang sudah lewat: bulan ini kalau tanggalnya sudah lewat, kalau belum bulan lalu */
  const terakhirBulanan = (tgl: number, sampaiBulanLalu = false) => {
    const ym = !sampaiBulanLalu && Number(hari.slice(8, 10)) >= tgl ? ymAkhir : geserBulan(ymAkhir, -1);
    return `${ym}-${pad(Math.min(tgl, jumlahHari(ym)))}`;
  };
  const mulai = `${geserBulan(ymAkhir, -11)}-01`;
  const rutin: Rutin[] = [
    { id: "r1", nama: "Token listrik", kategori: "Listrik & Air", nominal: 100000, frekuensi: "bulanan", hari: 1, mulai, terakhir: terakhirBulanan(1), aktif: true },
    { id: "r2", nama: "Paket data", kategori: "Pulsa & Internet", nominal: 50000, frekuensi: "bulanan", hari: 7, mulai, terakhir: terakhirBulanan(7), aktif: true },
    /* sengaja belum dicatat bulan ini, supaya contoh tagihan jatuh tempo kelihatan */
    { id: "r3", nama: "Iuran kebersihan kos", kategori: "Lainnya", nominal: 20000, frekuensi: "bulanan", hari: 15, mulai, terakhir: terakhirBulanan(15, true), aktif: true },
  ];
  /* tabungan contoh: laptop (tenggat 6 bulan lagi) disetor tiap tanggal 2 sejak 5 bulan lalu, dana darurat tanpa tenggat */
  const setorLaptop: Setoran[] = [];
  for (let k = 4; k >= 0; k--) {
    const ym = geserBulan(ymAkhir, -k);
    if (k > 0 || Number(hari.slice(8, 10)) >= 2) setorLaptop.push({ id: `s${k}`, tanggal: `${ym}-02`, jumlah: k % 2 ? 250000 : 300000, catatan: "" });
  }
  const tabungan: TargetTabungan[] = [
    { id: "tg1", nama: "Laptop baru", target: 6000000, tenggat: `${geserBulan(ymAkhir, 6)}-30`.replace(/-02-30$/, "-02-28"), dibuat: `${geserBulan(ymAkhir, -4)}-01`, setoran: setorLaptop },
    {
      id: "tg2", nama: "Dana darurat", target: 1000000, tenggat: "", dibuat: `${geserBulan(ymAkhir, -3)}-01`,
      setoran: [
        { id: "d1", tanggal: `${geserBulan(ymAkhir, -3)}-20`, jumlah: 100000, catatan: "Sisa gaji jaga stan" },
        { id: "d2", tanggal: `${geserBulan(ymAkhir, -1)}-20`, jumlah: 150000, catatan: "" },
      ],
    },
  ];
  /* utang contoh: patungan galon (satu teman belum bayar) dan pinjaman yang baru dicicil, tenggatnya kemarin */
  const lalu = (n: number) => { const [y, m, d] = hari.split("-").map(Number); return keTanggal(new Date(y, m - 1, d - n)); };
  const utang: Utang[] = [
    { id: "u1", arah: "piutang", nama: "Dimas", jumlah: 7000, tanggal: lalu(3), tenggat: "", keterangan: "Patungan galon", bayar: [] },
    { id: "u2", arah: "piutang", nama: "Sari", jumlah: 7000, tanggal: lalu(3), tenggat: "", keterangan: "Patungan galon", bayar: [{ id: "u2b", tanggal: lalu(2), jumlah: 7000, catatan: "" }] },
    { id: "u3", arah: "utang", nama: "Raka", jumlah: 50000, tanggal: lalu(12), tenggat: lalu(1), keterangan: "Pinjam uang tunai", bayar: [{ id: "u3b", tanggal: lalu(5), jumlah: 20000, catatan: "" }] },
  ];
  return {
    versi: 1,
    barang: katalog,
    transaksi: trx,
    belanja: [{ kode: "TLR01", jumlah: 1, catatan: "Untuk sarapan" }],
    pemasukan: masuk.sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    rutin,
    tabungan,
    utang,
    pengaturan: { ...PENGATURAN_AWAL, bulanAktif: ymAkhir, anggaranKategori: { Makan: 220000, Transportasi: 90000, Makanan: 180000, "Pulsa & Internet": 75000 } },
  };
}
