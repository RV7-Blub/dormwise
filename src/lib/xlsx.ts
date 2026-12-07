/*
  Pembaca .xlsx mini tanpa pustaka tambahan.
  File .xlsx adalah arsip ZIP berisi XML: kita buka ZIP-nya, ambil sheet pertama,
  lalu ubah isinya menjadi teks TSV supaya bisa diperiksa oleh bacaKatalogTSV().
  Hanya nilai sel yang dibaca (bukan rumus, format, atau gambar).
*/
import { t } from "./i18n";

const dekoder = new TextDecoder("utf-8");

/** Ambil semua file dari arsip ZIP (berdasarkan central directory). */
async function bukaZip(buf: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);
  // cari End Of Central Directory (tanda 0x06054b50) dari belakang
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65_557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("bukan zip");
  const jumlah = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const hasil = new Map<string, Uint8Array>();
  for (let n = 0; n < jumlah; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("zip rusak");
    const metode = dv.getUint16(p + 10, true);
    const ukuran = dv.getUint32(p + 20, true);
    const panjangNama = dv.getUint16(p + 28, true);
    const panjangExtra = dv.getUint16(p + 30, true);
    const panjangKomentar = dv.getUint16(p + 32, true);
    const lokal = dv.getUint32(p + 42, true);
    const nama = dekoder.decode(u8.subarray(p + 46, p + 46 + panjangNama));
    p += 46 + panjangNama + panjangExtra + panjangKomentar;

    const awalData = lokal + 30 + dv.getUint16(lokal + 26, true) + dv.getUint16(lokal + 28, true);
    const mentah = u8.subarray(awalData, awalData + ukuran);
    if (metode === 0) hasil.set(nama, mentah);
    else if (metode === 8) hasil.set(nama, await inflate(mentah));
  }
  return hasil;
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

const xml = (b: Uint8Array | undefined) => (b ? new DOMParser().parseFromString(dekoder.decode(b), "application/xml") : null);
/** getElementsByTagName yang tidak peduli awalan namespace (x:row, row, ...). */
const tag = (el: Document | Element, nama: string) => Array.from(el.getElementsByTagNameNS("*", nama));

/** "AB12" → indeks kolom 27 (mulai dari 0). */
function indeksKolom(ref: string) {
  let n = 0;
  for (const ch of ref.replace(/\d+$/, "").toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Angka dari Excel: 78000, 7.8E4, 12500.000000001 → teks bilangan bulat bila memang bulat. */
function rapikanAngka(v: string) {
  const n = Number(v);
  if (!Number.isFinite(n)) return v;
  const bulat = Math.round(n);
  return Math.abs(n - bulat) < 1e-9 ? String(bulat) : String(n);
}

/** Baca sheet pertama dari file .xlsx dan kembalikan sebagai teks TSV. */
export async function xlsxKeTSV(buf: ArrayBuffer): Promise<string> {
  const zip = await bukaZip(buf);

  // sheet pertama menurut workbook.xml → path lewat relasinya
  let path = "xl/worksheets/sheet1.xml";
  const wb = xml(zip.get("xl/workbook.xml"));
  const rels = xml(zip.get("xl/_rels/workbook.xml.rels"));
  const pertama = wb ? tag(wb, "sheet")[0] : undefined;
  const rid = pertama?.getAttribute("r:id") ?? pertama?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const target = rels && rid ? tag(rels, "Relationship").find((r) => r.getAttribute("Id") === rid)?.getAttribute("Target") : null;
  if (target) path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;

  const sheet = xml(zip.get(path));
  if (!sheet) throw new Error("sheet tidak ditemukan");

  const teksSi = (si: Element) => tag(si, "t").map((t) => t.textContent ?? "").join("");
  const ss = xml(zip.get("xl/sharedStrings.xml"));
  const shared = ss ? tag(ss, "si").map(teksSi) : [];

  const baris: string[] = [];
  for (const row of tag(sheet, "row")) {
    const sel: string[] = [];
    tag(row, "c").forEach((c, urutan) => {
      const ref = c.getAttribute("r");
      const i = ref ? indeksKolom(ref) : urutan;
      const tipe = c.getAttribute("t");
      const v = tag(c, "v")[0]?.textContent ?? "";
      let isi: string;
      if (tipe === "s") isi = shared[Number(v)] ?? "";
      else if (tipe === "inlineStr") isi = tag(c, "is")[0] ? teksSi(tag(c, "is")[0]) : "";
      else if (tipe === "str" || tipe === "e") isi = v;
      else if (tipe === "b") isi = v === "1" ? "TRUE" : "FALSE";
      else isi = v === "" ? "" : rapikanAngka(v);
      sel[i] = isi.replace(/[\t\r\n]+/g, " ");
    });
    baris.push(Array.from(sel, (s) => s ?? "").join("\t"));
  }
  return baris.join("\n");
}

export const fileExcel = (nama: string) => /\.xlsx$/i.test(nama);

/** Isi file sebagai teks; .xlsx diubah dulu menjadi TSV dari sheet pertama. */
export async function bacaTeksFile(file: File): Promise<string> {
  if (!fileExcel(file.name)) return file.text();
  try {
    return await xlsxKeTSV(await file.arrayBuffer());
  } catch {
    throw new Error(t("{nama} tidak bisa dibuka sebagai file Excel (.xlsx).", { nama: file.name }));
  }
}

export const TERIMA_FILE_KATALOG = ".tsv,.txt,.xlsx,text/tab-separated-values,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
