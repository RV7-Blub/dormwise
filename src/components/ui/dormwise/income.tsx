import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Pencil, Plus } from "lucide-react";
import {
  SUMBER_PEMASUKAN,
  angka,
  cekTeks,
  hariIni,
  labelBulan,
  labelKategori,
  labelTanggal,
  masukBulan,
  rupiah,
  tanggalValid,
  totalMasuk,
  uraikanAngka,
  type DataDormWise,
  type Pemasukan,
} from "@/lib/dormwise";
import { t } from "@/lib/i18n";
import type { InputPemasukan } from "@/hooks/use-dormwise";
import { ConfirmButton, EmptyState, Field, INPUT, Land, Sheet, StatStrip, Thumb } from "./primitives";
import type { CatatMasuk, ToastFn } from "./types";

/** Lembar "Catat pemasukan". Dipakai juga untuk mengubah pemasukan lama (awal.ubah). */
export function IncomeSheet({ awal, data, onClose, onCatat, onUbah, toast }: {
  awal: CatatMasuk | null;
  data: DataDormWise;
  onClose: () => void;
  onCatat: (x: InputPemasukan) => void;
  onUbah: (id: string, x: InputPemasukan) => void;
  toast: ToastFn;
}) {
  const [sumber, setSumber] = useState(SUMBER_PEMASUKAN[0]);
  const [jumlahT, setJumlahT] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());
  const [ket, setKet] = useState("");
  const [coba, setCoba] = useState(false);

  const edit = !!awal?.ubah;
  const asli = awal?.ubah ? data.pemasukan.find((m) => m.id === awal.ubah) : undefined;

  useEffect(() => {
    if (!awal) return;
    setSumber(asli?.sumber ?? SUMBER_PEMASUKAN[0]);
    setJumlahT(asli ? String(asli.jumlah) : "");
    setTanggal(asli?.tanggal ?? hariIni());
    setKet(asli?.keterangan ?? "");
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awal]);

  const jumlah = uraikanAngka(jumlahT, { bolehNol: false });
  const err = {
    sumber: cekTeks(sumber, 30),
    jumlah: jumlah.ok ? null : jumlah.pesan,
    tanggal: tanggalValid(tanggal) ? null : t("Tanggal tidak valid"),
    ket: ket.length > 60 ? t("Maksimal {n} karakter", { n: 60 }) : /[\t\n]/.test(ket) ? t("Tidak boleh berisi TAB") : null,
  };
  const adaSalah = Object.values(err).some(Boolean);
  /* sumber buatan sendiri tetap muncul di pilihan */
  const opsiSumber = [...new Set([...SUMBER_PEMASUKAN, ...data.pemasukan.map((m) => m.sumber), sumber])];

  const simpan = () => {
    setCoba(true);
    if (edit && !asli) { toast(t("Pemasukan ini sudah dihapus"), "warn"); onClose(); return; }
    if (adaSalah || !jumlah.ok) return;
    const x: InputPemasukan = { sumber, jumlah: jumlah.nilai, tanggal, keterangan: ket };
    if (asli) onUbah(asli.id, x);
    else onCatat(x);
    toast(t(asli ? "Pemasukan diubah: {sumber} · {uang}" : "Pemasukan tercatat: {sumber} · {uang}", { sumber: labelKategori(sumber.trim()), uang: rupiah(jumlah.nilai) }));
    onClose();
  };

  return (
    <Sheet
      open={!!awal}
      onClose={onClose}
      title={edit ? t("Ubah pemasukan") : t("Catat pemasukan")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")} {jumlah.ok ? rupiah(jumlah.nilai) : ""}</button>
      </>}
    >
      <p className="dw-faint -mt-2 text-[13px]">{t("Uang masuk, misalnya kiriman orang tua, beasiswa, atau gaji kerja paruh waktu.")}</p>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Sumber")} err={coba ? err.sumber : null}>
          <select className={INPUT} value={sumber} onChange={(e) => setSumber(e.target.value)}>
            {opsiSumber.map((s) => <option key={s} value={s}>{labelKategori(s)}</option>)}
          </select>
        </Field>
        <Field label={t("Nominal (Rp)")} err={coba ? err.jumlah : null}>
          <input className={INPUT} inputMode="numeric" value={jumlahT} placeholder="1000000" aria-invalid={coba && !!err.jumlah} onChange={(e) => setJumlahT(e.target.value)} />
        </Field>
        <Field label={t("Tanggal")} err={coba ? err.tanggal : null}>
          <input className={INPUT} type="date" value={tanggal} aria-invalid={coba && !!err.tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label={t("Keterangan (opsional)")} err={coba ? err.ket : null}>
          <input className={INPUT} value={ket} maxLength={60} onChange={(e) => setKet(e.target.value)} />
        </Field>
      </div>
    </Sheet>
  );
}

/** Pemasukan yang tampil: bulan aktif atau semua bulan, terbaru dulu. */
const daftarMasuk = (data: DataDormWise, rentang: "bulan" | "semua") =>
  [...(rentang === "bulan" ? masukBulan(data.pemasukan, data.pengaturan.bulanAktif) : data.pemasukan)].sort((a, b) => b.tanggal.localeCompare(a.tanggal));

/** Angka ringkas di atas tab "Pemasukan". */
export function IncomeStats({ data, rentang }: { data: DataDormWise; rentang: "bulan" | "semua" }) {
  const ym = data.pengaturan.bulanAktif;
  const shown = daftarMasuk(data, rentang);
  const total = totalMasuk(shown);
  const terbesar = shown.reduce<Pemasukan | null>((m, x) => (!m || x.jumlah > m.jumlah ? x : m), null);
  const perSumber = new Map<string, number>();
  for (const m of shown) perSumber.set(m.sumber, (perSumber.get(m.sumber) ?? 0) + m.jumlah);
  const utama = [...perSumber.entries()].sort((a, b) => b[1] - a[1])[0];
  return (
      <StatStrip items={[
        { label: rentang === "bulan" ? t("Pemasukan {bulan}", { bulan: labelBulan(ym) }) : t("Total semua pemasukan"), value: total, format: rupiah, meta: rentang === "bulan" ? t("bulan aktif") : t("sejak awal pencatatan") },
        { label: t("Jumlah pemasukan"), value: shown.length, format: angka, meta: t("{n} sumber", { n: perSumber.size }) },
        { label: t("Sumber terbesar"), value: utama?.[1] ?? 0, format: rupiah, meta: utama ? labelKategori(utama[0]) : "—" },
        { label: t("Pemasukan terbesar"), value: terbesar?.jumlah ?? 0, format: rupiah, meta: terbesar ? `${labelKategori(terbesar.sumber)} · ${labelTanggal(terbesar.tanggal, false)}` : "—" },
      ]} />
  );
}

/** Daftar pemasukan di halaman Pengeluaran (tab "Pemasukan"). */
export function IncomeList({ data, rentang, onCatat, onUbah, onHapus, toast }: {
  data: DataDormWise;
  rentang: "bulan" | "semua";
  onCatat: () => void;
  onUbah: (m: Pemasukan) => void;
  onHapus: (id: string) => () => void;
  toast: ToastFn;
}) {
  const ym = data.pengaturan.bulanAktif;
  const [bukaId, setBukaId] = useState<string | null>(null);
  const shown = daftarMasuk(data, rentang);
  const buka = data.pemasukan.find((m) => m.id === bukaId) ?? null;

  return (
    <>

      <Land i={4} className="dw-pane overflow-hidden" label={t("Riwayat pemasukan")}>
        {shown.length ? (
          <ul className="m-0 list-none p-0" key={`${rentang}-${ym}`}>
            {shown.map((m, i) => (
              <motion.li key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 10) * 0.035 + 0.1 }}>
                <button type="button" onClick={() => setBukaId(m.id)} aria-label={`${labelKategori(m.sumber)}, ${labelTanggal(m.tanggal)}, ${rupiah(m.jumlah)}. ${t("Buka detail.")}`}
                  className="dw-row flex w-full items-center gap-3 border-b border-[var(--dw-line)] px-5 py-3 text-left text-[13.5px] max-sm:px-4">
                  <Thumb nama={m.sumber} kategori={m.sumber} size={30} radius={10} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{labelKategori(m.sumber)}</b>
                    <small className="dw-faint block truncate text-xs">{labelTanggal(m.tanggal, rentang === "semua")}{m.keterangan ? ` · ${m.keterangan}` : ""}</small>
                  </span>
                  <b className="whitespace-nowrap font-semibold text-[var(--dw-up)]">+{rupiah(m.jumlah)}</b>
                </button>
              </motion.li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t("Belum ada pemasukan di sini")}
            desc={t("Catat uang masuk supaya DormWise bisa menghitung sisa uangmu bulan ini.")}
            action={<button type="button" className="dw-btn dw-btn-ink" onClick={onCatat}><Plus size={16} aria-hidden="true" />{t("Catat pemasukan")}</button>}
          />
        )}
      </Land>

      <Sheet
        open={!!buka}
        onClose={() => setBukaId(null)}
        title={t("Detail pemasukan")}
        footer={buka && <>
          <ConfirmButton className="dw-btn mr-auto" confirmLabel={t("Yakin hapus? Klik lagi")} onConfirm={() => { const batal = onHapus(buka.id); setBukaId(null); toast(t("Pemasukan {sumber} dihapus", { sumber: labelKategori(buka.sumber) }), "ok", batal); }}>{t("Hapus pemasukan")}</ConfirmButton>
          <button type="button" className="dw-btn dw-btn-ink" onClick={() => { setBukaId(null); onUbah(buka); }}><Pencil size={16} aria-hidden="true" />{t("Ubah")}</button>
        </>}
      >
        {buka && (
          <dl className="m-0 grid gap-1.5 text-[14px]">
            {([
              [t("Sumber"), labelKategori(buka.sumber)],
              [t("Tanggal"), labelTanggal(buka.tanggal)],
              [t("Keterangan"), buka.keterangan || "—"],
            ] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-[var(--dw-line)] py-2"><dt className="dw-muted">{k}</dt><dd className="m-0 text-right font-medium">{v}</dd></div>
            ))}
            <div className="flex justify-between pt-2 text-[16px] font-semibold"><dt>{t("Jumlah")}</dt><dd className="m-0">{rupiah(buka.jumlah)}</dd></div>
          </dl>
        )}
      </Sheet>
    </>
  );
}
