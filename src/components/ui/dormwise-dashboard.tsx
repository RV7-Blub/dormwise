"use client";
/**
 * DormWise: manajemen keuangan bulanan anak kos (versi web dari dormwise.c).
 * Tampilan diadaptasi dari dashboard "Corbel" karya Code and Chill (komponen gratis).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  Check,
  HandCoins,
  House,
  LayoutGrid,
  Moon,
  Package,
  PiggyBank,
  Plus,
  Repeat,
  ReceiptText,
  Settings,
  ShoppingBasket,
  Sun,
  TriangleAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useDormWise } from "@/hooks/use-dormwise";
import {
  inisial,
  labelBulan,
  perluBeli,
  persen,
  rupiah,
  saranJumlahBeli,
  statusAnggaran,
  totalDari,
  trxBulan,
  type Palet,
  type Tema,
} from "@/lib/dormwise";
import { t, useBahasa } from "@/lib/i18n";
import { STYLE } from "./dormwise/styles";
import { Count, EXPO, CALM, ELASTIC, PillTabs, RiseTitle } from "./dormwise/primitives";
import { DockDrop, LiquidGlassDefs, useLiquidGlass } from "./dormwise/liquid-glass";
import { PolyOrb } from "./dormwise/poly-orb";
import { DashboardView } from "./dormwise/dashboard-view";
import { ExpensesView } from "./dormwise/expenses-view";
import { ExpenseSheet } from "./dormwise/expense-sheet";
import { StockView } from "./dormwise/stock-view";
import { ShoppingView } from "./dormwise/shopping-view";
import { SettingsView } from "./dormwise/settings-view";
import { GateView } from "./dormwise/gate-view";
import { ImportSheet } from "./dormwise/import-sheet";
import { IncomeSheet } from "./dormwise/income";
import { RecurringSheet, tagihanTertua } from "./dormwise/rutin";
import { CategoryBudgetSheet } from "./dormwise/kategori-anggaran";
import { kategoriWaspada } from "@/lib/anggaran-kategori";
import { hitungTarget } from "@/lib/tabungan";
import { hitungUtang, utangJatuhTempo } from "@/lib/utang";
import { labelKategori, labelTanggal } from "@/lib/dormwise";
import type { CatatAwal, CatatMasuk, CatatRutin, JenisRiwayat, ToastTone, View } from "./dormwise/types";

export interface DormWiseDashboardProps {
  className?: string;
}

/** label & title berupa teks Indonesia; diterjemahkan saat ditampilkan. */
const PAGES: Record<View, { label: string; title: string; icon: LucideIcon }> = {
  ringkasan: { label: "Ringkasan", title: "Ringkasan", icon: LayoutGrid },
  pengeluaran: { label: "Pengeluaran", title: "Pengeluaran", icon: ReceiptText },
  stok: { label: "Stok", title: "Stok barang", icon: Package },
  belanja: { label: "Belanja", title: "Daftar belanja", icon: ShoppingBasket },
  pengaturan: { label: "Pengaturan", title: "Pengaturan", icon: Settings },
};
const ORDER: View[] = ["ringkasan", "pengeluaran", "stok", "belanja", "pengaturan"];

export default function DormWiseDashboard({ className = "" }: DormWiseDashboardProps) {
  const { data, gagalSimpan, rusak, siap, aksi } = useDormWise();
  /* bahasa aktif: komponen ini dirender ulang saat bahasa diganti, anak-anaknya ikut */
  const bahasa = useBahasa();
  const p = data.pengaturan;
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLElement>(null);
  useLiquidGlass(rootRef);
  const [view, setView] = useState<View>("ringkasan");
  const [catat, setCatat] = useState<CatatAwal | null>(null);
  const [catatMasuk, setCatatMasuk] = useState<CatatMasuk | null>(null);
  const [jenisRiwayat, setJenisRiwayat] = useState<JenisRiwayat>("keluar");
  const [rutinSheet, setRutinSheet] = useState<CatatRutin | null>(null);
  const [batasSheet, setBatasSheet] = useState(false);
  const [impor, setImpor] = useState(false);
  const tutupImpor = useCallback(() => setImpor(false), []);
  const [bell, setBell] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: ToastTone; batal?: () => void }[]>([]);

  const toast = useCallback((text: string, tone: ToastTone = "ok", batal?: () => void) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone, batal }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), batal ? 8000 : tone === "warn" ? 4200 : 3000);
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    setBell(false);
    mainRef.current?.scrollTo({ top: 0 });
    if (window.matchMedia("(max-width: 1023.98px)").matches) {
      const top = rootRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) window.scrollBy({ top, behavior: reduce ? "auto" : "smooth" });
    }
  }, [reduce]);
  const aturRutin = useCallback(() => { setJenisRiwayat("rutin"); go("pengeluaran"); }, [go]);

  /* latar body & theme-color mengikuti tema, supaya tepi layar HP ikut berubah */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const bg = getComputedStyle(el).getPropertyValue("--dw-bg").trim();
    if (!bg) return;
    document.body.style.background = bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
  }, [p.tema, p.palet]);

  const setTema = (next: Tema, btn?: HTMLElement | null) => {
    if (next === p.tema) return;
    const flip = () => { if (rootRef.current) rootRef.current.dataset.theme = next; aksi.aturPengaturan({ tema: next }); };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || reduce || !btn) { flip(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    doc.startViewTransition(flip).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 620, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
      );
    }).catch(() => { /* animasi hanya hiasan */ });
  };
  const setPalet = (palet: Palet) => aksi.aturPengaturan({ palet });

  /* tutup panel notifikasi dengan Esc atau klik di luar */
  useEffect(() => {
    if (!bell) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setBell(false); };
    const onDown = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest("[data-dw-bell]")) setBell(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onDown); };
  }, [bell]);

  /* menu 7: cek peringatan */
  const ym = p.bulanAktif;
  const st = statusAnggaran(totalDari(trxBulan(data.transaksi, ym)), p.anggaran);
  const perlu = data.barang.filter(perluBeli);
  const notices: { id: string; icon: LucideIcon; text: string; sub: string; to: View; tone: "warn" | "bad" }[] = [
    ...(p.anggaran <= 0
      ? [{ id: "ang", icon: Wallet, text: t("Anggaran belum diatur"), sub: t("Atur nominalnya di Pengaturan"), to: "pengaturan" as View, tone: "warn" as const }]
      : st.level !== "aman"
        ? [{
          id: "ang", icon: TriangleAlert,
          text: st.level === "lewat" ? t("Anggaran {bulan} terlampaui {uang}", { bulan: labelBulan(ym), uang: rupiah(-st.sisa) }) : t("Pengeluaran sudah {persen} dari anggaran", { persen: persen(st.rasio) }),
          sub: st.level === "lewat" ? t("Tahan belanja yang tidak mendesak") : t("Sisa {uang}", { uang: rupiah(st.sisa) }), to: "ringkasan" as View, tone: (st.level === "lewat" ? "bad" : "warn") as "warn" | "bad",
        }]
        : []),
    ...kategoriWaspada(data, ym).map((s) => ({
      id: `kat-${s.kategori}`, icon: TriangleAlert, to: "ringkasan" as View, tone: (s.level === "lewat" ? "bad" : "warn") as "warn" | "bad",
      text: s.level === "lewat"
        ? t("Kategori {kategori} lewat batas {uang}", { kategori: labelKategori(s.kategori), uang: rupiah(-s.sisa) })
        : t("Kategori {kategori} sudah {persen} dari batas", { kategori: labelKategori(s.kategori), persen: persen(s.rasio) }),
      sub: t("{terpakai} dari {batas} · {bulan}", { terpakai: rupiah(s.terpakai), batas: rupiah(s.batas), bulan: labelBulan(ym) }),
    })),
    ...data.tabungan.filter((tg) => hitungTarget(tg).status === "lewat").map((tg) => ({
      id: `tab-${tg.id}`, icon: PiggyBank, to: "ringkasan" as View, tone: "warn" as const,
      text: t("Tenggat tabungan {nama} sudah lewat", { nama: tg.nama }),
      sub: t("Masih kurang {uang} · ubah tenggat di Ringkasan", { uang: rupiah(hitungTarget(tg).sisa) }),
    })),
    ...utangJatuhTempo(data.utang).map((u) => ({
      id: `utang-${u.id}`, icon: HandCoins, to: "ringkasan" as View, tone: "warn" as const,
      text: u.arah === "utang" ? t("Waktunya bayar utang ke {nama}", { nama: u.nama }) : t("Waktunya menagih {nama}", { nama: u.nama }),
      sub: t("Sisa {uang} · tenggat {tanggal}", { uang: rupiah(hitungUtang(u).sisa), tanggal: labelTanggal(u.tenggat, false) }),
    })),
    ...tagihanTertua(data.rutin.filter((r) => r.aktif)).map((x) => ({
      id: `rutin-${x.rutin.id}`, icon: Repeat, to: "ringkasan" as View, tone: "warn" as const,
      text: t("{nama} jatuh tempo", { nama: x.rutin.nama }),
      sub: t("{tanggal} · {uang} · tandai di Ringkasan", { tanggal: labelTanggal(x.tanggal, false), uang: rupiah(x.rutin.nominal) }),
    })),
    ...perlu.map((b) => ({
      id: b.kode, icon: Package, to: "stok" as View, tone: (b.stok <= 0 ? "bad" : "warn") as "warn" | "bad",
      text: b.stok <= 0 ? t("{nama} habis", { nama: b.nama }) : t("{nama} tinggal {n}", { nama: b.nama, n: b.stok }),
      sub: t("Segera beli kembali · saran {n} (±{uang})", { n: saranJumlahBeli(b), uang: rupiah(saranJumlahBeli(b) * b.harga) }),
    })),
  ];

  const tabItems = ORDER.map((id) => ({
    id,
    label: t(PAGES[id].label),
    count: id === "stok" ? perlu.length : id === "belanja" ? data.belanja.length : undefined,
    warn: id === "stok" && perlu.length > 0,
  }));
  const pillBg = st.level === "lewat" ? "bg-[var(--dw-coral)]" : st.level === "waspada" ? "bg-[var(--dw-lemon)]" : "bg-[var(--dw-mint)]";

  const dockBtns: { id: string; label: string; icon: LucideIcon; onClick: (el: HTMLButtonElement) => void; current?: boolean; expanded?: boolean; bell?: boolean; className?: string; badge?: number }[] = [
    ...ORDER.map((v) => ({ id: v, label: t(PAGES[v].label), icon: PAGES[v].icon, onClick: () => go(v), current: view === v, className: "lg:hidden", badge: v === "stok" ? perlu.length : undefined })),
    { id: "catat", label: t("Catat pengeluaran"), icon: Plus, onClick: () => { setBell(false); setCatat({ mode: "lain" }); }, className: "max-lg:hidden" },
    { id: "pengaturan-d", label: t("Pengaturan"), icon: Settings, onClick: () => go("pengaturan"), current: view === "pengaturan", className: "max-lg:hidden" },
    { id: "bell", label: t("Peringatan"), icon: Bell, onClick: () => setBell((b) => !b), expanded: bell, bell: true },
    { id: "tema", label: p.tema === "dark" ? t("Ganti ke tema terang") : t("Ganti ke tema gelap"), icon: p.tema === "dark" ? Sun : Moon, onClick: (el) => setTema(p.tema === "dark" ? "light" : "dark", el) },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} data-theme={p.tema} data-palette={p.palet} className={`dw relative isolate w-full min-w-0 overflow-x-clip lg:h-[100dvh] lg:overflow-hidden ${className}`}>
        <style>{STYLE}</style>
        <LiquidGlassDefs />
        <div className="dw-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden lg:absolute" aria-hidden="true"><i /><i /><i /></div>

        <div className="relative mx-auto flex w-full max-w-[100rem] flex-col lg:h-full" inert={!siap} aria-hidden={!siap || undefined}>
          {/* dok: pil gelap di tepi kiri (lg+), bilah di bawah untuk HP */}
          <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-center lg:absolute lg:inset-x-auto lg:bottom-0 lg:left-5 lg:top-0 lg:items-center">
            <motion.nav
              ref={dockRef}
              aria-label={t("Navigasi dan alat")}
              data-dw-bell=""
              data-drop=""
              className="dw-dock dw-dock-glass dw-lg relative flex gap-1 rounded-full bg-[var(--dw-dock)] p-1.5 text-[var(--dw-on-dock)] shadow-[0_20px_40px_-18px_rgba(10,20,30,.5)] max-[380px]:gap-0 lg:flex-col lg:p-2 [.dw[data-theme=dark]_&]:shadow-[inset_0_0_0_1px_var(--dw-line),0_20px_40px_-18px_rgba(0,0,0,.6)]"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...ELASTIC, delay: 0.1 }}
            >
              <DockDrop navRef={dockRef} active={view} />
              {dockBtns.map((b) => (
                <div key={b.id} className="contents">
                  {b.id === "bell" && <span className="mx-1 my-2.5 w-px bg-white/15 max-[380px]:mx-0.5 lg:mx-2.5 lg:my-1 lg:h-px lg:w-auto" aria-hidden="true" />}
                  <button
                    type="button"
                    onClick={(e) => b.onClick(e.currentTarget)}
                    aria-label={b.bell && notices.length ? t("{label}, {n} peringatan", { label: b.label, n: notices.length }) : b.badge ? t("{label}, {n} perlu dibeli", { label: b.label, n: b.badge }) : b.label}
                    aria-current={b.current ? "page" : undefined}
                    aria-expanded={b.bell ? b.expanded : undefined}
                    aria-haspopup={b.bell ? "dialog" : undefined}
                    className={`dw-dock-btn max-[380px]:h-[42px] max-[380px]:w-[42px] ${b.className ?? ""}`}
                  >
                    <motion.span key={b.id === "tema" ? p.tema : b.id} className="inline-flex" initial={b.id === "tema" ? { opacity: 0, scale: 0.8 } : false} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: CALM }}>
                      <b.icon size={18} aria-hidden="true" />
                    </motion.span>
                    {b.badge ? <span className="absolute right-px top-0.5 h-[18px] min-w-[18px] rounded-full bg-[var(--dw-coral)] px-[5px] text-center text-[11px] font-bold leading-[18px] text-[#14202a]">{b.badge}</span> : null}
                    {b.bell && notices.length > 0 && <span className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full bg-[var(--dw-coral)] shadow-[0_0_0_2px_var(--dw-dock)]" aria-hidden="true" />}
                    <span className="dw-tipr">{b.id === "tema" ? t("Tema") : b.label}</span>
                  </button>
                </div>
              ))}

              <AnimatePresence>
                {bell && (
                  <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[min(380px,calc(100vw-24px))] -translate-x-1/2 lg:bottom-auto lg:left-[calc(100%+14px)] lg:top-1/2 lg:translate-x-0 lg:-translate-y-1/2">
                    <motion.div role="dialog" aria-label={t("Peringatan")} className="dw-float overflow-hidden rounded-[22px] text-[var(--dw-text)]"
                      initial={{ opacity: 0, scale: 0.92, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.15 } }} transition={{ ...ELASTIC, opacity: { duration: 0.2 } }}>
                      <div className="flex items-center justify-between border-b border-[var(--dw-line)] px-4 py-3.5">
                        <b className="text-sm font-bold">{t("Peringatan")}</b>
                        <span className="dw-faint text-[12.5px]">{notices.length ? t("{n} perlu perhatian", { n: notices.length }) : t("semua aman")}</span>
                      </div>
                      {notices.length ? (
                        <ul className="dw-scroll m-0 max-h-[min(420px,60vh)] list-none overflow-y-auto p-0">
                          {notices.map((n, i) => (
                            <motion.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04, duration: 0.4 }}>
                              <button type="button" onClick={() => go(n.to)} className="flex w-full gap-[11px] border-b border-[var(--dw-line)] px-4 py-3 text-left transition-colors hover:bg-[var(--dw-well)]">
                                <span className="grid h-8 w-8 flex-none place-items-center rounded-full" style={{ background: n.tone === "bad" ? "var(--dw-down-soft)" : "var(--dw-warn-soft)", color: n.tone === "bad" ? "var(--dw-down)" : "var(--dw-warn)" }}>
                                  <n.icon size={16} aria-hidden="true" />
                                </span>
                                <span className="min-w-0"><p className="text-[13.5px] font-semibold">{n.text}</p><small className="dw-faint text-xs">{n.sub}</small></span>
                              </button>
                            </motion.li>
                          ))}
                        </ul>
                      ) : (
                        <p className="dw-muted px-4 py-6 text-center text-[13.5px]">{t("Anggaran masih aman dan semua stok di atas minimum.")}</p>
                      )}
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.nav>
          </div>

          {/* bilah atas */}
          <motion.header
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 px-4 pb-3 pt-4 sm:px-6 lg:grid-cols-[auto_1fr_auto] lg:gap-5 lg:pb-5 lg:pl-[104px] lg:pr-7 lg:pt-[22px]"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EXPO }}
          >
            <button type="button" onClick={() => go("ringkasan")} className="inline-flex min-w-0 items-center gap-2.5 rounded-[14px] text-left" aria-label={t("DormWise: ringkasan")}>
              <span className="grid h-10 w-10 flex-none place-items-center rounded-[13px] bg-[var(--dw-pill)] text-[var(--dw-on-pill)]"><House size={20} aria-hidden="true" /></span>
              <span className="grid min-w-0 leading-[1.2]">
                <b className="truncate text-[17px] font-bold tracking-[-0.02em] max-md:text-[15px]">DormWise</b>
                <small className="dw-muted whitespace-nowrap text-xs max-xl:hidden">{t("Keuangan anak kos")}</small>
              </span>
            </button>
            <div className="relative hidden min-w-0 justify-self-center lg:block">
              <PillTabs<View> label={t("Halaman")} value={view} onSelect={go} items={tabItems} />
            </div>
            <div className="flex items-center gap-2.5 justify-self-end">
              <PolyOrb batas={rootRef} />
              <span className="dw-muted text-[13px] font-semibold max-xl:hidden">{t("Halo, {nama}", { nama: p.nama })}</span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--dw-glass-2)] p-0.5 shadow-[inset_0_0_0_1px_var(--dw-rim)]" title={p.nama}>
                <span className="dw-thumb h-[38px] w-[38px] rounded-full text-[12.5px]" style={{ ["--h" as string]: "206" }} aria-hidden="true">{inisial(p.nama)}</span>
                <span className="sr-only">{t("Pengguna: {nama}", { nama: p.nama })}</span>
              </span>
            </div>
          </motion.header>

          <main ref={mainRef} className="dw-scroll min-w-0 flex-1 px-4 pb-[120px] sm:px-6 lg:overflow-y-auto lg:pb-10 lg:pl-[104px] lg:pr-7">
            <div className="mb-5 flex min-h-12 flex-wrap items-center gap-x-[clamp(20px,2.4vw,36px)] gap-y-3 max-md:mb-4">
              <RiseTitle key={`${view}-${bahasa}`} text={t(PAGES[view].title)} />
              <div
                className={`ml-auto inline-flex h-[34px] items-center gap-[7px] rounded-full pl-3 pr-[13px] text-[13.5px] font-semibold text-[#14202a] transition-colors ${pillBg} [.dw[data-palette=mono]:not([data-theme=dark])_&]:shadow-[inset_0_0_0_1px_var(--dw-line)]`}
                title={t("Sisa anggaran {bulan}", { bulan: labelBulan(ym) })}
              >
                <span className="dw-ping relative h-[7px] w-[7px] rounded-full bg-current" aria-hidden="true" />
                <span className="font-medium max-md:hidden">{t("Sisa {bulan}", { bulan: labelBulan(ym, true) })}</span>
                {/* anggaran 0 = belum diatur: jangan tampilkan sisa minus */}
                {data.pengaturan.anggaran > 0 ? <Count value={st.sisa} format={rupiah} duration={0.9} /> : <span>{t("belum diatur")}</span>}
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}>
                {view === "ringkasan" && <DashboardView data={data} onBulan={(b) => aksi.aturPengaturan({ bulanAktif: b })} onGo={go} onCatat={() => setCatat({ mode: "lain" })} onCatatMasuk={() => setCatatMasuk({})}
                  onRiwayatMasuk={() => { setJenisRiwayat("masuk"); go("pengeluaran"); }} onImpor={() => setImpor(true)}
                  aksi={aksi} toast={toast} onTambahRutin={() => setRutinSheet({})} onAturRutin={aturRutin} onAturKategori={() => setBatasSheet(true)} />}
                {view === "pengeluaran" && <ExpensesView data={data} jenis={jenisRiwayat} onJenis={setJenisRiwayat} onBulan={(b) => aksi.aturPengaturan({ bulanAktif: b })} onCatat={() => setCatat({ mode: "lain" })} onUbah={(x) => setCatat({ mode: x.kode ? "beli" : "lain", ubah: x.id })} onHapus={aksi.hapusTransaksi}
                  onCatatMasuk={() => setCatatMasuk({})} onUbahMasuk={(m) => setCatatMasuk({ ubah: m.id })} onHapusMasuk={aksi.hapusPemasukan}
                  onTambahRutin={() => setRutinSheet({})} onUbahRutin={(r) => setRutinSheet({ ubah: r.id })} toast={toast} />}
                {view === "stok" && <StockView data={data} aksi={aksi} onCatat={setCatat} toast={toast} />}
                {view === "belanja" && <ShoppingView data={data} aksi={aksi} onCatat={setCatat} toast={toast} />}
                {view === "pengaturan" && <SettingsView data={data} aksi={aksi} gagalSimpan={gagalSimpan} rusak={rusak} onAturKategori={() => setBatasSheet(true)} onTema={setTema} onPalet={setPalet} toast={toast} />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <ImportSheet open={impor} data={data} aksi={aksi} onClose={tutupImpor} toast={toast} />
        <ExpenseSheet awal={catat} data={data} onClose={() => setCatat(null)} onBeli={aksi.catatPembelian} onLain={aksi.catatLain} onUbah={aksi.ubahTransaksi} toast={toast} />
        <CategoryBudgetSheet open={batasSheet} data={data} onClose={() => setBatasSheet(false)} onSimpan={(b) => aksi.aturPengaturan({ anggaranKategori: b })} toast={toast} />
        <RecurringSheet awal={rutinSheet} data={data} onClose={() => setRutinSheet(null)} onSimpan={aksi.simpanRutin} onHapus={aksi.hapusRutin} toast={toast} />
        <IncomeSheet awal={catatMasuk} data={data} onClose={() => setCatatMasuk(null)} onCatat={aksi.catatPemasukan} onUbah={aksi.ubahPemasukan} toast={toast} />

        <AnimatePresence>
          {!siap && <GateView pengaturan={p} rusak={rusak} onMulai={(d, pesan) => { aksi.mulai(d); setView("ringkasan"); toast(pesan); }} />}
        </AnimatePresence>

        <div className="pointer-events-none fixed inset-x-3 bottom-[92px] z-[90] grid justify-items-center gap-2 lg:bottom-[18px]" role="status" aria-live="polite">
          <AnimatePresence>
            {toasts.map((x) => (
              <motion.div
                key={x.id}
                layout
                className="dw-lg pointer-events-auto flex max-w-[min(440px,calc(100vw-36px))] items-center gap-2.5 rounded-full bg-[var(--dw-pill)] py-2.5 pl-2.5 pr-4 text-[13.5px] font-semibold text-[var(--dw-on-pill)] shadow-[var(--dw-shadow-pop)]"
                initial={{ opacity: 0, y: 18, scaleX: 0.9, scaleY: 0.96 }}
                animate={{ opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ ...ELASTIC, opacity: { duration: 0.25 } }}
              >
                <span className={`grid h-[26px] w-[26px] flex-none place-items-center rounded-full text-[#14202a] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)] ${x.tone === "warn" ? "bg-[var(--dw-coral)]" : "bg-[var(--dw-mint)]"}`}>
                  {x.tone === "warn" ? <TriangleAlert size={14} strokeWidth={2.4} aria-hidden="true" /> : <Check size={14} strokeWidth={2.4} aria-hidden="true" />}
                </span>
                <span className="min-w-0">{x.text}</span>
                {x.batal && siap && (
                  <button type="button" className="-my-1 -mr-2 min-h-9 flex-none rounded-full px-3 underline underline-offset-[3px] hover:bg-white/15 [.dw[data-theme=dark]_&]:hover:bg-black/10"
                    onClick={() => { x.batal?.(); setToasts((l) => l.filter((y) => y.id !== x.id)); toast(t("Data dikembalikan")); }}>
                    {t("Batalkan hapus")}
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
