import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Database, DoorOpen, FileJson, FileSpreadsheet, RotateCcw, SlidersHorizontal, Trash2, TriangleAlert } from "lucide-react";
import {
  angka,
  bulanValid,
  cekTeks,
  keCSV,
  keCSVPemasukan,
  keTSV,
  labelBulan,
  rupiah,
  trxBulan,
  unduh,
  unduhRusak,
  uraikanAngka,
  type DataDormWise,
  type Transaksi,
  type Palet,
  type Tema,
} from "@/lib/dormwise";
import { BAHASA_OPSI, aturBahasa, t, useBahasa, type Bahasa } from "@/lib/i18n";
import { keCSVUtang } from "@/lib/utang";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { CALM, Card, ConfirmButton, Field, INPUT, PalettePicker, Row, Segmented } from "./primitives";
import { SampleSheet } from "./sample-sheet";
import { CadanganDesktop } from "./cadangan-desktop";
import { diDesktop } from "@/lib/desktop";
import type { ToastFn } from "./types";

/** Menu 1 (anggaran & bulan aktif), tampilan, dan menu 9 (simpan / ekspor data). Impor ada di Ringkasan. */
export function SettingsView({ data, aksi, gagalSimpan, rusak, onTema, onPalet, onAturKategori, toast }: {
  onAturKategori: () => void;
  data: DataDormWise;
  aksi: AksiDormWise;
  gagalSimpan: boolean;
  rusak: string | null;
  onTema: (t: Tema, el?: HTMLElement | null) => void;
  onPalet: (p: Palet) => void;
  toast: ToastFn;
}) {
  const p = data.pengaturan;
  const bahasa = useBahasa();
  const awal = () => ({ anggaran: String(p.anggaran), bulan: p.bulanAktif, nama: p.nama });
  const [draft, setDraft] = useState(awal);
  const [coba, setCoba] = useState(false);
  const [contoh, setContoh] = useState(false);
  useEffect(() => { setDraft(awal()); setCoba(false); /* nilai luar berubah */ }, [p.anggaran, p.bulanAktif, p.nama]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = draft.anggaran !== String(p.anggaran) || draft.bulan !== p.bulanAktif || draft.nama !== p.nama;
  const ang = uraikanAngka(draft.anggaran);
  const err = {
    anggaran: ang.ok ? null : ang.pesan,
    bulan: bulanValid(draft.bulan) ? null : t("Pilih bulan yang valid"),
    nama: cekTeks(draft.nama, 24),
  };
  const simpan = () => {
    setCoba(true);
    if (!ang.ok || err.bulan || err.nama) { toast(t("Periksa isian yang ditandai merah"), "warn"); return; }
    aksi.aturPengaturan({ anggaran: ang.nilai, bulanAktif: draft.bulan, nama: draft.nama.trim() });
    toast(t("Pengaturan disimpan"));
  };
  /* Enter di kolom isian = klik Simpan; bar "belum disimpan" tetap muncul seperti biasa */
  const enterSimpan = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing || !dirty) return;
    e.preventDefault();
    simpan();
  };

  const trxAktif = trxBulan(data.transaksi, p.bulanAktif);
  const urutTanggal = (l: Transaksi[]) => [...l].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const ekspor: { id: string; icon: typeof FileJson; judul: string; desc: string; jumlah: number; jalan: () => void }[] = [
    {
      id: "json", icon: FileJson, judul: t("Cadangan lengkap (.json)"), desc: t("Semua data. Bisa dipulihkan lewat Impor file di Ringkasan."), jumlah: 1,
      jalan: () => { unduh(`dormwise-${t("cadangan")}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json"); toast(t("Cadangan diekspor")); },
    },
    {
      id: "csv-bulan", icon: FileSpreadsheet, judul: t("Pengeluaran {bulan} (.csv)", { bulan: labelBulan(p.bulanAktif) }), desc: t("{n} transaksi di bulan aktif", { n: angka(trxAktif.length) }), jumlah: trxAktif.length,
      jalan: () => { unduh(`dormwise-${p.bulanAktif}.csv`, keCSV(urutTanggal(trxAktif)), "text/csv"); toast(t("Diekspor: {file} ({n} transaksi)", { file: `dormwise-${p.bulanAktif}.csv`, n: trxAktif.length })); },
    },
    {
      id: "csv-semua", icon: FileSpreadsheet, judul: t("Semua pengeluaran (.csv)"), desc: t("{n} transaksi sejak awal pencatatan", { n: angka(data.transaksi.length) }), jumlah: data.transaksi.length,
      jalan: () => { const f = `dormwise-${t("semua")}.csv`; unduh(f, keCSV(urutTanggal(data.transaksi)), "text/csv"); toast(t("Diekspor: {file} ({n} transaksi)", { file: f, n: data.transaksi.length })); },
    },
    {
      id: "csv-masuk", icon: FileSpreadsheet, judul: t("Semua pemasukan (.csv)"), desc: t("{n} pemasukan sejak awal pencatatan", { n: angka(data.pemasukan.length) }), jumlah: data.pemasukan.length,
      jalan: () => { const f = `dormwise-${t("pemasukan")}.csv`; unduh(f, keCSVPemasukan([...data.pemasukan].sort((a, b) => a.tanggal.localeCompare(b.tanggal))), "text/csv"); toast(t("Diekspor: {file} ({n} pemasukan)", { file: f, n: data.pemasukan.length })); },
    },
    {
      id: "csv-utang", icon: FileSpreadsheet, judul: t("Utang & patungan (.csv)"), desc: t("{n} catatan utang-piutang", { n: angka(data.utang.length) }), jumlah: data.utang.length,
      jalan: () => { const f = `dormwise-${t("utang")}.csv`; unduh(f, keCSVUtang([...data.utang].sort((a, b) => a.tanggal.localeCompare(b.tanggal))), "text/csv"); toast(t("Diekspor: {file} ({n} catatan)", { file: f, n: data.utang.length })); },
    },
    {
      id: "tsv", icon: FileSpreadsheet, judul: t("Katalog barang (.tsv)"), desc: t("{n} barang, bisa dibuka di Excel", { n: angka(data.barang.length) }), jumlah: data.barang.length,
      jalan: () => { const f = `${t("katalog")}-dormwise.tsv`; unduh(f, keTSV(data.barang), "text/tab-separated-values"); toast(t("Katalog diekspor ke {file}", { file: f })); },
    },
  ];

  return (
    <div className="grid gap-4 pb-2 xl:grid-cols-2">
      <Card i={0} title={t("Anggaran bulanan")} sub={t("Dipakai untuk peringatan 90% dan 100%.")}>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={t("Anggaran per bulan (Rp)")} err={coba ? err.anggaran : null} hint={ang.ok ? rupiah(ang.nilai) : undefined}>
            <input className={INPUT} inputMode="numeric" value={draft.anggaran} aria-invalid={coba && !!err.anggaran} onKeyDown={enterSimpan} onChange={(e) => setDraft((d) => ({ ...d, anggaran: e.target.value }))} />
          </Field>
          <Field label={t("Bulan yang dipantau")} err={coba ? err.bulan : null} hint={bulanValid(draft.bulan) ? t("{bulan}. Otomatis pindah saat ganti bulan.", { bulan: labelBulan(draft.bulan) }) : undefined}>
            <input className={INPUT} type="month" value={draft.bulan} aria-invalid={coba && !!err.bulan} onKeyDown={enterSimpan} onChange={(e) => setDraft((d) => ({ ...d, bulan: e.target.value }))} />
          </Field>
          <Field label={t("Nama panggilan")} err={coba ? err.nama : null} hint={t("Muncul di pojok kanan atas.")} wide>
            <input className={INPUT} value={draft.nama} maxLength={24} aria-invalid={coba && !!err.nama} onKeyDown={enterSimpan} onChange={(e) => setDraft((d) => ({ ...d, nama: e.target.value }))} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--dw-line)] pt-4">
          <span className="grid min-w-0 flex-1">
            <span className="text-[13.5px] font-semibold">{t("Anggaran per kategori")}</span>
            <span className="dw-faint text-[12.5px]">
              {Object.keys(p.anggaranKategori).length
                ? t("{n} kategori punya batas, total {uang}", { n: Object.keys(p.anggaranKategori).length, uang: rupiah(Object.values(p.anggaranKategori).reduce((a, b) => a + b, 0)) })
                : t("Belum ada batas kategori")}
            </span>
          </span>
          <button type="button" className="dw-btn dw-btn-sm" onClick={onAturKategori}><SlidersHorizontal size={15} aria-hidden="true" />{t("Atur batas")}</button>
        </div>
      </Card>

      <Card i={1} title={t("Tampilan")} sub={t("Langsung berlaku dan tersimpan di perangkat ini.")}>
        <Row title={t("Bahasa")} desc={t("Bahasa tampilan DormWise. Data yang sudah dicatat tidak ikut diterjemahkan.")}>
          <Segmented<Bahasa> items={BAHASA_OPSI.map((b) => ({ id: b.id, label: b.label }))} value={bahasa} label={t("Bahasa")}
            onChange={(b) => { aturBahasa(b); toast(t("Bahasa diganti ke {bahasa}", { bahasa: BAHASA_OPSI.find((x) => x.id === b)?.label ?? b })); }} />
        </Row>
        <div className="border-t border-[var(--dw-line)] pt-4">
        <Row title={t("Tema")} desc={t("Mode gelap lebih nyaman dipakai malam hari.")}>
          <Segmented<Tema> items={[{ id: "light", label: t("Terang") }, { id: "dark", label: t("Gelap") }]} value={p.tema} label={t("Tema")}
            onChange={(tema) => onTema(tema, document.activeElement instanceof HTMLElement ? document.activeElement : null)} />
        </Row>
        </div>
        <div className="border-t border-[var(--dw-line)] pt-4">
          <Row id="dw-set-palet" title={t("Warna")} desc={t("Warna status (aman, menipis, habis) tetap sama di semua palet.")}>
            <PalettePicker value={p.palet} onChange={onPalet} labelledBy="dw-set-palet" />
          </Row>
        </div>
      </Card>

      <Card i={2} title={t("Data")} sub={diDesktop ? t("Tersimpan otomatis di laptop ini, tidak dikirim ke mana pun.") : t("Tersimpan otomatis di browser ini, tidak dikirim ke mana pun.")} className="xl:col-span-2">
        {gagalSimpan && (
          <p className="dw-banner" data-s="lewat"><TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />{t("Browser menolak menyimpan data (mode privat atau penyimpanan penuh). Ekspor cadangan supaya data tidak hilang.")}</p>
        )}
        {rusak && (
          <div className="dw-banner" data-s="waspada">
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            <span className="grid gap-2">
              {t("Ada data lama yang tidak bisa dibaca sepenuhnya. Salinan aslinya masih disimpan.")}
              <span className="flex flex-wrap gap-2">
                <button type="button" className="dw-btn dw-btn-sm" onClick={() => unduhRusak(rusak)}>{t("Unduh salinan")}</button>
                <ConfirmButton className="dw-btn dw-btn-sm" confirmLabel={t("Hapus permanen? Klik lagi")} onConfirm={() => { aksi.buangRusak(); toast(t("Salinan dihapus")); }}>{t("Hapus salinan")}</ConfirmButton>
              </span>
            </span>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <span className="dw-well grid h-11 w-11 flex-none place-items-center rounded-[14px]"><Database size={20} aria-hidden="true" /></span>
          <span className="dw-muted text-[13.5px]">
            {t("{barang} barang · {trx} transaksi · {belanja} item belanja", { barang: angka(data.barang.length), trx: angka(data.transaksi.length), belanja: angka(data.belanja.length) })}
            {data.pemasukan.length > 0 && ` · ${t("{n} pemasukan", { n: angka(data.pemasukan.length) })}`}
            {data.tabungan.length > 0 && ` · ${t("{n} target tabungan", { n: angka(data.tabungan.length) })}`}
            {data.utang.length > 0 && ` · ${t("{n} catatan utang-piutang", { n: angka(data.utang.length) })}`}
          </span>
        </div>
        <CadanganDesktop toast={toast} />
        <section aria-labelledby="dw-set-ekspor" className="grid gap-2.5 border-t border-[var(--dw-line)] pt-4">
          <h3 id="dw-set-ekspor" className="text-[14px] font-semibold">{t("Ekspor")}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {ekspor.map((x) => (
              <button key={x.id} type="button" disabled={!x.jumlah} onClick={x.jalan}
                className="dw-well flex min-w-0 items-center gap-3 rounded-[16px] p-3 text-left transition-[filter,opacity] hover:brightness-[.97] disabled:opacity-50">
                <span className="grid h-10 w-10 flex-none place-items-center rounded-[12px] bg-[var(--dw-glass-2)]"><x.icon size={18} aria-hidden="true" /></span>
                <span className="grid min-w-0">
                  <b className="truncate text-[14px] font-semibold">{x.judul}</b>
                  <span className="dw-muted truncate text-[12.5px]">{x.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <section aria-labelledby="dw-set-kelola" className="grid gap-2.5 border-t border-[var(--dw-line)] pt-4">
          <h3 id="dw-set-kelola" className="text-[14px] font-semibold">{t("Kelola data")}</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="dw-btn" onClick={() => setContoh(true)}>
              <RotateCcw size={16} aria-hidden="true" />{t("Muat data contoh")}
            </button>
            <ConfirmButton className="dw-btn" confirmLabel={t("Hapus permanen? Klik lagi")} onConfirm={() => { const batal = aksi.hapusSemua(); toast(t("Semua data (barang, transaksi, pemasukan, tagihan, tabungan, utang, belanja) dihapus"), "ok", batal); }}>
              <Trash2 size={16} aria-hidden="true" />{t("Hapus semua data")}
            </ConfirmButton>
            <ConfirmButton className="dw-btn" confirmLabel={t("Hapus data & kembali? Klik lagi")} onConfirm={aksi.keGerbang}>
              <DoorOpen size={16} aria-hidden="true" />{t("Kembali ke layar awal")}
            </ConfirmButton>
          </div>
          <p className="dw-faint text-[12.5px]">{t("Pilih data demo untuk mencoba semua fitur, atau template stok supaya katalog barang tidak mulai dari nol.")}</p>
        </section>
      </Card>
      <SampleSheet open={contoh} data={data} aksi={aksi} onClose={() => setContoh(false)} toast={toast} />

      <AnimatePresence>
        {dirty && (
          <motion.div
            role="region"
            aria-label={t("Perubahan belum disimpan")}
            className="dw-float sticky bottom-[96px] z-20 flex items-center gap-2 rounded-full p-1.5 pl-4 lg:bottom-3 xl:col-span-2"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30, transition: { duration: 0.25 } }}
            transition={{ duration: 0.5, ease: CALM }}
          >
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{t("Ada perubahan yang belum disimpan")}</span>
            <button type="button" className="dw-btn dw-btn-ghost dw-btn-sm" onClick={() => { setDraft(awal()); setCoba(false); }}>{t("Batalkan")}</button>
            <button type="button" className="dw-btn dw-btn-ink dw-btn-sm" onClick={simpan}>{t("Simpan")}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
