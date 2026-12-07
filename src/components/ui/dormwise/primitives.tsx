import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowUp, Check, ChevronLeft, ChevronRight, Info, X } from "lucide-react";
import { desimal, geserBulan, hueKategori, inisial, labelBulan, type Palet } from "@/lib/dormwise";
import { t } from "@/lib/i18n";

/* ── kosakata gerak: datang cepat, mengendap pelan ─────────────────────── */
export const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const CALM: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Pegas cair: cepat sampai, sedikit melewati, lalu tenang. */
export const LIQUID = { type: "spring", stiffness: 380, damping: 30, mass: 0.9 } as const;
/** Pegas elastis untuk permukaan yang muncul (sheet, toast, popover). */
export const ELASTIC = { type: "spring", stiffness: 300, damping: 30, mass: 1 } as const;

/**
 * Tetesan yang berubah bentuk saat berpindah: memanjang ke arah gerak,
 * memipih, lalu kembali bulat. Hanya transform, jadi ringan.
 */
export function Jelly({ k, className }: { k: number | string; className?: string }) {
  const reduce = useReducedMotion();
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce) return;
    const o = { duration: 0.6, times: [0, 0.3, 0.65, 1], ease: "easeOut" as const };
    const a = animate(sx, [1, 1.14, 0.97, 1], o);
    const b = animate(sy, [1, 0.86, 1.03, 1], o);
    return () => { a.stop(); b.stop(); };
  }, [k, reduce, sx, sy]);
  return <motion.span className={className} style={{ scaleX: sx, scaleY: sy }} />;
}

export const INPUT = "dw-input";

/** Angka yang menghitung naik ke nilainya. */
export function Count({ value, format, duration = 1.2, delay = 0, className }: { value: number; format: (n: number) => string; duration?: number; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration, delay, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [value, duration, delay, reduce, mv]);
  return <motion.span className={className}>{text}</motion.span>;
}

/** Perubahan persen. `good` menentukan warnanya (pengeluaran naik = buruk). */
export function Delta({ v, good, label }: { v: number | null; good: boolean; label?: string }) {
  if (v === null || !Number.isFinite(v)) return <span className="dw-delta is-flat">{t("baru")}</span>;
  const flat = Math.abs(v) < 0.0005;
  return (
    <span className={`dw-delta ${flat ? "is-flat" : good ? "" : "is-bad"} ${v < 0 ? "is-dn" : ""}`}>
      {!flat && <ArrowUp size={12} strokeWidth={2.4} aria-hidden="true" />}
      <span className="sr-only">{flat ? t("tetap") : v < 0 ? t("turun") : t("naik")} </span>
      {label ?? `${desimal(Math.abs(v * 100))}%`}
    </span>
  );
}

export function InfoDot({ text }: { text: string }) {
  return (
    <span className="dw-faint inline-grid place-items-center rounded-full" tabIndex={0} role="note" aria-label={text} title={text}>
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

export function Thumb({ nama, kategori, size = 36, radius = 12, className = "" }: { nama: string; kategori: string; size?: number; radius?: number; className?: string }) {
  return (
    <span
      className={`dw-thumb ${className}`}
      style={{ ["--h" as string]: String(hueKategori(kategori)), width: size, height: size, borderRadius: radius, fontSize: size <= 30 ? 11 : 12.5 } as CSSProperties}
      aria-hidden="true"
    >
      {inisial(nama)}
    </span>
  );
}

/** Kontrol segmen dengan kolom sama lebar: pil hanya bergerak di sumbu x. */
export function Segmented<T extends string>({ items, value, onChange, label, small = false, tabs = false, counts }: {
  items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; small?: boolean; tabs?: boolean; counts?: Partial<Record<T, number>>;
}) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    const next = items[n];
    if (!next) return;
    onChange(next.id);
    e.currentTarget.querySelectorAll("button")[n]?.focus();
  };
  return (
    <div role={tabs ? "tablist" : "group"} aria-label={label} onKeyDown={onKey} className="dw-well dw-lg relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]">
      <span className="pointer-events-none absolute inset-y-[3px] left-[3px]" style={{ width: `calc((100% - 6px) / ${items.length})` }} aria-hidden="true">
        <motion.span className="block h-full" initial={false} animate={{ x: `${i * 100}%` }} transition={LIQUID}>
          <Jelly k={i} className="dw-drop block h-full rounded-full bg-[var(--dw-glass-3)] [.dw[data-theme=dark]_&]:bg-white/15" />
        </motion.span>
      </span>
      {items.map((it) => {
        const on = it.id === value;
        const n = counts?.[it.id];
        return (
          <button
            key={it.id}
            type="button"
            role={tabs ? "tab" : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            tabIndex={tabs && !on ? -1 : 0}
            onClick={() => onChange(it.id)}
            className={`relative z-[1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ${small ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-[13px]"} ${on ? "" : "dw-muted hover:text-[var(--dw-text)]"}`}
          >
            {it.label}
            {n !== undefined && (
              <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-[18px] transition-colors ${on ? "bg-[var(--dw-primary-soft)] text-[var(--dw-primary-ink)]" : "dw-well dw-faint"}`}>{n}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface PillItem<T extends string> { id: T; label: string; count?: number; warn?: boolean }

/** Tab dengan pil yang kedua tepinya bergerak sendiri-sendiri. */
export function PillTabs<T extends string>({ items, value, onSelect, label }: { items: PillItem<T>[]; value: T | null; onSelect: (v: T) => void; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform([l, r, t, b], ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`);
  const prev = useRef<[number, number] | null>(null);
  const reduce = useReducedMotion();
  const place = useCallback((animated: boolean) => {
    const box = track.current;
    if (!box) return;
    const el = value ? box.querySelector<HTMLElement>(`[data-tab="${value}"]`) : null;
    if (!el || !el.offsetWidth) { animate(op, 0, { duration: 0.2 }); prev.current = null; return; }
    const W = box.scrollWidth, H = box.offsetHeight;
    const L0 = el.offsetLeft, R0 = W - (el.offsetLeft + el.offsetWidth);
    const T0 = el.offsetTop, B0 = H - (el.offsetTop + el.offsetHeight);
    t.set(T0); b.set(B0);
    const p = prev.current;
    prev.current = [L0, R0];
    if (!animated || reduce || !p) { l.set(L0); r.set(R0); animate(op, 1, { duration: p || !animated ? 0 : 0.25 }); return; }
    if (p[0] === L0 && p[1] === R0) return;
    animate(op, 1, { duration: 0.2 });
    // cairan menipis saat meregang, lalu kembali penuh begitu tiba
    const tipis = { duration: 0.55, times: [0, 0.4, 1], ease: "easeInOut" as const };
    animate(t, [T0, T0 + 2.5, T0], tipis);
    animate(b, [B0, B0 + 2.5, B0], tipis);
    const right = L0 > p[0];
    animate(l, L0, { duration: right ? 0.55 : 0.36, ease: right ? IN_OUT : CALM });
    animate(r, R0, { duration: right ? 0.36 : 0.55, ease: right ? CALM : IN_OUT });
  }, [value, reduce, l, r, t, b, op]);
  useLayoutEffect(() => { place(true); }, [place]);
  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);
  const row = (copy: boolean) =>
    items.map((it) => {
      const on = it.id === value;
      const inner = (
        <>
          {it.label}
          {it.count ? (
            <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-4 ${it.warn ? "bg-[var(--dw-coral)] text-[#14202a]" : copy ? "bg-white/20 [.dw[data-theme=dark]_&]:bg-black/15" : "dw-well"}`}>{it.count}</span>
          ) : null}
        </>
      );
      const cls = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-[13.5px] font-semibold";
      return copy ? (
        <span key={it.id} className={cls}>{inner}</span>
      ) : (
        <button key={it.id} type="button" data-tab={it.id} aria-current={on ? "page" : undefined} onClick={() => onSelect(it.id)} className={`${cls} relative z-[1] transition-colors ${on ? "" : "hover:bg-[var(--dw-well)]"}`}>
          {inner}
        </button>
      );
    });
  return (
    <nav aria-label={label} className="dw-noscroll dw-refract dw-lg min-w-0 max-w-full overflow-x-auto rounded-full bg-[var(--dw-glass)] shadow-[inset_0_0_0_1px_var(--dw-rim)]">
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {row(false)}
        <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] flex gap-0.5 bg-[var(--dw-pill)] p-1 text-[var(--dw-on-pill)]" style={{ clipPath: clip, opacity: op }}>
          {row(true)}
        </motion.span>
      </div>
    </nav>
  );
}

/** Huruf judul naik dari balik topeng per kata. */
export function RiseTitle({ text }: { text: string }) {
  const words = text.split(" ");
  let n = 0;
  return (
    <h1 aria-label={text} className="whitespace-nowrap text-[28px] font-semibold leading-[1.04] tracking-[-0.025em] lg:text-[clamp(28px,2.4vw,38px)]">
      {words.map((w, wi) => (
        <span key={`${text}-${wi}`} aria-hidden="true">
          <span className="-mb-[.08em] inline-block overflow-hidden pb-[.08em] align-top">
            {[...w].map((c, ci) => {
              const d = n++ * 0.02;
              return (
                <motion.span key={ci} className="inline-block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: EXPO, delay: d }}>
                  {c}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 ? " " : null}
        </span>
      ))}
    </h1>
  );
}

/** Kartu yang mendarat berurutan: naik, sedikit membesar, lalu diam. */
export function Land({ i = 0, className = "", children, label }: { i?: number; className?: string; children: ReactNode; label?: string }) {
  return (
    <motion.section
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: EXPO, delay: 0.05 + i * 0.07 }}
    >
      {children}
    </motion.section>
  );
}

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => { if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function useMedia(query: string) {
  const [on, setOn] = useState(() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return on;
}

/** Lembar samping yang melayang di dalam jendela. */
export function Sheet({ open, onClose, title, children, footer, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const t = window.setTimeout(() => closeRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(t); window.removeEventListener("keydown", onKey); back.current?.focus(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div className="absolute inset-0 bg-[rgba(14,24,32,.28)] backdrop-blur-[6px] [.dw[data-theme=dark]_&]:bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`dw-float absolute bottom-3 right-3 top-3 flex ${wide ? "w-[min(560px,calc(100vw-24px))]" : "w-[min(460px,calc(100vw-24px))]"} flex-col overflow-hidden rounded-[28px] max-sm:inset-0 max-sm:w-full max-sm:rounded-none`}
            initial={{ x: "105%", scaleY: 0.97 }}
            animate={{ x: 0, scaleY: 1, transition: ELASTIC }}
            exit={{ x: "105%", scaleY: 0.98, transition: { duration: 0.32, ease: [0.4, 0, 1, 1] } }}
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--dw-line)] px-[22px] py-5">
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">{title}</h2>
              <button ref={closeRef} type="button" onClick={onClose} aria-label={t("Tutup")} className="dw-icon-btn ml-auto"><X size={18} aria-hidden="true" /></button>
            </div>
            <div className="dw-scroll grid flex-1 content-start gap-[18px] overflow-y-auto p-[22px]">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--dw-line)] px-[22px] py-3.5 max-sm:pb-[max(14px,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, children, hint, err, wide = false }: { label: string; children: ReactNode; hint?: ReactNode; err?: string | null; wide?: boolean }) {
  return (
    <label className={`grid min-w-0 content-start gap-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="dw-muted text-[12.5px] font-semibold">{label}</span>
      {children}
      {err ? <span role="alert" className="text-[12.5px] font-semibold text-[var(--dw-down)]">{err}</span> : hint ? <span className="dw-faint text-[12.5px]">{hint}</span> : null}
    </label>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative inline-flex h-7 w-12 flex-none items-center rounded-full p-[3px] transition-colors duration-300 ${on ? "bg-[var(--dw-pill)]" : "bg-[var(--dw-line-2)]"}`}>
      <motion.span aria-hidden="true" className={`block h-[22px] w-[22px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,.2)] ${on ? "bg-[var(--dw-on-pill)]" : "bg-white"}`} initial={false} animate={{ x: on ? 20 : 0 }} transition={{ duration: 0.4, ease: CALM }} />
    </button>
  );
}

export function Card({ i = 0, title, sub, children, action, className = "" }: { i?: number; title: string; sub?: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <motion.section aria-label={title} className={`dw-pane grid content-start gap-[18px] p-4 sm:px-[22px] sm:py-5 ${className}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: CALM, delay: 0.05 + i * 0.07 }}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h2>
          {sub && <p className="dw-faint mt-0.5 text-[13px]">{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </motion.section>
  );
}

export function Row({ title, desc, children, id }: { title: string; desc: string; children: ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <span className="grid min-w-0 flex-1 basis-[220px] gap-px">
        <b id={id} className="font-semibold">{title}</b>
        <small className="dw-faint text-[12.5px]">{desc}</small>
      </span>
      {children}
    </div>
  );
}

/** Deretan angka ringkas di atas halaman. Tile pertama berwarna. */
export function StatStrip({ items }: { items: { label: string; value: number; format: (n: number) => string; meta: ReactNode }[] }) {
  return (
    <section aria-label={t("Ringkasan angka")} className="grid grid-cols-2 gap-4 max-sm:gap-2.5 xl:grid-cols-4">
      {items.map((s, i) => (
        <motion.div
          key={s.label}
          className={`${i === 0 ? "dw-tile dw-sky" : "dw-pane"} grid min-w-0 content-start gap-1.5 rounded-[22px] px-5 py-[18px] max-sm:p-4`}
          initial={{ opacity: 0, y: 26, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: EXPO, delay: 0.1 + i * 0.07 }}
        >
          <p className="dw-muted text-[12.5px] font-semibold">{s.label}</p>
          <p className="truncate text-[24px] font-semibold leading-[1.1] tracking-[-0.025em] max-sm:text-[19px]"><Count value={s.value} format={s.format} duration={1.1} delay={0.3} /></p>
          <div className="dw-faint truncate text-[12.5px]">{s.meta}</div>
        </motion.div>
      ))}
    </section>
  );
}

/** Pemilih bulan aktif: ◀ Desember 2026 ▶ */
export function MonthNav({ value, onChange }: { value: string; onChange: (ym: string) => void }) {
  return (
    <div className="dw-well dw-lg inline-flex items-center gap-0.5 rounded-full p-[3px]" role="group" aria-label={t("Bulan aktif")}>
      <button type="button" aria-label={t("Bulan sebelumnya")} onClick={() => onChange(geserBulan(value, -1))} className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--dw-glass-3)]">
        <ChevronLeft size={17} aria-hidden="true" />
      </button>
      <span className="relative grid h-9 min-w-[136px] place-items-center overflow-hidden text-[13.5px] font-semibold" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={value} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.35, ease: CALM }}>
            {labelBulan(value)}
          </motion.span>
        </AnimatePresence>
      </span>
      <button type="button" aria-label={t("Bulan berikutnya")} onClick={() => onChange(geserBulan(value, 1))} className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--dw-glass-3)]">
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Tombol berbahaya: klik pertama minta konfirmasi, klik kedua menjalankan. */
export function ConfirmButton({ children, confirmLabel = t("Yakin? Klik lagi"), onConfirm, className = "dw-btn" }: { children: ReactNode; confirmLabel?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3500);
    return () => window.clearTimeout(t);
  }, [armed]);
  return (
    <button type="button" className={`${className} ${armed ? "dw-btn-danger" : ""}`} onClick={() => { if (armed) { setArmed(false); onConfirm(); } else setArmed(true); }} aria-live="polite">
      {armed ? confirmLabel : children}
    </button>
  );
}

export function EmptyState({ title, desc, action }: { title: string; desc: string; action?: ReactNode }) {
  return (
    <div className="dw-muted grid place-items-center gap-1.5 px-4 py-14 text-center">
      <b className="text-[15px] font-semibold text-[var(--dw-text)]">{title}</b>
      <span className="max-w-[360px]">{desc}</span>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Pengatur jumlah − n + */
export function Stepper({ value, onChange, min = 0, max = 9999, label }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  return (
    <span className="dw-well inline-flex items-center rounded-full p-[3px]" role="group" aria-label={label}>
      <button type="button" className="dw-icon-btn h-8 w-8" aria-label={t("Kurangi {label}", { label })} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="min-w-8 text-center text-[14px] font-semibold" aria-live="polite">{value}</span>
      <button type="button" className="dw-icon-btn h-8 w-8" aria-label={t("Tambah {label}", { label })} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </span>
  );
}

/* ── pengaturan tampilan ────────────────────────────────────────────────── */
export const PALET_OPSI: { id: Palet; label: string; sw: string[] }[] = [
  { id: "pastel", label: "Pastel", sw: ["#a9d2f1", "#a7e1ca", "#f1e08f", "#f6b4a3"] },
  { id: "mono", label: "Mono", sw: ["#121212", "#ffffff", "#e2e2de", "#a6a6a1"] },
  { id: "ocean", label: "Ocean", sw: ["#173f5f", "#9fcbef", "#9fdce0", "#8fc6d6"] },
  { id: "sage", label: "Sage", sw: ["#234a3a", "#bfe0c4", "#ece2a8", "#e9c9a7"] },
];

export function PalettePicker({ value, onChange, labelledBy }: { value: Palet; onChange: (p: Palet) => void; labelledBy: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (i: number) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + PALET_OPSI.length) % PALET_OPSI.length;
    const opt = PALET_OPSI[n];
    if (!opt) return;
    onChange(opt.id);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-4">
      {PALET_OPSI.map((p, i) => {
        const on = p.id === value;
        return (
          <button
            key={p.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(p.id)}
            onKeyDown={onKey(i)}
            className={`relative flex items-center gap-2.5 rounded-[14px] p-2 pr-3.5 text-[13px] font-semibold transition-[background-color,box-shadow] duration-300 ${on ? "bg-[var(--dw-glass-3)] shadow-[inset_0_0_0_1.5px_var(--dw-text)]" : "bg-[var(--dw-glass-2)] shadow-[inset_0_0_0_1px_var(--dw-line-2)] hover:bg-[var(--dw-glass-3)]"}`}
          >
            <span aria-hidden="true" className="grid h-8 w-8 flex-none grid-cols-2 overflow-hidden rounded-[10px] shadow-[inset_0_0_0_1px_rgba(0,0,0,.08)]">
              {p.sw.map((c) => <i key={c} style={{ background: c }} />)}
            </span>
            {p.label}
            {on && (
              <span aria-hidden="true" className="ml-auto grid h-[18px] w-[18px] place-items-center rounded-full bg-[var(--dw-pill)] text-[var(--dw-on-pill)]">
                <Check size={11} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
