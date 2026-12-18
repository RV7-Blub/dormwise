/* =========================================================================
   Pengeluaran rutin: menghitung jadwal tagihan yang berulang.
   - Jatuh tempo  = jadwal sejak (terakhir + 1 hari, atau tanggal mulai) sampai hari ini.
   - Sisa bulan ini = jadwal setelah hari ini sampai akhir bulan.
   Mencatat atau melewati sebuah jadwal memajukan `terakhir`, jadi jadwal itu tidak muncul lagi.
   ========================================================================= */
import { bahasaAktif, t } from "./i18n";
import { hariIni, hariKe, jumlahHari, keTanggal, pad, type Rutin } from "./dormwise";

const HARI_PANJANG: Record<"id" | "en", string[]> = {
  id: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};
export const namaHari = (i: number) => HARI_PANJANG[bahasaAktif()][i] ?? "";

export function tambahHari(tgl: string, n: number) {
  const [y, m, d] = tgl.split("-").map(Number);
  return keTanggal(new Date(y, m - 1, d + n));
}
const maks = (a: string, b: string) => (a > b ? a : b);
const akhirBulan = (tgl: string) => `${tgl.slice(0, 7)}-${pad(jumlahHari(tgl.slice(0, 7)))}`;

/** Apakah tanggal tgl termasuk jadwal r. Tanggal 31 di bulan 30 hari = hari terakhir bulan itu. */
export function cocok(r: Pick<Rutin, "frekuensi" | "hari">, tgl: string) {
  if (r.frekuensi === "mingguan") return hariKe(tgl) === r.hari;
  return Number(tgl.slice(8, 10)) === Math.min(r.hari, jumlahHari(tgl.slice(0, 7)));
}

/** Semua jadwal r dari `dari` sampai `sampai` (keduanya ikut), paling jauh 400 hari. */
export function jadwal(r: Pick<Rutin, "frekuensi" | "hari">, dari: string, sampai: string) {
  const hasil: string[] = [];
  let tgl = dari;
  for (let i = 0; i < 400 && tgl <= sampai; i++) {
    if (cocok(r, tgl)) hasil.push(tgl);
    tgl = tambahHari(tgl, 1);
  }
  return hasil;
}

const awalHitung = (r: Rutin) => (r.terakhir ? maks(tambahHari(r.terakhir, 1), r.mulai) : r.mulai);

/** Jadwal yang sudah lewat tapi belum dicatat atau dilewati, paling lama dulu. */
export const jatuhTempo = (r: Rutin, hari = hariIni()) => (r.aktif ? jadwal(r, awalHitung(r), hari) : []);

/** Jadwal setelah hari ini sampai akhir bulan ini. */
export const sisaBulanIni = (r: Rutin, hari = hariIni()) =>
  r.aktif ? jadwal(r, maks(awalHitung(r), tambahHari(hari, 1)), akhirBulan(hari)) : [];

/** Jadwal berikutnya setelah hari ini (dalam 40 hari ke depan). */
export const berikutnya = (r: Rutin, hari = hariIni()): string | undefined =>
  r.aktif ? jadwal(r, maks(awalHitung(r), tambahHari(hari, 1)), tambahHari(hari, 40))[0] : undefined;

/** Perkiraan biaya per bulan: mingguan dihitung 52 minggu / 12 bulan. */
export const perkiraanBulanan = (r: Rutin) => (r.frekuensi === "bulanan" ? r.nominal : Math.round((r.nominal * 52) / 12));

export const labelJadwal = (r: Pick<Rutin, "frekuensi" | "hari">) =>
  r.frekuensi === "bulanan" ? t("Tiap tanggal {n}", { n: r.hari }) : t("Tiap {hari}", { hari: namaHari(r.hari) });

/** Semua tagihan jatuh tempo dari daftar rutin, paling lama dulu. */
export function semuaJatuhTempo(daftar: Rutin[], hari = hariIni()) {
  return daftar
    .flatMap((r) => jatuhTempo(r, hari).map((tanggal) => ({ rutin: r, tanggal })))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.rutin.nama.localeCompare(b.rutin.nama));
}
