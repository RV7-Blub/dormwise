import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bulanIni,
  buatDataContoh,
  hariIni,
  dataKosong,
  perluBeli,
  saranJumlahBeli,
  urutKode,
  validasiCadangan,
  type Barang,
  type BayarUtang,
  type DataDormWise,
  type Pemasukan,
  type Pengaturan,
  type Rutin,
  type Setoran,
  type TargetTabungan,
  type Transaksi,
  type Utang,
} from "@/lib/dormwise";
import { bagiRata, hitungUtang } from "@/lib/utang";
import { t } from "@/lib/i18n";

/** Menu 9 versi web: data disimpan otomatis di localStorage browser. */
const KUNCI = "dormwise:data:v1";

/** Salinan data yang tidak terbaca, supaya tidak hilang tertimpa data baru. */
const KUNCI_RUSAK = "dormwise:data:rusak";
/** Bulan kalender (YYYY-MM) saat DormWise terakhir dibuka. */
const KUNCI_BULAN = "dormwise:bulan-terakhir";

const ambil = (kunci: string) => { try { return window.localStorage.getItem(kunci); } catch { return null; } };
const taruh = (kunci: string, isi: string) => { try { window.localStorage.setItem(kunci, isi); } catch { /* penuh atau diblokir */ } };

/** data null = tidak terbaca. utuh false = ada isi yang tidak lolos validasi, jadi teks aslinya perlu disalin. */
function uraikan(raw: string): { data: DataDormWise | null; utuh: boolean } {
  try {
    const asli = JSON.parse(raw);
    const data = validasiCadangan(asli);
    const utuh = !!data && (["barang", "transaksi", "belanja"] as const).every((k) => data[k].length === asli[k].length)
      && data.pemasukan.length === (Array.isArray(asli.pemasukan) ? asli.pemasukan.length : 0)
      && data.rutin.length === (Array.isArray(asli.rutin) ? asli.rutin.length : 0)
      && data.tabungan.length === (Array.isArray(asli.tabungan) ? asli.tabungan.length : 0)
      && data.utang.length === (Array.isArray(asli.utang) ? asli.utang.length : 0);
    return { data, utuh };
  } catch {
    return { data: null, utuh: false };
  }
}

const keBulanIni = (d: DataDormWise): DataDormWise =>
  d.pengaturan.bulanAktif === bulanIni() ? d : { ...d, pengaturan: { ...d.pengaturan, bulanAktif: bulanIni() } };

/** data null artinya belum pernah dipakai di browser ini (atau tidak terbaca): tampilkan gerbang awal. */
function muat(): { raw: string | null; data: DataDormWise | null; rusak: string | null; rusakBaru: boolean } {
  const raw = ambil(KUNCI);
  const h = raw ? uraikan(raw) : { data: null, utuh: true };
  /* bulan kalender berganti sejak terakhir dibuka: pindah ke bulan ini. Di bulan yang sama, pilihan pengguna dipertahankan. */
  const data = h.data && ambil(KUNCI_BULAN) !== bulanIni() ? keBulanIni(h.data) : h.data;
  return { raw, data, rusak: h.utuh ? ambil(KUNCI_RUSAK) : raw, rusakBaru: !h.utuh };
}

const idBaru = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export interface InputPembelian { kode: string; jumlah: number; hargaSatuan: number; tanggal: string; keterangan: string; perbaruiHarga?: boolean }
export interface InputLain { nama: string; kategori: string; total: number; tanggal: string; keterangan: string }

export type InputPemasukan = Omit<Pemasukan, "id">;
/** Tanpa id = target baru. */
export type InputTarget = Pick<TargetTabungan, "nama" | "target" | "tenggat"> & { id?: string };
export type InputSetoran = Omit<Setoran, "id">;
/** Tanpa id = rutin baru. */
export type InputRutin = Omit<Rutin, "id" | "terakhir"> & { id?: string };

/** Tanpa id = catatan baru. */
export type InputUtang = Omit<Utang, "id" | "bayar"> & { id?: string };
export type InputBayar = Omit<BayarUtang, "id">;
/** total dibayar aku dulu, dibagi rata ke aku + semua teman. */
export interface InputPatungan { nama: string; total: number; kategori: string; tanggal: string; tenggat: string; teman: string[] }

export type InputUbah = Pick<Transaksi, "nama" | "kategori" | "jumlah" | "hargaSatuan" | "total" | "tanggal" | "keterangan">;

/** Sisipkan lagi item yang hilang antara sebelum → sesudah ke daftar kini, di dekat tetangga lamanya. Perubahan lain di kini tidak disentuh. */
function sisipkan<T>(kini: T[], sebelum: T[], sesudah: T[], kunci: (x: T) => string): T[] {
  const tersisa = new Set(sesudah.map(kunci));
  const ada = new Set(kini.map(kunci));
  const hasil = [...kini];
  sebelum.forEach((x, i) => {
    if (tersisa.has(kunci(x)) || ada.has(kunci(x))) return;
    let posisi = 0;
    for (let j = i - 1; j >= 0 && !posisi; j--) posisi = hasil.findIndex((y) => kunci(y) === kunci(sebelum[j])) + 1;
    hasil.splice(posisi, 0, x);
    ada.add(kunci(x));
  });
  return hasil;
}

/** Kembalikan hanya yang terhapus, supaya catatan yang dibuat setelah menghapus tidak ikut dibatalkan. */
function pulihkan(kini: DataDormWise, sebelum: DataDormWise, sesudah: DataDormWise): DataDormWise {
  const id = (x: { id: string }) => x.id;
  const kode = (x: { kode: string }) => x.kode;
  const barang = sisipkan(kini.barang, sebelum.barang, sesudah.barang, kode);
  const tabungan = sisipkan(kini.tabungan, sebelum.tabungan, sesudah.tabungan, id).map((tg) => {
    const a = sebelum.tabungan.find((x) => x.id === tg.id), b = sesudah.tabungan.find((x) => x.id === tg.id);
    return a && b && a.setoran !== b.setoran ? { ...tg, setoran: sisipkan(tg.setoran, a.setoran, b.setoran, id) } : tg;
  });
  const utang = sisipkan(kini.utang, sebelum.utang, sesudah.utang, id).map((u) => {
    const a = sebelum.utang.find((x) => x.id === u.id), b = sesudah.utang.find((x) => x.id === u.id);
    return a && b && a.bayar !== b.bayar ? { ...u, bayar: sisipkan(u.bayar, a.bayar, b.bayar, id) } : u;
  });
  return {
    ...kini, barang, tabungan, utang,
    transaksi: sisipkan(kini.transaksi, sebelum.transaksi, sesudah.transaksi, id),
    pemasukan: sisipkan(kini.pemasukan, sebelum.pemasukan, sesudah.pemasukan, id),
    rutin: sisipkan(kini.rutin, sebelum.rutin, sesudah.rutin, id),
    belanja: sisipkan(kini.belanja, sebelum.belanja, sesudah.belanja, kode).filter((i) => barang.some((b) => b.kode === i.kode)),
  };
}

export function useDormWise() {
  const [awal] = useState(muat);
  const [data, setData] = useState<DataDormWise>(() => awal.data ?? dataKosong());
  const dataRef = useRef(data);
  dataRef.current = data;
  /** Semua aksi hapus lewat sini. Mengembalikan fungsi untuk membatalkannya. */
  const hapus = useCallback((ubah: (d: DataDormWise) => DataDormWise) => {
    const sebelum = dataRef.current, sesudah = ubah(sebelum);
    setData(ubah);
    return () => setData((kini) => pulihkan(kini, sebelum, sesudah));
  }, []);
  /** false selama gerbang awal tampil; data baru disimpan setelah pengguna memilih. */
  const [siap, setSiap] = useState(awal.data !== null);
  const [gagalSimpan, setGagalSimpan] = useState(false);
  const [rusak, setRusak] = useState(awal.rusak);
  /** Isi localStorage yang terakhir dibaca/ditulis tab ini. Kalau berbeda, berarti tab lain yang mengubahnya. */
  const rawTerakhir = useRef(awal.raw);
  /** Data yang datang dari tab lain: sudah tersimpan, jadi tidak perlu ditulis ulang. */
  const dariTabLain = useRef<DataDormWise | null>(null);

  /* harus sebelum efek simpan: salin dulu data yang tidak terbaca, baru boleh ditimpa */
  useEffect(() => {
    if (awal.rusakBaru && awal.raw) taruh(KUNCI_RUSAK, awal.raw);
  }, [awal]);

  useEffect(() => {
    if (!siap || data === dariTabLain.current) return;
    try {
      const raw = JSON.stringify(data);
      window.localStorage.setItem(KUNCI, raw);
      rawTerakhir.current = raw;
      setGagalSimpan(false);
    } catch {
      setGagalSimpan(true);
    }
  }, [data, siap]);

  /* ikuti perubahan dari tab lain, supaya tab ini tidak menimpanya dengan data lama */
  useEffect(() => {
    const selaraskan = () => {
      let raw: string | null;
      try { raw = window.localStorage.getItem(KUNCI); } catch { return; }
      if (raw === rawTerakhir.current) return;
      if (raw === null) {
        /* tab lain kembali ke layar awal */
        rawTerakhir.current = null;
        setData((d) => dataKosong({ tema: d.pengaturan.tema, palet: d.pengaturan.palet }));
        setSiap(false);
        return;
      }
      const baru = uraikan(raw).data;
      if (!baru) return;
      rawTerakhir.current = raw;
      dariTabLain.current = baru;
      setData(baru);
      setSiap(true);
      setGagalSimpan(false);
    };
    /* bulan berganti saat DormWise dibiarkan terbuka */
    let bulan = bulanIni();
    taruh(KUNCI_BULAN, bulan);
    const cekBulan = () => {
      if (bulanIni() === bulan) return;
      bulan = bulanIni();
      taruh(KUNCI_BULAN, bulan);
      setData(keBulanIni);
    };
    /* tab yang sempat dibekukan browser bisa melewatkan event storage, jadi dicek lagi saat dibuka */
    const bangun = () => { if (document.visibilityState === "visible") { selaraskan(); cekBulan(); } };
    const onStorage = (e: StorageEvent) => { if (e.key === KUNCI || e.key === null) selaraskan(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", bangun);
    window.addEventListener("pageshow", bangun);
    document.addEventListener("visibilitychange", bangun);
    const jam = window.setInterval(bangun, 60_000);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", bangun);
      window.removeEventListener("pageshow", bangun);
      document.removeEventListener("visibilitychange", bangun);
      window.clearInterval(jam);
    };
  }, []);

  const buangRusak = useCallback(() => {
    try { window.localStorage.removeItem(KUNCI_RUSAK); } catch { /* abaikan */ }
    setRusak(null);
  }, []);

  /** Gerbang awal: mulai dengan data pilihan (kosong, dari file, atau contoh). */
  const mulai = useCallback((d: DataDormWise) => { setData(keBulanIni(d)); setSiap(true); }, []);
  /** Kembali ke gerbang awal; data di browser ini dihapus, tema & palet dipertahankan. */
  const keGerbang = useCallback(() => {
    try { window.localStorage.removeItem(KUNCI); rawTerakhir.current = null; } catch { /* abaikan */ }
    setData((d) => dataKosong({ tema: d.pengaturan.tema, palet: d.pengaturan.palet }));
    setSiap(false);
  }, []);

  const aturPengaturan = useCallback((p: Partial<Pengaturan>) => setData((d) => ({ ...d, pengaturan: { ...d.pengaturan, ...p } })), []);

  const simpanBarang = useCallback((b: Barang, kodeLama?: string) => setData((d) => {
    const lama = kodeLama ?? b.kode;
    const barang = [...d.barang.filter((x) => x.kode !== lama), b].sort(urutKode);
    if (lama === b.kode) return { ...d, barang };
    /* kode diganti: daftar belanja dan riwayat transaksi ikut pindah ke kode baru, supaya stok & statistik tetap nyambung */
    const belanja = d.belanja.map((i) => (i.kode === lama ? { ...i, kode: b.kode } : i));
    const transaksi = d.transaksi.map((x) => (x.kode === lama ? { ...x, kode: b.kode } : x));
    return { ...d, barang, belanja, transaksi };
  }), []);

  const hapusBarang = useCallback((kode: string) => hapus((d) => ({
    ...d,
    barang: d.barang.filter((b) => b.kode !== kode),
    belanja: d.belanja.filter((i) => i.kode !== kode),
  })), [hapus]);

  const pakaiStok = useCallback((kode: string, n: number) => setData((d) => ({
    ...d,
    barang: d.barang.map((b) => (b.kode === kode ? { ...b, stok: Math.max(0, b.stok - n) } : b)),
  })), []);

  /** Menu 3: beli barang dari katalog. Stok bertambah dan daftar belanja dicoret. */
  const catatPembelian = useCallback((x: InputPembelian) => setData((d) => {
    const b = d.barang.find((y) => y.kode === x.kode);
    if (!b) return d;
    const t: Transaksi = {
      id: idBaru(), tanggal: x.tanggal, kode: b.kode, nama: b.nama, kategori: b.kategori,
      jumlah: x.jumlah, hargaSatuan: x.hargaSatuan, total: x.jumlah * x.hargaSatuan, keterangan: x.keterangan.trim(),
    };
    return {
      ...d,
      transaksi: [...d.transaksi, t],
      barang: d.barang.map((y) => (y.kode === b.kode ? { ...y, stok: y.stok + x.jumlah, harga: x.perbaruiHarga ? x.hargaSatuan : y.harga } : y)),
      belanja: d.belanja.flatMap((i) => (i.kode !== b.kode ? [i] : i.jumlah > x.jumlah ? [{ ...i, jumlah: i.jumlah - x.jumlah }] : [])),
    };
  }), []);

  /** Menu 3: pengeluaran lain (makan, transport, listrik ...). */
  const catatLain = useCallback((x: InputLain) => setData((d) => ({
    ...d,
    transaksi: [...d.transaksi, {
      id: idBaru(), tanggal: x.tanggal, kode: "", nama: x.nama.trim(), kategori: x.kategori,
      jumlah: 1, hargaSatuan: x.total, total: x.total, keterangan: x.keterangan.trim(),
    }],
  })), []);

  /** Koreksi transaksi. Kalau jumlah barang katalog berubah, selisihnya diterapkan ke stok. */
  const ubahTransaksi = useCallback((id: string, x: InputUbah) => setData((d) => {
    const lama = d.transaksi.find((y) => y.id === id);
    if (!lama) return d;
    const selisih = lama.kode ? x.jumlah - lama.jumlah : 0;
    return {
      ...d,
      transaksi: d.transaksi.map((y) => (y.id === id ? { ...y, ...x, nama: x.nama.trim(), keterangan: x.keterangan.trim() } : y)),
      barang: selisih ? d.barang.map((b) => (b.kode === lama.kode ? { ...b, stok: Math.max(0, b.stok + selisih) } : b)) : d.barang,
    };
  }), []);

  const hapusTransaksi = useCallback((id: string) => hapus((d) => ({ ...d, transaksi: d.transaksi.filter((t) => t.id !== id) })), [hapus]);

  /* Pemasukan (fitur web): kiriman, beasiswa, gaji paruh waktu */
  const catatPemasukan = useCallback((x: InputPemasukan) => setData((d) => ({
    ...d,
    pemasukan: [...d.pemasukan, { ...x, id: idBaru(), sumber: x.sumber.trim(), keterangan: x.keterangan.trim() }],
  })), []);
  const ubahPemasukan = useCallback((id: string, x: InputPemasukan) => setData((d) => ({
    ...d,
    pemasukan: d.pemasukan.map((m) => (m.id === id ? { ...m, ...x, sumber: x.sumber.trim(), keterangan: x.keterangan.trim() } : m)),
  })), []);
  const hapusPemasukan = useCallback((id: string) => hapus((d) => ({ ...d, pemasukan: d.pemasukan.filter((m) => m.id !== id) })), [hapus]);

  /* Pengeluaran rutin (fitur web) */
  const simpanRutin = useCallback((x: InputRutin) => setData((d) => {
    const bersih = { ...x, nama: x.nama.trim() };
    if (!x.id) return { ...d, rutin: [...d.rutin, { ...bersih, id: idBaru(), terakhir: "" }] };
    return { ...d, rutin: d.rutin.map((r) => (r.id === x.id ? { ...r, ...bersih, id: r.id } : r)) };
  }), []);
  const hapusRutin = useCallback((id: string) => hapus((d) => ({ ...d, rutin: d.rutin.filter((r) => r.id !== id) })), [hapus]);
  /** Tandai jadwal rutin selesai. catat = true: sekalian dicatat sebagai pengeluaran pada tanggal jadwalnya. */
  const selesaikanRutin = useCallback((item: { id: string; tanggal: string }[], catat: boolean) => setData((d) => {
    const baru: Transaksi[] = [];
    const rutin = d.rutin.map((r) => {
      const milik = item.filter((i) => i.id === r.id).map((i) => i.tanggal).sort();
      if (!milik.length) return r;
      if (catat) for (const tanggal of milik) {
        baru.push({ id: idBaru(), tanggal, kode: "", nama: r.nama, kategori: r.kategori, jumlah: 1, hargaSatuan: r.nominal, total: r.nominal, keterangan: t("Rutin") });
      }
      const akhir = milik[milik.length - 1];
      return { ...r, terakhir: akhir > r.terakhir ? akhir : r.terakhir };
    });
    return { ...d, rutin, transaksi: baru.length ? [...d.transaksi, ...baru] : d.transaksi };
  }), []);

  /* Target tabungan (fitur web) */
  const simpanTarget = useCallback((x: InputTarget, setoranAwal?: InputSetoran) => setData((d) => {
    const bersih = { nama: x.nama.trim(), target: x.target, tenggat: x.tenggat };
    if (x.id) return { ...d, tabungan: d.tabungan.map((tg) => (tg.id === x.id ? { ...tg, ...bersih } : tg)) };
    const setoran = setoranAwal && setoranAwal.jumlah ? [{ ...setoranAwal, id: idBaru(), catatan: setoranAwal.catatan.trim(), awal: true }] : [];
    return { ...d, tabungan: [...d.tabungan, { ...bersih, id: idBaru(), dibuat: hariIni(), setoran }] };
  }), []);
  const hapusTarget = useCallback((id: string) => hapus((d) => ({ ...d, tabungan: d.tabungan.filter((tg) => tg.id !== id) })), [hapus]);
  /** jumlah positif = setor, negatif = ambil dari tabungan. */
  const setorTabungan = useCallback((id: string, x: InputSetoran) => setData((d) => ({
    ...d,
    tabungan: d.tabungan.map((tg) => (tg.id === id ? { ...tg, setoran: [...tg.setoran, { ...x, id: idBaru(), catatan: x.catatan.trim() }] } : tg)),
  })), []);
  const hapusSetoran = useCallback((id: string, idSetoran: string) => hapus((d) => ({
    ...d,
    tabungan: d.tabungan.map((tg) => (tg.id === id ? { ...tg, setoran: tg.setoran.filter((x) => x.id !== idSetoran) } : tg)),
  })), [hapus]);

  /* Utang & patungan (fitur web) */
  /** kategoriKeluar diisi = teman membayari sesuatu, jadi sekalian dicatat sebagai pengeluaran. */
  const simpanUtang = useCallback((x: InputUtang, kategoriKeluar?: string) => setData((d) => {
    const bersih = { arah: x.arah, nama: x.nama.trim(), jumlah: x.jumlah, tanggal: x.tanggal, tenggat: x.tenggat, keterangan: x.keterangan.trim() };
    if (x.id) return { ...d, utang: d.utang.map((u) => (u.id === x.id ? { ...u, ...bersih } : u)) };
    const dibayari = t("Dibayari {nama}", { nama: bersih.nama });
    const transaksi = kategoriKeluar ? [...d.transaksi, {
      id: idBaru(), tanggal: x.tanggal, kode: "", nama: bersih.keterangan || dibayari, kategori: kategoriKeluar,
      jumlah: 1, hargaSatuan: x.jumlah, total: x.jumlah, keterangan: bersih.keterangan ? dibayari : "",
    }] : d.transaksi;
    return { ...d, transaksi, utang: [...d.utang, { ...bersih, id: idBaru(), bayar: [] }] };
  }), []);
  /** Bagianku jadi pengeluaran, bagian tiap teman jadi piutang. */
  const catatPatungan = useCallback((x: InputPatungan) => setData((d) => {
    const nama = x.nama.trim(), orang = x.teman.length + 1;
    const bagian = bagiRata(x.total, orang);
    return {
      ...d,
      transaksi: [...d.transaksi, {
        id: idBaru(), tanggal: x.tanggal, kode: "", nama, kategori: x.kategori, jumlah: 1, hargaSatuan: bagian.aku, total: bagian.aku,
        keterangan: t("Patungan {n} orang", { n: orang }),
      }],
      utang: [...d.utang, ...x.teman.map((n) => ({
        id: idBaru(), arah: "piutang" as const, nama: n.trim(), jumlah: bagian.teman, tanggal: x.tanggal, tenggat: x.tenggat,
        keterangan: t("Patungan {nama}", { nama }), bayar: [],
      }))],
    };
  }), []);
  const hapusUtang = useCallback((id: string) => hapus((d) => ({ ...d, utang: d.utang.filter((u) => u.id !== id) })), [hapus]);
  /** Bayar atau cicil. Tidak pernah melebihi sisanya, walau tombolnya tertekan dua kali. */
  const bayarUtang = useCallback((id: string, x: InputBayar) => setData((d) => ({
    ...d,
    utang: d.utang.map((u) => {
      if (u.id !== id) return u;
      const jumlah = Math.min(x.jumlah, hitungUtang(u).sisa);
      return jumlah > 0 ? { ...u, bayar: [...u.bayar, { ...x, jumlah, id: idBaru(), catatan: x.catatan.trim() }] } : u;
    }),
  })), []);
  const hapusBayar = useCallback((id: string, idBayar: string) => hapus((d) => ({
    ...d,
    utang: d.utang.map((u) => (u.id === id ? { ...u, bayar: u.bayar.filter((x) => x.id !== idBayar) } : u)),
  })), [hapus]);

  /* Menu 10: daftar belanja */
  const tambahBelanja = useCallback((kode: string, jumlah: number, catatan = "") => setData((d) => {
    const ada = d.belanja.find((i) => i.kode === kode);
    const belanja = ada
      ? d.belanja.map((i) => (i.kode === kode ? { ...i, jumlah: i.jumlah + jumlah, catatan: catatan.trim() || i.catatan } : i))
      : [...d.belanja, { kode, jumlah, catatan: catatan.trim() }];
    return { ...d, belanja };
  }), []);

  const ubahBelanja = useCallback((kode: string, jumlah: number, catatan?: string) => setData((d) => ({
    ...d,
    belanja: jumlah <= 0
      ? d.belanja.filter((i) => i.kode !== kode)
      : d.belanja.map((i) => (i.kode === kode ? { ...i, jumlah, catatan: catatan ?? i.catatan } : i)),
  })), []);

  const hapusBelanja = useCallback((kode: string) => hapus((d) => ({ ...d, belanja: d.belanja.filter((i) => i.kode !== kode) })), [hapus]);
  const kosongkanBelanja = useCallback(() => hapus((d) => ({ ...d, belanja: [] })), [hapus]);

  /** Tambah otomatis semua barang yang stoknya ≤ minimum. Mengembalikan jumlah barang baru di daftar. */
  const tambahOtomatis = useCallback(() => {
    const baru = data.barang.filter((b) => perluBeli(b) && !data.belanja.some((i) => i.kode === b.kode));
    if (baru.length) {
      setData((d) => ({
        ...d,
        belanja: [
          ...d.belanja,
          ...d.barang
            .filter((b) => perluBeli(b) && !d.belanja.some((i) => i.kode === b.kode))
            .map((b) => ({ kode: b.kode, jumlah: saranJumlahBeli(b), catatan: t("Stok menipis") })),
        ],
      }));
    }
    return baru.length;
  }, [data]);

  /* Menu 8: muat katalog dari file */
  const muatKatalog = useCallback((barang: Barang[]) => setData((d) => ({
    ...d,
    barang,
    belanja: d.belanja.filter((i) => barang.some((b) => b.kode === i.kode)),
  })), []);

  /** Cadangan lama menyimpan bulan lama; setelah dimuat tetap mulai dari bulan ini. */
  const gantiSemua = useCallback((baru: DataDormWise) => setData(keBulanIni(baru)), []);
  const muatContoh = useCallback(() => setData((d) => {
    const c = buatDataContoh();
    return { ...c, pengaturan: { ...c.pengaturan, tema: d.pengaturan.tema, palet: d.pengaturan.palet, nama: d.pengaturan.nama } };
  }), []);
  const hapusSemua = useCallback(() => hapus((d) => ({ versi: 1, barang: [], transaksi: [], belanja: [], pemasukan: [], rutin: [], tabungan: [], utang: [], pengaturan: d.pengaturan })), [hapus]);

  const aksi = useMemo(() => ({
    aturPengaturan, simpanBarang, hapusBarang, pakaiStok, catatPembelian, catatLain, ubahTransaksi, hapusTransaksi,
    catatPemasukan, ubahPemasukan, hapusPemasukan, simpanRutin, hapusRutin, selesaikanRutin, simpanTarget, hapusTarget, setorTabungan, hapusSetoran, simpanUtang, catatPatungan, hapusUtang, bayarUtang, hapusBayar, tambahBelanja, ubahBelanja, hapusBelanja, kosongkanBelanja, muatKatalog, gantiSemua, muatContoh, hapusSemua, mulai, keGerbang, buangRusak,
  }), [aturPengaturan, simpanBarang, hapusBarang, pakaiStok, catatPembelian, catatLain, ubahTransaksi, hapusTransaksi,
    catatPemasukan, ubahPemasukan, hapusPemasukan, simpanRutin, hapusRutin, selesaikanRutin, simpanTarget, hapusTarget, setorTabungan, hapusSetoran, simpanUtang, catatPatungan, hapusUtang, bayarUtang, hapusBayar, tambahBelanja, ubahBelanja, hapusBelanja, kosongkanBelanja, muatKatalog, gantiSemua, muatContoh, hapusSemua, mulai, keGerbang, buangRusak]);

  return { data, gagalSimpan, rusak, siap, aksi: { ...aksi, tambahOtomatis } };
}

export type AksiDormWise = ReturnType<typeof useDormWise>["aksi"];
