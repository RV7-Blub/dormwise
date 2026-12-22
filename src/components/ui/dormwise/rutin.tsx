import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Plus, Repeat } from "lucide-react";
import {
  KATEGORI_LAIN,
  angka,
  cekTeks,
  hariIni,
  labelKategori,
  labelTanggal,
  rupiah,
  statusAnggaran,
  tanggalValid,
  totalDari,
  trxBulan,
  uraikanAngka,
  type DataDormWise,
  type Rutin,
} from "@/lib/dormwise";
import { berikutnya, jatuhTempo, labelJadwal, namaHari, perkiraanBulanan, semuaJatuhTempo, sisaBulanIni } from "@/lib/rutin";
import { t } from "@/lib/i18n";
import type { AksiDormWise, InputRutin } from "@/hooks/use-dormwise";
import { ConfirmButton, EmptyState, Field, INPUT, InfoDot, Land, Segmented, Sheet, StatStrip, Switch, Thumb } from "./primitives";
import type { CatatRutin, ToastFn } from "./types";

/** Tagihan jatuh tempo, satu per rutin (yang paling lama dulu), supaya urutannya tidak terlompati. */
export function tagihanTertua(daftar: Rutin[], hari = hariIni()) {
  const dilihat = new Set<string>();
  return semuaJatuhTempo(daftar, hari).filter((x) => (dilihat.has(x.rutin.id) ? false : (dilihat.add(x.rutin.id), true)));
}

/* ── lembar tambah / ubah rutin ─────────────────────────────────────────── */
export function RecurringSheet({ awal, data, onClose, onSimpan, onHapus, toast }: {
  awal: CatatRutin | null;
  data: DataDormWise;
  onClose: () => void;
  onSimpan: (x: InputRutin) => void;
  onHapus: (id: string) => () => void;
  toast: ToastFn;
}) {
  const [nama, setNama] = useState("");
  const [kategori, setKategori] = useState(KATEGORI_LAIN[0]);
  const [nominalT, setNominalT] = useState("");
  const [frekuensi, setFrekuensi] = useState<Rutin["frekuensi"]>("bulanan");
  const [tglBulan, setTglBulan] = useState(1);
  const [hariMinggu, setHariMinggu] = useState(0);
  const [mulai, setMulai] = useState(hariIni());
  const [aktif, setAktif] = useState(true);
  const [coba, setCoba] = useState(false);

  const asli = awal?.ubah ? data.rutin.find((r) => r.id === awal.ubah) : undefined;
  const edit = !!awal?.ubah;

  useEffect(() => {
    if (!awal) return;
    setNama(asli?.nama ?? "");
    setKategori(asli?.kategori ?? KATEGORI_LAIN[0]);
    setNominalT(asli ? String(asli.nominal) : "");
    setFrekuensi(asli?.frekuensi ?? "bulanan");
    setTglBulan(asli?.frekuensi === "bulanan" ? asli.hari : Number(hariIni().slice(8, 10)));
    setHariMinggu(asli?.frekuensi === "mingguan" ? asli.hari : 0);
    setMulai(asli?.mulai ?? hariIni());
    setAktif(asli?.aktif ?? true);
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awal]);

  const nominal = uraikanAngka(nominalT, { bolehNol: false });
  const err = {
    nama: cekTeks(nama),
    nominal: nominal.ok ? null : nominal.pesan,
    mulai: tanggalValid(mulai) ? null : t("Tanggal tidak valid"),
  };
  const adaSalah = Object.values(err).some(Boolean);
  const hari = frekuensi === "bulanan" ? tglBulan : hariMinggu;
  const kategoriOpsi = KATEGORI_LAIN.includes(kategori) ? KATEGORI_LAIN : [kategori, ...KATEGORI_LAIN];

  const simpan = () => {
    setCoba(true);
    if (edit && !asli) { toast(t("Tagihan rutin ini sudah dihapus"), "warn"); onClose(); return; }
    if (adaSalah || !nominal.ok) return;
    onSimpan({ id: asli?.id, nama, kategori, nominal: nominal.nilai, frekuensi, hari, mulai, aktif });
    toast(t(edit ? "Tagihan rutin diubah: {nama}" : "Tagihan rutin ditambahkan: {nama}", { nama: nama.trim() }));
    onClose();
  };

  return (
    <Sheet
      open={!!awal}
      onClose={onClose}
      title={edit ? t("Ubah tagihan rutin") : t("Tambah tagihan rutin")}
      footer={<>
        {asli && <ConfirmButton className="dw-btn mr-auto" confirmLabel={t("Yakin hapus? Klik lagi")} onConfirm={() => { const batal = onHapus(asli.id); toast(t("Tagihan rutin {nama} dihapus", { nama: asli.nama }), "ok", batal); onClose(); }}>{t("Hapus")}</ConfirmButton>}
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")}</button>
      </>}
    >
      <p className="dw-faint -mt-2 text-[13px]">{t("Tagihan yang berulang, misalnya bayar kos, wifi, token listrik, atau iuran. Saat jatuh tempo, DormWise mengingatkan dan kamu tinggal menekan Sudah bayar.")}</p>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Nama tagihan")} err={coba ? err.nama : null} wide>
          <input className={INPUT} value={nama} maxLength={40} placeholder={t("Misalnya: Bayar kos, Wifi")} aria-invalid={coba && !!err.nama} onChange={(e) => setNama(e.target.value)} />
        </Field>
        <Field label={t("Kategori")}>
          <select className={INPUT} value={kategori} onChange={(e) => setKategori(e.target.value)}>
            {kategoriOpsi.map((k) => <option key={k} value={k}>{labelKategori(k)}</option>)}
          </select>
        </Field>
        <Field label={t("Nominal (Rp)")} err={coba ? err.nominal : null}>
          <input className={INPUT} inputMode="numeric" value={nominalT} placeholder="800000" aria-invalid={coba && !!err.nominal} onChange={(e) => setNominalT(e.target.value)} />
        </Field>
      </div>

      <Segmented<Rutin["frekuensi"]> label={t("Frekuensi")} items={[{ id: "bulanan", label: t("Tiap bulan") }, { id: "mingguan", label: t("Tiap minggu") }]} value={frekuensi} onChange={setFrekuensi} />

      <div className="grid gap-3.5 sm:grid-cols-2">
        {frekuensi === "bulanan" ? (
          <Field label={t("Tanggal jatuh tempo")} hint={tglBulan > 28 ? t("Di bulan yang lebih pendek, dipakai hari terakhirnya.") : undefined}>
            <select className={INPUT} value={tglBulan} onChange={(e) => setTglBulan(Number(e.target.value))}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{t("Tanggal {n}", { n })}</option>)}
            </select>
          </Field>
        ) : (
          <Field label={t("Hari jatuh tempo")}>
            <select className={INPUT} value={hariMinggu} onChange={(e) => setHariMinggu(Number(e.target.value))}>
              {Array.from({ length: 7 }, (_, i) => i).map((n) => <option key={n} value={n}>{namaHari(n)}</option>)}
            </select>
          </Field>
        )}
        <Field label={t("Mulai dihitung")} err={coba ? err.mulai : null} hint={t("Jadwal sebelum tanggal ini tidak ditagih.")}>
          <input className={INPUT} type="date" value={mulai} aria-invalid={coba && !!err.mulai} onChange={(e) => setMulai(e.target.value)} />
        </Field>
      </div>

      {edit && (
        <div className="flex items-center justify-between gap-3">
          <span className="grid">
            <span className="text-[13.5px] font-semibold">{t("Aktif")}</span>
            <span className="dw-faint text-[12.5px]">{t("Matikan sementara kalau tagihan ini sedang tidak dipakai.")}</span>
          </span>
          <Switch on={aktif} onChange={setAktif} label={t("Aktif")} />
        </div>
      )}
    </Sheet>
  );
}

/* ── tab "Rutin" di halaman Pengeluaran ─────────────────────────────────── */
export function RecurringStats({ data }: { data: DataDormWise }) {
  const aktif = data.rutin.filter((r) => r.aktif);
  const sisa = aktif.flatMap((r) => sisaBulanIni(r).map(() => r.nominal));
  const tempo = semuaJatuhTempo(aktif);
  return (
    <StatStrip items={[
      { label: t("Tagihan rutin aktif"), value: aktif.length, format: angka, meta: data.rutin.length > aktif.length ? t("{n} nonaktif", { n: data.rutin.length - aktif.length }) : t("semua aktif") },
      { label: t("Perkiraan per bulan"), value: aktif.reduce((s, r) => s + perkiraanBulanan(r), 0), format: rupiah, meta: t("dari semua tagihan aktif") },
      { label: t("Sisa bulan ini"), value: sisa.reduce((a, b) => a + b, 0), format: rupiah, meta: t("{n} tagihan lagi", { n: sisa.length }) },
      { label: t("Jatuh tempo"), value: tempo.reduce((s, x) => s + x.rutin.nominal, 0), format: rupiah, meta: t("{n} belum dicatat", { n: tempo.length }) },
    ]} />
  );
}

export function RecurringList({ data, onTambah, onUbah }: { data: DataDormWise; onTambah: () => void; onUbah: (r: Rutin) => void }) {
  const urut = [...data.rutin].sort((a, b) => Number(b.aktif) - Number(a.aktif) || a.nama.localeCompare(b.nama));
  return (
    <Land i={4} className="dw-pane overflow-hidden" label={t("Daftar tagihan rutin")}>
      {urut.length ? (
        <ul className="m-0 list-none p-0">
          {urut.map((r, i) => {
            const tempo = jatuhTempo(r);
            const lagi = berikutnya(r);
            return (
              <motion.li key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 10) * 0.035 + 0.1 }}>
                <button type="button" onClick={() => onUbah(r)} aria-label={`${r.nama}, ${labelJadwal(r)}, ${rupiah(r.nominal)}. ${t("Ubah.")}`}
                  className={`dw-row flex w-full items-center gap-3 border-b border-[var(--dw-line)] px-5 py-3 text-left text-[13.5px] max-sm:px-4 ${r.aktif ? "" : "opacity-60"}`}>
                  <Thumb nama={r.nama} kategori={r.kategori} size={30} radius={10} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{r.nama}</b>
                    <small className="dw-faint block truncate text-xs">{labelJadwal(r)} · {labelKategori(r.kategori)}</small>
                  </span>
                  <span className="grid justify-items-end gap-1">
                    <b className="whitespace-nowrap font-semibold">{rupiah(r.nominal)}</b>
                    {!r.aktif ? <span className="dw-badge">{t("Nonaktif")}</span>
                      : tempo.length ? <span className="dw-badge" data-s="waspada">{t("{n} jatuh tempo", { n: tempo.length })}</span>
                      : lagi ? <span className="dw-faint whitespace-nowrap text-xs">{t("Berikutnya {tanggal}", { tanggal: labelTanggal(lagi, false) })}</span> : null}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title={t("Belum ada tagihan rutin")}
          desc={t("Tambahkan tagihan yang berulang supaya DormWise mengingatkan saat jatuh tempo.")}
          action={<button type="button" className="dw-btn dw-btn-ink" onClick={onTambah}><Plus size={16} aria-hidden="true" />{t("Tambah tagihan rutin")}</button>}
        />
      )}
    </Land>
  );
}

/* ── kartu di Ringkasan ─────────────────────────────────────────────────── */
export function RecurringCard({ data, aksi, toast, onTambah, onAtur }: { data: DataDormWise; aksi: AksiDormWise; toast: ToastFn; onTambah: () => void; onAtur: () => void }) {
  const aktif = data.rutin.filter((r) => r.aktif);
  const tertua = tagihanTertua(aktif);
  const semua = semuaJatuhTempo(aktif);
  const sisa = aktif.flatMap((r) => sisaBulanIni(r).map((tanggal) => ({ rutin: r, tanggal }))).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const totalSisa = sisa.reduce((s, x) => s + x.rutin.nominal, 0);
  const p = data.pengaturan;
  const sisaAnggaran = statusAnggaran(totalDari(trxBulan(data.transaksi, hariIni().slice(0, 7))), p.anggaran).sisa;

  const catat = (item: { rutin: Rutin; tanggal: string }[]) => {
    aksi.selesaikanRutin(item.map((x) => ({ id: x.rutin.id, tanggal: x.tanggal })), true);
    const total = item.reduce((s, x) => s + x.rutin.nominal, 0);
    toast(item.length === 1
      ? t("Tercatat: {nama} · {uang}", { nama: item[0].rutin.nama, uang: rupiah(total) })
      : t("{n} tagihan rutin dicatat · {uang}", { n: item.length, uang: rupiah(total) }));
  };

  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Tagihan rutin")} <InfoDot text={t("Tagihan berulang yang sudah jatuh tempo, plus sisa tagihan sampai akhir bulan ini.")} /></h2>
        <div className="ml-auto flex gap-2">
          {data.rutin.length > 0 && <button type="button" className="dw-btn dw-btn-sm dw-btn-ghost" onClick={onAtur}>{t("Atur")}</button>}
          <button type="button" className="dw-btn dw-btn-sm" onClick={onTambah}><Repeat size={15} aria-hidden="true" />{t("Tambah")}</button>
        </div>
      </header>

      {!data.rutin.length ? (
        <p className="dw-muted py-4 text-[13.5px]">{t("Belum ada tagihan rutin. Tambahkan bayar kos, wifi, atau iuran supaya diingatkan saat jatuh tempo.")}</p>
      ) : (
        <div className="grid gap-4">
          {tertua.length > 0 ? (
            <section aria-label={t("Jatuh tempo")} className="grid gap-2">
              <ul className="m-0 grid list-none gap-2 p-0">
                {tertua.map((x) => {
                  const lagi = jatuhTempo(x.rutin).length - 1;
                  return (
                    <motion.li key={`${x.rutin.id}-${x.tanggal}`} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className="flex flex-wrap items-center gap-3 rounded-[16px] bg-[var(--dw-warn-soft)] px-3.5 py-2.5">
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-[13.5px] font-semibold">{x.rutin.nama} · {rupiah(x.rutin.nominal)}</b>
                        <small className="dw-muted block text-xs">
                          {t("Jatuh tempo {tanggal}", { tanggal: labelTanggal(x.tanggal, false) })}{lagi > 0 ? ` · ${t("+{n} jadwal lagi", { n: lagi })}` : ""}
                        </small>
                      </span>
                      <span className="flex gap-1.5">
                        <button type="button" className="dw-btn dw-btn-sm dw-btn-ghost" onClick={() => { aksi.selesaikanRutin([{ id: x.rutin.id, tanggal: x.tanggal }], false); toast(t("{nama} {tanggal} dilewati", { nama: x.rutin.nama, tanggal: labelTanggal(x.tanggal, false) })); }}>{t("Lewati")}</button>
                        <button type="button" className="dw-btn dw-btn-sm dw-btn-ink" onClick={() => catat([x])}>{t("Sudah bayar")}</button>
                      </span>
                    </motion.li>
                  );
                })}
              </ul>
              {semua.length > 1 && (
                <button type="button" className="dw-btn dw-btn-sm justify-self-start" onClick={() => catat(semua)}>
                  {t("Sudah bayar semua ({n}) · {uang}", { n: semua.length, uang: rupiah(semua.reduce((s, x) => s + x.rutin.nominal, 0)) })}
                </button>
              )}
            </section>
          ) : (
            <p className="dw-muted text-[13.5px]">{t("Tidak ada tagihan yang jatuh tempo. Semua sudah dicatat.")}</p>
          )}

          <section aria-label={t("Sisa bulan ini")} className="grid gap-2 border-t border-[var(--dw-line)] pt-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold">{t("Sisa tagihan bulan ini")}</h3>
              <b className="text-[13.5px]">{rupiah(totalSisa)}</b>
            </div>
            {sisa.length ? (
              <ul className="m-0 grid list-none gap-1 p-0 text-[13px]">
                {sisa.slice(0, 4).map((x) => (
                  <li key={`${x.rutin.id}-${x.tanggal}`} className="flex justify-between gap-3">
                    <span className="dw-muted truncate">{labelTanggal(x.tanggal, false)} · {x.rutin.nama}</span>
                    <span className="whitespace-nowrap">{rupiah(x.rutin.nominal)}</span>
                  </li>
                ))}
                {sisa.length > 4 && <li className="dw-faint text-[12.5px]">{t("… dan {n} lainnya", { n: sisa.length - 4 })}</li>}
              </ul>
            ) : (
              <p className="dw-faint text-[12.5px]">{t("Tidak ada tagihan lagi sampai akhir bulan.")}</p>
            )}
            {p.anggaran > 0 && totalSisa > 0 && (
              <p className="dw-banner" data-s={sisaAnggaran - totalSisa < 0 ? "lewat" : "info"}>
                {sisaAnggaran - totalSisa < 0
                  ? t("Sisa anggaran {sisa} tidak cukup untuk tagihan ini. Kurang {uang}.", { sisa: rupiah(sisaAnggaran), uang: rupiah(totalSisa - sisaAnggaran) })
                  : t("Setelah tagihan ini, sisa anggaran bulan ini tinggal {uang}.", { uang: rupiah(sisaAnggaran - totalSisa) })}
              </p>
            )}
          </section>

          <button type="button" onClick={onAtur} className="inline-flex min-h-9 items-center gap-1.5 justify-self-start text-[12.5px] font-semibold underline decoration-[var(--dw-line-2)] underline-offset-[3px] hover:decoration-current">
            {t("Lihat semua tagihan rutin")} <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
