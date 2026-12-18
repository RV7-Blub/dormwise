import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { SlidersHorizontal, TriangleAlert } from "lucide-react";
import { bulanIni, labelBulan, labelKategori, persen, rupiah, uraikanAngka, type DataDormWise, type LevelAnggaran } from "@/lib/dormwise";
import { rataTigaBulan, semuaKategori, statKategori, totalBatas } from "@/lib/anggaran-kategori";
import { t } from "@/lib/i18n";
import { EXPO, INPUT, InfoDot, Sheet, Thumb } from "./primitives";
import type { ToastFn } from "./types";

const WARNA: Record<LevelAnggaran, string> = { aman: "var(--dw-c1)", waspada: "var(--dw-warn)", lewat: "var(--dw-down)" };
/** Saran batas dari rata-rata: dibulatkan ke atas ke kelipatan Rp 5.000. */
const bulatkan = (n: number) => Math.ceil(n / 5000) * 5000;

/* ── lembar atur batas ──────────────────────────────────────────────────── */
export function CategoryBudgetSheet({ open, data, onClose, onSimpan, toast }: {
  open: boolean; data: DataDormWise; onClose: () => void; onSimpan: (b: Record<string, number>) => void; toast: ToastFn;
}) {
  const p = data.pengaturan;
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [coba, setCoba] = useState(false);
  useEffect(() => {
    if (!open) return;
    setDraft(Object.fromEntries(Object.entries(p.anggaranKategori).map(([k, v]) => [k, String(v)])));
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const kategori = semuaKategori(data);
  const rata = rataTigaBulan(data.transaksi, bulanIni());
  const hasil = Object.fromEntries(kategori.map((k) => {
    const s = (draft[k] ?? "").trim();
    return [k, s ? uraikanAngka(s) : null] as const;
  }));
  const salah = kategori.filter((k) => hasil[k] && !hasil[k]!.ok);
  const batas: Record<string, number> = {};
  for (const k of kategori) { const h = hasil[k]; if (h && h.ok && h.nilai > 0) batas[k] = h.nilai; }
  const total = totalBatas(batas);
  const adaRata = kategori.some((k) => (rata.get(k) ?? 0) > 0);

  const simpan = () => {
    setCoba(true);
    if (salah.length) { toast(t("Periksa isian yang ditandai merah"), "warn"); return; }
    onSimpan(batas);
    toast(Object.keys(batas).length ? t("Batas {n} kategori disimpan", { n: Object.keys(batas).length }) : t("Semua batas kategori dihapus"));
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={t("Anggaran per kategori")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")}</button>
      </>}
    >
      <p className="dw-faint -mt-2 text-[13px]">{t("Batas pengeluaran per bulan untuk tiap kategori. Kosongkan kalau kategori itu tidak perlu dibatasi. Peringatan muncul saat mencapai 90% dan saat lewat batas.")}</p>
      {adaRata && (
        <button type="button" className="dw-btn dw-btn-sm justify-self-start" onClick={() => setDraft((d) => {
          const baru = { ...d };
          for (const k of kategori) { const r = rata.get(k) ?? 0; if (r > 0 && !(d[k] ?? "").trim()) baru[k] = String(bulatkan(r)); }
          return baru;
        })}>{t("Isi yang kosong dari rata-rata 3 bulan")}</button>
      )}

      <ul className="m-0 grid list-none gap-0 p-0">
        {kategori.map((k) => {
          const r = rata.get(k) ?? 0;
          const h = hasil[k];
          const err = coba && h && !h.ok ? h.pesan : null;
          return (
            <li key={k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,170px)] items-center gap-x-3 gap-y-1 border-b border-[var(--dw-line)] py-2.5 last:border-b-0">
              <span className="flex min-w-0 items-center gap-2.5">
                <Thumb nama={labelKategori(k)} kategori={k} size={30} radius={10} />
                <span className="grid min-w-0">
                  <b className="truncate text-[13.5px] font-semibold">{labelKategori(k)}</b>
                  <span className="dw-faint flex flex-wrap items-center gap-x-1.5 text-[12px]">
                    {r > 0 ? <>
                      {t("rata-rata {uang}/bulan", { uang: rupiah(r) })}
                      <button type="button" className="font-semibold text-[var(--dw-text)] underline decoration-[var(--dw-line-2)] underline-offset-2" onClick={() => setDraft((d) => ({ ...d, [k]: String(bulatkan(r)) }))}>{t("Pakai {uang}", { uang: rupiah(bulatkan(r)) })}</button>
                    </> : t("belum ada catatan 3 bulan terakhir")}
                  </span>
                </span>
              </span>
              <label className="grid">
                <span className="sr-only">{t("Batas {kategori} (Rp)", { kategori: labelKategori(k) })}</span>
                <input className={INPUT} inputMode="numeric" placeholder={t("Tanpa batas")} value={draft[k] ?? ""} aria-invalid={!!err}
                  onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} />
              </label>
              {err && <p role="alert" className="col-span-2 text-[12px] font-semibold text-[var(--dw-down)]">{err}</p>}
            </li>
          );
        })}
      </ul>

      <p className="dw-banner" data-s={p.anggaran > 0 && total > p.anggaran ? "waspada" : "info"}>
        {p.anggaran > 0 && total > p.anggaran && <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />}
        {p.anggaran <= 0
          ? t("Total batas kategori {uang}. Anggaran bulanan belum diatur.", { uang: rupiah(total) })
          : total > p.anggaran
            ? t("Total batas kategori ({total}) lebih besar dari anggaran bulanan ({anggaran}).", { total: rupiah(total), anggaran: rupiah(p.anggaran) })
            : t("Total batas kategori {total} dari anggaran {anggaran}. Sisa {sisa} untuk kategori tanpa batas.", { total: rupiah(total), anggaran: rupiah(p.anggaran), sisa: rupiah(p.anggaran - total) })}
      </p>
    </Sheet>
  );
}

/* ── kartu di Ringkasan ─────────────────────────────────────────────────── */
export function CategoryBudgetCard({ data, ym, onAtur }: { data: DataDormWise; ym: string; onAtur: () => void }) {
  const stat = statKategori(data, ym);
  const berbatas = stat.filter((s) => s.batas > 0);
  const bebas = stat.filter((s) => s.batas <= 0);
  const berjalan = ym === bulanIni();
  const hitung = (l: LevelAnggaran) => berbatas.filter((s) => s.level === l).length;

  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Anggaran per kategori · {bulan}", { bulan: labelBulan(ym) })} <InfoDot text={t("Terpakai dibanding batas tiap kategori. Garis tipis menandai 90%. Perkiraan dihitung dari rata-rata harian bulan ini.")} /></h2>
        {berbatas.length > 0 && (
          <span className="dw-faint text-[12.5px]">
            {t("{aman} aman · {waspada} hampir habis · {lewat} lewat", { aman: hitung("aman"), waspada: hitung("waspada"), lewat: hitung("lewat") })}
          </span>
        )}
        <button type="button" className="dw-btn dw-btn-sm ml-auto" onClick={onAtur}><SlidersHorizontal size={15} aria-hidden="true" />{t("Atur batas")}</button>
      </header>

      {!berbatas.length && (
        <p className="dw-muted mb-3 text-[13.5px]">{t("Belum ada batas kategori. Atur batas, misalnya untuk Makan dan Transportasi, supaya ketahuan kategori mana yang paling cepat habis.")}</p>
      )}

      {berbatas.length > 0 && (
        <ul className="m-0 grid list-none gap-x-6 gap-y-3.5 p-0 @min-[700px]:grid-cols-2">
          {berbatas.map((s, i) => {
            const lewatNanti = berjalan && s.level === "aman" && s.perkiraan > s.batas;
            return (
              <li key={s.kategori} className="grid gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <b className="truncate text-[13.5px] font-semibold">{labelKategori(s.kategori)}</b>
                    {s.level !== "aman" && <span className="dw-badge" data-s={s.level}>{s.level === "lewat" ? t("Lewat") : "≥ 90%"}</span>}
                  </span>
                  <span className="whitespace-nowrap text-[13px]"><b className="font-semibold">{rupiah(s.terpakai)}</b> <span className="dw-faint">/ {rupiah(s.batas)}</span></span>
                </div>
                <div className="relative h-2.5 overflow-hidden rounded-full bg-[var(--dw-line)]" role="img" aria-label={t("{kategori}: {persen} dari batas", { kategori: labelKategori(s.kategori), persen: persen(s.rasio) })}>
                  <motion.span className="absolute inset-y-0 left-0 rounded-full" style={{ background: WARNA[s.level] }}
                    initial={{ width: 0 }} animate={{ width: `${Math.min(1, s.rasio) * 100}%` }} transition={{ duration: 0.9, ease: EXPO, delay: 0.05 * i }} />
                  <span className="absolute inset-y-0 w-0.5 bg-[var(--dw-surface)] opacity-80" style={{ left: "90%" }} />
                </div>
                <p className="dw-faint text-[12px]">
                  {s.sisa >= 0 ? t("{persen} · sisa {uang}", { persen: persen(s.rasio), uang: rupiah(s.sisa) }) : t("{persen} · lewat {uang}", { persen: persen(s.rasio), uang: rupiah(-s.sisa) })}
                  {berjalan && s.terpakai > 0 && <> · <span className={lewatNanti ? "font-semibold text-[var(--dw-warn)]" : ""}>{t("perkiraan akhir bulan {uang}", { uang: rupiah(s.perkiraan) })}</span></>}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {bebas.length > 0 && (
        <section aria-label={t("Kategori tanpa batas")} className={`grid gap-2 ${berbatas.length ? "mt-4 border-t border-[var(--dw-line)] pt-3.5" : ""}`}>
          <h3 className="dw-muted text-[12.5px] font-semibold">{t("Tanpa batas")}</h3>
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {bebas.map((s) => (
              <li key={s.kategori} className="dw-well rounded-full px-2.5 py-1 text-[12.5px]">
                {labelKategori(s.kategori)} <b className="font-semibold">{rupiah(s.terpakai)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
