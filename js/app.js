// Hocam PWA — uygulama çatısı: navigasyon yığını, sheet'ler, yeniden çizim.
import { el, clear } from "./ui.js";
import { store } from "./store.js";
import { importHistoricalIfNeeded } from "./import.js";

const screens = {};
/** Ekran kaydı: registerScreen("home", (params) => HTMLElement) */
export function registerScreen(name, fn) { screens[name] = fn; }

let stack = [{ name: "home", params: {} }];
let sheets = [];
let scrollMemory = {};
let pendingRerender = false;
let navAnim = null; // "push" | "pop" — yalnız navigasyonda ekran kayar (veri render'ında değil)

const rootEl = () => document.getElementById("app");

export const nav = {
  push(name, params = {}) { navAnim = "push"; stack.push({ name, params }); render(); },
  replaceTop(name, params = {}) { stack[stack.length - 1] = { name, params }; render(); }, // sekme değişimi → kaymaz
  back() { if (stack.length > 1) { navAnim = "pop"; stack.pop(); render(); } },
  home() { navAnim = "pop"; stack = [{ name: "home", params: {} }]; sheets = []; render(); },
  current() { return stack[stack.length - 1]; },
  depth() { return stack.length; },
};

export const sheet = {
  present(builder) { sheets.push({ builder, opened: false }); render(); },
  dismiss() {
    // Üstteki sheet'i AŞAĞI kaydırarak kapat (iOS). Öğeyi #app dışına taşı ki
    // render()'in clear'ı animasyonu kesmesin; sonra kaldır.
    const app = rootEl();
    const overlays = app.querySelectorAll(":scope > .sheet-overlay");
    const top = overlays[overlays.length - 1];
    sheets.pop();
    if (top) {
      document.body.appendChild(top);
      top.classList.remove("open");
      setTimeout(() => top.remove(), 320);
    }
    render();
  },
  dismissAll() { sheets = []; render(); },
  count() { return sheets.length; },
};

export function render() {
  const app = rootEl();
  app.querySelectorAll("[data-scroll]").forEach((s) => { scrollMemory[s.dataset.scroll] = s.scrollTop; });
  clear(app);

  const top = stack[stack.length - 1];
  const fn = screens[top.name];
  const screenEl = fn ? fn(top.params || {}) : el("div", {}, "ekran yok: " + top.name);
  if (navAnim && screenEl.classList) {
    screenEl.classList.add(navAnim === "pop" ? "screen-pop" : "screen-push"); // iOS itme/geri kayma
    navAnim = null;
  }
  app.appendChild(screenEl);

  for (const s of sheets) app.appendChild(buildSheetOverlay(s));

  app.querySelectorAll("[data-scroll]").forEach((s) => {
    if (scrollMemory[s.dataset.scroll] != null) s.scrollTop = scrollMemory[s.dataset.scroll];
  });
}

function buildSheetOverlay(s) {
  // Zaten açık sheet yeniden çizilirse (store commit) tekrar yukarı kaymasın → doğrudan "open".
  const wasOpen = s.opened;
  const overlay = el("div", {
    class: "sheet-overlay" + (wasOpen ? " open" : ""),
    onClick: (e) => { if (e.target === overlay) sheet.dismiss(); },
  });
  overlay.appendChild(el("div", { class: "sheet-panel" }, [s.builder()]));
  if (!wasOpen) { s.opened = true; requestAnimationFrame(() => overlay.classList.add("open")); }
  return overlay;
}

store.subscribe(() => {
  if (pendingRerender) return;
  pendingRerender = true;
  requestAnimationFrame(() => { pendingRerender = false; render(); });
});

export async function boot() {
  await store.init();
  importHistoricalIfNeeded();
  render();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
}
