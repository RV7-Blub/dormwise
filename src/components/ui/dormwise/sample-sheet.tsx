import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { CookingPot, House, Sandwich, Sparkles, TriangleAlert, type LucideIcon } from "lucide-react";
import { angka, gabungKatalog, type DataDormWise } from "@/lib/dormwise";
import { TEMPLATE_STOK, barangTemplate, type IdTemplate } from "@/lib/template-stok";
import { t } from "@/lib/i18n";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { CALM, Segmented, Sheet, Switch } from "./primitives";
import type { ToastFn } from "./types";

const IKON: Record<IdTemplate, LucideIcon> = { dasar: House, masak: CookingPot, praktis: Sandwich };

/**
 * Pop-up "Muat data contoh" di Pengaturan:
 * - Data demo: katalog + 12 bulan transaksi & pemasukan contoh, mengganti semua data.
 * - Template stok: katalog awal siap pakai, hanya mengubah daftar barang.
 */
export function SampleSheet({ open, data, aksi, onClose, toast }: {
  open: boolean; data: DataDormWise; aksi: AksiDormWise; onClose: () => void; toast: ToastFn;
}) {
  const [jenis, setJenis] = useState<"demo" | "template">("template");
  const [pilih, setPilih] = useState<IdTemplate>("dasar");
  const [denganStok, setDenganStok] = useState(true);
  const [mode, setMode] = useState<"gabung" | "ganti">("gabung");
  useEffect(() => { if (open) { setJenis("template"); setPilih("dasar"); setDenganStok(true); setMode("gabung"); } }, [open]);

  const tpl = TEMPLATE_STOK.find((x) => x.id === pilih)!;
  const barang = barangTemplate(pilih, denganStok);
  const sudahAda = barang.filter((b) => data.barang.some((x) => x.kode === b.kode)).length;
  const adaKatalog = data.barang.length > 0;
  const modeAktif = adaKatalog ? mode : "ganti";

  const terapkan = () => {
    if (jenis === "demo") {
      aksi.muatContoh();
      toast(t("Data demo dimuat"));
      onClose();
      return;
    }
    const h = gabungKatalog(data.barang, barang, modeAktif);
    aksi.muatKatalog(h.barang);
    toast(modeAktif === "ganti"
      ? t("Template {nama} diterapkan: {n} barang", { nama: t(tpl.label), n: h.ditambah })
      : t("Template {nama} diterapkan: {baru} baru, {lama} diperbarui", { nama: t(tpl.label), baru: h.ditambah, lama: h.diperbarui }));
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={t("Muat data contoh")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={terapkan}>{jenis === "demo" ? t("Muat data demo") : t("Terapkan template")}</button>
      </>}
    >
      <Segmented<"demo" | "template">
        label={t("Jenis data")}
        items={[{ id: "template", label: t("Template stok") }, { id: "demo", label: t("Data demo") }]}
        value={jenis}
        onChange={setJenis}
      />

      {jenis === "demo" ? (
        <motion.div key="demo" className="grid gap-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: CALM }}>
          <div className="flex items-start gap-3">
            <span className="dw-well grid h-11 w-11 flex-none place-items-center rounded-[14px]"><Sparkles size={20} aria-hidden="true" /></span>
            <p className="dw-muted text-[13.5px]">{t("Katalog warung kos lengkap dengan 12 bulan transaksi, pemasukan, dan anggaran contoh. Cocok untuk mencoba semua fitur dan grafik.")}</p>
          </div>
          <p className="dw-banner" data-s="waspada">
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            {t("Data yang sekarang ({barang} barang, {trx} transaksi) akan diganti data demo. Ekspor cadangan dulu kalau ragu.", { barang: angka(data.barang.length), trx: angka(data.transaksi.length) })}
          </p>
        </motion.div>
      ) : (
        <motion.div key="template" className="grid gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: CALM }}>
          <p className="dw-muted -mt-1 text-[13.5px]">{t("Daftar barang siap pakai supaya tidak mulai dari nol. Transaksi, pemasukan, dan anggaran tidak diubah.")}</p>

          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("Pilih template")}>
            {TEMPLATE_STOK.map((x) => {
              const Ikon = IKON[x.id];
              const aktif = x.id === pilih;
              return (
                <button key={x.id} type="button" role="radio" aria-checked={aktif} onClick={() => setPilih(x.id)}
                  className={`grid content-start gap-1.5 rounded-[16px] p-3.5 text-left transition-[box-shadow,background-color] ${aktif ? "bg-[var(--dw-primary-soft)] shadow-[inset_0_0_0_2px_var(--dw-primary)]" : "dw-well hover:brightness-[.97]"}`}>
                  <span className="flex items-center gap-2">
                    <Ikon size={18} aria-hidden="true" />
                    <b className="text-[14px] font-semibold">{t(x.label)}</b>
                  </span>
                  <span className="dw-muted text-[12.5px] leading-[1.4]">{t(x.desc)}</span>
                </button>
              );
            })}
          </div>

          <section aria-label={t("Isi template")} className="grid gap-2">
            <h3 className="text-[13.5px] font-semibold">{t("{n} barang di template ini", { n: barang.length })}</h3>
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {barang.map((b) => (
                <li key={b.kode} className="dw-well rounded-full px-2.5 py-1 text-[12.5px]">
                  {b.nama}{denganStok && b.stok ? <span className="dw-faint"> · {b.stok}</span> : null}
                </li>
              ))}
            </ul>
          </section>

          <div className="flex items-center justify-between gap-3">
            <span className="grid">
              <span className="text-[13.5px] font-semibold">{t("Isi stok awal")}</span>
              <span className="dw-faint text-[12.5px]">
                {denganStok ? t("Stok diisi perkiraan setelah belanja bulanan. Sesuaikan di halaman Stok.") : t("Stok mulai dari 0, jadi semua barang masuk daftar perlu dibeli.")}
              </span>
            </span>
            <Switch on={denganStok} onChange={setDenganStok} label={t("Isi stok awal")} />
          </div>

          {adaKatalog && (
            <section aria-label={t("Cara memuat")} className="grid gap-2 border-t border-[var(--dw-line)] pt-4">
              <Segmented<"gabung" | "ganti"> label={t("Cara memuat")} items={[{ id: "gabung", label: t("Gabungkan") }, { id: "ganti", label: t("Ganti semua") }]} value={mode} onChange={setMode} />
              <p className="dw-faint text-[13px]">
                {mode === "gabung"
                  ? t("Barang baru ditambahkan ke katalogmu. {n} barang dengan kode sama diperbarui nama dan harganya, stoknya tetap.", { n: sudahAda })
                  : t("Seluruh katalog ({n} barang) diganti isi template. Daftar belanja untuk barang yang hilang ikut dihapus.", { n: data.barang.length })}
              </p>
            </section>
          )}
        </motion.div>
      )}
    </Sheet>
  );
}
