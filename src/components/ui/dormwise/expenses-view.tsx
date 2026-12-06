import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Download, Plus, Search } from "lucide-react";
import {
  angka,
  hariBerjalan,
  keCSV,
  labelBulan,
  labelTanggal,
  perKategori,
  rupiah,
  totalDari,
  trxBulan,
  unduh,
  type DataDormWise,
  type Transaksi,
} from "@/lib/dormwise";
import { ConfirmButton, EmptyState, Land, MonthNav, Segmented, Sheet, StatStrip, Thumb } from "./primitives";
import type { ToastFn } from "./types";

/** Menu 5 "Riwayat pengeluaran": per bulan atau semua bulan, bisa dihapus. */
export function ExpensesView({ data, onBulan, onCatat, onHapus, toast }: {
  data: DataDormWise;
  onBulan: (ym: string) => void;
  onCatat: () => void;
  onHapus: (id: string) => void;
  toast: ToastFn;
}) {
  const ym = data.pengaturan.bulanAktif;
  const [rentang, setRentang] = useState<"bulan" | "semua">("bulan");
  const [kat, setKat] = useState("Semua");
  const [q, setQ] = useState("");
  const [batas, setBatas] = useState(60);
  const [bukaId, setBukaId] = useState<string | null>(null);

  const dasar = useMemo(() => (rentang === "bulan" ? trxBulan(data.transaksi, ym) : data.transaksi), [data.transaksi, rentang, ym]);
  const kategori = ["Semua", ...perKategori(dasar).map((k) => k.label)];
  const aktifKat = kategori.includes(kat) ? kat : "Semua";
  const kunci = q.trim().toLowerCase();
  const shown = [...dasar]
    .reverse()
    .filter((t) => (aktifKat === "Semua" || t.kategori === aktifKat) && (!kunci || `${t.nama} ${t.kode} ${t.keterangan} ${t.kategori}`.toLowerCase().includes(kunci)))
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const total = totalDari(shown);
  const tertinggi = shown.reduce<Transaksi | null>((m, t) => (!m || t.total > m.total ? t : m), null);
  const hari = rentang === "bulan" ? hariBerjalan(ym) : 0;
  const buka = data.transaksi.find((t) => t.id === bukaId) ?? null;

  const ekspor = () => {
    const nama = rentang === "bulan" ? `dormwise-${ym}.csv` : "dormwise-semua.csv";
    unduh(nama, keCSV([...shown].reverse()), "text/csv");
    toast(`Diekspor: ${nama} (${shown.length} transaksi)`);
  };

  return (
    <div className="flex flex-col gap-4">
      <StatStrip items={[
        { label: rentang === "bulan" ? `Total ${labelBulan(ym)}` : "Total semua bulan", value: total, format: rupiah, meta: aktifKat === "Semua" ? "semua kategori" : aktifKat },
        { label: "Jumlah transaksi", value: shown.length, format: angka, meta: rentang === "bulan" ? `${hari} hari berjalan` : "sejak awal pencatatan" },
        { label: "Rata-rata per transaksi", value: shown.length ? total / shown.length : 0, format: rupiah, meta: hari ? `${rupiah(total / hari)} per hari` : "—" },
        { label: "Pengeluaran tertinggi", value: tertinggi?.total ?? 0, format: rupiah, meta: tertinggi ? `${tertinggi.nama} · ${labelTanggal(tertinggi.tanggal, false)}` : "—" },
      ]} />

      <motion.div className="grid gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented<"bulan" | "semua"> label="Rentang" items={[{ id: "bulan", label: "Bulan aktif" }, { id: "semua", label: "Semua bulan" }]} value={rentang} onChange={(r) => { setRentang(r); setBatas(60); }} />
          {rentang === "bulan" && <MonthNav value={ym} onChange={onBulan} />}
          <div className="ml-auto flex gap-2 max-sm:w-full">
            <button type="button" className="dw-btn max-sm:flex-1" onClick={ekspor} disabled={!shown.length}><Download size={16} aria-hidden="true" />Ekspor CSV</button>
            <button type="button" className="dw-btn dw-btn-ink max-sm:flex-1" onClick={onCatat}><Plus size={16} aria-hidden="true" />Catat</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="dw-noscroll -m-[3px] flex max-w-full gap-1.5 overflow-x-auto p-[3px]" role="group" aria-label="Kategori">
            {kategori.map((k) => (
              <button key={k} type="button" aria-pressed={aktifKat === k} onClick={() => setKat(k)}
                className={`h-9 flex-none rounded-full px-[13px] text-[12.5px] font-semibold transition-colors ${aktifKat === k ? "bg-[var(--dw-pill)] text-[var(--dw-on-pill)]" : "dw-muted bg-[var(--dw-glass-2)] shadow-[inset_0_0_0_1px_var(--dw-line)] hover:text-[var(--dw-text)]"}`}>
                {k}
              </button>
            ))}
          </div>
          <label className="relative ml-auto min-w-0 flex-[1_1_220px] sm:max-w-[320px]">
            <span className="sr-only">Cari transaksi</span>
            <Search size={16} className="dw-faint pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input className="dw-input rounded-full pl-9" placeholder="Cari nama, kode, atau keterangan" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
      </motion.div>

      <Land i={4} className="dw-pane overflow-hidden" label="Riwayat pengeluaran">
        <div className="dw-scroll overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="dw-muted bg-[var(--dw-surface-2)] text-left text-xs">
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] py-2.5 pl-5 pr-3.5 font-semibold max-sm:pl-4">Tanggal</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] px-3.5 py-2.5 font-semibold">Pengeluaran</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] px-3.5 py-2.5 font-semibold max-md:hidden">Kategori</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] px-3.5 py-2.5 text-right font-semibold max-lg:hidden">Jumlah × harga</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] py-2.5 pl-3.5 pr-5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody key={`${rentang}-${aktifKat}-${ym}`}>
              {shown.slice(0, batas).map((t, i) => (
                <motion.tr
                  key={t.id}
                  tabIndex={0}
                  aria-label={`${t.nama}, ${labelTanggal(t.tanggal)}, ${rupiah(t.total)}. Buka detail.`}
                  onClick={() => setBukaId(t.id)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setBukaId(t.id); } }}
                  className="dw-row cursor-pointer border-b border-[var(--dw-line)] last:border-b-0 focus-visible:outline-offset-[-2px]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 10) * 0.035 + 0.1 }}
                >
                  <td className="dw-muted h-[54px] whitespace-nowrap py-1.5 pl-5 pr-3.5 max-sm:pl-4">{labelTanggal(t.tanggal, rentang === "semua")}</td>
                  <td className="px-3.5 py-1.5">
                    <span className="flex items-center gap-2.5 leading-[1.3]">
                      <Thumb nama={t.nama} kategori={t.kategori} size={30} radius={10} />
                      <span className="min-w-0">
                        <b className="block max-w-[260px] truncate font-semibold">{t.nama}</b>
                        <small className="dw-faint block max-w-[260px] truncate text-xs">{t.kode ? `${t.kode} · ` : ""}{t.keterangan || (t.kode ? "Dari katalog" : "Pengeluaran lain")}</small>
                      </span>
                    </span>
                  </td>
                  <td className="dw-muted whitespace-nowrap px-3.5 py-1.5 max-md:hidden">{t.kategori}</td>
                  <td className="dw-muted whitespace-nowrap px-3.5 py-1.5 text-right max-lg:hidden">{t.jumlah} × {rupiah(t.hargaSatuan)}</td>
                  <td className="whitespace-nowrap py-1.5 pl-3.5 pr-5 text-right font-semibold">{rupiah(t.total)}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <EmptyState
              title="Belum ada transaksi di sini"
              desc={kunci || aktifKat !== "Semua" ? "Coba kategori lain atau kosongkan pencarian." : "Catat pengeluaran pertamamu supaya statistik dan peringatan anggaran mulai bekerja."}
              action={<button type="button" className="dw-btn dw-btn-ink" onClick={onCatat}><Plus size={16} aria-hidden="true" />Catat pengeluaran</button>}
            />
          )}
          {shown.length > batas && (
            <div className="flex justify-center border-t border-[var(--dw-line)] p-3">
              <button type="button" className="dw-btn dw-btn-sm" onClick={() => setBatas((b) => b + 60)}>Tampilkan {Math.min(60, shown.length - batas)} lagi</button>
            </div>
          )}
        </div>
      </Land>

      <Sheet
        open={!!buka}
        onClose={() => setBukaId(null)}
        title="Detail transaksi"
        footer={buka && <>
          <ConfirmButton className="dw-btn mr-auto" confirmLabel="Yakin hapus? Klik lagi" onConfirm={() => { onHapus(buka.id); setBukaId(null); toast(`Transaksi ${buka.nama} dihapus`); }}>Hapus transaksi</ConfirmButton>
          <button type="button" className="dw-btn dw-btn-ink" onClick={() => setBukaId(null)}>Selesai</button>
        </>}
      >
        {buka && (
          <>
            <div className="flex items-center gap-3.5">
              <Thumb nama={buka.nama} kategori={buka.kategori} size={52} radius={16} />
              <span className="grid min-w-0">
                <b className="truncate text-[17px] font-semibold">{buka.nama}</b>
                <small className="dw-faint text-[13px]">{buka.kategori}{buka.kode ? ` · ${buka.kode}` : ""}</small>
              </span>
            </div>
            <dl className="m-0 grid gap-1.5 text-[14px]">
              {([
                ["Tanggal", labelTanggal(buka.tanggal)],
                ["Jumlah", `${buka.jumlah}`],
                ["Harga satuan", rupiah(buka.hargaSatuan)],
                ["Keterangan", buka.keterangan || "—"],
              ] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[var(--dw-line)] py-2"><dt className="dw-muted">{k}</dt><dd className="m-0 text-right font-medium">{v}</dd></div>
              ))}
              <div className="flex justify-between pt-2 text-[16px] font-semibold"><dt>Total</dt><dd className="m-0">{rupiah(buka.total)}</dd></div>
            </dl>
            {buka.kode && <p className="dw-banner" data-s="info">Menghapus transaksi tidak mengubah stok barang. Sesuaikan stok di halaman Stok bila perlu.</p>}
          </>
        )}
      </Sheet>
    </div>
  );
}
