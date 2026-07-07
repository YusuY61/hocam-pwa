// Hocam PWA — "yarınki dersler" hatırlatma bandı (native 22:00 push'un web karşılığı).
// Ana ekranın üstünde, yarın dersi varsa gösterilir; kapatılabilir (oturum boyunca).
import { store } from "./store.js";
import { el, icon } from "./ui.js";
import { Cal, Fmt } from "./format.js";

const DISMISS_KEY = "hocam-reminder-dismissed";

function dismissedToday() {
  try {
    const d = sessionStorage.getItem(DISMISS_KEY);
    return d === String(Cal.startOfDay(new Date()).getTime());
  } catch { return false; }
}
function markDismissed() {
  try { sessionStorage.setItem(DISMISS_KEY, String(Cal.startOfDay(new Date()).getTime())); } catch {}
}

/** Yarınki (iptal olmayan) dersler, saate göre sıralı. */
function tomorrowLessons() {
  const tomorrow = Cal.addDays(Cal.startOfDay(new Date()), 1);
  return store.state.lessons
    .filter((l) => !l.isCanceled && Cal.isSameDay(new Date(l.startsAt), tomorrow))
    .sort((a, b) => a.startsAt - b.startsAt);
}

/** Banda uygunsa element döndürür, değilse null. render() tarafından ana ekrana eklenir. */
export function reminderBanner(onRerender) {
  if (dismissedToday()) return null;
  const lessons = tomorrowLessons();
  if (lessons.length === 0) return null;

  const names = lessons.map((l) => {
    const s = store.state.students.find((x) => x.id === l.studentId);
    return `${Fmt.time(new Date(l.startsAt))} ${s ? s.name : "Ders"}`;
  });

  const close = el("button", {
    class: "rclose",
    onClick: () => { markDismissed(); if (onRerender) onRerender(); },
  }, [icon("plus", { size: 16, weight: 2.4, color: "var(--text3)" })]);
  // "+" ikonu 45° döndürülünce "×" olur.
  close.firstChild.style.transform = "rotate(45deg)";

  return el("div", { class: "reminder" }, [
    el("span", { class: "ricon" }, [icon("clock", { size: 18, weight: 2, color: "var(--green)" })]),
    el("div", { class: "rtext" }, [
      el("b", {}, `Yarın ${lessons.length} ders`),
      el("div", {}, names.join(" · ")),
    ]),
    close,
  ]);
}
