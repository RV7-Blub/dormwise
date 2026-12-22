// Cadangan otomatis DormWise Desktop.
// Isi localStorage DormWise disalin ke Dokumen\DormWise\Cadangan sebagai file .json
// (format sama dengan "Cadangan lengkap" di Pengaturan, jadi bisa dipulihkan lewat Impor file).
// Satu file per hari, ditimpa kalau ada perubahan di hari yang sama, dan disimpan 7 hari terakhir.
const { app } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

/** Kunci localStorage data utama (sama dengan KUNCI di src/hooks/use-dormwise.ts). */
const KUNCI_DATA = "dormwise:data:v1";
const SIMPAN_HARI = 7;
const POLA_FILE = /^dormwise-cadangan-\d{4}-\d{2}-\d{2}\.json$/;

const folderCadangan = () => path.join(app.getPath("documents"), "DormWise", "Cadangan");
const fileSetelan = () => path.join(app.getPath("userData"), "desktop.json");

/** Setelan desktop. Cadangan otomatis nyala kalau belum pernah diatur. */
function bacaSetelan() {
  try {
    const s = JSON.parse(fs.readFileSync(fileSetelan(), "utf8"));
    return { cadanganOtomatis: s.cadanganOtomatis !== false };
  } catch {
    return { cadanganOtomatis: true };
  }
}

function tulisSetelan(s) {
  fs.mkdirSync(path.dirname(fileSetelan()), { recursive: true });
  fs.writeFileSync(fileSetelan(), JSON.stringify(s, null, 2));
}

const tanggalLokal = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** File cadangan di folder, terbaru dulu. */
function daftarFile() {
  try {
    return fs.readdirSync(folderCadangan()).filter((f) => POLA_FILE.test(f)).sort().reverse();
  } catch {
    return [];
  }
}

function info() {
  const file = daftarFile();
  let terakhir = null;
  if (file[0]) {
    try { terakhir = { file: file[0], waktu: fs.statSync(path.join(folderCadangan(), file[0])).mtimeMs }; } catch { /* abaikan */ }
  }
  return { nyala: bacaSetelan().cadanganOtomatis, folder: folderCadangan(), jumlah: file.length, terakhir };
}

/** Data tanpa isi apa pun (misalnya setelah "Hapus semua data"): tidak perlu menimpa cadangan yang ada. */
const kosong = (d) => ["barang", "transaksi", "pemasukan", "rutin", "tabungan", "utang", "belanja"]
  .every((k) => !Array.isArray(d[k]) || d[k].length === 0);

/** Isi terakhir yang ditulis, supaya file tidak ditulis ulang kalau datanya sama. */
let isiTerakhir = null;

/**
 * Salin data dari jendela ke file cadangan hari ini.
 * @param {import("electron").BrowserWindow | null} jendela
 * @param {{ paksa?: boolean }} [opsi] paksa = tetap jalan walau cadangan otomatis mati (tombol "Cadangkan sekarang").
 * @returns {Promise<{ ok: boolean, alasan?: string, file?: string }>}
 */
async function cadangkan(jendela, opsi = {}) {
  if (!opsi.paksa && !bacaSetelan().cadanganOtomatis) return { ok: false, alasan: "mati" };
  if (!jendela || jendela.isDestroyed()) return { ok: false, alasan: "tanpa-jendela" };

  let raw;
  try {
    raw = await jendela.webContents.executeJavaScript(`localStorage.getItem(${JSON.stringify(KUNCI_DATA)})`, true);
  } catch {
    return { ok: false, alasan: "gagal-baca" };
  }
  if (!raw) return { ok: false, alasan: "belum-ada-data" };

  let data;
  try { data = JSON.parse(raw); } catch { return { ok: false, alasan: "data-rusak" }; }
  if (!data || typeof data !== "object" || kosong(data)) return { ok: false, alasan: "data-kosong" };

  const isi = JSON.stringify(data, null, 2);
  const nama = `dormwise-cadangan-${tanggalLokal()}.json`;
  const tujuan = path.join(folderCadangan(), nama);
  if (!opsi.paksa && isi === isiTerakhir && fs.existsSync(tujuan)) return { ok: true, alasan: "sama", file: nama };

  try {
    fs.mkdirSync(folderCadangan(), { recursive: true });
    // tulis ke .tmp dulu, baru diganti namanya: file lama tidak rusak kalau penulisan terputus
    const sementara = `${tujuan}.tmp`;
    fs.writeFileSync(sementara, isi);
    fs.renameSync(sementara, tujuan);
    isiTerakhir = isi;
  } catch {
    return { ok: false, alasan: "gagal-tulis" };
  }

  // buang yang lebih lama dari 7 file terbaru
  for (const f of daftarFile().slice(SIMPAN_HARI)) {
    try { fs.unlinkSync(path.join(folderCadangan(), f)); } catch { /* abaikan */ }
  }
  return { ok: true, file: nama };
}

module.exports = { bacaSetelan, tulisSetelan, info, cadangkan, folderCadangan };
