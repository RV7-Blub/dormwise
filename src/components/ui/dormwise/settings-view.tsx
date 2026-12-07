import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Database, DoorOpen, FileJson, FileSpreadsheet, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import {
  angka,
  bulanValid,
  cekTeks,
  keCSV,
  keTSV,
  labelBulan,
  rupiah,
  trxBulan,
  unduh,
  uraikanAngka,
  type DataDormWise,
  type Transaksi,
  type Palet,
  type Tema,
} from "@/lib/dormwise";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { CALM, Card, ConfirmButton, Field, INPUT, PalettePicker, Row, Segmented } from "./primitives";
import type { ToastFn } from "./types";

/** Menu 1 (anggaran & bulan aktif), tampilan, dan menu 9 (simpan / ekspor data). Impor ada di Ringkasan. */
export function SettingsView({ data, aksi, gagalSimpan, onTema, onPalet, toast }: {
  data: DataDormWise;
  aksi: AksiDormWise;
  gagalSimpan: boolean;
  onTema: (t: Tema, el?: HTMLElement | null) => void;
  onPalet: (p: Palet) => void;
  toast: ToastFn;
}) {
  const p = data.pengaturan;
  const awal = () => ({ anggaran: String(p.anggaran), bulan: p.bulanAktif, nama: p.nama });
  const [draft, setDraft] = useState(awal);
  const [coba, setCoba] = useState(false);
  useEffect(() => { setDraft(awal()); setCoba(false); /* nilai luar berubah */ }, [p.anggaran, p.bulanAktif, p.nama]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = draft.anggaran !== String(p.anggaran) || draft.bulan !== p.bulanAktif || draft.nama !== p.nama;
  const ang = uraikanAngka(draft.anggaran);
  const err = {
    anggaran: ang.ok ? null : ang.pesan,
    bulan: bulanValid(draft.bulan) ? null : "Pilih bulan yang valid",
    nama: cekTeks(draft.nama, 24),
  };
  const simpan = () => {
    setCoba(true);
    if (!ang.ok || err.bulan || err.nama) { toast("Periksa isian yang ditandai merah", "warn"); return; }
    aksi.aturPengaturan({ anggaran: ang.nilai, bulanAktif: draft.bulan, nama: draft.nama.trim() });
    toast("Pengaturan disimpan");
  };

  const trxAktif = trxBulan(data.transaksi, p.bulanAktif);
  const urutTanggal = (l: Transaksi[]) => [...l].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const ekspor: { id: string; icon: typeof FileJson; judul: string; desc: string; jumlah: number; jalan: () => void }[] = [
    {
      id: "json", icon: FileJson, judul: "Cadangan lengkap (.json)", desc: "Semua data. Bisa dipulihkan lewat Impor file di Ringkasan.", jumlah: 1,
      jalan: () => { unduh(`dormwise-cadangan-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json"); toast("Cadangan diekspor"); },
    },
    {
      id: "csv-bulan", icon: FileSpreadsheet, judul: `Pengeluaran ${labelBulan(p.bulanAktif)} (.csv)`, desc: `${angka(trxAktif.length)} transaksi di bulan aktif`, jumlah: trxAktif.length,
      jalan: () => { unduh(`dormwise-${p.bulanAktif}.csv`, keCSV(urutTanggal(trxAktif)), "text/csv"); toast(`Diekspor: dormwise-${p.bulanAktif}.csv (${trxAktif.length} transaksi)`); },
    },
    {
      id: "csv-semua", icon: FileSpreadsheet, judul: "Semua pengeluaran (.csv)", desc: `${angka(data.transaksi.length)} transaksi sejak awal pencatatan`, jumlah: data.transaksi.length,
      jalan: () => { unduh("dormwise-semua.csv", keCSV(urutTanggal(data.transaksi)), "text/csv"); toast(`Diekspor: dormwise-semua.csv (${data.transaksi.length} transaksi)`); },
    },
    {
      id: "tsv", icon: FileSpreadsheet, judul: "Katalog barang (.tsv)", desc: `${angka(data.barang.length)} barang, bisa dibuka di Excel`, jumlah: data.barang.length,
      jalan: () => { unduh("katalog-dormwise.tsv", keTSV(data.barang), "text/tab-separated-values"); toast("Katalog diekspor ke katalog-dormwise.tsv"); },
    },
  ];

  return (
    <div className="grid gap-4 pb-2 xl:grid-cols-2">
      <Card i={0} title="Anggaran bulanan" sub="Dipakai untuk peringatan 90% dan 100%.">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Anggaran per bulan (Rp)" err={coba ? err.anggaran : null} hint={ang.ok ? rupiah(ang.nilai) : undefined}>
            <input className={INPUT} inputMode="numeric" value={draft.anggaran} aria-invalid={coba && !!err.anggaran} onChange={(e) => setDraft((d) => ({ ...d, anggaran: e.target.value }))} />
          </Field>
          <Field label="Bulan yang dipantau" err={coba ? err.bulan : null} hint={bulanValid(draft.bulan) ? labelBulan(draft.bulan) : undefined}>
            <input className={INPUT} type="month" value={draft.bulan} aria-invalid={coba && !!err.bulan} onChange={(e) => setDraft((d) => ({ ...d, bulan: e.target.value }))} />
          </Field>
          <Field label="Nama panggilan" err={coba ? err.nama : null} hint="Muncul di pojok kanan atas." wide>
            <input className={INPUT} value={draft.nama} maxLength={24} aria-invalid={coba && !!err.nama} onChange={(e) => setDraft((d) => ({ ...d, nama: e.target.value }))} />
          </Field>
        </div>
      </Card>

      <Card i={1} title="Tampilan" sub="Langsung berlaku dan tersimpan di perangkat ini.">
        <Row title="Tema" desc="Mode gelap lebih nyaman dipakai malam hari.">
          <Segmented<Tema> items={[{ id: "light", label: "Terang" }, { id: "dark", label: "Gelap" }]} value={p.tema} label="Tema"
            onChange={(t) => onTema(t, document.activeElement instanceof HTMLElement ? document.activeElement : null)} />
        </Row>
        <div className="border-t border-[var(--dw-line)] pt-4">
          <Row id="dw-set-palet" title="Warna" desc="Warna status (aman, menipis, habis) tetap sama di semua palet.">
            <PalettePicker value={p.palet} onChange={onPalet} labelledBy="dw-set-palet" />
          </Row>
        </div>
      </Card>

      <Card i={2} title="Data" sub="Tersimpan otomatis di browser ini, tidak dikirim ke mana pun." className="xl:col-span-2">
        {gagalSimpan && (
          <p className="dw-banner" data-s="lewat"><TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />Browser menolak menyimpan data (mode privat atau penyimpanan penuh). Ekspor cadangan supaya data tidak hilang.</p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <span className="dw-well grid h-11 w-11 flex-none place-items-center rounded-[14px]"><Database size={20} aria-hidden="true" /></span>
          <span className="dw-muted text-[13.5px]">
            {angka(data.barang.length)} barang · {angka(data.transaksi.length)} transaksi · {angka(data.belanja.length)} item belanja
          </span>
        </div>
        <section aria-labelledby="dw-set-ekspor" className="grid gap-2.5 border-t border-[var(--dw-line)] pt-4">
          <h3 id="dw-set-ekspor" className="text-[14px] font-semibold">Ekspor</h3>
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
          <h3 id="dw-set-kelola" className="text-[14px] font-semibold">Kelola data</h3>
          <div className="flex flex-wrap gap-2">
            <ConfirmButton className="dw-btn" confirmLabel="Ganti semua data? Klik lagi" onConfirm={() => { aksi.muatContoh(); toast("Data contoh dimuat"); }}>
              <RotateCcw size={16} aria-hidden="true" />Muat data contoh
            </ConfirmButton>
            <ConfirmButton className="dw-btn" confirmLabel="Hapus permanen? Klik lagi" onConfirm={() => { aksi.hapusSemua(); toast("Semua barang, transaksi, dan daftar belanja dihapus"); }}>
              <Trash2 size={16} aria-hidden="true" />Hapus semua data
            </ConfirmButton>
            <ConfirmButton className="dw-btn" confirmLabel="Hapus data & kembali? Klik lagi" onConfirm={aksi.keGerbang}>
              <DoorOpen size={16} aria-hidden="true" />Kembali ke layar awal
            </ConfirmButton>
          </div>
          <p className="dw-faint text-[12.5px]">Memuat data contoh akan mengganti data yang sekarang. Ekspor cadangan dulu kalau ragu.</p>
        </section>
      </Card>

      <AnimatePresence>
        {dirty && (
          <motion.div
            role="region"
            aria-label="Perubahan belum disimpan"
            className="dw-float sticky bottom-[96px] z-20 flex items-center gap-2 rounded-full p-1.5 pl-4 lg:bottom-3 xl:col-span-2"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30, transition: { duration: 0.25 } }}
            transition={{ duration: 0.5, ease: CALM }}
          >
            <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">Ada perubahan yang belum disimpan</span>
            <button type="button" className="dw-btn dw-btn-ghost dw-btn-sm" onClick={() => { setDraft(awal()); setCoba(false); }}>Batalkan</button>
            <button type="button" className="dw-btn dw-btn-ink dw-btn-sm" onClick={simpan}>Simpan</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
