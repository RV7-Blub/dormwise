import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";

/* =========================================================================
   Liquid Glass: refraksi lensa + cahaya dinamis yang mengikuti pointer.
   Semua efek berupa lapisan tambahan; layout, warna dan fungsi tetap.
   ========================================================================= */

/** Permukaan yang ikut menangkap cahaya. Harus sama dengan selektor di styles.ts. */
const PERMUKAAN = ".dw-pane,.dw-tile,.dw-ocean,.dw-btn:not(.dw-btn-ghost),.dw-lg";

/**
 * Peta perpindahan berbentuk lensa: tengah diam, tepi membiaskan ke dalam
 * seperti kaca tebal yang melengkung. R = geser x, G = geser y (128 = diam).
 */
function buatPetaLensa(size = 96) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      // superellipse: cocok untuk pil dan kartu bersudut bulat
      const r = Math.pow(Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(ny), 4), 0.25);
      const e = Math.min(1, Math.max(0, (r - 0.62) / 0.38));
      const k = e * e * (3 - 2 * e);
      const len = Math.hypot(nx, ny) || 1;
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(128 - (nx / len) * k * 127);
      img.data[i + 1] = Math.round(128 - (ny / len) * k * 127);
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

/** Filter SVG yang dipakai `backdrop-filter: url(#dw-lensa)`. */
export function LiquidGlassDefs() {
  const [peta, setPeta] = useState("");
  useEffect(() => { setPeta(buatPetaLensa()); }, []);
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}>
      <defs>
        <filter id="dw-lensa" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
          {peta && <feImage href={peta} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="peta" />}
          <feDisplacementMap in="SourceGraphic" in2="peta" scale="0.09" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Tetesan kaca di dok: mengalir ke tombol halaman yang aktif, memanjang
 * searah gerakan sesuai kecepatannya, lalu kembali bulat saat berhenti.
 */
export function DockDrop({ navRef, active }: { navRef: RefObject<HTMLElement | null>; active: string }) {
  const reduce = useReducedMotion();
  const pegas = { stiffness: 420, damping: 34, mass: 0.8 };
  const x = useSpring(0, pegas);
  const y = useSpring(0, pegas);
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  const op = useMotionValue(0);
  const vx = useVelocity(x);
  const vy = useVelocity(y);
  const regang = (v: number) => Math.min(Math.abs(v) / 2600, 0.28);
  const sx = useTransform([vx, vy], ([a, b]) => 1 + regang(a as number) - regang(b as number) * 0.45);
  const sy = useTransform([vx, vy], ([a, b]) => 1 + regang(b as number) - regang(a as number) * 0.45);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const ukur = (lompat: boolean) => {
      const el = [...nav.querySelectorAll<HTMLElement>('.dw-dock-btn[aria-current="page"]')].find((b) => b.offsetWidth > 0);
      if (!el) { animate(op, 0, { duration: 0.2 }); return; }
      // muncul dari keadaan tak terlihat: langsung di tempat, tanpa meluncur
      const tampak = op.get() > 0.01;
      w.set(el.offsetWidth);
      h.set(el.offsetHeight);
      if (lompat || !tampak || reduce) { x.jump(el.offsetLeft); y.jump(el.offsetTop); }
      else { x.set(el.offsetLeft); y.set(el.offsetTop); }
      animate(op, 1, { duration: tampak ? 0.15 : 0.3 });
    };
    ukur(false);
    let siap = false;
    const ro = new ResizeObserver(() => { if (siap) ukur(true); siap = true; });
    ro.observe(nav);
    return () => ro.disconnect();
  }, [navRef, active, reduce, x, y, w, h, op]);

  return (
    <motion.span
      aria-hidden="true"
      className="dw-dock-drop pointer-events-none absolute left-0 top-0 rounded-full"
      style={{ x, y, width: w, height: h, opacity: op, scaleX: reduce ? 1 : sx, scaleY: reduce ? 1 : sy }}
    />
  );
}

/** Refraksi url() di backdrop-filter hanya berjalan di mesin Chromium. */
function dukungRefraksi() {
  const ua = navigator.userAgent;
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  const chromium = brands ? brands.some((b) => /Chromium/i.test(b.brand)) : /Chrome\/\d+/.test(ua) && !/Firefox|FxiOS|CriOS/.test(ua);
  return chromium && CSS.supports("backdrop-filter", "blur(1px)");
}

/**
 * Cahaya dinamis: titik pantul mengikuti pointer di permukaan kaca yang
 * sedang disentuh (dan kaca induknya). Dibatasi satu kali per frame.
 */
export function useLiquidGlass(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (dukungRefraksi()) root.dataset.refract = "";

    let menyala = new Set<HTMLElement>();
    let raf = 0;
    let titik: { x: number; y: number; target: EventTarget | null } | null = null;
    let lepas = 0;

    const frame = () => {
      raf = 0;
      const t = titik;
      if (!t) return;
      const baru = new Set<HTMLElement>();
      let el = t.target instanceof Element ? (t.target.closest(PERMUKAAN) as HTMLElement | null) : null;
      for (let n = 0; el && n < 4 && root.contains(el); n++) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--lx", `${(t.x - r.left).toFixed(1)}px`);
        el.style.setProperty("--ly", `${(t.y - r.top).toFixed(1)}px`);
        baru.add(el);
        el = el.parentElement?.closest(PERMUKAAN) as HTMLElement | null;
      }
      menyala.forEach((x) => { if (!baru.has(x)) padam(x); });
      baru.forEach((x) => x.setAttribute("data-lit", ""));
      menyala = baru;
    };
    const padam = (x: HTMLElement) => {
      x.removeAttribute("data-lit");
      // cahaya kembali perlahan ke posisi default (dari atas)
      x.style.removeProperty("--lx");
      x.style.removeProperty("--ly");
    };
    const gerak = (e: PointerEvent) => {
      window.clearTimeout(lepas);
      titik = { x: e.clientX, y: e.clientY, target: e.target };
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const padamSemua = () => { menyala.forEach(padam); menyala = new Set(); titik = null; };
    const naik = (e: PointerEvent) => { if (e.pointerType !== "mouse") lepas = window.setTimeout(padamSemua, 500); };

    root.addEventListener("pointermove", gerak, { passive: true });
    root.addEventListener("pointerdown", gerak, { passive: true });
    root.addEventListener("pointerup", naik, { passive: true });
    root.addEventListener("pointerleave", padamSemua);
    root.addEventListener("pointercancel", padamSemua);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(lepas);
      root.removeEventListener("pointermove", gerak);
      root.removeEventListener("pointerdown", gerak);
      root.removeEventListener("pointerup", naik);
      root.removeEventListener("pointerleave", padamSemua);
      root.removeEventListener("pointercancel", padamSemua);
      delete root.dataset.refract;
    };
  }, [rootRef]);
}
