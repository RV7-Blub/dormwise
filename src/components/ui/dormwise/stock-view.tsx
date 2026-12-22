import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Pencil, Plus, Search, ShoppingBasket } from "lucide-react";
import {
  KATEGORI_BARANG,
  angka,
  cariBiner,
  cekKode,
  cekTeks,
  labelKategori,
  labelStok,
  perluBeli,
  rupiah,
  saranJumlahBeli,
  statusStok,
  uraikanAngka,
  type Barang,
  type DataDormWise,
} from "@/lib/dormwise";
import { lokal, t, tx } from "@/lib/i18n";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { ConfirmButton, EXPO, EmptyState, Field, INPUT, Segmented, Sheet, StatStrip, Stepper, Thumb } from "./primitives";
import type { CatatAwal, ToastFn } from "./types";

type Urut = "kode" | "nama" | "kategori" | "harga" | "stok";
/** label diterjemahkan saat ditampilkan. */
const URUT: { id: Urut; label: string }[] = [
  { id: "kode", label: "Kode" }, { id: "nama", label: "Nama" }, { id: "kategori", label: "Kategori" }, { id: "harga", label: "Harga" }, { id: "stok", label: "Stok" },
];
const warnaStok = { aman: "var(--dw-up)", menipis: "var(--dw-warn)", habis: "var(--dw-down)" } as const;

/** Menu 2 dan 4: kelola barang & stok, catat pemakaian. Muat katalog (menu 8) ada di Ringkasan. */
export function StockView({ data, aksi, onCatat, toast }: { data: DataDormWise; aksi: AksiDormWise; onCatat: (a: CatatAwal) => void; toast: ToastFn }) {
  const [q, setQ] = useState("");
  const [urut, setUrut] = useState<Urut>("kode");
  const [arah, setArah] = useState<"naik" | "turun">("naik");
  const [filter, setFilter] = useState<"semua" | "perlu">("semua");
  const [edit, setEdit] = useState<string | "baru" | null>(null);

  const barang = data.barang;
  const perlu = barang.filter(perluBeli);
  const kunci = q.trim().toLowerCase();
  const biner = /^[A-Za-z0-9_-]{2,10}$/.test(q.trim()) ? cariBiner(barang, q) : null;
  const list = barang
    .filter((b) => (filter === "semua" || perluBeli(b)) && (!kunci || `${b.kode} ${b.nama} ${b.kategori}`.toLowerCase().includes(kunci)))
    .sort((a, b) => {
      const x = a[urut], y = b[urut];
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), lokal());
      return arah === "naik" ? c : -c;
    });

  const pakai = (b: Barang, n = 1) => {
    if (b.stok <= 0) { toast(t("{nama} sudah habis", { nama: b.nama }), "warn"); return; }
    const sisa = Math.max(0, b.stok - n);
    aksi.pakaiStok(b.kode, n);
    if (sisa <= b.stokMin) toast(t("{nama} tinggal {sisa}. Segera beli kembali (saran {n}).", { nama: b.nama, sisa, n: Math.max(1, b.stokMin * 2 - sisa) }), "warn");
    else toast(t("Pemakaian dicatat: {nama} −{n}, sisa {sisa}", { nama: b.nama, n, sisa }));
  };
  const keBelanja = (b: Barang) => {
    /* sudah di daftar: jangan menambah lagi setiap diklik */
    const ada = data.belanja.find((i) => i.kode === b.kode);
    if (ada) { toast(t("{nama} sudah di daftar belanja ({n}). Ubah jumlahnya di halaman Belanja.", { nama: b.nama, n: ada.jumlah })); return; }
    aksi.tambahBelanja(b.kode, saranJumlahBeli(b));
    toast(t("{nama} masuk daftar belanja ({n})", { nama: b.nama, n: saranJumlahBeli(b) }));
  };

  return (
    <div className="flex flex-col gap-4">
      <StatStrip items={[
        { label: t("Barang di katalog"), value: barang.length, format: angka, meta: t("{n} kategori", { n: new Set(barang.map((b) => b.kategori)).size }) },
        { label: t("Nilai stok"), value: barang.reduce((s, b) => s + b.harga * b.stok, 0), format: rupiah, meta: t("harga acuan × stok") },
        { label: t("Stok menipis"), value: perlu.filter((b) => b.stok > 0).length, format: angka, meta: t("stok ≤ minimum") },
        { label: t("Habis"), value: perlu.filter((b) => b.stok <= 0).length, format: angka, meta: perlu.length ? t("segera beli kembali") : t("semua aman") },
      ]} />

      <motion.div className="grid gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented<"semua" | "perlu"> label={t("Saring")} items={[{ id: "semua", label: t("Semua") }, { id: "perlu", label: t("Perlu dibeli") }]} value={filter} onChange={setFilter} counts={{ perlu: perlu.length }} />
          <div className="ml-auto flex flex-wrap gap-2 max-sm:w-full">
            <button type="button" className="dw-btn dw-btn-ink max-sm:w-full" onClick={() => setEdit("baru")}><Plus size={16} aria-hidden="true" />{t("Tambah barang")}</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-0 flex-[1_1_240px] sm:max-w-[340px]">
            <span className="sr-only">{t("Cari barang")}</span>
            <Search size={16} className="dw-faint pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input className="dw-input rounded-full pl-9" placeholder={t("Cari kode (PGG01) atau kata kunci (sabun)")} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="flex items-center gap-2 max-sm:w-full">
            <label className="flex items-center gap-2 max-sm:flex-1">
              <span className="dw-muted text-[12.5px] font-semibold">{t("Urutkan")}</span>
              <select className="dw-input h-10 w-auto rounded-full text-[13.5px] max-sm:flex-1" value={urut} onChange={(e) => setUrut(e.target.value as Urut)}>
                {URUT.map((u) => <option key={u.id} value={u.id}>{t(u.label)}</option>)}
              </select>
            </label>
            <Segmented<"naik" | "turun"> small label={t("Arah urutan")} items={[{ id: "naik", label: t("Naik") }, { id: "turun", label: t("Turun") }]} value={arah} onChange={setArah} />
          </div>
        </div>
        <AnimatePresence initial={false}>
          {kunci && (
            <motion.p key="hint" className="dw-faint text-[12.5px]" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              {biner && biner.indeks >= 0
                ? tx("Kode {kode} ditemukan dengan pencarian biner dalam {langkah} langkah (dari {n} barang).", { kode: <b className="text-[var(--dw-text)]">{barang[biner.indeks].kode}</b>, langkah: biner.langkah, n: barang.length })
                : t("Pencarian kata kunci (linear): {n} barang cocok.", { n: list.length })}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>

      {list.length ? (
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {list.map((b, i) => {
            const s = statusStok(b);
            const rasio = Math.min(1, b.stok / Math.max(1, b.stokMin * 2));
            const diDaftar = data.belanja.find((x) => x.kode === b.kode);
            return (
              <motion.article key={b.kode} layout="position" className="dw-pane flex min-w-0 flex-col gap-3 p-4"
                initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EXPO, delay: 0.15 + Math.min(i, 12) * 0.035 }}>
                <div className="flex items-start gap-3">
                  <Thumb nama={b.nama} kategori={b.kategori} size={42} radius={13} />
                  <div className="grid min-w-0 flex-1">
                    <button type="button" onClick={() => setEdit(b.kode)} className="truncate text-left text-[15px] font-semibold hover:underline">{b.nama}</button>
                    <small className="dw-faint truncate text-[12.5px]">{b.kode} · {labelKategori(b.kategori)}</small>
                  </div>
                  <span className="dw-badge" data-s={s}>{labelStok(s)}</span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <b className="text-[16px] font-semibold">{rupiah(b.harga)}</b>
                  <span className="dw-muted text-[12.5px]">{t("stok")} <b className="text-[var(--dw-text)]">{b.stok}</b> · {t("min")} {b.stokMin}</span>
                </div>
                <span className="dw-well block h-1.5 overflow-hidden rounded-full" aria-hidden="true">
                  <motion.span className="block h-full origin-left rounded-full" style={{ background: warnaStok[s] }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.03, rasio) }} transition={{ duration: 0.9, ease: EXPO }} />
                </span>
                <div className="mt-auto flex flex-wrap gap-1.5 border-t border-dashed border-[var(--dw-line-2)] pt-3">
                  <button type="button" className="dw-btn dw-btn-sm" disabled={b.stok <= 0} onClick={() => pakai(b)} aria-label={t("Pakai 1 {nama}", { nama: b.nama })}><Minus size={14} aria-hidden="true" />{t("Pakai 1")}</button>
                  <button type="button" className="dw-btn dw-btn-sm" onClick={() => keBelanja(b)} aria-label={t("Masukkan {nama} ke daftar belanja", { nama: b.nama })}>
                    <ShoppingBasket size={14} aria-hidden="true" />{diDaftar ? t("Di daftar ({n})", { n: diDaftar.jumlah }) : t("Belanja")}
                  </button>
                  <button type="button" className="dw-icon-btn ml-auto" onClick={() => setEdit(b.kode)} aria-label={t("Ubah {nama}", { nama: b.nama })}><Pencil size={16} aria-hidden="true" /></button>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="dw-pane">
          <EmptyState
            title={barang.length ? t("Tidak ada barang yang cocok") : t("Katalog masih kosong")}
            desc={barang.length ? t("Coba kata kunci lain atau pilih Semua.") : t("Tambahkan barang satu per satu, atau impor katalog lewat tombol Impor file di Ringkasan.")}
            action={!barang.length ? <button type="button" className="dw-btn dw-btn-ink" onClick={() => setEdit("baru")}><Plus size={16} aria-hidden="true" />{t("Tambah barang")}</button> : undefined}
          />
        </div>
      )}

      <BarangSheet kode={edit} data={data} aksi={aksi} onClose={() => setEdit(null)} onCatat={onCatat} onPakai={pakai} onBelanja={keBelanja} toast={toast} />
    </div>
  );
}

/* ── lembar tambah / ubah barang ────────────────────────────────────────── */
function BarangSheet({ kode, data, aksi, onClose, onCatat, onPakai, onBelanja, toast }: {
  kode: string | "baru" | null; data: DataDormWise; aksi: AksiDormWise; onClose: () => void; onCatat: (a: CatatAwal) => void;
  onPakai: (b: Barang, n: number) => void; onBelanja: (b: Barang) => void; toast: ToastFn;
}) {
  const asli = kode && kode !== "baru" ? data.barang.find((b) => b.kode === kode) ?? null : null;
  const [f, setF] = useState({ kode: "", nama: "", kategori: KATEGORI_BARANG[0], harga: "", stok: "0", stokMin: "1" });
  const [coba, setCoba] = useState(false);
  const [nPakai, setNPakai] = useState(1);
  useEffect(() => {
    if (!kode) return;
    const b = kode !== "baru" ? data.barang.find((x) => x.kode === kode) : undefined;
    setF(b ? { kode: b.kode, nama: b.nama, kategori: b.kategori, harga: String(b.harga), stok: String(b.stok), stokMin: String(b.stokMin) } : { kode: "", nama: "", kategori: KATEGORI_BARANG[0], harga: "", stok: "0", stokMin: "1" });
    setCoba(false);
    setNPakai(1);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kode]);

  const K = f.kode.trim().toUpperCase();
  const harga = uraikanAngka(f.harga, { bolehNol: false });
  const stok = uraikanAngka(f.stok);
  const stokMin = uraikanAngka(f.stokMin);
  const err = {
    kode: cekKode(f.kode) ?? (data.barang.some((b) => b.kode === K && b.kode !== asli?.kode) ? t("Kode {kode} sudah dipakai", { kode: K }) : null),
    nama: cekTeks(f.nama),
    kategori: cekTeks(f.kategori, 20),
    harga: harga.ok ? null : harga.pesan,
    stok: stok.ok ? null : stok.pesan,
    stokMin: stokMin.ok ? null : stokMin.pesan,
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const kategoriAda = [...new Set([...KATEGORI_BARANG, ...data.barang.map((b) => b.kategori)])];

  const simpan = () => {
    setCoba(true);
    if (Object.values(err).some(Boolean) || !harga.ok || !stok.ok || !stokMin.ok) return;
    const b: Barang = { kode: K, nama: f.nama.trim(), kategori: f.kategori.trim(), harga: harga.nilai, stok: stok.nilai, stokMin: stokMin.nilai };
    aksi.simpanBarang(b, asli?.kode);
    toast(asli ? t("{nama} diperbarui", { nama: b.nama }) : t("{nama} ditambahkan ke katalog", { nama: b.nama }));
    if (b.stok <= b.stokMin) toast(b.stok <= 0 ? t("Stok {nama} habis. Segera beli kembali.", { nama: b.nama }) : t("Stok {nama} menipis. Segera beli kembali.", { nama: b.nama }), "warn");
    onClose();
  };

  return (
    <Sheet
      open={!!kode}
      onClose={onClose}
      title={asli ? t("Ubah barang") : t("Tambah barang")}
      footer={<>
        {asli && <ConfirmButton className="dw-btn mr-auto" confirmLabel={t("Yakin hapus? Klik lagi")} onConfirm={() => { const batal = aksi.hapusBarang(asli.kode); toast(t("{nama} dihapus dari katalog", { nama: asli.nama }), "ok", batal); onClose(); }}>{t("Hapus")}</ConfirmButton>}
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")}</button>
      </>}
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Kode")} err={coba ? err.kode : null} hint={t("Unik, tanpa spasi. Contoh: MIE01")}>
          <input className={`${INPUT} uppercase`} value={f.kode} maxLength={10} aria-invalid={coba && !!err.kode} onChange={set("kode")} />
        </Field>
        <Field label={t("Kategori")} err={coba ? err.kategori : null}>
          <input className={INPUT} list="dw-kategori" value={f.kategori} maxLength={20} aria-invalid={coba && !!err.kategori} onChange={set("kategori")} />
          <datalist id="dw-kategori">{kategoriAda.map((k) => <option key={k} value={k} />)}</datalist>
        </Field>
        <Field label={t("Nama barang")} err={coba ? err.nama : null} wide>
          <input className={INPUT} value={f.nama} maxLength={40} aria-invalid={coba && !!err.nama} onChange={set("nama")} />
        </Field>
        <Field label={t("Harga acuan (Rp)")} err={coba ? err.harga : null}>
          <input className={INPUT} inputMode="numeric" value={f.harga} aria-invalid={coba && !!err.harga} onChange={set("harga")} />
        </Field>
        <div className="grid grid-cols-2 gap-3.5">
          <Field label={t("Stok")} err={coba ? err.stok : null}>
            <input className={INPUT} inputMode="numeric" value={f.stok} aria-invalid={coba && !!err.stok} onChange={set("stok")} />
          </Field>
          <Field label={t("Stok minimum")} err={coba ? err.stokMin : null}>
            <input className={INPUT} inputMode="numeric" value={f.stokMin} aria-invalid={coba && !!err.stokMin} onChange={set("stokMin")} />
          </Field>
        </div>
      </div>

      {asli && (
        <>
          <section aria-label={t("Catat pemakaian")} className="grid gap-3 border-t border-[var(--dw-line)] pt-[18px]">
            <h3 className="text-[15px] font-semibold">{t("Catat pemakaian")}</h3>
            <p className="dw-faint -mt-1.5 text-[13px]">{t("Stok berkurang. Kamu diingatkan kalau sudah di bawah minimum.")}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Stepper value={nPakai} onChange={setNPakai} min={1} max={Math.max(1, asli.stok)} label={t("jumlah dipakai")} />
              <button type="button" className="dw-btn" disabled={asli.stok <= 0} onClick={() => { onPakai(asli, Math.min(nPakai, asli.stok)); setNPakai(1); }}>
                <Minus size={16} aria-hidden="true" />{t("Pakai {n}", { n: Math.min(nPakai, Math.max(asli.stok, 1)) })}
              </button>
              <span className="dw-muted text-[13px]">{t("Stok sekarang")} <b className="text-[var(--dw-text)]">{asli.stok}</b></span>
            </div>
          </section>
          <section aria-label={t("Beli kembali")} className="grid gap-3 border-t border-[var(--dw-line)] pt-[18px]">
            <h3 className="text-[15px] font-semibold">{t("Beli kembali")}</h3>
            {perluBeli(asli) && (
              <p className="dw-banner" data-s={asli.stok <= 0 ? "lewat" : "waspada"}>
                {(() => {
                  const v = { n: saranJumlahBeli(asli), uang: rupiah(saranJumlahBeli(asli) * asli.harga) };
                  return asli.stok <= 0 ? t("Stok habis. Saran beli {n}, perkiraan {uang}.", v) : t("Stok menipis. Saran beli {n}, perkiraan {uang}.", v);
                })()}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="dw-btn dw-btn-ink" onClick={() => { onClose(); onCatat({ mode: "beli", kode: asli.kode, jumlah: saranJumlahBeli(asli) }); }}>{t("Beli sekarang")}</button>
              <button type="button" className="dw-btn" onClick={() => onBelanja(asli)}><ShoppingBasket size={16} aria-hidden="true" />{t("Masukkan ke daftar belanja")}</button>
            </div>
          </section>
        </>
      )}
    </Sheet>
  );
}
