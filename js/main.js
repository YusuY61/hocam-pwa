// Hocam PWA — giriş noktası. Ekranları kaydeder, QA seed'i uygular ve önyükler.
import { render } from "./app.js";
import { store } from "./store.js";
import { importHistoricalIfNeeded } from "./import.js";
import { seedQAIfNeeded, isQA } from "./seed.js";

// Ekranlar (self-register veya sibling import). home + student-detail registrar'dır;
// diğerleri onlar tarafından import edilir. Yine de eager yükle.
import "./screens/home.js";
import "./screens/student-detail.js";
import "./screens/lessons-tab.js";
import "./screens/lesson-form.js";
import "./screens/payments-tab.js";
import "./screens/take-payment.js";
import "./screens/info-tab.js";
import "./screens/student-form.js";
import "./screens/settings.js";

async function main() {
  // ?reset=1 → veritabanını temizle ve temiz index'e dön (QA/geliştirme kolaylığı).
  if (new URLSearchParams(location.search).has("reset")) {
    await new Promise((res) => { const r = indexedDB.deleteDatabase("hocam-db"); r.onsuccess = r.onerror = r.onblocked = () => res(); });
    location.replace("./index.html");
    return;
  }
  await store.init();
  if (isQA()) seedQAIfNeeded();       // QA: native SeedData (geçmiş import atlanır)
  else importHistoricalIfNeeded();    // Üretim: Tan + Ali Parlak (tek sefer)
  // QA'da tarayıcı testleri için hafif hata ayıklama kancası (üretimde yok).
  if (isQA()) window.__hocam = { store, render };
  render();
  // QA modunda service worker'ı kaydetme → değişiklikler anında görünür (çevrimdışı gerekmez).
  if (!isQA() && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

main();
