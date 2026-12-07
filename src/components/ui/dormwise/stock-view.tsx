import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Minus, Pencil, Plus, Search, ShoppingBasket, Upload } from "lucide-react";
import {
  CONTOH_TSV,
  KATEGORI_BARANG,
  LABEL_STOK,
  angka,
  bacaKatalogTSV,
  cariBiner,
  cekKode,
  cekTeks,
  gabungKatalog,
  keTSV,
  perluBeli,
  rupiah,
  saranJumlahBeli,
  statusStok,
  unduh,
  uraikanAngka,
  type Barang,
  type BarangMasuk,
  type BarisSalah,
  type DataDormWise,
} from "@/lib/dormwise";
import { bacaTeksFile, fileExcel, TERIMA_FILE_KATALOG } from "@/lib/xlsx";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { CALM, ConfirmButton, EXPO, EmptyState, Field, INPUT, Segmented, Sheet, StatStrip, Stepper, Thumb } from "./primitives";
import type { CatatAwal, ToastFn } from "./types";

type Urut = "kode" | "nama" | "kategori" | "harga" | "stok";
const URUT: { id: Urut; label: string }[] = [
  { id: "kode", label: "Kode" }, { id: "nama", label: "Nama" }, { id: "kategori", label: "Kategori" }, { id: "harga", label: "Harga" }, { id: "stok", label: "Stok" },
];
const warnaStok = { aman: "var(--dw-up)", menipis: "var(--dw-warn)", habis: "var(--dw-down)" } as const;

/** Menu 2, 4 dan 8: kelola barang & stok, catat pemakaian, muat katalog dari file. */
export function StockView({ data, aksi, onCatat, toast }: { data: DataDormWise; aksi: AksiDormWise; onCatat: (a: CatatAwal) => void; toast: ToastFn }) {
  const [q, setQ] = useState("");
  const [urut, setUrut] = useState<Urut>("kode");
  const [arah, setArah] = useState<"naik" | "turun">("naik");
  const [filter, setFilter] = useState<"semua" | "perlu">("semua");
  const [edit, setEdit] = useState<string | "baru" | null>(null);
  const [impor, setImpor] = useState(false);

  const barang = data.barang;
  const perlu = barang.filter(perluBeli);
  const kunci = q.trim().toLowerCase();
  const biner = /^[A-Za-z0-9_-]{2,10}$/.test(q.trim()) ? cariBiner(barang, q) : null;
  const list = barang
    .filter((b) => (filter === "semua" || perluBeli(b)) && (!kunci || `${b.kode} ${b.nama} ${b.kategori}`.toLowerCase().includes(kunci)))
    .sort((a, b) => {
      const x = a[urut], y = b[urut];
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "id");
      return arah === "naik" ? c : -c;
    });

  const pakai = (b: Barang, n = 1) => {
    if (b.stok <= 0) { toast(`${b.nama} sudah habis`, "warn"); return; }
    const sisa = Math.max(0, b.stok - n);
    aksi.pakaiStok(b.kode, n);
    if (sisa <= b.stokMin) toast(`${b.nama} tinggal ${sisa}. Segera beli kembali (saran ${Math.max(1, b.stokMin * 2 - sisa)}).`, "warn");
    else toast(`Pemakaian dicatat: ${b.nama} −${n}, sisa ${sisa}`);
  };
  const keBelanja = (b: Barang) => {
    aksi.tambahBelanja(b.kode, saranJumlahBeli(b));
    toast(`${b.nama} masuk daftar belanja (${saranJumlahBeli(b)})`);
  };

  return (
    <div className="flex flex-col gap-4">
      <StatStrip items={[
        { label: "Barang di katalog", value: barang.length, format: angka, meta: `${new Set(barang.map((b) => b.kategori)).size} kategori` },
        { label: "Nilai stok", value: barang.reduce((s, b) => s + b.harga * b.stok, 0), format: rupiah, meta: "harga acuan × stok" },
        { label: "Stok menipis", value: perlu.filter((b) => b.stok > 0).length, format: angka, meta: "stok ≤ minimum" },
        { label: "Habis", value: perlu.filter((b) => b.stok <= 0).length, format: angka, meta: perlu.length ? "segera beli kembali" : "semua aman" },
      ]} />

      <motion.div className="grid gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented<"semua" | "perlu"> label="Saring" items={[{ id: "semua", label: "Semua" }, { id: "perlu", label: "Perlu dibeli" }]} value={filter} onChange={setFilter} counts={{ perlu: perlu.length }} />
          <div className="ml-auto flex flex-wrap gap-2 max-sm:w-full">
            <button type="button" className="dw-btn max-sm:flex-1" onClick={() => setImpor(true)}><Upload size={16} aria-hidden="true" />Muat dari file</button>
            <button type="button" className="dw-btn max-sm:flex-1" disabled={!barang.length} onClick={() => { unduh("katalog-dormwise.tsv", keTSV(barang), "text/tab-separated-values"); toast("Katalog diekspor ke katalog-dormwise.tsv"); }}><Download size={16} aria-hidden="true" />Ekspor TSV</button>
            <button type="button" className="dw-btn dw-btn-ink max-sm:w-full" onClick={() => setEdit("baru")}><Plus size={16} aria-hidden="true" />Tambah barang</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-0 flex-[1_1_240px] sm:max-w-[340px]">
            <span className="sr-only">Cari barang</span>
            <Search size={16} className="dw-faint pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input className="dw-input rounded-full pl-9" placeholder="Cari kode (PGG01) atau kata kunci (sabun)" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="flex items-center gap-2 max-sm:w-full">
            <label className="flex items-center gap-2 max-sm:flex-1">
              <span className="dw-muted text-[12.5px] font-semibold">Urutkan</span>
              <select className="dw-input h-10 w-auto rounded-full text-[13.5px] max-sm:flex-1" value={urut} onChange={(e) => setUrut(e.target.value as Urut)}>
                {URUT.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
              </select>
            </label>
            <Segmented<"naik" | "turun"> small label="Arah urutan" items={[{ id: "naik", label: "Naik" }, { id: "turun", label: "Turun" }]} value={arah} onChange={setArah} />
          </div>
        </div>
        <AnimatePresence initial={false}>
          {kunci && (
            <motion.p key="hint" className="dw-faint text-[12.5px]" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              {biner && biner.indeks >= 0
                ? <>Kode <b className="text-[var(--dw-text)]">{barang[biner.indeks].kode}</b> ditemukan dengan pencarian biner dalam {biner.langkah} langkah (dari {barang.length} barang).</>
                : <>Pencarian kata kunci (linear): {list.length} barang cocok.</>}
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
                    <small className="dw-faint truncate text-[12.5px]">{b.kode} · {b.kategori}</small>
                  </div>
                  <span className="dw-badge" data-s={s}>{LABEL_STOK[s]}</span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <b className="text-[16px] font-semibold">{rupiah(b.harga)}</b>
                  <span className="dw-muted text-[12.5px]">stok <b className="text-[var(--dw-text)]">{b.stok}</b> · min {b.stokMin}</span>
                </div>
                <span className="dw-well block h-1.5 overflow-hidden rounded-full" aria-hidden="true">
                  <motion.span className="block h-full origin-left rounded-full" style={{ background: warnaStok[s] }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.03, rasio) }} transition={{ duration: 0.9, ease: EXPO }} />
                </span>
                <div className="mt-auto flex flex-wrap gap-1.5 border-t border-dashed border-[var(--dw-line-2)] pt-3">
                  <button type="button" className="dw-btn dw-btn-sm" disabled={b.stok <= 0} onClick={() => pakai(b)} aria-label={`Pakai 1 ${b.nama}`}><Minus size={14} aria-hidden="true" />Pakai 1</button>
                  <button type="button" className="dw-btn dw-btn-sm" onClick={() => keBelanja(b)} aria-label={`Masukkan ${b.nama} ke daftar belanja`}>
                    <ShoppingBasket size={14} aria-hidden="true" />{diDaftar ? `Di daftar (${diDaftar.jumlah})` : "Belanja"}
                  </button>
                  <button type="button" className="dw-icon-btn ml-auto" onClick={() => setEdit(b.kode)} aria-label={`Ubah ${b.nama}`}><Pencil size={16} aria-hidden="true" /></button>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div className="dw-pane">
          <EmptyState
            title={barang.length ? "Tidak ada barang yang cocok" : "Katalog masih kosong"}
            desc={barang.length ? "Coba kata kunci lain atau pilih Semua." : "Tambahkan barang satu per satu, atau muat katalog dari file TSV."}
            action={!barang.length ? <button type="button" className="dw-btn dw-btn-ink" onClick={() => setImpor(true)}><Upload size={16} aria-hidden="true" />Muat dari file</button> : undefined}
          />
        </div>
      )}

      <BarangSheet kode={edit} data={data} aksi={aksi} onClose={() => setEdit(null)} onCatat={onCatat} onPakai={pakai} onBelanja={keBelanja} toast={toast} />
      <ImportSheet open={impor} data={data} onClose={() => setImpor(false)} onMuat={aksi.muatKatalog} toast={toast} />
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
    kode: cekKode(f.kode) ?? (data.barang.some((b) => b.kode === K && b.kode !== asli?.kode) ? `Kode ${K} sudah dipakai` : null),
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
    toast(asli ? `${b.nama} diperbarui` : `${b.nama} ditambahkan ke katalog`);
    if (b.stok <= b.stokMin) toast(`Stok ${b.nama} ${b.stok <= 0 ? "habis" : "menipis"}. Segera beli kembali.`, "warn");
    onClose();
  };

  return (
    <Sheet
      open={!!kode}
      onClose={onClose}
      title={asli ? "Ubah barang" : "Tambah barang"}
      footer={<>
        {asli && <ConfirmButton className="dw-btn mr-auto" confirmLabel="Yakin hapus? Klik lagi" onConfirm={() => { aksi.hapusBarang(asli.kode); toast(`${asli.nama} dihapus dari katalog`); onClose(); }}>Hapus</ConfirmButton>}
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>Batal</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>Simpan</button>
      </>}
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Kode" err={coba ? err.kode : null} hint="Unik, tanpa spasi. Contoh: MIE01">
          <input className={`${INPUT} uppercase`} value={f.kode} maxLength={10} aria-invalid={coba && !!err.kode} onChange={set("kode")} />
        </Field>
        <Field label="Kategori" err={coba ? err.kategori : null}>
          <input className={INPUT} list="dw-kategori" value={f.kategori} maxLength={20} aria-invalid={coba && !!err.kategori} onChange={set("kategori")} />
          <datalist id="dw-kategori">{kategoriAda.map((k) => <option key={k} value={k} />)}</datalist>
        </Field>
        <Field label="Nama barang" err={coba ? err.nama : null} wide>
          <input className={INPUT} value={f.nama} maxLength={40} aria-invalid={coba && !!err.nama} onChange={set("nama")} />
        </Field>
        <Field label="Harga acuan (Rp)" err={coba ? err.harga : null}>
          <input className={INPUT} inputMode="numeric" value={f.harga} aria-invalid={coba && !!err.harga} onChange={set("harga")} />
        </Field>
        <div className="grid grid-cols-2 gap-3.5">
          <Field label="Stok" err={coba ? err.stok : null}>
            <input className={INPUT} inputMode="numeric" value={f.stok} aria-invalid={coba && !!err.stok} onChange={set("stok")} />
          </Field>
          <Field label="Stok minimum" err={coba ? err.stokMin : null}>
            <input className={INPUT} inputMode="numeric" value={f.stokMin} aria-invalid={coba && !!err.stokMin} onChange={set("stokMin")} />
          </Field>
        </div>
      </div>

      {asli && (
        <>
          <section aria-label="Catat pemakaian" className="grid gap-3 border-t border-[var(--dw-line)] pt-[18px]">
            <h3 className="text-[15px] font-semibold">Catat pemakaian</h3>
            <p className="dw-faint -mt-1.5 text-[13px]">Stok berkurang. Kamu diingatkan kalau sudah di bawah minimum.</p>
            <div className="flex flex-wrap items-center gap-3">
              <Stepper value={nPakai} onChange={setNPakai} min={1} max={Math.max(1, asli.stok)} label="jumlah dipakai" />
              <button type="button" className="dw-btn" disabled={asli.stok <= 0} onClick={() => { onPakai(asli, Math.min(nPakai, asli.stok)); setNPakai(1); }}>
                <Minus size={16} aria-hidden="true" />Pakai {Math.min(nPakai, Math.max(asli.stok, 1))}
              </button>
              <span className="dw-muted text-[13px]">Stok sekarang <b className="text-[var(--dw-text)]">{asli.stok}</b></span>
            </div>
          </section>
          <section aria-label="Beli kembali" className="grid gap-3 border-t border-[var(--dw-line)] pt-[18px]">
            <h3 className="text-[15px] font-semibold">Beli kembali</h3>
            {perluBeli(asli) && (
              <p className="dw-banner" data-s={asli.stok <= 0 ? "lewat" : "waspada"}>
                Stok {asli.stok <= 0 ? "habis" : "menipis"}. Saran beli {saranJumlahBeli(asli)}, perkiraan {rupiah(saranJumlahBeli(asli) * asli.harga)}.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="dw-btn dw-btn-ink" onClick={() => { onClose(); onCatat({ mode: "beli", kode: asli.kode, jumlah: saranJumlahBeli(asli) }); }}>Beli sekarang</button>
              <button type="button" className="dw-btn" onClick={() => onBelanja(asli)}><ShoppingBasket size={16} aria-hidden="true" />Masukkan ke daftar belanja</button>
            </div>
          </section>
        </>
      )}
    </Sheet>
  );
}

/* ── lembar muat katalog dari file TSV ──────────────────────────────────── */
function ImportSheet({ open, data, onClose, onMuat, toast }: { open: boolean; data: DataDormWise; onClose: () => void; onMuat: (b: Barang[]) => void; toast: ToastFn }) {
  const [sumber, setSumber] = useState<{ nama: string; valid: BarangMasuk[]; salah: BarisSalah[] } | null>(null);
  const [mode, setMode] = useState<"gabung" | "ganti">("gabung");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setSumber(null); setMode("gabung"); } }, [open]);

  const baca = (nama: string, teks: string) => {
    const h = bacaKatalogTSV(teks);
    setSumber({ nama, ...h });
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 1_000_000) { toast("File terlalu besar (maksimal 1 MB)", "warn"); return; }
    bacaTeksFile(file).then((t) => baca(file.name, t)).catch((err: unknown) => toast(err instanceof Error && fileExcel(file.name) ? err.message : "File tidak bisa dibaca", "warn"));
  };
  const muat = () => {
    if (!sumber?.valid.length) return;
    const h = gabungKatalog(data.barang, sumber.valid, mode);
    onMuat(h.barang);
    toast(mode === "ganti" ? `Katalog diganti: ${h.ditambah} barang` : `Katalog digabung: ${h.ditambah} baru, ${h.diperbarui} diperbarui`);
    if (h.perubahanHarga.length) toast(`${h.perubahanHarga.length} harga acuan berubah, misalnya ${h.perubahanHarga[0].nama}: ${rupiah(h.perubahanHarga[0].dari)} → ${rupiah(h.perubahanHarga[0].ke)}`);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title="Muat katalog dari file"
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>Batal</button>
        <button type="button" className="dw-btn dw-btn-ink" disabled={!sumber?.valid.length} onClick={muat}>Muat {sumber?.valid.length ?? 0} barang</button>
      </>}
    >
      <p className="dw-muted text-[13.5px]">
        Format TSV (dipisah TAB): <span className="dw-mono">kode, nama, kategori, harga, stok, stok_min</span>. Kolom stok boleh dikosongkan. Baris judul dan baris berawalan <span className="dw-mono">#</span> diabaikan. File Excel (.xlsx) juga bisa langsung dipilih; yang dibaca sheet pertamanya.
      </p>
      <div className="flex flex-wrap gap-2">
        <input ref={fileRef} type="file" accept={TERIMA_FILE_KATALOG} className="sr-only" onChange={onFile} tabIndex={-1} aria-hidden="true" />
        <button type="button" className="dw-btn dw-btn-ink" onClick={() => fileRef.current?.click()}><Upload size={16} aria-hidden="true" />Pilih file .xlsx / .tsv</button>
        {Object.entries(CONTOH_TSV).map(([k, c]) => (
          <button key={k} type="button" className="dw-btn dw-btn-sm" onClick={() => baca(`${c.label} (contoh)`, c.isi)}>{c.label}</button>
        ))}
      </div>

      {sumber && (
        <motion.div className="grid gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: CALM }}>
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-[14px]">{sumber.nama}</b>
            <span className="dw-badge" data-s="aman">{sumber.valid.length} valid</span>
            {sumber.salah.length > 0 && <span className="dw-badge" data-s="lewat">{sumber.salah.length} ditolak</span>}
          </div>
          {sumber.salah.length > 0 && (
            <section aria-label="Baris yang ditolak" className="grid gap-2">
              <h3 className="text-[13.5px] font-semibold">Baris yang dilewati</h3>
              <ul className="dw-scroll m-0 grid max-h-[220px] list-none gap-1.5 overflow-y-auto p-0">
                {sumber.salah.map((s) => (
                  <li key={s.baris} className="rounded-[12px] bg-[var(--dw-down-soft)] px-3 py-2">
                    <p className="text-[13px] font-semibold text-[var(--dw-down)]">Baris {s.baris}: {s.alasan}</p>
                    <p className="dw-mono dw-muted truncate">{s.isi}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {sumber.valid.length > 0 && (
            <>
              <section aria-label="Pratinjau data valid" className="grid gap-2">
                <h3 className="text-[13.5px] font-semibold">Pratinjau</h3>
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
                  {sumber.valid.length > 6 && <p className="dw-faint px-3 py-2 text-[12.5px]">… dan {sumber.valid.length - 6} lainnya</p>}
                </div>
              </section>
              <section aria-label="Cara memuat" className="grid gap-2">
                <Segmented<"gabung" | "ganti"> label="Cara memuat" items={[{ id: "gabung", label: "Gabungkan" }, { id: "ganti", label: "Ganti semua" }]} value={mode} onChange={setMode} />
                <p className="dw-faint text-[13px]">
                  {mode === "gabung"
                    ? "Barang dengan kode sama diperbarui nama, kategori, dan harganya. Stok lama tetap. Kode baru ditambahkan."
                    : `Seluruh katalog (${data.barang.length} barang) diganti isi file. Daftar belanja untuk barang yang hilang ikut dihapus.`}
                </p>
              </section>
            </>
          )}
        </motion.div>
      )}
    </Sheet>
  );
}
