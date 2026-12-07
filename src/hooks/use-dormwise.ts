import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buatDataContoh,
  dataKosong,
  perluBeli,
  saranJumlahBeli,
  urutKode,
  validasiCadangan,
  type Barang,
  type DataDormWise,
  type Pengaturan,
  type Transaksi,
} from "@/lib/dormwise";
import { t } from "@/lib/i18n";

/** Menu 9 versi web: data disimpan otomatis di localStorage browser. */
const KUNCI = "dormwise:data:v1";

/** null artinya belum pernah dipakai di browser ini: tampilkan gerbang awal. */
function muat(): DataDormWise | null {
  try {
    const raw = window.localStorage.getItem(KUNCI);
    if (raw) return validasiCadangan(JSON.parse(raw));
  } catch {
    /* data rusak atau storage diblokir: kembali ke gerbang awal */
  }
  return null;
}

const idBaru = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export interface InputPembelian { kode: string; jumlah: number; hargaSatuan: number; tanggal: string; keterangan: string; perbaruiHarga?: boolean }
export interface InputLain { nama: string; kategori: string; total: number; tanggal: string; keterangan: string }

export function useDormWise() {
  const [awal] = useState(muat);
  const [data, setData] = useState<DataDormWise>(() => awal ?? dataKosong());
  /** false selama gerbang awal tampil; data baru disimpan setelah pengguna memilih. */
  const [siap, setSiap] = useState(awal !== null);
  const [gagalSimpan, setGagalSimpan] = useState(false);

  useEffect(() => {
    if (!siap) return;
    try {
      window.localStorage.setItem(KUNCI, JSON.stringify(data));
      setGagalSimpan(false);
    } catch {
      setGagalSimpan(true);
    }
  }, [data, siap]);

  /** Gerbang awal: mulai dengan data pilihan (kosong, dari file, atau contoh). */
  const mulai = useCallback((d: DataDormWise) => { setData(d); setSiap(true); }, []);
  /** Kembali ke gerbang awal; data di browser ini dihapus, tema & palet dipertahankan. */
  const keGerbang = useCallback(() => {
    try { window.localStorage.removeItem(KUNCI); } catch { /* abaikan */ }
    setData((d) => dataKosong({ tema: d.pengaturan.tema, palet: d.pengaturan.palet }));
    setSiap(false);
  }, []);

  const aturPengaturan = useCallback((p: Partial<Pengaturan>) => setData((d) => ({ ...d, pengaturan: { ...d.pengaturan, ...p } })), []);

  const simpanBarang = useCallback((b: Barang, kodeLama?: string) => setData((d) => {
    const lama = kodeLama ?? b.kode;
    const barang = [...d.barang.filter((x) => x.kode !== lama), b].sort(urutKode);
    const belanja = lama !== b.kode ? d.belanja.map((i) => (i.kode === lama ? { ...i, kode: b.kode } : i)) : d.belanja;
    return { ...d, barang, belanja };
  }), []);

  const hapusBarang = useCallback((kode: string) => setData((d) => ({
    ...d,
    barang: d.barang.filter((b) => b.kode !== kode),
    belanja: d.belanja.filter((i) => i.kode !== kode),
  })), []);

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

  const hapusTransaksi = useCallback((id: string) => setData((d) => ({ ...d, transaksi: d.transaksi.filter((t) => t.id !== id) })), []);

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

  const hapusBelanja = useCallback((kode: string) => setData((d) => ({ ...d, belanja: d.belanja.filter((i) => i.kode !== kode) })), []);
  const kosongkanBelanja = useCallback(() => setData((d) => ({ ...d, belanja: [] })), []);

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

  const gantiSemua = useCallback((baru: DataDormWise) => setData(baru), []);
  const muatContoh = useCallback(() => setData((d) => {
    const c = buatDataContoh();
    return { ...c, pengaturan: { ...c.pengaturan, tema: d.pengaturan.tema, palet: d.pengaturan.palet, nama: d.pengaturan.nama } };
  }), []);
  const hapusSemua = useCallback(() => setData((d) => ({ versi: 1, barang: [], transaksi: [], belanja: [], pengaturan: d.pengaturan })), []);

  const aksi = useMemo(() => ({
    aturPengaturan, simpanBarang, hapusBarang, pakaiStok, catatPembelian, catatLain, hapusTransaksi,
    tambahBelanja, ubahBelanja, hapusBelanja, kosongkanBelanja, muatKatalog, gantiSemua, muatContoh, hapusSemua, mulai, keGerbang,
  }), [aturPengaturan, simpanBarang, hapusBarang, pakaiStok, catatPembelian, catatLain, hapusTransaksi,
    tambahBelanja, ubahBelanja, hapusBelanja, kosongkanBelanja, muatKatalog, gantiSemua, muatContoh, hapusSemua, mulai, keGerbang]);

  return { data, gagalSimpan, siap, aksi: { ...aksi, tambahOtomatis } };
}

export type AksiDormWise = ReturnType<typeof useDormWise>["aksi"];
