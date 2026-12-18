/* =========================================================================
   Target tabungan: kalkulasi progres, kebutuhan per bulan/minggu/hari,
   laju setoran, perkiraan tanggal tercapai, dan cek realistis terhadap
   rata-rata sisa uang (pemasukan − pengeluaran) 3 bulan terakhir.
   ========================================================================= */
import { arusKas, geserBulan, hariIni, type DataDormWise, type TargetTabungan } from "./dormwise";
import { tambahHari } from "./rutin";

/** Rata-rata panjang bulan dalam hari (365,25 / 12). */
const HARI_SEBULAN = 30.4375;

/** Selisih hari dari a ke b (b − a). Negatif kalau b sebelum a. */
export function selisihHari(a: string, b: string) {
  const ke = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((ke(b) - ke(a)) / 86_400_000);
}

export type StatusTarget = "tercapai" | "lewat" | "sesuai" | "kurang" | "bebas" | "belum";

export interface HitungTarget {
  terkumpul: number;
  sisa: number;
  rasio: number;
  tercapai: boolean;
  /** null = tanpa tenggat. Negatif = tenggat sudah lewat. */
  hariTersisa: number | null;
  /** Kebutuhan supaya tercapai tepat di tenggat (null kalau tanpa tenggat / sudah tercapai / tenggat lewat). */
  perBulan: number | null;
  perMinggu: number | null;
  perHari: number | null;
  /** Rata-rata setoran bersih per bulan sejak setoran pertama; null kalau belum ada setoran. */
  laju: number | null;
  /** Perkiraan tanggal tercapai dengan laju sekarang; null kalau tidak bisa dihitung. */
  perkiraan: string | null;
  status: StatusTarget;
  /** Setoran bersih bulan ini. */
  bulanIni: number;
}

export function hitungTarget(tg: TargetTabungan, hari = hariIni()): HitungTarget {
  const terkumpul = Math.max(0, tg.setoran.reduce((s, x) => s + x.jumlah, 0));
  const sisa = Math.max(0, tg.target - terkumpul);
  const tercapai = terkumpul >= tg.target;
  const hariTersisa = tg.tenggat ? selisihHari(hari, tg.tenggat) : null;
  const bisaHitung = hariTersisa !== null && hariTersisa >= 0 && !tercapai;
  const perBulan = bisaHitung ? sisa / Math.max(1, hariTersisa / HARI_SEBULAN) : null;
  const perMinggu = bisaHitung ? sisa / Math.max(1, Math.ceil(hariTersisa / 7)) : null;
  const perHari = bisaHitung ? sisa / Math.max(1, hariTersisa) : null;

  /* laju hanya dari setoran rutin; uang yang sudah terkumpul sebelum target dibuat (awal) tidak dihitung */
  const rutin = tg.setoran.filter((x) => !x.awal).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const pertama = rutin[0]?.tanggal;
  const bersih = rutin.reduce((s, x) => s + x.jumlah, 0);
  /* minimal dihitung 1 bulan, supaya setoran pertama tidak dianggap laju yang sangat besar */
  const bulanBerjalan = pertama ? Math.max(1, (selisihHari(pertama, hari) + 1) / HARI_SEBULAN) : 0;
  const laju = pertama && bersih > 0 ? bersih / bulanBerjalan : null;
  const perkiraan = tercapai ? hari : laju && laju > 0 ? tambahHari(hari, Math.ceil((sisa / laju) * HARI_SEBULAN)) : null;

  const status: StatusTarget = tercapai ? "tercapai"
    : hariTersisa !== null && hariTersisa < 0 ? "lewat"
    : !tg.tenggat ? (laju ? "bebas" : "belum")
    : perkiraan && perkiraan <= tg.tenggat ? "sesuai"
    : laju ? "kurang" : "belum";

  const ym = hari.slice(0, 7);
  const bulanIni = tg.setoran.filter((x) => !x.awal && x.tanggal.startsWith(ym)).reduce((s, x) => s + x.jumlah, 0);
  return { terkumpul, sisa, rasio: tg.target > 0 ? terkumpul / tg.target : 0, tercapai, hariTersisa, perBulan, perMinggu, perHari, laju, perkiraan, status, bulanIni };
}

/**
 * Rata-rata sisa uang (pemasukan − pengeluaran, sebelum ditabung) per bulan dari 3 bulan sebelum bulan ini.
 * Bulan tanpa catatan pemasukan maupun pengeluaran tidak ikut dihitung. null = belum ada data.
 */
export function rataSisaUang(data: DataDormWise, hari = hariIni()) {
  const ym = hari.slice(0, 7);
  const bulan = [1, 2, 3].map((n) => arusKas({ transaksi: data.transaksi, pemasukan: data.pemasukan }, geserBulan(ym, -n)))
    .filter((k) => k.masuk > 0 || k.keluar > 0);
  if (!bulan.length || !bulan.some((k) => k.masuk > 0)) return null;
  return bulan.reduce((s, k) => s + (k.masuk - k.keluar), 0) / bulan.length;
}

/** Tenggat yang realistis kalau tiap bulan menabung `perBulan`. */
export const tenggatRealistis = (sisa: number, perBulan: number, hari = hariIni()) =>
  perBulan > 0 ? tambahHari(hari, Math.ceil((sisa / perBulan) * HARI_SEBULAN)) : null;

/** Kebutuhan per bulan semua target aktif yang bertenggat. */
export const kebutuhanBulanan = (l: TargetTabungan[], hari = hariIni()) =>
  l.reduce((s, tg) => s + (hitungTarget(tg, hari).perBulan ?? 0), 0);
