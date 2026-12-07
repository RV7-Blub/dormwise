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
const TAPAK = 52; // ukuran objek di layout (px)
const S = 68; // kanvas gambar (px); lebih besar dari tapak agar lekuk tidak terpotong
const C = S / 2;
const R = 24; // jari-jari dasar (px)
const k = S / 52; // skala posisi kilau terhadap kanvas lama
const SISIP = (S - TAPAK) / 2;

/* Cahaya datang dari kiri atas. Semua efek mengikuti arah ini:
   kilau & pelangi di tepi kiri atas (cahaya masuk), tepi kanan bawah lebih gelap
   (kaca tebal menahan cahaya), bayangan jatuh ke kanan bawah, dan cahaya yang
   difokuskan kaca muncul sebagai titik terang berpelangi di dalam bayangan. */
const SPEKTRUM = ["#ff5470", "#ffa94d", "#ffe94d", "#5cf2a6", "#4dc2ff", "#9a6bff"];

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

/** Tetes air yang lepas dari objek saat diseret jauh atau cepat. */
interface Tetes { id: number; x0: number; y0: number; x1: number; y1: number; size: number; sudut: number; dur: number }
const JARAK_PECAH = 110; // px dari posisi asal sebelum mulai meneteskan
const LAJU_PECAH = 1500; // px/detik: seretan secepat ini selalu meneteskan
const MAKS_TETES = 16;

/** Pegas pulang: sangat pelan dan mengalir (±5 detik), sedikit melewati lalu mengendap. */
const PULANG = { type: "spring", stiffness: 3.4, damping: 4.4, mass: 2.6, restDelta: 0.2 } as const;

export function PolyOrb({ batas }: { batas?: RefObject<HTMLElement | null> }) {
  const id = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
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
  // bayangan memakai kontur yang sama (ikut berubah wujud), digepengkan ke "lantai";
  // makin jauh, lebar, buram, dan samar saat objek terangkat; condong berlawanan arah pointer
  const bayY = useTransform(angkat, (a) => 21 + a * 10);
  // cahaya dari kiri atas → bayangan bergeser ke kanan; makin terangkat makin jauh
  const bayX = useTransform([lx, angkat] as MotionValue<number>[], (v: number[]) => 4 + (v[1] ?? 0) * 7 - (v[0] ?? 0) * 1.2);
  // titik pelangi di tepi ikut bergeser saat objek "dimiringkan" oleh pointer
  const spotX = useTransform(lx, (v) => C - R * 0.62 + v * 2.5);
  const spotY = useTransform(ly, (v) => C - R * 0.62 + v * 2.5);
  const baySX = useTransform([skala, angkat] as MotionValue<number>[], (v: number[]) => (v[0] ?? 1) * (0.92 + 0.2 * (v[1] ?? 0)));
  const baySY = useTransform([skala, angkat] as MotionValue<number>[], (v: number[]) => (v[0] ?? 1) * (0.34 + 0.08 * (v[1] ?? 0)));
  const bayO = useTransform(angkat, (a) => 1 - a * 0.5);
  const bayBlur = useTransform(angkat, (a) => `blur(${(2.2 + a * 3).toFixed(2)}px)`);

  const ganti = () => {
    // wujud sekarang (termasuk yang sedang di tengah perubahan) jadi titik awal
    dari.current = dasar(p.get(), rot.get());
    const n = (target.current + 1) % WUJUD.length;
    target.current = n;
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

  /* ── tetes air ───────────────────────────────────────────────────────────
     Seperti air yang ditarik: makin jauh dari asal dan makin cepat diseret,
     makin sering butiran kecil lepas dari sisi belakang (berlawanan arah gerak).
     Butiran membawa sebagian kecepatan objek, lalu melambat, turun sedikit
     karena gravitasi, mengecil, dan menguap. */
  const [tetes, setTetes] = useState<Tetes[]>([]);
  const nomor = useRef(0);
  const terakhir = useRef(0);
  const jejak = useRef({ x: 0, y: 0, t: 0, kx: 0, ky: 0 }); // posisi & kecepatan terhalus (px/detik)
  useEffect(() => {
    if (reduce) return;
    const cek = () => {
      const px = x.get(), py = y.get();
      const kini = performance.now();
      const j = jejak.current;
      const dt = (kini - j.t) / 1000;
      if (dt > 0.004 && dt < 0.25) {
        // kecepatan dihaluskan supaya tidak melonjak karena satu gerakan kecil
        j.kx += ((px - j.x) / dt - j.kx) * 0.35;
        j.ky += ((py - j.y) / dt - j.ky) * 0.35;
      } else if (dt >= 0.25) { j.kx = 0; j.ky = 0; }
      if (dt > 0.004 || dt < 0) { j.x = px; j.y = py; j.t = kini; }
      if (!diseret.current) return;
      const kx = j.kx, ky = j.ky;
      const laju = Math.hypot(kx, ky);
      const jauh = Math.hypot(px, py);
      if (laju < 220 || (jauh < JARAK_PECAH && laju < LAJU_PECAH)) return;
      // makin jauh/cepat → jeda antartetes makin pendek
      const tarik = Math.min(1, Math.max(0, (jauh - JARAK_PECAH) / 260) + Math.max(0, (laju - 600) / 2400));
      const jeda = 150 - tarik * 105;
      if (kini - terakhir.current < jeda) return;
      terakhir.current = kini;
      const ux = kx / laju, uy = ky / laju;
      const geser = (Math.random() - 0.5) * R * 0.9; // tersebar di sepanjang sisi belakang
      const x0 = px - ux * R * 0.85 - uy * geser;
      const y0 = py - uy * R * 0.85 + ux * geser;
      const bawa = 0.1 + Math.random() * 0.08; // bagian kecepatan yang terbawa butiran
      const t = {
        id: ++nomor.current,
        x0, y0,
        x1: x0 + kx * bawa + (Math.random() - 0.5) * 10,
        y1: y0 + ky * bawa + 26 + Math.random() * 22, // gravitasi
        size: 4 + Math.random() * 4 + tarik * 5,
        sudut: (Math.atan2(uy, ux) * 180) / Math.PI,
        dur: 0.9 + Math.random() * 0.6,
      };
      setTetes((l) => [...l.slice(-(MAKS_TETES - 1)), t]);
    };
    const a = x.on("change", cek);
    const b = y.on("change", cek);
    return () => { a(); b(); };
  }, [reduce, x, y]);
  const buang = (id: number) => setTetes((l) => l.filter((t) => t.id !== id));

  // sentuhan: setelah jari lepas tanpa menyeret, kembali tenang
  const lepas = useRef(0);
  useEffect(() => () => { window.clearTimeout(lepas.current); pulang.current.forEach((a) => a.stop()); }, []);
  const naik = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse") lepas.current = window.setTimeout(keluar, 350);
  };

  return (
    <span aria-hidden="true" className="relative inline-block h-[52px] w-[52px] flex-none" style={{ zIndex: melayang || tetes.length ? 60 : undefined }}>
    {/* lapisan tetes: diam di tempat (tidak ikut transform objek) */}
    <span className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
      {tetes.map((t) => (
        <motion.span
          key={t.id}
          className="dw-tetes absolute"
          style={{ width: t.size, height: t.size, marginLeft: -t.size / 2, marginTop: -t.size / 2, rotate: t.sudut }}
          initial={{ x: t.x0, y: t.y0, scaleX: 1.7, scaleY: 0.75, opacity: 1 }}
          animate={{ x: t.x1, y: t.y1, scaleX: [1.7, 0.9, 1, 0.2], scaleY: [0.75, 1.1, 1, 0.2], opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: t.dur, ease: [0.22, 1, 0.36, 1], times: [0, 0.18, 0.6, 1] }}
          onAnimationComplete={() => buang(t.id)}
        />
      ))}
    </span>
    <motion.span
      className="dw-poly absolute inset-0 touch-none select-none"
      data-drag={melayang ? "" : undefined}
      style={{ x, y }}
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
      {/* bayangan: bentuknya sama dengan objek, jadi ikut berubah saat objek berubah wujud */}
      <motion.svg
        viewBox={`0 0 ${S} ${S}`}
        className="dw-poly-shadow pointer-events-none absolute overflow-visible"
        style={{ inset: -SISIP, width: S, height: S, x: bayX, y: bayY, scaleX: baySX, scaleY: baySY, opacity: bayO, filter: bayBlur }}
      >
        <defs>
          {/* kaustik: cahaya yang difokuskan kaca, terang di tengah dengan tepi berpelangi */}
          <radialGradient id={`${id}-kaustik-lantai`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.52" stopColor={SPEKTRUM[1]} stopOpacity="0.35" />
            <stop offset="0.64" stopColor={SPEKTRUM[3]} stopOpacity="0.3" />
            <stop offset="0.76" stopColor={SPEKTRUM[4]} stopOpacity="0.28" />
            <stop offset="0.88" stopColor={SPEKTRUM[5]} stopOpacity="0.2" />
            <stop offset="1" stopColor={SPEKTRUM[5]} stopOpacity="0" />
          </radialGradient>
        </defs>
        <motion.path d={d} />
        <ellipse className="dw-poly-kaustik" cx={C + R * 0.12} cy={C} rx={R * 0.5} ry={R * 0.42} fill={`url(#${id}-kaustik-lantai)`} />
      </motion.svg>
      <span className="dw-poly-napas pointer-events-none absolute inset-0">
        {/* kaca: membiaskan dan memburamkan apa pun yang ada di belakangnya */}
        <motion.span className="dw-poly-glass absolute" style={{ inset: -SISIP, clipPath: klip, scale: skala }} />
        <motion.svg viewBox={`0 0 ${S} ${S}`} className="absolute overflow-visible" style={{ inset: -SISIP, width: S, height: S, scale: skala }}>
          <defs>
            {/* isi kaca bening tanpa warna: hanya sedikit terang di atas */}
            <radialGradient id={`${id}-isi`} cx="0.32" cy="0.22" r="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
              <stop offset="0.55" stopColor="#fff" stopOpacity="0.04" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
            </radialGradient>
            <radialGradient id={`${id}-kilau`} cx="0.34" cy="0.2" r="0.42">
              <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-kaustik`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-tepi`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="1" />
              <stop offset="0.45" stopColor="#fff" stopOpacity="0.12" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.55" />
            </linearGradient>
            {/* titik sorot untuk membatasi pelangi di sudut yang terkena cahaya */}
            <radialGradient id={`${id}-sorot`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#fff" stopOpacity="1" />
              <stop offset="0.55" stopColor="#fff" stopOpacity="0.6" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <filter id={`${id}-lembut`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6" /></filter>
            <filter id={`${id}-halus`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.45" /></filter>
            {/* sabit gelap kanan bawah: bentuk dikurangi salinannya yang digeser ke arah cahaya */}
            <mask id={`${id}-m-gelap`} maskUnits="userSpaceOnUse" x={-S} y={-S} width={S * 3} height={S * 3}>
              <rect x={-S} y={-S} width={S * 3} height={S * 3} fill="#fff" />
              <motion.path d={d} fill="#000" transform="translate(-6 -7.5)" filter={`url(#${id}-lembut)`} />
            </mask>
            {/* sabit terang kiri atas: kebalikannya, tempat cahaya masuk ke tebal kaca */}
            <mask id={`${id}-m-terang`} maskUnits="userSpaceOnUse" x={-S} y={-S} width={S * 3} height={S * 3}>
              <rect x={-S} y={-S} width={S * 3} height={S * 3} fill="#fff" />
              <motion.path d={d} fill="#000" transform="translate(2.2 2.8)" filter={`url(#${id}-lembut)`} />
            </mask>
            <mask id={`${id}-m-sorot`} maskUnits="userSpaceOnUse" x={-S} y={-S} width={S * 3} height={S * 3}>
              <motion.ellipse cx={spotX} cy={spotY} rx={R * 0.95} ry={R * 0.8} fill={`url(#${id}-sorot)`} />
            </mask>
            <clipPath id={`${id}-klip`}>
              <motion.path d={d} />
            </clipPath>
          </defs>

          <motion.path d={d} fill={`url(#${id}-isi)`} />
          {/* ketebalan kaca: kanan bawah menahan cahaya, kiri atas menerima cahaya */}
          <motion.path className="dw-poly-gelap" d={d} mask={`url(#${id}-m-gelap)`} />
          <motion.path d={d} fill="#fff" opacity="0.42" mask={`url(#${id}-m-terang)`} />

          <g clipPath={`url(#${id}-klip)`}>
            {/* dispersi: tepi kaca memecah cahaya putih jadi pita warna, paling kuat di sudut yang tersorot */}
            <g mask={`url(#${id}-m-sorot)`} filter={`url(#${id}-halus)`} className="dw-poly-pelangi">
              {SPEKTRUM.map((warna, i) => {
                const sk = 0.975 - i * 0.026;
                return (
                  <motion.path
                    key={warna}
                    d={d}
                    fill="none"
                    stroke={warna}
                    strokeWidth={1.35 / sk}
                    transform={`translate(${C} ${C}) scale(${sk}) translate(${-C} ${-C})`}
                  />
                );
              })}
            </g>
            <ellipse cx={21.2 * k} cy={16.8 * k} rx={11 * k} ry={6.6 * k} fill={`url(#${id}-kilau)`} />
            {/* cahaya yang keluar terkumpul di sisi berlawanan (dalam kaca, kanan bawah) */}
            <ellipse cx={34 * k} cy={39.5 * k} rx={9 * k} ry={3.6 * k} fill={`url(#${id}-kaustik)`} />
          </g>
          {/* tepi kaca */}
          <motion.path d={d} fill="none" stroke={`url(#${id}-tepi)`} strokeWidth="1.1" />
        </motion.svg>
      </span>
    </motion.span>
    </span>
  );
}
