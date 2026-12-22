import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react";
import { ArrowRight, Clock, Plus, Upload, Wallet } from "lucide-react";
import {
  angka,
  arusKas,
  barangFavorit,
  bulanIni,
  desimal,
  geserBulan,
  hariBerjalan,
  hariIni,
  hariKe,
  hariPendek,
  jumlahHari,
  labelBulan,
  labelKategori,
  labelTanggal,
  namaBulan,
  pad,
  pembandingBulan,
  perBulan,
  perHari,
  perKategori,
  perluBeli,
  persen,
  pesanAnggaran,
  rupiah,
  rupiahRingkas,
  statusAnggaran,
  totalDari,
  trxBulan,
  type DataDormWise,
  type Transaksi,
} from "@/lib/dormwise";
import { t } from "@/lib/i18n";
import { CALM, Count, Delta, EXPO, IN_OUT, InfoDot, Land, MonthNav, Segmented, Thumb, useSize } from "./primitives";
import { RecurringCard } from "./rutin";
import { CategoryBudgetCard } from "./kategori-anggaran";
import { SavingsCard } from "./tabungan";
import { DebtCard } from "./utang";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import type { ToastFn, View } from "./types";

const fillY = (v: number, max: number) => (1 - Math.min(1, max > 0 ? v / max : 0)) * 100;

/* ── tile angka utama ───────────────────────────────────────────────────── */
function KpiTile({ i, tone, label, tip, value, format, badge, sub, more, onMore, children }: {
  i: number; tone: "sky" | "mint" | "lemon" | "coral"; label: string; tip: string; value: number; format: (n: number) => string;
  badge: ReactNode; sub?: string; more: string; onMore: () => void; children: ReactNode;
}) {
  return (
    <motion.article
      className={`dw-tile dw-${tone} grid min-w-0 gap-3 px-5 pb-4 pt-[18px] max-sm:gap-2 max-sm:p-3.5`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: CALM, delay: 0.27 + i * 0.08 }}
      whileHover={{ y: -3, transition: { duration: 0.45, ease: CALM } }}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="dw-muted flex items-center gap-1.5 pt-0.5 text-[12.5px] font-semibold">{label} <InfoDot text={tip} /></h2>
        <div className="flex h-11 w-[84px] flex-none items-end justify-end max-sm:hidden" aria-hidden="true">{children}</div>
      </div>
      <div className="grid min-w-0 gap-2">
        <p className="truncate text-[25px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[19px]">
          <Count value={value} format={format} duration={1.3} delay={0.45} />
        </p>
        <p className="dw-faint flex flex-wrap items-center gap-1.5 text-[12.5px]">{badge}{sub && <span className="max-sm:hidden">{sub}</span>}</p>
      </div>
      <button type="button" onClick={onMore} className="dw-muted inline-flex min-h-8 w-full items-center gap-1.5 border-t border-dashed border-[var(--dw-line-2)] pt-2.5 text-left text-[12.5px] font-semibold underline decoration-[var(--dw-line-2)] underline-offset-[3px] hover:decoration-current max-sm:text-xs">
        {more}
      </button>
    </motion.article>
  );
}

function MiniBars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <span className="flex h-[42px] items-stretch gap-[5px]">
      {values.map((v, i) => (
        <span key={i} className="dw-well relative w-[13px] overflow-hidden rounded-[5px]">
          <motion.span className="absolute inset-0 rounded-[5px]" style={{ background: i === values.length - 1 ? "var(--dw-primary)" : "var(--dw-c2)" }}
            initial={{ y: "100%" }} animate={{ y: `${fillY(v * 0.92, max)}%` }} transition={{ duration: 1, ease: EXPO, delay: 0.45 + i * 0.08 }} />
        </span>
      ))}
    </span>
  );
}

function MiniRing({ share }: { share: number }) {
  return (
    <span className="relative h-[46px] w-[46px]">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--dw-well)" />
        <motion.circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--dw-c3)" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: Math.min(1, share) }} transition={{ duration: 1.4, ease: IN_OUT, delay: 0.45 }} />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold"><Count value={share * 100} format={(n) => `${Math.round(n)}%`} duration={1.4} delay={0.45} /></b>
    </span>
  );
}

function Equaliser({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <span className="flex h-[42px] items-stretch gap-[3px]">
      {values.map((v, i) => (
        <span key={i} className="dw-well relative w-[5px] overflow-hidden rounded-[3px]">
          <motion.span className="absolute inset-0 rounded-[3px]" style={{ background: i === values.length - 1 ? "var(--dw-primary)" : "var(--dw-c2)" }}
            initial={{ y: "100%" }} animate={{ y: `${fillY(v, max)}%` }} transition={{ duration: 0.9, ease: EXPO, delay: 0.45 + i * 0.04 }} />
        </span>
      ))}
    </span>
  );
}

function StockMini({ ratios }: { ratios: number[] }) {
  return (
    <span className="grid w-[84px] content-end gap-[5px]">
      {(ratios.length ? ratios : [1]).slice(0, 4).map((r, i) => (
        <span key={i} className="dw-well block h-[6px] overflow-hidden rounded-full">
          <motion.span className="block h-full origin-left rounded-full bg-[var(--dw-primary)]" initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.04, Math.min(1, r)) }} transition={{ duration: 1, ease: EXPO, delay: 0.45 + i * 0.08 }} />
        </span>
      ))}
    </span>
  );
}

/* ── gauge anggaran ─────────────────────────────────────────────────────── */
const TICKS = 31;
const GAUGE_ARC = "M30 125 A90 90 0 0 1 210 125";
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = Math.PI - (i / (TICKS - 1)) * Math.PI;
  const r1 = 104, r2 = i % 5 === 0 ? 113 : 109;
  return { x1: 120 + r1 * Math.cos(a), y1: 125 - r1 * Math.sin(a), x2: 120 + r2 * Math.cos(a), y2: 125 - r2 * Math.sin(a) };
});

function BudgetGauge({ rasio, anggaran }: { rasio: number; anggaran: number }) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const v = useMotionValue(0);
  const first = useRef(true);
  const pct = rasio * 100;
  useEffect(() => {
    if (reduce) { v.set(pct); return; }
    const c = animate(v, pct, { duration: 1.7, delay: first.current ? 0.45 : 0, ease: IN_OUT });
    first.current = false;
    return () => c.stop();
  }, [pct, reduce, v]);
  const arc = (x: number) => Math.min(100, Math.max(0, x)) / 100;
  const len = useTransform(v, arc);
  const kx = useTransform(v, (x) => 120 + 90 * Math.cos(Math.PI - arc(x) * Math.PI));
  const ky = useTransform(v, (x) => 125 - 90 * Math.sin(Math.PI - arc(x) * Math.PI));
  const txt = useTransform(v, (x) => `${Math.round(x)}%`);
  const [lit, setLit] = useState(-1);
  useMotionValueEvent(v, "change", (x) => {
    const n = x > 0.5 ? Math.round(arc(x) * (TICKS - 1)) : -1;
    setLit((p) => (p === n ? p : n));
  });
  return (
    <div className="relative mx-auto mt-0.5 w-full max-w-[290px]">
      <svg viewBox="0 0 240 136" className="block h-auto w-full overflow-visible" role="img" aria-label={t("Anggaran terpakai {n} persen", { n: Math.round(pct) })}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" style={{ stopColor: "var(--dw-c2)" }} />
            <stop offset=".6" style={{ stopColor: "var(--dw-c1)" }} />
            <stop offset="1" style={{ stopColor: "var(--dw-coral)" }} />
          </linearGradient>
        </defs>
        <g>
          {TICK_LINES.map((t, i) => (
            <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={i >= 27 ? "var(--dw-coral)" : "var(--dw-primary)"} strokeWidth={2} strokeLinecap="round" style={{ opacity: i <= lit ? 0.85 : 0.16, transition: "opacity .25s" }} />
          ))}
        </g>
        <path d={GAUGE_ARC} fill="none" stroke="var(--dw-well)" strokeWidth={16} strokeLinecap="round" />
        <motion.path d={GAUGE_ARC} fill="none" stroke={`url(#${id}g)`} strokeWidth={16} strokeLinecap="round" style={{ pathLength: len }} />
        <motion.circle r={10} cx={kx} cy={ky} fill="var(--dw-surface)" stroke="var(--dw-primary)" strokeWidth={3} />
        <motion.circle r={4} cx={kx} cy={ky} fill="var(--dw-primary)" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5">
        <motion.b className="text-[34px] font-semibold leading-none tracking-[-0.035em]">{txt}</motion.b>
        <small className="dw-faint text-xs">{t("terpakai dari {uang}", { uang: anggaran > 0 ? rupiah(anggaran) : t("anggaran") })}</small>
      </div>
    </div>
  );
}

/* ── grafik pengeluaran per bulan ───────────────────────────────────────── */
function niceMax(top: number) {
  const steps = [25e3, 50e3, 100e3, 150e3, 200e3, 250e3, 300e3, 400e3, 500e3, 750e3, 1e6, 1.5e6, 2e6, 2.5e6, 5e6, 1e7, 2.5e7, 5e7, 1e8, 2.5e8];
  const step = steps.find((s) => s * 4 >= top) ?? Math.ceil(top / 4 / 1e8) * 1e8;
  return step * 4;
}
const axisLabel = (n: number) => {
  if (n < 1) return "0";
  if (n >= 1e6) return `${desimal(n / 1e6).replace(/[.,]0$/, "")}${t("jt")}`;
  return `${Math.round(n / 1e3)}${t("rb")}`;
};

function MonthlyChart({ trx, ym, anggaran }: { trx: Transaksi[]; ym: string; anggaran: number }) {
  const tahunAktif = Number(ym.slice(0, 4));
  const idxAktif = Number(ym.slice(5, 7)) - 1;
  const kini = bulanIni();
  const [tahun, setTahun] = useState(tahunAktif);
  useEffect(() => { setTahun(tahunAktif); }, [tahunAktif]);
  const { total: data, jumlah } = perBulan(trx, tahun);
  const future = (i: number) => `${tahun}-${pad(i + 1)}` > kini;
  let def = 0;
  if (tahun === tahunAktif) def = idxAktif;
  else for (let i = 11; i >= 0; i--) if (!future(i)) { def = i; break; }
  const [pinned, setPinned] = useState(def);
  const [shown, setShown] = useState(def);
  useEffect(() => { setPinned(def); setShown(def); }, [def, tahun]);
  const [capKey, setCapKey] = useState(0);
  const [entered, setEntered] = useState(false);
  const [plotRef, plot] = useSize<HTMLDivElement>();
  const colsRef = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  useEffect(() => { const t = window.setTimeout(() => setEntered(true), reduce ? 0 : 1500); return () => window.clearTimeout(t); }, [reduce]);

  const max = niceMax(Math.max(...data, anggaran, 1) * 1.04);
  const terisi = data.filter((v, i) => !future(i) && v > 0);
  const avg = terisi.length ? terisi.reduce((a, b) => a + b, 0) / terisi.length : 0;
  const totalTahun = data.reduce((a, b) => a + b, 0);
  const v = data[shown] ?? 0;
  const ymShown = `${tahun}-${pad(shown + 1)}`;
  const banding = pembandingBulan(trx, ymShown);
  const before = banding.total;
  const mom = before > 0 && !future(shown) ? (v - before) / before : null;
  const over = (i: number) => anggaran > 0 && data[i] > anggaran;
  const H = plot.h || 238;
  const barTop = (H * fillY(v, max)) / 100;
  const tipY = Math.max(-10, barTop - 104 - 14);
  const nearest = (x: number) => {
    const box = colsRef.current?.getBoundingClientRect();
    if (!box || !box.width) return shown;
    return Math.max(0, Math.min(11, Math.floor(((x - box.left) / box.width) * 12)));
  };
  const onKey = (i: number) => (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? 11 : -1;
    if (n < 0 || n > 11) return;
    e.preventDefault();
    setPinned(n); setShown(n);
    btns.current[n]?.focus();
  };
  const glide = entered ? { duration: 0.55, ease: EXPO } : { duration: 0.7, ease: EXPO, delay: 1.5 };
  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Pengeluaran per bulan")} <InfoDot text={t("Total pengeluaran tiap bulan. Garis putus-putus oranye adalah batas anggaran bulanan.")} /></h2>
        <span className="dw-faint text-[12.5px] max-sm:order-3 max-sm:w-full">{t("{uang} di {tahun} · rata-rata {rata}/bulan", { uang: rupiah(totalTahun), tahun, rata: rupiahRingkas(avg) })}</span>
        <div className="ml-auto">
          <Segmented small label={t("Tahun")} items={[{ id: String(tahunAktif - 1), label: String(tahunAktif - 1) }, { id: String(tahunAktif), label: String(tahunAktif) }]} value={String(tahun)} onChange={(y) => setTahun(Number(y))} />
        </div>
      </header>
      <div className="relative pb-7">
        <div ref={plotRef} className="relative h-[238px] max-sm:h-[210px]">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="relative h-0 pl-11 max-sm:pl-[38px]">
                <motion.i className="block origin-left border-t border-dashed border-[var(--dw-line-2)]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, ease: EXPO, delay: 0.55 + i * 0.06 }} />
                <span className="dw-faint absolute -top-2 left-0 w-9 text-right text-[11px] max-sm:w-8">
                  <Count value={max * (1 - i / 4)} format={axisLabel} duration={0.9} />
                </span>
              </div>
            ))}
          </div>
          {anggaran > 0 && (
            <motion.div
              className="pointer-events-none absolute left-11 right-0 top-0 z-[2] h-0 border-t-[1.5px] border-dashed border-[var(--dw-c4)] max-sm:left-[38px]"
              initial={{ opacity: 0, y: H }}
              animate={{ opacity: 1, y: H * (1 - Math.min(1, anggaran / max)) }}
              transition={{ duration: 1, ease: EXPO, delay: entered ? 0.15 : 1.3 }}
              aria-hidden="true"
            >
              <span className="absolute -top-[21px] right-0 rounded-md bg-[var(--dw-down-soft)] px-[7px] py-px text-[11px] font-semibold text-[var(--dw-down)]">{t("anggaran {uang}", { uang: rupiahRingkas(anggaran) })}</span>
            </motion.div>
          )}
          <div
            ref={colsRef}
            role="group"
            aria-label={t("Pengeluaran per bulan, {tahun}. Gunakan tombol panah untuk membaca tiap bulan.", { tahun })}
            className="absolute inset-y-0 left-11 right-0 grid grid-cols-12 max-sm:left-[38px]"
            onPointerMove={(e) => { if (e.pointerType === "mouse") { const i = nearest(e.clientX); if (i !== shown) setShown(i); } }}
            onPointerLeave={(e) => { if (e.pointerType === "mouse") setShown(pinned); }}
            onClick={(e) => { const i = nearest(e.clientX); setPinned(i); setShown(i); setCapKey((k) => k + 1); }}
          >
            <motion.div className="pointer-events-none absolute inset-y-0 left-0 z-[1] flex justify-center" style={{ width: "calc(100% / 12)" }}
              initial={{ x: "0%", opacity: 0 }} animate={{ x: `${shown * 100}%`, opacity: future(shown) ? 0 : 1 }} transition={{ x: glide, opacity: { duration: 0.3, delay: entered ? 0 : 1.4 } }} aria-hidden="true">
              <span className="relative h-full w-[min(30px,66%)] overflow-hidden rounded-full">
                <motion.span className={`dw-lens absolute inset-0 rounded-full ${over(shown) ? "is-over" : ""}`} initial={{ y: "100%" }} animate={{ y: `${fillY(v, max)}%` }}
                  transition={entered ? { duration: 0.6, ease: EXPO } : { duration: 0.8, ease: EXPO, delay: 1.5 }}>
                  <motion.span key={capKey} className="absolute left-1/2 top-[7px] -ml-[5px] h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,.3)]" initial={{ scale: capKey ? 1.8 : 1 }} animate={{ scale: 1 }} transition={{ duration: 0.6, ease: CALM }} />
                </motion.span>
              </span>
            </motion.div>
            {namaBulan(true).map((m, i) => (
              <button
                key={i}
                ref={(el) => { btns.current[i] = el; }}
                type="button"
                tabIndex={i === pinned ? 0 : -1}
                aria-label={`${m} ${tahun}: ${future(i) ? t("belum berjalan") : rupiah(data[i])}${over(i) ? t(", lewat anggaran") : ""}`}
                onFocus={() => setShown(i)}
                onBlur={() => setShown(pinned)}
                onKeyDown={onKey(i)}
                className="group relative flex h-full justify-center rounded-[10px] focus-visible:outline-offset-[-2px]"
              >
                <span className="relative h-full w-[min(30px,66%)] overflow-hidden rounded-full">
                  <motion.span className={`absolute inset-0 rounded-full ${over(i) ? "dw-hatch-over" : "dw-hatch"}`} initial={{ y: "100%" }} animate={{ y: `${fillY(data[i], max)}%` }}
                    transition={{ duration: entered ? 0.77 : 1.1, ease: EXPO, delay: (entered ? 0.05 : 0.55) + i * (entered ? 0.03 : 0.045) }} />
                </span>
                <motion.span className={`absolute -bottom-[25px] text-[11px] transition-colors ${i === shown ? "font-semibold" : "dw-faint"} ${future(i) ? "opacity-50" : ""}`}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5 + i * 0.03 }}>
                  {m}
                </motion.span>
              </button>
            ))}
            <motion.div className="pointer-events-none absolute left-0 top-0 z-[3]" style={{ width: "calc(100% / 12)" }}
              initial={{ x: "0%", y: tipY, opacity: 0, scale: 0.9 }} animate={{ x: `${shown * 100}%`, y: tipY, opacity: 1, scale: 1 }}
              transition={{ x: glide, y: glide, opacity: { duration: 0.4, delay: entered ? 0 : 1.95 }, scale: { duration: 0.5, ease: CALM, delay: entered ? 0 : 1.95 } }} aria-hidden="true">
              <motion.div className="dw-tip absolute left-1/2 top-0 min-w-[176px] rounded-xl px-3 py-2.5 text-xs" initial={false} animate={{ x: `-${10 + (shown / 11) * 80}%` }} transition={glide}>
                <p className="mb-[7px] flex items-center justify-between gap-2 font-semibold">
                  <span>{labelBulan(`${tahun}-${pad(shown + 1)}`)}</span>
                  {over(shown) && <em className="rounded-[5px] bg-[rgba(255,158,162,.25)] px-1.5 py-px text-[11px] not-italic">{t("Lewat")}</em>}
                  {future(shown) && <em className="rounded-[5px] bg-white/15 px-1.5 py-px text-[11px] not-italic">{t("Belum")}</em>}
                </p>
                <dl className="m-0 grid gap-1">
                  <div className="flex justify-between gap-[18px]"><dt className="opacity-70">{t("Pengeluaran")}</dt><dd className="m-0 font-semibold"><Count value={v} format={rupiah} duration={0.6} /></dd></div>
                  <div className="flex justify-between gap-[18px]"><dt className="opacity-70">{t("Transaksi")}</dt><dd className="m-0 font-semibold">{angka(jumlah[shown] ?? 0)}</dd></div>
                  <div className="flex justify-between gap-[18px]">
                    <dt className="opacity-70">{ymShown === kini ? t("vs 1–{n} {bulan}", { n: banding.hari, bulan: namaBulan(true)[Number(banding.ym.slice(5, 7)) - 1] }) : t("vs bulan lalu")}</dt>
                    <dd className={`m-0 font-semibold ${mom === null ? "" : mom <= 0 ? "is-good" : "is-bad"}`}>{mom === null ? "—" : `${mom >= 0 ? "+" : "−"}${desimal(Math.abs(mom * 100))}%`}</dd>
                  </div>
                </dl>
              </motion.div>
            </motion.div>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{labelBulan(`${tahun}-${pad(shown + 1)}`)}: {rupiah(v)}.</p>
      </div>
    </>
  );
}

/* ── kalender pengeluaran harian ────────────────────────────────────────── */
function DailyCalendar({ trx, ym }: { trx: Transaksi[]; ym: string }) {
  const harian = perHari(trx, ym);
  const offset = hariKe(`${ym}-01`);
  const today = hariIni();
  const max = Math.max(1, ...harian);
  const level = (x: number) => (x <= 0 ? 0 : Math.max(1, Math.ceil((x / max) * 4)));
  const [hot, setHot] = useState<{ d: number; x: number; y: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const boros = harian.reduce((b, x, i) => (x > (harian[b] ?? 0) ? i : b), 0);
  const adaData = harian.some((x) => x > 0);
  const show = (d: number, el: HTMLElement) => {
    const card = cardRef.current?.getBoundingClientRect();
    const rc = el.getBoundingClientRect();
    if (!card) return;
    setHot({ d, x: rc.left - card.left + rc.width / 2, y: rc.top - card.top });
  };
  const cells: (number | null)[] = [...Array<null>(offset).fill(null), ...harian.map((_, i) => i)];
  return (
    <div ref={cardRef} className="relative">
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-2.5">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Pengeluaran harian")} <InfoDot text={t("Makin gelap kotaknya, makin besar pengeluaran hari itu.")} /></h2>
        <div className="dw-faint ml-auto flex items-center gap-1 text-[11px]" aria-hidden="true">
          <span className="mx-[3px]">{t("sedikit")}</span>
          {[0, 1, 2, 3, 4].map((l) => <i key={l} className="h-3.5 w-3.5 rounded" style={{ background: `var(--dw-heat-${l})` }} />)}
          <span className="mx-[3px]">{t("banyak")}</span>
        </div>
      </header>
      <div className="grid grid-cols-7 gap-[6px] max-sm:gap-1" role="img" aria-label={adaData ? t("Hari paling boros {tanggal}, {uang}", { tanggal: labelTanggal(`${ym}-${pad(boros + 1)}`), uang: rupiah(harian[boros]) }) : t("Belum ada pengeluaran bulan ini")} onPointerLeave={() => setHot(null)}>
        {hariPendek().map((h) => <span key={h} className="dw-faint pb-0.5 text-center text-[11px]">{h}</span>)}
        {cells.map((c, k) => {
          if (c === null) return <span key={`e${k}`} />;
          const tgl = `${ym}-${pad(c + 1)}`;
          const fut = tgl > today;
          const lv = level(harian[c]);
          const ring = hot?.d === c ? "0 0 0 2px var(--dw-surface), 0 0 0 3.5px var(--dw-primary)" : tgl === today ? "inset 0 0 0 1.5px var(--dw-text)" : undefined;
          return (
            <span key={`${ym}-${c}`} className="h-9 max-md:h-8" onPointerEnter={(e) => show(c, e.currentTarget)}>
              <motion.i
                className={`grid h-full place-items-center rounded-[10px] text-[11px] font-semibold not-italic max-md:rounded-[8px] ${fut ? "border border-dashed border-[var(--dw-line-2)]" : ""}`}
                style={{ background: fut ? "transparent" : `var(--dw-heat-${lv})`, color: lv >= 3 ? "var(--dw-heat-ink)" : "var(--dw-faint)", boxShadow: ring, transition: "background-color .35s, box-shadow .2s" }}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, ease: CALM, delay: 0.5 + k * 0.012 }}
              >
                {c + 1}
              </motion.i>
            </span>
          );
        })}
      </div>
      <p className="dw-faint mt-3.5 text-[12.5px]">
        {adaData ? <>{t("Hari paling boros:")} <b className="text-[var(--dw-text)]">{labelTanggal(`${ym}-${pad(boros + 1)}`)}</b> · {rupiah(harian[boros])}</> : t("Belum ada pengeluaran di bulan ini.")}
      </p>
      <AnimatePresence>
        {hot && (
          <motion.div
            className="dw-tip pointer-events-none absolute left-0 top-0 z-[3] grid gap-px whitespace-nowrap rounded-[10px] px-[11px] py-[7px] text-xs"
            initial={{ opacity: 0, scale: 0.94, x: hot.x, y: hot.y - 52 }}
            animate={{ opacity: 1, scale: 1, x: hot.x, y: hot.y - 52 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ x: { duration: 0.35, ease: CALM }, y: { duration: 0.35, ease: CALM }, default: { duration: 0.25, ease: CALM } }}
            style={{ translateX: "-50%" }}
            aria-hidden="true"
          >
            <b className="font-semibold">{rupiah(harian[hot.d] ?? 0)}</b>
            <span className="opacity-70">{hariPendek()[hariKe(`${ym}-${pad(hot.d + 1)}`)]}, {labelTanggal(`${ym}-${pad(hot.d + 1)}`)}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── donat kategori ─────────────────────────────────────────────────────── */
const GAP = 1.4;
function CategoryDonut({ list }: { list: Transaksi[] }) {
  const semua = perKategori(list);
  const total = totalDari(list);
  const parts = (semua.length > 5 ? [...semua.slice(0, 4), { label: t("Kategori lain"), value: semua.slice(4).reduce((s, x) => s + x.value, 0) }] : semua)
    .map((x) => ({ ...x, label: labelKategori(x.label) }));
  const [focus, setFocus] = useState(-1);
  let acc = 0;
  const segs = parts.map((p) => { const s = { start: acc, len: total ? (p.value / total) * 100 : 0 }; acc += s.len; return s; });
  const k = focus < 0 ? 0 : focus;
  const p = parts[k];
  return (
    <>
      <header className="mb-3.5 flex min-h-8 items-center"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Per kategori")} <InfoDot text={t("Ke mana saja uang bulan ini pergi.")} /></h2></header>
      {total === 0 ? (
        <p className="dw-muted py-10 text-center">{t("Belum ada pengeluaran di bulan ini.")}</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_156px] items-center gap-[18px] max-sm:grid-cols-1">
          <div className="min-w-0">
            <p className="text-[24px] font-semibold leading-[1.1] tracking-[-0.025em]"><Count value={total} format={rupiah} duration={1.3} delay={0.8} /></p>
            <p className="dw-faint mt-1.5 text-[12.5px]">{t("{n} kategori", { n: semua.length })}</p>
            <ul className="m-0 mt-3.5 grid list-none gap-0.5 p-0">
              {parts.map((part, i) => (
                <li key={part.label}>
                  <button
                    type="button"
                    aria-pressed={focus === i}
                    aria-label={`${part.label}: ${rupiah(part.value)} (${Math.round((part.value / total) * 100)}%)`}
                    onPointerEnter={() => setFocus(i)}
                    onPointerLeave={() => setFocus(-1)}
                    onFocus={() => setFocus(i)}
                    onBlur={() => setFocus(-1)}
                    onClick={() => setFocus((f) => (f === i ? -1 : i))}
                    className={`-ml-2 flex min-h-9 w-full items-center gap-[9px] rounded-[9px] px-2 py-1.5 transition-[background-color,opacity] duration-200 hover:bg-[var(--dw-well)] ${focus >= 0 && focus !== i ? "opacity-40" : ""}`}
                  >
                    <i className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ background: `var(--dw-c${i + 1})` }} />
                    <span className="dw-muted flex-1 truncate text-left text-[13px]">{part.label}</span>
                    <b className="text-[13px] font-semibold">{rupiahRingkas(part.value)}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative aspect-square w-[156px] max-sm:row-start-1 max-sm:w-40 max-sm:justify-self-center">
            <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible" role="img" aria-label={t("Pengeluaran per kategori")}>
              <circle cx="80" cy="80" r="62" fill="none" stroke="var(--dw-well)" strokeWidth={20} />
              {segs.map((s, i) => (
                <motion.circle
                  key={`${parts[i]?.label}-${i}`}
                  cx="80" cy="80" r="62" fill="none" strokeWidth={20}
                  stroke={`var(--dw-c${i + 1})`}
                  className="cursor-pointer"
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  initial={{ pathLength: 0, rotate: -90 }}
                  animate={{ pathLength: Math.max(0, s.len - (segs.length > 1 ? GAP : 0)) / 100, rotate: -90 + (s.start + (segs.length > 1 ? GAP / 2 : 0)) * 3.6, opacity: focus < 0 || focus === i ? 1 : 0.32, scale: focus === i ? 1.06 : 1 }}
                  transition={{ pathLength: { duration: 1, ease: IN_OUT, delay: 0.5 + i * 0.12 }, rotate: { duration: 1, ease: IN_OUT, delay: 0.5 + i * 0.12 }, default: { duration: 0.45, ease: CALM } }}
                  style={{ originX: "50%", originY: "50%" }}
                />
              ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 grid place-content-center px-6 text-center">
              <b className="text-[24px] font-semibold leading-[1.1] tracking-[-0.03em]"><Count value={p ? (p.value / total) * 100 : 0} format={(n) => `${Math.round(n)}%`} duration={0.6} /></b>
              <small className="dw-faint truncate text-xs">{p?.label}</small>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── barang terfavorit & statistik ──────────────────────────────────────── */
function TopItems({ list }: { list: Transaksi[] }) {
  const fav = barangFavorit(list, 5);
  const maks = Math.max(1, ...fav.map((f) => f.kali));
  return (
    <>
      <header className="mb-3.5 flex min-h-8 items-center"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Barang paling sering dibeli")} <InfoDot text={t("Peringkat 5 besar berdasarkan berapa kali dibeli bulan ini.")} /></h2></header>
      {fav.length === 0 ? (
        <p className="dw-muted py-8 text-center">{t("Belum ada pembelian barang dari katalog bulan ini.")}</p>
      ) : (
        <ol className="m-0 grid list-none gap-3 p-0">
          {fav.map((f, i) => (
            <motion.li key={f.kode} className="flex items-center gap-3" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: CALM, delay: 0.4 + i * 0.06 }}>
              <span className="dw-faint w-4 text-right text-[12px] font-bold">{i + 1}</span>
              <Thumb nama={f.nama} kategori={f.kategori} size={34} radius={11} />
              <span className="grid min-w-0 flex-1 gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <b className="truncate text-[13.5px] font-semibold">{f.nama}</b>
                  <span className="text-[13px] font-semibold">{rupiah(f.total)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="dw-well h-1.5 flex-1 overflow-hidden rounded-full">
                    <motion.span className="block h-full origin-left rounded-full bg-[var(--dw-c1)]" initial={{ scaleX: 0 }} animate={{ scaleX: f.kali / maks }} transition={{ duration: 0.9, ease: EXPO, delay: 0.5 + i * 0.06 }} />
                  </span>
                  <small className="dw-faint whitespace-nowrap text-[12px]">{f.kali}× · {t("{n} pcs", { n: angka(f.jumlah) })}</small>
                </span>
              </span>
            </motion.li>
          ))}
        </ol>
      )}
    </>
  );
}

function StatsCard({ list, ym }: { list: Transaksi[]; ym: string }) {
  const total = totalDari(list);
  const hb = hariBerjalan(ym);
  const urut = [...list].sort((a, b) => b.total - a.total);
  const tinggi = urut[0];
  const rendah = urut[urut.length - 1];
  const berjalan = ym === bulanIni();
  const rows: [string, ReactNode][] = [
    [t("Jumlah transaksi"), angka(list.length)],
    [t("Rata-rata per transaksi"), list.length ? rupiah(total / list.length) : "—"],
    [t("Rata-rata per hari"), hb ? rupiah(total / hb) : "—"],
    [berjalan ? t("Perkiraan akhir bulan") : t("Hari dalam bulan"), berjalan && hb ? rupiah((total / hb) * jumlahHari(ym)) : t("{n} hari", { n: jumlahHari(ym) })],
    [t("Pengeluaran tertinggi"), tinggi ? <>{rupiah(tinggi.total)} <span className="dw-faint">· {tinggi.nama}</span></> : "—"],
    [t("Pengeluaran terendah"), rendah ? <>{rupiah(rendah.total)} <span className="dw-faint">· {rendah.nama}</span></> : "—"],
  ];
  return (
    <>
      <header className="mb-3.5 flex min-h-8 items-center"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Statistik {bulan}", { bulan: labelBulan(ym) })} <InfoDot text={t("Laporan statistik (menu 6 di versi konsol).")} /></h2></header>
      <dl className="m-0 grid gap-x-6 sm:grid-cols-2">
        {rows.map(([k, val]) => (
          <div key={k} className="grid gap-0.5 border-t border-[var(--dw-line)] py-2.5">
            <dt className="dw-faint text-[12px] font-semibold">{k}</dt>
            <dd className="m-0 truncate text-[14px] font-semibold">{val}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/* ── arus kas: pemasukan − pengeluaran ──────────────────────────────────── */
function CashflowCard({ data, ym, onCatatMasuk, onRiwayatMasuk }: { data: DataDormWise; ym: string; onCatatMasuk: () => void; onRiwayatMasuk: () => void }) {
  const { masuk, keluar, ditabung, utang, saldo } = arusKas(data, ym);
  const rasio = masuk > 0 ? keluar / masuk : 0;
  /* belum ada pemasukan: sisa uang belum bisa dihitung, jadi jangan tampil minus */
  const angkaKas: { label: string; value: number; tone: string; format: (n: number) => string }[] = [
    { label: t("Pemasukan"), value: masuk, tone: "var(--dw-up)", format: (n) => `+${rupiah(n)}` },
    { label: t("Pengeluaran"), value: keluar, tone: "var(--dw-text)", format: (n) => `−${rupiah(n)}` },
    { label: t("Sisa uang"), value: masuk > 0 ? saldo : 0, tone: masuk <= 0 ? "var(--dw-faint)" : saldo < 0 ? "var(--dw-down)" : "var(--dw-up)", format: masuk > 0 ? rupiah : () => "—" },
  ];
  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Arus kas {bulan}", { bulan: labelBulan(ym) })} <InfoDot text={t("Pemasukan dikurangi pengeluaran di bulan aktif. Beda dengan sisa anggaran, ini uang yang benar-benar tersisa.")} /></h2>
        <div className="ml-auto flex gap-2">
          {data.pemasukan.length > 0 && <button type="button" className="dw-btn dw-btn-sm dw-btn-ghost" onClick={onRiwayatMasuk}>{t("Riwayat")}</button>}
          <button type="button" className="dw-btn dw-btn-sm" onClick={onCatatMasuk}><Wallet size={15} aria-hidden="true" />{t("Catat pemasukan")}</button>
        </div>
      </header>
      <dl className="m-0 grid grid-cols-3 gap-4 max-sm:gap-2">
        {angkaKas.map((x) => (
          <div key={x.label} className="grid min-w-0 gap-0.5">
            <dt className="dw-faint text-[12px] font-semibold">{x.label}</dt>
            <dd className="m-0 truncate text-[clamp(15px,2.2vw,22px)] font-semibold tracking-[-0.02em]" style={{ color: x.tone }}>
              <Count value={x.value} format={x.format} duration={0.9} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="relative mt-3.5 h-2.5 overflow-hidden rounded-full bg-[var(--dw-up-soft)]" aria-hidden="true">
        <motion.span className="absolute inset-y-0 left-0 rounded-full" style={{ background: rasio > 1 ? "var(--dw-down)" : "var(--dw-c1)" }}
          initial={{ width: 0 }} animate={{ width: `${Math.min(1, rasio) * 100}%` }} transition={{ duration: 0.9, ease: EXPO }} />
      </div>
      <p className="dw-muted mt-2 text-[12.5px]">
        {masuk <= 0
          ? t("Belum ada pemasukan bulan ini. Catat kiriman atau gaji supaya sisa uangmu kelihatan.")
          : keluar > masuk
            ? t("Pengeluaran lebih besar {uang} dari pemasukan bulan ini.", { uang: rupiah(keluar - masuk) })
            : t("Terpakai {persen} dari pemasukan bulan ini.", { persen: persen(rasio) })}
        {ditabung !== 0 && <> {t("Sisa uang sudah dikurangi {uang} yang ditabung.", { uang: rupiah(ditabung) })}</>}
        {utang < 0 && <> {t("Sisa uang sudah dikurangi {uang} dari utang-piutang.", { uang: rupiah(-utang) })}</>}
        {utang > 0 && <> {t("Sisa uang sudah ditambah {uang} dari utang-piutang.", { uang: rupiah(utang) })}</>}
      </p>
    </>
  );
}

/* ── halaman ringkasan ──────────────────────────────────────────────────── */
export function DashboardView({ data, onBulan, onGo, onCatat, onCatatMasuk, onRiwayatMasuk, onImpor, aksi, toast, onTambahRutin, onAturRutin, onAturKategori }: {
  data: DataDormWise; onBulan: (ym: string) => void; onGo: (v: View) => void; onCatat: () => void; onCatatMasuk: () => void; onRiwayatMasuk: () => void; onImpor: () => void;
  aksi: AksiDormWise; toast: ToastFn; onTambahRutin: () => void; onAturRutin: () => void; onAturKategori: () => void;
}) {
  const p = data.pengaturan;
  const ym = p.bulanAktif;
  const prevYm = geserBulan(ym, -1);
  const list = trxBulan(data.transaksi, ym);
  const total = totalDari(list);
  const hb = hariBerjalan(ym);
  const berjalan = ym === bulanIni();
  const banding = pembandingBulan(data.transaksi, ym);
  const vs = berjalan ? t("vs periode sama bulan lalu") : t("vs bulan lalu");
  const delta = banding.total > 0 ? (total - banding.total) / banding.total : null;
  const st = statusAnggaran(total, p.anggaran);
  const [judul, catatan] = pesanAnggaran(total, p.anggaran);
  const avgHari = hb ? total / hb : 0;
  const dAvg = banding.rataHari > 0 && hb ? (avgHari - banding.rataHari) / banding.rataHari : null;
  const perlu = data.barang.filter(perluBeli);
  const habis = perlu.filter((b) => b.stok <= 0).length;
  const last3 = [geserBulan(ym, -2), prevYm, ym].map((m) => totalDari(trxBulan(data.transaksi, m)));
  const harian = perHari(data.transaksi, ym);
  const last10 = harian.slice(Math.max(0, (hb || harian.length) - 10), hb || harian.length);

  return (
    <div className="flex flex-col gap-4">
      <motion.div className="flex flex-wrap items-center justify-between gap-2.5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}>
        <MonthNav value={ym} onChange={onBulan} />
        <p className="dw-faint flex items-center gap-1.5 text-[12.5px] max-md:hidden">
          <Clock size={15} aria-hidden="true" />
          {berjalan ? t("Hari ke-{n} dari {total}", { n: hb, total: jumlahHari(ym) }) : ym > bulanIni() ? t("Bulan yang akan datang") : t("Bulan sudah lewat")}
        </p>
        <div className="flex gap-2 max-sm:w-full">
          <button type="button" className="dw-btn max-sm:flex-1" onClick={onImpor}><Upload size={16} aria-hidden="true" />{t("Impor file")}</button>
          <button type="button" className="dw-btn dw-btn-ink max-sm:flex-1" onClick={onCatat}><Plus size={16} aria-hidden="true" />{t("Catat pengeluaran")}</button>
        </div>
      </motion.div>

      <div className="@container">
        <div className="grid grid-cols-12 gap-4 max-sm:gap-3">
          <section aria-label={t("Angka utama")} className="col-span-12 grid grid-cols-2 gap-4 max-sm:gap-2.5 @min-[1000px]:grid-cols-4">
            <KpiTile i={0} tone="sky" label={berjalan ? t("Pengeluaran bulan ini") : t("Pengeluaran {bulan}", { bulan: labelBulan(ym, true) })} tip={t("Total semua transaksi di bulan aktif.")} value={total} format={rupiah}
              badge={<Delta v={delta} good={(delta ?? 0) <= 0} />} sub={vs} more={t("Lihat riwayat")} onMore={() => onGo("pengeluaran")}>
              <MiniBars values={last3} />
            </KpiTile>
            <KpiTile i={1} tone="mint" label={t("Sisa anggaran")} tip={t("Anggaran bulanan dikurangi pengeluaran bulan aktif.")} value={p.anggaran > 0 ? st.sisa : 0} format={p.anggaran > 0 ? rupiah : () => "—"}
              badge={p.anggaran > 0 ? <span className="dw-badge" data-s={st.level}>{t("{persen} terpakai", { persen: persen(st.rasio) })}</span> : <span>{t("anggaran belum diatur")}</span>} more={t("Atur anggaran")} onMore={() => onGo("pengaturan")}>
              <MiniRing share={st.rasio} />
            </KpiTile>
            <KpiTile i={2} tone="lemon" label={t("Rata-rata per hari")} tip={t("Pengeluaran dibagi jumlah hari yang sudah berjalan.")} value={avgHari} format={rupiah}
              badge={<Delta v={dAvg} good={(dAvg ?? 0) <= 0} />} sub={vs} more={t("Lihat kalender")} onMore={() => document.getElementById("dw-kalender")?.scrollIntoView({ behavior: "smooth", block: "center" })}>
              <Equaliser values={last10.length ? last10 : [0]} />
            </KpiTile>
            <KpiTile i={3} tone="coral" label={t("Stok perlu dibeli")} tip={t("Barang dengan stok di bawah atau sama dengan stok minimum.")} value={perlu.length} format={(n) => t("{n} barang", { n: Math.round(n) })}
              badge={<span className="dw-badge" data-s={habis ? "habis" : perlu.length ? "menipis" : "aman"}>{habis ? t("{n} habis", { n: habis }) : perlu.length ? t("menipis") : t("semua aman")}</span>} more={t("Buka stok")} onMore={() => onGo("stok")}>
              <StockMini ratios={perlu.map((b) => (b.stokMin ? b.stok / (b.stokMin * 2) : 0))} />
            </KpiTile>
          </section>

          <Land i={1} className="dw-pane col-span-12 p-5 max-sm:p-4 @min-[1100px]:col-span-7" label={t("Arus kas")}>
            <CashflowCard data={data} ym={ym} onCatatMasuk={onCatatMasuk} onRiwayatMasuk={onRiwayatMasuk} />
          </Land>

          <Land i={1} className="dw-pane col-span-12 p-5 max-sm:p-4 @min-[1100px]:col-span-5" label={t("Tagihan rutin")}>
            <RecurringCard data={data} aksi={aksi} toast={toast} onTambah={onTambahRutin} onAtur={onAturRutin} />
          </Land>

          <Land i={1} className="dw-pane col-span-12 p-5 max-sm:p-4" label={t("Target tabungan")}>
            <SavingsCard data={data} aksi={aksi} toast={toast} />
          </Land>

          <Land i={1} className="dw-pane col-span-12 p-5 max-sm:p-4" label={t("Utang & patungan")}>
            <DebtCard data={data} aksi={aksi} toast={toast} />
          </Land>

          <Land i={1} className="dw-ocean col-span-12 flex flex-col p-5 max-sm:p-4 @min-[700px]:grid @min-[700px]:grid-cols-2 @min-[700px]:items-center @min-[700px]:gap-x-6 @min-[1100px]:col-span-4 @min-[1100px]:flex" label={t("Pemakaian anggaran")}>
            <header className="mb-3.5 flex min-h-8 items-center @min-[700px]:col-span-2"><h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Pemakaian anggaran")} <InfoDot text={t("Peringatan muncul saat pengeluaran mencapai 90% dan saat melewati 100% anggaran.")} /></h2></header>
            <BudgetGauge rasio={st.rasio} anggaran={p.anggaran} />
            <div className="flex flex-col @min-[1100px]:contents">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={judul} className="mt-4 grid gap-1" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }} transition={{ duration: 0.5, ease: CALM }}>
                  <h3 className="flex items-center gap-2 text-sm font-semibold">{p.anggaran > 0 && <span className="dw-badge" data-s={st.level}>{st.level === "aman" ? t("Aman") : st.level === "waspada" ? "≥ 90%" : "> 100%"}</span>}{judul}</h3>
                  <p className="dw-muted text-[13px]">{catatan}</p>
                </motion.div>
              </AnimatePresence>
              <button type="button" onClick={() => onGo("pengaturan")} className="mt-auto inline-flex min-h-9 items-center gap-1.5 self-start pt-3.5 text-[12.5px] font-semibold underline decoration-[var(--dw-line-2)] underline-offset-[3px] hover:decoration-current">
                {t("Atur anggaran")} <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </Land>

          <Land i={2} className="dw-pane col-span-12 p-5 max-sm:p-4 @min-[1100px]:col-span-8" label={t("Pengeluaran per bulan")}>
            <MonthlyChart trx={data.transaksi} ym={ym} anggaran={p.anggaran} />
          </Land>

          <Land i={3} className="dw-pane col-span-12 scroll-mt-24 p-5 max-sm:p-4 @min-[900px]:col-span-7" label={t("Pengeluaran harian")}>
            <div id="dw-kalender"><DailyCalendar trx={data.transaksi} ym={ym} /></div>
          </Land>

          <Land i={4} className="dw-pane col-span-12 p-5 max-sm:p-4 @min-[900px]:col-span-5" label={t("Per kategori")}>
            <CategoryDonut key={ym} list={list} />
          </Land>

          <Land i={4} className="dw-pane col-span-12 p-5 max-sm:p-4" label={t("Anggaran per kategori")}>
            <CategoryBudgetCard data={data} ym={ym} onAtur={onAturKategori} />
          </Land>

          <Land i={5} className="dw-pane col-span-12 p-5 max-sm:p-4 @min-[900px]:col-span-6" label={t("Barang terfavorit")}>
            <TopItems list={list} />
          </Land>

          <Land i={6} className="dw-pane col-span-12 p-5 max-sm:p-4 @min-[900px]:col-span-6" label={t("Statistik")}>
            <StatsCard list={list} ym={ym} />
          </Land>
        </div>
      </div>
    </div>
  );
}
