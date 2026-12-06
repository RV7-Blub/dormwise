import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, ShoppingCart, Sparkles, TriangleAlert, X } from "lucide-react";
import {
  LABEL_STOK,
  angka,
  labelBulan,
  rupiah,
  statusStok,
  totalDari,
  trxBulan,
  uraikanAngka,
  type DataDormWise,
} from "@/lib/dormwise";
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
  const sisa = data.pengaturan.anggaran - totalDari(trxBulan(data.transaksi, ym));
  const setelah = sisa - perkiraan;

  const otomatis = () => {
    const n = aksi.tambahOtomatis();
    toast(n ? `${n} barang stok menipis masuk daftar belanja` : "Tidak ada barang baru yang perlu dibeli");
  };

  return (
    <div className="flex flex-col gap-4">
      <StatStrip items={[
        { label: "Barang di daftar", value: rows.length, format: angka, meta: `${angka(rows.reduce((s, r) => s + r.jumlah, 0))} pcs total` },
        { label: "Perkiraan biaya", value: perkiraan, format: rupiah, meta: "pakai harga acuan terbaru" },
        { label: `Sisa anggaran ${labelBulan(ym, true)}`, value: sisa, format: rupiah, meta: "sebelum belanja" },
        { label: "Sisa setelah belanja", value: setelah, format: rupiah, meta: setelah < 0 ? <span className="font-semibold text-[var(--dw-down)]">anggaran tidak cukup</span> : "masih cukup" },
      ]} />

      <motion.div className="flex flex-wrap items-center gap-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <button type="button" className="dw-btn dw-btn-ink" onClick={() => setTambah(true)} disabled={!data.barang.length}><Plus size={16} aria-hidden="true" />Tambah barang</button>
        <button type="button" className="dw-btn" onClick={otomatis}><Sparkles size={16} aria-hidden="true" />Isi dari stok menipis</button>
        {rows.length > 0 && <ConfirmButton className="dw-btn dw-btn-ghost sm:ml-auto" confirmLabel="Kosongkan semua? Klik lagi" onConfirm={() => { aksi.kosongkanBelanja(); toast("Daftar belanja dikosongkan"); }}>Kosongkan</ConfirmButton>}
      </motion.div>

      {rows.length > 0 && setelah < 0 && (
        <p className="dw-banner" data-s="lewat"><TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />Perkiraan belanja melebihi sisa anggaran sebesar {rupiah(-setelah)}. Pertimbangkan mengurangi jumlah atau menunda barang yang belum mendesak.</p>
      )}

      <Land i={3} className="dw-pane overflow-hidden" label="Daftar belanja">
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
                        {r.b.kode} · stok {r.b.stok}
                        {s !== "aman" && <span className="dw-badge h-5 px-2 text-[11px]" data-s={s}>{LABEL_STOK[s]}</span>}
                        {r.catatan && <span>· {r.catatan}</span>}
                      </small>
                    </span>
                    <Stepper value={r.jumlah} min={0} onChange={(n) => { aksi.ubahBelanja(r.kode, n); if (n === 0) toast(`${r.b.nama} dihapus dari daftar`); }} label={`jumlah ${r.b.nama}`} />
                    <span className="w-[104px] text-right font-semibold max-sm:w-auto">{rupiah(r.jumlah * r.b.harga)}</span>
                    <span className="flex items-center gap-1 max-sm:ml-auto">
                      <button type="button" className="dw-btn dw-btn-sm dw-btn-ink" onClick={() => onCatat({ mode: "beli", kode: r.kode, jumlah: r.jumlah, dariBelanja: true })}><ShoppingCart size={14} aria-hidden="true" />Beli</button>
                      <button type="button" className="dw-icon-btn" aria-label={`Hapus ${r.b.nama} dari daftar`} onClick={() => { aksi.hapusBelanja(r.kode); toast(`${r.b.nama} dihapus dari daftar`); }}><X size={16} aria-hidden="true" /></button>
                    </span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <EmptyState
            title="Daftar belanja kosong"
            desc="Tambahkan barang yang mau dibeli, atau isi otomatis dari barang yang stoknya menipis."
            action={<button type="button" className="dw-btn dw-btn-ink" onClick={otomatis}><Sparkles size={16} aria-hidden="true" />Isi dari stok menipis</button>}
          />
        )}
      </Land>

      <AddSheet open={tambah} data={data} onClose={() => setTambah(false)} onTambah={(k, n, c) => { aksi.tambahBelanja(k, n, c); toast(`${data.barang.find((b) => b.kode === k)?.nama ?? k} masuk daftar belanja`); }} />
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
  const eCatatan = catatan.length > 40 ? "Maksimal 40 karakter" : null;
  const simpan = () => {
    setCoba(true);
    if (!b || !jumlah.ok || eCatatan) return;
    onTambah(b.kode, jumlah.nilai, catatan);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Tambah ke daftar belanja" footer={<>
      <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>Batal</button>
      <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>Tambahkan</button>
    </>}>
      <Field label="Barang" err={coba && !b ? "Pilih barang" : null}>
        <select className={INPUT} value={kode} onChange={(e) => setKode(e.target.value)}>
          {data.barang.map((x) => <option key={x.kode} value={x.kode}>{x.nama} · {rupiah(x.harga)} (stok {x.stok})</option>)}
        </select>
      </Field>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Jumlah" err={coba && !jumlah.ok ? jumlah.pesan : null} hint={b && jumlah.ok ? `Perkiraan ${rupiah(b.harga * jumlah.nilai)}` : undefined}>
          <input className={INPUT} inputMode="numeric" value={jumlahT} onChange={(e) => setJumlahT(e.target.value)} />
        </Field>
        <Field label="Catatan (opsional)" err={coba ? eCatatan : null}>
          <input className={INPUT} value={catatan} maxLength={40} placeholder="Misalnya: yang ukuran besar" onChange={(e) => setCatatan(e.target.value)} />
        </Field>
      </div>
      {b && data.belanja.some((i) => i.kode === b.kode) && <p className="dw-banner" data-s="info">{b.nama} sudah ada di daftar. Jumlahnya akan ditambahkan.</p>}
    </Sheet>
  );
}
