/* =========================================================================
   Template stok: katalog awal siap pakai supaya tidak mulai dari nol.
   Formatnya sama dengan katalog TSV (kode, nama, kategori, harga, stok, stok_min),
   jadi dibaca dengan bacaKatalogTSV dan digabung lewat gabungKatalog.
   Kode yang sama dipakai di semua template (BRS01 = beras, dst.), supaya
   menerapkan dua template tidak membuat barang dobel.
   Harga = perkiraan harga warung/minimarket 2026; stok = perkiraan setelah belanja bulanan.
   ========================================================================= */
import { bacaKatalogTSV, type BarangMasuk } from "./dormwise";

export type IdTemplate = "dasar" | "masak" | "praktis";

export interface TemplateStok {
  id: IdTemplate;
  /** Teks Indonesia; diterjemahkan saat ditampilkan. */
  label: string;
  desc: string;
  isi: string;
}

export const TEMPLATE_STOK: TemplateStok[] = [
  {
    id: "dasar",
    label: "Dasar anak kos",
    desc: "Kebutuhan pokok yang hampir semua anak kos punya: beras, mi, telur, galon, dan alat mandi.",
    isi: `kode	nama	kategori	harga	stok	stok_min
BRS01	Beras 5 kg	Makanan	72000	1	1
MIE01	Mi Instan Goreng	Makanan	3500	10	5
TLR01	Telur Ayam 1 kg	Makanan	29000	1	1
GLN01	Air Galon Isi Ulang	Minuman	7000	1	1
KOP01	Kopi Sachet	Minuman	1500	10	4
GUL01	Gula Pasir 1 kg	Makanan	18000	1	1
SBN01	Sabun Mandi	Kebersihan	4500	2	1
SHP01	Shampo Sachet	Kebersihan	1000	6	3
PGG01	Pasta Gigi	Kebersihan	12000	1	1
SKG01	Sikat Gigi	Kebersihan	8000	1	1
DTJ01	Deterjen 800 g	Kebersihan	18000	1	1
TSU01	Tisu Gulung	Kebersihan	5000	3	2
`,
  },
  {
    id: "masak",
    label: "Suka masak sendiri",
    desc: "Untuk kos dengan dapur: bumbu dapur, minyak, gas, dan perlengkapan cuci piring.",
    isi: `kode	nama	kategori	harga	stok	stok_min
BRS01	Beras 5 kg	Makanan	72000	1	1
MNY01	Minyak Goreng 1 L	Makanan	17000	1	1
TLR01	Telur Ayam 1 kg	Makanan	29000	1	1
BWM01	Bawang Merah 250 g	Makanan	12000	1	1
BWP01	Bawang Putih 250 g	Makanan	10000	1	1
GRM01	Garam 250 g	Makanan	4000	1	1
KCP01	Kecap Manis 220 ml	Makanan	10000	1	1
SMB01	Saus Sambal 135 ml	Makanan	9000	1	1
KLD01	Kaldu Bubuk Sachet	Makanan	500	10	4
GUL01	Gula Pasir 1 kg	Makanan	18000	1	1
GAS01	Gas Elpiji 3 kg	Perlengkapan	22000	1	1
GLN01	Air Galon Isi Ulang	Minuman	7000	1	1
SCP01	Sabun Cuci Piring	Kebersihan	9000	1	1
SPN01	Spons Cuci Piring	Kebersihan	5000	2	1
`,
  },
  {
    id: "praktis",
    label: "Praktis tanpa dapur",
    desc: "Untuk kos tanpa dapur: makanan siap santap, minuman kemasan, dan perlengkapan harian.",
    isi: `kode	nama	kategori	harga	stok	stok_min
AIR01	Air Mineral 1,5 L	Minuman	6000	6	2
ROT01	Roti Tawar	Makanan	16000	1	1
SLI01	Selai Kacang	Makanan	22000	1	1
SUS01	Susu UHT 1 L	Minuman	19500	2	1
SRL01	Sereal 300 g	Makanan	35000	1	1
MIC01	Mi Instan Cup	Makanan	6000	6	3
BSK01	Biskuit	Makanan	10000	3	1
KOP01	Kopi Sachet	Minuman	1500	10	4
SBN01	Sabun Mandi	Kebersihan	4500	2	1
PGG01	Pasta Gigi	Kebersihan	12000	1	1
TSB01	Tisu Basah	Kebersihan	12000	1	1
KSP01	Kantong Sampah	Perlengkapan	10000	1	1
`,
  },
];

/** Barang dari template. Tanpa stok awal: stok 0, jadi semuanya masuk "perlu dibeli". */
export function barangTemplate(id: IdTemplate, denganStok: boolean): BarangMasuk[] {
  const tpl = TEMPLATE_STOK.find((x) => x.id === id);
  if (!tpl) return [];
  return bacaKatalogTSV(tpl.isi).valid.map((b) => (denganStok ? b : { ...b, stok: 0 }));
}
