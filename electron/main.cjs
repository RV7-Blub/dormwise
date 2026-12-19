// DormWise Desktop: membungkus build web (dist/) jadi aplikasi Windows.
// Data tetap disimpan lewat localStorage, tapi lokasinya di folder aplikasi
// (%APPDATA%\DormWise), bukan di browser, jadi tidak ikut terhapus saat bersih-bersih browser.
const { app, BrowserWindow, Menu, shell, dialog } = require("electron");
const path = require("node:path");

// Satu jendela saja: membuka DormWise lagi cukup memunculkan jendela yang sudah ada.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// Bahasa awal Indonesia (deteksi bahasa di web memakai navigator.language).
// Tetap bisa diganti ke English di Pengaturan → Tampilan → Bahasa.
app.commandLine.appendSwitch("lang", "id");

/** @type {BrowserWindow | null} */
let jendela = null;

function buatJendela() {
  jendela = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 600,
    title: "DormWise",
    backgroundColor: "#e6ecef",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  const urlDev = process.env.DORMWISE_DEV_URL;
  if (urlDev) jendela.loadURL(urlDev);
  else jendela.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  jendela.once("ready-to-show", () => jendela && jendela.show());

  // Link luar (misalnya GitHub) dibuka di browser biasa, bukan di jendela DormWise.
  jendela.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  jendela.webContents.on("will-navigate", (e, url) => {
    const keluar = /^https?:/i.test(url) && !(urlDev && url.startsWith(urlDev));
    if (keluar) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });

  // Ekspor (.json/.csv/.tsv): tanya mau disimpan di mana, mulai dari folder Dokumen.
  jendela.webContents.session.on("will-download", (_e, item) => {
    const lokasi = dialog.showSaveDialogSync(jendela, {
      title: "Simpan file DormWise",
      defaultPath: path.join(app.getPath("documents"), item.getFilename()),
    });
    if (lokasi) item.setSavePath(lokasi);
    else item.cancel();
  });

  jendela.on("closed", () => { jendela = null; });
}

app.on("second-instance", () => {
  if (!jendela) return;
  if (jendela.isMinimized()) jendela.restore();
  jendela.focus();
});

app.whenReady().then(() => {
  // Menu bawaan Electron disembunyikan; tetap ada pintasan yang berguna (zoom, layar penuh, reload).
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Tampilan",
        submenu: [
          { role: "reload", label: "Muat ulang" },
          { role: "togglefullscreen", label: "Layar penuh" },
          { type: "separator" },
          { role: "zoomIn", label: "Perbesar" },
          { role: "zoomOut", label: "Perkecil" },
          { role: "resetZoom", label: "Ukuran normal" },
          ...(app.isPackaged ? [] : [{ role: "toggleDevTools", label: "DevTools" }]),
        ],
      },
    ]),
  );
  buatJendela();
});

app.on("window-all-closed", () => app.quit());
