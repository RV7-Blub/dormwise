import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { TriangleAlert } from "lucide-react";
import {
  KATEGORI_LAIN,
  cekTeks,
  hariIni,
  labelBulan,
  labelKategori,
  persen,
  rupiah,
  statusAnggaran,
  tanggalValid,
  totalDari,
  trxBulan,
  uraikanAngka,
  type DataDormWise,
} from "@/lib/dormwise";
import { t } from "@/lib/i18n";
import type { InputLain, InputPembelian, InputUbah } from "@/hooks/use-dormwise";
import { EXPO, Field, INPUT, Segmented, Sheet, Switch } from "./primitives";
import type { CatatAwal, ToastFn } from "./types";

/**
 * Menu 3 "Catat pengeluaran", lengkap dengan pratinjau anggaran sebelum disimpan.
 * Dipakai juga untuk mengubah transaksi lama (awal.ubah). Barang dari katalog tidak bisa
 * ditukar ke barang lain saat diubah, cukup jumlah, harga, tanggal, dan keterangannya.
 */
export function ExpenseSheet({ awal, data, onClose, onBeli, onLain, onUbah, toast }: {
  awal: CatatAwal | null;
  data: DataDormWise;
  onClose: () => void;
  onBeli: (x: InputPembelian) => void;
  onLain: (x: InputLain) => void;
  onUbah: (id: string, x: InputUbah) => void;
  toast: ToastFn;
}) {
  const [mode, setMode] = useState<"beli" | "lain">("beli");
  const [kode, setKode] = useState("");
  const [jumlahT, setJumlahT] = useState("1");
  const [hargaT, setHargaT] = useState("");
  const [perbarui, setPerbarui] = useState(false);
  const [nama, setNama] = useState("");
  const [kategori, setKategori] = useState(KATEGORI_LAIN[0]);
  const [totalT, setTotalT] = useState("");
  const [tanggal, setTanggal] = useState(hariIni());
  const [ket, setKet] = useState("");
  const [coba, setCoba] = useState(false);

  const edit = !!awal?.ubah;
  /** Transaksi yang diubah. Bisa hilang di tengah jalan kalau dihapus dari tab lain. */
  const asli = awal?.ubah ? data.transaksi.find((x) => x.id === awal.ubah) : undefined;

  useEffect(() => {
    if (!awal) return;
    if (asli) {
      setMode(asli.kode ? "beli" : "lain");
      setKode(asli.kode);
      setJumlahT(String(asli.jumlah));
      setHargaT(String(asli.hargaSatuan));
      setPerbarui(false);
      setNama(asli.nama);
      setKategori(asli.kategori);
      setTotalT(String(asli.total));
      setTanggal(asli.tanggal);
      setKet(asli.keterangan);
      setCoba(false);
      return;
    }
    const k = awal.kode ?? data.barang[0]?.kode ?? "";
    const b = data.barang.find((x) => x.kode === k);
    setMode(data.barang.length ? awal.mode : "lain");
    setKode(k);
    setHargaT(b ? String(b.harga) : "");
    setJumlahT(String(awal.jumlah ?? 1));
    setPerbarui(false);
    setNama("");
    setKategori(KATEGORI_LAIN[0]);
    setTotalT("");
    /* selalu hari ini, walau sedang melihat bulan lain, supaya tidak tercatat di bulan yang salah */
    setTanggal(hariIni());
    setKet(awal.dariBelanja ? t("Dari daftar belanja") : "");
    setCoba(false);
    // hanya saat lembar dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [awal]);

  const b = data.barang.find((x) => x.kode === kode);
  const jumlah = uraikanAngka(jumlahT, { bolehNol: false });
  const harga = uraikanAngka(hargaT);
  const totalLain = uraikanAngka(totalT, { bolehNol: false });
  const err = {
    kode: mode === "beli" && !b && !edit ? t("Pilih barang dari katalog") : null,
    jumlah: mode === "beli" && !jumlah.ok ? jumlah.pesan : null,
    harga: mode === "beli" && !harga.ok ? harga.pesan : null,
    nama: mode === "lain" ? cekTeks(nama) : null,
    total: mode === "lain" && !totalLain.ok ? totalLain.pesan : null,
    tanggal: tanggalValid(tanggal) ? null : t("Tanggal tidak valid"),
    ket: ket.length > 60 ? t("Maksimal {n} karakter", { n: 60 }) : /[\t\n]/.test(ket) ? t("Tidak boleh berisi TAB") : null,
  };
  const adaSalah = Object.values(err).some(Boolean);
  const total = mode === "beli" ? (jumlah.ok && harga.ok ? jumlah.nilai * harga.nilai : 0) : totalLain.ok ? totalLain.nilai : 0;

  const ymT = tanggalValid(tanggal) ? tanggal.slice(0, 7) : data.pengaturan.bulanAktif;
  const sebelum = totalDari(trxBulan(data.transaksi, ymT).filter((x) => x.id !== awal?.ubah));
  const anggaran = data.pengaturan.anggaran;
  const stSesudah = statusAnggaran(sebelum + total, anggaran);
  const pSebelum = anggaran > 0 ? Math.min(1, sebelum / anggaran) : 0;
  const pSesudah = anggaran > 0 ? Math.min(1, (sebelum + total) / anggaran) : 0;
  const stokBaru = asli && b && jumlah.ok ? Math.max(0, b.stok + jumlah.nilai - asli.jumlah) : null;
  const dibelanja = b && !edit ? data.belanja.find((i) => i.kode === b.kode) : undefined;
  /* batas kategori: kategori barang katalog, atau kategori pilihan untuk pengeluaran lain */
  const katT = mode === "beli" ? (asli?.kategori ?? b?.kategori ?? "") : kategori;
  const batasK = katT ? data.pengaturan.anggaranKategori[katT] ?? 0 : 0;
  const sebelumK = batasK ? totalDari(trxBulan(data.transaksi, ymT).filter((x) => x.kategori === katT && x.id !== awal?.ubah)) : 0;
  const stK = statusAnggaran(sebelumK + total, batasK);

  const simpan = () => {
    setCoba(true);
    if (edit && !asli) { toast(t("Transaksi ini sudah dihapus"), "warn"); onClose(); return; }
    if (adaSalah) return;
    if (asli) {
      const umum = { tanggal, keterangan: ket };
      if (mode === "beli" && jumlah.ok && harga.ok) onUbah(asli.id, { ...umum, nama: asli.nama, kategori: asli.kategori, jumlah: jumlah.nilai, hargaSatuan: harga.nilai, total });
      else onUbah(asli.id, { ...umum, nama, kategori, total, ...(total === asli.total ? { jumlah: asli.jumlah, hargaSatuan: asli.hargaSatuan } : { jumlah: 1, hargaSatuan: total }) });
      toast(t("Transaksi diubah: {nama} · {uang}", { nama: mode === "beli" ? asli.nama : nama.trim(), uang: rupiah(total) }));
    } else if (mode === "beli" && b && jumlah.ok && harga.ok) {
      onBeli({ kode: b.kode, jumlah: jumlah.nilai, hargaSatuan: harga.nilai, tanggal, keterangan: ket, perbaruiHarga: perbarui });
      toast(t("Tercatat: {n}× {nama} · {uang}. Stok jadi {stok}.", { n: jumlah.nilai, nama: b.nama, uang: rupiah(total), stok: b.stok + jumlah.nilai }));
    } else if (mode === "lain" && totalLain.ok) {
      onLain({ nama, kategori, total: totalLain.nilai, tanggal, keterangan: ket });
      toast(t("Tercatat: {nama} · {uang}", { nama: nama.trim(), uang: rupiah(total) }));
    } else return;
    if (stSesudah.level === "lewat") toast(t("Anggaran {bulan} terlampaui {uang}!", { bulan: labelBulan(ymT), uang: rupiah(-stSesudah.sisa) }), "warn");
    else if (stSesudah.level === "waspada") toast(t("Pengeluaran sudah {persen} dari anggaran.", { persen: persen(stSesudah.rasio) }), "warn");
    if (batasK > 0 && stK.level === "lewat") toast(t("Kategori {kategori} lewat batas {uang}!", { kategori: labelKategori(katT), uang: rupiah(-stK.sisa) }), "warn");
    onClose();
  };

  return (
    <Sheet
      open={!!awal}
      onClose={onClose}
      title={edit ? t("Ubah transaksi") : t("Catat pengeluaran")}
      footer={<>
        <button type="button" className="dw-btn dw-btn-ghost" onClick={onClose}>{t("Batal")}</button>
        <button type="button" className="dw-btn dw-btn-ink" onClick={simpan}>{t("Simpan")} {total > 0 ? rupiah(total) : ""}</button>
      </>}
    >
      {!edit && <>
        <Segmented<"beli" | "lain">
          label={t("Jenis pengeluaran")}
          items={[{ id: "beli", label: t("Beli barang") }, { id: "lain", label: t("Pengeluaran lain") }]}
          value={mode}
          onChange={(m) => { setMode(m); setCoba(false); }}
        />
        <p className="dw-faint -mt-2 text-[13px]">
          {mode === "beli" ? t("Barang dari katalog stok. Stoknya otomatis bertambah.") : t("Makan di luar, transport, listrik, pulsa, laundry, dan lain-lain.")}
        </p>
      </>}

      {mode === "beli" ? (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={t("Barang")} err={coba ? err.kode : null} wide>
            {edit ? (
              <input className={INPUT} value={asli ? `${asli.nama} · ${asli.kode}` : kode} disabled />
            ) : data.barang.length ? (
              <select className={INPUT} value={kode} onChange={(e) => { setKode(e.target.value); const nb = data.barang.find((x) => x.kode === e.target.value); if (nb) setHargaT(String(nb.harga)); }}>
                {data.barang.map((x) => <option key={x.kode} value={x.kode}>{x.nama} · {x.kode} ({t("stok {n}", { n: x.stok })})</option>)}
              </select>
            ) : (
              <p className="dw-muted text-[13px]">{t("Katalog masih kosong. Tambahkan barang di halaman Stok dulu.")}</p>
            )}
          </Field>
          <Field label={t("Jumlah")} err={coba ? err.jumlah : null}>
            <input className={INPUT} inputMode="numeric" value={jumlahT} aria-invalid={coba && !!err.jumlah} onChange={(e) => setJumlahT(e.target.value)} />
          </Field>
          <Field label={t("Harga satuan (Rp)")} err={coba ? err.harga : null} hint={!edit && b && harga.ok && harga.nilai !== b.harga ? t("Harga acuan {uang}", { uang: rupiah(b.harga) }) : undefined}>
            <input className={INPUT} inputMode="numeric" value={hargaT} aria-invalid={coba && !!err.harga} onChange={(e) => setHargaT(e.target.value)} />
          </Field>
          {!edit && b && harga.ok && harga.nilai !== b.harga && (
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <span className="text-[13px]">{t("Jadikan {uang} harga acuan baru", { uang: rupiah(harga.nilai) })}</span>
              <Switch on={perbarui} onChange={setPerbarui} label={t("Perbarui harga acuan")} />
            </div>
          )}
          {b && stokBaru !== null && stokBaru !== b.stok && <p className="dw-banner sm:col-span-2" data-s="info">{t("Stok {nama} ikut disesuaikan: {dari} → {ke}.", { nama: b.nama, dari: b.stok, ke: stokBaru })}</p>}
          {dibelanja && <p className="dw-banner sm:col-span-2" data-s="info">{t("Ada di daftar belanja ({n}). Setelah disimpan, jumlahnya otomatis dicoret.", { n: dibelanja.jumlah })}</p>}
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label={t("Untuk apa")} err={coba ? err.nama : null} wide>
            <input className={INPUT} value={nama} maxLength={40} placeholder={t("Misalnya: Makan siang, Ojek ke kampus")} aria-invalid={coba && !!err.nama} onChange={(e) => setNama(e.target.value)} />
          </Field>
          <Field label={t("Kategori")}>
            <select className={INPUT} value={kategori} onChange={(e) => setKategori(e.target.value)}>
              {(KATEGORI_LAIN.includes(kategori) ? KATEGORI_LAIN : [kategori, ...KATEGORI_LAIN]).map((k) => <option key={k} value={k}>{labelKategori(k)}</option>)}
            </select>
          </Field>
          <Field label={t("Nominal (Rp)")} err={coba ? err.total : null}>
            <input className={INPUT} inputMode="numeric" value={totalT} placeholder="15000" aria-invalid={coba && !!err.total} onChange={(e) => setTotalT(e.target.value)} />
          </Field>
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label={t("Tanggal")} err={coba ? err.tanggal : null}>
          <input className={INPUT} type="date" value={tanggal} aria-invalid={coba && !!err.tanggal} onChange={(e) => setTanggal(e.target.value)} />
        </Field>
        <Field label={t("Keterangan (opsional)")} err={coba ? err.ket : null}>
          <input className={INPUT} value={ket} maxLength={60} onChange={(e) => setKet(e.target.value)} />
        </Field>
      </div>

      <section aria-label={t("Pratinjau anggaran")} className="dw-well grid gap-2.5 rounded-[16px] p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[13.5px] font-semibold">{t("Pratinjau anggaran {bulan}", { bulan: labelBulan(ymT) })}</h3>
          <b className="text-[13.5px]">{anggaran > 0 ? persen((sebelum + total) / anggaran) : "—"}</b>
        </div>
        <div className="relative h-2.5 overflow-hidden rounded-full bg-[var(--dw-line)]" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--dw-c2)]" style={{ width: `${pSebelum * 100}%` }} />
          <motion.span className="absolute inset-y-0 rounded-full" style={{ left: `${pSebelum * 100}%`, background: stSesudah.level === "aman" ? "var(--dw-c1)" : "var(--dw-down)" }}
            initial={false} animate={{ width: `${Math.max(0, pSesudah - pSebelum) * 100}%` }} transition={{ duration: 0.5, ease: EXPO }} />
          <span className="absolute inset-y-0 w-0.5 bg-[var(--dw-warn)]" style={{ left: "90%" }} />
        </div>
        <p className="dw-muted text-[12.5px]">
          {t("Sudah terpakai {sebelum}{ini}{dari}.", {
            sebelum: rupiah(sebelum),
            ini: total > 0 ? t(" + transaksi ini {uang}", { uang: rupiah(total) }) : "",
            dari: anggaran > 0 ? t(" dari {uang}", { uang: rupiah(anggaran) }) : t(" (anggaran belum diatur)"),
          })}
        </p>
        {total > 0 && batasK > 0 && (
          <p className="dw-banner" data-s={stK.level === "aman" ? "info" : stK.level}>
            {stK.level !== "aman" && <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />}
            {stK.level === "lewat"
              ? t("Kategori {kategori} jadi lewat batas {uang}.", { kategori: labelKategori(katT), uang: rupiah(-stK.sisa) })
              : t("Kategori {kategori}: {persen} dari batas {batas} setelah transaksi ini.", { kategori: labelKategori(katT), persen: persen(stK.rasio), batas: rupiah(batasK) })}
          </p>
        )}
        {total > 0 && stSesudah.level !== "aman" && (
          <p className="dw-banner" data-s={stSesudah.level}>
            <TriangleAlert size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            {stSesudah.level === "lewat" ? t("Transaksi ini membuat anggaran terlampaui {uang}.", { uang: rupiah(-stSesudah.sisa) }) : t("Setelah ini pengeluaran mencapai {persen} dari anggaran.", { persen: persen(stSesudah.rasio) })}
          </p>
        )}
      </section>
    </Sheet>
  );
}
