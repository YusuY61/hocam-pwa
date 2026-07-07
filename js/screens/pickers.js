// Hocam PWA — özel iOS tarih/saat seçicileri (native <input> yerine, modern iOS 26 görünümü).
// Tarih: grafik takvim popover'ı (ana ekran takvimiyle aynı dil). Saat: iOS tekerlek (wheel) seçici.
import { el, icon, clear } from "../ui.js";
import { Cal, Fmt, WEEKDAY_SYMBOLS } from "../format.js";

function mountOverlay(card) {
  const ov = el("div", { class: "picker-overlay" }, [card]);
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("open"));
  return ov;
}
function dismiss(ov) {
  ov.classList.remove("open");
  setTimeout(() => ov.remove(), 200); // kapanış animasyonu
}

/** Grafik takvim seçici. Bir güne dokununca onPick(date) + kapanır (iOS compact .date). */
export function presentDatePicker(initial, onPick) {
  let month = Cal.firstOfMonth(initial);
  const selected = Cal.startOfDay(initial);
  const today = Cal.startOfDay(new Date());
  const card = el("div", { class: "picker-card" });
  const ov = mountOverlay(card);
  const close = () => dismiss(ov);
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });

  function draw() {
    clear(card);
    const head = el("div", { class: "cal-head" }, [
      el("div", { class: "cal-month" }, Fmt.monthYear(month)),
      el("div", { class: "cal-navs" }, [
        el("button", { class: "cal-nav", onClick: () => { month = Cal.firstOfMonth(Cal.addMonths(month, -1)); draw(); } },
          [icon("chevron-left", { size: 18, weight: 2.4, color: "var(--green)" })]),
        el("button", { class: "cal-nav", onClick: () => { month = Cal.firstOfMonth(Cal.addMonths(month, 1)); draw(); } },
          [icon("chevron-right", { size: 18, weight: 2.4, color: "var(--green)" })]),
      ]),
    ]);
    const weekdays = el("div", { class: "cal-weekdays" }, WEEKDAY_SYMBOLS.map((s) => el("div", { class: "cal-wd" }, s)));
    const grid = el("div", { class: "cal-grid" }, Cal.monthGrid(month).map((cell) => {
      const isSel = Cal.isSameDay(cell.date, selected);
      const isToday = Cal.isSameDay(cell.date, today);
      const dayCls = "cal-day" + (!cell.inMonth ? " out" : "") + (isToday && !isSel && cell.inMonth ? " today" : "");
      const wrapCls = "cal-daywrap" + (isSel ? " sel" : "") + (isToday && !isSel ? " today" : "");
      return el("div", { class: "cal-cell", onClick: () => { onPick(Cal.startOfDay(cell.date)); close(); } },
        [el("div", { class: wrapCls }, [el("div", { class: dayCls }, Fmt.dayNumber(cell.date))])]);
    }));
    card.append(el("div", { class: "picker-cal" }, [head, weekdays, grid]));
  }
  draw();
}

/** iOS tekerlek saat seçici. "Bitti" / dışa dokunma → onPick(hour, minute). */
export function presentTimePicker(initial, title, onPick) {
  const card = el("div", { class: "picker-card" });
  const hourWheel = buildWheel(24, initial.getHours());
  const minWheel = buildWheel(60, initial.getMinutes());
  let applied = false;
  const ov = mountOverlay(card);
  const apply = () => { if (!applied) { applied = true; onPick(hourWheel.value(), minWheel.value()); } };
  const close = () => { apply(); dismiss(ov); };

  card.append(
    el("div", { class: "picker-head" }, [
      el("span", { style: "min-width:44px" }),
      el("div", { class: "picker-title" }, title || "Saat"),
      el("button", { class: "picker-done", onClick: close }, "Bitti"),
    ]),
    el("div", { class: "wheel-row" }, [
      el("div", { class: "wheel-band" }),
      hourWheel.el, el("div", { class: "wheel-colon" }, ":"), minWheel.el,
    ]),
  );
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  requestAnimationFrame(() => { hourWheel.center(); minWheel.center(); });
}

const ITEM = 40; // tekerlek öğe yüksekliği (CSS ile uyumlu)
function buildWheel(count, initialIndex) {
  const list = el("div", { class: "wheel" });
  for (let i = 0; i < count; i++) list.appendChild(el("div", { class: "wheel-item" }, String(i).padStart(2, "0")));
  const value = () => Math.max(0, Math.min(count - 1, Math.round(list.scrollTop / ITEM)));
  const center = () => { list.scrollTop = initialIndex * ITEM; };
  return { el: list, value, center };
}
