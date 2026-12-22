/* =========================================================================
   Utang-piutang dan patungan: sisa, tenggat, pembagian rata, dan ekspor CSV.
   Pengaruhnya ke Sisa uang dihitung oleh kasUtangBulan() di dormwise.ts.
   ========================================================================= */
import { hariIni, type Utang } from "./dormwise";
import { selisihHari } from "./tabungan";

export interface HitungUtang {
  dibayar: number;
  sisa: number;
  lunas: boolean;
  rasio: number;
  /** null = tanpa tenggat atau sudah lunas. Negatif = tenggat sudah lewat. */
  hariTersisa: number | null;
}

export function hitungUtang(u: Utang, hari = hariIni()): HitungUtang {
  const dibayar = u.bayar.reduce((s, x) => s + x.jumlah, 0);
  const sisa = Math.max(0, u.jumlah - dibayar);
  return { dibayar, sisa, lunas: sisa === 0, rasio: Math.min(1, dibayar / u.jumlah), hariTersisa: u.tenggat && sisa > 0 ? selisihHari(hari, u.tenggat) : null };
}

/** Total sisa yang belum lunas untuk satu arah. */
export const totalSisa = (l: Utang[], arah: Utang["arah"]) =>
  l.filter((u) => u.arah === arah).reduce((s, u) => s + hitungUtang(u).sisa, 0);

/** Belum lunas dan tenggatnya hari ini atau sudah lewat, paling lama dulu. */
export const utangJatuhTempo = (l: Utang[], hari = hariIni()) =>
  l.filter((u) => { const n = hitungUtang(u, hari).hariTersisa; return n !== null && n <= 0; }).sort((a, b) => a.tenggat.localeCompare(b.tenggat));

/** Belum lunas dulu, lalu tenggat terdekat, lalu yang paling lama dicatat. */
export const urutUtang = (l: Utang[]) => [...l].sort((a, b) =>
  Number(hitungUtang(a).lunas) - Number(hitungUtang(b).lunas)
  || (a.tenggat || "9999").localeCompare(b.tenggat || "9999") || a.tanggal.localeCompare(b.tanggal));

/** Bagi rata dalam rupiah bulat. Selisih pembulatan masuk ke bagian sendiri, supaya jumlahnya selalu pas. */
export function bagiRata(total: number, orang: number) {
  const teman = Math.floor(total / orang);
  return { teman, aku: total - teman * (orang - 1) };
}

/** "Budi, Sari" → ["Budi", "Sari"] */
export const uraikanNama = (teks: string) => teks.split(",").map((s) => s.trim()).filter(Boolean);

export function keCSVUtang(l: Utang[]) {
  const esc = (v: string | number) => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const rows: (string | number)[][] = [
    ["tanggal", "jenis", "teman", "jumlah", "dibayar", "sisa", "tenggat", "keterangan"],
    ...l.map((u) => { const h = hitungUtang(u); return [u.tanggal, u.arah, u.nama, u.jumlah, h.dibayar, h.sisa, u.tenggat, u.keterangan]; }),
  ];
  return rows.map((r) => r.map(esc).join(",")).join("\n") + "\n";
}
