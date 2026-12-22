import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Pencil, Plus, Search } from "lucide-react";
import {
  angka,
  hariBerjalan,
  labelBulan,
  labelKategori,
  labelTanggal,
  perKategori,
  rupiah,
  totalDari,
  trxBulan,
  type DataDormWise,
  type Pemasukan,
  type Rutin,
  type Transaksi,
} from "@/lib/dormwise";
import { t } from "@/lib/i18n";

/* di dalam .map((t) => ...) nama t dipakai untuk transaksi, jadi penerjemah dipanggil tr */
const tr = t;
import { ConfirmButton, EmptyState, Land, MonthNav, Segmented, Sheet, StatStrip, Thumb } from "./primitives";
import { IncomeList, IncomeStats } from "./income";
import { RecurringList, RecurringStats, tagihanTertua } from "./rutin";
import type { JenisRiwayat, ToastFn } from "./types";

/** Menu 5 "Riwayat pengeluaran": per bulan atau semua bulan, bisa diubah dan dihapus. "Semua" di filter kategori adalah penanda internal. */
export function ExpensesView({ data, jenis, onJenis, onBulan, onCatat, onUbah, onHapus, onCatatMasuk, onUbahMasuk, onHapusMasuk, onTambahRutin, onUbahRutin, toast }: {
  data: DataDormWise;
  /** Tab pengeluaran / pemasukan; disimpan di induk supaya kartu Arus kas bisa langsung membuka tab pemasukan. */
  jenis: JenisRiwayat;
  onJenis: (j: JenisRiwayat) => void;
  onTambahRutin: () => void;
  onUbahRutin: (r: Rutin) => void;
  onBulan: (ym: string) => void;
  onCatat: () => void;
  onUbah: (x: Transaksi) => void;
  onHapus: (id: string) => () => void;
  onCatatMasuk: () => void;
  onUbahMasuk: (m: Pemasukan) => void;
  onHapusMasuk: (id: string) => () => void;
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

  return (
    <div className="flex flex-col gap-4">
      {jenis === "masuk" && <IncomeStats data={data} rentang={rentang} />}
      {jenis === "rutin" && <RecurringStats data={data} />}
      {jenis === "keluar" && <StatStrip items={[
        { label: rentang === "bulan" ? t("Total {bulan}", { bulan: labelBulan(ym) }) : t("Total semua bulan"), value: total, format: rupiah, meta: aktifKat === "Semua" ? t("semua kategori") : labelKategori(aktifKat) },
        { label: t("Jumlah transaksi"), value: shown.length, format: angka, meta: rentang === "bulan" ? t("{n} hari berjalan", { n: hari }) : t("sejak awal pencatatan") },
        { label: t("Rata-rata per transaksi"), value: shown.length ? total / shown.length : 0, format: rupiah, meta: hari ? t("{uang} per hari", { uang: rupiah(total / hari) }) : "—" },
        { label: t("Pengeluaran tertinggi"), value: tertinggi?.total ?? 0, format: rupiah, meta: tertinggi ? `${tertinggi.nama} · ${labelTanggal(tertinggi.tanggal, false)}` : "—" },
      ]} />}

      <motion.div className="grid grid-cols-1 gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
        <div className="flex flex-wrap items-center gap-2.5">
          <Segmented<JenisRiwayat> label={t("Jenis")} items={[{ id: "keluar", label: t("Pengeluaran") }, { id: "masuk", label: t("Pemasukan") }, { id: "rutin", label: t("Rutin") }]} value={jenis} onChange={onJenis}
            counts={{ rutin: tagihanTertua(data.rutin.filter((r) => r.aktif)).length || undefined }} />
          {jenis !== "rutin" && <Segmented<"bulan" | "semua"> label={t("Rentang")} items={[{ id: "bulan", label: t("Bulan aktif") }, { id: "semua", label: t("Semua bulan") }]} value={rentang} onChange={(r) => { setRentang(r); setBatas(60); }} />}
          {jenis !== "rutin" && rentang === "bulan" && <MonthNav value={ym} onChange={onBulan} />}
          <div className="ml-auto flex gap-2 max-sm:w-full">
            <button type="button" className="dw-btn dw-btn-ink max-sm:flex-1" onClick={jenis === "keluar" ? onCatat : jenis === "masuk" ? onCatatMasuk : onTambahRutin}><Plus size={16} aria-hidden="true" />{jenis === "keluar" ? t("Catat") : jenis === "masuk" ? t("Catat pemasukan") : t("Tambah tagihan rutin")}</button>
          </div>
        </div>
        {jenis === "keluar" && <div className="flex flex-wrap items-center gap-2.5">
          <div className="dw-noscroll -m-[3px] flex max-w-full gap-1.5 overflow-x-auto p-[3px]" role="group" aria-label={t("Kategori")}>
            {kategori.map((k) => (
              <button key={k} type="button" aria-pressed={aktifKat === k} onClick={() => setKat(k)}
                className={`h-9 flex-none rounded-full px-[13px] text-[12.5px] font-semibold transition-colors ${aktifKat === k ? "bg-[var(--dw-pill)] text-[var(--dw-on-pill)]" : "dw-muted bg-[var(--dw-glass-2)] shadow-[inset_0_0_0_1px_var(--dw-line)] hover:text-[var(--dw-text)]"}`}>
                {k === "Semua" ? t("Semua") : labelKategori(k)}
              </button>
            ))}
          </div>
          <label className="relative ml-auto min-w-0 flex-[1_1_220px] sm:max-w-[320px]">
            <span className="sr-only">{t("Cari transaksi")}</span>
            <Search size={16} className="dw-faint pointer-events-none absolute left-[13px] top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input className="dw-input rounded-full pl-9" placeholder={t("Cari nama, kode, atau keterangan")} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>}
      </motion.div>

      {jenis === "rutin" && <RecurringList data={data} onTambah={onTambahRutin} onUbah={onUbahRutin} />}
      {jenis === "masuk" && <IncomeList data={data} rentang={rentang} onCatat={onCatatMasuk} onUbah={onUbahMasuk} onHapus={onHapusMasuk} toast={toast} />}

      {jenis === "keluar" && <Land i={4} className="dw-pane overflow-hidden" label={t("Riwayat pengeluaran")}>
        <div className="dw-scroll overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="dw-muted bg-[var(--dw-surface-2)] text-left text-xs">
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] py-2.5 pl-5 pr-3.5 font-semibold max-sm:pl-4">{t("Tanggal")}</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] px-3.5 py-2.5 font-semibold">{t("Pengeluaran")}</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] px-3.5 py-2.5 font-semibold max-md:hidden">{t("Kategori")}</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] px-3.5 py-2.5 text-right font-semibold max-lg:hidden">{t("Jumlah × harga")}</th>
                <th scope="col" className="whitespace-nowrap border-b border-[var(--dw-line)] py-2.5 pl-3.5 pr-5 text-right font-semibold">{t("Total")}</th>
              </tr>
            </thead>
            <tbody key={`${rentang}-${aktifKat}-${ym}`}>
              {shown.slice(0, batas).map((t, i) => (
                <motion.tr
                  key={t.id}
                  tabIndex={0}
                  aria-label={`${t.nama}, ${labelTanggal(t.tanggal)}, ${rupiah(t.total)}. ${tr("Buka detail.")}`}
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
                        <small className="dw-faint block max-w-[260px] truncate text-xs">{t.kode ? `${t.kode} · ` : ""}{t.keterangan || (t.kode ? tr("Dari katalog") : tr("Pengeluaran lain"))}</small>
                      </span>
                    </span>
                  </td>
                  <td className="dw-muted whitespace-nowrap px-3.5 py-1.5 max-md:hidden">{labelKategori(t.kategori)}</td>
                  <td className="dw-muted whitespace-nowrap px-3.5 py-1.5 text-right max-lg:hidden">{t.jumlah} × {rupiah(t.hargaSatuan)}</td>
                  <td className="whitespace-nowrap py-1.5 pl-3.5 pr-5 text-right font-semibold">{rupiah(t.total)}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {!shown.length && (
            <EmptyState
              title={t("Belum ada transaksi di sini")}
              desc={kunci || aktifKat !== "Semua" ? t("Coba kategori lain atau kosongkan pencarian.") : t("Catat pengeluaran pertamamu supaya statistik dan peringatan anggaran mulai bekerja.")}
              action={<button type="button" className="dw-btn dw-btn-ink" onClick={onCatat}><Plus size={16} aria-hidden="true" />{t("Catat pengeluaran")}</button>}
            />
          )}
          {shown.length > batas && (
            <div className="flex justify-center border-t border-[var(--dw-line)] p-3">
              <button type="button" className="dw-btn dw-btn-sm" onClick={() => setBatas((b) => b + 60)}>{t("Tampilkan {n} lagi", { n: Math.min(60, shown.length - batas) })}</button>
            </div>
          )}
        </div>
      </Land>}

      <Sheet
        open={!!buka}
        onClose={() => setBukaId(null)}
        title={t("Detail transaksi")}
        footer={buka && <>
          <ConfirmButton className="dw-btn mr-auto" confirmLabel={t("Yakin hapus? Klik lagi")} onConfirm={() => { const batal = onHapus(buka.id); setBukaId(null); toast(t("Transaksi {nama} dihapus", { nama: buka.nama }), "ok", batal); }}>{t("Hapus transaksi")}</ConfirmButton>
          <button type="button" className="dw-btn dw-btn-ink" onClick={() => { setBukaId(null); onUbah(buka); }}><Pencil size={16} aria-hidden="true" />{t("Ubah")}</button>
        </>}
      >
        {buka && (
          <>
            <div className="flex items-center gap-3.5">
              <Thumb nama={buka.nama} kategori={buka.kategori} size={52} radius={16} />
              <span className="grid min-w-0">
                <b className="truncate text-[17px] font-semibold">{buka.nama}</b>
                <small className="dw-faint text-[13px]">{labelKategori(buka.kategori)}{buka.kode ? ` · ${buka.kode}` : ""}</small>
              </span>
            </div>
            <dl className="m-0 grid gap-1.5 text-[14px]">
              {([
                [t("Tanggal"), labelTanggal(buka.tanggal)],
                [t("Jumlah"), `${buka.jumlah}`],
                [t("Harga satuan"), rupiah(buka.hargaSatuan)],
                [t("Keterangan"), buka.keterangan || "—"],
              ] as const).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[var(--dw-line)] py-2"><dt className="dw-muted">{k}</dt><dd className="m-0 text-right font-medium">{v}</dd></div>
              ))}
              <div className="flex justify-between pt-2 text-[16px] font-semibold"><dt>{t("Total")}</dt><dd className="m-0">{rupiah(buka.total)}</dd></div>
            </dl>
            {buka.kode && <p className="dw-banner" data-s="info">{t("Menghapus transaksi tidak mengubah stok barang. Sesuaikan stok di halaman Stok bila perlu.")}</p>}
          </>
        )}
      </Sheet>
    </div>
  );
}
