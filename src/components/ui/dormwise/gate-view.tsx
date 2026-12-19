import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { FileUp, House, Languages, PencilLine, TriangleAlert, UserRound } from "lucide-react";
import {
  bacaKatalogTSV,
  dataKosong,
  gabungKatalog,
  unduhRusak,
  validasiCadangan,
  type DataDormWise,
  type Pengaturan,
} from "@/lib/dormwise";
import { BAHASA_OPSI, aturBahasa, t, useBahasa } from "@/lib/i18n";
import { bacaTeksFile, fileExcel, TERIMA_FILE_KATALOG } from "@/lib/xlsx";
import { diDesktop } from "@/lib/desktop";
import { CALM, ELASTIC, Segmented } from "./primitives";

/**
 * Pop-up awal: tampil di atas DormWise yang masih kosong saat pertama kali dibuka
 * di browser ini. Pilihannya: muat data dari file (cadangan .json atau katalog .tsv,
 * seperti menu 8 versi konsol) atau biarkan kosong dan isi sendiri.
 * Di atasnya ada kolom nama panggilan (boleh kosong): kalau diisi, nama ini yang
 * dipakai, termasuk saat memuat cadangan yang sudah punya nama.
 */
export function GateView({ pengaturan, rusak, onMulai }: {
  pengaturan: Pengaturan;
  /** Teks asli data yang tidak terbaca, kalau ada. */
  rusak: string | null;
  onMulai: (d: DataDormWise, pesan: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const namaRef = useRef<HTMLInputElement>(null);
  const [nama, setNama] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [membaca, setMembaca] = useState(false);
  const tampilan = { tema: pengaturan.tema, palet: pengaturan.palet };
  const bahasa = useBahasa();

  /* nama yang diketik menang; kosong = pakai nama yang sudah ada (bawaan atau dari cadangan) */
  const namaBersih = nama.trim().replace(/[\t\n]/g, " ").slice(0, 24);
  const pakaiNama = (d: DataDormWise): DataDormWise =>
    namaBersih ? { ...d, pengaturan: { ...d.pengaturan, nama: namaBersih } } : d;
  const mulai = (d: DataDormWise, pesan: string) => onMulai(pakaiNama(d), pesan);

  const biarkan = () => mulai(dataKosong(tampilan), t("DormWise siap diisi. Mulai dengan atur anggaran di Pengaturan."));

  useEffect(() => {
    namaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") biarkan(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nama]); // eslint-disable-line react-hooks/exhaustive-deps

  const baca = (nama: string, teks: string) => {
    let obj: unknown = undefined;
    if (!fileExcel(nama)) {
      try { obj = JSON.parse(teks); } catch { /* bukan JSON: coba sebagai katalog TSV */ }
    }
    if (obj !== undefined) {
      const d = validasiCadangan(obj);
      if (!d) { setGalat(t("{nama} bukan cadangan DormWise yang dikenali.", { nama })); return; }
      mulai(d, t("Cadangan dimuat: {barang} barang, {trx} transaksi", { barang: d.barang.length, trx: d.transaksi.length }));
      return;
    }
    const h = bacaKatalogTSV(teks);
    if (!h.valid.length) {
      setGalat(h.salah.length
        ? t("Tidak ada baris yang valid di {nama}. Baris {baris}: {alasan}.", { nama, baris: h.salah[0].baris, alasan: h.salah[0].alasan })
        : t("{nama} kosong atau formatnya tidak dikenali.", { nama }));
      return;
    }
    const k = gabungKatalog([], h.valid, "ganti");
    const ditolak = h.salah.length ? t(", {n} baris ditolak", { n: h.salah.length }) : "";
    mulai({ ...dataKosong(tampilan), barang: k.barang }, t("Katalog dimuat: {n} barang", { n: k.barang.length }) + ditolak);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setGalat(null);
    if (file.size > 5_000_000) { setGalat(t("File terlalu besar (maksimal 5 MB).")); return; }
    setMembaca(true);
    bacaTeksFile(file)
      .then((teks) => baca(file.name, teks))
      .catch((err: unknown) => setGalat(err instanceof Error && fileExcel(file.name) ? err.message : t("File tidak bisa dibaca.")))
      .finally(() => setMembaca(false));
  };

  const opsi = [
    {
      id: "file", icon: FileUp, judul: membaca ? t("Membaca file…") : t("Muat data dari file"),
      desc: t("Cadangan .json, atau katalog barang Excel / .tsv"),
      onClick: () => fileRef.current?.click(),
    },
    {
      id: "kosong", icon: PencilLine, judul: t("Biarkan saja"),
      desc: t("Mulai kosong, isi sendiri nanti"),
      onClick: biarkan,
    },
  ];

  return (
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-center bg-[rgba(10,20,30,.28)] p-4 backdrop-blur-[6px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={{ duration: 0.35 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dw-gate-judul"
        aria-describedby="dw-gate-sub"
        className="dw-float dw-scroll grid max-h-[calc(100dvh-32px)] w-full max-w-[420px] gap-5 overflow-y-auto rounded-[28px] p-6 text-[var(--dw-text)]"
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6, transition: { duration: 0.2 } }}
        transition={{ ...ELASTIC, opacity: { duration: 0.25 } }}
      >
        <header className="grid gap-2">
          <div className="flex items-start justify-between gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-[var(--dw-pill)] text-[var(--dw-on-pill)]"><House size={20} aria-hidden="true" /></span>
            <span className="flex items-center gap-1.5">
              <Languages size={16} className="dw-faint" aria-hidden="true" />
              <Segmented small label={t("Bahasa")} items={BAHASA_OPSI.map((b) => ({ id: b.id, label: b.pendek }))} value={bahasa} onChange={aturBahasa} />
            </span>
          </div>
          <h2 id="dw-gate-judul" className="text-[20px] font-bold tracking-[-0.02em]">{t("Selamat datang di DormWise")}</h2>
          <p id="dw-gate-sub" className="dw-muted text-[13.5px]">{t("Mau muat data yang sudah ada, atau biarkan kosong dulu?")}</p>
        </header>

        {rusak && (
          <div role="alert" className="dw-banner" data-s="lewat">
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            <span className="grid justify-items-start gap-2">
              {t("Data DormWise di browser ini tidak bisa dibaca. Unduh salinannya dulu kalau masih penting, atau muat cadangan terakhirmu.")}
              <button type="button" className="dw-btn dw-btn-sm" onClick={() => unduhRusak(rusak)}>{t("Unduh salinan")}</button>
            </span>
          </div>
        )}

        <label className="grid gap-1.5">
          <span className="relative">
            <UserRound size={16} className="dw-faint pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              ref={namaRef}
              className="dw-input pl-9"
              value={nama}
              maxLength={24}
              autoComplete="nickname"
              placeholder={t("Nama panggilan")}
              aria-label={t("Nama panggilan")}
              onChange={(e) => setNama(e.target.value)}
            />
          </span>
          <span className="dw-faint text-[12px]">{t("Boleh dikosongkan. Dipakai untuk menyapamu di pojok kanan atas.")}</span>
        </label>

        <div className="grid gap-2">
          {opsi.map((o, i) => (
            <button
              key={o.id}
              type="button"
              onClick={o.onClick}
              disabled={membaca}
              className={`flex items-center gap-3 rounded-[18px] p-3 text-left transition-colors disabled:opacity-60 ${i === 0 ? "bg-[var(--dw-pill)] text-[var(--dw-on-pill)] hover:opacity-90" : "dw-well hover:brightness-[.97]"}`}
            >
              <span className={`grid h-10 w-10 flex-none place-items-center rounded-[12px] ${i === 0 ? "bg-white/15" : "bg-[var(--dw-glass-2)]"}`}><o.icon size={18} aria-hidden="true" /></span>
              <span className="grid min-w-0">
                <b className="text-[15px] font-semibold">{o.judul}</b>
                <span className={`text-[12.5px] ${i === 0 ? "opacity-75" : "dw-muted"}`}>{o.desc}</span>
              </span>
            </button>
          ))}
        </div>
        <input ref={fileRef} type="file" accept={`.json,application/json,${TERIMA_FILE_KATALOG}`} className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden="true" />

        {galat && (
          <motion.p role="alert" className="dw-banner" data-s="lewat" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: CALM }}>
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />{galat}
          </motion.p>
        )}

        <p className="dw-faint text-center text-[12px]">{diDesktop ? t("Data tersimpan di laptop ini saja. Bisa diubah lagi di Pengaturan.") : t("Data tersimpan di browser ini saja. Bisa diubah lagi di Pengaturan.")}</p>
      </motion.div>
    </motion.div>
  );
}
