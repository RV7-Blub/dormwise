export type View = "ringkasan" | "pengeluaran" | "stok" | "belanja" | "pengaturan";

export type ToastTone = "ok" | "warn";
/** batal diisi = pemberitahuan punya tombol "Batalkan hapus". */
export type ToastFn = (text: string, tone?: ToastTone, batal?: () => void) => void;

/** Membuka lembar tagihan rutin; ubah = id rutin yang diubah. */
export interface CatatRutin {
  ubah?: string;
}

/** Tab di halaman Pengeluaran. */
export type JenisRiwayat = "keluar" | "masuk" | "rutin";

/** Membuka lembar "Catat pemasukan"; ubah = id pemasukan yang diubah. */
export interface CatatMasuk {
  ubah?: string;
}

/** Cara membuka lembar "Catat pengeluaran" dari halaman mana pun. */
export interface CatatAwal {
  mode: "beli" | "lain";
  kode?: string;
  jumlah?: number;
  dariBelanja?: boolean;
  /** id transaksi yang diubah; kosong = mencatat transaksi baru. */
  ubah?: string;
}
