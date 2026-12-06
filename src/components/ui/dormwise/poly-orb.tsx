import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";

/* =========================================================================
   Polymorph: satu-satunya objek dekoratif polymorphic di DormWise.
   Tetesan kaca bening yang:
   - berganti wujud saat diklik/disentuh (bulat → squircle → bunga →
     bintang lembut → tetes → semanggi),
   - mengembang dan condong ke arah pointer saat di-hover,
   - bisa diseret; memanjang searah gerakan, lalu saat dilepas mengalir
     pelan kembali ke tempatnya.
   Murni hiasan: tidak bisa difokus, tidak membawa arti, disembunyikan dari
   pembaca layar, dan tidak menggeser layout (hanya transform).
   ========================================================================= */

const N = 40; // titik kontur: cukup halus, tetap ringan
const SUDUT = Array.from({ length: N }, (_, i) => (i / N) * Math.PI * 2);
const S = 52; // kanvas gambar (px); sedikit lebih besar dari tapak 44px agar lekuk tidak terpotong
const C = S / 2;
const R = 17.6; // jari-jari dasar (px)

/** Bentuk sebagai jari-jari terhadap sudut, nilai 0..1 (1 = tepi terluar). */
const WUJUD: ((t: number) => number)[] = [
  () => 1,
  (t) => {
    const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
    return Math.pow(Math.pow(c, 4) + Math.pow(s, 4), -0.25) / Math.SQRT2 ** 0.5;
  },
  (t) => 0.84 + 0.16 * Math.cos(5 * t),
  (t) => 0.8 + 0.2 * Math.pow(Math.abs(Math.cos(2 * t)), 2.2),
  (t) => 0.76 + 0.24 * Math.pow(Math.max(0, -Math.sin(t)), 3) + 0.06 * Math.sin(t),
  (t) => 0.82 + 0.18 * Math.cos(3 * t),
];

/** Pasangan warna tint kaca per wujud, diambil dari palet aktif. */
const WARNA: [string, string][] = [
  ["var(--dw-sky)", "var(--dw-mint)"],
  ["var(--dw-mint)", "var(--dw-lemon)"],
  ["var(--dw-coral)", "var(--dw-lemon)"],
  ["var(--dw-sky)", "var(--dw-coral)"],
  ["var(--dw-mint)", "var(--dw-sky)"],
  ["var(--dw-lemon)", "var(--dw-coral)"],
];

/** Kontur tertutup yang halus (Catmull-Rom → kurva Bézier kubik), dalam px. */
function kontur(r: number[]) {
  const p = r.map((v, i) => [C + Math.cos(SUDUT[i]!) * v, C + Math.sin(SUDUT[i]!) * v] as const);
  const at = (i: number) => p[(i + N) % N]!;
  const f = (n: number) => n.toFixed(2);
  let d = `M${f(at(0)[0])} ${f(at(0)[1])}`;
  for (let i = 0; i < N; i++) {
    const [x0, y0] = at(i - 1), [x1, y1] = at(i), [x2, y2] = at(i + 1), [x3, y3] = at(i + 2);
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`;
  }
  return `${d}Z`;
}

/** Pegas pulang: pelan, mengalir, sedikit melewati lalu mengendap. */
const PULANG = { type: "spring", stiffness: 16, damping: 8.5, mass: 1.8, restDelta: 0.2 } as const;

export function PolyOrb({ batas }: { batas?: RefObject<HTMLElement | null> }) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const [wujud, setWujud] = useState(0);
  const [melayang, setMelayang] = useState(false);
  const dari = useRef<number[]>(SUDUT.map(() => 1));
  const target = useRef(0);
  const diseret = useRef(false);
  const pulang = useRef<AnimationPlaybackControls[]>([]);

  // bentuk
  const p = useMotionValue(1); // 0 = wujud lama, 1 = wujud baru (pegas boleh melewati 1)
  const rot = useSpring(0, { stiffness: 140, damping: 18 });
  const amp = useSpring(1, { stiffness: 260, damping: 16 }); // kekuatan lekuk (naik saat hover)
  const lx = useSpring(0, { stiffness: 200, damping: 15 });
  const ly = useSpring(0, { stiffness: 200, damping: 15 });
  const tekan = useSpring(1, { stiffness: 320, damping: 14 });

  // posisi seret + kecepatan untuk efek memanjang
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const vx = useVelocity(x);
  const vy = useVelocity(y);
  const angkat = useSpring(0, { stiffness: 180, damping: 22 }); // 0 = diam, 1 = terangkat

  const dasar = (vp: number, vr: number) => {
    const f = WUJUD[target.current]!;
    return SUDUT.map((t, i) => dari.current[i]! + (f(t - vr) - dari.current[i]!) * vp);
  };
  const d = useTransform([p, rot, amp, lx, ly, vx, vy] as MotionValue<number>[], (v: number[]) => {
    const [vp = 1, vr = 0, va = 1, ox = 0, oy = 0, kx = 0, ky = 0] = v;
    // cairan memanjang searah gerakan dan menipis di sisi lainnya
    const e = reduce ? 0 : Math.min(Math.hypot(kx, ky) / 2400, 0.24);
    const arah = Math.atan2(ky, kx);
    return kontur(
      dasar(vp, vr).map((b, i) => {
        const t = SUDUT[i]!;
        return R * (1 - va * (1 - b)) * (1 + e * Math.cos(2 * (t - arah))) + ox * Math.cos(t) + oy * Math.sin(t);
      }),
    );
  });
  const klip = useTransform(d, (v) => `path('${v}')`);
  const skala = useTransform([tekan, angkat] as MotionValue<number>[], (v: number[]) => (v[0] ?? 1) * (1 + 0.08 * (v[1] ?? 0)));
  // bayangan kecil di belakang: makin jauh dan samar saat objek terangkat
  const bayY = useTransform(angkat, (a) => 2 + a * 9);
  const bayS = useTransform(angkat, (a) => 1 + a * 0.35);
  const bayO = useTransform(angkat, (a) => 1 - a * 0.45);

  const ganti = () => {
    // wujud sekarang (termasuk yang sedang di tengah perubahan) jadi titik awal
    dari.current = dasar(p.get(), rot.get());
    const n = (target.current + 1) % WUJUD.length;
    target.current = n;
    setWujud(n);
    const putar = rot.get() + Math.PI / 5;
    if (reduce) { rot.jump(putar); p.jump(1); return; }
    rot.set(putar);
    p.jump(0);
    animate(p, 1, { type: "spring", stiffness: 170, damping: 13, mass: 1 });
    animate(tekan, [0.86, 1.08, 1], { duration: 0.55, times: [0, 0.45, 1], ease: "easeOut" });
  };

  const condong = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (reduce || diseret.current) return;
    const b = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - b.left) / b.width) * 2 - 1;
    const ny = ((e.clientY - b.top) / b.height) * 2 - 1;
    lx.set(Math.max(-1, Math.min(1, nx)) * 2);
    ly.set(Math.max(-1, Math.min(1, ny)) * 2);
  };
  const masuk = () => { if (!reduce && !diseret.current) { amp.set(1.45); tekan.set(1.06); } };
  const keluar = () => { if (diseret.current) return; amp.set(1); tekan.set(1); lx.set(0); ly.set(0); };

  const mulaiSeret = () => {
    pulang.current.forEach((a) => a.stop());
    diseret.current = true;
    setMelayang(true);
    lx.set(0); ly.set(0); amp.set(1.15); tekan.set(1);
    angkat.set(1);
  };
  const lepasSeret = () => {
    diseret.current = false;
    amp.set(1);
    angkat.set(0);
    const selesai = () => setMelayang(false);
    if (reduce) {
      pulang.current = [animate(x, 0, { duration: 0.2 }), animate(y, 0, { duration: 0.2 })];
    } else {
      pulang.current = [animate(x, 0, PULANG), animate(y, 0, PULANG)];
    }
    Promise.all(pulang.current).then(selesai, selesai);
  };

  // sentuhan: setelah jari lepas tanpa menyeret, kembali tenang
  const lepas = useRef(0);
  useEffect(() => () => { window.clearTimeout(lepas.current); pulang.current.forEach((a) => a.stop()); }, []);
  const naik = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse") lepas.current = window.setTimeout(keluar, 350);
  };

  const [c1, c2] = WARNA[wujud]!;
  return (
    <motion.span
      aria-hidden="true"
      className="dw-poly relative inline-block h-11 w-11 flex-none touch-none select-none"
      data-drag={melayang ? "" : undefined}
      style={{ x, y, zIndex: melayang ? 60 : undefined }}
      drag
      dragConstraints={batas}
      dragElastic={0.12}
      dragMomentum={false}
      onDragStart={mulaiSeret}
      onDragEnd={lepasSeret}
      onTap={ganti}
      onPointerEnter={masuk}
      onPointerMove={condong}
      onPointerLeave={keluar}
      onPointerUp={naik}
      onPointerCancel={keluar}
    >
      {/* bayangan kecil di belakang objek */}
      <motion.span className="dw-poly-shadow pointer-events-none absolute left-1/2 top-1/2 -ml-[15px] mt-[13px] h-[9px] w-[30px] rounded-full" style={{ y: bayY, scale: bayS, opacity: bayO }} />
      <span className="dw-poly-napas pointer-events-none absolute inset-0">
        {/* kaca: membiaskan dan memburamkan apa pun yang ada di belakangnya */}
        <motion.span className="dw-poly-glass absolute -inset-1" style={{ clipPath: klip, scale: skala }} />
        <motion.svg viewBox={`0 0 ${S} ${S}`} className="absolute -inset-1 h-[52px] w-[52px] overflow-visible" style={{ scale: skala }}>
          <defs>
            <radialGradient id={`${id}-isi`} cx="0.3" cy="0.25" r="0.95">
              <stop offset="0" stopOpacity="0.5" style={{ stopColor: c1 }} />
              <stop offset="1" stopOpacity="0.26" style={{ stopColor: c2 }} />
            </radialGradient>
            <radialGradient id={`${id}-kilau`} cx="0.34" cy="0.2" r="0.42">
              <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-dasar`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.6" stopColor="#0b1a24" stopOpacity="0" />
              <stop offset="1" stopColor="#0b1a24" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id={`${id}-tepi`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.18" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.6" />
            </linearGradient>
            <clipPath id={`${id}-klip`}>
              <motion.path d={d} />
            </clipPath>
          </defs>
          {/* tint tipis: kaca tetap tembus pandang */}
          <motion.path d={d} fill={`url(#${id}-isi)`} />
          <g clipPath={`url(#${id}-klip)`}>
            <rect x="0" y="0" width={S} height={S} fill={`url(#${id}-dasar)`} />
            <ellipse cx="21.2" cy="16.8" rx="11" ry="6.6" fill={`url(#${id}-kilau)`} />
            <ellipse cx="32.6" cy="37.4" rx="7" ry="2.6" fill="#fff" opacity="0.22" />
          </g>
          {/* tepi kaca */}
          <motion.path d={d} fill="none" stroke={`url(#${id}-tepi)`} strokeWidth="1" />
        </motion.svg>
      </span>
    </motion.span>
  );
}
