/* =========================================================================
   Ganti bahasa (i18n) DormWise.
   Teks sumber tetap bahasa Indonesia di dalam kode: t("Simpan").
   Bahasa lain cukup punya kamus "teks Indonesia → terjemahan" (lihat i18n-en.ts).
   Teks yang belum ada di kamus otomatis tampil dalam bahasa Indonesia.
   ========================================================================= */
import { Fragment, createElement, useSyncExternalStore, type ReactNode } from "react";
import { EN } from "./i18n-en";

export type Bahasa = "id" | "en";
export type Isian = Record<string, string | number>;
/** Terjemahan bisa berupa teks biasa atau fungsi (untuk bentuk jamak, misalnya "1 item" / "2 items"). */
export type Kamus = Record<string, string | ((v: Isian) => string)>;

export const BAHASA_OPSI: { id: Bahasa; label: string; pendek: string }[] = [
  { id: "id", label: "Indonesia", pendek: "ID" },
  { id: "en", label: "English", pendek: "EN" },
];

const KAMUS: Record<Exclude<Bahasa, "id">, Kamus> = { en: EN };
const KUNCI = "dormwise:bahasa";

/** Pilihan tersimpan; kalau belum pernah memilih, ikuti bahasa browser. */
function deteksi(): Bahasa {
  try {
    const s = window.localStorage.getItem(KUNCI);
    if (s === "id" || s === "en") return s;
  } catch { /* storage diblokir */ }
  const nav = typeof navigator !== "undefined" ? navigator.languages?.[0] ?? navigator.language ?? "" : "";
  return /^(id|ms)\b/i.test(nav) || !nav ? "id" : "en";
}

let aktif: Bahasa = typeof window !== "undefined" ? deteksi() : "id";
const pendengar = new Set<() => void>();

function terapkanDokumen() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = aktif;
  document.title = t("DormWise · Keuangan Anak Kos");
  document.querySelector('meta[name="description"]')?.setAttribute("content", t("DormWise: catat pengeluaran, pantau anggaran, dan kelola stok kebutuhan anak kos."));
}

export const bahasaAktif = () => aktif;
/** Locale untuk format angka & urutan teks. */
export const lokal = () => (aktif === "en" ? "en-US" : "id-ID");

export function aturBahasa(b: Bahasa) {
  if (b === aktif) return;
  aktif = b;
  try { window.localStorage.setItem(KUNCI, b); } catch { /* abaikan */ }
  terapkanDokumen();
  pendengar.forEach((f) => f());
}

/** Dipakai di komponen paling atas supaya seluruh tampilan dirender ulang saat bahasa diganti. */
export function useBahasa(): Bahasa {
  return useSyncExternalStore(
    (f) => { pendengar.add(f); return () => { pendengar.delete(f); }; },
    () => aktif,
    () => aktif,
  );
}

const isi = (s: string, v: Isian) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/** Terjemahkan teks Indonesia ke bahasa aktif. Isian ditulis {nama}: t("Sisa {uang}", { uang }). */
export function t(teks: string, v: Isian = {}): string {
  if (aktif === "id") return isi(teks, v);
  const hasil = KAMUS[aktif][teks];
  if (hasil === undefined) {
    if (import.meta.env.DEV) console.warn(`[i18n] belum ada terjemahan ${aktif}:`, teks);
    return isi(teks, v);
  }
  return isi(typeof hasil === "function" ? hasil(v) : hasil, v);
}

/** Seperti t(), tapi isiannya boleh elemen JSX: tx("Kode {kode} ditemukan", { kode: <b>MIE01</b> }). */
export function tx(teks: string, v: Record<string, ReactNode>): ReactNode[] {
  const polos: Isian = {};
  for (const [k, x] of Object.entries(v)) if (typeof x === "string" || typeof x === "number") polos[k] = x;
  const kerangka = t(teks, polos);
  return kerangka.split(/(\{\w+\})/g).map((bagian, i) => {
    const m = /^\{(\w+)\}$/.exec(bagian);
    return createElement(Fragment, { key: i }, m && m[1] in v ? v[m[1]] : bagian);
  });
}

/* judul tab & lang dokumen ikut bahasa sejak awal dimuat */
terapkanDokumen();
