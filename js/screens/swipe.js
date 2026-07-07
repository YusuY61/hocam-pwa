// Hocam PWA — iOS tarzı kaydırma aksiyonları (swipeActions karşılığı).
// Ders ve Ödeme satırları paylaşır: sola kaydır → sağda gizli aksiyon butonları belirir.
// Opsiyonel basılı-tut/sağ-tık geri çağırması (ders detay kartı için).
import { el } from "../ui.js";

const ACT_W = 70; // tek aksiyon genişliği

let openWrap = null;
export function closeOpenSwipe() {
  if (openWrap) {
    openWrap.classList.remove("open");
    const s = openWrap.querySelector(".swipe-slide");
    if (s) { s.style.transition = ""; s.style.transform = ""; }
    openWrap = null;
  }
}

function attachGestures(wrap, slide, actionsW, onLongPress) {
  const ACTIONS_W = actionsW;
  let startX = 0, startY = 0, decided = false, dragging = false, longTimer = null, base = 0;
  let suppressClick = false; // sürükleme / açık-satırı-kapatma sonrası satırın onClick'ini yut
  // Yakalama fazında çalışır → çağıranın onClick'i (bubbling) tetiklenmeden durdurur.
  slide.addEventListener("click", (e) => {
    if (suppressClick) { e.stopImmediatePropagation(); e.preventDefault(); suppressClick = false; }
  }, true);
  const isOpen = () => wrap.classList.contains("open");
  const setX = (x) => { slide.style.transform = x ? `translateX(${x}px)` : ""; };
  const snap = (open) => {
    slide.style.transition = "";
    if (open) { wrap.classList.add("open"); setX(-ACTIONS_W); openWrap = wrap; }
    else { wrap.classList.remove("open"); setX(0); if (openWrap === wrap) openWrap = null; }
  };

  slide.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".checkcircle")) return; // kutucuk dokunuşu → swipe yok
    if (openWrap && openWrap !== wrap) closeOpenSwipe();
    startX = e.clientX; startY = e.clientY; decided = false; dragging = true; base = isOpen() ? -ACTIONS_W : 0;
    if (onLongPress) longTimer = setTimeout(() => { if (!decided) { dragging = false; onLongPress(); } }, 500);
  });
  slide.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const mx = e.clientX - startX, my = e.clientY - startY;
    if (!decided) {
      if (Math.abs(mx) > 8 || Math.abs(my) > 8) {
        decided = true; clearTimeout(longTimer);
        if (Math.abs(my) > Math.abs(mx)) { dragging = false; return; } // dikey → normal kaydırma
        slide.style.transition = "none";
      } else return;
    }
    setX(Math.min(0, Math.max(-ACTIONS_W, base + mx)));
    e.preventDefault();
  });
  const end = (e) => {
    clearTimeout(longTimer);
    if (!dragging) return;
    dragging = false;
    if (!decided) { if (isOpen()) { snap(false); suppressClick = true; } return; } // hareketsiz dokunuş → açıksa kapat (edit tetikleme)
    suppressClick = true; // sürükleme bitti → sonraki click'i yut
    snap((base + (e.clientX - startX)) < -ACTIONS_W / 2);
  };
  slide.addEventListener("pointerup", end);
  slide.addEventListener("pointercancel", () => {
    clearTimeout(longTimer);
    if (dragging && decided) snap(base < 0); // sürükleme kesildi → önceki konuma dön
    dragging = false;
  });
  if (onLongPress) {
    slide.addEventListener("contextmenu", (e) => { e.preventDefault(); clearTimeout(longTimer); dragging = false; onLongPress(); });
  }
}

/** Kaydırılabilir satır kur: `slide` (görünen içerik) + `actionButtons` (.swipe-act[]) → .swipe-wrap döner. */
export function makeSwipeRow(slide, actionButtons, { onLongPress } = {}) {
  slide.classList.add("swipe-slide");
  const wrap = el("div", { class: "swipe-wrap" }, [
    el("div", { class: "swipe-actions" }, actionButtons),
    slide,
  ]);
  attachGestures(wrap, slide, actionButtons.length * ACT_W, onLongPress);
  return wrap;
}
