// Hocam PWA — yedekleme / geri yükleme. Tüm veriyi JSON olarak indir/yükle.
// Ayarlar ekranındaki düğmelerden çağrılır. Ağ yok; her şey cihazda.
import { store } from "./store.js";
import { confirmSheet } from "./components.js";

/** Geçerli durumu tarihli bir JSON dosyası olarak indirir. */
export function exportBackup() {
  const data = JSON.stringify(store.state, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const a = document.createElement("a");
  a.href = url;
  a.download = `hocam-yedek-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Bir dosya seçtirir ve içeriğiyle tüm durumu değiştirir (onaylı). */
export function importBackup(onDone) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.students)) throw new Error("geçersiz");
      } catch {
        confirmSheet({ title: "Geri yüklenemedi", message: "Yedek dosyası okunamadı.", confirmTitle: "Tamam", destructive: false, cancel: false });
        return;
      }
      // iOS onay eylem sayfası (window.confirm yerine).
      confirmSheet({
        title: "Yedekten geri yükle?",
        message: "Mevcut tüm veriler bu yedekle değiştirilecek. Bu işlem geri alınamaz.",
        confirmTitle: "Geri Yükle",
        onConfirm: async () => {
          store.replaceAll(parsed);
          await store.flush();
          store.emit();
          if (onDone) onDone();
        },
      });
    };
    reader.readAsText(file);
  };
  input.click();
}
