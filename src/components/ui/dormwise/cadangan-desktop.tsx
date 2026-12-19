import { useEffect, useState } from "react";
import { FolderOpen, HardDriveDownload } from "lucide-react";
import { desktop, type AlasanCadangan, type InfoCadangan } from "@/lib/desktop";
import { lokal, t } from "@/lib/i18n";
import { Row, Switch } from "./primitives";
import type { ToastFn } from "./types";

const PESAN_GAGAL: Partial<Record<AlasanCadangan, string>> = {
  "belum-ada-data": "Belum ada data untuk dicadangkan",
  "data-kosong": "Belum ada data untuk dicadangkan",
  "data-rusak": "Data tidak bisa dibaca, cadangan tidak dibuat",
  "gagal-tulis": "Gagal menulis file cadangan. Cek folder Dokumen",
};

const waktu = (ms: number) =>
  new Date(ms).toLocaleString(lokal(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Pengaturan → Data: cadangan otomatis ke folder Dokumen. Hanya tampil di versi desktop. */
export function CadanganDesktop({ toast }: { toast: ToastFn }) {
  const [info, setInfo] = useState<InfoCadangan | null>(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    if (!desktop) return;
    let hidup = true;
    const segarkan = () => { desktop!.cadangan.info().then((i) => { if (hidup) setInfo(i); }); };
    segarkan();
    /* cadangan juga dibuat sendiri tiap 10 menit, jadi "Terakhir" ikut diperbarui */
    const jam = window.setInterval(segarkan, 60_000);
    return () => { hidup = false; window.clearInterval(jam); };
  }, []);

  if (!desktop || !info) return null;

  const atur = async (nyala: boolean) => {
    setInfo({ ...info, nyala });
    const baru = await desktop!.cadangan.atur(nyala);
    setInfo(baru);
    toast(nyala ? t("Cadangan otomatis dinyalakan") : t("Cadangan otomatis dimatikan"), nyala ? "ok" : "warn");
  };

  const sekarang = async () => {
    setSibuk(true);
    try {
      const { hasil, info: baru } = await desktop!.cadangan.sekarang();
      setInfo(baru);
      if (hasil.ok) toast(t("Dicadangkan ke {file}", { file: hasil.file ?? "" }));
      else toast(t(PESAN_GAGAL[hasil.alasan ?? "gagal-tulis"] ?? "Cadangan gagal dibuat"), "warn");
    } finally {
      setSibuk(false);
    }
  };

  const buka = async () => {
    if (!(await desktop!.cadangan.bukaFolder())) toast(t("Folder cadangan tidak bisa dibuka"), "warn");
  };

  return (
    <section aria-labelledby="dw-set-cadangan" className="grid gap-3 border-t border-[var(--dw-line)] pt-4">
      <Row id="dw-set-cadangan" title={t("Cadangan otomatis")}
        desc={t("Disalin ke folder cadangan saat aplikasi ditutup dan tiap 10 menit kalau ada perubahan. Satu file per hari, disimpan 7 hari terakhir.")}>
        <Switch on={info.nyala} onChange={atur} label={t("Cadangan otomatis")} />
      </Row>
      <p className="dw-faint break-all text-[12.5px]">
        {info.folder}
        <br />
        {info.terakhir
          ? t("Terakhir: {waktu} · {n} file", { waktu: waktu(info.terakhir.waktu), n: info.jumlah })
          : t("Belum ada cadangan")}
        {!info.nyala && ` · ${t("cadangan otomatis mati")}`}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="dw-btn dw-btn-sm" disabled={sibuk} onClick={sekarang}>
          <HardDriveDownload size={15} aria-hidden="true" />{t("Cadangkan sekarang")}
        </button>
        <button type="button" className="dw-btn dw-btn-sm" onClick={buka}>
          <FolderOpen size={15} aria-hidden="true" />{t("Buka folder")}
        </button>
      </div>
      <p className="dw-faint text-[12.5px]">{t("Untuk memulihkan, pilih file cadangan lewat Impor file di Ringkasan.")}</p>
    </section>
  );
}
