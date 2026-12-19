/** Fitur khusus versi desktop (Electron), lewat electron/preload.cjs. Di versi web nilainya undefined. */

export interface InfoCadangan {
  nyala: boolean;
  folder: string;
  jumlah: number;
  terakhir: { file: string; waktu: number } | null;
}

export type AlasanCadangan = "mati" | "tanpa-jendela" | "gagal-baca" | "belum-ada-data" | "data-rusak" | "data-kosong" | "gagal-tulis" | "sama";

export interface DesktopAPI {
  cadangan: {
    info: () => Promise<InfoCadangan>;
    atur: (nyala: boolean) => Promise<InfoCadangan>;
    sekarang: () => Promise<{ hasil: { ok: boolean; alasan?: AlasanCadangan; file?: string }; info: InfoCadangan }>;
    bukaFolder: () => Promise<boolean>;
  };
}

export const desktop: DesktopAPI | undefined = (globalThis as { dormwiseDesktop?: DesktopAPI }).dormwiseDesktop;

/** true kalau DormWise dibuka sebagai aplikasi desktop. */
export const diDesktop = !!desktop;
