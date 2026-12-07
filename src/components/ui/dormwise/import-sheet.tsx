import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Database, TriangleAlert, Upload } from "lucide-react";
import {
  CONTOH_TSV,
  angka,
  bacaKatalogTSV,
  gabungKatalog,
  rupiah,
  validasiCadangan,
  type BarangMasuk,
  type BarisSalah,
  type DataDormWise,
} from "@/lib/dormwise";
import { t, tx } from "@/lib/i18n";
import { bacaTeksFile, fileExcel, TERIMA_FILE_KATALOG } from "@/lib/xlsx";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { CALM, Segmented, Sheet } from "./primitives";
import type { ToastFn } from "./types";

type Sumber =
  | { jenis: "katalog"; nama: string; valid: BarangMasuk[]; salah: BarisSalah[] }
  | { jenis: "cadangan"; nama: string; data: DataDormWise };

/**
 * Menu 8 "Muat data dari file": satu pintu impor di Ringkasan.
 * Menerima cadangan DormWise (.json, mengganti semua data) atau katalog barang
 * (.xlsx / .tsv, digabung atau mengganti katalog).
 */
export function ImportSheet({ open, data, aksi, onClose, toast }: {
  open: boolean; data: DataDormWise; aksi: AksiDormWise; onClose: () => void; toast: ToastFn;
}) {
  const [sumber, setSumber] = useState<Sumber | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [mode, setMode] = useState<"gabung" | "ganti">("gabung");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setSumber(null); setGalat(null); setMode("gabung"); } }, [open]);

  const baca = (nama: string, teks: string) => {
    setGalat(null);
    let obj: unknown = undefined;
    if (!fileExcel(nama)) {
      try { obj = JSON.parse(teks); } catch { /* bukan JSON: coba sebagai katalog TSV */ }
    }
    if (obj !== undefined) {
      const d = validasiCadangan(obj);
      if (!d) { setSumber(null); setGalat(t("{nama} bukan cadangan DormWise yang dikenali.", { nama })); return; }
      setSumber({ jenis: "cadangan", nama, data: d });
      return;
    }
    setSumber({ jenis: "katalog", nama, ...bacaKatalogTSV(teks) });
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5_000_000) { setSumber(null); setGalat(t("File terlalu besar (maksimal 5 MB).")); return; }
    bacaTeksFile(file).then((teks) => baca(file.name, teks)).catch((err: unknown) => {
      setSumber(null);
      setGalat(err instanceof Error && fileExcel(file.name) ? err.message : t("File tidak bisa dibaca."));
    });
  };

  const bisa = sumber?.jenis === "cadangan" || !!(sumber?.jenis === "katalog" && sumber.valid.length);
  const muat = () => {
    if (!sumber) return;
    if (sumber.jenis === "cadangan") {
      aksi.gantiSemua(sumber.data);
      toast(t("Cadangan dipulihkan: {barang} barang, {trx} transaksi", { barang: sumber.data.barang.length, trx: sumber.data.transaksi.length }));
      onClose();
      return;
    }
    if (!sumber.valid.length) return;
    const h = gabungKatalog(data.barang, sumber.valid, mode);
    aksi.muatKatalog(h.barang);
    toast(mode === "ganti" ? t("Katalog diganti: {n} barang", { n: h.ditambah }) : t("Katalog digabung: {baru} baru, {lama} diperbarui", { baru: h.ditambah, lama: h.diperbarui }));
    if (h.perubahanHarga.length) {
      const c = h.perubahanHarga[0];
      toast(t("{n} harga acuan berubah, misalnya {nama}: {dari} → {ke}", { n: h.perubahanHarga.length, nama: c.nama, dari: rupiah(c.dari), ke: rupiah(c.ke) }));
    }
    onClose();
  };
  const labelMuat = !sumber ? t("Impor")
    : sumber.jenis === "cadangan" ? t("Pulihkan cadangan")
    : t("Muat {n} barang", { n: sumber.valid.length });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={t("Impor file")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" disabled={!bisa} onClick={muat}>{labelMuat}</button>
      </>}
    >
      <ul className="dw-muted m-0 grid list-disc gap-1 pl-5 text-[13.5px]">
        <li><b className="text-[var(--dw-text)]">{t("Cadangan DormWise (.json)")}</b>: {t("memulihkan semua barang, transaksi, dan daftar belanja.")}</li>
        <li>
          <b className="text-[var(--dw-text)]">{t("Katalog barang (.xlsx / .tsv)")}</b>: {tx("kolom {kolom}.", { kolom: <span className="dw-mono">kode, nama, kategori, harga, stok, stok_min</span> })}{" "}
          {tx("Kolom stok boleh kosong. Baris judul dan baris berawalan {pagar} diabaikan. Untuk Excel, yang dibaca sheet pertamanya.", { pagar: <span className="dw-mono">#</span> })}
        </li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <input ref={fileRef} type="file" accept={`.json,application/json,${TERIMA_FILE_KATALOG}`} className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden="true" />
        <button type="button" className="dw-btn dw-btn-ink" onClick={() => fileRef.current?.click()}><Upload size={16} aria-hidden="true" />{t("Pilih file .json / .xlsx / .tsv")}</button>
        {Object.entries(CONTOH_TSV).map(([k, c]) => (
          <button key={k} type="button" className="dw-btn dw-btn-sm" onClick={() => baca(t("{nama} (contoh)", { nama: t(c.label) }), c.isi)}>{t(c.label)}</button>
        ))}
      </div>

      {galat && (
        <motion.p role="alert" className="dw-banner" data-s="lewat" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: CALM }}>
          <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />{galat}
        </motion.p>
      )}

      {sumber?.jenis === "cadangan" && (
        <motion.div className="grid gap-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: CALM }}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="dw-well grid h-11 w-11 flex-none place-items-center rounded-[14px]"><Database size={20} aria-hidden="true" /></span>
            <span className="grid min-w-0">
              <b className="truncate text-[14px]">{sumber.nama}</b>
              <span className="dw-muted text-[13px]">
                {t("{barang} barang · {trx} transaksi · {belanja} item belanja", { barang: angka(sumber.data.barang.length), trx: angka(sumber.data.transaksi.length), belanja: angka(sumber.data.belanja.length) })}
              </span>
            </span>
          </div>
          <p className="dw-banner" data-s="waspada">
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            {t("Data yang sekarang ({barang} barang, {trx} transaksi) akan diganti isi cadangan ini. Ekspor cadangan dulu di Pengaturan kalau ragu.", { barang: angka(data.barang.length), trx: angka(data.transaksi.length) })}
          </p>
        </motion.div>
      )}

      {sumber?.jenis === "katalog" && (
        <motion.div className="grid gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: CALM }}>
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-[14px]">{sumber.nama}</b>
            <span className="dw-badge" data-s="aman">{t("{n} valid", { n: sumber.valid.length })}</span>
            {sumber.salah.length > 0 && <span className="dw-badge" data-s="lewat">{t("{n} ditolak", { n: sumber.salah.length })}</span>}
          </div>
          {sumber.salah.length > 0 && (
            <section aria-label={t("Baris yang ditolak")} className="grid gap-2">
              <h3 className="text-[13.5px] font-semibold">{t("Baris yang dilewati")}</h3>
              <ul className="dw-scroll m-0 grid max-h-[220px] list-none gap-1.5 overflow-y-auto p-0">
                {sumber.salah.map((s) => (
                  <li key={s.baris} className="rounded-[12px] bg-[var(--dw-down-soft)] px-3 py-2">
                    <p className="text-[13px] font-semibold text-[var(--dw-down)]">{t("Baris {n}", { n: s.baris })}: {s.alasan}</p>
                    <p className="dw-mono dw-muted truncate">{s.isi}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {sumber.valid.length > 0 && (
            <>
              <section aria-label={t("Pratinjau data valid")} className="grid gap-2">
                <h3 className="text-[13.5px] font-semibold">{t("Pratinjau")}</h3>
                <div className="dw-well overflow-hidden rounded-[14px]">
                  <table className="w-full text-[13px]">
                    <tbody>
                      {sumber.valid.slice(0, 6).map((b) => {
                        const lama = data.barang.find((x) => x.kode === b.kode);
                        return (
                          <tr key={b.kode} className="border-b border-[var(--dw-line)] last:border-b-0">
                            <td className="dw-mono py-2 pl-3 pr-2">{b.kode}</td>
                            <td className="truncate px-2 py-2">{b.nama}</td>
                            <td className="whitespace-nowrap py-2 pl-2 pr-3 text-right">
                              {lama && lama.harga !== b.harga && mode === "gabung" && <span className="dw-faint mr-1.5 line-through">{rupiah(lama.harga)}</span>}
                              {rupiah(b.harga)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {sumber.valid.length > 6 && <p className="dw-faint px-3 py-2 text-[12.5px]">{t("… dan {n} lainnya", { n: sumber.valid.length - 6 })}</p>}
                </div>
              </section>
              <section aria-label={t("Cara memuat")} className="grid gap-2">
                <Segmented<"gabung" | "ganti"> label={t("Cara memuat")} items={[{ id: "gabung", label: t("Gabungkan") }, { id: "ganti", label: t("Ganti semua") }]} value={mode} onChange={setMode} />
                <p className="dw-faint text-[13px]">
                  {mode === "gabung"
                    ? t("Barang dengan kode sama diperbarui nama, kategori, dan harganya. Stok lama tetap. Kode baru ditambahkan.")
                    : t("Seluruh katalog ({n} barang) diganti isi file. Daftar belanja untuk barang yang hilang ikut dihapus.", { n: data.barang.length })}
                </p>
              </section>
            </>
          )}
        </motion.div>
      )}
    </Sheet>
  );
}
