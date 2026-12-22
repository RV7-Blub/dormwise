import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, ShoppingCart, Sparkles, TriangleAlert, X } from "lucide-react";
import {
  angka,
  labelBulan,
  labelStok,
  rupiah,
  statusStok,
  totalDari,
  trxBulan,
  uraikanAngka,
  type DataDormWise,
} from "@/lib/dormwise";
import { t } from "@/lib/i18n";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { CALM, ConfirmButton, EmptyState, Field, INPUT, Land, Sheet, StatStrip, Stepper, Thumb } from "./primitives";
import type { CatatAwal, ToastFn } from "./types";

/** Menu 10 "Daftar belanja". */
export function ShoppingView({ data, aksi, onCatat, toast }: { data: DataDormWise; aksi: AksiDormWise; onCatat: (a: CatatAwal) => void; toast: ToastFn }) {
  const [tambah, setTambah] = useState(false);
  const ym = data.pengaturan.bulanAktif;
  const rows = data.belanja.flatMap((i) => {
    const b = data.barang.find((x) => x.kode === i.kode);
    return b ? [{ ...i, b }] : [];
  });
  const perkiraan = rows.reduce((s, r) => s + r.jumlah * r.b.harga, 0);
  /* anggaran 0 = belum diatur: jangan hitung sisa, supaya tidak muncul peringatan palsu */
  const adaAnggaran = data.pengaturan.anggaran > 0;
  const sisa = data.pengaturan.anggaran - totalDari(trxBulan(data.transaksi, ym));
  const setelah = sisa - perkiraan;
  const kosong = () => "—";

  const otomatis = () => {
    const n = aksi.tambahOtomatis();
    toast(n ? t("{n} barang stok menipis masuk daftar belanja", { n }) : t("Tidak ada barang baru yang perlu dibeli"));
  };

  return (
    <div className="flex flex-col gap-4">
      <StatStrip items={[
        { label: t("Barang di daftar"), value: rows.length, format: angka, meta: t("{n} pcs total", { n: angka(rows.reduce((s, r) => s + r.jumlah, 0)) }) },
        { label: t("Perkiraan biaya"), value: perkiraan, format: rupiah, meta: t("pakai harga acuan terbaru") },
        { label: t("Sisa anggaran {bulan}", { bulan: labelBulan(ym, true) }), value: adaAnggaran ? sisa : 0, format: adaAnggaran ? rupiah : kosong, meta: adaAnggaran ? t("sebelum belanja") : t("anggaran belum diatur") },
        { label: t("Sisa setelah belanja"), value: adaAnggaran ? setelah : 0, format: adaAnggaran ? rupiah : kosong, meta: !adaAnggaran ? t("atur di Pengaturan") : setelah < 0 ? <span className="font-semibold text-[var(--dw-down)]">{t("anggaran tidak cukup")}</span> : t("masih cukup") },
      ]} />

      <motion.div className="flex flex-wrap items-center gap-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <button type="button" className="dw-btn dw-btn-ink" onClick={() => setTambah(true)} disabled={!data.barang.length}><Plus size={16} aria-hidden="true" />{t("Tambah barang")}</button>
        <button type="button" className="dw-btn" onClick={otomatis}><Sparkles size={16} aria-hidden="true" />{t("Isi dari stok menipis")}</button>
        {rows.length > 0 && <ConfirmButton className="dw-btn dw-btn-ghost sm:ml-auto" confirmLabel={t("Kosongkan semua? Klik lagi")} onConfirm={() => { const batal = aksi.kosongkanBelanja(); toast(t("Daftar belanja dikosongkan"), "ok", batal); }}>{t("Kosongkan")}</ConfirmButton>}
      </motion.div>

      {rows.length > 0 && adaAnggaran && setelah < 0 && (
        <p className="dw-banner" data-s="lewat"><TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />{t("Perkiraan belanja melebihi sisa anggaran sebesar {uang}. Pertimbangkan mengurangi jumlah atau menunda barang yang belum mendesak.", { uang: rupiah(-setelah) })}</p>
      )}

      <Land i={3} className="dw-pane overflow-hidden" label={t("Daftar belanja")}>
        {rows.length ? (
          <ul className="m-0 list-none p-0">
            <AnimatePresence initial={false}>
              {rows.map((r) => {
                const s = statusStok(r.b);
                return (
                  <motion.li key={r.kode} layout className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-[var(--dw-line)] px-5 py-3.5 last:border-b-0 max-sm:px-4"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }} transition={{ duration: 0.45, ease: CALM }}>
                    <Thumb nama={r.b.nama} kategori={r.b.kategori} size={40} radius={13} />
                    <span className="grid min-w-0 flex-1 basis-[180px]">
                      <b className="truncate font-semibold">{r.b.nama}</b>
                      <small className="dw-faint flex flex-wrap items-center gap-1.5 text-[12.5px]">
                        {r.b.kode} · {t("stok {n}", { n: r.b.stok })}
                        {s !== "aman" && <span className="dw-badge h-5 px-2 text-[11px]" data-s={s}>{labelStok(s)}</span>}
                        {r.catatan && <span>· {r.catatan}</span>}
                      </small>
                    </span>
                    <Stepper value={r.jumlah} min={0} onChange={(n) => { if (n > 0) { aksi.ubahBelanja(r.kode, n); return; } const batal = aksi.hapusBelanja(r.kode); toast(t("{nama} dihapus dari daftar", { nama: r.b.nama }), "ok", batal); }} label={t("jumlah {nama}", { nama: r.b.nama })} />
                    <span className="w-[104px] text-right font-semibold max-sm:w-auto">{rupiah(r.jumlah * r.b.harga)}</span>
                    <span className="flex items-center gap-1 max-sm:ml-auto">
                      <button type="button" className="dw-btn dw-btn-sm dw-btn-ink" onClick={() => onCatat({ mode: "beli", kode: r.kode, jumlah: r.jumlah, dariBelanja: true })}><ShoppingCart size={14} aria-hidden="true" />{t("Beli")}</button>
                      <button type="button" className="dw-icon-btn" aria-label={t("Hapus {nama} dari daftar", { nama: r.b.nama })} onClick={() => { const batal = aksi.hapusBelanja(r.kode); toast(t("{nama} dihapus dari daftar", { nama: r.b.nama }), "ok", batal); }}><X size={16} aria-hidden="true" /></button>
                    </span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <EmptyState
            title={t("Daftar belanja kosong")}
            desc={t("Tambahkan barang yang mau dibeli, atau isi otomatis dari barang yang stoknya menipis.")}
            action={<button type="button" className="dw-btn dw-btn-ink" onClick={otomatis}><Sparkles size={16} aria-hidden="true" />{t("Isi dari stok menipis")}</button>}
          />
        )}
      </Land>

      <AddSheet open={tambah} data={data} onClose={() => setTambah(false)} onTambah={(k, n, c) => { aksi.tambahBelanja(k, n, c); toast(t("{nama} masuk daftar belanja", { nama: data.barang.find((b) => b.kode === k)?.nama ?? k })); }} />
    </div>
  );
}

function AddSheet({ open, data, onClose, onTambah }: { open: boolean; data: DataDormWise; onClose: () => void; onTambah: (kode: string, jumlah: number, catatan: string) => void }) {
  const [kode, setKode] = useState("");
  const [jumlahT, setJumlahT] = useState("1");
  const [catatan, setCatatan] = useState("");
  const [coba, setCoba] = useState(false);
  useEffect(() => {
    if (!open) return;
    const pertama = data.barang.find((b) => !data.belanja.some((i) => i.kode === b.kode)) ?? data.barang[0];
    setKode(pertama?.kode ?? "");
    setJumlahT("1");
    setCatatan("");
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const b = data.barang.find((x) => x.kode === kode);
  const jumlah = uraikanAngka(jumlahT, { bolehNol: false });
  const eCatatan = catatan.length > 40 ? t("Maksimal {n} karakter", { n: 40 }) : null;
  const simpan = () => {
    setCoba(true);
    if (!b || !jumlah.ok || eCatatan) return;
    onTambah(b.kode, jumlah.nilai, catatan);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t("Tambah ke daftar belanja")} footer={<>
      <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
      <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Tambahkan")}</button>
    </>}>
      <Field label={t("Barang")} err={coba && !b ? t("Pilih barang") : null}>
        <select className={INPUT} value={kode} onChange={(e) => setKode(e.target.value)}>
          {data.barang.map((x) => <option key={x.kode} value={x.kode}>{x.nama} · {rupiah(x.harga)} ({t("stok {n}", { n: x.stok })})</option>)}
        </select>
      </Field>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Jumlah")} err={coba && !jumlah.ok ? jumlah.pesan : null} hint={b && jumlah.ok ? t("Perkiraan {uang}", { uang: rupiah(b.harga * jumlah.nilai) }) : undefined}>
          <input className={INPUT} inputMode="numeric" value={jumlahT} onChange={(e) => setJumlahT(e.target.value)} />
        </Field>
        <Field label={t("Catatan (opsional)")} err={coba ? eCatatan : null}>
          <input className={INPUT} value={catatan} maxLength={40} placeholder={t("Misalnya: yang ukuran besar")} onChange={(e) => setCatatan(e.target.value)} />
        </Field>
      </div>
      {b && data.belanja.some((i) => i.kode === b.kode) && <p className="dw-banner" data-s="info">{t("{nama} sudah ada di daftar. Jumlahnya akan ditambahkan.", { nama: b.nama })}</p>}
    </Sheet>
  );
}
