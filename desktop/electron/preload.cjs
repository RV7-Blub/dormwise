// Jembatan kecil dari halaman web ke fitur desktop. Halaman hanya bisa memanggil fungsi di bawah,
// tidak bisa memakai Node.js secara langsung. Di versi web, window.dormwiseDesktop tidak ada.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("dormwiseDesktop", {
  cadangan: {
    info: () => ipcRenderer.invoke("cadangan:info"),
    atur: (nyala) => ipcRenderer.invoke("cadangan:atur", !!nyala),
    sekarang: () => ipcRenderer.invoke("cadangan:sekarang"),
    bukaFolder: () => ipcRenderer.invoke("cadangan:buka-folder"),
  },
});
