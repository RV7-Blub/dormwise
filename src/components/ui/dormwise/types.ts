export type View = "ringkasan" | "pengeluaran" | "stok" | "belanja" | "pengaturan";

export type ToastTone = "ok" | "warn";
export type ToastFn = (text: string, tone?: ToastTone) => void;

/** Cara membuka lembar "Catat pengeluaran" dari halaman mana pun. */
export interface CatatAwal {
  mode: "beli" | "lain";
  kode?: string;
  jumlah?: number;
  dariBelanja?: boolean;
  /** id transaksi yang diubah; kosong = mencatat transaksi baru. */
  ubah?: string;
}
