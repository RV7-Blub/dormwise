import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { PiggyBank, Plus } from "lucide-react";
import { arusKas, cekTeks, hariIni, labelTanggal, persen, rupiah, tanggalValid, uraikanAngka, type DataDormWise, type TargetTabungan } from "@/lib/dormwise";
import { hitungTarget, kebutuhanBulanan, rataSisaUang, tenggatRealistis, type StatusTarget } from "@/lib/tabungan";
import { tambahHari } from "@/lib/rutin";
import { t } from "@/lib/i18n";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { ConfirmButton, EXPO, Field, INPUT, InfoDot, Segmented, Sheet, Switch } from "./primitives";
import type { ToastFn } from "./types";

const LABEL_STATUS: Record<StatusTarget, string> = {
  tercapai: "Tercapai", sesuai: "Sesuai jadwal", kurang: "Kurang cepat", lewat: "Tenggat lewat", bebas: "Tanpa tenggat", belum: "Menunggu setoran",
};
const BADGE: Partial<Record<StatusTarget, string>> = { tercapai: "aman", sesuai: "aman", kurang: "waspada", lewat: "lewat" };
const WARNA: Partial<Record<StatusTarget, string>> = { tercapai: "var(--dw-up)", kurang: "var(--dw-warn)", lewat: "var(--dw-down)" };

function Badge({ status }: { status: StatusTarget }) {
  return <span className="dw-badge" data-s={BADGE[status]}>{t(LABEL_STATUS[status])}</span>;
}

/** Satu kalimat ringkas tentang target: kebutuhan per bulan, tenggat lewat, atau perkiraan tercapai. */
function kalimatTarget(tg: TargetTabungan) {
  const h = hitungTarget(tg);
  if (h.tercapai) return t("Target tercapai. Selamat!");
  if (h.status === "lewat") return t("Tenggat {tanggal} sudah lewat, masih kurang {uang}.", { tanggal: labelTanggal(tg.tenggat), uang: rupiah(h.sisa) });
  if (h.perBulan !== null) return t("Perlu {uang}/bulan sampai {tanggal} · {n} hari lagi", { uang: rupiah(h.perBulan), tanggal: labelTanggal(tg.tenggat), n: h.hariTersisa ?? 0 });
  if (h.laju && h.perkiraan) return t("Dengan laju {uang}/bulan, tercapai sekitar {tanggal}", { uang: rupiah(h.laju), tanggal: labelTanggal(h.perkiraan) });
  return t("Belum ada setoran. Mulai sisihkan sedikit demi sedikit.");
}

/* ── form target baru / ubah, dengan kalkulator ─────────────────────────── */
function TargetSheet({ open, ubah, data, onClose, aksi, toast }: { open: boolean; ubah?: TargetTabungan; data: DataDormWise; onClose: () => void; aksi: AksiDormWise; toast: ToastFn }) {
  const enamBulan = tambahHari(hariIni(), 182);
  const [nama, setNama] = useState("");
  const [targetT, setTargetT] = useState("");
  const [pakaiTenggat, setPakaiTenggat] = useState(true);
  const [tenggat, setTenggat] = useState(enamBulan);
  const [awalT, setAwalT] = useState("");
  const [coba, setCoba] = useState(false);
  useEffect(() => {
    if (!open) return;
    setNama(ubah?.nama ?? "");
    setTargetT(ubah ? String(ubah.target) : "");
    setPakaiTenggat(ubah ? !!ubah.tenggat : true);
    setTenggat(ubah?.tenggat || enamBulan);
    setAwalT("");
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const target = uraikanAngka(targetT, { bolehNol: false });
  const awal = awalT.trim() ? uraikanAngka(awalT) : null;
  const err = {
    nama: cekTeks(nama),
    target: target.ok ? null : target.pesan,
    tenggat: !pakaiTenggat ? null : !tanggalValid(tenggat) ? t("Tanggal tidak valid") : tenggat <= hariIni() ? t("Tenggat harus setelah hari ini") : null,
    awal: awal && !awal.ok ? awal.pesan : null,
  };
  const adaSalah = Object.values(err).some(Boolean);

  /* kalkulator: target sementara dengan isian sekarang */
  const sudah = ubah ? hitungTarget(ubah).terkumpul : awal?.ok ? awal.nilai : 0;
  const maya: TargetTabungan | null = target.ok
    ? { id: "maya", nama, target: target.nilai, tenggat: pakaiTenggat && !err.tenggat ? tenggat : "", dibuat: hariIni(), setoran: ubah ? ubah.setoran : sudah ? [{ id: "x", tanggal: hariIni(), jumlah: sudah, catatan: "", awal: true }] : [] }
    : null;
  const h = maya ? hitungTarget(maya) : null;
  const rata = rataSisaUang(data);
  const lain = kebutuhanBulanan(data.tabungan.filter((x) => x.id !== ubah?.id));
  const tersedia = rata !== null ? rata - lain : null;

  const simpan = () => {
    setCoba(true);
    if (adaSalah || !target.ok) return;
    aksi.simpanTarget({ id: ubah?.id, nama, target: target.nilai, tenggat: pakaiTenggat ? tenggat : "" },
      !ubah && awal?.ok && awal.nilai > 0 ? { tanggal: hariIni(), jumlah: awal.nilai, catatan: t("Setoran awal") } : undefined);
    toast(t(ubah ? "Target diubah: {nama}" : "Target dibuat: {nama}", { nama: nama.trim() }));
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={ubah ? t("Ubah target tabungan") : t("Target tabungan baru")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")}</button>
      </>}>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Nama target")} err={coba ? err.nama : null} wide>
          <input className={INPUT} value={nama} maxLength={40} placeholder={t("Misalnya: Laptop baru, Dana darurat")} aria-invalid={coba && !!err.nama} onChange={(e) => setNama(e.target.value)} />
        </Field>
        <Field label={t("Nominal target (Rp)")} err={coba ? err.target : null} hint={target.ok ? rupiah(target.nilai) : undefined}>
          <input className={INPUT} inputMode="numeric" value={targetT} placeholder="6000000" aria-invalid={coba && !!err.target} onChange={(e) => setTargetT(e.target.value)} />
        </Field>
        {!ubah && (
          <Field label={t("Sudah terkumpul (opsional)")} err={coba ? err.awal : null} hint={t("Uang yang sudah ditabung sebelumnya. Tidak mengurangi Sisa uang bulan ini.")}>
            <input className={INPUT} inputMode="numeric" value={awalT} placeholder="0" aria-invalid={coba && !!err.awal} onChange={(e) => setAwalT(e.target.value)} />
          </Field>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="grid">
          <span className="text-[13.5px] font-semibold">{t("Pakai tenggat")}</span>
          <span className="dw-faint text-[12.5px]">{t("Dengan tenggat, DormWise menghitung berapa yang perlu ditabung tiap bulan.")}</span>
        </span>
        <Switch on={pakaiTenggat} onChange={setPakaiTenggat} label={t("Pakai tenggat")} />
      </div>
      {pakaiTenggat && (
        <Field label={t("Tenggat")} err={coba ? err.tenggat : null}>
          <input className={INPUT} type="date" value={tenggat} aria-invalid={!!err.tenggat} onChange={(e) => setTenggat(e.target.value)} />
        </Field>
      )}

      <section aria-label={t("Kalkulasi")} className="dw-well grid gap-2 rounded-[16px] p-4">
        <h3 className="text-[13.5px] font-semibold">{t("Kalkulasi")}</h3>
        {!h ? (
          <p className="dw-muted text-[13px]">{t("Isi nominal target untuk melihat hitungannya.")}</p>
        ) : h.tercapai ? (
          <p className="dw-muted text-[13px]">{t("Uang yang sudah terkumpul sudah memenuhi target ini.")}</p>
        ) : (
          <>
            {h.perBulan !== null ? (
              <dl className="m-0 grid grid-cols-3 gap-2 text-[13px]">
                {([[t("Per bulan"), h.perBulan], [t("Per minggu"), h.perMinggu ?? 0], [t("Per hari"), h.perHari ?? 0]] as const).map(([k, v]) => (
                  <div key={k} className="grid gap-0.5"><dt className="dw-faint text-[12px] font-semibold">{k}</dt><dd className="m-0 font-semibold">{rupiah(v)}</dd></div>
                ))}
              </dl>
            ) : null}
            <p className="dw-muted text-[13px]">
              {h.perBulan !== null
                ? t("Sisa {sisa} dalam {n} hari sampai {tanggal}.", { sisa: rupiah(h.sisa), n: h.hariTersisa ?? 0, tanggal: labelTanggal(tenggat) })
                : t("Sisa {sisa}. Tanpa tenggat, kamu bebas menabung kapan saja.", { sisa: rupiah(h.sisa) })}
            </p>
            {tersedia === null ? (
              <p className="dw-faint text-[12.5px]">{t("Belum cukup catatan pemasukan 3 bulan terakhir untuk menilai apakah target ini realistis.")}</p>
            ) : h.perBulan !== null ? (
              h.perBulan <= tersedia ? (
                <p className="dw-banner" data-s="aman">{t("Masuk akal: rata-rata sisa uangmu {rata}/bulan{lain}.", { rata: rupiah(rata ?? 0), lain: lain > 0 ? t(", setelah dikurangi target lain {uang}", { uang: rupiah(lain) }) : "" })}</p>
              ) : (
                <p className="dw-banner" data-s="waspada">
                  {t("Berat: lebih besar dari rata-rata sisa uangmu {rata}/bulan{lain}.", { rata: rupiah(rata ?? 0), lain: lain > 0 ? t(", setelah dikurangi target lain {uang}", { uang: rupiah(lain) }) : "" })}{" "}
                  {tersedia > 0 ? t("Tenggat yang realistis sekitar {tanggal}.", { tanggal: labelTanggal(tenggatRealistis(h.sisa, tersedia) ?? tenggat) }) : t("Coba kurangi pengeluaran atau tambah pemasukan dulu.")}
                </p>
              )
            ) : tersedia > 0 ? (
              <p className="dw-banner" data-s="info">{t("Kalau menyisihkan {rata}/bulan (rata-rata sisa uangmu), target tercapai sekitar {tanggal}.", { rata: rupiah(tersedia), tanggal: labelTanggal(tenggatRealistis(h.sisa, tersedia) ?? hariIni()) })}</p>
            ) : null}
          </>
        )}
      </section>
    </Sheet>
  );
}

/* ── setor / ambil ──────────────────────────────────────────────────────── */
function SetorSheet({ target, modeAwal, data, onClose, aksi, toast }: { target: TargetTabungan | null; modeAwal: "setor" | "ambil"; data: DataDormWise; onClose: () => void; aksi: AksiDormWise; toast: ToastFn }) {
  const [mode, setMode] = useState<"setor" | "ambil">("setor");
  const [jumlahT, setJumlahT] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());
  const [catatan, setCatatan] = useState("");
  const [coba, setCoba] = useState(false);
  useEffect(() => { if (target) { setMode(modeAwal); setJumlahT(""); setTanggal(hariIni()); setCatatan(""); setCoba(false); } }, [target?.id, modeAwal]); // eslint-disable-line react-hooks/exhaustive-deps

  const h = target ? hitungTarget(target) : null;
  const jumlah = uraikanAngka(jumlahT, { bolehNol: false });
  const saldo = arusKas(data, hariIni().slice(0, 7)).saldo;
  const err = {
    jumlah: !jumlah.ok ? jumlah.pesan : mode === "ambil" && h && jumlah.nilai > h.terkumpul ? t("Melebihi isi tabungan {uang}", { uang: rupiah(h.terkumpul) }) : null,
    tanggal: tanggalValid(tanggal) ? null : t("Tanggal tidak valid"),
    catatan: catatan.length > 60 ? t("Maksimal {n} karakter", { n: 60 }) : null,
  };
  const adaSalah = Object.values(err).some(Boolean);

  const simpan = () => {
    setCoba(true);
    if (!target || adaSalah || !jumlah.ok) return;
    aksi.setorTabungan(target.id, { tanggal, jumlah: mode === "setor" ? jumlah.nilai : -jumlah.nilai, catatan });
    toast(mode === "setor"
      ? t("Disetor {uang} ke {nama}", { uang: rupiah(jumlah.nilai), nama: target.nama })
      : t("Diambil {uang} dari {nama}", { uang: rupiah(jumlah.nilai), nama: target.nama }));
    if (mode === "setor" && h && h.terkumpul < target.target && h.terkumpul + jumlah.nilai >= target.target) toast(t("Target {nama} tercapai!", { nama: target.nama }));
    onClose();
  };

  const cepat: { label: string; nilai: number }[] = mode === "setor" && h ? [
    ...(h.perBulan ? [{ label: t("Target bulanan {uang}", { uang: rupiah(Math.ceil(h.perBulan / 1000) * 1000) }), nilai: Math.ceil(h.perBulan / 1000) * 1000 }] : []),
    ...(saldo > 0 ? [{ label: t("Semua sisa uang {uang}", { uang: rupiah(saldo) }), nilai: saldo }] : []),
    ...(h.sisa > 0 ? [{ label: t("Lunasi sisa {uang}", { uang: rupiah(h.sisa) }), nilai: h.sisa }] : []),
  ] : [];

  return (
    <Sheet open={!!target} onClose={onClose} title={target ? t("Tabungan {nama}", { nama: target.nama }) : ""}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{mode === "setor" ? t("Setor") : t("Ambil")} {jumlah.ok ? rupiah(jumlah.nilai) : ""}</button>
      </>}>
      <Segmented<"setor" | "ambil"> label={t("Jenis")} items={[{ id: "setor", label: t("Setor") }, { id: "ambil", label: t("Ambil") }]} value={mode} onChange={(m) => { setMode(m); setCoba(false); }} />
      {h && <p className="dw-faint -mt-2 text-[13px]">{t("Terkumpul {uang} dari {target} ({persen}).", { uang: rupiah(h.terkumpul), target: rupiah(target?.target ?? 0), persen: persen(Math.min(1, h.rasio)) })}</p>}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Jumlah (Rp)")} err={coba ? err.jumlah : null}>
          <input className={INPUT} inputMode="numeric" value={jumlahT} placeholder="250000" aria-invalid={coba && !!err.jumlah} onChange={(e) => setJumlahT(e.target.value)} />
        </Field>
        <Field label={t("Tanggal")} err={coba ? err.tanggal : null}>
          <input className={INPUT} type="date" value={tanggal} aria-invalid={coba && !!err.tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label={t("Catatan (opsional)")} err={coba ? err.catatan : null} wide>
          <input className={INPUT} value={catatan} maxLength={60} onChange={(e) => setCatatan(e.target.value)} />
        </Field>
      </div>
      {cepat.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {cepat.map((c) => <button key={c.label} type="button" className="dw-btn dw-btn-sm" onClick={() => setJumlahT(String(c.nilai))}>{c.label}</button>)}
        </div>
      )}
      {mode === "setor" && jumlah.ok && (
        <p className="dw-banner" data-s={saldo - jumlah.nilai < 0 ? "waspada" : "info"}>
          {saldo - jumlah.nilai < 0
            ? t("Setoran ini lebih besar dari sisa uang bulan ini ({uang}). Tidak apa-apa kalau uangnya dari bulan lalu.", { uang: rupiah(saldo) })
            : t("Sisa uang bulan ini jadi {uang} setelah disetor.", { uang: rupiah(saldo - jumlah.nilai) })}
        </p>
      )}
    </Sheet>
  );
}

/* ── detail target ──────────────────────────────────────────────────────── */
function DetailSheet({ target, onClose, onSetor, onUbah, aksi, toast }: {
  target: TargetTabungan | null; onClose: () => void; onSetor: (mode: "setor" | "ambil") => void; onUbah: () => void; aksi: AksiDormWise; toast: ToastFn;
}) {
  const h = target ? hitungTarget(target) : null;
  const riwayat = target ? [...target.setoran].sort((a, b) => b.tanggal.localeCompare(a.tanggal)) : [];
  const selisih = h && h.perBulan !== null && h.laju !== null ? h.perBulan - h.laju : 0;
  return (
    <Sheet open={!!target} onClose={onClose} wide title={target?.nama ?? ""}
      footer={target && <>
        <ConfirmButton className="dw-btn mr-auto" confirmLabel={t("Yakin hapus? Klik lagi")} onConfirm={() => { const batal = aksi.hapusTarget(target.id); toast(t("Target {nama} dihapus", { nama: target.nama }), "ok", batal); onClose(); }}>{t("Hapus")}</ConfirmButton>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onUbah}>{t("Ubah")}</button>
        <button type="button" className="dw-btn" disabled={!h?.terkumpul} onClick={() => onSetor("ambil")}>{t("Ambil")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={() => onSetor("setor")}>{t("Setor")}</button>
      </>}>
      {target && h && (
        <>
          <div className="grid gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <b className="text-[22px] font-semibold tracking-[-0.02em]">{rupiah(h.terkumpul)} <span className="dw-faint text-[14px] font-medium">/ {rupiah(target.target)}</span></b>
              <Badge status={h.status} />
            </div>
            <div className="relative h-3 overflow-hidden rounded-full bg-[var(--dw-line)]" aria-hidden="true">
              <motion.span className="absolute inset-y-0 left-0 rounded-full" style={{ background: WARNA[h.status] ?? "var(--dw-c1)" }} initial={{ width: 0 }} animate={{ width: `${Math.min(1, h.rasio) * 100}%` }} transition={{ duration: 0.9, ease: EXPO }} />
            </div>
            <p className="dw-muted text-[13px]">{kalimatTarget(target)}</p>
          </div>

          <section aria-label={t("Kalkulasi")} className="grid gap-2">
            <h3 className="text-[13.5px] font-semibold">{t("Kalkulasi")}</h3>
            <dl className="m-0 grid gap-x-6 sm:grid-cols-2">
              {([
                [t("Sisa yang perlu dikumpulkan"), rupiah(h.sisa)],
                [t("Progres"), persen(Math.min(1, h.rasio))],
                [t("Tenggat"), target.tenggat ? labelTanggal(target.tenggat) : t("Tanpa tenggat")],
                [t("Hari tersisa"), h.hariTersisa === null ? "—" : h.hariTersisa < 0 ? t("lewat {n} hari", { n: -h.hariTersisa }) : t("{n} hari", { n: h.hariTersisa })],
                [t("Perlu per bulan"), h.perBulan !== null ? rupiah(h.perBulan) : "—"],
                [t("Perlu per minggu / hari"), h.perMinggu !== null ? `${rupiah(h.perMinggu)} / ${rupiah(h.perHari ?? 0)}` : "—"],
                [t("Laju setoranmu"), h.laju !== null ? t("{uang}/bulan", { uang: rupiah(h.laju) }) : "—"],
                [t("Perkiraan tercapai"), h.tercapai ? t("Sudah tercapai") : h.perkiraan ? labelTanggal(h.perkiraan) : "—"],
              ] as const).map(([k, v]) => (
                <div key={k} className="grid gap-0.5 border-t border-[var(--dw-line)] py-2.5">
                  <dt className="dw-faint text-[12px] font-semibold">{k}</dt>
                  <dd className="m-0 text-[14px] font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            {h.status === "sesuai" && h.perkiraan && <p className="dw-banner" data-s="aman">{t("Dengan laju sekarang, target tercapai sekitar {tanggal}, sebelum tenggat.", { tanggal: labelTanggal(h.perkiraan) })}</p>}
            {h.status === "kurang" && (
              <p className="dw-banner" data-s="waspada">
                {h.perkiraan ? t("Dengan laju sekarang, target baru tercapai sekitar {tanggal}.", { tanggal: labelTanggal(h.perkiraan) }) : ""}{" "}
                {selisih > 0 ? t("Tambah sekitar {uang}/bulan supaya tepat waktu.", { uang: rupiah(selisih) }) : ""}
              </p>
            )}
          </section>

          <section aria-label={t("Riwayat setoran")} className="grid gap-2">
            <h3 className="text-[13.5px] font-semibold">{t("Riwayat setoran")} <span className="dw-faint font-medium">· {riwayat.length}</span></h3>
            {riwayat.length ? (
              <ul className="m-0 grid list-none p-0">
                {riwayat.map((x) => (
                  <li key={x.id} className="flex items-center gap-3 border-b border-[var(--dw-line)] py-2 text-[13.5px] last:border-b-0">
                    <span className="min-w-0 flex-1">
                      <b className="block font-semibold" style={{ color: x.jumlah < 0 ? "var(--dw-down)" : "var(--dw-up)" }}>{x.jumlah < 0 ? "−" : "+"}{rupiah(Math.abs(x.jumlah))}</b>
                      <small className="dw-faint block truncate text-xs">{labelTanggal(x.tanggal)}{x.catatan ? ` · ${x.catatan}` : ""}{x.awal ? ` · ${t("tidak mengurangi arus kas")}` : ""}</small>
                    </span>
                    <ConfirmButton className="dw-btn dw-btn-sm dw-btn-ghost" confirmLabel={t("Hapus? Klik lagi")} onConfirm={() => { const batal = aksi.hapusSetoran(target.id, x.id); toast(t("Setoran dihapus"), "ok", batal); }}>{t("Hapus")}</ConfirmButton>
                  </li>
                ))}
              </ul>
            ) : <p className="dw-faint text-[13px]">{t("Belum ada setoran.")}</p>}
          </section>
        </>
      )}
    </Sheet>
  );
}

/* ── kartu di Ringkasan ─────────────────────────────────────────────────── */
export function SavingsCard({ data, aksi, toast }: { data: DataDormWise; aksi: AksiDormWise; toast: ToastFn }) {
  const [form, setForm] = useState<{ ubah?: string } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [setor, setSetor] = useState<{ id: string; mode: "setor" | "ambil" } | null>(null);
  const daftar = [...data.tabungan].sort((a, b) => Number(hitungTarget(a).tercapai) - Number(hitungTarget(b).tercapai) || (a.tenggat || "9999").localeCompare(b.tenggat || "9999"));
  const total = data.tabungan.reduce((s, tg) => s + hitungTarget(tg).terkumpul, 0);
  const bulanIni = data.tabungan.reduce((s, tg) => s + hitungTarget(tg).bulanIni, 0);
  const butuh = kebutuhanBulanan(data.tabungan);
  const cari = (id: string | null | undefined) => (id ? data.tabungan.find((tg) => tg.id === id) ?? null : null);

  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Target tabungan")} <InfoDot text={t("Setoran ke tabungan mengurangi Sisa uang di Arus kas. Kalkulasi memakai laju setoranmu dan rata-rata sisa uang 3 bulan terakhir.")} /></h2>
        {data.tabungan.length > 0 && (
          <span className="dw-faint text-[12.5px]">{t("Total {uang} · bulan ini {bulan}{butuh}", { uang: rupiah(total), bulan: rupiah(bulanIni), butuh: butuh > 0 ? t(" · perlu {uang}/bulan", { uang: rupiah(butuh) }) : "" })}</span>
        )}
        <button type="button" className="dw-btn dw-btn-sm ml-auto" onClick={() => setForm({})}><PiggyBank size={15} aria-hidden="true" />{t("Target baru")}</button>
      </header>

      {!daftar.length ? (
        <p className="dw-muted text-[13.5px]">{t("Belum ada target. Buat target, misalnya laptop baru atau dana darurat, lalu DormWise menghitung berapa yang perlu ditabung tiap bulan.")}</p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 @min-[700px]:grid-cols-2">
          {daftar.map((tg, i) => {
            const h = hitungTarget(tg);
            return (
              <motion.li key={tg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 * i }} className="dw-well grid gap-2 rounded-[18px] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <button type="button" className="min-w-0 text-left" onClick={() => setDetail(tg.id)}>
                    <b className="block truncate text-[14px] font-semibold underline decoration-transparent underline-offset-[3px] hover:decoration-[var(--dw-line-2)]">{tg.nama}</b>
                    <span className="dw-faint text-[12.5px]">{rupiah(h.terkumpul)} / {rupiah(tg.target)} · {persen(Math.min(1, h.rasio))}</span>
                  </button>
                  <Badge status={h.status} />
                </div>
                <div className="relative h-2.5 overflow-hidden rounded-full bg-[var(--dw-line)]" role="img" aria-label={t("{nama}: {persen} terkumpul", { nama: tg.nama, persen: persen(Math.min(1, h.rasio)) })}>
                  <motion.span className="absolute inset-y-0 left-0 rounded-full" style={{ background: WARNA[h.status] ?? "var(--dw-c1)" }} initial={{ width: 0 }} animate={{ width: `${Math.min(1, h.rasio) * 100}%` }} transition={{ duration: 0.9, ease: EXPO, delay: 0.05 * i }} />
                </div>
                <p className="dw-muted text-[12.5px]">{kalimatTarget(tg)}</p>
                <div className="flex gap-1.5">
                  <button type="button" className="dw-btn dw-btn-sm dw-btn-ghost" onClick={() => setDetail(tg.id)}>{t("Detail")}</button>
                  {!h.tercapai && <button type="button" className="dw-btn dw-btn-sm dw-btn-ink" onClick={() => setSetor({ id: tg.id, mode: "setor" })}><Plus size={14} aria-hidden="true" />{t("Setor")}</button>}
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      <TargetSheet open={!!form} ubah={cari(form?.ubah) ?? undefined} data={data} onClose={() => setForm(null)} aksi={aksi} toast={toast} />
      <DetailSheet target={cari(detail)} onClose={() => setDetail(null)} aksi={aksi} toast={toast}
        onSetor={(mode) => { const id = detail; setDetail(null); if (id) setSetor({ id, mode }); }}
        onUbah={() => { const id = detail; setDetail(null); setForm({ ubah: id ?? undefined }); }} />
      <SetorSheet target={cari(setor?.id)} modeAwal={setor?.mode ?? "setor"} data={data} onClose={() => setSetor(null)} aksi={aksi} toast={toast} />
    </>
  );
}
