// Hocam PWA — öğrenci detay → Dersler sekmesi (Swift: LessonsTabView + LessonRow + LessonDetailCard).
// Satır etkileşimleri: CheckCircle (tamamla), kaydır → Düzenle / İptal-Geri Al, basılı tut/sağ tık → detay kartı.
import { el, icon } from "../ui.js";
import { render } from "../app.js";
import {
  hocamButton, hocamCard, rowDivider, sectionHeader, checkCircle, emptyState, badge,
} from "../components.js";
import { Fmt } from "../format.js";
import {
  lessonsOf, displayIndexMap, isPlanned, hasNote, toggleComplete, cancelLesson, restoreLesson,
} from "../models.js";
import { presentLessonForm } from "./lesson-form.js";
import { closeOpenSwipe, makeSwipeRow } from "./swipe.js";

// Sayfalama durumu (render() tüm ağacı kurduğu için modül kapsamında). Navigasyonda sıfırlanır.
const shown = new Map();
export function resetLessonsPaging(studentId) { shown.delete(studentId); }
export function clearLessonsPaging() { shown.clear(); }

const GRACE = 5000; // iptal edilen ders 5 sn görünür kalır (yanlış dokunuşa karşı)
function isVisible(l) {
  if (!l.isCanceled) return true;
  if (l.canceledAt == null) return false;
  return Date.now() - l.canceledAt < GRACE;
}
function scheduleGraceHide() { setTimeout(() => render(), GRACE + 150); }

// ---- Detay kartı (LessonDetailCard.swift) ----
function statusInfo(l, index) {
  if (l.isCanceled) return { text: "İptal edildi", tone: "red" };
  if (l.isCompleted) return { text: "Tamamlandı", tone: "green" };
  if (isPlanned(l)) return { text: "Planlanan", tone: "blue" };
  return { text: index ? `${index}. ders` : "Ders", tone: "gray" };
}
function detailCard(l, index) {
  const s = statusInfo(l, index);
  const start = new Date(l.startsAt), end = new Date(l.endsAt);
  const detailRow = (iconName, node) => el("div", { class: "ldc-row" }, [
    el("span", { class: "ic" }, [icon(iconName, { size: 14, color: "var(--text3)" })]),
    node,
  ]);
  return el("div", { class: "lr-detail-card" }, [
    el("div", { class: "ldc-head" }, [
      el("div", { class: "ldc-title" }, Fmt.long(start)),
      el("div", { class: "ldc-sub" }, Fmt.weekdayLong(start)),
    ]),
    el("div", { class: "ldc-rows" }, [
      detailRow("clock", el("span", { class: "tx" }, Fmt.timeRange(start, end))),
      detailRow("mappin", el("span", { class: "tx" }, l.location)),
      detailRow("flag", badge(s.text, s.tone)),
    ]),
    el("div", { class: "ldc-hair" }),
    el("div", { style: "display:flex;flex-direction:column;gap:6px" }, [
      el("div", { class: "ldc-note-label" }, "NOT"),
      hasNote(l)
        ? el("div", { class: "ldc-note" }, l.note)
        : el("div", { class: "ldc-note empty" }, "Not eklenmedi"),
    ]),
  ]);
}

// ---- Detay + aksiyon menüsü (basılı tut / sağ tık) ----
let detailOpen = false; // aynı anda tek overlay (dokunmada JS timer + native contextmenu üst üste açmasın)
function showDetail(student, l, index) {
  if (detailOpen) return;
  detailOpen = true;
  closeOpenSwipe();
  const overlay = el("div", { class: "lr-detail-overlay" });
  const dismiss = () => { overlay.classList.remove("open"); detailOpen = false; setTimeout(() => overlay.remove(), 200); };
  overlay.addEventListener("click", (e) => { if (e.target === overlay) dismiss(); });

  const menuItem = (iconName, text, danger, fn) => el("button", {
    class: "lr-menu-item" + (danger ? " danger" : ""),
    onClick: () => { dismiss(); fn(); },
  }, [icon(iconName, { size: 18, weight: 2, color: danger ? "var(--red)" : "var(--text)" }), el("span", {}, text)]);

  const items = [menuItem("pencil", "Düzenle", false, () => presentLessonForm(student, l)), rowDivider()];
  if (l.isCanceled) items.push(menuItem("undo", "Geri Al", false, () => restoreLesson(l.id)));
  else items.push(menuItem("trash", "İptal", true, () => { cancelLesson(l.id); scheduleGraceHide(); }));

  overlay.append(detailCard(l, index), el("div", { class: "lr-detail-menu" }, items));
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));
}

// ---- Tek ders satırı ----
function lessonRow(student, l, index) {
  const canceled = l.isCanceled, planned = isPlanned(l);

  const block = el("div", { class: "lr-block" + (planned ? " planned" : "") + (canceled ? " canceled" : "") }, [
    el("div", { class: "lr-day" }, Fmt.dayNumber(new Date(l.startsAt))),
    el("div", { class: "lr-month" }, Fmt.monthAbbrevUpper(new Date(l.startsAt))),
  ]);
  const line1 = el("div", { class: "lr-line1" }, [
    el("span", { class: "lr-time" }, Fmt.timeRange(new Date(l.startsAt), new Date(l.endsAt))),
    el("span", { class: "lr-wd" }, Fmt.weekday(new Date(l.startsAt))),
    el("span", { class: "lr-order" }, index ? `${index}. ders` : "İptal"),
  ]);
  const line2 = el("div", { class: "lr-line2" }, [
    icon("mappin", { size: 12, color: "var(--text2)" }),
    el("span", { class: "lr-loc" }, l.location),
    hasNote(l) ? icon("note", { size: 11, color: "var(--text3)" }) : null,
  ]);
  const mid = el("div", { class: "lr-mid" }, [line1, line2]);
  const check = el("span", { class: "lr-check" }, [checkCircle(l.isCompleted, () => toggleComplete(l.id))]);
  const row = el("div", { class: "lr-row" + (canceled ? " canceled" : "") }, [block, mid, check]);

  const editBtn = el("button", {
    class: "swipe-act edit",
    onClick: (e) => { e.stopPropagation(); closeOpenSwipe(); presentLessonForm(student, l); },
  }, [icon("pencil", { size: 18, weight: 2, color: "#fff" }), el("span", {}, "Düzenle")]);
  const dangerBtn = canceled
    ? el("button", { class: "swipe-act danger", onClick: (e) => { e.stopPropagation(); closeOpenSwipe(); restoreLesson(l.id); } },
        [icon("undo", { size: 18, weight: 2, color: "#fff" }), el("span", {}, "Geri Al")])
    : el("button", { class: "swipe-act danger", onClick: (e) => { e.stopPropagation(); closeOpenSwipe(); cancelLesson(l.id); scheduleGraceHide(); } },
        [icon("trash", { size: 18, weight: 2, color: "#fff" }), el("span", {}, "İptal")]);

  return makeSwipeRow(row, [editBtn, dangerBtn], { onLongPress: () => showDetail(student, l, index) });
}

export function lessonsTab(student) {
  const all = lessonsOf(student.id);
  const displayed = all.filter(isVisible).sort((a, b) => b.startsAt - a.startsAt);
  const activeCount = all.filter((l) => !l.isCanceled).length;
  const indexMap = displayIndexMap(student.id);
  const count = shown.get(student.id) || 10;

  const sections = [];

  sections.push(el("div", { style: "padding:4px 20px 4px" }, [
    hocamButton({ title: "Ders Ekle", iconName: "plus", kind: "primary", onClick: () => presentLessonForm(student) }),
  ]));

  if (displayed.length === 0) {
    sections.push(el("div", { style: "padding:36px 20px 0" }, [
      emptyState({ iconName: "calendar", title: "Henüz ders yok", message: "Yukarıdaki 'Ders Ekle' ile ilk dersini ekle." }),
    ]));
  } else {
    sections.push(el("div", { style: "padding:14px 0 8px" }, [sectionHeader("Tüm Dersler", String(activeCount))]));

    const visible = displayed.slice(0, count);
    const rows = [];
    visible.forEach((l, i) => {
      if (i > 0) rows.push(rowDivider(14));
      rows.push(lessonRow(student, l, indexMap[l.id]));
    });
    sections.push(el("div", { class: "section" }, [hocamCard(rows)]));

    if (count < displayed.length) {
      sections.push(el("div", { class: "more-wrap" }, [
        el("div", { class: "more-note" }, `${displayed.length} dersin ${Math.min(count, displayed.length)} tanesi gösteriliyor`),
        hocamButton({ title: "Daha fazla göster", kind: "tint", onClick: () => { shown.set(student.id, count + 10); render(); } }),
      ]));
    }
  }

  return el("div", { class: "tab-scroll", style: "padding:4px 0 24px", dataset: { scroll: "lessons-" + student.id } }, sections);
}
