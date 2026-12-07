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
     pelan kembali ke tempatnya. Kalau dilepas jauh, ujung belakangnya
     tertinggal dan memanjang seperti air (leher menipis sampai hampir
     putus), lalu tertarik kembali menyatu dengan badannya.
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

type Titik = readonly [number, number];
const EKSTRA = 70; // ruang tambahan di sekeliling lapisan kaca agar ekor panjang ikut terbias

/** Kontur tertutup yang halus (Catmull-Rom → kurva Bézier kubik) melalui titik-titik relatif pusat. */
function kontur(p: Titik[], pusat = C) {
  const n = p.length;
  const at = (i: number) => p[(i + n) % n]!;
  const f = (v: number) => (v + pusat).toFixed(2);
  let d = `M${f(at(0)[0])} ${f(at(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = at(i - 1), [x1, y1] = at(i), [x2, y2] = at(i + 1), [x3, y3] = at(i + 2);
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`;
  }
  return `${d}Z`;
}

const klem = (v: number) => Math.max(0, Math.min(1, v));
/** Transisi halus 0→1 antara a dan b. */
const halus = (a: number, b: number, u: number) => { const t = klem((u - a) / (b - a)); return t * t * (3 - 2 * t); };
const PUTAR = Math.PI * 2;
const sudutPositif = (a: number) => ((a % PUTAR) + PUTAR) % PUTAR;

/* ── ekor air ────────────────────────────────────────────────────────────
   Saat dilepas jauh, sisi belakang objek tertinggal: tepinya memanjang jadi
   leher yang makin tipis dengan ujung membulat (seperti tetes yang hampir
   lepas), lalu tertarik kembali. Ekor adalah bagian dari kontur yang sama,
   jadi kaca, kilau, pelangi, dan bayangan ikut membentuknya. */
const JARAK_EKOR = 80; // px dari asal: dilepas lebih jauh dari ini → ekor memanjang

/** Sudut (relatif ke arah ekor) dari ujung/sudut kepala terdekat di kanan dan kiri.
    Dicari puncak lokal jari-jari yang cukup menonjol; kalau tidak ada (bentuk bulat)
    atau ujungnya tepat menghadap ekor, dipakai lebar bawaan. */
function sudutPangkal(rs: number[], arah: number): [number, number] {
  const BAWAAN = 0.7, MIN = 0.4, MAKS = 1.3;
  let plus = Infinity, min = Infinity;
  for (let i = 0; i < N; i++) {
    const r = rs[i]!;
    if (r < rs[(i + N - 1) % N]! || r < rs[(i + 1) % N]!) continue; // bukan puncak
    let lembah = r;
    for (let j = 2; j <= 5; j++) lembah = Math.min(lembah, rs[(i + j) % N]!, rs[(i + N - j) % N]!);
    if (r - lembah < R * 0.025) continue; // terlalu landai, bukan sudut sungguhan
    let rel = sudutPositif(SUDUT[i]! - arah);
    if (rel > Math.PI) rel -= PUTAR;
    if (rel > 0.15 && rel < plus) plus = rel;
    if (rel < -0.15 && -rel < min) min = -rel;
  }
  const pas = (v: number) => (v <= MAKS ? Math.max(MIN, v) : BAWAAN);
  return [pas(plus), pas(min)];
}

/** Titik kontur badan (polar) ditambah ekor ke arah `arah` sepanjang `ekor` (0..1). */
function titikBentuk(rs: number[], ekor: number, arah: number): Titik[] {
  const polar = (t: number, r: number): Titik => [Math.cos(t) * r, Math.sin(t) * r];
  // jari-jari badan di sudut sembarang (interpolasi linear antar titik)
  const rDi = (t: number) => {
    const u = (sudutPositif(t) / PUTAR) * N;
    const i = Math.floor(u) % N, j = (i + 1) % N;
    return rs[i]! + (rs[j]! - rs[i]!) * (u - Math.floor(u));
  };
  if (ekor < 0.01) {
    // memantul balik setelah ekor kembali: sedikit gepeng/menonjol sepanjang sumbu ekor
    const g = ekor < 0 ? ekor * 0.45 : 0;
    return rs.map((r, i) => polar(SUDUT[i]!, r * (1 + g * Math.cos(2 * (SUDUT[i]! - arah)))));
  }
  const tumbuh = halus(0, 0.25, ekor);
  // pangkal leher menempel pas di "sudut" kanan & kiri kepala pada sisi ekor
  // (kotak → dua sudutnya, bintang/bunga → dua ujung yang mengapit), bulat → lebar bawaan
  const [pasPlus, pasMin] = sudutPangkal(rs, arah);
  const alfaPlus = (0.7 + (pasPlus - 0.7) * tumbuh) * tumbuh * (1 - 0.15 * ekor);
  const alfaMin = (0.7 + (pasMin - 0.7) * tumbuh) * tumbuh * (1 - 0.15 * ekor);
  const rb = R * (0.4 - 0.06 * ekor) * tumbuh; // jari-jari ujung yang membulat
  const panjang = R * 1.75 * ekor; // panjang leher dari tepi badan
  const beta = 1.3 - 0.55 * ekor; // makin kecil → leher makin tipis (tetap tebal, ±11px saat paling tipis)
  const ux = Math.cos(arah), uy = Math.sin(arah);
  const rTepi = rDi(arah);
  const bx = ux * (rTepi + panjang + rb * Math.cos(beta)), by = uy * (rTepi + panjang + rb * Math.cos(beta));

  // badan: dari sisi +α memutar sampai sisi −α (bagian pangkal ekor dilewati)
  const badan: Titik[] = [polar(arah + alfaPlus, rDi(arah + alfaPlus))];
  SUDUT.map((t, i) => ({ rel: sudutPositif(t - arah), i }))
    .filter((q) => q.rel > alfaPlus + 0.02 && q.rel < PUTAR - alfaMin - 0.02)
    .sort((a, b) => a.rel - b.rel)
    .forEach((q) => badan.push(polar(SUDUT[q.i]!, rs[q.i]!)));
  const pMin = polar(arah - alfaMin, rDi(arah - alfaMin));
  const pPlus = badan[0]!;

  const bulat = (a: number): Titik => [bx + Math.cos(a) * rb, by + Math.sin(a) * rb];
  const qMin = bulat(arah + Math.PI + beta);
  const qPlus = bulat(arah + Math.PI - beta);
  const h1 = panjang * 0.55 + 1, h2 = panjang * 0.4 + 1;
  const bezier = (a: Titik, c1: Titik, c2: Titik, b: Titik, t: number): Titik => {
    const m = 1 - t;
    return [
      m * m * m * a[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * b[0],
      m * m * m * a[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * b[1],
    ];
  };
  const ekorTitik: Titik[] = [pMin];
  // leher sisi −: dari badan ke ujung, kendali searah sumbu → menyempit lalu mekar jadi bulatan
  for (let i = 1; i <= 5; i++) ekorTitik.push(bezier(pMin, [pMin[0] + ux * h1, pMin[1] + uy * h1], [qMin[0] - ux * h2, qMin[1] - uy * h2], qMin, i / 5));
  // ujung membulat: memutar dari belakang sisi − lewat depan ke belakang sisi +
  const a0 = arah + Math.PI + beta, a1 = arah + 3 * Math.PI - beta;
  for (let i = 1; i < 12; i++) ekorTitik.push(bulat(a0 + ((a1 - a0) * i) / 12));
  // leher sisi +: kembali ke badan
  for (let i = 0; i < 5; i++) ekorTitik.push(bezier(qPlus, [qPlus[0] - ux * h2, qPlus[1] - uy * h2], [pPlus[0] + ux * h1, pPlus[1] + uy * h1], pPlus, i / 5));
  return [...badan, ...ekorTitik];
}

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

  // ekor air: panjang (0..1, negatif = memantul balik) dan arahnya (menjauhi rumah)
  const ekor = useMotionValue(0);
  const arahEkor = useRef(0);

  const dasar = (vp: number, vr: number) => {
    const f = WUJUD[target.current]!;
    return SUDUT.map((t, i) => dari.current[i]! + (f(t - vr) - dari.current[i]!) * vp);
  };
  const titik = useTransform([p, rot, amp, lx, ly, vx, vy, ekor] as MotionValue<number>[], (v: number[]) => {
    const [vp = 1, vr = 0, va = 1, ox = 0, oy = 0, kx = 0, ky = 0, ek = 0] = v;
    // cairan memanjang searah gerakan dan menipis di sisi lainnya
    const mulur = reduce ? 0 : Math.min(Math.hypot(kx, ky) / 2400, 0.24);
    const arah = Math.atan2(ky, kx);
    const rs = dasar(vp, vr).map((b, i) => {
      const t = SUDUT[i]!;
      return R * (1 - va * (1 - b)) * (1 + mulur * Math.cos(2 * (t - arah))) + ox * Math.cos(t) + oy * Math.sin(t);
    });
    return titikBentuk(rs, ek, arahEkor.current);
  });
  const d = useTransform(titik, (t) => kontur(t));
  // lapisan kaca dibuat lebih lebar (EKSTRA) supaya ekor yang keluar kanvas tetap terbias
  const klip = useTransform(titik, (t) => `path('${kontur(t, C + EKSTRA)}')`);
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
    // ditangkap lagi saat ekor masih panjang: ekor langsung tertarik kembali
    gerakEkor.current?.stop();
    if (ekor.get() !== 0) gerakEkor.current = animate(ekor, 0, { type: "spring", stiffness: 60, damping: 9 });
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
      if (Math.hypot(x.get(), y.get()) > JARAK_EKOR) ulurEkor();
      pulang.current = [animate(x, 0, PULANG), animate(y, 0, PULANG)];
    }
    Promise.all(pulang.current).then(selesai, selesai);
  };

  /* ── ekor: memanjang perlahan sampai hampir putus, lalu tertarik kembali ── */
  const gerakEkor = useRef<AnimationPlaybackControls | null>(null);
  const ulurEkor = () => {
    gerakEkor.current?.stop();
    arahEkor.current = Math.atan2(y.get(), x.get()); // sisi yang menjauhi rumah tertinggal di belakang
    // memanjang pelan seperti air yang ditarik, tertahan sebentar di titik paling tipis…
    gerakEkor.current = animate(ekor, [ekor.get(), 0.82, 1, 1], {
      duration: 2.6,
      times: [0, 0.55, 0.85, 1],
      ease: ["easeOut", "easeInOut", "linear"],
      onComplete: () => {
        // …lalu tegangan permukaan menariknya kembali; badan bergoyang pelan
        gerakEkor.current = animate(ekor, 0, { type: "spring", stiffness: 14, damping: 2.6, mass: 1.2 });
        animate(tekan, [1, 1.05, 0.97, 1.02, 1], { duration: 1.9, times: [0, 0.25, 0.5, 0.75, 1], ease: "easeInOut" });
      },
    });
  };

  // sentuhan: setelah jari lepas tanpa menyeret, kembali tenang
  const lepas = useRef(0);
  useEffect(() => () => {
    window.clearTimeout(lepas.current);
    pulang.current.forEach((a) => a.stop());
    gerakEkor.current?.stop();
  }, []);
  const naik = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse") lepas.current = window.setTimeout(keluar, 350);
  };

  return (
    <span aria-hidden="true" className="relative inline-block h-[52px] w-[52px] flex-none" style={{ zIndex: melayang ? 60 : undefined }}>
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
        <motion.span className="dw-poly-glass absolute" style={{ inset: -SISIP - EKSTRA, clipPath: klip, scale: skala }} />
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
