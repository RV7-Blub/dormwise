/* =========================================================================
   Anggaran per kategori: batas bulanan untuk tiap kategori pengeluaran,
   plus statistik terpakai, sisa, rata-rata 3 bulan, dan perkiraan akhir bulan.
   Batas 0 / tidak diisi = kategori tanpa batas.
   ========================================================================= */
import {
  KATEGORI_BARANG,
  KATEGORI_LAIN,
  bulanIni,
  geserBulan,
  hariBerjalan,
  jumlahHari,
  statusAnggaran,
  trxBulan,
  type DataDormWise,
  type LevelAnggaran,
  type Transaksi,
} from "./dormwise";
import { sisaBulanIni } from "./rutin";

export interface StatKategori {
  kategori: string;
  terpakai: number;
  /** 0 = tanpa batas */
  batas: number;
  rasio: number;
  level: LevelAnggaran;
  sisa: number;
  /** Rata-rata per bulan dari 3 bulan sebelumnya (bulan yang ada catatannya saja). */
  rata3: number;
  /**
   * Bulan berjalan: terpakai + sisa tagihan rutin kategori ini bulan ini + (pengeluaran tidak rutin per hari × sisa hari).
   * Tagihan sekali bayar (token listrik, kos) jadi tidak ikut dikali jumlah hari. Bulan lain: sama dengan terpakai.
   */
  perkiraan: number;
  jumlahTransaksi: number;
}

const jumlahPer = (l: Transaksi[]) => {
  const m = new Map<string, { total: number; n: number }>();
  for (const t of l) {
    const x = m.get(t.kategori) ?? { total: 0, n: 0 };
    x.total += t.total;
    x.n += 1;
    m.set(t.kategori, x);
  }
  return m;
};

/** Rata-rata 3 bulan sebelum ym per kategori. Bulan tanpa catatan sama sekali tidak ikut dihitung. */
export function rataTigaBulan(trx: Transaksi[], ym: string) {
  const bulan = [1, 2, 3].map((n) => trxBulan(trx, geserBulan(ym, -n))).filter((l) => l.length > 0);
  const total = new Map<string, number>();
  for (const l of bulan) for (const [k, v] of jumlahPer(l)) total.set(k, (total.get(k) ?? 0) + v.total);
  return new Map([...total].map(([k, v]) => [k, bulan.length ? v / bulan.length : 0]));
}

/** Semua kategori yang dikenal: bawaan, kategori barang, kategori transaksi, dan yang punya batas. */
export function semuaKategori(data: DataDormWise) {
  return [...new Set([
    ...KATEGORI_LAIN, ...KATEGORI_BARANG,
    ...data.barang.map((b) => b.kategori), ...data.transaksi.map((t) => t.kategori),
    ...Object.keys(data.pengaturan.anggaranKategori),
  ])];
}

/** Statistik per kategori di bulan ym: yang punya batas (persen terbesar dulu), lalu yang tanpa batas (terbesar dulu). */
export function statKategori(data: DataDormWise, ym: string): StatKategori[] {
  const batasPer = data.pengaturan.anggaranKategori;
  const per = jumlahPer(trxBulan(data.transaksi, ym));
  const rata = rataTigaBulan(data.transaksi, ym);
  const hb = hariBerjalan(ym);
  const berjalan = ym === bulanIni();
  const kategori = [...new Set([...Object.keys(batasPer).filter((k) => batasPer[k] > 0), ...per.keys()])];
  const listBulan = trxBulan(data.transaksi, ym);
  /* transaksi yang berasal dari tagihan rutin: nama & kategori sama dengan salah satu tagihan */
  const rutinKey = new Set(data.rutin.map((r) => `${r.kategori}\u0000${r.nama.trim().toLowerCase()}`));
  const dariRutin = (t: Transaksi) => rutinKey.has(`${t.kategori}\u0000${t.nama.trim().toLowerCase()}`);
  const sisaHari = berjalan ? jumlahHari(ym) - hb : 0;
  const perkiraanDari = (k: string, terpakai: number) => {
    if (!berjalan || !hb) return terpakai;
    const variabel = listBulan.filter((t) => t.kategori === k && !dariRutin(t)).reduce((s, t) => s + t.total, 0);
    const tagihanLagi = data.rutin.filter((r) => r.kategori === k).reduce((s, r) => s + sisaBulanIni(r).length * r.nominal, 0);
    return terpakai + tagihanLagi + (variabel / hb) * sisaHari;
  };
  const hasil = kategori.map((k) => {
    const terpakai = per.get(k)?.total ?? 0;
    const batas = batasPer[k] ?? 0;
    const st = statusAnggaran(terpakai, batas);
    return {
      kategori: k, terpakai, batas, rasio: st.rasio, level: batas > 0 ? st.level : ("aman" as LevelAnggaran), sisa: st.sisa,
      rata3: rata.get(k) ?? 0,
      perkiraan: perkiraanDari(k, terpakai),
      jumlahTransaksi: per.get(k)?.n ?? 0,
    };
  });
  return hasil.sort((a, b) => (Number(b.batas > 0) - Number(a.batas > 0)) || (a.batas > 0 ? b.rasio - a.rasio : b.terpakai - a.terpakai));
}

/** Kategori yang sudah ≥ 90% atau lewat batas. */
export const kategoriWaspada = (data: DataDormWise, ym: string) => statKategori(data, ym).filter((s) => s.batas > 0 && s.level !== "aman");

/** Total semua batas kategori. */
export const totalBatas = (b: Record<string, number>) => Object.values(b).reduce((s, v) => s + (v > 0 ? v : 0), 0);
