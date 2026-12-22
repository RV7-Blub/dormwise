import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { HandCoins, Users } from "lucide-react";
import { arusKas, cekTeks, hariIni, KATEGORI_LAIN, labelKategori, labelTanggal, rupiah, tanggalValid, uraikanAngka, type DataDormWise, type Utang } from "@/lib/dormwise";
import { bagiRata, hitungUtang, totalSisa, uraikanNama, urutUtang } from "@/lib/utang";
import { tambahHari } from "@/lib/rutin";
import { t } from "@/lib/i18n";
import type { AksiDormWise } from "@/hooks/use-dormwise";
import { ConfirmButton, EXPO, Field, INPUT, InfoDot, Segmented, Sheet, Switch } from "./primitives";
import type { ToastFn } from "./types";

type Mode = Utang["arah"] | "patungan";
const MAKS_NAMA = 24;

function Badge({ u }: { u: Utang }) {
  const h = hitungUtang(u);
  if (h.lunas) return <span className="dw-badge" data-s="aman">{t("Lunas")}</span>;
  if (h.hariTersisa !== null && h.hariTersisa < 0) return <span className="dw-badge" data-s="lewat">{t("lewat {n} hari", { n: -h.hariTersisa })}</span>;
  if (h.hariTersisa === 0) return <span className="dw-badge" data-s="waspada">{t("Hari ini")}</span>;
  if (h.hariTersisa !== null) return <span className="dw-badge">{t("{n} hari lagi", { n: h.hariTersisa })}</span>;
  return null;
}

const labelArah = (u: Utang) => (u.arah === "utang" ? t("Kamu utang ke {nama}", { nama: u.nama }) : t("{nama} utang ke kamu", { nama: u.nama }));
const cekKet = (s: string) => (s.length > 60 ? t("Maksimal {n} karakter", { n: 60 }) : /[\t\n]/.test(s) ? t("Tidak boleh berisi TAB") : null);

function PilihKategori({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field label={t("Kategori")}>
      <select className={INPUT} value={value} onChange={(e) => onChange(e.target.value)}>
        {KATEGORI_LAIN.map((k) => <option key={k} value={k}>{labelKategori(k)}</option>)}
      </select>
    </Field>
  );
}

/* ── form: utang, piutang, atau patungan ────────────────────────────────── */
function UtangSheet({ modeAwal, ubah, onClose, aksi, toast }: { modeAwal: Mode | null; ubah?: Utang; onClose: () => void; aksi: AksiDormWise; toast: ToastFn }) {
  const [mode, setMode] = useState<Mode>("piutang");
  const [nama, setNama] = useState("");
  const [jumlahT, setJumlahT] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());
  const [ket, setKet] = useState("");
  const [pakaiTenggat, setPakaiTenggat] = useState(false);
  const [tenggat, setTenggat] = useState("");
  const [jadiKeluar, setJadiKeluar] = useState(false);
  const [kategori, setKategori] = useState(KATEGORI_LAIN[0]);
  const [coba, setCoba] = useState(false);
  useEffect(() => {
    if (!modeAwal) return;
    setMode(ubah?.arah ?? modeAwal);
    setNama(ubah?.nama ?? "");
    setJumlahT(ubah ? String(ubah.jumlah) : "");
    setTanggal(ubah?.tanggal ?? hariIni());
    setKet(ubah?.keterangan ?? "");
    setPakaiTenggat(!!ubah?.tenggat);
    setTenggat(ubah?.tenggat || tambahHari(hariIni(), 7));
    setJadiKeluar(false);
    setKategori(modeAwal === "patungan" ? "Lainnya" : KATEGORI_LAIN[0]);
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeAwal]);

  const patungan = mode === "patungan";
  const jumlah = uraikanAngka(jumlahT, { bolehNol: false });
  const teman = uraikanNama(nama);
  const kembar = teman.find((n, i) => teman.findIndex((m) => m.toLowerCase() === n.toLowerCase()) !== i);
  const orang = teman.length + 1;
  const dibayar = ubah ? hitungUtang(ubah).dibayar : 0;
  const err = {
    nama: patungan
      ? !teman.length ? t("Wajib diisi") : kembar ? t("Nama {nama} tertulis dua kali", { nama: kembar }) : teman.map((n) => cekTeks(n, MAKS_NAMA)).find(Boolean) ?? null
      : cekTeks(nama, MAKS_NAMA),
    jumlah: !jumlah.ok ? jumlah.pesan
      : patungan && jumlah.nilai < orang ? t("Terlalu kecil untuk dibagi {n} orang", { n: orang })
      : jumlah.nilai < dibayar ? t("Tidak boleh kurang dari yang sudah dibayar {uang}", { uang: rupiah(dibayar) }) : null,
    tanggal: tanggalValid(tanggal) ? null : t("Tanggal tidak valid"),
    tenggat: !pakaiTenggat ? null : !tanggalValid(tenggat) ? t("Tanggal tidak valid") : tenggat < tanggal ? t("Tenggat tidak boleh sebelum tanggal catatan") : null,
    ket: patungan ? cekTeks(ket) : cekKet(ket),
  };
  const adaSalah = Object.values(err).some(Boolean);
  const bagian = patungan && jumlah.ok && teman.length && jumlah.nilai >= orang ? bagiRata(jumlah.nilai, orang) : null;

  const simpan = () => {
    setCoba(true);
    if (adaSalah || !jumlah.ok) return;
    const batas = pakaiTenggat ? tenggat : "";
    if (patungan) {
      aksi.catatPatungan({ nama: ket, total: jumlah.nilai, kategori, tanggal, tenggat: batas, teman });
      toast(t("Patungan {nama} dicatat, dibagi {n} orang", { nama: ket.trim(), n: orang }));
    } else {
      aksi.simpanUtang({ id: ubah?.id, arah: mode, nama, jumlah: jumlah.nilai, tanggal, tenggat: batas, keterangan: ket },
        !ubah && mode === "utang" && jadiKeluar ? kategori : undefined);
      toast(t(ubah ? "Catatan {nama} diubah" : "Catatan {nama} disimpan", { nama: nama.trim() }));
    }
    onClose();
  };

  return (
    <Sheet open={!!modeAwal} onClose={onClose} title={ubah ? t("Ubah catatan") : patungan ? t("Patungan baru") : t("Catat utang-piutang")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")}</button>
      </>}>
      {!ubah && (
        <Segmented<Mode> label={t("Jenis")} value={mode} onChange={(m) => { setMode(m); setCoba(false); }}
          items={[{ id: "piutang", label: t("Teman utang") }, { id: "utang", label: t("Aku utang") }, { id: "patungan", label: t("Patungan") }]} />
      )}
      <p className="dw-faint -mt-1 text-[13px]">
        {patungan ? t("Kamu yang bayar dulu. Bagianmu masuk Pengeluaran, bagian teman jadi piutang.")
          : mode === "utang" ? t("Uang temanmu yang harus kamu kembalikan.") : t("Uangmu yang dipinjam atau ditalangi, belum kembali.")}
      </p>
      <div className="grid gap-3.5 sm:grid-cols-2">
        {patungan && (
          <Field label={t("Patungan untuk apa")} err={coba ? err.ket : null} wide>
            <input className={INPUT} value={ket} maxLength={40} placeholder={t("Misalnya: Galon, Pizza")} aria-invalid={coba && !!err.ket} onChange={(e) => setKet(e.target.value)} />
          </Field>
        )}
        <Field label={patungan ? t("Nama teman, pisahkan dengan koma") : t("Nama teman")} err={coba ? err.nama : null} wide={patungan}
          hint={patungan && teman.length ? t("Dibagi {n} orang, termasuk kamu", { n: orang }) : undefined}>
          <input className={INPUT} value={nama} maxLength={patungan ? 400 : MAKS_NAMA} placeholder={patungan ? "Dimas, Sari" : "Dimas"} aria-invalid={coba && !!err.nama} onChange={(e) => setNama(e.target.value)} />
        </Field>
        <Field label={patungan ? t("Total yang kamu bayar (Rp)") : t("Jumlah (Rp)")} err={coba ? err.jumlah : null} hint={jumlah.ok ? rupiah(jumlah.nilai) : undefined}>
          <input className={INPUT} inputMode="numeric" value={jumlahT} placeholder={patungan ? "21000" : "50000"} aria-invalid={coba && !!err.jumlah} onChange={(e) => setJumlahT(e.target.value)} />
        </Field>
        <Field label={t("Tanggal")} err={coba ? err.tanggal : null}>
          <input className={INPUT} type="date" value={tanggal} aria-invalid={coba && !!err.tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        {patungan ? <PilihKategori value={kategori} onChange={setKategori} /> : (
          <Field label={t("Keterangan (opsional)")} err={coba ? err.ket : null}>
            <input className={INPUT} value={ket} maxLength={60} placeholder={t("Misalnya: makan siang")} onChange={(e) => setKet(e.target.value)} />
          </Field>
        )}
      </div>

      {!ubah && mode === "utang" && (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="grid">
              <span className="text-[13.5px] font-semibold">{t("Catat juga sebagai pengeluaran")}</span>
              <span className="dw-faint text-[12.5px]">{t("Nyalakan kalau temanmu membayari sesuatu, misalnya makan. Biarkan mati kalau kamu pinjam uang tunai.")}</span>
            </span>
            <Switch on={jadiKeluar} onChange={setJadiKeluar} label={t("Catat juga sebagai pengeluaran")} />
          </div>
          {jadiKeluar && <PilihKategori value={kategori} onChange={setKategori} />}
        </>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="grid">
          <span className="text-[13.5px] font-semibold">{t("Pakai tenggat")}</span>
          <span className="dw-faint text-[12.5px]">{t("Lonceng mengingatkan kalau tenggatnya sudah tiba.")}</span>
        </span>
        <Switch on={pakaiTenggat} onChange={setPakaiTenggat} label={t("Pakai tenggat")} />
      </div>
      {pakaiTenggat && (
        <Field label={t("Tenggat")} err={coba ? err.tenggat : null}>
          <input className={INPUT} type="date" value={tenggat} aria-invalid={coba && !!err.tenggat} onChange={(e) => setTenggat(e.target.value)} />
        </Field>
      )}

      {patungan && (
        <section aria-label={t("Pembagian")} className="dw-well grid gap-2 rounded-[16px] p-4">
          <h3 className="text-[13.5px] font-semibold">{t("Pembagian")}</h3>
          {!bagian ? <p className="dw-muted text-[13px]">{t("Isi total dan nama teman untuk melihat pembagiannya.")}</p> : (
            <>
              <dl className="m-0 grid grid-cols-2 gap-2 text-[13px]">
                <div className="grid gap-0.5"><dt className="dw-faint text-[12px] font-semibold">{t("Bagianmu")}</dt><dd className="m-0 font-semibold">{rupiah(bagian.aku)}</dd></div>
                <div className="grid gap-0.5"><dt className="dw-faint text-[12px] font-semibold">{t("Tiap teman")}</dt><dd className="m-0 font-semibold">{rupiah(bagian.teman)}</dd></div>
              </dl>
              {bagian.aku !== bagian.teman && <p className="dw-faint text-[12.5px]">{t("Selisih pembulatan {uang} masuk ke bagianmu.", { uang: rupiah(bagian.aku - bagian.teman) })}</p>}
            </>
          )}
        </section>
      )}
    </Sheet>
  );
}

/* ── bayar / cicil ──────────────────────────────────────────────────────── */
function BayarSheet({ utang, data, onClose, aksi, toast }: { utang: Utang | null; data: DataDormWise; onClose: () => void; aksi: AksiDormWise; toast: ToastFn }) {
  const [jumlahT, setJumlahT] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());
  const [catatan, setCatatan] = useState("");
  const [coba, setCoba] = useState(false);
  useEffect(() => { if (utang) { setJumlahT(""); setTanggal(hariIni()); setCatatan(""); setCoba(false); } }, [utang?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const sisa = utang ? hitungUtang(utang).sisa : 0;
  const jumlah = uraikanAngka(jumlahT, { bolehNol: false });
  const err = {
    jumlah: !jumlah.ok ? jumlah.pesan : jumlah.nilai > sisa ? t("Melebihi sisa {uang}", { uang: rupiah(sisa) }) : null,
    tanggal: !tanggalValid(tanggal) ? t("Tanggal tidak valid") : utang && tanggal < utang.tanggal ? t("Tidak boleh sebelum {tanggal}", { tanggal: labelTanggal(utang.tanggal) }) : null,
    catatan: cekKet(catatan),
  };
  const kas = arusKas(data, hariIni().slice(0, 7));
  const saldoBaru = utang && jumlah.ok ? kas.saldo + (utang.arah === "utang" ? -jumlah.nilai : jumlah.nilai) : null;

  const simpan = () => {
    setCoba(true);
    if (!utang || !jumlah.ok || Object.values(err).some(Boolean)) return;
    aksi.bayarUtang(utang.id, { tanggal, jumlah: jumlah.nilai, catatan });
    toast(jumlah.nilai === sisa ? t("Lunas: {nama}", { nama: utang.nama }) : t("Dicatat {uang}, sisa {sisa}", { uang: rupiah(jumlah.nilai), sisa: rupiah(sisa - jumlah.nilai) }));
    onClose();
  };

  return (
    <Sheet open={!!utang} onClose={onClose} title={utang ? (utang.arah === "utang" ? t("Bayar ke {nama}", { nama: utang.nama }) : t("Terima dari {nama}", { nama: utang.nama })) : ""}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")} {jumlah.ok ? rupiah(jumlah.nilai) : ""}</button>
      </>}>
      <p className="dw-faint text-[13px]">{t("Sisa {uang}", { uang: rupiah(sisa) })}</p>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Jumlah (Rp)")} err={coba ? err.jumlah : null}>
          <input className={INPUT} inputMode="numeric" value={jumlahT} placeholder={String(sisa)} aria-invalid={coba && !!err.jumlah} onChange={(e) => setJumlahT(e.target.value)} />
        </Field>
        <Field label={t("Tanggal")} err={coba ? err.tanggal : null}>
          <input className={INPUT} type="date" value={tanggal} aria-invalid={coba && !!err.tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label={t("Catatan (opsional)")} err={coba ? err.catatan : null} wide>
          <input className={INPUT} value={catatan} maxLength={60} onChange={(e) => setCatatan(e.target.value)} />
        </Field>
      </div>
      <div><button type="button" className="dw-btn dw-btn-sm" onClick={() => setJumlahT(String(sisa))}>{t("Lunasi sisa {uang}", { uang: rupiah(sisa) })}</button></div>
      {saldoBaru !== null && kas.masuk > 0 && !Object.values(err).some(Boolean) && tanggal.startsWith(hariIni().slice(0, 7)) && (
        <p className="dw-banner" data-s={saldoBaru < 0 ? "waspada" : "info"}>{t("Sisa uang bulan ini jadi {uang}.", { uang: rupiah(saldoBaru) })}</p>
      )}
    </Sheet>
  );
}

/* ── detail ─────────────────────────────────────────────────────────────── */
function DetailSheet({ utang, onClose, onBayar, onUbah, aksi, toast }: { utang: Utang | null; onClose: () => void; onBayar: () => void; onUbah: () => void; aksi: AksiDormWise; toast: ToastFn }) {
  const h = utang ? hitungUtang(utang) : null;
  const riwayat = utang ? [...utang.bayar].sort((a, b) => b.tanggal.localeCompare(a.tanggal)) : [];
  return (
    <Sheet open={!!utang} onClose={onClose} title={utang ? labelArah(utang) : ""}
      footer={utang && <>
        <ConfirmButton className="dw-btn mr-auto" confirmLabel={t("Yakin hapus? Klik lagi")} onConfirm={() => { const batal = aksi.hapusUtang(utang.id); toast(t("Catatan {nama} dihapus", { nama: utang.nama }), "ok", batal); onClose(); }}>{t("Hapus")}</ConfirmButton>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onUbah}>{t("Ubah")}</button>
        {!h?.lunas && <button type="button" className="dw-btn dw-btn-ink" onClick={onBayar}>{t("Bayar / cicil")}</button>}
      </>}>
      {utang && h && (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <b className="text-[22px] font-semibold tracking-[-0.02em]">{rupiah(h.sisa)} <span className="dw-faint text-[14px] font-medium">/ {rupiah(utang.jumlah)}</span></b>
            <Badge u={utang} />
          </div>
          <dl className="m-0 grid gap-x-6 sm:grid-cols-2">
            {([
              [t("Sudah dibayar"), rupiah(h.dibayar)],
              [t("Tanggal"), labelTanggal(utang.tanggal)],
              [t("Tenggat"), utang.tenggat ? labelTanggal(utang.tenggat) : t("Tanpa tenggat")],
              [t("Keterangan"), utang.keterangan || "—"],
            ] as const).map(([k, v]) => (
              <div key={k} className="grid min-w-0 gap-0.5 border-t border-[var(--dw-line)] py-2.5">
                <dt className="dw-faint text-[12px] font-semibold">{k}</dt>
                <dd className="m-0 text-[14px] font-semibold [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>
          <section aria-label={t("Riwayat pembayaran")} className="grid gap-2">
            <h3 className="text-[13.5px] font-semibold">{t("Riwayat pembayaran")} <span className="dw-faint font-medium">· {riwayat.length}</span></h3>
            {riwayat.length ? (
              <ul className="m-0 grid list-none p-0">
                {riwayat.map((x) => (
                  <li key={x.id} className="flex items-center gap-3 border-b border-[var(--dw-line)] py-2 text-[13.5px] last:border-b-0">
                    <span className="min-w-0 flex-1">
                      <b className="block font-semibold">{rupiah(x.jumlah)}</b>
                      <small className="dw-faint block truncate text-xs">{labelTanggal(x.tanggal)}{x.catatan ? ` · ${x.catatan}` : ""}</small>
                    </span>
                    <ConfirmButton className="dw-btn dw-btn-sm dw-btn-ghost" confirmLabel={t("Hapus? Klik lagi")} onConfirm={() => { const batal = aksi.hapusBayar(utang.id, x.id); toast(t("Pembayaran dihapus"), "ok", batal); }}>{t("Hapus")}</ConfirmButton>
                  </li>
                ))}
              </ul>
            ) : <p className="dw-faint text-[13px]">{t("Belum ada pembayaran.")}</p>}
          </section>
        </>
      )}
    </Sheet>
  );
}

/* ── kartu di Ringkasan ─────────────────────────────────────────────────── */
export function DebtCard({ data, aksi, toast }: { data: DataDormWise; aksi: AksiDormWise; toast: ToastFn }) {
  const [form, setForm] = useState<{ mode: Mode; ubah?: string } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [bayar, setBayar] = useState<string | null>(null);
  const [semua, setSemua] = useState(false);
  const urut = urutUtang(data.utang);
  const lunas = urut.filter((u) => hitungUtang(u).lunas).length;
  const daftar = semua ? urut : urut.slice(0, urut.length - lunas);
  const cari = (id: string | null | undefined) => (id ? data.utang.find((u) => u.id === id) ?? null : null);

  const lunasi = (u: Utang) => {
    aksi.bayarUtang(u.id, { tanggal: hariIni() < u.tanggal ? u.tanggal : hariIni(), jumlah: hitungUtang(u).sisa, catatan: "" });
    toast(t("Lunas: {nama}", { nama: u.nama }));
  };

  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">{t("Utang & patungan")} <InfoDot text={t("Uang yang kamu talangi mengurangi Sisa uang di Arus kas sampai teman membayar. Uang pinjaman menambahnya sampai kamu kembalikan. Pembayaran utang tidak dihitung sebagai pengeluaran.")} /></h2>
        <div className="ml-auto flex gap-2">
          <button type="button" className="dw-btn dw-btn-sm" onClick={() => setForm({ mode: "patungan" })}><Users size={15} aria-hidden="true" />{t("Patungan")}</button>
          <button type="button" className="dw-btn dw-btn-sm" onClick={() => setForm({ mode: "piutang" })}><HandCoins size={15} aria-hidden="true" />{t("Catat utang")}</button>
        </div>
      </header>

      {!data.utang.length ? (
        <p className="dw-muted text-[13.5px]">{t("Belum ada catatan. Tulis siapa yang utang ke siapa, atau bagi rata patungan seperti galon dan makan bareng.")}</p>
      ) : (
        <>
          <dl className="m-0 mb-3.5 grid grid-cols-2 gap-4 max-sm:gap-2">
            {([[t("Harus kamu bayar"), totalSisa(data.utang, "utang"), "var(--dw-down)"], [t("Belum kembali ke kamu"), totalSisa(data.utang, "piutang"), "var(--dw-up)"]] as const).map(([k, v, warna]) => (
              <div key={k} className="grid min-w-0 gap-0.5">
                <dt className="dw-faint text-[12px] font-semibold">{k}</dt>
                <dd className="m-0 truncate text-[clamp(15px,2.2vw,22px)] font-semibold tracking-[-0.02em]" style={{ color: v ? warna : "var(--dw-faint)" }}>{rupiah(v)}</dd>
              </div>
            ))}
          </dl>
          {!daftar.length && <p className="dw-muted text-[13.5px]">{t("Semua sudah lunas.")}</p>}
          <ul className="m-0 grid list-none gap-3 p-0 @min-[700px]:grid-cols-2">
            {daftar.map((u, i) => {
              const h = hitungUtang(u);
              return (
                <motion.li key={u.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: Math.min(0.4, 0.05 * i) }} className="dw-well grid min-w-0 content-start gap-2 rounded-[18px] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" className="min-w-0 text-left" onClick={() => setDetail(u.id)}>
                      <b className="block truncate text-[14px] font-semibold underline decoration-transparent underline-offset-[3px] hover:decoration-[var(--dw-line-2)]">{labelArah(u)}</b>
                      <span className="dw-faint block truncate text-[12.5px]">{u.keterangan || labelTanggal(u.tanggal)}</span>
                    </button>
                    <span className="flex-none"><Badge u={u} /></span>
                  </div>
                  <p className="text-[16px] font-semibold" style={{ color: h.lunas ? "var(--dw-faint)" : u.arah === "utang" ? "var(--dw-down)" : "var(--dw-up)" }}>
                    {rupiah(h.lunas ? u.jumlah : h.sisa)}
                    {!h.lunas && h.dibayar > 0 && <span className="dw-faint text-[12.5px] font-medium"> {t("dari {uang}", { uang: rupiah(u.jumlah) })}</span>}
                  </p>
                  {!h.lunas && h.dibayar > 0 && (
                    <div className="relative h-2 overflow-hidden rounded-full bg-[var(--dw-line)]" aria-hidden="true">
                      <motion.span className="absolute inset-y-0 left-0 rounded-full bg-[var(--dw-c1)]" initial={{ width: 0 }} animate={{ width: `${h.rasio * 100}%` }} transition={{ duration: 0.9, ease: EXPO }} />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className="dw-btn dw-btn-sm dw-btn-ghost" onClick={() => setDetail(u.id)}>{t("Detail")}</button>
                    {!h.lunas && <>
                      <button type="button" className="dw-btn dw-btn-sm" onClick={() => setBayar(u.id)}>{t("Cicil")}</button>
                      <ConfirmButton className="dw-btn dw-btn-sm dw-btn-ink" confirmLabel={t("Tandai lunas? Klik lagi")} onConfirm={() => lunasi(u)}>{t("Lunas")}</ConfirmButton>
                    </>}
                  </div>
                </motion.li>
              );
            })}
          </ul>
          {lunas > 0 && <button type="button" className="dw-btn dw-btn-sm dw-btn-ghost mt-3" onClick={() => setSemua((x) => !x)}>{semua ? t("Sembunyikan yang lunas") : t("Tampilkan yang lunas ({n})", { n: lunas })}</button>}
        </>
      )}

      <UtangSheet modeAwal={form?.mode ?? null} ubah={cari(form?.ubah) ?? undefined} onClose={() => setForm(null)} aksi={aksi} toast={toast} />
      <DetailSheet utang={cari(detail)} onClose={() => setDetail(null)} aksi={aksi} toast={toast}
        onBayar={() => { const id = detail; setDetail(null); setBayar(id); }}
        onUbah={() => { const u = cari(detail); setDetail(null); if (u) setForm({ mode: u.arah, ubah: u.id }); }} />
      <BayarSheet utang={cari(bayar)} data={data} onClose={() => setBayar(null)} aksi={aksi} toast={toast} />
    </>
  );
}
